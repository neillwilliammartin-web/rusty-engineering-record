export const MIN_WORKER_WAKE_MS = 60_000;
export const DEFAULT_ONLINE_INTERVAL_MS = 30 * 60_000;

function validTime(value, name = 'time') {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${name} must be a valid date`);
  return new Date(ms).toISOString();
}

function validInterval(value) {
  if (!Number.isFinite(value) || value < MIN_WORKER_WAKE_MS) {
    throw new TypeError('interval must be at least 60 seconds');
  }
  return value;
}

export const D1_DAILY_ROW_READ_RESOURCE = 'Cloudflare D1 daily row-read allowance';
export const D1_DAILY_ROW_WRITE_RESOURCE = 'Cloudflare D1 daily row-write allowance';

export function isAccountWideD1ReadLock(resource) {
  return typeof resource === 'string' &&
    resource.trim() === D1_DAILY_ROW_READ_RESOURCE;
}

export function isAccountWideD1WriteLock(resource) {
  return typeof resource === 'string' &&
    resource.trim() === D1_DAILY_ROW_WRITE_RESOURCE;
}

export function isAccountWideD1ResourceLock(resource) {
  return isAccountWideD1ReadLock(resource) || isAccountWideD1WriteLock(resource);
}

function nextUtcMidnight(at) {
  const current = new Date(Date.parse(validTime(at)));
  return Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 1, 0, 0, 0, 0);
}

function nextDailyOfficialHeartbeat(at) {
  return new Date(nextUtcMidnight(at) + 15 * 60_000).toISOString();
}

function normalSlotAt(now) {
  const date = new Date(Date.parse(validTime(now)));
  if (date.getUTCMinutes() % 15 !== 0) return null;
  date.setUTCSeconds(0, 0);
  return date.toISOString();
}

function nextNormalSlotAtOrAfter(now) {
  const currentSlot = normalSlotAt(now);
  const date = new Date(Date.parse(validTime(now)));
  if (currentSlot && !(date.getUTCHours() === 0 && date.getUTCMinutes() === 0)) return currentSlot;
  date.setUTCSeconds(0, 0);
  const nextQuarterHour = Math.ceil(date.getUTCMinutes() / 15) * 15 || 15;
  if (nextQuarterHour >= 60) {
    date.setUTCHours(date.getUTCHours() + 1);
    date.setUTCMinutes(0);
  } else date.setUTCMinutes(nextQuarterHour);
  return date.toISOString();
}

/**
 * Normalize historical values into the only two supported operating modes.
 * Old observation/normal states become online. Old pauses become online
 * unless they carry the explicit daily resource-exhaustion lock.
 */
export function normalizeOperationModeState(state, at = new Date().toISOString()) {
  if (!state || typeof state !== 'object') throw new TypeError('operation mode state required');
  const nowMs = Date.parse(validTime(at, 'normalization time'));
  const lockStart = [state.stoppedAt, state.pausedAt].find(value =>
    Number.isFinite(Date.parse(value ?? ''))
  ) ?? null;
  const lockStartMs = Date.parse(lockStart ?? '');
  const storedResetMs = Date.parse(state.offUntil ?? '');
  const resetAt = Number.isFinite(lockStartMs)
    ? new Date(nextUtcMidnight(lockStart)).toISOString()
    : Number.isFinite(storedResetMs)
      ? new Date(storedResetMs).toISOString()
      : new Date(nextUtcMidnight(at)).toISOString();
  // Historical Workers AI exhaustion also used the generic allowance-exhausted
  // mode flag. Only confirmed account-wide D1 row-read exhaustion makes durable
  // state unreadable enough to stop the whole Worker. Row-write exhaustion keeps
  // Rusty ONLINE; it stops the current wake without creating a whole-Worker lock.
  const legacyNonReadAllowanceLock = state.stopReason === 'allowance-exhausted' &&
    !isAccountWideD1ReadLock(state.resource);
  const resourceLocked = state.stopReason === 'allowance-exhausted' &&
    isAccountWideD1ReadLock(state.resource) && Date.parse(resetAt) > nowMs;
  if (!['online', 'normal', 'observation', 'offline', 'off', 'paused'].includes(state.mode)) {
    throw new TypeError(`unsupported operation mode: ${String(state.mode)}`);
  }
  const mode = resourceLocked ? 'offline' : 'online';
  const next = {
    ...state,
    mode,
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null,
    observationIntervalMs: null,
    observationStartedAt: null,
    observationEndsAt: null,
    observationEndedAt: null,
    nextObservationAt: null
  };
  if (mode === 'online') {
    // Legacy non-read allowance locks also wrote a whole-Worker restart time.
    // Once normalized ONLINE, discard that stale gate so the next natural slot
    // and safe non-AI work are not delayed until the following 00:15.
    if (legacyNonReadAllowanceLock) next.firstOfficialHeartbeatAt = null;
    next.offUntil = null;
    next.stopReason = null;
    next.resource = null;
    next.stoppedAt = null;
  } else {
    next.offUntil = resetAt;
    next.firstOfficialHeartbeatAt = state.firstOfficialHeartbeatAt ??
      new Date(Date.parse(resetAt) + 15 * 60_000).toISOString();
  }
  if (next.activeLogicalHeartbeat) {
    next.activeLogicalHeartbeat = { ...next.activeLogicalHeartbeat, mode: 'online' };
  }
  return next;
}

export function createOperationModeState() {
  return {
    mode: 'online',
    onlineIntervalMs: DEFAULT_ONLINE_INTERVAL_MS,
    lastStartedSlot: null,
    pendingNormalSlots: [],
    firstOfficialHeartbeatAt: null,
    offUntil: null,
    stopReason: null,
    resource: null,
    stoppedAt: null,
    activeLogicalHeartbeat: null,
    lastLogicalHeartbeat: null
  };
}

export function startOnlineMode(state, at, intervalMs = DEFAULT_ONLINE_INTERVAL_MS) {
  if (!state || typeof state !== 'object') throw new TypeError('operation mode state required');
  const startedAt = validTime(at, 'start time');
  const interval = validInterval(intervalMs);
  const current = normalizeOperationModeState(state);
  if (current.mode === 'offline' && current.stopReason === 'allowance-exhausted') {
    throw new Error('Cloudflare free daily resource allowance remains locked until the next UTC reset');
  }
  if (current.activeLogicalHeartbeat) throw new Error('cannot start online mode while a logical heartbeat is active');
  return {
    ...current,
    mode: 'online',
    onlineIntervalMs: interval,
    liveStartedAt: current.liveStartedAt ?? startedAt,
    firstOfficialHeartbeatAt: null,
    offUntil: null,
    stopReason: null,
    stoppedAt: null,
    lastStartedSlot: null,
    pendingNormalSlots: []
  };
}

// Backward-compatible names now normalize to ONLINE; they cannot create a
// third mode, a safety pause, or an evidence-complete shutdown.
export function startObservationMode(state, at, intervalMs = DEFAULT_ONLINE_INTERVAL_MS) {
  return startOnlineMode(state, at, intervalMs);
}

export function pauseOperationMode(state) {
  return normalizeOperationModeState(state);
}

export function pauseObservationMode(state, at, reason) {
  return pauseOperationMode(state, at, reason);
}

export function resumeOperationMode(state, at) {
  const next = normalizeOperationModeState(state);
  if (next.mode === 'offline' && next.stopReason === 'allowance-exhausted') {
    const stoppedAt = Date.parse(next.stoppedAt ?? '');
    const resumedAt = Date.parse(validTime(at, 'resume time'));
    if (Number.isFinite(stoppedAt) &&
        new Date(stoppedAt).toISOString().slice(0, 10) === new Date(resumedAt).toISOString().slice(0, 10)) {
      throw new Error('Cloudflare free daily resource allowance remains locked until the next UTC reset');
    }
  }
  return next;
}

export function resumeObservationMode(state, at) {
  return resumeOperationMode(state, at);
}

export function completeObservationHeartbeat(state) {
  return normalizeOperationModeState(state);
}

export function isObservationEvidenceSuccess(evidence) {
  return Boolean(evidence && typeof evidence === 'object' &&
    evidence.liveMoltbookVerified === true &&
    evidence.fullCycleVerified === true &&
    evidence.publicProfileVerified === true &&
    evidence.postsVerified === true &&
    evidence.commentsVerified === true &&
    evidence.notificationsVerified === true &&
    evidence.resourceAccountingVerified === true &&
    evidence.noUnresolvedErrors === true &&
    evidence.noUnfinishedHeartbeat === true);
}

export function stopObservationMode(state, at, reason, resource = null) {
  if (reason !== 'allowance-exhausted' || !isAccountWideD1ReadLock(resource)) {
    return normalizeOperationModeState(state);
  }
  return lockOperationModeUntilMidnight(state, at, reason, resource);
}

export function lockOperationModeUntilMidnight(state, at, reason = 'allowance-exhausted', resource) {
  if (!state || typeof state !== 'object') throw new TypeError('operation mode state required');
  if (reason !== 'allowance-exhausted') throw new TypeError('allowance-exhausted is the only automatic offline reason');
  if (!isAccountWideD1ReadLock(resource)) throw new TypeError('only the account-wide D1 daily row-read allowance may put Rusty OFFLINE');
  const lockedAt = validTime(at, 'lock time');
  const offUntil = new Date(nextUtcMidnight(lockedAt)).toISOString();
  const normalized = normalizeOperationModeState({ ...state, mode: 'online', stopReason: null });
  return {
    ...normalized,
    mode: 'offline',
    stoppedAt: lockedAt,
    stopReason: 'allowance-exhausted',
    resource: resource.trim(),
    offUntil,
    firstOfficialHeartbeatAt: new Date(Date.parse(offUntil) + 15 * 60_000).toISOString(),
    lastStartedSlot: null,
    pendingNormalSlots: [],
    activeLogicalHeartbeat: null,
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null
  };
}

export function decideWorkerSchedule(inputState, at, { logicalHeartbeatActive = false } = {}) {
  const state = normalizeOperationModeState(inputState, at);
  const now = validTime(at, 'current time');
  const nowMs = Date.parse(now);

  if (state.mode === 'offline') {
    const restartAt = state.offUntil ?? (state.stoppedAt
      ? new Date(nextUtcMidnight(state.stoppedAt)).toISOString()
      : null);
    if (!restartAt || nowMs < Date.parse(validTime(restartAt))) {
      return { action: 'stay-off', reason: 'daily-resource-allowance-exhausted', retryAt: restartAt, state };
    }
    const online = {
      ...state,
      mode: 'online',
      offUntil: null,
      stoppedAt: null,
      stopReason: null,
      firstOfficialHeartbeatAt: state.firstOfficialHeartbeatAt ?? nextDailyOfficialHeartbeat(now),
      lastStartedSlot: null
    };
    return decideWorkerSchedule(online, now, { logicalHeartbeatActive });
  }

  const firstOfficialAt = state.firstOfficialHeartbeatAt
    ? Date.parse(validTime(state.firstOfficialHeartbeatAt))
    : NaN;
  if (Number.isFinite(firstOfficialAt) && nowMs < firstOfficialAt) {
    return { action: 'wait-for-normal-slot', retryAt: state.firstOfficialHeartbeatAt, state };
  }

  const slot = normalSlotAt(now);
  if (logicalHeartbeatActive) {
    const continuationState = Array.isArray(state.pendingNormalSlots) && state.pendingNormalSlots.length
      ? { ...state, pendingNormalSlots: [] }
      : state;
    return { action: 'continue-logical-heartbeat', reason: 'existing-heartbeat-must-finish', state: continuationState };
  }
  const queued = Array.isArray(state.pendingNormalSlots) ? [...state.pendingNormalSlots] : [];
  if (queued.length) {
    const nextSlot = queued.shift();
    return {
      action: 'start-normal-heartbeat',
      slot: nextSlot,
      state: { ...state, pendingNormalSlots: queued, lastStartedSlot: nextSlot }
    };
  }
  if (!slot || slot === state.lastStartedSlot) return { action: 'wait-for-normal-slot', state };
  return {
    action: 'start-normal-heartbeat',
    slot,
    state: { ...state, lastStartedSlot: slot }
  };
}
