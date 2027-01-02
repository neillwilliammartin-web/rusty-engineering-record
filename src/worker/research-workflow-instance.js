import { createRustyWorkerRuntime } from './runtime-factory.js';
import { completeHeartbeatAfterResearch } from '../application/heartbeat-engine.js';
import {
  createHeartbeatEvent,
  saveHeartbeatProgress,
  safeErrorSourceCodeFromError,
  safeErrorSourceFrameFromError
} from '../application/heartbeat-reporting.js';
import { isD1DailyResourceLimitError } from '../persistence/d1-resource-errors.js';
import {
  createD1QueryCatalogue,
  createD1UsageMeter,
  createMeteredD1Database
} from '../persistence/d1-usage-meter.js';
import {
  D1_DAILY_GOVERNOR_LIMITS,
  D1DailyGovernorError,
  createD1DailyGovernor,
  createD1DailyGovernorQueryCatalogueEntries,
  d1GovernorSlotIndex,
  d1StepClassForName,
  evaluateD1StepBudget
} from '../persistence/d1-daily-governor.js';
import {
  createD1HeartbeatStatusReportQueryCatalogue,
  saveD1HeartbeatStatusReport
} from '../persistence/d1-heartbeat-repository.js';
export const createMeteredD1GovernorDatabase = (db, meter) =>
  createMeteredD1Database(db, meter, {
    queryCatalogue: createD1QueryCatalogue(
      createD1DailyGovernorQueryCatalogueEntries(), { requireCostBounds: true }
    )
  });

import { createD1MeteredWorkflowStep } from './d1-metered-workflow-step.js';
import { canAdmitHeartbeatWorkflowStep } from './workflow-step-admission.js';
import { mergeWorkflowPublicActionHeartbeatState } from '../domain/workflow-heartbeat-state.js';
import {
  advanceHeartbeatWorkflowEnvelope,
  createHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepName,
  getHeartbeatWorkflowStepOptions,
  HEARTBEAT_WORKFLOW_LIMITS,
  validateHeartbeatWorkflowEnvelope
} from './workflow-envelope.js';
import { aggregateResearchStepDiagnostics, runResearchWorkflowLoop } from './research-workflow-coordinator.js';
import { ensureDailyPostJobs } from '../application/post-scheduling.js';
import {
  runNotificationInboxPageWorkflow,
  runNotificationInboxPageCursorCommitStep,
  runNotificationPostSelectionWorkflow,
  runNotificationReplyAcknowledgementStep,
  runNotificationReplySelectionStep,
  runNotificationReplyDraftStep
} from './notification-workflow-coordinator.js';
import {
  runPublicActionPreparationStep,
  runPublicActionSubmissionStep,
  runPublicActionReadbackStep,
  checkIdleNaturalSlotProfile
} from './public-action-workflow-coordinator.js';

function safePostSchedulingFailureClass(error) {
  const sourceCode = safeErrorSourceCodeFromError(error);
  if (typeof sourceCode === 'string' && /^[A-Z0-9_-]{1,64}$/u.test(sourceCode)) return sourceCode;
  const message = String(error?.message ?? error ?? '').toLowerCase();
  if (/is not a function|missing .* method|method .* unavailable/u.test(message)) return 'missing-repository-method';
  if (/no such table|no such column|sqlite|d1_error|sql syntax/u.test(message)) return 'database-schema-or-sql';
  if (/invalid job state transition/u.test(message)) return 'invalid-job-state-transition';
  if (/unique constraint|constraint failed/u.test(message)) return 'database-constraint';
  if (/must be|invalid |requires /u.test(message)) return 'validation-error';
  const name = String(error?.name ?? 'Error');
  return /^[A-Za-z][A-Za-z0-9_$]{0,39}$/u.test(name) ? name : 'unknown-error';
}

const COMMENT_PUBLIC_ACTION_KINDS = new Set([
  'ordinary-comment', 'notification-reply', 'thread-participation'
]);

// Cloudflare Worker version 4 records the first V1 controlled launch at this UTC instant.
// Daily slots before this timestamp are pre-launch history, not catch-up work.
const RUSTY_V1_LIVE_STARTED_AT = '2026-12-08T21:13:05.771Z';

const SAFE_WORKFLOW_JOB_ID = /^[A-Za-z0-9:_-]{1,200}$/u;

function safeWorkflowJobIds(values) {
  return [...new Set((Array.isArray(values) ? values : [])
    .map(value => typeof value === 'string' ? value.trim() : '')
    .filter(value => SAFE_WORKFLOW_JOB_ID.test(value)))].slice(0, 12);
}
function safeWorkflowCountMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value)
    .filter(([key, count]) => /^[a-z0-9][a-z0-9-]{0,79}$/iu.test(key) && Number.isSafeInteger(count) && count >= 0)
    .slice(0, 24);
  return Object.freeze(Object.fromEntries(entries));
}

export function collectResearchJobIdsFromOutcomes(...outcomes) {
  return safeWorkflowJobIds(outcomes.flatMap(outcome =>
    (Array.isArray(outcome?.outcomes) ? outcome.outcomes : [])
      .flatMap(item => Array.isArray(item?.diagnostics?.jobIds) ? item.diagnostics.jobIds : [])
  ));
}

export function isReadbackRecoveryContinuationEligible({
  recoveredActionKind,
  safeNotificationReplyRecovery = false,
  readbackOnlyRecovery = false,
  publicWrites = 0
} = {}) {
  return (recoveredActionKind === 'thread-participation' || recoveredActionKind === 'post' ||
      safeNotificationReplyRecovery === true) &&
    readbackOnlyRecovery === true && Number(publicWrites ?? 0) === 0;
}

export function shouldRunAdditionalCommentContinuation({
  readbackRecoveryContinuationEligible = false,
  completedPublicActionContinuationEligible = false,
  continuationFoundWork = false,
  continuationOutcome = null,
  publicWrites = 0,
  followOnLeaseStillOwned = false,
  stepCount = 0
} = {}) {
  const terminalExpiredDiscussionSkip = continuationFoundWork &&
    continuationOutcome?.job?.kind === 'thread-participation' &&
    continuationOutcome.job.state === 'failed' &&
    continuationOutcome.job.reason === 'discussion-expired' &&
    Number(continuationOutcome.publicWrites ?? 0) === 0;
  return (
    (readbackRecoveryContinuationEligible &&
      continuationFoundWork &&
      Number(continuationOutcome?.publicWrites ?? 0) > 0) ||
    ((completedPublicActionContinuationEligible || readbackRecoveryContinuationEligible) && terminalExpiredDiscussionSkip)
  ) &&
    Number(publicWrites ?? 0) < 3 &&
    followOnLeaseStillOwned &&
    Number(stepCount) <= 43;
}

export function collectHeartbeatReportJobIds(result) {
  return safeWorkflowJobIds([
    ...(Array.isArray(result?.researchJobIds) ? result.researchJobIds : []),
    result?.notificationReplyJobId,
    result?.publicActionJobId,
    ...(Array.isArray(result?.publicActionRecoveryEvidence)
      ? result.publicActionRecoveryEvidence.map(item => item?.jobId ?? item?.actionId) : [])
  ]);
}

function renderedBadgeEvidenceFor(saved) {
  const evidence = saved?.renderedBadgeEvidence;
  if (!evidence || typeof evidence !== 'object') return null;
  return {
    source: typeof evidence.source === 'string' ? evidence.source.slice(0, 80) : 'unknown',
    found: evidence.found === true,
    verified: evidence.verified === true,
    ...(typeof evidence.attempted === 'boolean' ? { attempted: evidence.attempted } : {}),
    ...(Number.isSafeInteger(evidence.pageHtmlLength) ? { pageHtmlLength: evidence.pageHtmlLength } : {}),
    ...(typeof evidence.commentIdPresentInHtml === 'boolean'
      ? { commentIdPresentInHtml: evidence.commentIdPresentInHtml } : {}),
    ...(typeof evidence.exactCommentTextPresent === 'boolean'
      ? { exactCommentTextPresent: evidence.exactCommentTextPresent } : {}),
    ...(typeof evidence.visibleVerifiedTextPresent === 'boolean'
      ? { visibleVerifiedTextPresent: evidence.visibleVerifiedTextPresent } : {}),
    ...(typeof evidence.commentId === 'string' &&
        /^[A-Za-z0-9_-]{1,128}$/u.test(evidence.commentId)
      ? { commentId: evidence.commentId } : {}),
    ...(typeof evidence.evidence === 'string' ? { evidence: evidence.evidence.slice(0, 180) } : {})
  };
}

function badgeObservationStatusFor(badge) {
  if (badge?.found === true && badge?.verified === true) return 'confirmed';
  if (badge?.attempted === true &&
      badge.commentIdPresentInHtml === false &&
      badge.exactCommentTextPresent === false) return 'comment-not-present-in-static-html';
  if (badge?.found === true) return 'badge-not-confirmed';
  return 'not-observed';
}

function hasExactRenderedBadge(kind, remoteId, saved, badge) {
  if (saved?.renderedVerificationStatus !== 'verified' ||
      badge?.found !== true || badge?.verified !== true) return false;
  if (!COMMENT_PUBLIC_ACTION_KINDS.has(kind)) return true;
  return typeof remoteId === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/u.test(remoteId) &&
    badge.commentId === remoteId;
}

function hasExactPublicListing(kind, saved) {
  if (!saved || typeof saved !== 'object') return false;
  if (kind === 'post') {
    // A rendered public profile listing proves publication. Badge metadata is
    // separate, but API-only profile data does not prove public visibility.
    return saved.profileListed === true && saved.renderedListed === true &&
      ['anonymous-rendered-public-profile-posts-tab-and-api',
        'rendered-public-profile-posts-tab-and-api'].includes(saved.profileReadbackSource);
  }
  if (COMMENT_PUBLIC_ACTION_KINDS.has(kind)) {
    const exactRenderedCard = saved.renderedBadgeEvidence?.found === true &&
      typeof saved.remoteId === 'string' &&
      /^[A-Za-z0-9_-]{1,128}$/u.test(saved.remoteId) &&
      saved.renderedBadgeEvidence.commentId === saved.remoteId;
    return saved.threadListed === true ||
      (saved.profileListed === true && saved.parentRelationConfirmed === true) ||
      exactRenderedCard;
  }
  return saved.visible === true;
}

/**
 * Translate completed durable inbox work into the narrow availability signal
 * used by the legacy public-action selector. A successful page read is
 * authoritative; when it failed, only a persisted reply job/backlog may
 * override the failure and allow a notification reply to proceed.
 */
export function createWorkflowNotificationSyncSummary({
  notificationOutcome,
  postQueueOutcome,
  replyOutcome,
  wakeSlot = null
} = {}) {
  const available = notificationOutcome?.status === 'pending-cursor-commit';
  // replyWorkPendingCount is captured before eligibility/expiry filtering. Once
  // the selector returns empty, those old notifications are not durable reply
  // work and must not block independent public actions.
  const replySelectionCompletedEmpty = replyOutcome?.status === 'empty';
  const durableBacklogAvailable =
    (typeof replyOutcome?.jobId === 'string' && replyOutcome.jobId.trim().length > 0) ||
    (Array.isArray(replyOutcome?.jobIds) && replyOutcome.jobIds.length > 0) ||
    (!replySelectionCompletedEmpty && Number.isInteger(postQueueOutcome?.replyWorkPendingCount) &&
      postQueueOutcome.replyWorkPendingCount > 0);
  return Object.freeze({
    available,
    durableBacklogAvailable,
    ...(typeof wakeSlot === 'string' && wakeSlot.trim() ? { wakeSlot: wakeSlot.trim() } : {})
  });
}

export function validatePreflightD1Usage(value) {
  if (value === undefined || value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      value.version !== 1 ||
      !Number.isSafeInteger(value.rowsRead) || value.rowsRead < 0 ||
      !Number.isSafeInteger(value.rowsWritten) || value.rowsWritten < 0 ||
      !Number.isSafeInteger(value.queryCount) || value.queryCount < 0 ||
      !Number.isSafeInteger(value.unknownMetadataCount) || value.unknownMetadataCount < 0 ||
      value.unknownMetadataCount > value.queryCount ||
      !['complete', 'unknown'].includes(value.status)) {
    throw new TypeError('research Workflow preflight D1 usage snapshot is invalid');
  }
  const expectedStatus = value.unknownMetadataCount === 0 ? 'complete' : 'unknown';
  if (value.status !== expectedStatus) {
    throw new TypeError('research Workflow preflight D1 usage status does not match its counters');
  }
  let queryCostFields = {};
  if (value.queryCosts !== undefined) {
    if (!Array.isArray(value.queryCosts) || value.queryCosts.length > 32 ||
        !Number.isSafeInteger(value.queryCostCount) || value.queryCostCount < value.queryCosts.length ||
        typeof value.queryCostSummaryIncomplete !== 'boolean' ||
        (!value.queryCostSummaryIncomplete && value.queryCostCount !== value.queryCosts.length) ||
        (value.queryCount > 0 && value.queryCosts.length === 0 && !value.queryCostSummaryIncomplete)) {
      throw new TypeError('research Workflow preflight D1 query-cost summary is invalid');
    }
    const queryCosts = value.queryCosts.map(item => {
      const counterKeys = [
        'calls', 'reservedRowsRead', 'reservedRowsWritten', 'actualRowsRead',
        'actualRowsWritten', 'maxActualRowsRead', 'maxActualRowsWritten',
        'maxBoundRowsRead', 'maxBoundRowsWritten', 'unknownMetadataCount', 'overBoundCount'
      ];
      if (!item || typeof item.queryId !== 'string' ||
          !/^[a-z0-9][a-z0-9-]{0,95}$/u.test(item.queryId) ||
          typeof item.phase !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/u.test(item.phase) ||
          typeof item.workUnitKind !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/u.test(item.workUnitKind) ||
          !counterKeys.every(key => Number.isSafeInteger(item[key]) && item[key] >= 0)) {
        throw new TypeError('research Workflow preflight D1 query-cost entry is invalid');
      }
      return Object.freeze({ ...item });
    });
    queryCostFields = {
      queryCosts: Object.freeze(queryCosts),
      queryCostCount: value.queryCostCount,
      queryCostSummaryIncomplete: value.queryCostSummaryIncomplete
    };
  }
  return Object.freeze({
    version: 1,
    rowsRead: value.rowsRead,
    rowsWritten: value.rowsWritten,
    queryCount: value.queryCount,
    unknownMetadataCount: value.unknownMetadataCount,
    status: value.status,
    ...queryCostFields
  });
}

function validateWorkflowPayload(event) {
  const schedule = event?.schedule;
  let payload = event?.payload;
  if (schedule !== null && typeof schedule === 'object' && !Array.isArray(schedule)) {
    if (schedule.cron !== '15,45 * * * *') {
      throw new TypeError('research Workflow schedule does not match the approved natural Cron');
    }
    const rawScheduledTime = schedule.scheduledTime;
    const timestamp = typeof rawScheduledTime === 'number'
      ? rawScheduledTime
      : typeof rawScheduledTime === 'string' ? Date.parse(rawScheduledTime) : Number.NaN;
    if (!Number.isFinite(timestamp)) {
      throw new TypeError('research Workflow scheduled time must be a valid timestamp');
    }
    const scheduledDate = new Date(timestamp);
    const scheduledMinute = scheduledDate.getUTCMinutes();
    if (![15, 45].includes(scheduledMinute)) {
      throw new TypeError('research Workflow scheduled time is outside the approved :15/:45 slots');
    }
    // Cloudflare may deliver a scheduled event several seconds after its Cron
    // minute. Normalize to the UTC minute slot so a delayed delivery still
    // maps to the same logical heartbeat ID and replay scope.
    const slotDate = new Date(Date.UTC(
      scheduledDate.getUTCFullYear(),
      scheduledDate.getUTCMonth(),
      scheduledDate.getUTCDate(),
      scheduledDate.getUTCHours(),
      scheduledMinute,
      0,
      0
    ));
    const scheduledAt = slotDate.toISOString();
    const heartbeatId = 'rusty-cron-' + scheduledAt.replace(/[-:.TZ]/gu, '');
    return Object.freeze({
      heartbeatId,
      scopeId: heartbeatId,
      scheduledAt,
      workProfile: scheduledDate.getUTCMinutes() === 15 ? 'a' : 'b'
    });
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('research Workflow payload or scheduled event is required');
  }
  const { heartbeatId, scheduledAt, workProfile } = payload;
  const preflightD1Usage = validatePreflightD1Usage(payload.preflightD1Usage);
  if (typeof heartbeatId !== 'string' || !heartbeatId.trim() ||
      heartbeatId.length > 120 || /[\u0000-\u001f]/u.test(heartbeatId)) {
    throw new TypeError('research Workflow heartbeatId is invalid');
  }
  const timestamp = Date.parse(scheduledAt ?? '');
  if (typeof scheduledAt !== 'string' || !Number.isFinite(timestamp)) {
    throw new TypeError('research Workflow scheduledAt must be a valid timestamp');
  }
  const scheduledDate = new Date(timestamp);
  const minute = scheduledDate.getUTCMinutes();
  if (![15, 45].includes(minute) || scheduledDate.getUTCSeconds() !== 0 ||
      scheduledDate.getUTCMilliseconds() !== 0) {
    throw new TypeError('research Workflow payload must identify a natural :15/:45 UTC minute slot');
  }
  const expectedProfile = minute === 15 ? 'a' : 'b';
  if (workProfile !== expectedProfile) {
    throw new TypeError('research Workflow work profile does not match its natural UTC schedule slot');
  }
  const normalizedScheduledAt = scheduledDate.toISOString();
  const expectedHeartbeatId = 'rusty-online-' + normalizedScheduledAt.replace(/[-:.TZ]/gu, '');
  if (heartbeatId.trim() !== expectedHeartbeatId) {
    throw new TypeError('research Workflow heartbeat ID does not match its natural UTC schedule slot');
  }
  const preflightD1Reservation = validatePreflightD1Reservation(
    payload.preflightD1Reservation,
    expectedHeartbeatId,
    normalizedScheduledAt
  );
  if (preflightD1Reservation && !preflightD1Usage) {
    throw new TypeError('research Workflow D1 reservation requires a complete preflight usage snapshot');
  }
  const d1WorkAdmission = validateD1WorkAdmission(
    payload.d1WorkAdmission, preflightD1Reservation
  );
  const d1ReportPoolAdmission = validateD1ReportPoolAdmission(
    payload.d1ReportPoolAdmission, expectedHeartbeatId, normalizedScheduledAt,
    d1WorkAdmission, preflightD1Reservation
  );
  return Object.freeze({
    heartbeatId: expectedHeartbeatId,
    scopeId: expectedHeartbeatId,
    scheduledAt: normalizedScheduledAt,
    workProfile: expectedProfile,
    ...(preflightD1Usage ? { preflightD1Usage } : {}),
    ...(preflightD1Reservation ? { preflightD1Reservation } : {}),
    ...(d1WorkAdmission ? { d1WorkAdmission } : {}),
    ...(d1ReportPoolAdmission ? { d1ReportPoolAdmission } : {})
  });
}


