function iso(value, name) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${name} must be a valid date`);
  return new Date(ms).toISOString();
}

export function acquireHeartbeatLease(state, runId, now, leaseMs) {
  if (!state || typeof state !== 'object') throw new TypeError('heartbeat state required');
  if (typeof runId !== 'string' || !runId.trim()) throw new TypeError('runId required');
  if (!Number.isFinite(leaseMs) || leaseMs <= 0) throw new TypeError('leaseMs must be positive');
  const nowIso = iso(now, 'now');
  if (state.activeRun) {
    const expires = iso(state.activeRun.leaseExpiresAt, 'lease expiry');
    if (Date.parse(expires) > Date.parse(nowIso)) {
      return { acquired: false, reason: 'heartbeat-already-running', retryAt: expires };
    }
    return { acquired: false, reason: 'stale-run-requires-inspection', retryAt: nowIso };
  }
  const leaseExpiresAt = new Date(Date.parse(nowIso) + leaseMs).toISOString();
  state.activeRun = { runId: runId.trim(), startedAt: nowIso, leaseExpiresAt };
  state.recoveryAlarm = leaseExpiresAt;
  return { acquired: true, runId: runId.trim(), leaseExpiresAt };
}

export function isHeartbeatLeaseContinuationValid(state, runId, continuation, now) {
  if (!state?.activeRun || typeof runId !== 'string' || !runId.trim() ||
      !continuation || typeof continuation !== 'object') return false;
  try {
    const nowIso = iso(now, 'now');
    const activeRun = state.activeRun;
    const startedAt = iso(activeRun.startedAt, 'lease start');
    const leaseExpiresAt = iso(activeRun.leaseExpiresAt, 'lease expiry');
    return activeRun.runId === runId &&
      continuation.runId === runId &&
      continuation.startedAt === activeRun.startedAt &&
      continuation.leaseExpiresAt === activeRun.leaseExpiresAt &&
      Date.parse(startedAt) <= Date.parse(nowIso) &&
      Date.parse(leaseExpiresAt) > Date.parse(nowIso);
  } catch {
    return false;
  }
}

export function completeHeartbeat(state, runId, outcome, now) {
  if (!state?.activeRun || state.activeRun.runId !== runId) {
    throw new Error('Only the matching active run can release its lease');
  }
  if (!outcome || !['completed', 'failed', 'partial'].includes(outcome.status)) {
    throw new TypeError('invalid heartbeat outcome');
  }
  state.lastRun = {
    runId,
    status: outcome.status,
    finishedAt: iso(now, 'now'),
    reason: outcome.reason ?? null
  };
  state.activeRun = null;
  state.recoveryAlarm = state.nextHeartbeatAt ? iso(state.nextHeartbeatAt, 'nextHeartbeatAt') : null;
  return { ...state.lastRun };
}

export function inspectHeartbeat(state, now) {
  if (!state || typeof state !== 'object') throw new TypeError('heartbeat state required');
  const nowMs = Date.parse(iso(now, 'now'));
  if (state.activeRun) {
    const expiry = iso(state.activeRun.leaseExpiresAt, 'lease expiry');
    return {
      status: Date.parse(expiry) > nowMs ? 'healthy' : 'stale',
      runId: state.activeRun.runId,
      leaseExpiresAt: expiry
    };
  }
  if (!state.recoveryAlarm) return { status: 'missing-recovery-alarm' };
  const recoveryAlarm = iso(state.recoveryAlarm, 'recoveryAlarm');
  return { status: 'idle', recoveryAlarm, alarmDue: Date.parse(recoveryAlarm) <= nowMs };
}
