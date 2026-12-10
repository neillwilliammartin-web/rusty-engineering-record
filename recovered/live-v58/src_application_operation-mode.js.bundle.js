var MIN_WORKER_WAKE_MS = 6e4;
var DEFAULT_OBSERVATION_INTERVAL_MS = 5 * 6e4;
function validTime2(value, name = "time") {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${name} must be a valid date`);
  return new Date(ms).toISOString();
}
__name(validTime2, "validTime");
function validInterval(value) {
  if (!Number.isFinite(value) || value < MIN_WORKER_WAKE_MS) {
    throw new TypeError("interval must be at least 60 seconds");
  }
  return value;
}
__name(validInterval, "validInterval");
function nextUtcMidnight2(at) {
  const current = new Date(Date.parse(validTime2(at)));
  return Date.UTC(
    current.getUTCFullYear(),
    current.getUTCMonth(),
    current.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );
}
__name(nextUtcMidnight2, "nextUtcMidnight");
function nextDailyOfficialHeartbeat(at) {
  return new Date(nextUtcMidnight2(at) + 15 * 6e4).toISOString();
}
__name(nextDailyOfficialHeartbeat, "nextDailyOfficialHeartbeat");
function normalSlotAt(now) {
  const date2 = new Date(Date.parse(validTime2(now)));
  if (date2.getUTCMinutes() % 15 !== 0) return null;
  date2.setUTCSeconds(0, 0);
  return date2.toISOString();
}
__name(normalSlotAt, "normalSlotAt");
function nextNormalSlotAtOrAfter(now) {
  const currentSlot = normalSlotAt(now);
  const date2 = new Date(Date.parse(validTime2(now)));
  if (currentSlot && !(date2.getUTCHours() === 0 && date2.getUTCMinutes() === 0)) {
    return currentSlot;
  }
  date2.setUTCSeconds(0, 0);
  const nextQuarterHour = Math.ceil(date2.getUTCMinutes() / 15) * 15 || 15;
  if (nextQuarterHour >= 60) {
    date2.setUTCHours(date2.getUTCHours() + 1);
    date2.setUTCMinutes(0);
  } else {
    date2.setUTCMinutes(nextQuarterHour);
  }
  return date2.toISOString();
}
__name(nextNormalSlotAtOrAfter, "nextNormalSlotAtOrAfter");
function closeExpiredObservationHeartbeat(state, now, deadline) {
  const active = state.activeLogicalHeartbeat?.mode === "observation" ? state.activeLogicalHeartbeat : null;
  return {
    ...state,
    mode: "normal",
    nextObservationAt: null,
    observationEndedAt: deadline,
    observationEndsAt: null,
    firstOfficialHeartbeatAt: state.firstOfficialHeartbeatAt ?? nextNormalSlotAtOrAfter(now),
    lastStartedSlot: null,
    // Missed test slots are not replayed. Durable public jobs remain in their
    // own queue and are picked up by the next normal heartbeat.
    pendingNormalSlots: [],
    ...active ? {
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...active,
        status: "completed-with-holds",
        finishedAt: deadline,
        reason: "observation-deadline-reached"
      }
    } : {}
  };
}
__name(closeExpiredObservationHeartbeat, "closeExpiredObservationHeartbeat");
function createOperationModeState() {
  return {
    mode: "normal",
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
__name(createOperationModeState, "createOperationModeState");
function startObservationMode(state, at, intervalMs = DEFAULT_OBSERVATION_INTERVAL_MS) {
  if (!state || typeof state !== "object") throw new TypeError("operation mode state required");
  const startedAt = validTime2(at, "start time");
  const interval = validInterval(intervalMs);
  if (state.mode === "observation") throw new Error("observation mode is already active");
  if (state.activeLogicalHeartbeat) throw new Error("cannot start observation while a logical heartbeat is active");
  return {
    ...createOperationModeState(),
    ...state,
    mode: "observation",
    observationIntervalMs: interval,
    observationStartedAt: startedAt,
    observationEndsAt: new Date(nextUtcMidnight2(startedAt)).toISOString(),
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
__name(startObservationMode, "startObservationMode");
function pauseOperationMode(state, at, reason) {
  if (!state || !["normal", "observation"].includes(state.mode)) {
    throw new Error("operation mode is not active");
  }
  if (typeof reason !== "string" || !reason.trim()) throw new TypeError("pause reason required");
  return {
    ...state,
    mode: "paused",
    pausedFromMode: state.mode,
    pausedAt: validTime2(at, "pause time"),
    pauseReason: reason.trim(),
    nextObservationAt: null
  };
}
__name(pauseOperationMode, "pauseOperationMode");
function resumeOperationMode(state, at) {
  if (!state || state.mode !== "paused" || !["normal", "observation"].includes(state.pausedFromMode)) {
    throw new Error("operation mode is not paused");
  }
  const resumedAt = validTime2(at, "resume time");
  const mode = state.pausedFromMode;
  return {
    ...state,
    mode,
    nextObservationAt: mode === "observation" && !state.activeLogicalHeartbeat ? resumedAt : state.nextObservationAt,
    lastStartedSlot: mode === "normal" ? state.lastStartedSlot : null,
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null
  };
}
__name(resumeOperationMode, "resumeOperationMode");
function stopObservationMode(state, at, reason, { logicalHeartbeatActive = false } = {}) {
  if (!state || !(state.mode === "observation" || state.mode === "paused" && state.pausedFromMode === "observation")) {
    throw new Error("observation mode is not active or paused");
  }
  if (logicalHeartbeatActive) throw new Error("cannot switch off while a logical heartbeat is still active");
  if (!["evidence-success", "allowance-exhausted"].includes(reason)) {
    throw new TypeError("a recognised observation stop reason is required");
  }
  const stoppedAt = validTime2(at, "stop time");
  const offUntil = new Date(nextUtcMidnight2(stoppedAt)).toISOString();
  const firstOfficialHeartbeatAt = new Date(Date.parse(offUntil) + 15 * 6e4).toISOString();
  return {
    ...state,
    mode: "off",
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
__name(stopObservationMode, "stopObservationMode");
function lockOperationModeUntilMidnight(state, at, reason = "allowance-exhausted") {
  if (!state || !["normal", "observation", "paused"].includes(state.mode)) {
    throw new Error("operation mode cannot be locked from its current state");
  }
  if (reason !== "allowance-exhausted") throw new TypeError("allowance-exhausted is the only automatic daily lock reason");
  const lockedAt = validTime2(at, "lock time");
  const firstOfficialHeartbeatAt = nextDailyOfficialHeartbeat(lockedAt);
  return {
    ...state,
    mode: "off",
    stoppedAt: lockedAt,
    stopReason: reason,
    nextObservationAt: null,
    observationEndsAt: null,
    firstOfficialHeartbeatAt,
    offUntil: new Date(nextUtcMidnight2(lockedAt)).toISOString(),
    lastStartedSlot: null,
    pendingNormalSlots: [],
    activeLogicalHeartbeat: null,
    pausedAt: null,
    pauseReason: null,
    pausedFromMode: null
  };
}
__name(lockOperationModeUntilMidnight, "lockOperationModeUntilMidnight");
function decideWorkerSchedule(state, at, { logicalHeartbeatActive = false } = {}) {
  if (!state || typeof state !== "object") throw new TypeError("operation mode state required");
  const now = validTime2(at, "current time");
  const nowMs = Date.parse(now);
  if (state.mode === "paused") {
    return { action: "stay-off", reason: state.pauseReason ?? "observation-paused", state };
  }
  if (state.mode === "off") {
    const restartAt = state.offUntil ?? (state.firstOfficialHeartbeatAt ? new Date(Date.parse(validTime2(state.firstOfficialHeartbeatAt)) - 15 * 6e4).toISOString() : null);
    if (!restartAt || nowMs < Date.parse(validTime2(restartAt))) {
      return {
        action: "stay-off",
        reason: "waiting-for-midnight-official-schedule",
        retryAt: restartAt,
        state
      };
    }
    const normal = {
      ...state,
      mode: "normal",
      offUntil: null,
      // Keep the protected first :15 slot visible to the normal-mode guard.
      firstOfficialHeartbeatAt: state.firstOfficialHeartbeatAt,
      lastStartedSlot: null
    };
    return decideWorkerSchedule(normal, now, { logicalHeartbeatActive });
  }
  if (state.mode === "observation" && state.observationEndsAt && nowMs >= Date.parse(validTime2(state.observationEndsAt))) {
    const normal = closeExpiredObservationHeartbeat(state, now, state.observationEndsAt);
    return decideWorkerSchedule(normal, now, {
      logicalHeartbeatActive: normal.activeLogicalHeartbeat !== null
    });
  }
  if (state.mode === "normal" && state.observationEndedAt && state.activeLogicalHeartbeat?.mode === "observation" && nowMs >= Date.parse(validTime2(state.observationEndedAt))) {
    const normal = closeExpiredObservationHeartbeat(state, now, state.observationEndedAt);
    return decideWorkerSchedule(normal, now, { logicalHeartbeatActive: false });
  }
  if (state.mode === "observation") {
    if (logicalHeartbeatActive) {
      return { action: "continue-logical-heartbeat", reason: "existing-observation-heartbeat-must-finish", state };
    }
    const dueAt = state.nextObservationAt ? Date.parse(validTime2(state.nextObservationAt)) : NaN;
    if (!Number.isFinite(dueAt) || nowMs < dueAt) {
      return { action: "wait-for-observation-slot", retryAt: state.nextObservationAt, state };
    }
    const slot = new Date(dueAt).toISOString();
    return {
      action: "start-observation-heartbeat",
      slot,
      state: { ...state, lastStartedSlot: slot }
    };
  }
  if (state.mode === "normal") {
    const firstOfficialAt = state.firstOfficialHeartbeatAt ? Date.parse(validTime2(state.firstOfficialHeartbeatAt)) : NaN;
    if (Number.isFinite(firstOfficialAt) && nowMs < firstOfficialAt) {
      return {
        action: "wait-for-normal-slot",
        retryAt: state.firstOfficialHeartbeatAt,
        state
      };
    }
    const slot = normalSlotAt(now);
    if (logicalHeartbeatActive) {
      const continuationState = Array.isArray(state.pendingNormalSlots) && state.pendingNormalSlots.length ? { ...state, pendingNormalSlots: [] } : state;
      return {
        action: "continue-logical-heartbeat",
        reason: "existing-heartbeat-must-finish",
        state: continuationState
      };
    }
    const queued = Array.isArray(state.pendingNormalSlots) ? [...state.pendingNormalSlots] : [];
    if (queued.length) {
      const nextSlot = queued.shift();
      return {
        action: "start-normal-heartbeat",
        slot: nextSlot,
        state: { ...state, pendingNormalSlots: queued, lastStartedSlot: nextSlot }
      };
    }
    if (!slot || slot === state.lastStartedSlot) {
      return { action: "wait-for-normal-slot", state };
    }
    return {
      action: "start-normal-heartbeat",
      slot,
      state: { ...state, lastStartedSlot: slot }
    };
  }
  throw new TypeError(`unsupported operation mode: ${String(state.mode)}`);
}
__name(decideWorkerSchedule, "decideWorkerSchedule");
function completeObservationHeartbeat(state, completedAt) {
  if (!state || state.mode !== "observation") throw new Error("observation mode is not active");
  const at = validTime2(completedAt, "completion time");
  return {
    ...state,
    nextObservationAt: new Date(Date.parse(at) + validInterval(state.observationIntervalMs)).toISOString()
  };
}
__name(completeObservationHeartbeat, "completeObservationHeartbeat");
function isObservationEvidenceSuccess(evidence) {
  if (!evidence || typeof evidence !== "object") return false;
  return evidence.liveMoltbookVerified === true && evidence.fullCycleVerified === true && evidence.publicProfileVerified === true && evidence.postsVerified === true && evidence.commentsVerified === true && evidence.notificationsVerified === true && evidence.resourceAccountingVerified === true && evidence.noUnresolvedErrors === true && evidence.noUnfinishedHeartbeat === true;
}
__name(isObservationEvidenceSuccess, "isObservationEvidenceSuccess");