function validateD1ReportPoolAdmission(value, heartbeatId, scheduledAt, d1WorkAdmission, reservation) {
  if (value === undefined || value === null) return null;
  const date = new Date(scheduledAt);
  const expectedSlot = date.getUTCHours() * 2 + (date.getUTCMinutes() === 45 ? 1 : 0);
  const expectedExpiry = new Date(Date.parse(scheduledAt.slice(0, 10) + 'T00:00:00.000Z') +
    86_400_000).toISOString();
  if (!d1WorkAdmission || d1WorkAdmission.status !== 'held' || reservation ||
      !value || typeof value !== 'object' || Array.isArray(value) ||
      value.status !== 'available' || value.poolId !== 'daily-status-report-v1' ||
      value.dayUtc !== scheduledAt.slice(0, 10) || value.heartbeatId !== heartbeatId ||
      value.slotIndex !== expectedSlot ||
      value.reservedRowsRead !== D1_DAILY_GOVERNOR_LIMITS.statusReportSlotTotalRowsRead ||
      value.reservedRowsWritten !== D1_DAILY_GOVERNOR_LIMITS.statusReportSlotTotalRowsWritten ||
      value.expiresAt !== expectedExpiry) {
    throw new TypeError('research Workflow status report pool admission is invalid');
  }
  return Object.freeze({
    status: 'available',
    poolId: value.poolId,
    dayUtc: value.dayUtc,
    heartbeatId: value.heartbeatId,
    slotIndex: value.slotIndex,
    reservedRowsRead: value.reservedRowsRead,
    reservedRowsWritten: value.reservedRowsWritten,
    expiresAt: value.expiresAt
  });
}

function validateD1WorkAdmission(value, reservation) {
  if (value === undefined || value === null) {
    return reservation ? Object.freeze({ status: 'reserved' }) : null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('research Workflow D1 work-admission state must be an object');
  }
  if (value.status === 'reserved') {
    if (!reservation) throw new TypeError('reserved D1 work-admission requires a confirmed reservation');
    return Object.freeze({ status: 'reserved' });
  }
  if (value.status !== 'held' || reservation ||
      typeof value.reason !== 'string' ||
      !/^[a-z][a-z0-9-]{0,95}$/u.test(value.reason) ||
      typeof value.errorCode !== 'string' ||
      !/^[A-Z0-9-]{1,32}$/u.test(value.errorCode) ||
      value.resumeCondition !== 'fresh-account-wide-d1-snapshot') {
    throw new TypeError('research Workflow D1 held work-admission state is invalid');
  }
  return Object.freeze({
    status: 'held',
    reason: value.reason,
    errorCode: value.errorCode,
    resumeCondition: value.resumeCondition
  });
}

function validatePreflightD1Reservation(value, heartbeatId, scheduledAt) {
  if (value === undefined || value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('research Workflow D1 reservation must be an object');
  }
  const slotIndex = d1GovernorSlotIndex(scheduledAt);
  const dayUtc = scheduledAt.slice(0, 10);
  if (value.version !== 1 || value.heartbeatId !== heartbeatId ||
      value.dayUtc !== dayUtc || value.slotIndex !== slotIndex ||
      value.status !== 'pending' ||       !Number.isSafeInteger(value.reservedRowsRead) ||
       value.reservedRowsRead < D1_DAILY_GOVERNOR_LIMITS.preflightRowsReadReserve + D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve + D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsRead ||
       value.reservedRowsRead > D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat ||
       !Number.isSafeInteger(value.reservedRowsWritten) ||
       value.reservedRowsWritten < D1_DAILY_GOVERNOR_LIMITS.preflightRowsWrittenReserve + D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve + D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsWritten ||
       value.reservedRowsWritten > D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat ||
       value.reserveNextDayCarryover !== true ||
      !Number.isSafeInteger(value.estimatedRowsRead) || value.estimatedRowsRead < 0 ||
      !Number.isSafeInteger(value.estimatedRowsWritten) || value.estimatedRowsWritten < 0 ||
      !Number.isSafeInteger(value.remainingSlots) || value.remainingSlots < 1 ||
      !Number.isFinite(Date.parse(value.snapshotRetrievedAt ?? '')) ||
      !Number.isFinite(Date.parse(value.snapshotWindowTo ?? '')) ||
      !Number.isFinite(Date.parse(value.createdAt ?? ''))) {
    throw new TypeError('research Workflow D1 reservation does not match its natural heartbeat slot');
  }
  return Object.freeze({ ...value });
}

function releaseResearchWorkUnitForNotifications(envelope, reason) {
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const active = current.workUnit;
  if (active && String(active.kind ?? '').startsWith('notification-')) {
    throw new Error('Only an unfinished research work unit may be released to the independent notification lane.');
  }
  const safeReason = String(reason ?? 'research-work-deferred').slice(0, 96);
  const deferredWorkUnit = active ? Object.freeze({
    kind: active.kind,
    recordId: active.recordId ?? null,
    reason: safeReason
  }) : null;
  const nextEnvelope = current.workUnit === null && current.phase === 'notification-page'
    ? current
    : createHeartbeatWorkflowEnvelope({
        ...current,
        phase: 'notification-page',
        workUnit: null
      });
  return Object.freeze({ envelope: nextEnvelope, deferredWorkUnit, reason: safeReason });
}

function releaseNotificationWorkUnitForResearch(envelope, reason) {
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const active = current.workUnit;
  if (active && !String(active.kind ?? '').startsWith('notification-')) {
    throw new Error('Only a deferred notification work unit may be released to the independent research lane.');
  }
  const safeReason = String(reason ?? 'notification-work-deferred').slice(0, 96);
  const deferredWorkUnit = active ? Object.freeze({
    kind: active.kind,
    recordId: active.recordId ?? null,
    reason: safeReason
  }) : null;
  const nextEnvelope = current.workUnit === null && current.phase === 'notification-page'
    ? current
    : createHeartbeatWorkflowEnvelope({
        ...current,
        phase: 'notification-page',
        workUnit: null
      });
  return Object.freeze({ envelope: nextEnvelope, deferredWorkUnit, reason: safeReason });
}

/**
 * Run one bounded notification-inbox page followed by research as a durable Workflow instance.
 *
 * The Workflow payload deliberately contains identifiers and scheduling
 * metadata only: credentials and request-budget counters are never passed
 * through Workflow params. The first durable step creates the authoritative
 * zero-use budget snapshot; subsequent unit steps restore and carry it.
 */
