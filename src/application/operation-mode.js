export const MIN_WORKER_WAKE_MS = 60_000;
export const DEFAULT_OBSERVATION_INTERVAL_MS = 5 * 60_000;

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

function nextUtcMidnight(at) {
  const current = new Date(Date.parse(validTime(at)));
  return Date.UTC(
    current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 1, 0, 0, 0, 0
  );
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
  if (currentSlot && !(date.getUTCHours() === 0 && date.getUTCMinutes() === 0)) {
    return currentSlot;
  }
  // Midnight is the daily reset boundary, not an official start slot. Keep
  // the first normal heartbeat at 00:15 even when monitoring used :00 wakes.
  date.setUTCSeconds(0, 0);
  const nextQuarterHour = Math.ceil(date.getUTCMinutes() / 15) * 15 || 15;
  if (nextQuarterHour >= 60) {
    date.setUTCHours(date.getUTCHours() + 1);
    date.setUTCMinutes(0);
  } else {
    date.setUTCMinutes(nextQuarterHour);
  }
  return date.toISOString();
}

function closeExpiredObservationHeartbeat(state, now, deadline) {
  const active = state.activeLogicalHeartbeat?.mode === 'observation'
    ? state.activeLogicalHeartbeat
    : null;
  return {
    ...state,
    mode: 'normal',
    nextObservationAt: null,
    observationEndedAt: deadline,
    observationEndsAt: null,
    firstOfficialHeartbeatAt: state.firstOfficialHeartbeatAt ?? nextNormalSlotAtOrAfter(now),
    lastStartedSlot: null,
    // Missed test slots are not replayed. Durable public jobs remain in their
    // own queue and are picked up by the next normal heartbeat.
    pendingNormalSlots: [],
    ...(active ? {
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...active,
        status: 'completed-with-holds',
        finishedAt: deadline,
        reason: 'observation-deadline-reached'
      }
    } : {})
  };
}

export function createOperationModeState() {
  return {
    mode: 'normal',
    observationIntervalMs: DEFAULT_OBSERVATION_INTERVAL_MS,
    observationStartedAt: null,
    observationEndsAt: null,
    nextObservationAt: null,
    lastStartedSlot: null,
    pendingNormalSlots: [],
    firstOfficialHeartbeatAt: null,
    offUntil: null,
    stopReason: null,
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null,
    activeLogicalHeartbeat: null,
    lastLogicalHeartbeat: null
  };
}

export function startObservationMode(state, at, intervalMs = DEFAULT_OBSERVATION_INTERVAL_MS) {
  if (!state || typeof state !== 'object') throw new TypeError('operation mode state required');
  const startedAt = validTime(at, 'start time');
  const interval = validInterval(intervalMs);
  if (state.mode === 'observation') throw new Error('observation mode is already active');
  if (state.activeLogicalHeartbeat) throw new Error('cannot start observation while a logical heartbeat is active');
  return {
    ...createOperationModeState(),
    ...state,
    mode: 'observation',
    observationIntervalMs: interval,
    observationStartedAt: startedAt,
    observationEndsAt: new Date(nextUtcMidnight(startedAt)).toISOString(),
    nextObservationAt: startedAt,
    lastStartedSlot: null,
    pendingNormalSlots: [],
    firstOfficialHeartbeatAt: null,
    offUntil: null,
    stopReason: null,
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null
  };
}

export function pauseOperationMode(state, at, reason) {
  if (!state || !['normal', 'observation'].includes(state.mode)) {
    throw new Error('operation mode is not active');
  }
  if (typeof reason !== 'string' || !reason.trim()) throw new TypeError('pause reason required');
  return {
    ...state,
    mode: 'paused',
    pausedFromMode: state.mode,
    pausedAt: validTime(at, 'pause time'),
    pauseReason: reason.trim(),
    nextObservationAt: null
  };
}

export function pauseObservationMode(state, at, reason) {
  if (!state || state.mode !== 'observation') throw new Error('observation mode is not active');
  return pauseOperationMode(state, at, reason);
}

function sameUtcDay(left, right) {
  const leftMs = Date.parse(left ?? '');
  const rightMs = Date.parse(right ?? '');
  return Number.isFinite(leftMs) && Number.isFinite(rightMs) &&
    new Date(leftMs).toISOString().slice(0, 10) === new Date(rightMs).toISOString().slice(0, 10);
}

