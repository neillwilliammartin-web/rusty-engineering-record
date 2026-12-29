import { getHeartbeatWorkflowStepOptions } from './workflow-envelope.js';

/**
 * Build the Cloudflare Workflow class against the platform base class.
 * Injecting the base keeps the orchestration contract unit-testable in Node
 * without emulating Cloudflare's module loader.
 */
export function createRustyResearchWorkflowClass(
  WorkflowEntrypoint,
  runInstance = null,
  reporter = null,
  loadRunInstance = async () => {
    const module = await import('./research-workflow-instance.js');
    return module.runResearchWorkflowInstance;
  }
) {
  if (typeof WorkflowEntrypoint !== 'function' ||
      (runInstance !== null && runInstance !== undefined && typeof runInstance !== 'function') ||
      (reporter !== null && reporter !== undefined && typeof reporter !== 'function') ||
      typeof loadRunInstance !== 'function') {
    throw new TypeError('Cloudflare WorkflowEntrypoint base class is required');
  }

  let defaultRunInstancePromise = null;
  let defaultReporterPromise = null;
  const reportHeartbeat = async input => {
    try {
      if (typeof reporter === 'function') return await reporter(input);
      defaultReporterPromise ??= import('./posthog-telemetry.js')
        .then(({ createPostHogHeartbeatReporter }) => createPostHogHeartbeatReporter());
      const defaultReporter = await defaultReporterPromise;
      return await defaultReporter(input);
    } catch {
      // Telemetry is best-effort and must never affect Rusty's work.
      return false;
    }
  };

  return class RustyResearchWorkflow extends WorkflowEntrypoint {
    async run(event, step) {
      let result = null;
      let failure = null;
      try {
        const executeInstance = typeof runInstance === 'function'
          ? runInstance
          : await (defaultRunInstancePromise ??= Promise.resolve().then(loadRunInstance));
        if (typeof executeInstance !== 'function') {
          throw new TypeError('Rusty Workflow instance loader did not return a runner');
        }
        result = await executeInstance({ event, step, env: this.env });
      } catch (error) {
        failure = error;
      }
      const payload = event?.payload && typeof event.payload === 'object' ? event.payload : {};
      const scheduledAt = Date.parse(payload.scheduledAt ?? event?.schedule?.scheduledTime ?? '');
      const heartbeatId = typeof payload.heartbeatId === 'string' ? payload.heartbeatId : null;
      const workflowResult = failure ? null : {
        ...result,
        workflowResult: true,
        operationMode: 'online',
        heartbeatStatus: result?.heartbeatReport?.status ?? result?.heartbeatStatus ?? result?.status,
        stepBatch: {
          stepCount: Number.isSafeInteger(result?.envelope?.stepCount ?? result?.executedSteps)
            ? (result?.envelope?.stepCount ?? result?.executedSteps) + 1
            : null,
          publicWrites: result?.publicActionWrites ?? result?.publicWrites ?? 0
        },
        heartbeatId: result?.heartbeatId ?? heartbeatId
      };
      const reportName = 'rusty-research:' + encodeURIComponent(heartbeatId ?? 'unknown') + ':posthog-summary';
      if (step && typeof step.do === 'function') {
        await step.do(reportName, getHeartbeatWorkflowStepOptions(), async () => {
          await reportHeartbeat({
            env: this.env,
            result: workflowResult,
            error: failure,
            scheduledTime: Number.isFinite(scheduledAt) ? scheduledAt : undefined
          });
          return { reported: true };
        });
      } else {
        await reportHeartbeat({
          env: this.env,
          result: workflowResult,
          error: failure,
          scheduledTime: Number.isFinite(scheduledAt) ? scheduledAt : undefined
        });
      }
      if (failure) throw failure;
      return result;
    }
  };
}
