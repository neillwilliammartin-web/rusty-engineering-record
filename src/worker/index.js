import { createScheduledHandler } from './scheduled-handler.js';

export async function createReleaseRuntime(env, { runtimeFactory } = {}) {
  const factory = runtimeFactory ??
    (await import('./runtime-factory.js')).createRustyWorkerRuntime;
  const runtime = factory(env);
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
export async function readOperationModePreflight({ env, now = Date.now() } = {}) {
  const db = env?.DB;
  if (!db || typeof db.prepare !== 'function') return null;
  const currentTimeMs = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(currentTimeMs)) return null;
  try {
    const row = await db.prepare(
      'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?'
    ).bind('operation_mode', 'singleton').first();
    if (!row?.payload_json) return null;
    const state = JSON.parse(row.payload_json);
    if (!['off', 'paused'].includes(state?.mode)) return null;

    // The lightweight off/paused gate must not hide scheduler housekeeping.
    // Let the full scheduler load only when it needs to close an expired or
    // malformed active heartbeat; its paused/off decision still prevents work.
    const active = state.activeLogicalHeartbeat ?? null;
    if (active) {
      const startedAtMs = Date.parse(active.scheduledSlot ?? active.startedAt ?? '');
      const ageMs = Number.isFinite(startedAtMs) ? currentTimeMs - startedAtMs : null;
      const observationDeadline = active.mode === 'observation'
        ? Date.parse(state.observationEndedAt ?? state.observationEndsAt ?? '')
        : NaN;
      const observationDeadlinePassed = Number.isFinite(observationDeadline) &&
        currentTimeMs >= observationDeadline;
      const heartbeatExpired = !Number.isFinite(ageMs) || ageMs >= 60 * 60_000;
      if (heartbeatExpired || observationDeadlinePassed) return null;
    }

    if (state.mode === 'off' && state.offUntil) {
      const offUntil = Date.parse(state.offUntil);
      if (!Number.isFinite(offUntil) || offUntil <= currentTimeMs) return null;
    }
    return {
      skip: true,
      result: {
        ran: false,
        action: 'stay-off',
        operationMode: state.mode,
        heartbeatStatus: 'stay-off',
        publicWrites: 0,
        reason: state.stopReason ?? state.pauseReason ?? (state.mode === 'paused' ? 'operation-mode-paused' : 'operation-mode-off'),
        offUntil: state.offUntil ?? null
      }
    };
  } catch {
    return null;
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