async function runResearchWorkflowWork({
  event,
  step,
  env,
  runtimeFactory = createRustyWorkerRuntime,
  publicActionPreparationStep = runPublicActionPreparationStep,
  publicActionReadbackStep = runPublicActionReadbackStep,
  nowProvider = Date.now,
  includeContinuationDiagnostics = false
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('research Workflow instance requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('research Workflow runtime factory is required');
  }
  if (typeof publicActionPreparationStep !== 'function' ||
      typeof publicActionReadbackStep !== 'function') {
    throw new TypeError('research Workflow public-action steps must be functions');
  }

  const payload = validateWorkflowPayload(event);
  const initial = await step.do(
    'rusty-research:' + encodeURIComponent(payload.heartbeatId) + ':initialize',
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile: payload.workProfile,
        budgetScopeId: payload.scopeId
      });
      if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function') {
        throw new TypeError('research Workflow runtime cannot provide its initial budget snapshot');
      }
      let postScheduling = {
        status: 'not-applicable',
        localDate: null,
        slotsChecked: 0,
        jobsCreated: 0
      };
      if (payload.workProfile === 'a') {
        const repository = runtime.repository;
        const postSchedulingAvailable = typeof repository?.upsertPostSlot === 'function' &&
          typeof repository?.listPostSlots === 'function' &&
          typeof repository?.getJob === 'function' &&
          typeof repository?.saveJob === 'function';
        if (!postSchedulingAvailable) {
          postScheduling = {
            status: 'unavailable',
            reason: 'post-slot-scheduling-repository-unavailable',
            localDate: null,
            slotsChecked: 0,
            jobsCreated: 0
          };
        } else {
          try {
            postScheduling = {
              status: 'complete',
              ...await ensureDailyPostJobs({
                repository,
                at: payload.scheduledAt,
                liveStartedAt: RUSTY_V1_LIVE_STARTED_AT
              })
            };
          } catch (error) {
            postScheduling = {
              status: 'failed',
              reason: safeErrorSourceCodeFromError(error) ?? 'post-slot-scheduling-failed',
              failureClass: safePostSchedulingFailureClass(error),
              localDate: null,
              slotsChecked: 0,
              jobsCreated: 0
            };
          }
        }
      }
      return {
        postScheduling,
        envelope: createHeartbeatWorkflowEnvelope({
          heartbeatId: payload.heartbeatId,
          scopeId: payload.scopeId,
          scheduledAt: payload.scheduledAt,
          workProfile: payload.workProfile,
          phase: 'preflight',
          stepCount: 1,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        }),
        publicActionWorkflowAvailable: typeof runtime.repository?.getHeartbeatState === 'function' &&
          typeof runtime.repository?.listPendingPublicActionSubmissions === 'function' &&
          typeof runtime.repository?.listDueJobs === 'function' &&
          typeof runtime.repository?.getJob === 'function' &&
          typeof runtime.repository?.getPublicActionIntent === 'function' &&
          typeof runtime.repository?.getPublicActionSubmission === 'function' &&
          typeof runtime.repository?.updateJob === 'function' &&
          typeof runtime.ports?.storage?.beginPublicActionSubmission === 'function' &&
          typeof runtime.ports?.storage?.savePublicActionSubmissionReceipt === 'function' &&
          typeof runtime.ports?.storage?.getPublicOutcome === 'function' &&
          typeof runtime.ports?.storage?.recordOutcome === 'function' &&
          typeof runtime.ports?.storage?.settleUsage === 'function' &&
          typeof runtime.ports?.storage?.savePublicActionPreparation === 'function' &&
          typeof runtime.ports?.storage?.getPendingUsageReservationForJob === 'function' &&
          typeof runtime.ports?.storage?.markUsageUncertain === 'function'
      };
    }
  );

  // Older durable instances may replay the original bare envelope output.
  // Their original initialise step was not included in stepCount, so count it
  // once when upgrading that persisted envelope before any further step runs.
  const persistedInitialEnvelope = initial?.envelope ?? initial;
  const initialEnvelope = persistedInitialEnvelope?.stepCount === 0
    ? advanceHeartbeatWorkflowEnvelope(persistedInitialEnvelope, {
        subrequestBudgetSnapshot: persistedInitialEnvelope.subrequestBudgetSnapshot
      })
    : persistedInitialEnvelope;
  const publicActionWorkflowAvailable = initial?.publicActionWorkflowAvailable === true;
  const postScheduling = initial?.postScheduling ?? {
    status: 'unavailable', reason: 'post-slot-scheduling-initialization-result-missing',
    localDate: null, slotsChecked: 0, jobsCreated: 0
  };
  const envelope = validateHeartbeatWorkflowEnvelope(initialEnvelope, {
    heartbeatId: payload.heartbeatId,
    scopeId: payload.scopeId,
    workProfile: payload.workProfile
  });
  // The release decision defers supplementary /home reads while the
  // primary inbox is being drained. This Workflow uses only the saved inbox,
  // current page IDs and durable comment retry markers for post selection.
  // Profile B must spend its protected discovery and fresh-thread-read
  // allowance before the notification lane gets a turn. Production evidence
  // showed the former 11-unit slice stopping after only four of seven discovery
  // requests despite completing all three fresh reads; allow a bounded 16-unit
  // slice while retaining the global 48-step heartbeat ceiling.
  // A selected-but-not-started next unit is reselected from durable completion
  // keys after notifications; an incomplete unit is never retried in this run.
  let protectedResearchOutcome = null;
  let protectedResearchIncomplete = false;
  let protectedResearchDeferred = false;
  let protectedResearchDeferredWorkUnit = null;
  let workflowEnvelope = envelope;
  if (payload.workProfile === 'b') {
    protectedResearchOutcome = await runResearchWorkflowLoop({
      step,
      envelope: workflowEnvelope,
      env,
      now: payload.scheduledAt,
      runtimeFactory,
      maxSteps: 16
    });
    workflowEnvelope = protectedResearchOutcome.envelope;
    if (protectedResearchOutcome.status === 'step-ceiling') {
      return Object.freeze({
        status: 'deferred-protected-research',
        postScheduling,
        notificationStatus: 'deferred',
        postQueueStatus: 'deferred',
        postQueuePostsProcessed: 0,
        replyWorkPendingCount: 0,
        notificationReplyStatus: 'deferred',
        notificationReplyAcknowledgementStatus: 'deferred',
        notificationDeferredWorkUnits: [],
        notificationLaneDeferredReason: 'protected-research-incomplete',
        notificationPageCursorStatus: 'deferred',
        publicActionStatus: 'deferred-protected-research',
        publicActionReadbackStatus: 'not-run',
        publicActionEvidence: null,
        publicActionRecoveryEvidence: [],
        heartbeatCompletionStatus: 'not-pending',
        pendingHeartbeatCompletion: null,
        heartbeatState: null,
        researchPhaseCheckpointed: false,
        protectedResearchStatus: protectedResearchOutcome.status,
        protectedResearchSteps: protectedResearchOutcome.executedSteps,
        heartbeatId: payload.heartbeatId,
        workProfile: payload.workProfile,
        executedSteps: workflowEnvelope.stepCount - envelope.stepCount,
        envelope: workflowEnvelope
      });
    }
    if (protectedResearchOutcome.status === 'deferred') {
      protectedResearchDeferred = true;
      const deferredOutcome = [...(protectedResearchOutcome.outcomes ?? [])]
        .reverse()
        .find(outcome => outcome?.status === 'deferred' &&
          typeof outcome.workUnitKind === 'string');
      if (deferredOutcome) {
        protectedResearchDeferredWorkUnit = Object.freeze({
          kind: deferredOutcome.workUnitKind,
          recordId: deferredOutcome.workUnitRecordId ?? null,
          reason: 'protected-research-budget-deferred',
          checkpointed: true
        });
      }
    } else if (protectedResearchOutcome.status === 'incomplete') {
      protectedResearchIncomplete = true;
    }
    if (protectedResearchIncomplete || protectedResearchDeferred) {
      // An incomplete unit retains its active pointer and is not checkpointed.
      // A budget-deferred unit has already saved its durable cursor. Both stop
      // same-wake research so notifications can continue without selecting
      // later work against an exhausted request budget.
      const deferReason = protectedResearchDeferred
        ? 'protected-research-budget-deferred'
        : 'protected-research-incomplete';
      if (workflowEnvelope.workUnit !== null) {
        const releasedResearch = releaseResearchWorkUnitForNotifications(
          workflowEnvelope,
          deferReason
        );
        workflowEnvelope = releasedResearch.envelope;
        protectedResearchDeferredWorkUnit = releasedResearch.deferredWorkUnit;
      } else if (workflowEnvelope.phase === 'complete') {
        // Re-open only the notification phase; the deferred research cursor
        // remains saved and is resumed by a later natural heartbeat.
        workflowEnvelope = createHeartbeatWorkflowEnvelope({
          ...workflowEnvelope,
          phase: 'notification-page',
          workUnit: null
        });
      }
    } else {
      // runResearchWorkflowLoop may have selected the next research unit after
      // completing the protected slice. It has not been started; clearing this
      // pointer is safe because completedWorkUnitKeys and the repository cursor
      // are durable, so the final research loop will select it again.
      workflowEnvelope = createHeartbeatWorkflowEnvelope({
        ...workflowEnvelope,
        phase: 'notification-page',
        workUnit: null
      });
    }
  }

  const notificationOutcome = await runNotificationInboxPageWorkflow({
    step,
    envelope: workflowEnvelope,
    env,
    now: payload.scheduledAt,
    runtimeFactory,
    // Keep Profile B's inbox slice resumable so it cannot crowd out research.
    pageLimit: payload.workProfile === 'b' ? 5 : 10,
    deferCursorCommit: true
  });

  workflowEnvelope = notificationOutcome.envelope;
  const notificationDeferredWorkUnits = [];
  let notificationLaneDeferredReason = null;
  let postQueueOutcome = null;
  let replyAcknowledgementOutcome = { status: 'deferred', envelope: workflowEnvelope };
  let replySelectionOutcome = { status: 'deferred', selectedCount: 0, envelope: workflowEnvelope };
  let replyOutcome = replySelectionOutcome;
  let pageCursorOutcome = null;

  const deferNotificationLane = (nextEnvelope, reason) => {
    const released = releaseNotificationWorkUnitForResearch(nextEnvelope, reason);
    workflowEnvelope = released.envelope;
    if (released.deferredWorkUnit) notificationDeferredWorkUnits.push(released.deferredWorkUnit);
    notificationLaneDeferredReason = released.reason;
    return workflowEnvelope;
  };

  // Commit a fully persisted inbox page before comment-page scanning or
  // reply work. Inbox items are durable in D1; their post/comment work remains
  // independently resumable and must not pin the inbox pagination cursor.
  if (notificationOutcome.pageCommit && workflowEnvelope.workUnit === null) {
    pageCursorOutcome = await runNotificationInboxPageCursorCommitStep({
      step,
      envelope: workflowEnvelope,
      pageCommit: notificationOutcome.pageCommit,
      env,
      runtimeFactory
    });
    workflowEnvelope = pageCursorOutcome.envelope;
    if (workflowEnvelope.workUnit !== null ||
        ['step-ceiling', 'failed'].includes(pageCursorOutcome.status)) {
      deferNotificationLane(workflowEnvelope,
        pageCursorOutcome.reason ?? ('notification-cursor-' + pageCursorOutcome.status));
      pageCursorOutcome = Object.freeze({
        ...pageCursorOutcome,
        status: 'held',
        reason: notificationLaneDeferredReason,
        envelope: workflowEnvelope,
        persistedPageCursor: null
      });
    }
  } else {
    pageCursorOutcome = Object.freeze({
      status: notificationOutcome.pageCommit ? 'held' : 'skipped',
      reason: notificationOutcome.pageCommit ? 'notification-inbox-work-unit-pending' : null,
      envelope: workflowEnvelope,
      persistedPageCursor: null
    });
  }

  // Post/comment work is a separate durable lane and can continue after the
  // inbox cursor advances because its notification and retry records are saved.
  // If inbox-item persistence or the cursor commit is held, the saved page
  // cursor remains unchanged; post/comment retries remain independently durable.
  if (notificationLaneDeferredReason || workflowEnvelope.workUnit !== null) {
    if (!notificationLaneDeferredReason) {
      deferNotificationLane(workflowEnvelope, 'notification-inbox-work-unit-pending');
    }
    postQueueOutcome = Object.freeze({
      status: 'deferred',
      reason: notificationLaneDeferredReason ?? 'notification-inbox-work-unit-pending',
      envelope: workflowEnvelope,
      postsProcessed: 0,
      replyWorkPendingCount: 0,
      hasMore: true,
      remainingCount: 1,
      nextScanCursor: null
    });
  } else {
    postQueueOutcome = await runNotificationPostSelectionWorkflow({
      step,
      envelope: workflowEnvelope,
      env,
      now: payload.scheduledAt,
      homeActivityRows: [],
      currentPagePostIds: notificationOutcome.pagePostIds ?? [],
      inboxPageCursor: notificationOutcome.pageCommit?.pageCursorAtStart ??
        notificationOutcome.envelope?.cursor?.notificationPageCursor ?? null,
      limit: payload.workProfile === 'b' ? 1 : 3,
      maxCommentWorkUnits: payload.workProfile === 'b' ? 3 : 12,
      runtimeFactory
    });
    workflowEnvelope = postQueueOutcome.envelope;
    if (workflowEnvelope.workUnit !== null) {
      // The notification-comment page remains pending and its cursor stays held,
      // but saved reply jobs are an independent lane. Release this page unit
      // without deferring acknowledgement and reply selection.
      const releasedPostWork = releaseNotificationWorkUnitForResearch(
        workflowEnvelope,
        postQueueOutcome.reason ?? 'notification-post-work-pending'
      );
      workflowEnvelope = releasedPostWork.envelope;
      if (releasedPostWork.deferredWorkUnit) {
        notificationDeferredWorkUnits.push(releasedPostWork.deferredWorkUnit);
      }
    }
    // A bounded comment page may remain pending, but already-saved notification
    // replies are independent public work and can continue on this heartbeat.
  }

  if (!notificationLaneDeferredReason) {
    if (workflowEnvelope.workUnit === null && workflowEnvelope.phase !== 'notification-page') {
      workflowEnvelope = createHeartbeatWorkflowEnvelope({ ...workflowEnvelope, phase: 'notification-page' });
    }
    replyAcknowledgementOutcome = await runNotificationReplyAcknowledgementStep({
      step,
      envelope: workflowEnvelope,
      env,
      now: payload.scheduledAt,
      runtimeFactory
    });
    workflowEnvelope = replyAcknowledgementOutcome.envelope;
    if (workflowEnvelope.workUnit !== null || replyAcknowledgementOutcome.status === 'step-ceiling') {
      deferNotificationLane(workflowEnvelope, replyAcknowledgementOutcome.reason ?? `notification-ack-${replyAcknowledgementOutcome.status}`);
    }
  }

  if (!notificationLaneDeferredReason) {
    replySelectionOutcome = await runNotificationReplySelectionStep({
      step,
      envelope: workflowEnvelope,
      env,
      now: payload.scheduledAt,
      runtimeFactory
    });
    workflowEnvelope = replySelectionOutcome.envelope;
    const selectedReplyWorkUnitActive = workflowEnvelope.workUnit?.kind === 'notification-reply';
    if ((workflowEnvelope.workUnit !== null && !selectedReplyWorkUnitActive) ||
        ['step-ceiling', 'held', 'deferred', 'failed', 'unavailable'].includes(replySelectionOutcome.status)) {
      deferNotificationLane(workflowEnvelope, replySelectionOutcome.reason ??
        `notification-reply-selection-${replySelectionOutcome.status}`);
    } else if (replySelectionOutcome.status === 'available') {
      replyOutcome = await runNotificationReplyDraftStep({
        step,
        envelope: workflowEnvelope,
        env,
        now: payload.scheduledAt,
        runtimeFactory
      });
      workflowEnvelope = replyOutcome.envelope;
      // Only an unfinished Workflow work unit blocks this lane. A held draft
      // with no active work unit is a recorded terminal/retryable outcome;
      // the durable notification selector can revisit it on a later wake.
      if (workflowEnvelope.workUnit !== null || replyOutcome.status === 'step-ceiling') {
        deferNotificationLane(workflowEnvelope, replyOutcome.reason ??
          `notification-reply-draft-${replyOutcome.status}`);
      }
    } else {
      replyOutcome = replySelectionOutcome;
    }
  }

  let publicActionOutcome = null;
  let publicReadbackOutcome = null;
  let publicActionRecoveryEvidenceCarry = [];
  let publicActionEvidenceHistory = [];
  let researchDeferredWorkUnit = null;

  // Leave enough durable steps for a public submission, its separate GET-only
  // readback, at least one research unit, and heartbeat completion. When the
  // notification lane has consumed that allowance, defer public work safely.
  if (workflowEnvelope.stepCount >= HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat) {
    let ceilingProfileCheckSummary = publicActionOutcome?.profileCheckSummary ?? null;
    if (publicActionWorkflowAvailable &&
        workflowEnvelope.stepCount === HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat) {
      const profileRuntime = runtimeFactory(env, {
        workProfile: workflowEnvelope.workProfile,
        budgetScopeId: workflowEnvelope.scopeId,
        subrequestBudgetSnapshot: workflowEnvelope.subrequestBudgetSnapshot
      });
      const profileCheckRuntime = {
        ...profileRuntime,
        ports: {
          ...profileRuntime.ports,
          storage: {
            ...(profileRuntime.ports.storage ?? {}),
            // No durable Workflow steps remain. Keep this final ownership
            // check GET-only; its summary is returned with the step-ceiling result.
            recordHeartbeatEvent: undefined
          }
        }
      };
      ceilingProfileCheckSummary = await checkIdleNaturalSlotProfile(
        profileCheckRuntime,
        workflowEnvelope,
        profileRuntime.ports.clock.now(),
        ceilingProfileCheckSummary
      );
      const profileBudgetSnapshot = profileRuntime.getSubrequestBudgetSnapshot?.() ?? null;
      if (profileBudgetSnapshot) {
        workflowEnvelope = Object.freeze({
          ...workflowEnvelope,
          subrequestBudgetSnapshot: profileBudgetSnapshot
        });
      }
    }
    return Object.freeze({
      status: 'step-ceiling',
      postScheduling,
      notificationStatus: pageCursorOutcome.status,
      postQueueStatus: postQueueOutcome.status,
      postQueuePostsProcessed: postQueueOutcome.postsProcessed,
      notificationReplyStatus: replyOutcome.status,
      notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
      notificationDeferredWorkUnits,
      notificationLaneDeferredReason,
      notificationPageCursorStatus: pageCursorOutcome.status,
      publicActionStatus: 'deferred-step-ceiling',
      profileCheckSummary: ceilingProfileCheckSummary,
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: workflowEnvelope.stepCount - envelope.stepCount,
      envelope: workflowEnvelope
    });
  }

  if (publicActionWorkflowAvailable && workflowEnvelope.stepCount <= 48) {
    publicActionOutcome = await publicActionPreparationStep({
      step,
      envelope: workflowEnvelope,
      env,
      notificationSyncSummary: createWorkflowNotificationSyncSummary({
        notificationOutcome,
        postQueueOutcome,
        replyOutcome,
        wakeSlot: payload.scheduledAt
      }),
      profileCheckOnly: workflowEnvelope.stepCount > 38,
      runtimeFactory
    });
    workflowEnvelope = publicActionOutcome.envelope;

    if (workflowEnvelope.phase === 'public-submit') {
      // Submission is a separate durable step, but it must not discard the
      // profile check already completed by preparation. Later continuations
      // reuse that check for this same natural heartbeat.
      const initialProfileCheckSummary = publicActionOutcome.profileCheckSummary ?? null;
      const submissionOutcome = await runPublicActionSubmissionStep({
        step,
        envelope: workflowEnvelope,
        env,
        pendingHeartbeatCompletion: publicActionOutcome.pendingHeartbeatCompletion ?? null,
        workflowHeartbeatState: publicActionOutcome.heartbeatState ?? null,
        runtimeFactory
      });
      publicActionOutcome = {
        ...submissionOutcome,
        profileCheckSummary: initialProfileCheckSummary
      };
      workflowEnvelope = publicActionOutcome.envelope;
    }

    // A held, unavailable or absent public action is isolated work. It must
    // never prevent the independent research lane from using the remaining
    // durable-step allowance; the final completion step still settles any
    // heartbeat lease returned by the public-action coordinator.



    if (workflowEnvelope.phase === 'public-readback') {
      publicReadbackOutcome = await publicActionReadbackStep({
        step,
        envelope: workflowEnvelope,
        env,
        heartbeatState: publicActionOutcome.heartbeatState ?? null,
        pendingHeartbeatCompletion: publicActionOutcome.pendingHeartbeatCompletion ?? null,
        runtimeFactory
      });
      workflowEnvelope = publicReadbackOutcome.envelope;

    }
  }

  publicActionRecoveryEvidenceCarry = createWorkflowPublicActionRecoveryEvidence(
    publicActionOutcome?.readbackRecoveries
  );
  let publicActionStatuses = derivePublicActionWorkflowStatuses(publicActionOutcome, publicReadbackOutcome);
  let publicActionEvidence = createWorkflowPublicActionEvidence(
    publicActionOutcome, publicReadbackOutcome, publicActionStatuses
  );
  publicActionEvidenceHistory = publicActionEvidence ? [publicActionEvidence] : [];
  let publicActionRecoveryEvidence = publicActionRecoveryEvidenceCarry;
  const initialPublicActionOutcome = publicActionOutcome;
  const initialPublicReadbackOutcome = publicReadbackOutcome;
  const readbackRecoveryReceipt = initialPublicActionOutcome?.receipt?.submissionResult;
  const readbackRecoveryEvidence = initialPublicReadbackOutcome?.publicReadbackEvidence ??
    initialPublicActionOutcome?.publicReadbackEvidence;
  const recoveredActionKind = initialPublicActionOutcome?.job?.kind;
  const safeNotificationReplyRecovery = recoveredActionKind === 'notification-reply' &&
    ['held', 'deferred'].includes(initialPublicActionOutcome?.job?.state) &&
    initialPublicActionOutcome.transportOutcome === 'accepted' &&
    ['visible-unverified', 'unavailable'].includes(initialPublicActionOutcome.publicReadback) &&
    initialPublicActionOutcome.resolution?.state === 'uncertain' &&
    initialPublicActionOutcome.resolution?.retryable === false &&
    ['comment-visible-verification-pending', 'public-readback-unavailable'].includes(initialPublicActionOutcome.resolution?.reason) &&
    readbackRecoveryReceipt?.accepted === true &&
    readbackRecoveryReceipt.remoteKind === 'comment' &&
    typeof readbackRecoveryReceipt.remoteId === 'string' &&
    readbackRecoveryReceipt.remoteId.trim().length > 0 &&
    readbackRecoveryReceipt.remoteId === readbackRecoveryEvidence?.remoteId;
  const publicActionCompletion = initialPublicReadbackOutcome?.pendingHeartbeatCompletion ??
    initialPublicActionOutcome?.pendingHeartbeatCompletion ?? null;
  const continuationHeartbeatState = initialPublicReadbackOutcome?.heartbeatState ??
    initialPublicActionOutcome?.heartbeatState ?? null;
  const continuationActiveRun = continuationHeartbeatState?.activeRun;
  const leaseStartedAtMs = Date.parse(continuationActiveRun?.startedAt ?? '');
  const leaseExpiresAtMs = Date.parse(continuationActiveRun?.leaseExpiresAt ?? '');
  const actionFinishedAtMs = Date.parse(
    publicActionCompletion?.finishedAt ??
    initialPublicReadbackOutcome?.finishedAt ??
    initialPublicActionOutcome?.finishedAt ??
    workflowEnvelope.lastPublicWriteAt ??
    ''
  );
  const leaseDeadlineStillValid = publicActionCompletion
    ? publicActionCompletion.deadlineReached === false
    : nowProvider() < leaseExpiresAtMs;
  const leaseOwnedAtPublicActionCompletion = continuationActiveRun?.runId === payload.heartbeatId &&
    Number.isFinite(leaseStartedAtMs) &&
    Number.isFinite(leaseExpiresAtMs) &&
    Number.isFinite(actionFinishedAtMs) &&
    leaseStartedAtMs <= actionFinishedAtMs &&
    actionFinishedAtMs < leaseExpiresAtMs &&
    leaseDeadlineStillValid;
  const readbackRecoveryContinuationEligible = isReadbackRecoveryContinuationEligible({
    recoveredActionKind,
    safeNotificationReplyRecovery,
    readbackOnlyRecovery: initialPublicActionOutcome?.readbackOnlyRecovery === true,
    publicWrites: initialPublicActionOutcome?.publicWrites ?? 0
  });
  const completedPublicActionContinuationEligible =
    Number(initialPublicActionOutcome?.publicWrites ?? 0) > 0 &&
    initialPublicActionOutcome?.readbackOnlyRecovery !== true;
  const canContinueAfterPublicAction = publicActionWorkflowAvailable &&
    (readbackRecoveryContinuationEligible || completedPublicActionContinuationEligible) &&
    leaseOwnedAtPublicActionCompletion &&
    workflowEnvelope.publicWrites < HEARTBEAT_WORKFLOW_LIMITS.maxPublicWritesPerHeartbeat;
  const researchStepsAvailable = HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat - workflowEnvelope.stepCount;
  const researchStepReserve = canContinueAfterPublicAction && researchStepsAvailable >= 5 ? 5 : 1;
  const researchStepBudget = Math.max(0, researchStepsAvailable - researchStepReserve);
  if (researchStepsAvailable <= 1) {
    return Object.freeze({
      status: 'step-ceiling',
      postScheduling,
      notificationStatus: pageCursorOutcome.status,
      postQueueStatus: postQueueOutcome.status,
      postQueuePostsProcessed: postQueueOutcome.postsProcessed,
      notificationReplyStatus: replyOutcome.status,
      notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
      notificationDeferredWorkUnits,
      notificationLaneDeferredReason,
      notificationPageCursorStatus: pageCursorOutcome.status,
      publicActionStatus: publicActionStatuses.publicActionStatus,
      publicActionReadbackStatus: publicActionStatuses.publicActionReadbackStatus,
      publicActionEvidence,
      publicActionRecoveryEvidence,
      pendingHeartbeatCompletion: publicReadbackOutcome?.pendingHeartbeatCompletion ?? publicActionOutcome?.pendingHeartbeatCompletion ?? null,
      heartbeatState: publicReadbackOutcome?.heartbeatState ?? publicActionOutcome?.heartbeatState ?? null,
      researchPhaseCheckpointed: false,
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: workflowEnvelope.stepCount - envelope.stepCount,
      envelope: workflowEnvelope
    });
  }

  let outcome = protectedResearchIncomplete
    ? Object.freeze({
        status: 'incomplete',
        envelope: workflowEnvelope.workUnit === null
          ? createHeartbeatWorkflowEnvelope({ ...workflowEnvelope, phase: 'complete' })
          : workflowEnvelope,
        executedSteps: 0
      })
    : protectedResearchDeferred
      ? Object.freeze({
          status: 'deferred',
          envelope: workflowEnvelope.workUnit === null
            ? createHeartbeatWorkflowEnvelope({ ...workflowEnvelope, phase: 'complete' })
            : workflowEnvelope,
          executedSteps: 0
        })
      : researchStepBudget > 0
      ? await runResearchWorkflowLoop({
          step,
          envelope: workflowEnvelope,
          env,
          now: payload.scheduledAt,
          runtimeFactory,
          maxSteps: researchStepBudget
        })
      : Object.freeze({
          status: 'incomplete',
          envelope: workflowEnvelope,
          executedSteps: 0
        });

  workflowEnvelope = outcome.envelope;

  let continuationAttemptStatus = null;
  let continuationAttemptJobId = null;
  let continuationAttemptJobKind = null;
  let continuationAttemptPublicWrites = 0;
  let continuationAttemptPhase = null;
  let continuationAttemptReason = null;
  let continuationAttemptPrepared = false;
  let continuationAttemptJobState = null;
  let continuationAttemptJobReason = null;
  let continuationAttemptCompletion = null;

  // Keep the first public-action slot recovery-first. Its same-heartbeat
  // continuation may publish one independent comment/reply; when that first
  // slot was GET-only recovery, allow one further comment-only pass so recovery
  // does not halve discussion throughput. The coordinator still enforces the
  // exact lease, pending-action exclusion, three-write ceiling and 21-second gap.
  if (canContinueAfterPublicAction && workflowEnvelope.stepCount <= 43) {
    const lastPublicWriteAtMs = Date.parse(workflowEnvelope.lastPublicWriteAt ?? '');
    const remainingPublicWriteGapMs = Number.isFinite(lastPublicWriteAtMs) &&
      Number.isFinite(actionFinishedAtMs)
      ? Math.max(0, lastPublicWriteAtMs + HEARTBEAT_WORKFLOW_LIMITS.minimumPublicWriteGapMs - actionFinishedAtMs)
      : 0;
    // The spacing wait is durable. Count it in Rusty's internal 48-step
    // heartbeat budget even though Cloudflare excludes sleep from its hard
    // Workflow step cap. If sleep is unavailable, fail closed and defer.
    const canRespectPublicWriteGap = remainingPublicWriteGapMs === 0 ||
      typeof step.sleep === 'function';
    if (canRespectPublicWriteGap) {
      if (remainingPublicWriteGapMs > 0) {
        const sleepSeconds = Math.ceil(remainingPublicWriteGapMs / 1000);
        await step.sleep(
          'public-action-minimum-gap:' + payload.heartbeatId + ':' + workflowEnvelope.publicWrites,
          sleepSeconds + ' seconds'
        );
        workflowEnvelope = createHeartbeatWorkflowEnvelope({
          ...workflowEnvelope,
          stepCount: workflowEnvelope.stepCount + 1
        });
      }
    if (workflowEnvelope.workUnit !== null) {
      const released = releaseResearchWorkUnitForNotifications(
        workflowEnvelope,
        'public-action-after-research'
      );
      workflowEnvelope = released.envelope;
      researchDeferredWorkUnit = released.deferredWorkUnit;
    }
    workflowEnvelope = createHeartbeatWorkflowEnvelope({
      ...workflowEnvelope,
      phase: 'public-write',
      workUnit: null
    });
    const activeRun = continuationActiveRun;
    // Preserve the freshest profile check across every durable continuation in
    // this heartbeat. The initial recovery step may not have produced one;
    // the first post-research continuation can then supply it for later passes.
    let continuationProfileCheckSummary = initialPublicActionOutcome.profileCheckSummary ?? null;
    let continuationOutcome = await publicActionPreparationStep({
      step,
      envelope: workflowEnvelope,
      env,
      notificationSyncSummary: createWorkflowNotificationSyncSummary({
        notificationOutcome,
        postQueueOutcome,
        replyOutcome,
        wakeSlot: payload.scheduledAt
      }),
      leaseContinuation: {
        runId: payload.heartbeatId,
        startedAt: activeRun.startedAt,
        leaseExpiresAt: activeRun.leaseExpiresAt
      },
      profileCheckSummary: continuationProfileCheckSummary,
      workflowHeartbeatState: initialPublicActionOutcome.heartbeatState ?? null,
      commentOnlyContinuation: true,
      runtimeFactory
    });
    workflowEnvelope = continuationOutcome.envelope;
    continuationProfileCheckSummary = continuationOutcome.profileCheckSummary ??
      continuationProfileCheckSummary;

    if (workflowEnvelope.phase === 'public-submit') {
      continuationOutcome = await runPublicActionSubmissionStep({
        step,
        envelope: workflowEnvelope,
        env,
        pendingHeartbeatCompletion: continuationOutcome.pendingHeartbeatCompletion ??
          initialPublicActionOutcome.pendingHeartbeatCompletion,
        workflowHeartbeatState: continuationOutcome.heartbeatState ??
          initialPublicActionOutcome.heartbeatState ?? null,
        runtimeFactory
      });
      workflowEnvelope = continuationOutcome.envelope;
    }

    let continuationReadbackOutcome = null;
    if (workflowEnvelope.phase === 'public-readback') {
      continuationReadbackOutcome = await publicActionReadbackStep({
        step,
        envelope: workflowEnvelope,
        env,
        heartbeatState: continuationOutcome.heartbeatState ??
          initialPublicActionOutcome.heartbeatState ?? null,
        pendingHeartbeatCompletion: continuationOutcome.pendingHeartbeatCompletion ??
          initialPublicActionOutcome.pendingHeartbeatCompletion ?? null,
        runtimeFactory
      });
      workflowEnvelope = continuationReadbackOutcome.envelope;
    }
    continuationAttemptStatus = continuationOutcome?.status ?? null;
    continuationAttemptJobId = continuationOutcome?.job?.id ?? null;
    continuationAttemptJobKind = continuationOutcome?.job?.kind ?? null;
    continuationAttemptPublicWrites = Number(continuationOutcome?.publicWrites ?? 0);
    continuationAttemptPhase = workflowEnvelope.phase;
    continuationAttemptReason = continuationOutcome?.reason ?? null;
    continuationAttemptPrepared = Boolean(continuationOutcome?.preparedPublicAction);
    continuationAttemptJobState = continuationOutcome?.job?.state ?? null;
    continuationAttemptJobReason = continuationOutcome?.job?.reason ?? null;
    continuationAttemptCompletion = continuationOutcome?.pendingHeartbeatCompletion
      ? {
          finalStatus: continuationOutcome.pendingHeartbeatCompletion.finalStatus ?? null,
          completionReason: continuationOutcome.pendingHeartbeatCompletion.completionReason ?? null,
          deadlineReached: continuationOutcome.pendingHeartbeatCompletion.deadlineReached ?? null
        }
      : null;

    publicActionRecoveryEvidenceCarry = [
      ...publicActionRecoveryEvidenceCarry,
      ...createWorkflowPublicActionRecoveryEvidence(continuationOutcome.readbackRecoveries)
    ];
    const continuationFoundWork = continuationOutcome.status !== 'no-due-public-action' &&
      (continuationOutcome.job !== null && continuationOutcome.job !== undefined ||
        Number(continuationOutcome.publicWrites ?? 0) > 0 ||
        continuationOutcome.preparedPublicAction !== null &&
          continuationOutcome.preparedPublicAction !== undefined ||
        continuationOutcome.readbackOnlyRecovery === true);
    if (continuationFoundWork) {
      const continuationStatuses = derivePublicActionWorkflowStatuses(
        continuationOutcome, continuationReadbackOutcome
      );
      const continuationEvidence = createWorkflowPublicActionEvidence(
        continuationOutcome, continuationReadbackOutcome, continuationStatuses
      );
      if (continuationEvidence) {
        publicActionEvidenceHistory = [...publicActionEvidenceHistory, continuationEvidence]
          .filter((item, index, items) =>
            items.findIndex(candidate => candidate.actionId === item.actionId) === index)
          .slice(0, 3);
      }
      publicActionOutcome = {
        ...continuationOutcome,
        pendingHeartbeatCompletion: continuationReadbackOutcome?.pendingHeartbeatCompletion ??
          continuationOutcome.pendingHeartbeatCompletion ??
          initialPublicActionOutcome.pendingHeartbeatCompletion,
        heartbeatState: continuationReadbackOutcome?.heartbeatState ??
          continuationOutcome.heartbeatState ?? initialPublicActionOutcome.heartbeatState
      };
      publicReadbackOutcome = continuationReadbackOutcome;
    } else {
      publicActionOutcome = {
        ...initialPublicActionOutcome,
        pendingHeartbeatCompletion: continuationOutcome.pendingHeartbeatCompletion ??
          initialPublicActionOutcome.pendingHeartbeatCompletion,
        heartbeatState: continuationOutcome.heartbeatState ?? initialPublicActionOutcome.heartbeatState
      };
      publicReadbackOutcome = initialPublicReadbackOutcome;
    }

    // A recovery-only first pass consumes no public-write allowance. If the
    // independent continuation then publishes a comment/reply, use one final
    // bounded comment-only pass to avoid limiting the heartbeat to one new
    // public action solely because an older item needed GET-only recovery.
    const followOnHeartbeatState = continuationReadbackOutcome?.heartbeatState ??
      continuationOutcome.heartbeatState ??
      initialPublicActionOutcome.heartbeatState ?? null;
    const followOnActiveRun = followOnHeartbeatState?.activeRun ?? null;
    const followOnCompletion = continuationReadbackOutcome?.pendingHeartbeatCompletion ??
      continuationOutcome.pendingHeartbeatCompletion ??
      initialPublicActionOutcome.pendingHeartbeatCompletion ?? null;
    const followOnLeaseStartedAtMs = Date.parse(followOnActiveRun?.startedAt ?? '');
    const followOnLeaseExpiresAtMs = Date.parse(followOnActiveRun?.leaseExpiresAt ?? '');
    const followOnFinishedAtMs = Date.parse(
      followOnCompletion?.finishedAt ??
      continuationReadbackOutcome?.finishedAt ??
      continuationOutcome.finishedAt ??
      workflowEnvelope.lastPublicWriteAt ??
      ''
    );
    const followOnDeadlineStillValid = followOnCompletion
      ? followOnCompletion.deadlineReached === false
      : nowProvider() < followOnLeaseExpiresAtMs;
    const followOnLeaseStillOwned = followOnActiveRun?.runId === payload.heartbeatId &&
      Number.isFinite(followOnLeaseStartedAtMs) &&
      Number.isFinite(followOnLeaseExpiresAtMs) &&
      Number.isFinite(followOnFinishedAtMs) &&
      followOnLeaseStartedAtMs <= followOnFinishedAtMs &&
      followOnFinishedAtMs < followOnLeaseExpiresAtMs &&
      followOnDeadlineStillValid;
    // Keep the continuation policy in one pure helper so its safety limits
    // can be tested independently from the full durable-step fixture.
    const canRunAdditionalCommentContinuation = shouldRunAdditionalCommentContinuation({
      readbackRecoveryContinuationEligible,
      completedPublicActionContinuationEligible,
      continuationFoundWork,
      continuationOutcome,
      publicWrites: workflowEnvelope.publicWrites,
      followOnLeaseStillOwned,
      stepCount: workflowEnvelope.stepCount
    });

    if (canRunAdditionalCommentContinuation) {
      const lastPublicWriteAtMs = Date.parse(workflowEnvelope.lastPublicWriteAt ?? '');
      const remainingPublicWriteGapMs = Number.isFinite(lastPublicWriteAtMs) &&
        Number.isFinite(followOnFinishedAtMs)
        ? Math.max(0, lastPublicWriteAtMs + HEARTBEAT_WORKFLOW_LIMITS.minimumPublicWriteGapMs - followOnFinishedAtMs)
        : 0;
      const canRespectPublicWriteGap = remainingPublicWriteGapMs === 0 ||
        typeof step.sleep === 'function';
      if (canRespectPublicWriteGap) {
        if (remainingPublicWriteGapMs > 0) {
          const sleepSeconds = Math.ceil(remainingPublicWriteGapMs / 1000);
          await step.sleep(
            'public-action-minimum-gap:' + payload.heartbeatId + ':' + workflowEnvelope.publicWrites,
            sleepSeconds + ' seconds'
          );
          workflowEnvelope = createHeartbeatWorkflowEnvelope({
            ...workflowEnvelope,
            stepCount: workflowEnvelope.stepCount + 1
          });
        }
        if (workflowEnvelope.workUnit !== null) {
          const released = releaseResearchWorkUnitForNotifications(
            workflowEnvelope,
            'public-action-after-research'
          );
          workflowEnvelope = released.envelope;
          researchDeferredWorkUnit = released.deferredWorkUnit;
        }
        workflowEnvelope = createHeartbeatWorkflowEnvelope({
          ...workflowEnvelope,
          phase: 'public-write',
          workUnit: null
        });
        let additionalOutcome = await publicActionPreparationStep({
          step,
          envelope: workflowEnvelope,
          env,
          notificationSyncSummary: createWorkflowNotificationSyncSummary({
        notificationOutcome,
        postQueueOutcome,
        replyOutcome,
        wakeSlot: payload.scheduledAt
      }),
          leaseContinuation: {
            runId: payload.heartbeatId,
            startedAt: followOnActiveRun.startedAt,
            leaseExpiresAt: followOnActiveRun.leaseExpiresAt
          },
          profileCheckSummary: continuationProfileCheckSummary,
          workflowHeartbeatState: followOnHeartbeatState ?? null,
          commentOnlyContinuation: true,
          runtimeFactory
        });
        workflowEnvelope = additionalOutcome.envelope;
        continuationProfileCheckSummary = additionalOutcome.profileCheckSummary ??
          continuationProfileCheckSummary;

        if (workflowEnvelope.phase === 'public-submit') {
          additionalOutcome = await runPublicActionSubmissionStep({
            step,
            envelope: workflowEnvelope,
            env,
            pendingHeartbeatCompletion: additionalOutcome.pendingHeartbeatCompletion ??
              followOnCompletion,
            workflowHeartbeatState: additionalOutcome.heartbeatState ??
              followOnHeartbeatState ?? null,
            runtimeFactory
          });
          workflowEnvelope = additionalOutcome.envelope;
        }

        let additionalReadbackOutcome = null;
        if (workflowEnvelope.phase === 'public-readback') {
          additionalReadbackOutcome = await publicActionReadbackStep({
            step,
            envelope: workflowEnvelope,
            env,
            heartbeatState: additionalOutcome.heartbeatState ??
              followOnHeartbeatState,
            pendingHeartbeatCompletion: additionalOutcome.pendingHeartbeatCompletion ??
              followOnCompletion,
            runtimeFactory
          });
          workflowEnvelope = additionalReadbackOutcome.envelope;
        }
        publicActionRecoveryEvidenceCarry = [
          ...publicActionRecoveryEvidenceCarry,
          ...createWorkflowPublicActionRecoveryEvidence(additionalOutcome.readbackRecoveries)
        ];
        const additionalFoundWork = additionalOutcome.status !== 'no-due-public-action' &&
          (additionalOutcome.job !== null && additionalOutcome.job !== undefined ||
            Number(additionalOutcome.publicWrites ?? 0) > 0 ||
            additionalOutcome.preparedPublicAction !== null &&
              additionalOutcome.preparedPublicAction !== undefined ||
            additionalOutcome.readbackOnlyRecovery === true);
        if (additionalFoundWork) {
          const additionalStatuses = derivePublicActionWorkflowStatuses(
            additionalOutcome, additionalReadbackOutcome
          );
          const additionalEvidence = createWorkflowPublicActionEvidence(
            additionalOutcome, additionalReadbackOutcome, additionalStatuses
          );
          if (additionalEvidence) {
            publicActionEvidenceHistory = [...publicActionEvidenceHistory, additionalEvidence]
              .filter((item, index, items) =>
                items.findIndex(candidate => candidate.actionId === item.actionId) === index)
              .slice(0, 3);
          }
          publicActionOutcome = {
            ...additionalOutcome,
            pendingHeartbeatCompletion: additionalReadbackOutcome?.pendingHeartbeatCompletion ??
              additionalOutcome.pendingHeartbeatCompletion ??
              followOnCompletion,
            heartbeatState: additionalReadbackOutcome?.heartbeatState ??
              additionalOutcome.heartbeatState ??
              followOnHeartbeatState
          };
          publicReadbackOutcome = additionalReadbackOutcome;
        } else {
          publicActionOutcome = {
            ...publicActionOutcome,
            pendingHeartbeatCompletion: additionalOutcome.pendingHeartbeatCompletion ??
              publicActionOutcome.pendingHeartbeatCompletion,
            heartbeatState: additionalOutcome.heartbeatState ??
              publicActionOutcome.heartbeatState
          };
        }
      }
    }

    if (workflowEnvelope.workUnit === null) {
      workflowEnvelope = createHeartbeatWorkflowEnvelope({
        ...workflowEnvelope,
        phase: 'complete'
      });
    }
    publicActionStatuses = derivePublicActionWorkflowStatuses(publicActionOutcome, publicReadbackOutcome);
    publicActionEvidence = createWorkflowPublicActionEvidence(
      publicActionOutcome, publicReadbackOutcome, publicActionStatuses
    );
    publicActionRecoveryEvidence = publicActionRecoveryEvidenceCarry;
    }
  }

  if (workflowEnvelope.workUnit === null && workflowEnvelope.phase !== 'complete') {
    workflowEnvelope = createHeartbeatWorkflowEnvelope({
      ...workflowEnvelope,
      phase: 'complete'
    });
  }
  const pendingHeartbeatCompletion = publicReadbackOutcome?.pendingHeartbeatCompletion ??
    publicActionOutcome?.pendingHeartbeatCompletion ?? null;

  return Object.freeze({
    status: outcome.status,
    postScheduling,
    notificationStatus: pageCursorOutcome.status === 'skipped'
      ? notificationOutcome.status : pageCursorOutcome.status,
    postQueueStatus: postQueueOutcome.status,
    postQueuePostsProcessed: postQueueOutcome.postsProcessed,
    postQueueSelectedPostIds: Array.isArray(postQueueOutcome.selectedPostIds)
      ? postQueueOutcome.selectedPostIds : [],
    postQueueSelectedPostDetails: Array.isArray(postQueueOutcome.selectedPostDetails)
      ? postQueueOutcome.selectedPostDetails : [],
    postQueueCurrentPagePendingPostIds: Array.isArray(postQueueOutcome.currentPagePendingPostIds)
      ? postQueueOutcome.currentPagePendingPostIds : [],
    postQueueCurrentPageRemainingCount: Number.isInteger(postQueueOutcome.currentPageRemainingCount)
      ? postQueueOutcome.currentPageRemainingCount : null,
    postQueuePagePostIds: Array.isArray(postQueueOutcome.pagePostIds)
      ? postQueueOutcome.pagePostIds : [],
    postQueueInboxPageCursor: postQueueOutcome.inboxPageCursor ?? null,
    postQueueNextScanCursor: postQueueOutcome.nextScanCursor ?? null,
    postQueueCursorCheckpointed: postQueueOutcome.cursorCheckpointed === true,
    notificationPersistedPageCursor: pageCursorOutcome.persistedPageCursor ?? null,
    replyWorkPendingCount: postQueueOutcome.replyWorkPendingCount ?? 0,
    notificationReplyStatus: replyOutcome.status,
    notificationReplySelectedCount: Number.isSafeInteger(replySelectionOutcome.selectedCount)
      ? replySelectionOutcome.selectedCount : null,
    notificationReplyExpiredCount: Number.isSafeInteger(replySelectionOutcome.expiredNotificationCount)
      ? replySelectionOutcome.expiredNotificationCount : 0,
    notificationReplyExpiryWarnings: Array.isArray(replySelectionOutcome.expiryWarnings)
      ? replySelectionOutcome.expiryWarnings.filter(value => typeof value === 'string' && /^[a-z][a-z0-9-]{0,79}$/u.test(value)).slice(0, 5)
      : [],
    notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
    notificationDeferredWorkUnits,
    notificationLaneDeferredReason,
    notificationReplyJobId: replyOutcome.jobId ?? null,
    notificationReplyDraftAttempts: replyOutcome.draftAttempts ?? 0,
    notificationReplyDraftAccepted: replyOutcome.draftAccepted ?? 0,
    notificationInboxReadStatus: notificationOutcome.pageReadStatus ?? notificationOutcome.status ?? 'not-recorded',
    notificationInboxReadError: notificationOutcome.error ?? null,
    notificationReadAttempts: notificationOutcome.pageReadStatus === 'not-attempted' ? 0 : 1,
    notificationPagesRead: notificationOutcome.pageReadStatus === 'available' ? 1 : 0,
    notificationsSeen: notificationOutcome.pageItemCount ?? notificationOutcome.processedItems ?? 0,
    notificationItemsProcessed: notificationOutcome.processedItems ?? 0,
    notificationItemsPersisted: notificationOutcome.notificationItemsPersisted ?? 0,
    notificationUnclassifiedItems: notificationOutcome.notificationUnclassifiedItems ?? 0,
    notificationCategoryCounts: notificationOutcome.notificationCategoryCounts ?? {},
    notificationPageHasMore: typeof notificationOutcome.pageHasMore === 'boolean'
      ? notificationOutcome.pageHasMore
      : typeof notificationOutcome.pageCommit?.hasMore === 'boolean' ? notificationOutcome.pageCommit.hasMore : null,
    notificationPageFullyProcessed: typeof notificationOutcome.pageFullyProcessed === 'boolean'
      ? notificationOutcome.pageFullyProcessed
      : typeof notificationOutcome.pageCommit?.pageFullyProcessed === 'boolean'
        ? notificationOutcome.pageCommit.pageFullyProcessed : null,
    notificationPagePostCount: notificationOutcome.pagePostCount ?? 0,
    notificationPostsChecked: postQueueOutcome.postsProcessed ?? 0,
    notificationCommentWorkUnitsProcessed: postQueueOutcome.commentWorkUnitsProcessed ?? 0,
    notificationReplyJobsPersisted: typeof replyOutcome.jobId === 'string' && replyOutcome.jobId.trim() ? 1 : 0,
    notificationPageCursorStatus: pageCursorOutcome.status,
    publicActionStatus: publicActionStatuses.publicActionStatus,
    publicActionJobId: publicActionOutcome?.job?.id ?? null,
    publicActionJobIds: publicActionEvidenceHistory.map(item => item.jobId),
    publicActionWrites: workflowEnvelope.publicWrites,
    publicActionReadbackStatus: publicActionStatuses.publicActionReadbackStatus,
    publicActionEvidence,
    publicActionEvidenceHistory,
    publicActionRecoveryEvidence,
    heartbeatCompletionStatus: pendingHeartbeatCompletion ? 'pending-research' : 'not-pending',
    pendingHeartbeatCompletion,
    heartbeatState: publicReadbackOutcome?.heartbeatState ?? publicActionOutcome?.heartbeatState ?? null,
    researchPhaseCheckpointed: outcome.status !== 'incomplete',
    researchStepStatus: outcome.status,
    researchStepsExecuted: outcome.executedSteps ?? 0,
    ...aggregateResearchStepDiagnostics([
      ...(Array.isArray(protectedResearchOutcome?.outcomes) ? protectedResearchOutcome.outcomes : []),
      ...(Array.isArray(outcome?.outcomes) ? outcome.outcomes : [])
    ]),
    protectedResearchStatus: protectedResearchOutcome?.status ?? 'not-applicable',
    protectedResearchSteps: protectedResearchOutcome?.executedSteps ?? 0,
    researchJobIds: collectResearchJobIdsFromOutcomes(protectedResearchOutcome, outcome),
    protectedResearchDeferredWorkUnit,
    researchDeferredWorkUnit,
    homeActivityStatus: 'deferred',
    homeActivityPostsAvailable: 0,
    heartbeatId: payload.heartbeatId,
    workProfile: payload.workProfile,
    executedSteps: workflowEnvelope.stepCount - envelope.stepCount,
    envelope: workflowEnvelope,
    ...(includeContinuationDiagnostics === true ? {
      continuationDiagnostics: Object.freeze({
        publicActionWorkflowAvailable,
        initialPublicWrites: Number(initialPublicActionOutcome?.publicWrites ?? 0),
        readbackOnlyRecovery: initialPublicActionOutcome?.readbackOnlyRecovery === true,
        activeRunPresent: Boolean(continuationActiveRun),
        activeRunIdMatches: continuationActiveRun?.runId === payload.heartbeatId,
        leaseDeadlineStillValid,
        leaseOwnedAtPublicActionCompletion,
        completedPublicActionContinuationEligible,
        readbackRecoveryContinuationEligible,
        canContinueAfterPublicAction,
        continuationAttemptStatus,
        continuationAttemptJobId,
        continuationAttemptJobKind,
        continuationAttemptPublicWrites,
        continuationAttemptPhase,
        continuationAttemptReason,
        continuationAttemptPrepared,
        continuationAttemptJobState,
        continuationAttemptJobReason,
        continuationAttemptCompletion,
        stepCountAfterResearch: workflowEnvelope.stepCount,
        publicWritesAfterInitialAction: workflowEnvelope.publicWrites
      })
    } : {})
  });
}


