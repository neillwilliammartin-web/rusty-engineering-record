const EXPECTED_CRON = '15,45 * * * *';
const POSTHOG_CAPTURE_URL = 'https://eu.i.posthog.com/capture/';
const POSTHOG_EVENT = 'rusty_heartbeat_summary';
const POSTHOG_DISTINCT_ID = 'rusty-agent';
const MAX_DURATION_MS = 300_000;
const MAX_STEPS_PER_CRON = 8;

const ALLOWED_OUTCOMES = new Set([
  'allowance-exhausted',
  'completed',
  'completed-with-holds',
  'failed',
  'held',
  'in-progress',
  'offline',
  'paused',
  'skipped',
  'stay-off',
  'waiting'
]);

const ALLOWED_ERROR_CATEGORIES = new Set([
  'configuration',
  'network',
  'resource',
  'runtime',
  'storage',
  'verification'
]);

function boundedInteger(value, maximum) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(maximum, Math.floor(value)));
}

function getOutcome(result, error) {
  if (error && !result) return 'failed';
  const candidate = result?.heartbeatReport?.status ??
    result?.heartbeatStatus ?? result?.status ?? result?.action;
  return ALLOWED_OUTCOMES.has(candidate) ? candidate : 'unknown';
}

function getErrorCode(result, error) {
  const candidate = result?.errorCode ?? result?.heartbeatReport?.errorCode ?? error?.code;
  if (typeof candidate === 'string' && /^RST-[A-Z0-9-]{1,24}$/u.test(candidate)) {
    return candidate;
  }
  if (error) return 'RST-UNK-001';
  return candidate ? 'unknown' : 'none';
}

function getErrorCategory(result, error) {
  const candidate = result?.errorCategory ?? result?.heartbeatReport?.errorCategory;
  if (ALLOWED_ERROR_CATEGORIES.has(candidate)) return candidate;
  return error || candidate ? 'unknown' : 'none';
}

export function buildPostHogHeartbeatEvent({ controller, result, error = null, durationMs = 0 } = {}) {
  const scheduledTime = Number(controller?.scheduledTime);
  if (controller?.cron !== EXPECTED_CRON || !Number.isSafeInteger(scheduledTime) || scheduledTime <= 0) {
    return null;
  }

  const scheduledDate = new Date(scheduledTime);
  if (!Number.isFinite(scheduledDate.getTime())) return null;
  const minute = scheduledDate.getUTCMinutes();
  if (minute !== 15 && minute !== 45) return null;
  const scheduledAt = scheduledDate.toISOString();
  const profile = minute === 15 ? 'A' : 'B';
  const stepCount = boundedInteger(result?.stepBatch?.stepCount ?? result?.steps?.length, MAX_STEPS_PER_CRON);

  return {
    event: POSTHOG_EVENT,
    distinct_id: POSTHOG_DISTINCT_ID,
    timestamp: scheduledAt,
    properties: {
      schema_version: 1,
      $insert_id: `rusty-heartbeat-${scheduledTime}`,
      profile,
      scheduled_at_utc: scheduledAt,
      outcome: getOutcome(result, error),
      step_count: stepCount,
      duration_ms: boundedInteger(durationMs, MAX_DURATION_MS),
      error_code: getErrorCode(result, error),
      error_category: getErrorCategory(result, error)
    }
  };
}

export function schedulePostHogHeartbeatSummary({
  ctx,
  env,
  controller,
  result,
  error = null,
  durationMs = 0,
  fetchImpl = globalThis.fetch
} = {}) {
  const apiKey = env?.POSTHOG_API_KEY;
  if (typeof apiKey !== 'string' || apiKey.trim() === '' ||
      typeof ctx?.waitUntil !== 'function' || typeof fetchImpl !== 'function') {
    return false;
  }

  const event = buildPostHogHeartbeatEvent({ controller, result, error, durationMs });
  if (!event) return false;

  const payload = { api_key: apiKey, ...event };
  let task;
  try {
    const timeoutSignal = globalThis.AbortSignal?.timeout?.(1500);
    task = Promise.resolve(fetchImpl(POSTHOG_CAPTURE_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      ...(timeoutSignal ? { signal: timeoutSignal } : {})
    })).then(() => undefined).catch(() => undefined);
  } catch {
    return false;
  }

  try {
    ctx.waitUntil(task);
    return true;
  } catch {
    return false;
  }
}

export function withPostHogHeartbeatTelemetry(handler, scheduleTelemetry = schedulePostHogHeartbeatSummary) {
  if (typeof handler !== 'function') throw new TypeError('handler must be a function');
  if (typeof scheduleTelemetry !== 'function') throw new TypeError('scheduleTelemetry must be a function');

  return async function scheduledWithPostHogTelemetry(controller, env, ctx) {
    const startedAt = Date.now();
    let result = null;
    let error = null;
    try {
      result = await handler(controller, env);
      return result;
    } catch (caught) {
      error = caught;
      throw caught;
    } finally {
      try {
        scheduleTelemetry({
          ctx,
          env,
          controller,
          result,
          error,
          durationMs: Date.now() - startedAt
        });
      } catch {
        // Telemetry is deliberately fail-open and must never change Rusty's result.
      }
    }
  };
}
