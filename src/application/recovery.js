import { inspectHeartbeat } from '../domain/heartbeat.js';

function iso(value) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError('valid timestamp required');
  return new Date(ms).toISOString();
}

export function planRecovery(state, now) {
  const nowIso = iso(now);
  const inspection = inspectHeartbeat(state, nowIso);
  const blockedScopes = [...new Set(
    (Array.isArray(state.holds) ? state.holds : [])
      .filter((hold) => hold && typeof hold.scope === 'string')
      .map((hold) => hold.scope)
  )];
  // Only the explicitly understood public-write hold is narrow. Any other
  // scope, including a future or corrupted value, must fail closed.
  const globalHold = blockedScopes.some((scope) => scope !== 'public-write');
  const permissions = {
    safeWorkAllowed: !globalHold,
    publicWritesAllowed: !globalHold && !blockedScopes.includes('public-write'),
    blockedScopes
  };

  if (inspection.status === 'healthy') {
    return { action: 'wait-for-active-run', wakeAt: inspection.leaseExpiresAt, startNewRun: false, ...permissions };
  }
  if (inspection.status === 'stale') {
    return { action: 'inspect-stale-run', wakeAt: nowIso, startNewRun: false, runId: inspection.runId, ...permissions };
  }
  if (inspection.status === 'missing-recovery-alarm') {
    return {
      action: 'repair-missing-alarm',
      wakeAt: state.nextHeartbeatAt ? iso(state.nextHeartbeatAt) : nowIso,
      startNewRun: false,
      ...permissions
    };
  }
  if (inspection.alarmDue) {
    return { action: 'run-due-work', wakeAt: nowIso, startNewRun: permissions.safeWorkAllowed, ...permissions };
  }
  return { action: 'wait-until-scheduled', wakeAt: inspection.recoveryAlarm, startNewRun: false, ...permissions };
}