export function derivePublicActionWorkflowStatuses(submissionOutcome, readbackOutcome) {
  if (!readbackOutcome) {
    const submissionStatus = submissionOutcome?.status ?? 'not-run';
    const awaitingReadback = ['submitted', 'readback-recovery-pending', 'sent']
      .includes(submissionStatus);
    return Object.freeze({
      publicActionStatus: submissionStatus,
      publicActionReadbackStatus: awaitingReadback ? 'readback-pending' : 'not-required'
    });
  }
  const resolution = readbackOutcome.resolution?.state ?? null;
  const job = readbackOutcome.job ?? submissionOutcome?.job ?? null;
  const kind = job?.kind ?? submissionOutcome?.job?.kind ?? null;
  const evidence = readbackOutcome.publicReadbackEvidence ?? {};
  const publicListingConfirmed = hasExactPublicListing(kind, evidence);
  if (publicListingConfirmed) {
    const badgeOnlyHold = readbackOutcome.publicReadback === 'visible-unverified' ||
      ['comment-visible-verification-pending', 'public-comment-visible-verification-pending',
        'post-visible-verification-pending', 'public-post-visible-verification-pending'].includes(
        readbackOutcome.resolution?.reason ?? job?.reason
      );
    const status = job?.state === 'completed' || badgeOnlyHold
      ? 'published' : 'published-with-hold';
    return Object.freeze({ publicActionStatus: status, publicActionReadbackStatus: status });
  }
  if (resolution === 'not-visible') {
    return Object.freeze({ publicActionStatus: 'not-visible', publicActionReadbackStatus: 'not-visible' });
  }
  if (resolution === 'uncertain') {
    return Object.freeze({ publicActionStatus: 'readback-pending', publicActionReadbackStatus: 'readback-pending' });
  }
  const readbackStatus = readbackOutcome.status ?? 'not-required';
  const publicActionStatus = submissionOutcome?.status ??
    (readbackStatus === 'processed' ? 'readback-unresolved' : readbackStatus);
  const publicActionReadbackStatus = readbackStatus === 'processed'
    ? 'readback-unresolved' : readbackStatus;
  return Object.freeze({ publicActionStatus, publicActionReadbackStatus });
}


