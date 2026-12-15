import { createScheduledHandler } from './scheduled-handler.js';

export async function createReleaseRuntime(env, { runtimeFactory } = {}) {
  const factory = runtimeFactory ??
    (await import('./runtime-factory.js')).createRustyWorkerRuntime;
  return factory(env, { enforceEditorialScore: true });
}

function nextUtcMidnight(nowMs) {
  const current = new Date(nowMs);
  return new Date(Date.UTC(
    current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 1, 0, 0, 0, 0
  )).toISOString();
}

function activeDailyAllowanceLock(state, aiQuotaLock, nowMs) {
  // The AI writer persists this exact lock when Cloudflare confirms Neuron
  // exhaustion. Read it in the same indexed preflight query so later wakes
  // remain OFFLINE until UTC midnight without spending a second D1 read.
  const today = new Date(nowMs).toISOString().slice(0, 10);
  const lockedAtMs = Date.parse(aiQuotaLock?.lockedAt ?? '');
  const resetAtMs = Date.parse(aiQuotaLock?.resetAt ?? '');
  const expectedResetAt = nextUtcMidnight(nowMs);
  const validAiQuotaLock = aiQuotaLock?.dayUtc === today &&
    aiQuotaLock?.reason === 'cloudflare-daily-neuron-quota-exhausted' &&
    Number.isFinite(lockedAtMs) &&
    new Date(lockedAtMs).toISOString().slice(0, 10) === today &&
    Number.isFinite(resetAtMs) &&
    new Date(resetAtMs).toISOString() === expectedResetAt &&
    resetAtMs > nowMs;

  if (state?.stopReason === 'allowance-exhausted') {
    const resetMs = Date.parse(state.offUntil ?? '');
    const stoppedAtMs = [state.stoppedAt, state.pausedAt]
      .map(value => Date.parse(value ?? ''))
      .find(Number.isFinite);
    // The lock timestamp is authoritative. A stale or malformed offUntil must
    // never unlock a current-day resource exhaustion early.
    const resetAt = Number.isFinite(stoppedAtMs)
      ? nextUtcMidnight(stoppedAtMs)
      : Number.isFinite(resetMs) ? new Date(resetMs).toISOString() : null;
    // Let the scheduler normalize and persist a bounded fallback reset when an
    // explicit exhaustion marker has lost both timestamps. Do not let an expired
    // marker hide a separate valid AI lock recorded for the current UTC day.
    if (!resetAt || Date.parse(resetAt) <= nowMs) {
      if (!validAiQuotaLock) return null;
    } else if (state.lastLogicalHeartbeat?.reason === 'd1-daily-row-read-limit') {
      return {
        resource: 'Cloudflare D1 daily row-read allowance',
        reason: 'Cloudflare D1 daily row-read allowance exhausted',
        resetAt
      };
    }
    if (validAiQuotaLock) {
      return {
        resource: 'Cloudflare Workers AI daily Neuron allowance',
        reason: 'Cloudflare Workers AI daily Neuron allowance exhausted',
        resetAt: expectedResetAt
      };
    }
    // Preserve a positively recorded legacy lock without guessing which
    // resource was exhausted. Never label an unknown lock as Workers AI.
    return {
      resource: 'Cloudflare Free daily resource allowance',
      reason: 'Cloudflare Free daily resource allowance exhausted',
      resetAt
    };
  }

  if (!validAiQuotaLock) return null;
  return {
    resource: 'Cloudflare Workers AI daily Neuron allowance',
    reason: 'Cloudflare Workers AI daily Neuron allowance exhausted',
    resetAt: expectedResetAt
  };
}

function isD1DailyRowReadLimitError(error) {
  const code = Number(error?.code ?? error?.cause?.code);
  const message = String(error?.message ?? error ?? '');
  return code === 7500 ||
    /exceeded D1['’]s free tier daily row read limit/iu.test(message);
}

function d1ReadLimitPreflight(nowMs) {
  const resetAt = nextUtcMidnight(nowMs);
  return {
    skip: true,
    result: {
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
    }
  };
}

/**
 * Only a positively recorded daily resource exhaustion can skip a scheduled
 * run. A stale pause, malformed row, or transient D1 read failure must not
 * manufacture an OFFLINE state.
 */
function unavailablePreflight(reason) {
  return {
    skip: true,
    result: {
      ran: false,
      action: 'wait-for-operation-mode',
      operationMode: 'online',
      heartbeatStatus: 'preflight-unavailable',
      publicWrites: 0,
      reason
    }
  };
}

export async function readOperationModePreflight({ env, now = Date.now() } = {}) {
  const nowMs = typeof now === 'number' ? now : Date.parse(now);
  if (!Number.isFinite(nowMs)) return null;
  const db = env?.DB;
  if (!db || typeof db.prepare !== 'function') return unavailablePreflight('operation-mode-preflight-database-unavailable');
  try {
    const row = await db.prepare(
      `SELECT operation_mode.payload_json,
              ai_quota_lock.payload_json AS ai_quota_lock_payload_json
       FROM rusty_runtime_records AS operation_mode
       LEFT JOIN rusty_runtime_records AS ai_quota_lock
         ON ai_quota_lock.record_type='ai_quota_lock' AND ai_quota_lock.record_id=?
       WHERE operation_mode.record_type=? AND operation_mode.record_id=?`
    ).bind(new Date(nowMs).toISOString().slice(0, 10), 'operation_mode', 'singleton').first();
    if (!row?.payload_json) return unavailablePreflight('operation-mode-state-not-found');
    const state = JSON.parse(row.payload_json);
    const aiQuotaLock = row.ai_quota_lock_payload_json
      ? JSON.parse(row.ai_quota_lock_payload_json) : null;
    const resourceLock = activeDailyAllowanceLock(state, aiQuotaLock, nowMs);
    if (!resourceLock) return null;
    return {
      skip: true,
      result: {
        ran: false,
        action: 'stay-off',
        operationMode: 'offline',
        heartbeatStatus: 'allowance-exhausted',
        publicWrites: 0,
        reason: resourceLock.reason,
        offUntil: resourceLock.resetAt,
        resourceLock
      }
    };
  } catch (error) {
    // Cloudflare D1 error 7500 is positive evidence that the free daily row-read
    // allowance is exhausted. Treat only that explicit limit as OFFLINE; all
    // other read failures remain a safe preflight hold, not an inferred lock.
    if (isD1DailyRowReadLimitError(error)) return d1ReadLimitPreflight(nowMs);
    return unavailablePreflight('operation-mode-preflight-read-failed');
  }
}

export function createWorker({
  createRuntime = createReleaseRuntime,
  logger = console,
  preflight = createRuntime === createReleaseRuntime ? readOperationModePreflight : null
} = {}) {
  return Object.freeze({
    scheduled: createScheduledHandler({ createRuntime, logger, preflight })
  });
}

export default createWorker();

// Keep the old shared Durable Object namespace attached while its archived
// records remain owned by existing diagnostic Workers. Its former live
// heartbeat path stays retired and does not perform background work.
export class RustyCoordination {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch() {
    return new Response('OLD LIVE RUSTY RETIRED — archived state preserved', {
      status: 410,
      headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' }
    });
  }

  async alarm() {
    return;
  }
}
