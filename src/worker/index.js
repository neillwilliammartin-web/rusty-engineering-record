import { createScheduledHandler } from './scheduled-handler.js';

export async function createReleaseRuntime(env, { runtimeFactory } = {}) {
  const factory = runtimeFactory ??
    (await import('./runtime-factory.js')).createRustyWorkerRuntime;
  const runtime = factory(env, { enforceEditorialScore: true });
  if (env.RUSTY_LIVE_TEST_MODE === 'true') {
    const state = await runtime.repository.getOperationModeState();
    // Start the five-minute test only once. The saved observationEndedAt marker
    // prevents the test flag from restarting observation after midnight.
    if (state.mode === 'normal' && !state.observationStartedAt && !state.observationEndedAt) {
      await runtime.startObservation({ intervalMs: 5 * 60_000 });
    }
  }
  return runtime;
}

/**
 * A small D1-only gate that avoids loading the full runtime bundle while the
 * agent is deliberately stopped. Both off and paused are fail-closed states.
 * If the read is unavailable or malformed, normal runtime startup is retained.
 */
function nextUtcMidnight(nowMs) {
  const current = new Date(nowMs);
  return new Date(Date.UTC(
    current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 1, 0, 0, 0, 0
  )).toISOString();
}

function isSameUtcDay(left, right) {
  const leftMs = Date.parse(left ?? '');
  if (!Number.isFinite(leftMs)) return false;
  return new Date(leftMs).toISOString().slice(0, 10) === new Date(right).toISOString().slice(0, 10);
}

function activeDailyAllowanceLock(state, nowMs) {
  if (state?.stopReason !== 'allowance-exhausted') return null;
  if (state.mode === 'off') {
    const resetMs = Date.parse(state.offUntil ?? '');
    if (!Number.isFinite(resetMs) || resetMs <= nowMs) return null;
    return {
      resource: 'Cloudflare Workers AI daily Neuron allowance',
      resetAt: new Date(resetMs).toISOString()
    };
  }
  // stoppedAt is the original daily allowance lock time. A later manual
  // pause must not restart that lock's 24-hour window.
  const stoppedAtMs = Date.parse(state.stoppedAt ?? '');
  const lockStartedAt = Number.isFinite(stoppedAtMs) ? state.stoppedAt : state.pausedAt;
  if (!isSameUtcDay(lockStartedAt, nowMs)) return null;
  return {
    resource: 'Cloudflare Workers AI daily Neuron allowance',
    resetAt: nextUtcMidnight(nowMs)
  };
}

function stoppedPreflight(reason) {
  return {
    skip: true,
    result: {
      ran: false,
      action: 'stay-off',
      operationMode: 'unknown',
      heartbeatStatus: 'stay-off',
      publicWrites: 0,
      reason,
      offUntil: null
    }
  };
}

export async function readOperationModePreflight({ env, now = Date.now() } = {}) {
  const nowMs = typeof now === 'number' ? now : Date.parse(now);
  if (!Number.isFinite(nowMs)) return stoppedPreflight('operation-mode-preflight-clock-invalid');
  const db = env?.DB;
  if (!db || typeof db.prepare !== 'function') {
    return stoppedPreflight('operation-mode-preflight-database-unavailable');
  }
  try {
    const row = await db.prepare(
      'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?'
    ).bind('operation_mode', 'singleton').first();
    if (!row?.payload_json) return stoppedPreflight('operation-mode-state-not-found');
    const state = JSON.parse(row.payload_json);
    if (!state || !['normal', 'observation', 'off', 'paused'].includes(state.mode)) {
      return stoppedPreflight('operation-mode-state-invalid');
    }
    if (!['off', 'paused'].includes(state.mode)) return null;
    if (state.mode === 'off' && state.offUntil) {
      const offUntil = Date.parse(state.offUntil);
      if (!Number.isFinite(offUntil)) return stoppedPreflight('operation-mode-off-marker-invalid');
      if (offUntil <= nowMs) return null;
    }
    const resourceLock = activeDailyAllowanceLock(state, nowMs);
    const nonResourcePauseReason = state.pauseReason ??
      (state.stopReason === 'allowance-exhausted'
        ? 'operation-mode-paused'
        : state.stopReason ?? (state.mode === 'paused' ? 'operation-mode-paused' : 'operation-mode-off'));
    return {
      skip: true,
      result: {
        ran: false,
        action: 'stay-off',
        operationMode: state.mode,
        heartbeatStatus: resourceLock ? 'allowance-exhausted' : 'stay-off',
        publicWrites: 0,
        reason: resourceLock
          ? 'Cloudflare Workers AI daily Neuron allowance exhausted'
          : nonResourcePauseReason,
        offUntil: resourceLock?.resetAt ?? state.offUntil ?? null,
        ...(resourceLock ? {
          resourceLock,
          ...(state.pauseReason ? { additionalSafetyHold: state.pauseReason } : {})
        } : {})
      }
    };
  } catch {
    return stoppedPreflight('operation-mode-preflight-read-failed');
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