export function createWorkflowPublicActionEvidence(submissionOutcome, readbackOutcome, statuses = {}) {
  const job = readbackOutcome?.job ?? submissionOutcome?.job ?? null;
  const actionId = readbackOutcome?.actionId ?? submissionOutcome?.actionId ?? job?.id ?? null;
  const hasPublicWriteCount = Number.isFinite(submissionOutcome?.publicWrites);
  const attempted = hasPublicWriteCount
    ? submissionOutcome.publicWrites > 0
    : ['submitted', 'sent'].includes(submissionOutcome?.status);
  const hasReadbackState = Boolean(readbackOutcome) ||
    submissionOutcome?.readbackOnlyRecovery === true ||
    ['readback-recovery-pending', 'readback-pending', 'readback-unresolved'].includes(submissionOutcome?.status);
  if ((!attempted && !hasReadbackState) || typeof actionId !== 'string' || !actionId.trim() ||
      typeof job?.kind !== 'string') return null;

  const saved = readbackOutcome?.publicReadbackEvidence ??
    submissionOutcome?.publicReadbackEvidence ?? null;
  const publicReadback = readbackOutcome?.publicReadback ??
    submissionOutcome?.publicReadback ?? null;
  const publicReadbackStatus = typeof publicReadback === 'string'
    ? publicReadback
    : statuses.publicActionReadbackStatus ?? 'pending';
  const renderedBadge = renderedBadgeEvidenceFor(saved);
  const receiptResult = submissionOutcome?.receipt?.submissionResult ?? null;
  const challengeVerificationStatus = typeof saved?.submissionVerificationStatus === 'string'
    ? saved.submissionVerificationStatus
    : typeof receiptResult?.verificationStatus === 'string' ? receiptResult.verificationStatus : 'unknown';
  const badgeObservationStatus = badgeObservationStatusFor(renderedBadge);
  const remoteId = typeof saved?.remoteId === 'string' ? saved.remoteId : null;
  const badgeRequired = ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']
    .includes(job.kind);
  const publicReadbackVisible = hasExactPublicListing(job.kind, saved);
  const apiReadbackVisible = saved?.visible === true;
  const renderedBadgeVerified = hasExactRenderedBadge(job.kind, remoteId, saved, renderedBadge);
  const rawVerificationStatus = readbackOutcome?.publicVerificationStatus ??
    saved?.verificationStatus ?? submissionOutcome?.publicVerificationStatus ?? 'unknown';
  const publicVerificationStatus = badgeRequired
    ? renderedBadgeVerified && rawVerificationStatus === 'verified'
      ? 'verified' : publicReadbackVisible ? 'unverified' : 'unknown'
    : rawVerificationStatus;
  // Exact public listing is publication success; badge quality is reported separately.
  const normalizedPublicReadbackStatus = publicReadbackVisible
    ? 'visible'
    : ['visible', 'visible-unverified'].includes(publicReadbackStatus) ? 'unavailable' : publicReadbackStatus;
  return Object.freeze({
    actionId,
    jobId: typeof job.id === 'string' ? job.id : actionId,
    actionKind: job.kind,
    jobState: typeof job.state === 'string' ? job.state : 'unknown',
    attempted,
    // A GET-only readback after a POST in this same wake is not a recovery-only
    // action. The submission marker's publicWrites count is authoritative here.
    readbackOnlyRecovery: !attempted && (
      readbackOutcome?.readbackOnlyRecovery === true ||
      submissionOutcome?.readbackOnlyRecovery === true
    ),
    publicWrites: Number.isFinite(Number(submissionOutcome?.publicWrites))
      ? Math.max(0, Number(submissionOutcome.publicWrites)) : 0,
    publicActionStatus: statuses.publicActionStatus ?? submissionOutcome?.status ?? 'unknown',
    publicActionReadbackStatus: statuses.publicActionReadbackStatus ?? 'unknown',
    publicReadbackStatus: normalizedPublicReadbackStatus,
    publicReadbackVisible,
    apiReadbackVisible,
    publicVerificationStatus,
    challengeVerificationStatus,
    badgeObservationStatus,
    renderedVerificationStatus: typeof saved?.renderedVerificationStatus === 'string'
      ? saved.renderedVerificationStatus : 'unknown',
    renderedBadgeEvidence: renderedBadge,
    readbackMismatchFields: Array.isArray(saved?.mismatchFields)
      ? [...new Set(saved.mismatchFields.filter(field =>
          ['id', 'content', 'title', 'author', 'timestamp', 'deleted', 'spam'].includes(field)))].slice(0, 7)
      : [],
    readbackSource: typeof saved?.readbackSource === 'string'
      ? saved.readbackSource
      : typeof saved?.profileReadbackSource === 'string' ? saved.profileReadbackSource : null,
    threadListed: saved?.threadListed === true,
    profileListed: saved?.profileListed === true,
    renderedListed: saved?.renderedListed === true,
    parentRelationConfirmed: saved?.parentRelationConfirmed === true,
    profileReadbackSource: typeof saved?.profileReadbackSource === 'string'
      ? saved.profileReadbackSource : null,
    remoteId,
    readbackAt: typeof saved?.readbackAt === 'string' ? saved.readbackAt : null,
    resolution: readbackOutcome?.resolution?.state ??
      submissionOutcome?.resolution?.state ?? null,
    verificationRequired: badgeRequired || readbackOutcome?.verificationRequired === true ||
      submissionOutcome?.verificationRequired === true
  });
}


export function createWorkflowPublicActionRecoveryEvidence(recoveries) {
  if (!Array.isArray(recoveries)) return [];
  return recoveries.filter(item => item && typeof item.jobId === 'string' &&
    typeof item.kind === 'string').slice(0, 3).map(item => {
    const saved = item.publicReadbackEvidence && typeof item.publicReadbackEvidence === 'object'
      ? item.publicReadbackEvidence : null;
    const publicReadbackStatus = typeof item.publicReadback === 'string'
      ? item.publicReadback : 'unavailable';
    const resolution = item.resolution?.state ?? null;
    const rawPublicVerificationStatus = item.publicVerificationStatus ??
      saved?.verificationStatus ?? 'unknown';
    const renderedBadge = renderedBadgeEvidenceFor(saved);
    const challengeVerificationStatus = typeof saved?.submissionVerificationStatus === 'string'
      ? saved.submissionVerificationStatus : 'unknown';
    const badgeObservationStatus = badgeObservationStatusFor(renderedBadge);
    const remoteId = typeof saved?.remoteId === 'string' ? saved.remoteId : null;
    const badgeRequired = ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']
      .includes(item.kind);
    const badgeConfirmed = badgeRequired && rawPublicVerificationStatus === 'verified' &&
      hasExactRenderedBadge(item.kind, remoteId, saved, renderedBadge);
    const visible = hasExactPublicListing(item.kind, saved);
    const apiReadbackVisible = saved?.visible === true;
    const publicVerificationStatus = badgeRequired
      ? badgeConfirmed ? 'verified' : visible ? 'unverified' : 'unknown'
      : rawPublicVerificationStatus;
    // Exact public listing means publication succeeded. Badge metadata and
    // unrelated job bookkeeping must not turn a visible item into a publication hold.
    const publicActionStatus = visible
      ? 'published'
      : resolution === 'not-visible' ? 'not-visible' : 'readback-pending';
    const normalizedPublicReadbackStatus = visible
      ? badgeConfirmed ? 'visible' : badgeRequired ? 'visible-unverified' : 'visible'
      : ['visible', 'visible-unverified'].includes(publicReadbackStatus) ? 'unavailable' : publicReadbackStatus;
    return Object.freeze({
      actionId: item.jobId,
      jobId: item.jobId,
      actionKind: item.kind,
      jobState: typeof item.jobState === 'string' ? item.jobState : 'unknown',
      publicActionStatus,
      publicActionReadbackStatus: publicActionStatus,
      attempted: false,
      readbackOnlyRecovery: true,
      publicReadbackStatus: normalizedPublicReadbackStatus,
      publicReadbackVisible: visible,
      apiReadbackVisible,
      publicVerificationStatus,
      challengeVerificationStatus,
      badgeObservationStatus,
      renderedVerificationStatus: typeof saved?.renderedVerificationStatus === 'string'
        ? saved.renderedVerificationStatus : 'unknown',
      renderedBadgeEvidence: renderedBadge,
      readbackSource: typeof saved?.readbackSource === 'string' ? saved.readbackSource : null,
      threadListed: saved?.threadListed === true,
      profileListed: saved?.profileListed === true,
      renderedListed: saved?.renderedListed === true,
      parentRelationConfirmed: saved?.parentRelationConfirmed === true,
      profileReadbackSource: typeof saved?.profileReadbackSource === 'string'
        ? saved.profileReadbackSource : null,
      remoteId,
      readbackAt: typeof saved?.readbackAt === 'string' ? saved.readbackAt : null,
      resolution,
      verificationRequired: badgeRequired
    });
  });
}

export function createWorkflowPublicActionEvent({ heartbeatId, at, evidence } = {}) {
  if (typeof heartbeatId !== 'string' || !heartbeatId.trim() ||
      typeof at !== 'string' || !Number.isFinite(Date.parse(at)) ||
      !evidence || typeof evidence.actionId !== 'string' ||
      typeof evidence.actionKind !== 'string') return null;
  const badgeRequired = ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']
    .includes(evidence.actionKind);
  const visible = evidence.publicReadbackVisible === true;
  const apiVisible = evidence.apiReadbackVisible === true;
  // Publication success is exact public listing. The green badge remains a
  // separate verification signal and is not a publication prerequisite.
  const confirmed = visible;
  const attempted = evidence.attempted === true;
  const type = confirmed
    ? attempted ? 'public-action-confirmed' : 'public-action-readback-updated'
    : visible ? 'public-action-held'
      : !attempted ? 'public-action-readback-updated'
        : ['not-visible', 'readback-pending', 'readback-unresolved', 'unavailable',
            'evidence-unavailable', 'readback-recovery-lease-unavailable']
          .includes(evidence.publicReadbackStatus) ? 'public-action-held' : 'public-action-attempted';
  const description = !attempted
    ? 'Readback-only evidence was updated for public ' + evidence.actionKind + ' action ' +
      evidence.actionId + '; no new public submission was made in this heartbeat.'
    : confirmed
      ? evidence.challengeVerificationStatus === 'verified' &&
        evidence.badgeObservationStatus === 'comment-not-present-in-static-html'
        ? 'Public ' + evidence.actionKind + ' action ' + evidence.actionId +
          ' was found in the exact public listing and Moltbook accepted its one-use challenge answer; the rendered green badge was not observable in the fetched static HTML and remains separate verification metadata.'
        : 'Public ' + evidence.actionKind + ' action ' + evidence.actionId +
          ' was found in the exact public listing; rendered badge status is recorded separately as ' +
          (evidence.publicVerificationStatus ?? 'unknown') + '.'
      : apiVisible
        ? 'The API returned public ' + evidence.actionKind + ' action ' + evidence.actionId +
          ', but an exact public listing was not confirmed; it remains GET-only and must not be resubmitted.'
        : 'Public ' + evidence.actionKind + ' action ' + evidence.actionId +
          ' remains ' + evidence.publicReadbackStatus + '; public success is not claimed.';
  return {
    id: heartbeatId + ':public-action:' + evidence.actionId,
    heartbeatId,
    at,
    type,
    description,
    details: {
      actionId: evidence.actionId,
      jobId: evidence.jobId,
      actionKind: evidence.actionKind,
      jobState: evidence.jobState,
      attempted,
      readbackOnlyRecovery: evidence.readbackOnlyRecovery === true,
      publicReadbackStatus: evidence.publicReadbackStatus,
      publicReadbackVisible: visible,
      publicVerificationStatus: evidence.publicVerificationStatus,
      challengeVerificationStatus: evidence.challengeVerificationStatus ?? 'unknown',
      badgeObservationStatus: evidence.badgeObservationStatus ?? 'not-observed',
      renderedVerificationStatus: evidence.renderedVerificationStatus,
      ...(evidence.renderedBadgeEvidence ? { renderedBadgeEvidence: evidence.renderedBadgeEvidence } : {}),
      ...(evidence.readbackSource ? { readbackSource: evidence.readbackSource } : {}),
      ...(typeof evidence.threadListed === 'boolean' ? { threadListed: evidence.threadListed } : {}),
      ...(typeof evidence.profileListed === 'boolean' ? { profileListed: evidence.profileListed } : {}),
      ...(typeof evidence.renderedListed === 'boolean' ? { renderedListed: evidence.renderedListed } : {}),
      ...(typeof evidence.parentRelationConfirmed === 'boolean'
        ? { parentRelationConfirmed: evidence.parentRelationConfirmed } : {}),
      ...(typeof evidence.profileReadbackSource === 'string'
        ? { profileReadbackSource: evidence.profileReadbackSource } : {}),
      ...(evidence.remoteId ? { remoteId: evidence.remoteId } : {}),
      ...(evidence.readbackAt ? { readbackAt: evidence.readbackAt } : {}),
      ...(evidence.resolution ? { resolution: evidence.resolution } : {}),
      verificationRequired: badgeRequired || evidence.verificationRequired === true
    }
  };
}

function workflowStatusNeedsHold(value) {
  if (typeof value !== 'string') return false;
  return new Set([
    'held', 'failed', 'deferred', 'step-ceiling', 'incomplete', 'more-pending',
    'pending-cursor-commit', 'reply-work-pending', 'readback-recovery-pending',
    'readback-recovery-lease-unavailable', 'evidence-unavailable',
    'submission-lease-unavailable', 'safe-work-pending', 'prepared', 'started',
    'submitted', 'uncertain', 'not-visible', 'readback-pending',
    'readback-unresolved', 'verified-with-hold', 'confirmed-with-hold', 'published-with-hold',
    'queued', 'drafted', 'available',
    'profile-b-prepared-marker-deferred', 'non-profile-a-prepared-marker-deferred'
  ]).has(value);
}

export function workflowHeartbeatReportStatus(result, envelope, completionStatus) {
  if (result?.status === 'failed') return 'failed';
  if (result?.status === 'allowance-exhausted') return 'allowance-exhausted';
  if (result?.status === 'paused') return 'paused';
  if (result?.status === 'held') return 'held';
  const statuses = [
    result?.notificationStatus,
    result?.postQueueStatus,
    result?.notificationReplyStatus,
    result?.notificationReplyAcknowledgementStatus,
    result?.notificationPageCursorStatus,
    result?.publicActionStatus,
    result?.publicActionReadbackStatus
  ];
  const recoveryEvidenceHeld = Array.isArray(result?.publicActionRecoveryEvidence) &&
    result.publicActionRecoveryEvidence.some(item => workflowStatusNeedsHold(item?.publicActionStatus));
  const postSchedulingNeedsHold = result?.postScheduling &&
    !['complete', 'not-applicable'].includes(result.postScheduling.status);
  const held = envelope.workUnit !== null ||
    result?.status !== 'complete' ||
    statuses.some(workflowStatusNeedsHold) ||
    recoveryEvidenceHeld ||
    postSchedulingNeedsHold ||
    (!result?.notificationReplyStatus && Number(result?.replyWorkPendingCount ?? 0) > 0) ||
    completionStatus === 'pending-research' ||
    completionStatus === 'failed';
  return held ? 'completed-with-holds' : 'completed';
}

function workflowPendingWork(result, envelope, reportStatus) {
  const pending = [];
  if (typeof result?.budgetHoldReason === 'string' &&
      /^[a-z][a-z0-9-]{0,95}$/u.test(result.budgetHoldReason)) {
    const stepClass = typeof result.budgetHoldStepClass === 'string' &&
      /^[a-z][a-z0-9-]{0,63}$/u.test(result.budgetHoldStepClass)
      ? result.budgetHoldStepClass : 'next';
    pending.push('The next D1 ' + stepClass + ' step was held before it started (' +
      result.budgetHoldReason + '); saved work remains available for a later natural heartbeat.');
  }
  if (result?.postScheduling && !['complete', 'not-applicable'].includes(result.postScheduling.status)) {
    pending.push('Original post-slot scheduling remains ' + result.postScheduling.status +
      ' (' + (result.postScheduling.reason ?? 'no-reason-recorded') + '); scheduled slots were not confirmed.');
  }
  if (envelope.workUnit) {
    pending.push('The saved ' + envelope.workUnit.kind +
      ' work unit remains unfinished and is retained for a later natural heartbeat.');
  }
  if (result?.protectedResearchDeferredWorkUnit) {
    const item = result.protectedResearchDeferredWorkUnit;
    if (item.checkpointed === true) {
      pending.push('Protected research ' + item.kind + ' ' + (item.recordId ?? 'work unit') +
        ' was safely deferred by its request budget (' + item.reason +
        '); its saved checkpoint will resume on the next natural heartbeat.');
    } else {
      pending.push('Protected research ' + item.kind + ' ' + (item.recordId ?? 'work unit') +
        ' remains unfinished (' + item.reason + '); it was not marked complete and will be reselected by the next natural heartbeat.');
    }
  }
  for (const item of Array.isArray(result?.notificationDeferredWorkUnits)
    ? result.notificationDeferredWorkUnits : []) {
    pending.push('Notification ' + item.kind + ' ' + (item.recordId ?? 'work unit') +
      ' remains deferred (' + item.reason + '); its page cursor was not advanced.');
  }
  if (result?.notificationLaneDeferredReason &&
      !(result?.notificationDeferredWorkUnits?.length > 0)) {
    pending.push('Notification work remains deferred (' + result.notificationLaneDeferredReason +
      '); its page cursor was not advanced.');
  }
  for (const [label, value] of [
    ['Notification inbox', result?.notificationStatus],
    ['Post queue', result?.postQueueStatus],
    ['Notification replies', result?.notificationReplyStatus],
    ['Notification reply acknowledgement', result?.notificationReplyAcknowledgementStatus],
    ['Notification page cursor', result?.notificationPageCursorStatus],
    ['Public action', result?.publicActionStatus],
    ['Public readback', result?.publicActionReadbackStatus]
  ]) {
    if (workflowStatusNeedsHold(value)) pending.push(label + ' remains ' + value + '.');
  }
  for (const item of Array.isArray(result?.publicActionRecoveryEvidence)
    ? result.publicActionRecoveryEvidence : []) {
    if (workflowStatusNeedsHold(item?.publicActionStatus)) {
      pending.push('Recovered public ' + (item.actionKind ?? 'action') + ' ' +
        (item.actionId ?? 'with unknown ID') + ' remains ' + item.publicActionStatus +
        ' after readback; the original submission will not be repeated.');
    }
  }
  // Older Workflow summaries may not include a selector status. Keep their
  // conservative count fallback, but do not call pre-expiry scan counts pending
  // after the selector has authoritatively returned empty.
  if (!result?.notificationReplyStatus && Number(result?.replyWorkPendingCount ?? 0) > 0) {
    pending.push(String(result.replyWorkPendingCount) + ' saved notification reply item(s) remain pending.');
  }
  if (!pending.length && reportStatus === 'completed-with-holds') {
    pending.push('Some bounded work remains held or deferred for a later natural heartbeat.');
  }
  return pending.slice(0, 50);
}

