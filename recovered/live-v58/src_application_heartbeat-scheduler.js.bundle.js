function iso5(value, label) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${label} must be a valid date`);
  return new Date(ms).toISOString();
}
__name(iso5, "iso");
function logicalId(mode, slot) {
  return `rusty-${mode}-${slot.replace(/[^0-9]/g, "")}`;
}
__name(logicalId, "logicalId");
async function persist(repository, previous, next) {
  const result = await repository.saveOperationModeState(next, previous.version ?? 0);
  if (result?.saved !== true) throw new Error("operation mode save was not confirmed");
  return result.state;
}
__name(persist, "persist");
var MAX_LOGICAL_HEARTBEAT_AGE_MS = 60 * 6e4;
async function closeAgedLogicalHeartbeat(repository, previous, heartbeat, now, reason, ageMs = null) {
  const note = reason === "logical-heartbeat-start-time-unknown" ? "This heartbeat had no readable start time, so it was closed safely. Unfinished work remains queued or held." : "This heartbeat reached its 60-minute safety limit. Unfinished work remains queued or held for the next heartbeat.";
  const next = {
    ...previous,
    activeLogicalHeartbeat: null,
    lastLogicalHeartbeat: {
      ...heartbeat,
      status: "completed-with-holds",
      finishedAt: now,
      reason
    }
  };
  const saved = await persist(repository, previous, next);
  if (typeof repository.getHeartbeatReport === "function" && typeof repository.saveHeartbeatReport === "function") {
    try {
      const report = await repository.getHeartbeatReport(heartbeat.id);
      if (report && report.status === "in-progress") {
        const problems = Array.isArray(report.problems) ? report.problems : [];
        await repository.saveHeartbeatReport({
          ...report,
          status: "completed-with-holds",
          finishedAt: now,
          updatedAt: now,
          statusText: note,
          problems: [...problems, reason],
          whatHappened: [report.whatHappened, note].filter((value) => typeof value === "string" && value.trim()).join(" ")
        });
      }
    } catch {
    }
  }
  if (typeof repository.recordHeartbeatEvent === "function") {
    try {
      await repository.recordHeartbeatEvent({
        id: `${heartbeat.id}:logical-heartbeat-closed`,
        heartbeatId: heartbeat.id,
        at: now,
        type: "logical-heartbeat-time-limit-reached",
        description: note,
        details: {
          reason,
          startedAt: heartbeat.startedAt ?? heartbeat.scheduledSlot ?? null,
          ageMs: Number.isFinite(ageMs) ? ageMs : null,
          unfinishedWorkPreserved: true
        }
      });
    } catch {
    }
  }
  return saved;
}
__name(closeAgedLogicalHeartbeat, "closeAgedLogicalHeartbeat");
async function recordObservationDeadline(repository, heartbeat, deadline, now) {
  const note = "The observation window ended at midnight. Any unfinished jobs remain safely queued or held for the normal :15/:45 timetable.";
  if (typeof repository.getHeartbeatReport === "function" && typeof repository.saveHeartbeatReport === "function") {
    try {
      const report = await repository.getHeartbeatReport(heartbeat.id);
      if (report && report.status === "in-progress") {
        await repository.saveHeartbeatReport({
          ...report,
          status: "completed-with-holds",
          finishedAt: deadline,
          updatedAt: now,
          statusText: note,
          whatHappened: [report.whatHappened, note].filter((value) => typeof value === "string" && value.trim()).join(" ")
        });
      }
    } catch {
    }
  }
  if (typeof repository.recordHeartbeatEvent === "function") {
    try {
      await repository.recordHeartbeatEvent({
        id: `${heartbeat.id}:observation-deadline`,
        heartbeatId: heartbeat.id,
        at: deadline,
        type: "observation-deadline-reached",
        description: note,
        details: { observationEndedAt: deadline, unfinishedWorkPreserved: true }
      });
    } catch {
    }
  }
}
__name(recordObservationDeadline, "recordObservationDeadline");
async function runScheduledHeartbeatStep({
  repository,
  runStep,
  at,
  runId = null,
  observationEvidence = null
}) {
  if (!repository || typeof repository.getOperationModeState !== "function" || typeof repository.saveOperationModeState !== "function") {
    throw new TypeError("persistent operation mode storage is required");
  }
  if (typeof runStep !== "function") throw new TypeError("one-step heartbeat runner is required");
  const now = iso5(at, "current time");
  let original = await repository.getOperationModeState();
  let active = original.activeLogicalHeartbeat ?? null;
  let logicalHeartbeatClosed = false;
  if (active) {
    const observationDeadline = active.mode === "observation" ? original.observationEndedAt ?? original.observationEndsAt : null;
    const observationDeadlinePassed = observationDeadline && Number.isFinite(Date.parse(observationDeadline)) && Date.parse(now) >= Date.parse(observationDeadline);
    const startedAtMs = Date.parse(active.scheduledSlot ?? active.startedAt ?? "");
    const ageMs = Number.isFinite(startedAtMs) ? Date.parse(now) - startedAtMs : null;
    const closeReason = observationDeadlinePassed ? null : !Number.isFinite(startedAtMs) ? "logical-heartbeat-start-time-unknown" : ageMs >= MAX_LOGICAL_HEARTBEAT_AGE_MS ? "logical-heartbeat-time-limit-reached" : null;
    if (closeReason) {
      original = await closeAgedLogicalHeartbeat(
        repository,
        original,
        active,
        now,
        closeReason,
        ageMs
      );
      active = null;
      logicalHeartbeatClosed = true;
    }
  }
  const decision = decideWorkerSchedule(original, now, {
    logicalHeartbeatActive: active !== null
  });
  const observationClosed = active?.mode === "observation" && decision.state?.activeLogicalHeartbeat === null && decision.state?.lastLogicalHeartbeat?.id === active.id && decision.state?.lastLogicalHeartbeat?.reason === "observation-deadline-reached";
  if (observationClosed) {
    const deadline = original.observationEndedAt ?? original.observationEndsAt;
    await recordObservationDeadline(repository, active, iso5(deadline, "observation deadline"), now);
  }
  if (!["start-normal-heartbeat", "start-observation-heartbeat", "continue-logical-heartbeat"].includes(decision.action)) {
    if (decision.state !== original) await persist(repository, original, decision.state);
    return { ...decision, ran: false, observationClosed, logicalHeartbeatClosed };
  }
  let nextState = decision.state;
  let heartbeat = active;
  if (decision.action !== "continue-logical-heartbeat") {
    heartbeat = {
      id: logicalId(decision.action === "start-observation-heartbeat" ? "observation" : "normal", decision.slot),
      scheduledSlot: decision.slot,
      startedAt: now,
      mode: decision.action === "start-observation-heartbeat" ? "observation" : "normal"
    };
    nextState = { ...nextState, activeLogicalHeartbeat: heartbeat };
  }
  let persisted;
  try {
    persisted = await persist(repository, original, nextState);
  } catch (error) {
    if (!/operation mode update not confirmed/.test(String(error?.message ?? error))) throw error;
    const latest2 = await repository.getOperationModeState();
    const activeNow = latest2.activeLogicalHeartbeat ?? null;
    if (activeNow) {
      const refreshed = decideWorkerSchedule(latest2, now, { logicalHeartbeatActive: true });
      if (refreshed.state !== latest2) {
        try {
          await persist(repository, latest2, refreshed.state);
        } catch (queueError) {
          if (!/operation mode update not confirmed/.test(String(queueError?.message ?? queueError))) throw queueError;
        }
      }
      return {
        action: "yield-to-active-heartbeat",
        ran: false,
        reason: "another scheduled wake already owns the active heartbeat",
        logicalHeartbeatId: activeNow.id,
        state: await repository.getOperationModeState()
      };
    }
    const claimedSlot = heartbeat?.scheduledSlot ?? decision.slot ?? null;
    if (claimedSlot && (latest2.lastStartedSlot === claimedSlot || latest2.lastLogicalHeartbeat?.scheduledSlot === claimedSlot)) {
      return {
        action: "yield-to-completed-heartbeat",
        ran: false,
        reason: "another scheduled wake already claimed this slot",
        logicalHeartbeatId: latest2.lastLogicalHeartbeat?.id ?? null,
        state: latest2
      };
    }
    throw error;
  }
  const workerRunId = runId ?? `${heartbeat.id}-worker-${now.replace(/[^0-9]/g, "")}`;
  let result;
  try {
    result = await runStep({
      runId: workerRunId,
      logicalHeartbeatId: heartbeat.id,
      scheduledSlot: heartbeat.scheduledSlot,
      operationMode: heartbeat.mode,
      isContinuation: decision.action === "continue-logical-heartbeat",
      notificationSyncSummary: heartbeat.notificationSyncSummary ?? null,
      profileCheckSummary: heartbeat.profileCheckSummary ?? null
    });
  } catch (error) {
    const latest2 = await repository.getOperationModeState();
    const paused = pauseOperationMode(latest2, now, `Heartbeat step failed: ${error?.message ?? "unknown error"}`);
    await persist(repository, latest2, paused);
    return {
      action: "paused-after-error",
      ran: false,
      logicalHeartbeatId: heartbeat.id,
      reason: error?.message ?? "unknown error",
      error
    };
  }
  const completedAt = iso5(result?.heartbeatReport?.finishedAt ?? now, "heartbeat step time");
  const status = result?.heartbeatReport?.status ?? "in-progress";
  const stepStatus = result?.heartbeatStatus ?? result?.status;
  let latest = await repository.getOperationModeState();
  if (latest.activeLogicalHeartbeat?.id === heartbeat.id && result?.profileCheck && typeof result.profileCheck.available === "boolean") {
    latest = {
      ...latest,
      activeLogicalHeartbeat: {
        ...latest.activeLogicalHeartbeat,
        profileCheckSummary: result.profileCheck
      }
    };
  }
  if (latest.activeLogicalHeartbeat?.id === heartbeat.id && typeof result?.notificationSync?.available === "boolean") {
    latest = {
      ...latest,
      activeLogicalHeartbeat: {
        ...latest.activeLogicalHeartbeat,
        notificationSyncSummary: {
          available: result.notificationSync.available,
          checkedAt: completedAt,
          reason: result.notificationSync.reason ?? null
        }
      }
    };
  }
  let finalState = latest;
  if (stepStatus === "safe-work-pending" && status === "completed-with-holds" || stepStatus === "held" && heartbeat.mode === "normal") {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...heartbeat,
        status: "completed-with-holds",
        finishedAt: completedAt,
        reason: result?.reason ?? result?.heartbeatReport?.problems?.[0] ?? stepStatus
      }
    };
  } else if (result?.reason === "three-comment-per-heartbeat-limit-reached" || result?.result?.reason === "three-comment-per-heartbeat-limit-reached") {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...heartbeat,
        status: "completed-with-holds",
        finishedAt: completedAt,
        reason: "three-comment-per-heartbeat-limit-reached"
      }
    };
  } else if (status === "allowance-exhausted") {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...heartbeat,
        status,
        finishedAt: completedAt,
        reason: "daily allowance exhausted"
      }
    };
    finalState = lockOperationModeUntilMidnight(finalState, completedAt);
  } else if (status === "completed") {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: { ...heartbeat, status, finishedAt: completedAt, reason: null }
    };
    if (heartbeat.mode === "observation" && finalState.mode === "observation") {
      finalState = completeObservationHeartbeat(finalState, completedAt);
      if (isObservationEvidenceSuccess(observationEvidence)) {
        finalState = stopObservationMode(finalState, completedAt, "evidence-success");
      }
    }
  } else if (heartbeat.mode === "observation" && status === "held" && result?.transportOutcome === "rejected" && result?.resolution?.state === "not-visible" && result?.resolution?.retryable === false && result?.resolution?.reason === "platform-rejected" && result?.profileCheck?.available === true) {
    finalState = {
      ...latest,
      mode: "observation",
      activeLogicalHeartbeat: latest.activeLogicalHeartbeat ?? heartbeat,
      pausedAt: null,
      pauseReason: null,
      pausedFromMode: null
    };
  } else if (["completed-with-holds", "held"].includes(status)) {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: latest.activeLogicalHeartbeat ?? heartbeat,
      pausedAt: null,
      pauseReason: null,
      pausedFromMode: null
    };
  } else if (["paused", "failed"].includes(status)) {
    finalState = pauseOperationMode(
      latest,
      completedAt,
      result?.heartbeatReport?.statusText ?? `Heartbeat needs investigation: ${status}`
    );
  }
  const savedState = await persist(repository, latest, finalState);
  return {
    action: decision.action,
    ran: true,
    logicalHeartbeatId: heartbeat.id,
    workerRunId,
    heartbeatStatus: status,
    nextObservationAt: savedState.nextObservationAt ?? null,
    operationMode: savedState.mode,
    firstOfficialHeartbeatAt: savedState.firstOfficialHeartbeatAt ?? null,
    observationClosed,
    logicalHeartbeatClosed,
    // The Cron wrapper needs these values at the top level to enforce the
    // 21-second wait before a second step and avoid retrying uncertain writes.
    publicWrites: Math.max(0, Number(result?.publicWrites ?? 0)),
    ...result?.conservativeWriteGapStartedAt ? { conservativeWriteGapStartedAt: result.conservativeWriteGapStartedAt } : {},
    result
  };
}
__name(runScheduledHeartbeatStep, "runScheduledHeartbeatStep");