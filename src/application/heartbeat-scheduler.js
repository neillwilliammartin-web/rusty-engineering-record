import { buildHeartbeatReport, classifyErrorDetails, safeErrorSourceCodeFromError } from './heartbeat-reporting.js';
import { getD1DailyResource, isD1DailyResourceLimitError } from '../persistence/d1-resource-errors.js';
import {
  decideWorkerSchedule,
  D1_DAILY_ROW_READ_RESOURCE,
  D1_DAILY_ROW_WRITE_RESOURCE,
  lockOperationModeUntilMidnight,
  normalizeOperationModeState
} from './operation-mode.js';

function iso(value, label) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${label} must be a valid date`);
  return new Date(ms).toISOString();
}

function safeErrorFrame(error) {
  // Wrapped provider/runtime errors can keep the useful frame on a nested
  // cause. Walk only a small bounded cause chain and inspect a bounded stack
  // window; return a basename and coordinates, never a raw path or message.
  const pending = [error];
  const seen = new Set();
  for (let depth = 0; depth < 4 && pending.length > 0; depth += 1) {
    const current = pending.shift();
    if (!current || typeof current !== 'object' || seen.has(current)) continue;
    seen.add(current);
    const stack = typeof current.stack === 'string' ? current.stack : '';
    for (const line of stack.split('\n').slice(1, 129)) {
      const match = line.match(/([^/\\\s()]+\.(?:m?js|cjs)):(\d+):(\d+)/u);
      if (match) return match[1] + ':' + match[2] + ':' + match[3];
    }
    if (current.cause && typeof current.cause === 'object') pending.push(current.cause);
    if (Array.isArray(current.errors)) {
      for (const nested of current.errors.slice(0, 3)) pending.push(nested);
    }
  }
  return null;
}
function logicalId(mode, slot) {
  return `rusty-${mode}-${slot.replace(/[^0-9]/g, '')}`;
}

async function persist(repository, previous, next) {
  const result = await repository.saveOperationModeState(next, previous.version ?? 0);
  if (result?.saved !== true) throw new Error('operation mode save was not confirmed');
  return result.state;
}

async function refreshHeartbeatReportFromEvents(repository, heartbeatId, updatedAt) {
  if (typeof repository.getHeartbeatReport !== 'function' ||
      typeof repository.saveHeartbeatReport !== 'function' ||
      typeof repository.listHeartbeatEvents !== 'function') return;
  const existing = await repository.getHeartbeatReport(heartbeatId);
  if (!existing) return;
  const events = await repository.listHeartbeatEvents(heartbeatId, 500);
  const refreshed = buildHeartbeatReport({
    heartbeatId,
    startedAt: existing.startedAt,
    updatedAt,
    finishedAt: existing.finishedAt ?? null,
    stoppedAt: existing.stoppedAt ?? null,
    status: existing.status,
    scheduledSlot: existing.scheduledSlot ?? null,
    events,
    pendingWork: Array.isArray(existing.stillWaiting) ? existing.stillWaiting : [],
    problems: Array.isArray(existing.problems) ? existing.problems : [],
    resourceUsage: existing.resourceUsage ?? {},
    profileCheck: existing.profileCheck ?? null,
    evidence: existing.evidence ?? {}
  });
  const saved = { ...existing, ...refreshed, updatedAt };
  await repository.saveHeartbeatReport(saved);
  return saved;
}

const MAX_ONLINE_LOGICAL_HEARTBEAT_AGE_MS = 30 * 60_000;

function logicalHeartbeatAgeLimit() { return MAX_ONLINE_LOGICAL_HEARTBEAT_AGE_MS; }
function logicalHeartbeatDeadlineReason() { return 'logical-heartbeat-slot-window-ended'; }
const MAX_SCHEDULED_WAKE_LAG_MS = 5 * 60_000;


async function closeAgedLogicalHeartbeat(repository, previous, heartbeat, now, reason, ageMs = null) {
  const note = reason === 'logical-heartbeat-start-time-unknown'
    ? 'This heartbeat had no readable start time, so it was closed safely. Unfinished work remains queued or held.'
    : reason === 'logical-heartbeat-slot-window-ended'
      ? 'This online heartbeat reached the end of its 30-minute :15/:45 slot. Unfinished work remains queued or held for the next heartbeat.'
      : 'This online heartbeat reached its 30-minute safety limit. Unfinished work remains queued or held for the next heartbeat.';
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
        const whatHappened = [report.whatHappened, note]
          .filter(value => typeof value === 'string' && value.trim()).join(' ');
        if (typeof repository.listHeartbeatEvents === 'function') {
          const events = await repository.listHeartbeatEvents(heartbeat.id, 500);
          const refreshed = buildHeartbeatReport({
            heartbeatId: heartbeat.id,
            startedAt: report.startedAt ?? heartbeat.startedAt,
            updatedAt: now,
            finishedAt: now,
            stoppedAt: report.stoppedAt ?? null,
            status: 'completed-with-holds',
            scheduledSlot: report.scheduledSlot ?? heartbeat.scheduledSlot ?? null,
            events,
            pendingWork: Array.isArray(report.stillWaiting) ? report.stillWaiting : [],
            problems: [...problems, reason],
            resourceUsage: report.resourceUsage ?? {},
            dailyActivity: report.dailyActivity ?? null,
            profileCheck: report.profileCheck ?? null,
            evidence: report.evidence ?? {}
          });
          await repository.saveHeartbeatReport({
            ...report,
            ...refreshed,
            statusText: note,
            problems: [...problems, reason],
            whatHappened
          });
        } else {
          await repository.saveHeartbeatReport({
            ...report,
            status: 'completed-with-holds',
            finishedAt: now,
            updatedAt: now,
            statusText: note,
            problems: [...problems, reason],
            whatHappened
          });
        }
      }
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      /* A report problem must not block the normal timetable. */
    }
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
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      /* Event history must not block the normal timetable. */
    }
  }
  return saved;
}

export async function runScheduledHeartbeatStep({
  repository, runStep, at, wakeAt = at, runId = null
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
  let original;
  try {
    original = normalizeOperationModeState(await repository.getOperationModeState(), now);
  } catch (error) {
    if (!isD1DailyResourceLimitError(error)) throw error;
    // The durable state cannot be read once D1's daily row-read quota is
    // exhausted. Row-write exhaustion is different: stop this wake, but keep
    // the whole Worker ONLINE because durable state remains readable.
    const resourceType = getD1DailyResource(error);
    if (resourceType === 'write') {
      return {
        action: 'stop-current-wake', ran: false, operationMode: 'online',
        heartbeatStatus: 'failed', status: 'failed',
        reason: 'daily-row-write-allowance-exhausted',
        detail: 'Cloudflare D1 daily row-write allowance exhausted.',
        resource: D1_DAILY_ROW_WRITE_RESOURCE,
        errorName: String(error?.name ?? 'Error').slice(0, 80),
        errorCode: 'RST-RES-004',
        errorDescription: "Rusty has used all of today's free database saves. This wake has stopped; Rusty remains online.",
        errorCategory: 'resource', severity: 'warning', retryable: false
      };
    }
    const offline = lockOperationModeUntilMidnight({ mode: 'online' }, now, 'allowance-exhausted', D1_DAILY_ROW_READ_RESOURCE);
    return {
      action: 'stay-off', ran: false, operationMode: 'offline',
      reason: 'daily-resource-allowance-exhausted',
      detail: 'Cloudflare D1 daily row-read allowance exhausted.',
      retryAt: offline.offUntil, state: offline,
      errorName: String(error?.name ?? 'Error').slice(0, 80),
      errorCode: 'RST-RES-001',
      errorDescription: "Rusty has used all of today's free database reads. He will come back after midnight.",
      errorCategory: 'resource', severity: 'warning', retryable: false
    };
  }
  let active = original.activeLogicalHeartbeat ?? null;
  let logicalHeartbeatClosed = false;
  let logicalHeartbeatCloseReason = null;
  let closedLogicalHeartbeatId = null;
  if (active) {
    // The scheduled slot is immutable across Worker restarts and continuations.
    // A refreshed step-start time must not extend one heartbeat indefinitely.
    const startedAtMs = Date.parse(active.scheduledSlot ?? active.startedAt ?? '');
    const ageMs = Number.isFinite(startedAtMs) ? Date.parse(now) - startedAtMs : null;
    const ageLimitMs = logicalHeartbeatAgeLimit(active.mode);
    const closeReason = !Number.isFinite(startedAtMs)
      ? 'logical-heartbeat-start-time-unknown'
      : ageMs >= ageLimitMs ? logicalHeartbeatDeadlineReason() : null;
    if (closeReason) {
      logicalHeartbeatCloseReason = closeReason;
      closedLogicalHeartbeatId = active.id;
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
  const decisionAt = original.mode === 'online' &&
    wakeLagMs >= 0 && wakeLagMs <= MAX_SCHEDULED_WAKE_LAG_MS
    ? wakeSlot : now;
  let decision = decideWorkerSchedule(original, decisionAt, {
    logicalHeartbeatActive: active !== null
  });
  // A :15/:45 wake that closes the previous 30-minute window owns the new
  // profile slot. Never let a stale queued :30 slot steal that wake.
  if (logicalHeartbeatClosed &&
      logicalHeartbeatCloseReason === 'logical-heartbeat-slot-window-ended' &&
      original.mode === 'online' && decisionAt === wakeSlot &&
      (wakeMinute === 15 || wakeMinute === 45) &&
      wakeSlot !== original.lastStartedSlot) {
    decision = {
      action: 'start-normal-heartbeat',
      slot: wakeSlot,
      state: { ...original, pendingNormalSlots: [], lastStartedSlot: wakeSlot }
    };
  }
  if (!['start-normal-heartbeat', 'continue-logical-heartbeat'].includes(decision.action)) {
    if (decision.state !== original) await persist(repository, original, decision.state);
    return { ...decision, ran: false, operationMode: decision.state?.mode ?? original.mode, logicalHeartbeatClosed, logicalHeartbeatCloseReason, closedLogicalHeartbeatId };
  }

  let nextState = decision.state;
  let heartbeat = active;
  if (decision.action !== 'continue-logical-heartbeat') {
    heartbeat = {
      id: logicalId('online', decision.slot),
      scheduledSlot: decision.slot,
      startedAt: now,
      mode: 'online'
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
    const rawErrorName = String(error?.name ?? 'Error');
    const errorName = /^[A-Za-z][A-Za-z0-9_$]{0,79}$/u.test(rawErrorName) ? rawErrorName : 'Error';
    const rawErrorReason = String(error?.message ?? '');
    const safeErrorReason = [
      'Profile check failed.',
      'Profile check failed',
      'Moltbook public profile could not be checked'
    ].includes(rawErrorReason) ? rawErrorReason : 'unclassified-runtime-error';
    if (isD1DailyResourceLimitError(error)) {
      // Row-write exhaustion stops only this step. Do not change Worker mode
      // or attempt another D1 write; preserve the active heartbeat for safe
      // reconciliation on a later natural wake.
      if (getD1DailyResource(error) === 'write') {
        return {
          action: 'step-error-kept-online', ran: false,
          logicalHeartbeatId: heartbeat.id, operationMode: 'online',
          heartbeatStatus: 'failed', status: 'failed',
          reason: 'daily-row-write-allowance-exhausted',
          detail: 'Cloudflare D1 daily row-write allowance exhausted.',
          resource: D1_DAILY_ROW_WRITE_RESOURCE,
          errorName, errorCode: 'RST-RES-004',
          errorDescription: "Rusty has used all of today's free database saves. This step has stopped; Rusty remains online.",
          errorCategory: 'resource', severity: 'warning', retryable: false
        };
      }
      // Row-read exhaustion means durable safety state cannot be inspected.
      // Do not issue another D1 read or write after the platform confirms it.
      const locked = lockOperationModeUntilMidnight({
        ...persisted, activeLogicalHeartbeat: null,
        lastLogicalHeartbeat: {
          ...(persisted.activeLogicalHeartbeat ?? heartbeat),
          status: 'allowance-exhausted', finishedAt: now,
          reason: 'd1-daily-row-read-limit'
        }
      }, now, 'allowance-exhausted', D1_DAILY_ROW_READ_RESOURCE);
      let saved = locked;
      try {
        if (typeof repository.saveOperationModeStateAfterReadLimit === 'function') {
          const result = await repository.saveOperationModeStateAfterReadLimit(locked, persisted.version ?? 0);
          if (result?.saved === true) saved = result.state ?? locked;
        }
      } catch { /* D1 may reject writes as well; never attempt a follow-up read. */ }
      return {
        action: 'stay-off', ran: false, logicalHeartbeatId: heartbeat.id,
        operationMode: 'offline', reason: 'daily-resource-allowance-exhausted',
        detail: 'Cloudflare D1 daily row-read allowance exhausted.',
        retryAt: saved.offUntil, state: saved, errorName,
        errorCode: 'RST-RES-001',
        errorDescription: "Rusty has used all of today's free database reads. He will come back after midnight.",
        errorCategory: 'resource', severity: 'warning', retryable: false
      };
    }
    // An unexpected step failure must be visible in the durable heartbeat
    // history. Keep the raw exception message out of the user-facing record.
    const safeReason = [
      'Profile check failed.',
      'Profile check failed',
      'Moltbook public profile could not be checked'
    ].includes(String(error?.message ?? ''))
      ? String(error.message)
      : 'unclassified-runtime-error';
    const classifiedSourceCode = safeErrorSourceCodeFromError(error);
    const sourceErrorFrame = safeErrorFrame(error);
    const classified = classifyErrorDetails('worker-step-failed', {
      error: true,
      reason: safeReason,
      ...(classifiedSourceCode ? { sourceErrorCode: classifiedSourceCode } : {}),
      task: 'heartbeat step',
      resolutionStatus: 'open'
    });
    if (typeof repository.recordHeartbeatEvent === 'function') {
      try {
        await repository.recordHeartbeatEvent({
          id: workerRunId + ':worker-step-failed',
          heartbeatId: heartbeat.id,
          at: now,
          type: 'worker-step-failed',
          description: classified.errorDescription,
          details: {
            workerRunId, wakeSlot, scheduledSlot: heartbeat.scheduledSlot,
            errorName, operationMode: heartbeat.mode,
            failureStage: 'run-heartbeat-step', sourceErrorFrame,
            ...classified,
            reason: safeReason
          }
        });
      } catch (recordError) {
        if (isD1DailyResourceLimitError(recordError)) throw recordError;
        /* The Worker summary log records the same error if durable storage is unavailable. */
      }
    }
    return {
      action: 'step-error-kept-online',
      ran: false,
      logicalHeartbeatId: heartbeat.id,
      operationMode: 'online',
      heartbeatStatus: 'failed',
      status: 'failed',
      reason: safeReason,
      errorName,
      failureStage: 'run-heartbeat-step',
      sourceErrorFrame,
      ...classified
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
  const stepStatus = result?.heartbeatStatus ?? result?.status ?? result?.heartbeatReport?.status;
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
        initialCommentsDraftFailures: Number(result.research?.initialCommentsDraftFailures ?? 0),
        initialCommentsFirstPassAccepted: Number(result.research?.initialCommentsFirstPassAccepted ?? 0),
        initialCommentsFirstPassFailures: Number(result.research?.initialCommentsFirstPassFailures ?? 0),
        initialCommentsRepairedAccepted: Number(result.research?.initialCommentsRepairedAccepted ?? 0),
        initialCommentDraftFailureReasons: Object.fromEntries(Object.entries(result.research?.initialCommentDraftFailureReasons ?? {})
          .filter(([key]) => /^[a-z0-9-]{1,80}$/u.test(key)).slice(0, 12)
          .map(([key, value]) => [key, Math.max(0, Math.floor(Number(value) || 0))])),
        initialCommentDraftQaFailures: Object.fromEntries(Object.entries(result.research?.initialCommentDraftQaFailures ?? {})
          .filter(([key]) => /^[a-z0-9-]{1,80}$/u.test(key)).slice(0, 12)
          .map(([key, value]) => [key, Math.max(0, Math.floor(Number(value) || 0))])),
        feedItemsFound: Number(result.research?.feedItemsFound ?? 0),
        feedScans: Number(result.research?.feedScans?.length ?? 0),
        followJobsQueued: Number(result.research?.followJobsQueued ?? 0),
        followCandidatesEligible: Number(result.research?.followCandidatesEligible ?? 0),
        followPlanning: result.research?.followPlanning && typeof result.research.followPlanning === 'object'
          ? {
              status: result.research.followPlanning.status ?? null,
              candidatesSeen: Number(result.research.followPlanning.candidatesSeen ?? 0),
              followingNamesObserved: Number(result.research.followPlanning.followingNamesObserved ?? 0),
              scoreQualified: Number(result.research.followPlanning.scoreQualified ?? 0),
              evidenceQualified: Number(result.research.followPlanning.evidenceQualified ?? 0),
              profilesChecked: Number(result.research.followPlanning.profilesChecked ?? 0),
              candidatesEligible: Number(result.research.followPlanning.candidatesEligible ?? 0),
              jobsQueued: Number(result.research.followPlanning.jobsQueued ?? 0),
              candidatesHeld: Number(result.research.followPlanning.candidatesHeld ?? 0),
              skipped: result.research.followPlanning.skipped && typeof result.research.followPlanning.skipped === 'object'
                ? Object.fromEntries(Object.entries(result.research.followPlanning.skipped)
                    .map(([key, value]) => [key, Number(value ?? 0)]))
                : {}
            }
          : null,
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

  if (result?.reason === 'three-comment-per-heartbeat-limit-reached' ||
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
    // An AI/lane allowance must not stop the whole Worker. Account-wide D1
    // row-read exhaustion is handled only by the explicit D1 error paths above.
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...(latest.activeLogicalHeartbeat?.id === heartbeat.id ? latest.activeLogicalHeartbeat : heartbeat),
        status: 'completed-with-holds',
        finishedAt: completedAt,
        reason: result?.reason ?? 'resource-lane-allowance-exhausted'
      }
    };
  } else if (status === 'completed') {
    finalState = {
      ...latest,
      activeLogicalHeartbeat: null,
      lastLogicalHeartbeat: {
        ...(latest.activeLogicalHeartbeat?.id === heartbeat.id ? latest.activeLogicalHeartbeat : heartbeat),
        status, finishedAt: completedAt, reason: null
      }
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
    finalState = {
      ...latest,
      activeLogicalHeartbeat: latest.activeLogicalHeartbeat ?? heartbeat,
      pausedAt: null,
      pauseReason: null,
      pausedFromMode: null
    };
  }

  const savedState = await persist(repository, latest, finalState);
  let finalHeartbeatReport = null;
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
      finalHeartbeatReport = await refreshHeartbeatReportFromEvents(repository, heartbeat.id, completedAt);
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      /* Research telemetry must not stop the scheduled timetable. */
    }
  }
  const heartbeatReport = finalHeartbeatReport ?? result?.heartbeatReport ?? null;
  return {
    action: decision.action,
    ran: true,
    logicalHeartbeatId: heartbeat.id,
    workerRunId,
    heartbeatStatus: status,
    ...(heartbeatReport ? {
      heartbeatReport: {
        status: heartbeatReport.status,
        outcome: heartbeatReport.outcome,
        text: heartbeatReport.plainEnglish ?? heartbeatReport.text ?? heartbeatReport.statusText ?? null
      }
    } : {}),
    operationMode: savedState.mode,
    firstOfficialHeartbeatAt: savedState.firstOfficialHeartbeatAt ?? null,
    logicalHeartbeatClosed,
    logicalHeartbeatCloseReason,
    closedLogicalHeartbeatId,
    // The Cron wrapper needs these values at the top level to enforce the
    // 21-second wait before a second step and avoid retrying uncertain writes.
    publicWrites: Math.max(0, Number(result?.publicWrites ?? 0)),
    ...(result?.conservativeWriteGapStartedAt
      ? { conservativeWriteGapStartedAt: result.conservativeWriteGapStartedAt }
      : {}),
    result
  };
}