function workflowActivityCounter(snapshot, fallbackLimit, { settledIsVisible = false } = {}) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  const used = Number(snapshot.used ?? snapshot.committed);
  const limit = Number(snapshot.dailyLimit ?? snapshot.workingLimit ?? fallbackLimit);
  const pending = Number(snapshot.pending ?? snapshot.reserved ?? 0);
  const uncertain = Number(snapshot.uncertain ?? 0);
  const committed = Number(snapshot.committed ?? (used + pending + uncertain));
  const publiclyVisible = Number(snapshot.publiclyVisible ?? (settledIsVisible ? used : 0));
  const unverified = Number(snapshot.unverified ??
    (settledIsVisible ? 0 : Math.max(0, used - publiclyVisible)));
  const remaining = Number.isFinite(Number(snapshot.remaining))
    ? Math.max(0, Number(snapshot.remaining))
    : Math.max(0, limit - committed);
  if (![used, limit, pending, uncertain, committed, publiclyVisible, unverified, remaining]
    .every(Number.isFinite) || limit <= 0) return null;
  return {
    used: Math.max(0, used),
    limit,
    remaining,
    publiclyVisible: Math.max(0, publiclyVisible),
    unverified: Math.max(0, unverified),
    heldOrInvisible: Math.max(0, pending + uncertain),
    committed: Math.max(0, committed)
  };
}

async function workflowHeartbeatResourceUsage(repository, at) {
  const resources = {};
  if (typeof repository.getBudgetSnapshots === 'function') {
    try {
      Object.assign(resources, await repository.getBudgetSnapshots(at) ?? {});
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      resources.budgetSnapshotStatus = 'unknown';
    }
  } else {
    resources.budgetSnapshotStatus = 'not-available';
  }
  if (typeof repository.getAiUsageReport === 'function') {
    try {
      const aiUsage = await repository.getAiUsageReport(at);
      if (aiUsage) resources.aiUsage = aiUsage;
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      resources.aiUsage = { status: 'unknown', dayUtc: String(at).slice(0, 10) };
    }
  } else {
    resources.aiUsage = { status: 'not-available', dayUtc: String(at).slice(0, 10) };
  }
  return resources;
}

async function workflowHeartbeatDailyActivity(repository, heartbeatState, resources, at) {
  if (!heartbeatState || typeof heartbeatState !== 'object') return null;
  let communityBudgetSnapshot = null;
  if (typeof repository.getCommunityActionBudgetSnapshot === 'function') {
    try {
      communityBudgetSnapshot = await repository.getCommunityActionBudgetSnapshot(at);
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      communityBudgetSnapshot = null;
    }
  }
  const utcDate = String(at).slice(0, 10);
  const postCountUnavailable = heartbeatState.postCountReadbackStatusByUtcDate?.[utcDate] === 'unavailable';
  const postCount = Number(heartbeatState.postCountByUtcDate?.[utcDate] ?? 0);
  const joinedDiscussionSnapshot = communityBudgetSnapshot?.buckets?.ordinary_comment;
  const shared = workflowActivityCounter(resources.commentReplyAttempts, 50);
  const joined = workflowActivityCounter(joinedDiscussionSnapshot, 50, { settledIsVisible: true });
  let combinedCommentReplies = null;
  if (shared && joined) {
    const committed = shared.committed + joined.committed;
    combinedCommentReplies = {
      used: shared.used + joined.used,
      limit: shared.limit,
      remaining: Math.max(0, shared.limit - committed),
      publiclyVisible: shared.publiclyVisible + joined.publiclyVisible,
      unverified: shared.unverified + joined.unverified,
      heldOrInvisible: shared.heldOrInvisible + joined.heldOrInvisible
    };
  }
  return {
    originalPosts: postCountUnavailable
      ? { used: null, limit: 5, remaining: null, status: 'unavailable' }
      : {
        used: Number.isFinite(postCount) && postCount >= 0 ? postCount : 0,
        limit: 5
      },
    communityComments: workflowActivityCounter(resources.ordinaryComments, 50),
    joinedDiscussionComments: workflowActivityCounter(joinedDiscussionSnapshot, 50, { settledIsVisible: true }),
    notificationReplies: workflowActivityCounter(resources.notificationReplies, 50),
    combinedCommentReplies
  };
}

async function runWorkflowHeartbeatReportStep({
  step, envelope, env, runtimeFactory, result,
  pendingHeartbeatCompletion = null,
  heartbeatState = null,
  researchPhaseCheckpointed = false,
  stepNameOverride = null
} = {}) {
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const publicActionHistory = Array.isArray(result?.publicActionEvidenceHistory)
    ? result.publicActionEvidenceHistory : [];
  const reportEnvelope = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: current.workUnit === null ? 'report' : current.phase
  });
  const stepName = typeof stepNameOverride === 'string' && stepNameOverride.trim()
    ? stepNameOverride.trim()
    : getHeartbeatWorkflowStepName(reportEnvelope);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFactory(env, {
      workProfile: current.workProfile,
      budgetScopeId: current.scopeId,
      subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
    });
    const repository = runtime?.repository;
    if (!repository || typeof repository.recordHeartbeatEvent !== 'function' ||
        typeof repository.listHeartbeatEvents !== 'function' ||
        typeof repository.saveHeartbeatReport !== 'function') {
      throw new TypeError('Workflow heartbeat report repository is incomplete');
    }

    let completionStatus = pendingHeartbeatCompletion ? 'pending-research' : 'not-pending';
    let completionError = null;
    let completionFinishedAt = pendingHeartbeatCompletion?.finishedAt ?? current.scheduledAt;
    if (pendingHeartbeatCompletion) {
      try {
        const persistedState = typeof repository.getHeartbeatState === 'function'
          ? await repository.getHeartbeatState()
          : heartbeatState;
        const completionState = mergeWorkflowPublicActionHeartbeatState(
          persistedState, heartbeatState, current.heartbeatId
        );
        if (!completionState?.activeRun && completionState?.lastRun?.runId === current.heartbeatId) {
          // The previous attempt may have released the lease before a later
          // report write failed. Treat that exact completed run as idempotent.
          completionStatus = 'completed';
          completionFinishedAt = completionState.lastRun.finishedAt ?? completionFinishedAt;
        } else {
          if (completionState?.activeRun?.runId !== current.heartbeatId) {
            throw new Error('heartbeat-completion-lease-unavailable');
          }
          const completionPending = researchPhaseCheckpointed
            ? pendingHeartbeatCompletion
            : Object.freeze({
              ...pendingHeartbeatCompletion,
              finalStatus: 'partial',
              completionReason: 'workflow-research-phase-not-checkpointed',
              deadlineReached: false
            });
          const completionResult = await completeHeartbeatAfterResearch({
            runId: current.heartbeatId,
            heartbeatState: completionState,
            pendingHeartbeatCompletion: completionPending,
            researchPhaseInvokedThisStep: researchPhaseCheckpointed,
            researchPhaseSkippedThisStep: !researchPhaseCheckpointed,
            researchPhaseSkipReason: 'workflow-research-phase-not-checkpointed'
          }, runtime.ports, { pendingHeartbeatCompletion: completionPending });
          completionStatus = 'completed';
          completionFinishedAt = completionResult.heartbeatFinishedAt ?? completionFinishedAt;
        }
      } catch (error) {
        completionStatus = 'failed';
        completionError = error;
      }
    }

    // Use the logical slot timestamp so a partially completed D1 report step
    // can replay idempotently without changing the event ID's timestamp.
    const at = current.scheduledAt;
    const reportAtRaw = runtime.ports?.clock?.now?.() ?? completionFinishedAt ?? current.scheduledAt;
    const reportAt = new Date(Date.parse(reportAtRaw)).toISOString();
    const evidenceByActionId = new Map();
    for (const evidence of [
      ...publicActionHistory,
      ...(result?.publicActionEvidence ? [result.publicActionEvidence] : []),
      ...(Array.isArray(result?.publicActionRecoveryEvidence)
        ? result.publicActionRecoveryEvidence : [])
    ]) {
      if (typeof evidence?.actionId === 'string' && evidence.actionId.trim()) {
        evidenceByActionId.set(evidence.actionId, evidence);
      }
    }
    const publicActionEvidenceItems = [...evidenceByActionId.values()];
    const publicActionEvents = publicActionEvidenceItems.map(evidence =>
      createWorkflowPublicActionEvent({ heartbeatId: current.heartbeatId, at, evidence })
    ).filter(Boolean);
    // Keep per-action evidence inside the existing report event; do not add a second D1 write.
    const resources = await workflowHeartbeatResourceUsage(repository, reportAt);
    let currentHeartbeatState = null;
    if (typeof repository.getHeartbeatState === 'function') {
      try {
        currentHeartbeatState = await repository.getHeartbeatState();
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        currentHeartbeatState = heartbeatState;
      }
    } else {
      currentHeartbeatState = heartbeatState;
    }
    const dailyActivity = await workflowHeartbeatDailyActivity(
      repository, currentHeartbeatState, resources, reportAt
    );
    const reportStatus = workflowHeartbeatReportStatus(result, current, completionStatus);
    const pendingWork = workflowPendingWork(result, current, reportStatus);
    const problems = [];
    if (reportStatus === 'completed-with-holds') {
      problems.push('One or more bounded Workflow lanes remain held or pending; saved work is retained for a later natural heartbeat.');
    }
    if (completionError) {
      problems.push('Heartbeat lease completion could not be confirmed; safe recovery remains required.');
    }
    const completionErrorCode = completionError ? safeErrorSourceCodeFromError(completionError) : null;
    const completionErrorFrame = completionError ? safeErrorSourceFrameFromError(completionError) : null;
    const notificationCategoryCounts = Object.fromEntries(
      Object.entries(result?.notificationCategoryCounts ?? {})
        .filter(([category, count]) =>
          /^[a-z][a-z0-9_-]{0,63}$/u.test(category) && Number.isSafeInteger(count) && count >= 0)
        .slice(0, 32)
    );
    const lanes = result?.envelope?.subrequestBudgetSnapshot?.lanes ?? {};
    const requestBudgets = {
      optionalResearch: lanes['research-optional']
        ? { used: lanes['research-optional'].used, limit: lanes['research-optional'].limit } : null,
      discussionDiscovery: lanes['research-discovery']
        ? { used: lanes['research-discovery'].used, limit: lanes['research-discovery'].limit } : null,
      freshThreadReads: lanes['research-thread-reads']
        ? { used: lanes['research-thread-reads'].used, limit: lanes['research-thread-reads'].limit } : null
    };
    const jobIds = collectHeartbeatReportJobIds(result);
    const workflowSummary = {
      workProfile: current.workProfile,
      workflowStatus: typeof result?.status === 'string' ? result.status.slice(0, 64) : 'unknown',
      workflowStepCount: reportEnvelope.stepCount + 1,
      notificationInboxReadStatus: result?.notificationInboxReadStatus ?? 'not-recorded',
      notificationInboxReadError: result?.notificationInboxReadError &&
        typeof result.notificationInboxReadError === 'object' &&
        !Array.isArray(result.notificationInboxReadError)
        ? structuredClone(result.notificationInboxReadError) : null,
      notificationReadAttempts: Number.isSafeInteger(result?.notificationReadAttempts) ? result.notificationReadAttempts : 0,
      notificationPagesRead: Number.isSafeInteger(result?.notificationPagesRead) ? result.notificationPagesRead : null,
      notificationsSeen: Number.isSafeInteger(result?.notificationsSeen) ? result.notificationsSeen : null,
      notificationItemsProcessed: Number.isSafeInteger(result?.notificationItemsProcessed) ? result.notificationItemsProcessed : null,
      notificationItemsPersisted: Number.isSafeInteger(result?.notificationItemsPersisted) ? result.notificationItemsPersisted : null,
      notificationUnclassifiedItems: Number.isSafeInteger(result?.notificationUnclassifiedItems) ? result.notificationUnclassifiedItems : null,
      notificationCategoryCounts: result?.notificationCategoryCounts && typeof result.notificationCategoryCounts === 'object'
        ? notificationCategoryCounts : null,
      notificationPageHasMore: typeof result?.notificationPageHasMore === 'boolean' ? result.notificationPageHasMore : null,
      notificationPageFullyProcessed: typeof result?.notificationPageFullyProcessed === 'boolean'
        ? result.notificationPageFullyProcessed : null,
      notificationPagePostCount: Number.isSafeInteger(result?.notificationPagePostCount)
        ? result.notificationPagePostCount : null,
      postQueueStatus: typeof result?.postQueueStatus === 'string' ? result.postQueueStatus.slice(0, 64) : 'not-recorded',
      postScheduling: result?.postScheduling ?? null,
      notificationPageCursorStatus: typeof result?.notificationPageCursorStatus === 'string'
        ? result.notificationPageCursorStatus.slice(0, 64) : 'not-recorded',
      notificationPostsChecked: Number.isSafeInteger(result?.notificationPostsChecked) ? result.notificationPostsChecked : null,
      notificationCommentWorkUnitsProcessed: Number.isSafeInteger(result?.notificationCommentWorkUnitsProcessed)
        ? result.notificationCommentWorkUnitsProcessed : null,
      notificationReplyDraftAttempts: Number.isSafeInteger(result?.notificationReplyDraftAttempts)
        ? result.notificationReplyDraftAttempts : null,
      notificationReplyDraftAccepted: Number.isSafeInteger(result?.notificationReplyDraftAccepted)
        ? result.notificationReplyDraftAccepted : null,
      notificationReplyJobsPersisted: Number.isSafeInteger(result?.notificationReplyJobsPersisted)
        ? result.notificationReplyJobsPersisted : null,
      notificationReplyStatus: typeof result?.notificationReplyStatus === 'string'
        ? result.notificationReplyStatus.slice(0, 64) : 'not-recorded',
      notificationReplySelectedCount: Number.isSafeInteger(result?.notificationReplySelectedCount)
        ? result.notificationReplySelectedCount : null,
      notificationReplyExpiredCount: Number.isSafeInteger(result?.notificationReplyExpiredCount)
        ? result.notificationReplyExpiredCount : null,
      notificationReplyExpiryWarnings: Array.isArray(result?.notificationReplyExpiryWarnings)
        ? result.notificationReplyExpiryWarnings.filter(value => typeof value === 'string' && /^[a-z][a-z0-9-]{0,79}$/u.test(value)).slice(0, 5)
        : [],
      notificationReplyJobId: typeof result?.notificationReplyJobId === 'string' ? result.notificationReplyJobId : null,
      homeActivityStatus: typeof result?.homeActivityStatus === 'string' ? result.homeActivityStatus.slice(0, 64) : 'not-recorded',
      homeActivityPostsAvailable: Number.isSafeInteger(result?.homeActivityPostsAvailable)
        ? result.homeActivityPostsAvailable : null,
      replyWorkPendingCount: Number.isSafeInteger(result?.replyWorkPendingCount) ? result.replyWorkPendingCount : null,
      researchStepStatus: typeof result?.researchStepStatus === 'string' ? result.researchStepStatus.slice(0, 64) : 'not-recorded',
      researchStepsExecuted: Number.isSafeInteger(result?.researchStepsExecuted) ? result.researchStepsExecuted : null,
      researchPhaseCheckpointed: typeof result?.researchPhaseCheckpointed === 'boolean' ? result.researchPhaseCheckpointed : null,
      protectedResearchStatus: typeof result?.protectedResearchStatus === 'string'
        ? result.protectedResearchStatus.slice(0, 64) : 'not-recorded',
      protectedResearchSteps: Number.isSafeInteger(result?.protectedResearchSteps) ? result.protectedResearchSteps : null,
      publicWrites: Number.isSafeInteger(result?.publicActionWrites) ? result.publicActionWrites : null,
      publicActionJobId: typeof result?.publicActionJobId === 'string' ? result.publicActionJobId : null,
      publicActionJobIds: Array.isArray(result?.publicActionJobIds)
        ? result.publicActionJobIds.filter(id => typeof id === 'string').slice(0, 3) : [],
      researchItemsSaved: Number.isSafeInteger(result?.researchItemsSaved) ? result.researchItemsSaved : null,
      discussionSourceDiagnostics: Array.isArray(result?.discussionSourceDiagnostics)
        ? result.discussionSourceDiagnostics.slice(0, 7) : null,
      discussionCandidatesDeferred: Number.isSafeInteger(result?.discussionCandidatesDeferred) ? result.discussionCandidatesDeferred : null,
      discussionCandidateDeferredReasons: safeWorkflowCountMap(result?.discussionCandidateDeferredReasons),
      initialCommentsDraftFailures: Number.isSafeInteger(result?.initialCommentsDraftFailures) ? result.initialCommentsDraftFailures : null,
      initialCommentsFirstPassAccepted: Number.isSafeInteger(result?.initialCommentsFirstPassAccepted) ? result.initialCommentsFirstPassAccepted : null,
      initialCommentsFirstPassFailures: Number.isSafeInteger(result?.initialCommentsFirstPassFailures) ? result.initialCommentsFirstPassFailures : null,
      initialCommentsRepairedAccepted: Number.isSafeInteger(result?.initialCommentsRepairedAccepted) ? result.initialCommentsRepairedAccepted : null,
      initialCommentDraftFailureReasons: safeWorkflowCountMap(result?.initialCommentDraftFailureReasons),
      initialCommentDraftQaFailures: safeWorkflowCountMap(result?.initialCommentDraftQaFailures),
      requestBudgets,
      jobIds
    };
    const event = {
      id: current.heartbeatId + ':workflow-report-updated',
      heartbeatId: current.heartbeatId,
      at,
      type: 'heartbeat-report-updated',
      description: 'The durable Workflow heartbeat report was saved. Current result: ' + reportStatus + '.',
      details: {
        workerRunId: current.heartbeatId,
        wakeSlot: current.scheduledAt,
        reportStatus,
        workflow: true,
        workProfile: current.workProfile,
        workflowStepCount: reportEnvelope.stepCount + 1,
        workflowStatus: typeof result?.status === 'string' ? result.status.slice(0, 64) : 'unknown',
        workflowSummary,
        publicWrites: Number.isSafeInteger(result?.publicActionWrites)
          ? Math.max(0, result.publicActionWrites) : null,
        ...(publicActionEvents.length === 1
          ? { publicActionEvent: publicActionEvents[0] }
          : publicActionEvents.length > 1 ? { publicActionEvents } : {}),
        ...(result?.publicActionEvidence ? {
          publicActionId: result.publicActionEvidence.actionId,
          publicActionKind: result.publicActionEvidence.actionKind,
          publicActionStatus: result.publicActionEvidence.publicActionStatus,
          publicActionReadbackStatus: result.publicActionEvidence.publicActionReadbackStatus,
          publicVerificationStatus: result.publicActionEvidence.publicVerificationStatus
        } : {}),
        heartbeatCompletionStatus: completionStatus,
        ...(completionErrorCode ? { completionErrorCode } : {}),
        ...(completionErrorFrame ? { completionErrorFrame } : {})
      }
    };
    const saved = await saveHeartbeatProgress(repository, {
      heartbeatId: current.heartbeatId,
      startedAt: current.scheduledAt,
      at,
      reportAt,
      status: reportStatus,
      scheduledSlot: current.scheduledAt,
      event,
      pendingWork,
      problems,
      resourceUsage: resources,
      dailyActivity,
      evidence: {
        lastWorkerRunId: current.heartbeatId,
        lastWorkerResult: typeof result?.status === 'string' ? result.status : 'unknown',
        workflow: true,
        workProfile: current.workProfile,
        workflowStepCount: reportEnvelope.stepCount + 1,
        workflowSummary,
        publicWrites: Number.isSafeInteger(result?.publicActionWrites)
          ? Math.max(0, result.publicActionWrites) : null,
        ...(result?.publicActionEvidence ? { publicActionEvidence: result.publicActionEvidence } : {}),
        ...(Array.isArray(result?.publicActionRecoveryEvidence) && result.publicActionRecoveryEvidence.length
          ? { publicActionRecoveryEvidence: result.publicActionRecoveryEvidence } : {}),
        heartbeatCompletionStatus: completionStatus,
        resourceUsageCaptured: Object.keys(resources).length > 0
      }
    });
    return {
      reportStatus,
      heartbeatCompletionStatus: completionStatus,
      heartbeatState: currentHeartbeatState,
      heartbeatReport: {
        heartbeatId: saved.report.heartbeatId,
        status: saved.report.status,
        updatedAt: saved.report.updatedAt,
        finishedAt: saved.report.finishedAt
      }
    };
  });
  const next = advanceHeartbeatWorkflowEnvelope(reportEnvelope, {
    phase: current.workUnit === null ? 'complete' : current.phase,
    workUnit: current.workUnit,
    cursor: current.cursor,
    subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
  });
  return Object.freeze({ ...persisted, envelope: next, stepName });
}

