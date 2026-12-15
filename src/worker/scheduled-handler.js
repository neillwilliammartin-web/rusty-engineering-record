export const MINUTE_CRON = '* * * * *';
export const OFFICIAL_CRON = '15,45 * * * *';
export const FIFTEEN_MINUTE_CRON = '*/15 * * * *';

const DEFAULT_MAX_STEPS_PER_CRON = 2;
const DEFAULT_PUBLIC_WRITE_GAP_MS = 21_000;

function isD1DailyRowReadLimitError(error) {
  const seen = new Set();
  let current = error;
  while (current && (typeof current === 'object' || typeof current === 'function') && !seen.has(current)) {
    seen.add(current);
    if (Number(current.code ?? current.cause?.code) === 7500) return true;
    const message = String(current.message ?? '');
    if (/exceeded D1['’]s free tier daily row read limit/iu.test(message)) return true;
    current = current.cause;
  }
  return /exceeded D1['’]s free tier daily row read limit/iu.test(String(error ?? ''));
}

function d1DailyRowReadLimitResult(scheduledTime) {
  const current = new Date(scheduledTime);
  const resetAt = new Date(Date.UTC(
    current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 1, 0, 0, 0, 0
  )).toISOString();
  return {
    ran: false,
    action: 'stay-off',
    operationMode: 'offline',
    heartbeatStatus: 'allowance-exhausted',
    publicWrites: 0,
    reason: 'Cloudflare D1 daily row-read allowance exhausted',
    offUntil: resetAt,
    resourceLock: {
      resource: 'Cloudflare D1 daily row-read allowance',
      resetAt
    }
  };
}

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
  return ['completed', 'allowance-exhausted', 'failed', 'paused'].includes(reportStatus) ||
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
      } catch (error) {
        // A D1 daily row-read limit is a real resource lock, not a failed
        // optimisation. Do not construct the runtime after error 7500.
        early = isD1DailyRowReadLimitError(error)
          ? { skip: true, result: d1DailyRowReadLimitResult(scheduledTime) }
          : null;
      }
      if (early?.skip === true) {
        const last = early.result && typeof early.result === 'object'
          ? early.result
          : { ran: false, action: 'wait-for-normal-slot', operationMode: 'online', heartbeatStatus: 'waiting', publicWrites: 0 };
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
            action: last.action ?? 'wait-for-normal-slot',
            ran: false,
            operationMode: last.operationMode ?? 'online',
            status: last.heartbeatStatus ?? last.status ?? 'waiting',
            reason: last.reason ?? last.pauseReason ?? null,
            heartbeatId: null,
            preflight: true
          });
        }
        return { ...last, preflight: true, stepBatch: batch, steps: [] };
      }
    }

    let runtime;
    try {
      runtime = await createRuntime(env);
    } catch (error) {
      if (!isD1DailyRowReadLimitError(error)) throw error;
      const last = d1DailyRowReadLimitResult(scheduledTime);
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
          action: last.action,
          ran: false,
          operationMode: last.operationMode,
          status: last.heartbeatStatus,
          reason: last.reason,
          heartbeatId: null,
          preflight: false
        });
      }
      return { ...last, stepBatch: batch, steps: [] };
    }
    if (!runtime || typeof runtime.runScheduledStep !== 'function') {
      throw new TypeError('runtime must expose runScheduledStep');
    }

    const steps = [];
    const executionId = crypto.randomUUID();
    let waitBeforeNextStep = false;
    for (let stepIndex = 0; stepIndex < maxStepsPerCron; stepIndex += 1) {
      if (waitBeforeNextStep) await sleep(publicWriteGapMs);
      let result;
      try {
        result = await runtime.runScheduledStep({
          runId: `rusty-worker-${scheduledTime}-${executionId}-step-${stepIndex + 1}`,
          stepIndex,
          scheduledTime
        });
      } catch (error) {
        // The preflight can consume the final available D1 read successfully;
        // a later runtime read may then be the one that receives error 7500.
        // Catch it here too, stop this Cron batch and expose a clean OFFLINE
        // resource lock rather than letting the scheduled invocation crash.
        if (!isD1DailyRowReadLimitError(error)) throw error;
        result = d1DailyRowReadLimitResult(scheduledTime);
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
        operationMode: last?.operationMode ?? 'online',
        status: last?.heartbeatReport?.status ?? last?.heartbeatStatus ?? last?.status ?? 'unknown',
        reason: last?.reason ?? null,
        errorName: last?.errorName ?? null,
        heartbeatId: last?.logicalHeartbeatId ?? null
      });
    }

    return { ...last, stepBatch: batch, steps };
  };
}
