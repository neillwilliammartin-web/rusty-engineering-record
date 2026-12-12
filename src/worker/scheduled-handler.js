export const MINUTE_CRON = '* * * * *';
export const OFFICIAL_CRON = '15,45 * * * *';
export const FIFTEEN_MINUTE_CRON = '*/15 * * * *';

const DEFAULT_MAX_STEPS_PER_CRON = 2;
const DEFAULT_PUBLIC_WRITE_GAP_MS = 21_000;

function validateController(controller) {
  if (!controller || typeof controller !== 'object') {
    throw new TypeError('scheduled controller is required');
  }
  if (![MINUTE_CRON, OFFICIAL_CRON, FIFTEEN_MINUTE_CRON].includes(controller.cron)) {
    throw new Error(`unexpected Cron expression: ${String(controller.cron)}`);
  }
  if (!Number.isSafeInteger(controller.scheduledTime) || controller.scheduledTime <= 0) {
    throw new TypeError('scheduledTime must be a positive safe integer');
  }
  return controller.scheduledTime;
}

function defaultSleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function mayHaveWrittenPublicly(result) {
  return Number(result?.publicWrites ?? 0) > 0 ||
    Boolean(result?.conservativeWriteGapStartedAt);
}

function isTerminalStep(result) {
  if (result?.ran !== true) return true;
  const reportStatus = result?.heartbeatReport?.status;
  const stepStatus = result?.heartbeatStatus ?? result?.status;
  // A safe hold is a step result, not a reason to abandon the logical heartbeat.
  // Keep the bounded Cron batch moving so independent jobs get another chance.
  return ['completed', 'held', 'allowance-exhausted', 'failed', 'paused'].includes(reportStatus) ||
    ['completed', 'allowance-exhausted', 'failed', 'paused-after-error', 'stay-off'].includes(stepStatus);
}

export function createScheduledHandler({
  createRuntime,
  logger = console,
  preflight = null,
  maxStepsPerCron = DEFAULT_MAX_STEPS_PER_CRON,
  publicWriteGapMs = DEFAULT_PUBLIC_WRITE_GAP_MS,
  sleep = defaultSleep
} = {}) {
  if (typeof createRuntime !== 'function') {
    throw new TypeError('createRuntime must be a function');
  }
  if (logger !== null && typeof logger.info !== 'function') {
    throw new TypeError('logger must expose an info function');
  }
  if (preflight !== null && typeof preflight !== 'function') {
    throw new TypeError('preflight must be a function or null');
  }
  if (!Number.isSafeInteger(maxStepsPerCron) || maxStepsPerCron < 1 || maxStepsPerCron > 8) {
    throw new RangeError('maxStepsPerCron must be an integer from 1 to 8');
  }
  if (!Number.isSafeInteger(publicWriteGapMs) || publicWriteGapMs < 21_000) {
    throw new RangeError('publicWriteGapMs must be at least 21000 milliseconds');
  }
  if (typeof sleep !== 'function') throw new TypeError('sleep must be a function');

  return async function scheduled(controller, env) {
    const scheduledTime = validateController(controller);
    if (!env || typeof env !== 'object' || Array.isArray(env)) {
      throw new TypeError('Worker environment bindings are required');
    }

    if (preflight) {
      let early = null;
      try {
        early = await preflight({ env, controller, scheduledTime, maxStepsPerCron, publicWriteGapMs });
      } catch {
        // A failed optimisation must never prevent the normal runtime from running.
        early = null;
      }
      if (early?.skip === true) {
        const last = early.result && typeof early.result === 'object'
          ? early.result
          : { ran: false, action: 'stay-off', operationMode: 'off', heartbeatStatus: 'stay-off', publicWrites: 0 };
        const batch = {
          stepCount: 0,
          publicWrites: 0,
          maxStepsPerCron,
          publicWriteGapMs,
          finished: false
        };
        if (typeof logger?.info === 'function') {
          logger.info({
            event: 'rusty-worker-step-batch-finished',
            cron: controller.cron,
            scheduledTime,
            stepCount: 0,
            publicWrites: 0,
            maxStepsPerCron,
            action: last.action ?? 'stay-off',
            ran: false,
            operationMode: last.operationMode ?? 'off',
            status: last.heartbeatStatus ?? last.status ?? 'stay-off',
            reason: last.reason ?? last.pauseReason ?? null,
            heartbeatId: null,
            preflight: true
          });
        }
        return { ...last, preflight: true, stepBatch: batch, steps: [] };
      }
    }

    const runtime = await createRuntime(env);
    if (!runtime || typeof runtime.runScheduledStep !== 'function') {
      throw new TypeError('runtime must expose runScheduledStep');
    }

    const steps = [];
    const executionId = crypto.randomUUID();
    let waitBeforeNextStep = false;
    for (let stepIndex = 0; stepIndex < maxStepsPerCron; stepIndex += 1) {
      if (waitBeforeNextStep) await sleep(publicWriteGapMs);
      const runId = `rusty-worker-${scheduledTime}-${executionId}-step-${stepIndex + 1}`;
      let result;
      try {
        result = await runtime.runScheduledStep({ runId, stepIndex, scheduledTime });
      } catch (error) {
        // Preserve the safe failure category in Worker telemetry before the
        // outer safety handler pauses the operation mode.
        if (typeof logger?.info === 'function') {
          logger.info({
            event: 'rusty-worker-step-error',
            cron: controller.cron,
            scheduledTime,
            stepIndex,
            runId,
            action: 'paused-after-error',
            reason: typeof error?.code === 'string' ? error.code.slice(0, 80) : error?.name ?? 'unexpected-runtime-error',
            errorName: error?.name ?? 'Error'
          });
        }
        throw error;
      }
      steps.push(result);
      if (isTerminalStep(result)) break;
      waitBeforeNextStep = mayHaveWrittenPublicly(result);
    }

    const last = steps[steps.length - 1] ?? {};
    const batch = {
      stepCount: steps.length,
      publicWrites: steps.reduce((total, step) => total + Math.max(0, Number(step?.publicWrites ?? 0)), 0),
      maxStepsPerCron,
      publicWriteGapMs,
      finished: last?.heartbeatReport?.status === 'completed' ||
        last?.heartbeatStatus === 'completed' || last?.status === 'completed'
    };

    if (typeof logger?.info === 'function') {
      logger.info({
        event: 'rusty-worker-step-batch-finished',
        cron: controller.cron,
        scheduledTime,
        stepCount: batch.stepCount,
        publicWrites: batch.publicWrites,
        maxStepsPerCron,
        action: last?.action ?? 'unknown',
        ran: steps.some((step) => step?.ran === true),
        operationMode: last?.operationMode ?? null,
        status: last?.heartbeatReport?.status ?? last?.heartbeatStatus ?? last?.status ?? 'unknown',
        reason: last?.reason ?? null,
        errorName: last?.errorName ?? null,
        heartbeatId: last?.logicalHeartbeatId ?? null
      });
    }

    return { ...last, stepBatch: batch, steps };
  };
}