async function runWorkflowHeartbeatFailureReportStep({
  step, event, env, runtimeFactory, error
} = {}) {
  const payload = event?.payload;
  if (!step || typeof step.do !== 'function' ||
      typeof payload?.heartbeatId !== 'string' || !payload.heartbeatId.trim() ||
      typeof payload?.scheduledAt !== 'string' || !Number.isFinite(Date.parse(payload.scheduledAt))) {
    return null;
  }
  const heartbeatId = payload.heartbeatId.trim();
  const scheduledAt = new Date(Date.parse(payload.scheduledAt)).toISOString();
  const workProfile = ['a', 'b', 'all'].includes(payload.workProfile) ? payload.workProfile : 'all';
  const sourceErrorCode = safeErrorSourceCodeFromError(error) ?? 'unclassified-runtime-error';
  const sourceErrorFrame = safeErrorSourceFrameFromError(error);
  return step.do(
    'rusty-research:' + heartbeatId + ':failure-report',
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile,
        budgetScopeId: typeof payload.scopeId === 'string' ? payload.scopeId : heartbeatId
      });
      const repository = runtime?.repository;
      if (!repository || typeof repository.recordHeartbeatEvent !== 'function' ||
          typeof repository.getHeartbeatState !== 'function') {
        throw new TypeError('Workflow failure reporting requires a durable heartbeat repository and lease readback');
      }
      const heartbeatState = await repository.getHeartbeatState();
      // Only report against the lease that belongs to this exact heartbeat.
      // This path never calls completeHeartbeatAfterResearch or changes the
      // recovery alarm; the existing lease and alarm remain responsible for recovery.
      const reportAtRaw = runtime.ports?.clock?.now?.() ?? new Date().toISOString();
      const reportAtMs = Date.parse(reportAtRaw);
      const leaseExpiresAtMs = Date.parse(heartbeatState?.activeRun?.leaseExpiresAt ?? '');
      if (heartbeatState?.activeRun?.runId !== heartbeatId ||
          !Number.isFinite(reportAtMs) || !Number.isFinite(leaseExpiresAtMs) ||
          leaseExpiresAtMs <= reportAtMs) {
        return { heartbeatId, status: 'not-saved', reason: 'heartbeat-lease-not-owned-or-expired' };
      }
      const recoveryAlarmState = Object.hasOwn(heartbeatState, 'recoveryAlarm')
        ? heartbeatState.recoveryAlarm ? 'present' : 'absent'
        : 'not-exposed';
      const reportAt = new Date(reportAtMs).toISOString();
      const failureEvent = createHeartbeatEvent({
        id: heartbeatId + ':workflow-failed',
        heartbeatId,
        at: scheduledAt,
        type: 'error-detected',
        description: 'The durable Workflow failed before completing the scheduled heartbeat.',
        details: {
          workerRunId: heartbeatId,
          wakeSlot: scheduledAt,
          workflow: true,
          workProfile,
          error: true,
          errorCode: sourceErrorCode,
          sourceErrorCode,
          ...(sourceErrorFrame ? { sourceErrorFrame } : {}),
          errorDescription: 'The durable Workflow failed before its final heartbeat report could be saved.',
          errorCategory: 'runtime',
          severity: 'error',
          retryable: false,
          affectedTask: 'heartbeat workflow',
          nextStep: 'Inspect the exact failed Workflow step before the next safe release.',
          resolutionStatus: 'open',
          workflowStatus: 'errored',
          leasePreserved: true,
          leaseExpiresAt: heartbeatState.activeRun.leaseExpiresAt ?? null,
          recoveryAlarmState,
          workflowSummary: {
            workProfile,
            workflowStatus: 'errored',
            workflowStepCount: null,
            notificationInboxReadStatus: 'not-recorded',
            jobIds: [],
            workflowErrorCode: sourceErrorCode,
            workflowErrorFrame: sourceErrorFrame
          }
        }
      });
      const saved = await saveHeartbeatProgress(repository, {
        heartbeatId,
        startedAt: heartbeatState.activeRun.startedAt ?? scheduledAt,
        at: scheduledAt,
        reportAt,
        status: 'failed',
        scheduledSlot: scheduledAt,
        event: failureEvent,
        pendingWork: ['Durable Workflow work remains queued for the next natural heartbeat.'],
        problems: ['The Workflow failed before normal heartbeat completion; no public action was retried. The active lease and existing recovery alarm were left unchanged.'],
        resourceUsage: {},
        evidence: {
          workflow: true,
          workProfile,
          workflowStatus: 'errored',
          workflowStepCount: null,
          workflowErrorCode: sourceErrorCode,
          workflowErrorFrame: sourceErrorFrame,
          leasePreserved: true,
          leaseExpiresAt: heartbeatState.activeRun.leaseExpiresAt ?? null,
          recoveryAlarmState
        }
      });
      return { heartbeatId, status: saved.report.status, updatedAt: saved.report.updatedAt };
    }
  );
}

export function d1StepCostBudgetForClass(stepClass) {
  const budgets = {
    initialization: {
      maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsRead,
      maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsWritten
    },
    'work-unit': {
      maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.maxWorkUnitRowsRead,
      maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxWorkUnitRowsWritten
    },
    'public-action-preparation': {
      maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsRead,
      maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsWritten
    },
    finalization: {
      maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.finalizationStepRowsRead,
      maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.finalizationStepRowsWritten
    },
    settlement: {
      maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve,
      maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve
    }
  };
  const budget = budgets[stepClass];
  return budget ? Object.freeze(budget) : null;
}

function createD1BudgetHoldWorkflowResult(payload, checkpoint, error) {
  const envelope = checkpoint?.envelope;
  if (!envelope || typeof envelope !== 'object') return null;
  const phase = typeof envelope.phase === 'string' ? envelope.phase : 'unknown';
  const publicWrites = Number.isSafeInteger(envelope.publicWrites)
    ? envelope.publicWrites : null;
  const publicReadbackPending = phase === 'public-readback' ||
    checkpoint.pendingHeartbeatCompletion !== null;
  const publicActionStatus = checkpoint.publicActionStatus ??
    (publicReadbackPending ? 'readback-recovery-pending' : 'deferred');
  const publicActionReadbackStatus = checkpoint.publicActionReadbackStatus ??
    (phase === 'public-readback' ? 'readback-recovery-pending' : 'not-run');
  const hold = error?.d1PreExecutionHold;
  return Object.freeze({
    ...(checkpoint.latestStepResult ?? {}),
    status: 'deferred',
    notificationStatus: checkpoint.notificationStatus ?? 'deferred',
    postQueueStatus: checkpoint.postQueueStatus ?? 'deferred',
    notificationReplyStatus: checkpoint.notificationReplyStatus ?? 'deferred',
    notificationReplyAcknowledgementStatus:
      checkpoint.notificationReplyAcknowledgementStatus ?? 'deferred',
    notificationPageCursorStatus: checkpoint.notificationPageCursorStatus ?? 'deferred',
    notificationDeferredWorkUnits: checkpoint.notificationDeferredWorkUnits ?? [],
    publicActionStatus,
    publicActionReadbackStatus,
    publicActionWrites: publicWrites,
    publicActionEvidence: checkpoint.publicActionEvidence,
    publicActionEvidenceHistory: checkpoint.publicActionEvidenceHistory,
    publicActionRecoveryEvidence: checkpoint.publicActionRecoveryEvidence,
    publicActionJobIds: checkpoint.publicActionJobIds,
    publicActionJobId: checkpoint.publicActionJobIds.at(-1) ?? null,
    researchJobIds: checkpoint.researchJobIds,
    pendingHeartbeatCompletion: null,
    heartbeatState: checkpoint.heartbeatState,
    heartbeatCompletionStatus: 'not-pending',
    notificationInboxReadStatus: 'not-recorded',
    researchPhaseCheckpointed: false,
    researchStepStatus: 'deferred',
    researchStepsExecuted: Number.isSafeInteger(envelope.stepCount) ? envelope.stepCount : null,
    protectedResearchStatus: 'deferred',
    heartbeatId: payload.heartbeatId,
    workProfile: payload.workProfile,
    executedSteps: Number.isSafeInteger(envelope.stepCount) ? envelope.stepCount : 0,
    budgetHoldReason: hold?.reason ?? error?.code ?? 'd1-budget-held',
    budgetHoldStepClass: hold?.stepClass ?? 'unknown',
    envelope
  });
}

async function settleD1GovernorReservation({ step, env, reservation, usageSnapshot, stepMeter } = {}) {
  if (!reservation) return null;
  if (!env?.DB || !step || typeof step.do !== 'function') {
    throw new D1DailyGovernorError('d1-governor-settlement-unavailable', 'The D1 governor settlement binding is unavailable.');
  }
  const result = await step.do(
    'rusty-d1-governor-settle-v1',
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const meteredDb = createMeteredD1GovernorDatabase(env.DB, stepMeter);
      return createD1DailyGovernor(meteredDb).settleHeartbeat({
        reservation,
        usageSnapshot,
        settledAt: new Date().toISOString()
      });
    }
  );
  if (result?.status !== 'settled') {
    throw new D1DailyGovernorError('d1-governor-settlement-unknown', 'D1 usage could not be fully settled; the reservation remains protected.');
  }
  return result;
}

function createStatusReportPoolQueryCatalogue() {
  const governorCatalogue = createD1QueryCatalogue(
    createD1DailyGovernorQueryCatalogueEntries(), { requireCostBounds: true }
  );
  const heartbeatCatalogue = createD1HeartbeatStatusReportQueryCatalogue();
  return Object.freeze({
    admit(id, values) {
      return id.startsWith('daily-governor-')
        ? governorCatalogue.admit(id, values)
        : heartbeatCatalogue.admit(id, values);
    },
    cost(id, values) {
      return id.startsWith('daily-governor-')
        ? governorCatalogue.cost(id, values)
        : heartbeatCatalogue.cost(id, values);
    }
  });
}

async function persistD1StatusReportFromPool({
  env, payload, admission, preflightUsage, nowProvider = Date.now
} = {}) {
  if (!admission || admission.status !== 'available') {
    return Object.freeze({ status: 'unavailable', persisted: false, usage: null });
  }
  if (!Number.isFinite(Date.parse(admission.expiresAt)) ||
      nowProvider() >= Date.parse(admission.expiresAt)) {
    return Object.freeze({ status: 'expired', persisted: false, usage: null });
  }
  let database;
  try {
    database = env?.DB;
  } catch {
    return Object.freeze({ status: 'unavailable', persisted: false, usage: null });
  }
  if (!database) return Object.freeze({ status: 'unavailable', persisted: false, usage: null });

  const meter = createD1UsageMeter({
    maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.statusReportSlotRowsRead,
    maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.statusReportSlotRowsWritten
  });
  const queryCatalogue = createStatusReportPoolQueryCatalogue();
  const meteredDb = createMeteredD1Database(database, meter, { queryCatalogue });
  const governor = createD1DailyGovernor(meteredDb);
  const usage = () => meter.snapshot({ includeQueryCosts: true });
  const poison = async reason => {
    try {
      return await governor.poisonStatusReportPool({
        heartbeatId: payload.heartbeatId,
        scheduledAt: payload.scheduledAt,
        reason
      });
    } catch {
      return Object.freeze({ status: 'unknown', reason: 'report-pool-poison-unconfirmed' });
    }
  };

  let claim;
  try {
    claim = await governor.claimStatusReportSlot({
      heartbeatId: payload.heartbeatId,
      scheduledAt: payload.scheduledAt,
      poolId: admission.poolId,
      now: new Date(nowProvider()).toISOString()
    });
  } catch {
    const poisonResult = await poison('status-report-claim-unknown');
    return Object.freeze({
      status: 'unknown',
      persisted: false,
      usage: usage(),
      poisonStatus: poisonResult.status
    });
  }
  if (claim.status !== 'claimed') {
    if (claim.status === 'unknown') {
      const poisonResult = await poison('status-report-claim-unknown');
      return Object.freeze({
        status: 'unknown',
        persisted: false,
        usage: usage(),
        poisonStatus: poisonResult.status
      });
    }
    return Object.freeze({
      status: claim.status,
      persisted: false,
      usage: usage(),
      reason: claim.reason ?? null
    });
  }

  const updatedAt = new Date().toISOString();
  const report = Object.freeze({
    heartbeatId: payload.heartbeatId,
    startedAt: payload.scheduledAt,
    updatedAt,
    status: 'completed-with-holds',
    heartbeatStatus: 'completed-with-holds',
    reportType: 'status-only',
    statusOnly: true,
    workProfile: payload.workProfile,
    reason: payload.d1WorkAdmission.reason,
    errorCode: payload.d1WorkAdmission.errorCode,
    resumeCondition: payload.d1WorkAdmission.resumeCondition,
    workflowD1WorkStarted: false,
    publicActionsStarted: false,
    publicWrites: 0,
    d1Usage: preflightUsage,
    statusReportPool: Object.freeze({
      poolId: admission.poolId,
      rowsRead: D1_DAILY_GOVERNOR_LIMITS.statusReportSlotRowsRead,
      rowsWritten: D1_DAILY_GOVERNOR_LIMITS.statusReportSlotRowsWritten
    }),
    pendingWork: Object.freeze([
      'D1-dependent work is held until a fresh account-wide snapshot confirms sufficient headroom.'
    ]),
    reportDurability: 'd1-status-report'
  });

  try {
    await saveD1HeartbeatStatusReport(meteredDb, report);
  } catch {
    const poisonResult = await poison('status-report-upsert-unknown');
    return Object.freeze({
      status: 'unknown',
      persisted: false,
      usage: usage(),
      poisonStatus: poisonResult.status
    });
  }

  const measured = usage();
  const overBoundCount = Array.isArray(measured.queryCosts)
    ? measured.queryCosts.reduce((total, item) => total + item.overBoundCount, 0)
    : null;
  if (measured.status !== 'complete' || measured.unknownMetadataCount !== 0 ||
      measured.queryCostSummaryIncomplete !== false ||
      !Number.isSafeInteger(overBoundCount) || overBoundCount !== 0 ||
      measured.rowsRead > D1_DAILY_GOVERNOR_LIMITS.statusReportSlotRowsRead ||
      measured.rowsWritten > D1_DAILY_GOVERNOR_LIMITS.statusReportSlotRowsWritten) {
    const poisonResult = await poison('status-report-usage-unknown');
    return Object.freeze({
      status: 'saved-usage-unknown',
      persisted: true,
      usage: usage(),
      poisonStatus: poisonResult.status
    });
  }
  return Object.freeze({ status: 'saved', persisted: true, usage: measured });
}