function allowanceLockStartedAt(state) {
  const stoppedAtMs = Date.parse(state?.stoppedAt ?? '');
  return Number.isFinite(stoppedAtMs) ? state.stoppedAt : state?.pausedAt;
}

export function resumeOperationMode(state, at) {
  if (!state || state.mode !== 'paused' || !['normal', 'observation'].includes(state.pausedFromMode)) {
    throw new Error('operation mode is not paused');
  }
  const resumedAt = validTime(at, 'resume time');
  if (state.stopReason === 'allowance-exhausted' &&
      sameUtcDay(allowanceLockStartedAt(state), resumedAt)) {
    throw new Error('daily Workers AI allowance remains locked until the next UTC reset');
  }
  const mode = state.pausedFromMode;
  return {
    ...state,
    mode,
    nextObservationAt: mode === 'observation' && !state.activeLogicalHeartbeat ? resumedAt : state.nextObservationAt,
    lastStartedSlot: mode === 'normal' ? state.lastStartedSlot : null,
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null,
    // Use the original allowance-lock timestamp, not a later manual pause
    // timestamp. A manual pause must not extend an expired daily AI lock, and
    // a same-day allowance lock must never be bypassed by manual resume.
    stopReason: null
  };
}

export function resumeObservationMode(state, at) {
  if (state?.pausedFromMode !== 'observation') throw new Error('observation mode is not paused');
  return resumeOperationMode(state, at);
}

export function stopObservationMode(state, at, reason, { logicalHeartbeatActive = false } = {}) {
  if (!state || !(state.mode === 'observation' ||
      (state.mode === 'paused' && state.pausedFromMode === 'observation'))) {
    throw new Error('observation mode is not active or paused');
  }
  if (logicalHeartbeatActive) throw new Error('cannot switch off while a logical heartbeat is still active');
  if (!['evidence-success', 'allowance-exhausted'].includes(reason)) {
    throw new TypeError('a recognised observation stop reason is required');
  }
  const stoppedAt = validTime(at, 'stop time');
  const offUntil = new Date(nextUtcMidnight(stoppedAt)).toISOString();
  const firstOfficialHeartbeatAt = new Date(Date.parse(offUntil) + 15 * 60_000).toISOString();
  return {
    ...state,
    mode: 'off',
    stoppedAt,
    stopReason: reason,
    nextObservationAt: null,
    observationEndsAt: null,
    firstOfficialHeartbeatAt,
    offUntil,
    lastStartedSlot: null,
    pendingNormalSlots: [],
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null,
    activeLogicalHeartbeat: null
  };
}

export function lockOperationModeUntilMidnight(state, at, reason = 'allowance-exhausted') {
  if (!state || !['normal', 'observation', 'paused'].includes(state.mode)) {
    throw new Error('operation mode cannot be locked from its current state');
  }
  if (reason !== 'allowance-exhausted') throw new TypeError('allowance-exhausted is the only automatic daily lock reason');
  const lockedAt = validTime(at, 'lock time');
  const firstOfficialHeartbeatAt = nextDailyOfficialHeartbeat(lockedAt);
  return {
    ...state,
    mode: 'off',
    stoppedAt: lockedAt,
    stopReason: reason,
    nextObservationAt: null,
    observationEndsAt: null,
    firstOfficialHeartbeatAt,
    offUntil: new Date(nextUtcMidnight(lockedAt)).toISOString(),
    lastStartedSlot: null,
    pendingNormalSlots: [],
    activeLogicalHeartbeat: null,
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null
  };
}

