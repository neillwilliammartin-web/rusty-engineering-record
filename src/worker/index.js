import { createScheduledHandler } from './scheduled-handler.js';
import { D1_DAILY_ROW_READ_RESOURCE, isAccountWideD1ReadLock } from '../application/operation-mode.js';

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

function activeDailyAllowanceLock(state, nowMs) {
  if (state?.stopReason !== 'allowance-exhausted' || !isAccountWideD1ReadLock(state.resource)) return null;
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
  // explicit exhaustion marker has lost both timestamps.
  if (!resetAt) return null;
  if (Date.parse(resetAt) <= nowMs) return null;
  return {
    resource: state.resource.trim(),
    resetAt
  };
}

function isD1DailyRowReadLimitError(error) {
  const seen = new Set();
  let current = error;
  while (current && (typeof current === 'object' || typeof current === 'function') && !seen.has(current)) {
    seen.add(current);
    const code = Number(current.code ?? current.cause?.code);
    const message = String(current.message ?? '');
    if (code === 7500 || /exceeded D1['’]s free tier daily row read limit/iu.test(message)) return true;
    current = current.cause;
  }
  return /exceeded D1['’]s free tier daily row read limit/iu.test(String(error ?? ''));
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
        resource: D1_DAILY_ROW_READ_RESOURCE,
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
      'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?'
    ).bind('operation_mode', 'singleton').first();
    if (!row?.payload_json) return unavailablePreflight('operation-mode-state-not-found');
    const state = JSON.parse(row.payload_json);
    const resourceLock = activeDailyAllowanceLock(state, nowMs);
    if (!resourceLock) return null;
    return {
      skip: true,
      result: {
        ran: false,
        action: 'stay-off',
        operationMode: 'offline',
        heartbeatStatus: 'allowance-exhausted',
        publicWrites: 0,
        reason: `${resourceLock.resource} exhausted`,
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