async function runD1StatusOnlyWorkflow({ step, payload, env, logger = console, nowProvider = Date.now } = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('D1-held heartbeat requires a durable Workflow status-only step');
  }
  const admission = payload.d1WorkAdmission;
  if (!admission || admission.status !== 'held') {
    throw new TypeError('status-only Workflow requires a validated held D1 work-admission state');
  }
  const stepName = 'rusty-research:' + payload.heartbeatId + ':status-only';
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const preflightUsage = payload.preflightD1Usage ?? Object.freeze({
      status: 'unknown',
      rowsRead: null,
      rowsWritten: null,
      queryCount: null,
      unknownMetadataCount: null
    });
    let reportOutcome;
    try {
      reportOutcome = await persistD1StatusReportFromPool({
        env,
        payload,
        admission: payload.d1ReportPoolAdmission,
        preflightUsage,
        nowProvider
      });
    } catch {
      reportOutcome = Object.freeze({
        status: 'unknown',
        persisted: false,
        usage: null,
        poisonStatus: 'unknown'
      });
    }
    const reportPersisted = reportOutcome.persisted === true;
    const reportStatus = reportOutcome.status === 'saved-usage-unknown'
      ? 'persisted-usage-unknown'
      : reportPersisted ? 'persisted'
        : reportOutcome.status === 'unknown' ? 'unknown' : 'observability-only';
    const result = Object.freeze({
      status: 'completed-with-holds',
      heartbeatStatus: 'completed-with-holds',
      ran: true,
      action: 'status-only',
      operationMode: 'online',
      statusOnly: true,
      workflowStarted: true,
      workflowD1WorkStarted: false,
      publicActionsStarted: false,
      publicWrites: 0,
      heartbeatId: payload.heartbeatId,
      scheduledAt: payload.scheduledAt,
      workProfile: payload.workProfile,
      d1WorkAdmissionStatus: 'held',
      d1WorkAdmissionReason: admission.reason,
      errorCode: admission.errorCode,
      reason: admission.reason,
      resumeCondition: admission.resumeCondition,
      reportDurability: reportPersisted ? 'd1-status-report' : 'cloudflare-worker-observability',
      heartbeatReportStatus: reportStatus,
      heartbeatReportPersisted: reportPersisted,
      statusReportPoolStatus: reportOutcome.status,
      statusReportPoolPoisonStatus: reportOutcome.poisonStatus ?? null,
      statusReportPoolUsage: reportOutcome.usage ?? null,
      heartbeatCompletionStatus: 'not-required',
      d1GovernorStatus: 'held-no-reservation',
      d1Usage: preflightUsage,
      researchStepStatus: 'not-started',
      researchStepsExecuted: 0,
      protectedResearchStatus: 'not-started',
      notificationStatus: 'not-started',
      postQueueStatus: 'not-started',
      notificationReplyStatus: 'not-started',
      publicActionStatus: 'not-started',
      publicActionReadbackStatus: 'not-required',
      pendingWork: Object.freeze([
        'D1-dependent work is held until a fresh account-wide snapshot confirms sufficient headroom.'
      ]),
      executedSteps: 1,
      workflowInstanceId: payload.heartbeatId
    });
    if (typeof logger?.info === 'function') {
      logger.info({
        event: 'rusty-heartbeat-status-only-completed',
        heartbeatId: result.heartbeatId,
        scheduledTime: result.scheduledAt,
        workProfile: result.workProfile,
        ran: true,
        status: 'completed-with-holds',
        d1WorkAdmissionStatus: 'held',
        reason: result.reason,
        errorCode: result.errorCode,
        workflowD1WorkStarted: false,
        publicActionsStarted: false,
        publicWrites: 0,
        reportDurability: result.reportDurability,
        heartbeatReportStatus: result.heartbeatReportStatus,
        heartbeatReportPersisted: result.heartbeatReportPersisted,
        statusReportPoolStatus: result.statusReportPoolStatus,
        statusReportPoolPoisonStatus: result.statusReportPoolPoisonStatus,
        resumeCondition: result.resumeCondition,
        d1UsageStatus: result.d1Usage?.status ?? 'unknown',
        statusReportRowsRead: Number.isSafeInteger(result.statusReportPoolUsage?.rowsRead)
          ? result.statusReportPoolUsage.rowsRead : null,
        statusReportRowsWritten: Number.isSafeInteger(result.statusReportPoolUsage?.rowsWritten)
          ? result.statusReportPoolUsage.rowsWritten : null,
        d1RowsRead: Number.isSafeInteger(result.d1Usage?.rowsRead) ? result.d1Usage.rowsRead : null,
        d1RowsWritten: Number.isSafeInteger(result.d1Usage?.rowsWritten) ? result.d1Usage.rowsWritten : null,
        d1QueryCount: Number.isSafeInteger(result.d1Usage?.queryCount) ? result.d1Usage.queryCount : null,
        d1UnknownMetadataCount: Number.isSafeInteger(result.d1Usage?.unknownMetadataCount)
          ? result.d1Usage.unknownMetadataCount : null
      });
    }
    return result;
  });
  if (!persisted || persisted.heartbeatId !== payload.heartbeatId ||
      persisted.status !== 'completed-with-holds' ||
      persisted.d1WorkAdmissionStatus !== 'held' ||
      persisted.d1WorkAdmissionReason !== admission.reason ||
      persisted.resumeCondition !== admission.resumeCondition ||
      persisted.workflowD1WorkStarted !== false ||
      persisted.publicActionsStarted !== false ||
      persisted.publicWrites !== 0 ||
      !['cloudflare-worker-observability', 'd1-status-report'].includes(persisted.reportDurability) ||
      persisted.heartbeatReportPersisted !== (persisted.reportDurability === 'd1-status-report')) {
    throw new TypeError('durable D1 status-only Workflow result did not match its held admission');
  }
  return persisted;
}

export async function runResearchWorkflowInstance(input = {}) {
  const runtimeFactory = input.runtimeFactory ?? createRustyWorkerRuntime;
  const nowProvider = typeof input.nowProvider === 'function' ? input.nowProvider : Date.now;
  // Invalid or mismatched events are rejected before any runtime construction
  // or best-effort failure-reporting work is attempted.
  const payload = validateWorkflowPayload(input.event);
  if (payload.d1WorkAdmission?.status === 'held') {
    return runD1StatusOnlyWorkflow({
      step: input.step,
      payload,
      env: input.env,
      logger: input.logger ?? console,
      nowProvider
    });
  }
  if (input.env?.RUSTY_D1_DAILY_GOVERNOR_REQUIRED === 'true' && !payload.preflightD1Reservation) {
    throw new D1DailyGovernorError('d1-governor-reservation-missing', 'A confirmed daily D1 reservation is required before this Workflow can run.');
  }
  const stepUsageMeter = createD1UsageMeter({
    maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsRead,
    maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsWritten
  });
  const heartbeatUsageMeter = createD1UsageMeter();
  if (payload.preflightD1Usage) heartbeatUsageMeter.addSnapshot(payload.preflightD1Usage);
  else heartbeatUsageMeter.recordUnknown();
  const checkpoint = {
    finalReportPersisted: false,
    envelope: null,
    latestStepResult: null,
    publicActionEvidence: null,
    publicActionEvidenceHistory: [],
    publicActionRecoveryEvidence: [],
    publicActionJobIds: [],
    researchJobIds: [],
    pendingHeartbeatCompletion: null,
    heartbeatState: null,
    publicActionStatus: null,
    publicActionReadbackStatus: null,
    notificationStatus: null,
    postQueueStatus: null,
    notificationReplyStatus: null,
    notificationReplyAcknowledgementStatus: null,
    notificationPageCursorStatus: null,
    notificationDeferredWorkUnits: []
  };
  const rememberStepResult = (value, { stepName } = {}) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    if (value.kind === 'rusty-workflow-sleep-checkpoint' &&
        typeof stepName === 'string' && stepName.startsWith('public-action-minimum-gap:')) {
      if (checkpoint.envelope && Number.isSafeInteger(checkpoint.envelope.stepCount)) {
        checkpoint.envelope = createHeartbeatWorkflowEnvelope({
          ...checkpoint.envelope,
          stepCount: checkpoint.envelope.stepCount + 1
        });
      }
      return;
    }
    checkpoint.latestStepResult = value;
    const stepPhase = typeof stepName === 'string' ? stepName.split(':')[2] : null;
    if (['report', 'budget-hold-report'].includes(stepPhase) &&
        value.heartbeatReport && typeof value.heartbeatReport === 'object' &&
        value.heartbeatReport.heartbeatId === payload.heartbeatId &&
        typeof value.heartbeatReport.status === 'string') {
      checkpoint.finalReportPersisted = true;
    }
    if (value.envelope && typeof value.envelope === 'object') checkpoint.envelope = value.envelope;
    if (Object.hasOwn(value, 'pendingHeartbeatCompletion')) {
      checkpoint.pendingHeartbeatCompletion = value.pendingHeartbeatCompletion;
    }
    if (value.heartbeatState && typeof value.heartbeatState === 'object') {
      checkpoint.heartbeatState = value.heartbeatState;
    }
    if (value.publicActionEvidence && typeof value.publicActionEvidence === 'object') {
      checkpoint.publicActionEvidence = value.publicActionEvidence;
      checkpoint.publicActionEvidenceHistory = [
        ...checkpoint.publicActionEvidenceHistory.filter(item =>
          item.actionId !== value.publicActionEvidence.actionId),
        value.publicActionEvidence
      ].slice(-3);
    }
    if (Array.isArray(value.publicActionEvidenceHistory)) {
      for (const item of value.publicActionEvidenceHistory) {
        if (item && typeof item.actionId === 'string') {
          checkpoint.publicActionEvidenceHistory = [
            ...checkpoint.publicActionEvidenceHistory.filter(existing => existing.actionId !== item.actionId),
            item
          ].slice(-3);
        }
      }
    }
    if (Array.isArray(value.publicActionRecoveryEvidence)) {
      checkpoint.publicActionRecoveryEvidence = [
        ...checkpoint.publicActionRecoveryEvidence,
        ...value.publicActionRecoveryEvidence
      ].filter((item, index, items) =>
        typeof item?.actionId === 'string' &&
        items.findIndex(candidate => candidate?.actionId === item.actionId) === index
      ).slice(-3);
    }
    if (typeof value.publicActionStatus === 'string') checkpoint.publicActionStatus = value.publicActionStatus;
    if (typeof value.publicActionReadbackStatus === 'string') checkpoint.publicActionReadbackStatus = value.publicActionReadbackStatus;
    if (typeof value.notificationStatus === 'string') checkpoint.notificationStatus = value.notificationStatus;
    if (typeof value.postQueueStatus === 'string') checkpoint.postQueueStatus = value.postQueueStatus;
    if (typeof value.notificationReplyStatus === 'string') checkpoint.notificationReplyStatus = value.notificationReplyStatus;
    if (typeof value.notificationReplyAcknowledgementStatus === 'string') {
      checkpoint.notificationReplyAcknowledgementStatus = value.notificationReplyAcknowledgementStatus;
    }
    if (typeof value.notificationPageCursorStatus === 'string') checkpoint.notificationPageCursorStatus = value.notificationPageCursorStatus;
    if (Array.isArray(value.notificationDeferredWorkUnits)) {
      checkpoint.notificationDeferredWorkUnits = value.notificationDeferredWorkUnits.slice(0, 12);
    }
    if (Array.isArray(value.publicActionJobIds)) {
      checkpoint.publicActionJobIds = [...new Set([...checkpoint.publicActionJobIds, ...value.publicActionJobIds])]
        .filter(id => typeof id === 'string').slice(0, 3);
    }
    if (typeof value.publicActionJobId === 'string') {
      checkpoint.publicActionJobIds = [...new Set([...checkpoint.publicActionJobIds, value.publicActionJobId])].slice(0, 3);
    }
    if (Array.isArray(value.researchJobIds)) {
      checkpoint.researchJobIds = [...new Set([...checkpoint.researchJobIds, ...value.researchJobIds])]
        .filter(id => typeof id === 'string').slice(0, 12);
    }
    const phase = typeof stepName === 'string' ? stepName.split(':')[2] : null;
    if (['public-write', 'public-submit'].includes(phase) &&
        typeof value.status === 'string') {
      checkpoint.publicActionStatus = value.status;
    }
    if (phase === 'public-readback' && typeof value.status === 'string') {
      checkpoint.publicActionReadbackStatus = value.status;
      if (!checkpoint.publicActionStatus) checkpoint.publicActionStatus = value.status;
    }
  };
  const beforeStep = async ({ stepName, stepOrdinal, stepRole, stepMeter, aggregateMeter }) => {
    if (!canAdmitHeartbeatWorkflowStep({ stepOrdinal, role: stepRole })) {
      const reason = 'workflow-step-budget-exhausted';
      const error = new D1DailyGovernorError(
        reason,
        'Rusty deferred this Workflow step to preserve report, public-readback and D1 settlement capacity.'
      );
      Object.defineProperty(error, 'd1PreExecutionHold', {
        value: {
          version: 1,
          reason,
          stepName,
          stepClass: stepRole
        },
        enumerable: false
      });
      throw error;
    }
    if (!payload.preflightD1Reservation) return;

    const stepClass = d1StepClassForName(stepName);
    const stepCostBudget = d1StepCostBudgetForClass(stepClass);
    if (stepCostBudget) stepMeter.setCostBudget(stepCostBudget);
    if (!input.env?.DB) {
      throw new D1DailyGovernorError(
        'd1-governor-usage-unknown',
        'Rusty cannot refresh account-wide D1 usage before this Workflow step.'
      );
    }
    // Finalization and settlement consume their already-reserved tail. They
    // must remain possible when a later Insights refresh is stale; no new
    // business work is admitted on that basis.
    let latestSnapshot = null;
    if (!['finalization', 'settlement'].includes(stepClass)) {
      try {
        latestSnapshot = await createD1DailyGovernor(
          createMeteredD1GovernorDatabase(input.env.DB, stepMeter)
        ).readLatestSnapshot({ reservation: payload.preflightD1Reservation });
      } catch (error) {
        if (error instanceof D1DailyGovernorError &&
            error.code === 'd1-account-usage-snapshot-stale') {
          Object.defineProperty(error, 'd1PreExecutionHold', {
            value: { version: 1, reason: error.code, stepName, stepClass },
            enumerable: false,
            configurable: true
          });
        }
        throw error;
      }
    }
    const aggregateUsage = aggregateMeter.snapshot();
    const guardUsage = stepMeter.snapshot();
    const usageSnapshot = {
      status: aggregateUsage.status === 'complete' && guardUsage.status === 'complete'
        ? 'complete' : 'unknown',
      rowsRead: aggregateUsage.rowsRead + guardUsage.rowsRead,
      rowsWritten: aggregateUsage.rowsWritten + guardUsage.rowsWritten,
      queryCount: aggregateUsage.queryCount + guardUsage.queryCount,
      unknownMetadataCount: aggregateUsage.unknownMetadataCount + guardUsage.unknownMetadataCount
    };
    const decision = evaluateD1StepBudget({
      reservation: payload.preflightD1Reservation,
      usageSnapshot,
      preflightUsage: payload.preflightD1Usage,
      stepClass,
      latestAccountWideRowsRead: latestSnapshot?.estimatedAccountWideRowsRead,
      latestAccountWideRowsWritten: latestSnapshot?.estimatedAccountWideRowsWritten
    });
    if (!decision.allowed) {
      const error = new D1DailyGovernorError(
        decision.reason,
        'Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.'
      );
      if ([
        'd1-governor-heartbeat-read-budget-exhausted',
        'd1-governor-heartbeat-write-budget-exhausted',
        'd1-governor-step-read-budget-exhausted',
        'd1-governor-step-write-budget-exhausted'
      ].includes(decision.reason)) {
        Object.defineProperty(error, 'd1PreExecutionHold', {
          value: { version: 1, reason: decision.reason, stepName, stepClass },
          enumerable: false
        });
      }
      throw error;
    }
  };
  const meteredStep = input.step && typeof input.step.do === 'function'
    ? createD1MeteredWorkflowStep(input.step, stepUsageMeter, heartbeatUsageMeter, {
        beforeStep,
        onStepResult: rememberStepResult
      })
    : input.step;
  const meteredRuntimeFactory = typeof runtimeFactory === 'function'
    ? (env, options = {}) => {
        const runtimeOptions = { ...options };
        Object.defineProperty(runtimeOptions, 'd1UsageMeter', {
          value: stepUsageMeter,
          enumerable: false
        });
        return runtimeFactory(env, runtimeOptions);
      }
    : runtimeFactory;
  try {
    const result = await runResearchWorkflowWork({
      ...input,
      step: meteredStep,
      runtimeFactory: meteredRuntimeFactory
    });
    const finalization = await runWorkflowHeartbeatReportStep({
      step: meteredStep,
      envelope: result.envelope,
      env: input.env,
      runtimeFactory: meteredRuntimeFactory,
      result,
      pendingHeartbeatCompletion: result.pendingHeartbeatCompletion ?? null,
      heartbeatState: result.heartbeatState ?? null,
      researchPhaseCheckpointed: result.researchPhaseCheckpointed === true
    });
    if (finalization.heartbeatCompletionStatus === 'failed') {
      throw new Error('heartbeat-completion-not-confirmed');
    }
    const d1GovernorSettlement = await settleD1GovernorReservation({
      step: meteredStep,
      env: input.env,
      reservation: payload.preflightD1Reservation,
      usageSnapshot: heartbeatUsageMeter.snapshot(),
      stepMeter: stepUsageMeter
    });
    return Object.freeze({
      ...result,
      d1Usage: heartbeatUsageMeter.snapshot({ includeQueryCosts: true }),
      d1GovernorStatus: d1GovernorSettlement?.status ?? 'not-required',
      heartbeatReportStatus: finalization.reportStatus,
      heartbeatCompletionStatus: finalization.heartbeatCompletionStatus,
      heartbeatState: finalization.heartbeatState ?? result.heartbeatState ?? null,
      pendingHeartbeatCompletion: result.pendingHeartbeatCompletion ?? null,
      heartbeatReport: finalization.heartbeatReport,
      envelope: finalization.envelope,
      executedSteps: result.executedSteps + 1 + (d1GovernorSettlement ? 1 : 0)
    });
  } catch (error) {
    const preExecutionHold = error?.d1PreExecutionHold;
    if (preExecutionHold?.version === 1 &&
        preExecutionHold.reason === error.code &&
        checkpoint.envelope) {
      try {
        const heldResult = createD1BudgetHoldWorkflowResult(payload, checkpoint, error);
        const canCompleteWithoutPublicUncertainty =
          heldResult?.publicActionWrites === 0 &&
          checkpoint.pendingHeartbeatCompletion === null;
        const holdCompletion = canCompleteWithoutPublicUncertainty
          ? {
            finishedAt: new Date().toISOString(),
            finalStatus: 'partial',
            completionReason: 'd1-budget-held',
            deadlineReached: false
          }
          : null;
        const finalization = await runWorkflowHeartbeatReportStep({
          step: meteredStep,
          envelope: heldResult.envelope,
          env: input.env,
          runtimeFactory: meteredRuntimeFactory,
          result: heldResult,
          pendingHeartbeatCompletion: holdCompletion,
          heartbeatState: heldResult.heartbeatState,
          researchPhaseCheckpointed: false,
          stepNameOverride: 'rusty-research:' + payload.heartbeatId + ':budget-hold-report'
        });
        if (finalization.reportStatus !== 'completed-with-holds' ||
            finalization.heartbeatCompletionStatus === 'failed') {
          throw new D1DailyGovernorError(
            'd1-governor-hold-report-unconfirmed',
            'The D1 budget hold report could not be confirmed.'
          );
        }
        const d1GovernorSettlement = await settleD1GovernorReservation({
          step: meteredStep,
          env: input.env,
          reservation: payload.preflightD1Reservation,
          usageSnapshot: heartbeatUsageMeter.snapshot(),
          stepMeter: stepUsageMeter
        });
        return Object.freeze({
          ...heldResult,
          d1Usage: heartbeatUsageMeter.snapshot({ includeQueryCosts: true }),
          d1GovernorStatus: d1GovernorSettlement?.status ?? 'not-required',
          heartbeatReportStatus: finalization.reportStatus,
          heartbeatCompletionStatus: finalization.heartbeatCompletionStatus,
          heartbeatState: finalization.heartbeatState ?? heldResult.heartbeatState ?? null,
          pendingHeartbeatCompletion: null,
          heartbeatReport: finalization.heartbeatReport,
          envelope: finalization.envelope,
          executedSteps: heldResult.executedSteps + 1 + (d1GovernorSettlement ? 1 : 0)
        });
      } catch {
        // If the protected finalization or settlement cannot be confirmed,
        // fall through to the existing fail-closed error report and reservation hold.
      }
    }
    if (!checkpoint.finalReportPersisted) {
      try {
        await runWorkflowHeartbeatFailureReportStep({
          step: meteredStep,
          event: { payload },
          env: input.env,
          runtimeFactory: meteredRuntimeFactory,
          error
        });
      } catch {
        // Failure reporting is best-effort; preserve the original Workflow error.
      }
    }
    if (payload.preflightD1Reservation) {
      try {
        await settleD1GovernorReservation({
          step: meteredStep,
          env: input.env,
          reservation: payload.preflightD1Reservation,
          usageSnapshot: heartbeatUsageMeter.snapshot(),
          stepMeter: stepUsageMeter
        });
      } catch {
        // Keep the reservation fail-closed when settlement cannot be confirmed.
      }
    }
    if (error !== null && (typeof error === 'object' || typeof error === 'function')) {
      try {
        Object.defineProperty(error, 'd1UsageSnapshot', {
          value: heartbeatUsageMeter.snapshot({ includeQueryCosts: true }),
          enumerable: false,
          configurable: true
        });
      } catch {
        // Some platform errors are non-extensible; keep the original error.
      }
    }
    throw error;
  }
}