export function decideWorkerSchedule(state, at, { logicalHeartbeatActive = false } = {}) {
  if (!state || typeof state !== 'object') throw new TypeError('operation mode state required');
  const now = validTime(at, 'current time');
  const nowMs = Date.parse(now);

  if (state.mode === 'paused') {
    return { action: 'stay-off', reason: state.pauseReason ?? 'observation-paused', state };
  }

  if (state.mode === 'off') {
    const restartAt = state.offUntil ?? (state.firstOfficialHeartbeatAt
      ? new Date(Date.parse(validTime(state.firstOfficialHeartbeatAt)) - 15 * 60_000).toISOString()
      : null);
    if (!restartAt || nowMs < Date.parse(validTime(restartAt))) {
      return {
        action: 'stay-off',
        reason: 'waiting-for-midnight-official-schedule',
        retryAt: restartAt,
        state
      };
    }
    const normal = {
      ...state,
      mode: 'normal',
      offUntil: null,
      stoppedAt: null,
      stopReason: null,
      // Keep the protected first :15 slot visible to the normal-mode guard.
      firstOfficialHeartbeatAt: state.firstOfficialHeartbeatAt,
      lastStartedSlot: null
    };
    return decideWorkerSchedule(normal, now, { logicalHeartbeatActive });
  }

  if (state.mode === 'observation' && state.observationEndsAt &&
      nowMs >= Date.parse(validTime(state.observationEndsAt))) {
    const normal = closeExpiredObservationHeartbeat(state, now, state.observationEndsAt);
    return decideWorkerSchedule(normal, now, {
      logicalHeartbeatActive: normal.activeLogicalHeartbeat !== null
    });
  }

  // An observation heartbeat can be left open when its last step is held or
  // waiting on an unavailable inbox. Once midnight has ended observation,
  // close that test heartbeat and let the normal :15/:45 timetable resume.
  if (state.mode === 'normal' && state.observationEndedAt &&
      state.activeLogicalHeartbeat?.mode === 'observation' &&
      nowMs >= Date.parse(validTime(state.observationEndedAt))) {
    const normal = closeExpiredObservationHeartbeat(state, now, state.observationEndedAt);
    return decideWorkerSchedule(normal, now, { logicalHeartbeatActive: false });
  }

  if (state.mode === 'observation') {
    if (logicalHeartbeatActive) {
      return { action: 'continue-logical-heartbeat', reason: 'existing-observation-heartbeat-must-finish', state };
    }
    const dueAt = state.nextObservationAt ? Date.parse(validTime(state.nextObservationAt)) : NaN;
    if (!Number.isFinite(dueAt) || nowMs < dueAt) {
      return { action: 'wait-for-observation-slot', retryAt: state.nextObservationAt, state };
    }
    const slot = new Date(dueAt).toISOString();
    return {
      action: 'start-observation-heartbeat',
      slot,
      state: { ...state, lastStartedSlot: slot }
    };
  }

  if (state.mode === 'normal') {
    const firstOfficialAt = state.firstOfficialHeartbeatAt
      ? Date.parse(validTime(state.firstOfficialHeartbeatAt))
      : NaN;
    if (Number.isFinite(firstOfficialAt) && nowMs < firstOfficialAt) {
      return {
        action: 'wait-for-normal-slot',
        retryAt: state.firstOfficialHeartbeatAt,
        state
      };
    }
    const slot = normalSlotAt(now);
    if (logicalHeartbeatActive) {
      // Cron triggers are wake-ups for the same saved heartbeat, not extra
      // heartbeat jobs to replay later. All real public work (scheduled posts,
      // community comments and notification replies) is already durable in
      // D1 with its own due time. Queueing every :15/:45 slot while a heartbeat
      // is active creates an ever-growing backlog that can starve that work.
      // Discard any slots left by an older build as well: they are stale wakes,
      // not missed public jobs.
      const continuationState = Array.isArray(state.pendingNormalSlots) && state.pendingNormalSlots.length
        ? { ...state, pendingNormalSlots: [] }
        : state;
      return {
        action: 'continue-logical-heartbeat',
        reason: 'existing-heartbeat-must-finish',
        state: continuationState
      };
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
    if (!slot || slot === state.lastStartedSlot) {
      return { action: 'wait-for-normal-slot', state };
    }
    return {
      action: 'start-normal-heartbeat',
      slot,
      state: { ...state, lastStartedSlot: slot }
    };
  }

  throw new TypeError(`unsupported operation mode: ${String(state.mode)}`);
}

export function completeObservationHeartbeat(state, completedAt) {
  if (!state || state.mode !== 'observation') throw new Error('observation mode is not active');
  const at = validTime(completedAt, 'completion time');
  return {
    ...state,
    nextObservationAt: new Date(Date.parse(at) + validInterval(state.observationIntervalMs)).toISOString()
  };
}

export function isObservationEvidenceSuccess(evidence) {
  if (!evidence || typeof evidence !== 'object') return false;
  return evidence.liveMoltbookVerified === true &&
    evidence.fullCycleVerified === true &&
    evidence.publicProfileVerified === true &&
    evidence.postsVerified === true &&
    evidence.commentsVerified === true &&
    evidence.notificationsVerified === true &&
    evidence.resourceAccountingVerified === true &&
    evidence.noUnresolvedErrors === true &&
    evidence.noUnfinishedHeartbeat === true;
}
