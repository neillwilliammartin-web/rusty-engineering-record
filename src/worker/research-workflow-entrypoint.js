import { runResearchWorkflowInstance } from './research-workflow-instance.js';
import { createPostHogHeartbeatReporter } from './posthog-telemetry.js';
import { getHeartbeatWorkflowStepOptions } from './workflow-envelope.js';

/**
 * Build the Cloudflare Workflow class against the platform base class.
 * Injecting the base keeps the orchestration contract unit-testable in Node
 * without emulating Cloudflare's module loader.
 */
export function createRustyResearchWorkflowClass(
  WorkflowEntrypoint,
  runInstance = runResearchWorkflowInstance,
  reporter = createPostHogHeartbeatReporter()
) {
  if (typeof WorkflowEntrypoint !== 'function' || typeof runInstance !== 'function' || typeof reporter !== 'function') {
    throw new TypeError('Cloudflare WorkflowEntrypoint base class is required');
  }

  return class RustyResearchWorkflow extends WorkflowEntrypoint {
    async run(event, step) {
      let result = null;
      let failure = null;
      try {
        result = await runInstance({ event, step, env: this.env });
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
          await reporter({
            env: this.env,
            result: workflowResult,
            error: failure,
            scheduledTime: Number.isFinite(scheduledAt) ? scheduledAt : undefined
          });
          return { reported: true };
        });
      } else {
        await reporter({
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
