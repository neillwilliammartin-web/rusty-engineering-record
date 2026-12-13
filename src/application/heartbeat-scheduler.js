import {
  completeObservationHeartbeat,
  decideWorkerSchedule,
  isObservationEvidenceSuccess,
  lockOperationModeUntilMidnight,
  pauseOperationMode,
  stopObservationMode
} from './operation-mode.js';

function iso(value, label) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${label} must be a valid date`);
  return new Date(ms).toISOString();
}

function logicalId(mode, slot) {
  return `rusty-${mode}-${slot.replace(/[^0-9]/g, '')}`;
}

async function persist(repository, previous, next) {
  const result = await repository.saveOperationModeState(next, previous.version ?? 0);
  if (result?.saved !== true) throw new Error('operation mode save was not confirmed');
  return result.state;
}

const MAX_NORMAL_LOGICAL_HEARTBEAT_AGE_MS = 30 * 60_000;
const MAX_OBSERVATION_LOGICAL_HEARTBEAT_AGE_MS = 60 * 60_000;

function logicalHeartbeatAgeLimit(mode) {
  return mode === 'normal'
    ? MAX_NORMAL_LOGICAL_HEARTBEAT_AGE_MS
    : MAX_OBSERVATION_LOGICAL_HEARTBEAT_AGE_MS;
}

function logicalHeartbeatDeadlineReason(mode) {
  return mode === 'normal'
    ? 'logical-heartbeat-slot-window-ended'
    : 'logical-heartbeat-time-limit-reached';
}
const MAX_SCHEDULED_WAKE_LAG_MS = 5 * 60_000;

async function closeAgedLogicalHeartbeat(repository, previous, heartbeat, now, reason, ageMs = null) {
  const note = reason === 'logical-heartbeat-start-time-unknown'
    ? 'This heartbeat had no readable start time, so it was closed safely. Unfinished work remains queued or held.'
    : reason === 'logical-heartbeat-slot-window-ended'
      ? 'This normal heartbeat reached the end of its 30-minute :15/:45 slot. Unfinished work remains queued or held for the next heartbeat.'
      : 'This observation heartbeat reached its 60-minute safety limit. Unfinished work remains queued or held for the next heartbeat.';
  const next = {
    ...previous,
    activeLogicalHeartbeat: null,
    lastLogicalHeartbeat: {
      ...heartbeat,
      status: 'completed-with-holds',
      finishedAt: now,
      reason
    }
  };
  const saved = await persist(repository, previous, next);

  if (typeof repository.getHeartbeatReport === 'function' &&
      typeof repository.saveHeartbeatReport === 'function') {
    try {
      const report = await repository.getHeartbeatReport(heartbeat.id);
      if (report && report.status === 'in-progress') {
        const problems = Array.isArray(report.problems) ? report.problems : [];
        await repository.saveHeartbeatReport({
          ...report,
          status: 'completed-with-holds',
          finishedAt: now,
          updatedAt: now,
          statusText: note,
          problems: [...problems, reason],
          whatHappened: [report.whatHappened, note]
            .filter(value => typeof value === 'string' && value.trim()).join(' ')
        });
      }
    } catch { /* A report problem must not block the normal timetable. */ }
  }
  if (typeof repository.recordHeartbeatEvent === 'function') {
    try {
      await repository.recordHeartbeatEvent({
        id: `${heartbeat.id}:logical-heartbeat-closed`,
        heartbeatId: heartbeat.id,
        at: now,
        type: reason === 'logical-heartbeat-slot-window-ended' ? reason : 'logical-heartbeat-time-limit-reached',
        description: note,
        details: {
          reason,
          startedAt: heartbeat.startedAt ?? heartbeat.scheduledSlot ?? null,
          ageMs: Number.isFinite(ageMs) ? ageMs : null,
          unfinishedWorkPreserved: true
        }
      });
    } catch { /* Event history must not block the normal timetable. */ }
  }
  return saved;
}

async function recordObservationDeadline(repository, heartbeat, deadline, now) {
  const note = 'The observation window ended at midnight. Any unfinished jobs remain safely queued or held for the normal :15/:45 timetable.';
  if (typeof repository.getHeartbeatReport === 'function' && typeof repository.saveHeartbeatReport === 'function') {
    try {
      const report = await repository.getHeartbeatReport(heartbeat.id);
      if (report && report.status === 'in-progress') {
        await repository.saveHeartbeatReport({
          ...report,
          status: 'completed-with-holds',
          finishedAt: deadline,
          updatedAt: now,
          statusText: note,
          whatHappened: [report.whatHappened, note].filter(value => typeof value === 'string' && value.trim()).join(' ')
        });
      }
    } catch { /* Report history must not block the normal timetable. */ }
  }
  if (typeof repository.recordHeartbeatEvent === 'function') {
    try {
      await repository.recordHeartbeatEvent({
        id: `${heartbeat.id}:observation-deadline`,
        heartbeatId: heartbeat.id,
        at: deadline,
        type: 'observation-deadline-reached',
        description: note,
        details: { observationEndedAt: deadline, unfinishedWorkPreserved: true }
      });
    } catch { /* Event history must not block the normal timetable. */ }
  }
}

export async function runScheduledHeartbeatStep({
  repository, runStep, at, wakeAt = at, runId = null, observationEvidence = null
}) {
  if (!repository || typeof repository.getOperationModeState !== 'function' ||
      typeof repository.saveOperationModeState !== 'function') {
    throw new TypeError('persistent operation mode storage is required');
  }
  if (typeof runStep !== 'function') throw new TypeError('one-step heartbeat runner is required');
  const now = iso(at, 'current time');
  const wakeTime = iso(wakeAt, 'scheduled wake time');
  const wakeSlot = new Date(Math.floor(Date.parse(wakeTime) / 60_000) * 60_000).toISOString();
  const wakeMinute = new Date(wakeSlot).getUTCMinutes();
  const workProfile = wakeMinute === 15 ? 'a' : wakeMinute === 45 ? 'b' : 'all';
  let original = await repository.getOperationModeState();
  let active = original.activeLogicalHeartbeat ?? null;
  let logicalHeartbeatClosed = false;
  let logicalHeartbeatCloseReason = null;
  if (active) {
    const observationDeadline = active.mode === 'observation'
      ? original.observationEndedAt ?? original.observationEndsAt
      : null;
    const observationDeadlinePassed = observationDeadline &&
      Number.isFinite(Date.parse(observationDeadline)) &&
      Date.parse(now) >= Date.parse(observationDeadline);
    // The scheduled slot is immutable across Worker restarts and continuations.
    // A refreshed step-start time must not extend one heartbeat indefinitely.
    const startedAtMs = Date.parse(active.scheduledSlot ?? active.startedAt ?? '');
    const ageMs = Number.isFinite(startedAtMs) ? Date.parse(now) - startedAtMs : null;
    const ageLimitMs = logicalHeartbeatAgeLimit(active.mode);
    const closeReason = observationDeadlinePassed
      ? null
      : !Number.isFinite(startedAtMs)
        ? 'logical-heartbeat-start-time-unknown'
        : ageMs >= ageLimitMs
          ? logicalHeartbeatDeadlineReason(active.mode)
          : null;
    if (closeReason) {
      logicalHeartbeatCloseReason = closeReason;
      original = await closeAgedLogicalHeartbeat(
        repository, original, active, now, closeReason, ageMs
      );
      active = null;
      logicalHeartbeatClosed = true;
      if (closeReason === 'logical-heartbeat-slot-window-ended' &&
          Array.isArray(original.pendingNormalSlots)) {
        const currentSlotMs = Date.parse(wakeSlot);
        const remainingSlots = original.pendingNormalSlots.filter(slot => {
          const slotMs = Date.parse(slot);
          return Number.isFinite(slotMs) && slotMs >= currentSlotMs;
        });
        if (remainingSlots.length !== original.pendingNormalSlots.length) {
          original = await persist(repository, original, {
            ...original,
            pendingNormalSlots: remainingSlots
          });
        }
      }
    }
  }
  // Cloudflare's scheduledTime is the authoritative slot even when the
  // Worker starts a little late. Honour it for normal mode within a short
  // delivery window; never replay a stale wake several minutes later.
  const wakeLagMs = Date.parse(now) - Date.parse(wakeSlot);
  const decisionAt = original.mode === 'normal' &&
    wakeLagMs >= 0 && wakeLagMs <= MAX_SCHEDULED_WAKE_LAG_MS
    ? wakeSlot : now;
  let decision = decideWorkerSchedule(original, decisionAt, {
    logicalHeartbeatActive: active !== null
  });
  // A :15/:45 wake that closes the previous 30-minute window owns the new
  // profile slot. Never let a stale queued :30 slot steal that wake.
  if (logicalHeartbeatClosed &&
      logicalHeartbeatCloseReason === 'logical-heartbeat-slot-window-ended' &&
      original.mode === 'normal' && decisionAt === wakeSlot &&
      (wakeMinute === 15 || wakeMinute === 45) &&
      wakeSlot !== original.lastStartedSlot) {
    decision = {
      action: 'start-normal-heartbeat',
      slot: wakeSlot,
      state: { ...original, pendingNormalSlots: [], lastStartedSlot: wakeSlot }
    };
  }
  const observationClosed = active?.mode === 'observation' &&
    decision.state?.activeLogicalHeartbeat === null &&
    decision.state?.lastLogicalHeartbeat?.id === active.id &&
    decision.state?.lastLogicalHeartbeat?.reason === 'observation-deadline-reached';
  if (observationClosed) {
    const deadline = original.observationEndedAt ?? original.observationEndsAt;
    await recordObservationDeadline(repository, active, iso(deadline, 'observation deadline'), now);
  }

  if (!['start-normal-heartbeat', 'start-observation-heartbeat', 'continue-logical-heartbeat'].includes(decision.action)) {
    if (decision.state !== original) await persist(repository, original, decision.state);
    return { ...decision, ran: false, observationClosed, logicalHeartbeatClosed };
  }

  let nextState = decision.state;
  let heartbeat = active;
  if (decision.action !== 'continue-logical-heartbeat') {
    heartbeat = {
      id: logicalId(decision.action === 'start-observation-heartbeat' ? 'observation' : 'normal', decision.slot),
      scheduledSlot: decision.slot,
      startedAt: now,
      mode: decision.action === 'start-observation-heartbeat' ? 'observation' : 'normal'
    };
    nextState = { ...nextState, activeLogicalHeartbeat: heartbeat };
  }
  let persisted;
  try {
    persisted = await persist(repository, original, nextState);
  } catch (error) {
    if (!/operation mode update not confirmed/.test(String(error?.message ?? error))) throw error;

    // A second Cron wake can read the same empty state before the first one
    // saves its logical heartbeat. The winner owns this slot; the loser must
    // yield safely rather than crashing or starting a duplicate heartbeat.
    const latest = await repository.getOperationModeState();
    const activeNow = latest.activeLogicalHeartbeat ?? null;
    if (activeNow) {
      const refreshed = decideWorkerSchedule(latest, decisionAt, { logicalHeartbeatActive: true });
      if (refreshed.state !== latest) {
        try {
          await persist(repository, latest, refreshed.state);
        } catch (queueError) {
          if (!/operation mode update not confirmed/.test(String(queueError?.message ?? queueError))) throw queueError;
          // Another wake has already advanced the same shared state. Its
          // durable state wins; do not retry a public action from this wake.
        }
      }
      return {
        action: 'yield-to-active-heartbeat',
        ran: false,
        reason: 'another scheduled wake already owns the active heartbeat',
        logicalHeartbeatId: activeNow.id,
        state: await repository.getOperationModeState()
      };
    }

    const claimedSlot = heartbeat?.scheduledSlot ?? decision.slot ?? null;
    if (claimedSlot && (latest.lastStartedSlot === claimedSlot ||
        latest.lastLogicalHeartbeat?.scheduledSlot === claimedSlot)) {
      return {
        action: 'yield-to-completed-heartbeat',
        ran: false,
        reason: 'another scheduled wake already claimed this slot',
        logicalHeartbeatId: latest.lastLogicalHeartbeat?.id ?? null,
        state: latest
      };
    }
    throw error;
  }
  const workerRunId = runId ?? `${heartbeat.id}-worker-${now.replace(/[^0-9]/g, '')}`;
  const heartbeatStartMs = Date.parse(heartbeat.scheduledSlot ?? heartbeat.startedAt ?? '');
  const deadlineReason = logicalHeartbeatDeadlineReason(heartbeat.mode);
  const deadlineAt = Number.isFinite(heartbeatStartMs)
    ? new Date(heartbeatStartMs + logicalHeartbeatAgeLimit(heartbeat.mode)).toISOString() : null;

  let result;
  try {
    result = await runStep({
      runId: workerRunId,
      logicalHeartbeatId: heartbeat.id,
      scheduledSlot: heartbeat.scheduledSlot,
      operationMode: heartbeat.mode,
      isContinuation: decision.action === 'continue-logical-heartbeat',
      wakeSlot,
      workProfile,
      researchProfilesCompleted: heartbeat.completedResearchProfiles ?? [],
      researchProfilesAttempted: (heartbeat.researchProfileRuns ?? [])
        .filter(item => item.wakeSlot === wakeSlot && ['a', 'b'].includes(item.profile))
        .map(item => item.profile),
      notificationSyncSummary: heartbeat.notificationSyncSummary ?? null,
      profileCheckSummary: heartbeat.profileCheckSummary ?? null,
      deadlineAt,
      deadlineReason
    });
  } catch (error) {
    const reason = String(error?.message ?? 'unknown error').slice(0, 240);
    const errorName = String(error?.name ?? 'Error').slice(0, 80);
    const latest = await repository.getOperationModeState();
    const paused = pauseOperationMode(latest, now, `Heartbeat step failed: ${reason}`);
    await persist(repository, latest, paused);
    // An unexpected step failure must be visible in the durable heartbeat
    // history. Previously the whole agent paused but the actual cause vanished
    // from the report, making the next recovery guesswork.
    if (typeof repository.recordHeartbeatEvent === 'function') {
      try {
        await repository.recordHeartbeatEvent({
          id: workerRunId + ':worker-step-failed',
          heartbeatId: heartbeat.id,
          at: now,
          type: 'worker-step-failed',
          description: 'Rusty paused safely after an unexpected heartbeat step error: ' + reason,
          details: {
            workerRunId, wakeSlot, scheduledSlot: heartbeat.scheduledSlot,
            errorName, reason, operationMode: heartbeat.mode
          }
        });
      } catch { /* Error telemetry must not hide the original failure. */ }
    }
    return {
      action: 'paused-after-error',
      ran: false,
      logicalHeartbeatId: heartbeat.id,
      reason,
      errorName,
      error
    };
  }

  if (result?.logicalHeartbeatDeadlineReached === true) {
    const deadlineFinishedAt = iso(
      result?.heartbeatFinishedAt ?? result?.heartbeatReport?.finishedAt ?? now,
      'heartbeat deadline completion time'
    );
    const latest2 = await repository.getOperationModeState();
    if (latest2.activeLogicalHeartbeat?.id === heartbeat.id) {
      const startMs = Date.parse(heartbeat.scheduledSlot ?? heartbeat.startedAt ?? '');
      const ageMs = Number.isFinite(startMs) ? Date.parse(deadlineFinishedAt) - startMs : null;
      await closeAgedLogicalHeartbeat(
        repository,
        latest2,
        latest2.activeLogicalHeartbeat,
        deadlineFinishedAt,
        deadlineReason,
        ageMs
      );
    }
    return {
      action: deadlineReason,
      ran: true,
      logicalHeartbeatClosed: true,
      logicalHeartbeatId: heartbeat.id,
      finishedAt: deadlineFinishedAt,
      deadlineAt
    };
  }

  const completedAt = iso(result?.heartbeatReport?.finishedAt ?? now, 'heartbeat step time');
  const status = result?.heartbeatReport?.status ?? 'in-progress';
  const stepStatus = result?.heartbeatStatus ?? result?.status;
  let latest = await repository.getOperationModeState();
  // Persist the inbox result and its scheduled wake key. Repeated steps in one
  // Cron delivery reuse it, while a later :15/:45 wake must check the inbox again.
  if (latest.activeLogicalHeartbeat?.id === heartbeat.id &&
      result?.profileCheck && typeof result.profileCheck.available === 'boolean') {
    latest = {
      ...latest,
      activeLogicalHeartbeat: {
        ...latest.activeLogicalHeartbeat,
        profileCheckSummary: { ...result.profileCheck, wakeSlot }
      }
    };
  }
  const researchProfileAttempted = result?.researchProfileAttempted ??
    (['a', 'b'].includes(result?.researchProfileCompleted) ? result.researchProfileCompleted : null);
  if (latest.activeLogicalHeartbeat?.id === heartbeat.id &&
      ['a', 'b'].includes(researchProfileAttempted)) {
    const profile = researchProfileAttempted;
    const profileStatus = result.researchProfileStatus ??
      (result.researchProfileCompleted === profile ? 'completed' : 'failed');
    const previousRuns = latest.activeLogicalHeartbeat.researchProfileRuns ?? [];
    const runKey = profile + ':' + wakeSlot;
    const run = {
      profile, wakeSlot, completedAt, status: profileStatus,
      completed: result.researchProfileCompleted === profile,
      summary: {
        agentsFound: Number(result.research?.agentsFound ?? 0),
        discussionsFound: Number(result.research?.discussionsFound ?? 0),
        initialThreadsChecked: Number(result.research?.initialThreadsChecked ?? 0),
        initialCommentsQueued: Number(result.research?.initialCommentsQueued ?? 0),
        initialCommentsSkipped: Number(result.research?.initialCommentsSkipped ?? 0),
        feedItemsFound: Number(result.research?.feedItemsFound ?? 0),
        feedScans: Number(result.research?.feedScans?.length ?? 0),
        warnings: Number(result.research?.warnings?.length ?? 0)
      }
    };
    const researchProfileRuns = [...previousRuns.filter(item => profile + ':' + item.wakeSlot !== runKey), run].slice(-8);
    const completedResearchProfiles = result.researchProfileCompleted === profile
      ? [...new Set([...(latest.activeLogicalHeartbeat.completedResearchProfiles ?? []), profile])]
      : [...(latest.activeLogicalHeartbeat.completedResearchProfiles ?? [])];
    latest = { ...latest, activeLogicalHeartbeat: {
      ...latest.activeLogicalHeartbeat, completedResearchProfiles, researchProfileRuns
    } };
  }
  if (latest.activeLogicalHeartbeat?.id === heartbeat.id &&
      typeof result?.notificationSync?.available === 'boolean') {
    latest = {
      ...latest,
      activeLogicalHeartbeat: {
        ...latest.activeLogicalHeartbeat,
        notificationSyncSummary: {
          available: result.notificationSync.available,
          checkedAt: completedAt,
          reason: result.notificationSync.reason ?? null,
          wakeSlot: result.notificationSync.wakeSlot ?? wakeSlot,
          postsRemainingInPage: result.notificationSync.postsRemainingInPage === true,
          commentPagesRemaining: result.notificationSync.commentPagesRemaining === true,
          notificationPagesRemaining: result.notificationSync.notificationPagesRemaining === true,
          paginationCursorUnavailable: result.notificationSync.paginationCursorUnavailable === true
        }
      }
    };
  }
  let finalState = latest;

  if (stepStatus === 'held' && heartbeat.mode === 'normal') {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...(latest.activeLogicalHeartbeat?.id === heartbeat.id ? latest.activeLogicalHeartbeat : heartbeat),
        status: 'completed-with-holds',
        finishedAt: completedAt,
        reason: result?.reason ?? result?.heartbeatReport?.problems?.[0] ?? stepStatus
      }
    };
  } else if (result?.reason === 'three-comment-per-heartbeat-limit-reached' ||
      result?.result?.reason === 'three-comment-per-heartbeat-limit-reached') {
    // The three-comment cap is per logical heartbeat. The remaining comments
    // have been safely deferred to the next :15/:45 wake, so close this logical
    // heartbeat now. Keeping it active would carry its exhausted counter into
    // later Cron wakes and strand those deferred comments indefinitely.
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...(latest.activeLogicalHeartbeat?.id === heartbeat.id ? latest.activeLogicalHeartbeat : heartbeat),
        status: 'completed-with-holds',
        finishedAt: completedAt,
        reason: 'three-comment-per-heartbeat-limit-reached'
      }
    };
  } else if (status === 'allowance-exhausted') {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...(latest.activeLogicalHeartbeat?.id === heartbeat.id ? latest.activeLogicalHeartbeat : heartbeat), status, finishedAt: completedAt,
        reason: 'daily allowance exhausted'
      }
    };
    finalState = lockOperationModeUntilMidnight(finalState, completedAt);
  } else if (status === 'completed') {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...(latest.activeLogicalHeartbeat?.id === heartbeat.id ? latest.activeLogicalHeartbeat : heartbeat),
        status, finishedAt: completedAt, reason: null
      }
    };
    if (heartbeat.mode === 'observation' && finalState.mode === 'observation') {
      finalState = completeObservationHeartbeat(finalState, completedAt);
      if (isObservationEvidenceSuccess(observationEvidence)) {
        finalState = stopObservationMode(finalState, completedAt, 'evidence-success');
      }
    }
  } else if (
    heartbeat.mode === 'observation' &&
    status === 'held' &&
    result?.transportOutcome === 'rejected' &&
    result?.resolution?.state === 'not-visible' &&
    result?.resolution?.retryable === false &&
    result?.resolution?.reason === 'platform-rejected' &&
    result?.profileCheck?.available === true
  ) {
    // Moltbook clearly rejected this one public action. Keep the action held,
    // but let the same live observation heartbeat continue with other work.
    finalState = {
      ...latest,
      mode: 'observation',
      activeLogicalHeartbeat: latest.activeLogicalHeartbeat ?? heartbeat,
      pausedAt: null,
      pauseReason: null,
      pausedFromMode: null
    };
  } else if (['completed-with-holds', 'held'].includes(status)) {
    // A held public action is not a reason to stop Rusty altogether. The held
    // job stays held (so an uncertain write cannot be repeated), while the
    // same logical heartbeat can continue with independent safe work.
    finalState = {
      ...latest,
      activeLogicalHeartbeat: latest.activeLogicalHeartbeat ?? heartbeat,
      pausedAt: null,
      pauseReason: null,
      pausedFromMode: null
    };
  } else if (['paused', 'failed'].includes(status)) {
    finalState = pauseOperationMode(latest, completedAt,
      result?.heartbeatReport?.statusText ?? `Heartbeat needs investigation: ${status}`);
  }

  const savedState = await persist(repository, latest, finalState);
  if (['a', 'b'].includes(researchProfileAttempted) && typeof repository.recordHeartbeatEvent === 'function') {
    const profile = researchProfileAttempted;
    const completed = result.researchProfileCompleted === profile;
    try {
      await repository.recordHeartbeatEvent({
        id: heartbeat.id + ':research-profile:' + profile + ':' + wakeSlot,
        heartbeatId: heartbeat.id, at: completedAt,
        type: completed ? 'research-profile-completed' : 'research-profile-failed',
        description: 'Research Profile ' + profile.toUpperCase() + (completed ? ' completed' : ' did not complete') + ' for scheduled wake ' + wakeSlot + '.',
        details: {
          workerRunId, wakeSlot, profile,
          status: result.researchProfileStatus ?? (completed ? 'completed' : 'failed'), completed,
          summary: (savedState.lastLogicalHeartbeat?.id === heartbeat.id
            ? savedState.lastLogicalHeartbeat.researchProfileRuns
            : savedState.activeLogicalHeartbeat?.id === heartbeat.id
              ? savedState.activeLogicalHeartbeat.researchProfileRuns : [])?.find(item => item.profile === profile && item.wakeSlot === wakeSlot)?.summary ?? null
        }
      });
    } catch { /* Research telemetry must not stop the scheduled timetable. */ }
  }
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
    ...(result?.conservativeWriteGapStartedAt
      ? { conservativeWriteGapStartedAt: result.conservativeWriteGapStartedAt }
      : {}),
    result
  };
}
