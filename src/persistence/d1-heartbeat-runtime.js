import { runHeartbeat } from '../application/heartbeat-engine.js';
import { ensureDailyPostJobs } from '../application/post-scheduling.js';
import { planRecovery } from '../application/recovery.js';
import { runAutonomousResearchCycle } from '../research/research-cycle.js';
import { createJob, transitionJob } from '../domain/jobs.js';
import { saveConfirmedConversationRecord } from '../application/conversation-record.js';
import { createD1HeartbeatRepository, createD1HeartbeatReservationQueryCatalogue, assertD1HeartbeatRepository, RECOVERABLE_HELD_JOB_KINDS, RECOVERABLE_HELD_JOB_REASONS } from './d1-heartbeat-repository.js';
import { createD1ResearchRepository, createD1ResearchQueryCatalogueEntries } from '../research/d1-research-repository.js';
import { createD1CommunityActionBudgetQueryCatalogueEntries } from '../research/d1-community-action-budget.js';
import { createD1CommunityActionBudgetRepository } from '../research/d1-community-action-budget.js';
import { createDefaultResearchSettings } from '../research/default-feeds.js';
import { classifyErrorDetails, safeErrorSourceCodeFromError, safeErrorSourceFrameFromError, saveHeartbeatProgress } from '../application/heartbeat-reporting.js';
import { runScheduledHeartbeatStep } from '../application/heartbeat-scheduler.js';
import { D1_DAILY_ROW_READ_RESOURCE, D1_DAILY_ROW_WRITE_RESOURCE, lockOperationModeUntilMidnight } from '../application/operation-mode.js';
import { getD1DailyResource, isD1DailyResourceLimitError } from './d1-resource-errors.js';
import { createD1UsageMeter, createMeteredD1Database } from './d1-usage-meter.js';
import { createD1ActivitySnapshotQueryCatalogueEntries } from '../activity-control/d1-activity-snapshot-reader.js';
import { D1_DAILY_GOVERNOR_LIMITS } from './d1-daily-governor.js';

const MAX_STALE_ACTIONS_PER_RECOVERY_PASS = 2;
const MAX_STALE_PREPUBLICATION_POSTS_PER_RECOVERY_PASS = 2;
const MAX_STALE_USAGE_RESERVATIONS_PER_RECOVERY_PASS = 100;

export async function readHeartbeatResourceSnapshot(repository, limits, at) {
  const result = {};
  const hasBatchedReader = typeof repository.getBudgetSnapshots === 'function';
  let batched = null;
  if (hasBatchedReader) {
    try { batched = await repository.getBudgetSnapshots(at); }
    catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      // Do not fan one failed day-wide aggregate out into one repeated
      // day-wide scan per bucket. A failed combined read makes the
      // snapshot unknown for this heartbeat; the report must not
      // manufacture certainty by retrying the same ledger separately.
      batched = null;
    }
  }
  for (const bucket of Object.keys(limits)) {
    if (hasBatchedReader) {
      result[bucket] = batched?.[bucket] ??
        { status: 'unknown', used: null, remaining: null };
      continue;
    }
    try { result[bucket] = await repository.getBudgetSnapshot(bucket, at); }
    catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      result[bucket] = { status: 'unknown', used: null, remaining: null };
    }
  }
  if (typeof repository.getAiUsageReport === 'function') {
    try { result.aiUsage = await repository.getAiUsageReport(at); }
    catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      result.aiUsage = { status: 'unknown', dayUtc: String(at).slice(0,10) };
    }
  }
  return result;
}

const PUBLIC_POST_PROFILE_READBACK_SOURCES = new Set([
  'anonymous-rendered-public-profile-posts-tab-and-api',
  'rendered-public-profile-posts-tab-and-api'
]);
const PUBLIC_COMMENT_THREAD_READBACK_SOURCES = new Set([
  'anonymous-public-thread-comments',
  'anonymous-public-thread-comments-retry',
  'public-agent-profile-comments',
  'anonymous-public-agent-comments',
  'authenticated-thread-comments',
  'public-thread-comments-fallback',
  'anonymous-public-thread-comments+rendered-public-post-page',
  'anonymous-public-thread-comments-retry+rendered-public-post-page',
  'public-agent-profile-comments+rendered-public-post-page',
  'anonymous-public-agent-comments+rendered-public-post-page',
  'authenticated-thread-comments+rendered-public-post-page',
  'public-thread-comments-fallback+rendered-public-post-page'
]);
const PUBLIC_COMMENT_RENDERED_READBACK_SOURCES = new Set([
  'public-post-page-html',
  'anonymous-public-thread-comments+rendered-public-post-page',
  'anonymous-public-thread-comments-retry+rendered-public-post-page',
  'public-agent-profile-comments+rendered-public-post-page',
  'anonymous-public-agent-comments+rendered-public-post-page',
  'authenticated-thread-comments+rendered-public-post-page',
  'public-thread-comments-fallback+rendered-public-post-page'
]);

function hasExactPublicVisibilityProof(evidence, actionKind, expectedRemoteId = null) {
  if (evidence?.available !== true || evidence?.visible !== true) return false;
  const validRemoteId = typeof evidence.remoteId === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/u.test(evidence.remoteId);
  const remoteIdMatches = validRemoteId &&
    (typeof expectedRemoteId !== 'string' || expectedRemoteId === evidence.remoteId);
  if (actionKind === 'post') {
    return remoteIdMatches && evidence.profileListed === true && evidence.renderedListed === true &&
      PUBLIC_POST_PROFILE_READBACK_SOURCES.has(evidence.profileReadbackSource);
  }
  if (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(actionKind)) {
    const listedInThread = PUBLIC_COMMENT_THREAD_READBACK_SOURCES.has(evidence.readbackSource) &&
      (evidence.threadListed === true ||
        (evidence.profileListed === true && evidence.parentRelationConfirmed === true));
    const badge = evidence.renderedBadgeEvidence ?? {};
    const renderedSource = typeof evidence.readbackSource === 'string'
      ? evidence.readbackSource : badge.source;
    const exactRenderedCard = PUBLIC_COMMENT_RENDERED_READBACK_SOURCES.has(renderedSource) &&
      badge.found === true && badge.commentId === evidence.remoteId;
    return remoteIdMatches && (listedInThread || exactRenderedCard);
  }
  return false;
}

function stalePublicReadbackStatus(readback, actionKind, expectedRemoteId = null) {
  if (readback?.available !== true || readback?.authoritative !== true ||
      typeof readback.visible !== 'boolean') return 'unavailable';
  if (!readback.visible) return 'not-visible';
  // A following-list match is authoritative follow evidence. Exact public
  // listing proves publication; the green Verified badge remains separate metadata.
  if (actionKind === 'follow-agent') return 'visible';
  return hasExactPublicVisibilityProof(readback, actionKind, expectedRemoteId)
    ? 'visible' : 'unavailable';
}

function safeStalePublicReadbackEvidence(readback) {
  if (!readback || typeof readback !== 'object' || Array.isArray(readback)) return null;
  const result = {
    available: readback.available === true,
    authoritative: readback.authoritative === true,
    visible: readback.visible === true,
    verified: readback.verified === true
  };
  if (readback.staleRecoveryReadback === true) result.staleRecoveryReadback = true;
  const readbackAtMs = Date.parse(readback.readbackAt ?? '');
  if (Number.isFinite(readbackAtMs)) {
    result.readbackAt = new Date(readbackAtMs).toISOString();
  }
  for (const field of [
    'verificationStatus', 'renderedVerificationStatus', 'readbackSource',
    'profileReadbackSource', 'evidence'
  ]) {
    if (typeof readback[field] === 'string') {
      result[field] = readback[field].slice(0, field === 'evidence' ? 240 : 120);
    }
  }
  if (typeof readback.remoteId === 'string' &&
      /^[A-Za-z0-9_-]{1,128}$/u.test(readback.remoteId)) {
    result.remoteId = readback.remoteId;
  }
  for (const field of ['threadListed', 'profileListed', 'renderedListed', 'parentRelationConfirmed']) {
    if (typeof readback[field] === 'boolean') result[field] = readback[field];
  }
  const badge = readback.renderedBadgeEvidence;
  if (badge && typeof badge === 'object' && !Array.isArray(badge)) {
    result.renderedBadgeEvidence = {
      source: typeof badge.source === 'string' ? badge.source.slice(0, 80) : 'public-post-page-html',
      found: badge.found === true,
      verified: badge.verified === true,
      ...(typeof badge.commentId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(badge.commentId)
        ? { commentId: badge.commentId } : {}),
      ...(typeof badge.evidence === 'string' ? { evidence: badge.evidence.slice(0, 180) } : {})
    };
  }
  return result;
}

function safeStepBudgetDiagnostic(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const actionKinds = new Set(['ordinary-comment', 'notification-reply', 'thread-participation']);
  const buckets = new Set(['ordinaryComments', 'notificationReplies', 'joinedDiscussionComments', 'commentReplyAttempts']);
  const number = candidate => candidate !== null && candidate !== undefined && Number.isFinite(Number(candidate)) ? Math.max(0, Number(candidate)) : null;
  const safeSnapshot = snapshot => {
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return null;
    const limit = number(snapshot.dailyLimit ?? snapshot.workingLimit ?? snapshot.limit);
    return {
      ...(typeof snapshot.status === 'string' ? { status: snapshot.status.slice(0, 40) } : {}),
      committed: number(snapshot.committed),
      ...(limit !== null ? { limit } : {}),
      remaining: number(snapshot.remaining),
      ...(number(snapshot.sharedLedgerCommitted) !== null
        ? { sharedLedgerCommitted: number(snapshot.sharedLedgerCommitted) } : {}),
      ...(number(snapshot.joinedDiscussionCommitted) !== null
        ? { joinedDiscussionCommitted: number(snapshot.joinedDiscussionCommitted) } : {}),
      ...(typeof snapshot.dayUtc === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(snapshot.dayUtc)
        ? { dayUtc: snapshot.dayUtc } : {}),
      ...(typeof snapshot.snapshotAt === 'string' && Number.isFinite(Date.parse(snapshot.snapshotAt))
        ? { snapshotAt: new Date(Date.parse(snapshot.snapshotAt)).toISOString() } : {})
    };
  };
  const actionKind = actionKinds.has(value.actionKind) ? value.actionKind : null;
  const reservationBucket = buckets.has(value.reservationBucket) ? value.reservationBucket : null;
  const parentBucket = buckets.has(value.parentBucket) ? value.parentBucket : null;
  if (!actionKind || !reservationBucket) return null;
  return {
    actionKind,
    reservationBucket,
    ...(parentBucket ? { parentBucket } : {}),
    ...(typeof value.reservationReason === 'string' ? { reservationReason: value.reservationReason.slice(0, 80) } : {}),
    limitingBuckets: Array.isArray(value.limitingBuckets)
      ? value.limitingBuckets.filter(bucket => buckets.has(bucket)).slice(0, 4) : [],
    attributionStatus: ['identified', 'unconfirmed'].includes(value.attributionStatus)
      ? value.attributionStatus : 'unconfirmed',
    actionBudget: safeSnapshot(value.actionBudget),
    sharedBudget: safeSnapshot(value.sharedBudget),
    ...(typeof value.sharedBudgetSnapshotAt === 'string' && Number.isFinite(Date.parse(value.sharedBudgetSnapshotAt))
      ? { sharedBudgetSnapshotAt: new Date(Date.parse(value.sharedBudgetSnapshotAt)).toISOString() } : {}),
    ...(typeof value.resetAt === 'string' ? { resetAt: value.resetAt } : {})
  };
}

function safeErrorName(error) {
  const name = typeof error?.name === 'string' ? error.name : 'Error';
  return /^[A-Za-z][A-Za-z0-9_$]{0,79}$/u.test(name) ? name : 'Error';
}

function safeHeartbeatFailureDetails(error) {
  const sourceErrorCode = safeErrorSourceCodeFromError(error);
  const sourceErrorFrame = safeErrorSourceFrameFromError(error);
  return classifyErrorDetails('error-detected', {
    error: true,
    errorName: safeErrorName(error),
    affectedTask: 'heartbeat-step',
    ...(sourceErrorCode ? { sourceErrorCode } : {}),
    ...(sourceErrorFrame ? { sourceErrorFrame } : {})
  });
}

function publicActionDescription({ confirmed, visibleUnverified, actionName, publicWrites, job, resolution }) {
  const reason = job?.reason ?? resolution?.reason ?? null;
  if (visibleUnverified) {
    return `Rusty published the ${actionName}; it is publicly visible. Its separate Verified badge is not confirmed and does not affect publication.`;
  }
  if (job?.state === 'held' && reason === 'conversation-record-save-not-confirmed') {
    return 'Rusty confirmed the action was visible on Moltbook but held completion because its conversation record could not be saved.';
  }
  if (job?.state === 'held' && [
    'community-action-budget-transition-not-confirmed',
    'community-action-outcome-save-not-confirmed',
    'community-action-intent-save-not-confirmed',
    'followed-agent-record-save-not-confirmed'
  ].includes(reason)) {
    return 'Rusty held completion because its local safety record could not be confirmed; it will recover before any retry.';
  }
  if (confirmed) return `Rusty sent a ${actionName} and confirmed it was visible on Moltbook.`;
  if (Number(publicWrites ?? 0) > 0) {
    return `Rusty attempted a ${actionName}, but the result was not positively confirmed.`;
  }

  if (reason === 'public-actions-disabled') {
    return 'Rusty held this action because public actions are disabled by the Worker environment.';
  }
  if ([
    'reused-reservation-readback-unavailable-or-not-authoritative',
    'public-readback-unavailable'
  ].includes(reason)) {
    return 'Rusty held this action because authoritative public readback was unavailable; it will check again before any retry.';
  }
  if ([
    'reused-reservation-not-visible-after-accepted-or-unknown-transport',
    'public-readback-not-confirmed'
  ].includes(reason)) {
    return 'Rusty held this action because the earlier submission outcome is uncertain; it will not resend without authoritative readback.';
  }
  if (reason === 'community-action-recovery-could-not-be-confirmed') {
    return 'Rusty held this action because safe recovery could not be confirmed; it will check again before any retry.';
  }
  if (reason === 'conversation-record-save-not-confirmed') {
    return 'Rusty held completion because the public action was confirmed but its conversation record could not be saved.';
  }
  if ([
    'community-action-budget-transition-not-confirmed',
    'community-action-outcome-save-not-confirmed',
    'community-action-intent-save-not-confirmed'
  ].includes(reason)) {
    return 'Rusty held this action because its safety record could not be confirmed; it will recover before any retry.';
  }
  if (reason === 'submission-not-sent') {
    return 'Rusty deferred this action because the platform confirmed no request was sent; it may retry after the cooldown.';
  }
  return job?.state === 'held'
    ? 'Rusty held this action pending safe recovery; it will not resend until the outcome is verified.'
    : 'Rusty recorded no confirmed public action; the outcome remains under review.';
}


function d1OfflineResult(error, at, staleRunRecovery = null) {
  const rowWrite = getD1DailyResource(error) === 'write';
  if (rowWrite) {
    return {
      action: 'stop-current-wake',
      ran: false,
      operationMode: 'online',
      heartbeatStatus: 'failed',
      status: 'failed',
      reason: 'daily-row-write-allowance-exhausted',
      detail: 'Cloudflare D1 daily row-write allowance exhausted.',
      resource: D1_DAILY_ROW_WRITE_RESOURCE,
      errorName: String(error?.name ?? 'Error').slice(0, 80),
      errorCode: 'RST-RES-004',
      errorDescription: "Rusty has used all of today's free database saves. This wake has stopped; Rusty remains online.",
      errorCategory: 'resource',
      severity: 'warning',
      retryable: false,
      ...(staleRunRecovery ? { staleRunRecovery } : {})
    };
  }
  const offline = lockOperationModeUntilMidnight(
    { mode: 'online' }, at, 'allowance-exhausted', D1_DAILY_ROW_READ_RESOURCE
  );
  return {
    action: 'stay-off',
    ran: false,
    operationMode: 'offline',
    heartbeatStatus: 'allowance-exhausted',
    reason: 'daily-resource-allowance-exhausted',
    detail: 'Cloudflare D1 daily row-read allowance exhausted.',
    retryAt: offline.offUntil,
    state: offline,
    errorName: String(error?.name ?? 'Error').slice(0, 80),
    errorCode: 'RST-RES-001',
    errorDescription: "Rusty has used all of today's free database reads. He will come back after midnight.",
    errorCategory: 'resource',
    severity: 'warning',
    retryable: false,
    ...(staleRunRecovery ? { staleRunRecovery } : {})
  };
}

function normalisedTimestamp(value, label) {
  const milliseconds = Date.parse(value ?? '');
  if (!Number.isFinite(milliseconds)) throw new TypeError(`${label} must be a valid timestamp`);
  return new Date(milliseconds).toISOString();
}

async function ensureLiveStartedAt(repository, at, configuredLiveStartedAt = null) {
  const now = normalisedTimestamp(at, 'current time');
  const configured = configuredLiveStartedAt === null || configuredLiveStartedAt === undefined
    ? null : normalisedTimestamp(configuredLiveStartedAt, 'configured live start time');
  const state = await repository.getOperationModeState();
  const existing = state.liveStartedAt ?? state.observationStartedAt ?? null;
  const target = configured ?? (existing ? normalisedTimestamp(existing, 'saved live start time') : now);

  if (state.liveStartedAt === target) return target;
  try {
    const saved = await repository.saveOperationModeState(
      { ...state, liveStartedAt: target }, state.version ?? 0
    );
    if (saved?.saved === true && saved.state?.liveStartedAt === target) return target;
    throw new Error('live start time save was not confirmed');
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    // Two first heartbeats can arrive together. The one that saves first owns
    // the launch time; the other must reuse it rather than resetting the clock.
    const latest = await repository.getOperationModeState();
    const winner = latest.liveStartedAt ?? latest.observationStartedAt ?? null;
    if (winner && normalisedTimestamp(winner, 'saved live start time') === target) return target;
    if (configured === null && winner) return normalisedTimestamp(winner, 'saved live start time');
    throw error;
  }
}

export function createD1HeartbeatRuntime({
  db, limits, clock, platform, communityActions = null, notifications = null,
  ideaCards = null, research = null, researchSettings = null,
  researchSources = null, maxJobs = 500, liveStartedAt: configuredLiveStartedAt = null,
  d1UsageMeter = null
} = {}) {
  if (!clock || typeof clock.now !== 'function') throw new TypeError('runtime clock is required');
  if (!platform) throw new TypeError('runtime platform adapters are required');
  const usageMeter = d1UsageMeter ?? createD1UsageMeter({
    maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsRead,
    maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsWritten
  });
  const meteredDb = createMeteredD1Database(db, usageMeter, {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue([
      ...createD1CommunityActionBudgetQueryCatalogueEntries(),
      ...createD1ResearchQueryCatalogueEntries(),
      ...createD1ActivitySnapshotQueryCatalogueEntries()
    ])
  });
  const repository = assertD1HeartbeatRepository(createD1HeartbeatRepository(meteredDb, {
    limits, clock: () => clock.now()
  }));
  const researchRepository = createD1ResearchRepository(meteredDb, { clock: () => clock.now() });
  const communityActionBudgetRepository = createD1CommunityActionBudgetRepository(meteredDb);
  // Research discovery and follow planning need different durable ports.
  // Compose them so candidate history can be read while follow budgets and jobs
  // are still reserved and saved through the heartbeat repository.
  const researchCycleRepository = Object.freeze({
    ...repository,
    ...communityActionBudgetRepository,
    ...researchRepository
  });
  const researchAdapter = research ?? (
    researchSettings && researchSources
      ? { runCycle: ({ now, workProfile = 'all', publicActionState = null, workUnit = null, getSubrequestBudgetSnapshot = null }) => runAutonomousResearchCycle({
          now, workProfile, publicActionState, workUnit, getSubrequestBudgetSnapshot,
          settings: createDefaultResearchSettings(researchSettings), sources: researchSources, repository: researchCycleRepository
        }) }
      : null
  );
  const ports = {
    clock,
    platform,
    storage: repository,
    ideaRepository: repository,
    ...(communityActions ? { communityActions } : {}),
    ...(notifications ? { notifications } : {}),
    ...(Array.isArray(ideaCards) ? { ideaCards } : {}),
    ...(researchAdapter ? { research: researchAdapter } : {})
  };

  return Object.freeze({
    repository,
    researchRepository,
    communityActionBudgetRepository,
    getD1UsageSnapshot: () => usageMeter.snapshot(),
    ports,
    async inspectRecovery(at = clock.now()) {
      const heartbeatState = await repository.getHeartbeatState();
      const plan = planRecovery(heartbeatState, at);
      if (plan.action === 'inspect-stale-run') {
        return { ...plan, staleRun: await repository.inspectStaleRun(at) };
      }
      return plan;
    },
    async recoverStaleRun(at = clock.now()) {
      let inspection = await this.inspectRecovery(at);
      if (inspection.action !== 'inspect-stale-run') {
        return { released:false,reason:'stale-run-not-ready-for-inspection',inspection };
      }
      if (inspection.staleRun?.status === 'overflow') {
        return { released:false,reason:'stale-run-reservation-overflow',inspection };
      }

      const reconciledActions = [];
      const heldActions = [];
      const readbackAttemptedJobIds = [];
      const terminalJobStates = new Set(['held','completed','failed']);
      let settledUsageReservationCount = 0;
      const settleStaleUsageReservation = async (reservation, errorCode) => {
        if (settledUsageReservationCount >= MAX_STALE_USAGE_RESERVATIONS_PER_RECOVERY_PASS) return false;
        if (!Number.isFinite(reservation.estimate)) throw new Error(errorCode);
        await repository.settleUsage(reservation.id, reservation.estimate, { usageSource: 'estimated' });
        settledUsageReservationCount += 1;
        return true;
      };
      const pendingUsageJobIds = new Set(
        (inspection.staleRun.pendingReservations ?? [])
          .map(reservation => reservation?.job_id)
          .filter(jobId => typeof jobId === 'string' && jobId)
      );
      const pendingCommunityActionKeys = new Set();
      const uncertainCommunityActionKeys = new Set();
      for (const reservation of inspection.staleRun.pendingCommunityReservations ?? []) {
        if (!['pending','uncertain'].includes(reservation?.status)) continue;
        const key = typeof reservation.idempotency_key === 'string' ? reservation.idempotency_key : '';
        const marker = key.lastIndexOf(':community:');
        if (marker <= 0) continue;
        const actionKey = key.slice(0, marker);
        if (reservation.status === 'pending') pendingCommunityActionKeys.add(actionKey);
        else uncertainCommunityActionKeys.add(actionKey);
      }
      // Only process a small number of unresolved actions per natural wake.
      // Terminal uncertain jobs with already-uncertain reservations need no
      // repeated GET; visible outcomes and any still-open reservations remain
      // eligible for settlement. Unprocessed actions keep the stale lease held
      // and are picked up on the next scheduled wake.
      const actionsToRecover = inspection.staleRun.actions
        .filter(action => action.intent &&
          ['queued','deferred','running','held','completed','failed'].includes(action.jobState) &&
          (!terminalJobStates.has(action.jobState) ||
            !action.outcomeRecorded ||
            pendingUsageJobIds.has(action.jobId) ||
            pendingCommunityActionKeys.has(action.intent.idempotencyKey) ||
            (action.resolution?.state === 'uncertain' && action.publicReadbackEvidence?.staleRecoveryReadback !== true) ||
            (uncertainCommunityActionKeys.has(action.intent.idempotencyKey) &&
              (action.resolution?.state === 'visible' || action.publicReadbackEvidence?.staleRecoveryReadback !== true))))
        .slice(0, MAX_STALE_ACTIONS_PER_RECOVERY_PASS);
      const actionJobIds = [...new Set(actionsToRecover.map(action => action.jobId))];
      const jobsById = new Map();
      if (typeof repository.listJobsByIds === 'function') {
        // The D1 adapter bounds this lookup to 100 IDs and chunks SQL binds
        // internally. Reuse it instead of issuing one SELECT for every stale action.
        for (let offset = 0; offset < actionJobIds.length; offset += 100) {
          const jobs = await repository.listJobsByIds(actionJobIds.slice(offset, offset + 100));
          for (const job of jobs ?? []) jobsById.set(job.id, job);
        }
      } else {
        const jobs = await Promise.all(actionJobIds.map(id => repository.getJob(id)));
        for (const job of jobs) if (job) jobsById.set(job.id, job);
      }
      const usageReservationsByJobId = new Map();
      for (const reservation of inspection.staleRun.pendingReservations ?? []) {
        const jobId = reservation?.job_id;
        if (typeof jobId !== 'string' || !jobId) continue;
        if (!usageReservationsByJobId.has(jobId)) usageReservationsByJobId.set(jobId, []);
        usageReservationsByJobId.get(jobId).push(reservation);
      }
      const communityReservationsByActionKey = new Map();
      for (const reservation of inspection.staleRun.pendingCommunityReservations ?? []) {
        const key = typeof reservation?.idempotency_key === 'string' ? reservation.idempotency_key : '';
        const marker = key.lastIndexOf(':community:');
        if (marker <= 0) continue;
        const actionKey = key.slice(0, marker);
        if (!communityReservationsByActionKey.has(actionKey)) {
          communityReservationsByActionKey.set(actionKey, []);
        }
        communityReservationsByActionKey.get(actionKey).push(key);
      }
      const uncertainCommunityReservationKeys = [];
      const settledCommunityReservationKeys = [];
      const actionFinalisations = [];

      for (const action of actionsToRecover) {
        let job = jobsById.get(action.jobId);
        if (!job || !['queued','deferred','running','held','completed','failed'].includes(job.state)) continue;

        const publicVisibilityEvidenceRequired = ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']
          .includes(action.intent.kind);
        const expectedRemoteId =
          action.submission?.receipt?.submissionResult?.remoteId ??
          action.submission?.receipt?.remoteId ??
          action.submissionEvidence?.remoteId ??
          action.publicReadbackEvidence?.remoteId ??
          null;
        const savedPublicVisibilityConfirmed = hasExactPublicVisibilityProof(
          action.publicReadbackEvidence, action.intent.kind, expectedRemoteId
        );
        // Exact saved public listing is publication PASS even when the legacy
        // resolution still says uncertain because the green badge was pending.
        let confirmedVisible = publicVisibilityEvidenceRequired
          ? savedPublicVisibilityConfirmed
          : action.resolution?.state === 'visible';
        // Preserve exact saved public evidence (including the remote comment ID)
        // when a prior public listing is sufficient to settle stale recovery.
        let publicReadback = confirmedVisible
          ? action.publicReadbackEvidence ?? null
          : null;
        if (!confirmedVisible) {
          readbackAttemptedJobIds.push(job.id);
          let readback = null;
          try {
            if (['follow-agent','thread-participation'].includes(action.intent.kind)) {
              if (communityActions?.readback) readback = await communityActions.readback(action.intent, null, { recovery: true });
            } else if (typeof platform.readPublic === 'function') {
              readback = await platform.readPublic(action.actionId, action.intent);
            }
            confirmedVisible = stalePublicReadbackStatus(readback, action.intent.kind, expectedRemoteId) === 'visible';
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            confirmedVisible = false;
            readback = {
              available: false,
              authoritative: false,
              visible: false,
              readbackAt: at,
              staleRecoveryReadback: true,
              evidence: 'stale-public-readback-request-failed'
            };
          }
          if (!readback || typeof readback !== 'object') {
            readback = {
              available: false,
              authoritative: false,
              visible: false,
              readbackAt: at,
              staleRecoveryReadback: true,
              evidence: 'stale-public-readback-unavailable'
            };
          }
          readback = {
            ...readback,
            readbackAt: typeof readback.readbackAt === 'string' ? readback.readbackAt : at,
            staleRecoveryReadback: true
          };
          publicReadback = readback;
        }

        if (!confirmedVisible) {
          const uncertain = {
            state:'uncertain',retryable:false,
            reason:'stale-action-public-outcome-could-not-be-confirmed'
          };
          if (action.resolution?.state !== 'uncertain' || publicReadback) {
            await repository.recordPublicOutcome(action.actionId,{
              transportOutcome:'unknown-before-recovery',
              publicReadback:stalePublicReadbackStatus(publicReadback, action.intent.kind, expectedRemoteId),
              ...(publicReadback ? {
                publicReadbackEvidence: safeStalePublicReadbackEvidence(publicReadback)
              } : {}),
              resolution:uncertain
            });
          }
          for (const reservation of usageReservationsByJobId.get(job.id) ?? []) {
            if (!await settleStaleUsageReservation(reservation, 'stale-action-usage-estimate-unavailable')) break;
          }
          uncertainCommunityReservationKeys.push(
            ...(communityReservationsByActionKey.get(action.intent.idempotencyKey) ?? [])
          );
          actionFinalisations.push({ job, state: 'uncertain', reason: uncertain.reason });
          heldActions.push(action.actionId);
          continue;
        }

        const resolution = {
          state:'visible',retryable:false,
          reason:'stale-action-recovered-by-positive-public-readback'
        };
        if (action.resolution?.state !== 'visible' || (publicVisibilityEvidenceRequired && !savedPublicVisibilityConfirmed)) {
          await repository.recordPublicOutcome(action.actionId,{
            transportOutcome:'unknown-before-recovery',
            publicReadback:'visible',
            ...(publicReadback ? {
              publicReadbackEvidence: safeStalePublicReadbackEvidence(publicReadback)
            } : {}),
            resolution
          });
        }

        // Persist the durable side-effect record before settling reservations.
        // Advance an existing submission marker only after its exact visible
        // outcome is durable. A failed marker write leaves reservations open
        // so the next natural wake can retry this same GET-only reconciliation.
        if (action.submission) {
          if (typeof repository.completePublicActionSubmissionReadback !== 'function') {
            throw new Error('stale-action-submission-readback-port-unavailable');
          }
          const markerResult = await repository.completePublicActionSubmissionReadback(
            action.actionId, resolution, at
          );
          if (!['completed', 'already-completed'].includes(markerResult?.status)) {
            throw new Error('stale-action-submission-readback-not-confirmed:' + String(markerResult?.status ?? 'unknown'));
          }
        }
        if (job.state === 'held') {
          const queued = transitionJob(job, 'queued', {
            reason: 'stale-action-recovery-confirmed',
            nextAttemptAt: null
          });
          if (await repository.updateJob(queued) !== true) {
            throw new Error('stale-action-job-requeue-not-confirmed');
          }
          job = queued;
        } else if (job.state === 'failed') {
          const running = createJob({
            ...job,
            state: 'running',
            reason: 'stale-action-recovery-readback',
            nextAttemptAt: null
          });
          if (await repository.updateJob(running) !== true) {
            throw new Error('stale-action-failed-job-reopen-not-confirmed');
          }
          job = running;
        }
        if (job.kind === 'thread-participation') {
          await saveConfirmedConversationRecord({
            job, now: at, readback: publicReadback,
            storage: researchCycleRepository, preserveExisting: true
          });
        } else if (job.kind === 'follow-agent') {
          const agentId = String(job.payload?.agentId ?? '');
          const agentName = String(job.payload?.agentName ?? '');
          if (!agentId || !agentName || typeof repository.saveResearchRecord !== 'function') {
            throw new Error('stale-followed-agent-record-identity-or-storage-unavailable');
          }
          await repository.saveResearchRecord({
            id: 'followed-agent:' + agentId,
            kind: 'followed-agent',
            lane: 'moltbook',
            subjectId: agentId,
            title: agentName,
            status: 'confirmed',
            createdAt: at,
            evidence: { source: 'authoritative-following-readback', jobId: job.id }
          });
        }

        for (const reservation of usageReservationsByJobId.get(job.id) ?? []) {
          if (!await settleStaleUsageReservation(reservation, 'stale-action-usage-estimate-unavailable')) break;
        }
        settledCommunityReservationKeys.push(
          ...(communityReservationsByActionKey.get(action.intent.idempotencyKey) ?? [])
        );
        actionFinalisations.push({ job, state: 'visible', reason: resolution.reason, publicReadback });
        reconciledActions.push(action.actionId);
      }

      // Reconcile every stale community reservation in one set-based D1 update
      // and one bounded readback. The prior per-row update/readback loop made
      // recovery cost grow with the number of reservations in the stale run.
      if (uncertainCommunityReservationKeys.length || settledCommunityReservationKeys.length) {
        await repository.reconcileCommunityActionReservations({
          uncertainKeys: [...new Set(uncertainCommunityReservationKeys)],
          settledKeys: [...new Set(settledCommunityReservationKeys)],
          now: at,
          verifiedVisible: settledCommunityReservationKeys.length > 0
        });
      }

      // Only close jobs after their resource reservations have been reconciled.
      // If the bulk D1 update fails, the stale lease and running jobs remain
      // available for the next natural recovery wake.
      for (const finalisation of actionFinalisations) {
        let job = finalisation.job;
        if (['queued','deferred'].includes(job.state)) {
          const running = transitionJob(job,'running',{reason:'stale-action-recovery-readback'});
          if (await repository.updateJob(running) !== true) {
            throw new Error('stale-action-job-claim-not-confirmed');
          }
          job = running;
        }
        if (finalisation.state === 'uncertain') {
          if (job.state === 'running') {
            const held = transitionJob(job,'held',{reason:finalisation.reason,
              nextAttemptAt:new Date(Date.parse(at) + 30 * 60_000).toISOString()});
            if (await repository.updateJob(held) !== true) {
              throw new Error('stale-action-job-hold-not-confirmed');
            }
          } else if (job.state === 'completed' &&
              ['post', 'ordinary-comment', 'notification-reply', 'thread-participation'].includes(job.kind)) {
            // A legacy "completed" comment/post may have been marked visible
            // before exact public-listing evidence was required. Downgrade it only
            // when a fresh GET cannot confirm public visibility; badge absence alone
            // is not a publication failure.
            const held = { ...job, state: 'held', reason: finalisation.reason,
              nextAttemptAt: new Date(Date.parse(at) + 30 * 60_000).toISOString() };
            if (await repository.updateJob(held) !== true) {
              throw new Error('stale-action-completed-job-downgrade-not-confirmed');
            }
          }
          continue;
        }
        if (job.state === 'running') {
          const completed = transitionJob(job,'completed',{reason:finalisation.reason});
          if (await repository.updateJob(completed) !== true) {
            throw new Error('stale-action-job-completion-not-confirmed');
          }
        }
      }

      // A stalled AI draft can reserve Neurons before it creates any public
      // action intent. Once the Worker lease is stale, conservatively settle
      // those orphaned reservations so they cannot block every later Cron wake.
      // Reservations belonging to action intents were already reconciled above.
      const actionIntentJobIdSet = new Set(
        inspection.staleRun.actions.filter(action => action.intent).map(action => action.jobId)
      );

      // A post draft can be interrupted before its public-action intent is
      // saved. In that state the POST is impossible by contract, but the
      // running job and its AI reservation would otherwise pin the old lease.
      // Abandon only an exact running post with no intent and no outcome;
      // unknown lookups or any non-AI reservation remain hard blockers.
      const abandonedPrePublicationPosts = [];
      const prePublicationPostCandidates = (inspection.staleRun.runningJobs ?? [])
        .filter(job => job?.kind === 'post' && job.state === 'running' &&
          typeof job.id === 'string' && job.id.trim() && !actionIntentJobIdSet.has(job.id))
        .slice(0, MAX_STALE_PREPUBLICATION_POSTS_PER_RECOVERY_PASS);
      for (const job of prePublicationPostCandidates) {
        if (job?.kind !== 'post' || job.state !== 'running' ||
            typeof job.id !== 'string' || !job.id.trim() ||
            actionIntentJobIdSet.has(job.id)) continue;
        if (typeof repository.getPublicActionIntent !== 'function' ||
            typeof repository.getPublicOutcome !== 'function') continue;
        let savedIntent;
        let savedOutcome;
        try {
          savedIntent = await repository.getPublicActionIntent(job.id);
          savedOutcome = await repository.getPublicOutcome(job.id);
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          continue;
        }
        if (savedIntent !== null || savedOutcome !== null) continue;
        const ownedReservations = (inspection.staleRun.pendingReservations ?? [])
          .filter(reservation => reservation?.job_id === job.id);
        if (ownedReservations.some(reservation => reservation.bucket !== 'aiNeurons')) continue;
        let allOwnedReservationsSettled = true;
        for (const reservation of ownedReservations) {
          if (!await settleStaleUsageReservation(reservation, 'stale-post-ai-usage-estimate-unavailable')) {
            allOwnedReservationsSettled = false;
            break;
          }
        }
        if (!allOwnedReservationsSettled) break;
        const held = transitionJob(job, 'held', {
          reason: 'stale-post-draft-abandoned-before-public-action',
          nextAttemptAt: null
        });
        if (await repository.updateJob(held) !== true) {
          throw new Error('stale-post-draft-abandonment-not-confirmed');
        }
        abandonedPrePublicationPosts.push(job.id);
      }

      for (const reservation of inspection.staleRun.pendingReservations) {
        const ownerId = String(reservation.job_id ?? '');
        // Only accounted AI calls can be orphaned without a public action
        // intent. Other resource reservations remain a hard release blocker.
        if (actionIntentJobIdSet.has(ownerId) || !ownerId.startsWith('ai-')) continue;
        if (!await settleStaleUsageReservation(reservation, 'stale-run-usage-estimate-unavailable')) break;
      }

      inspection = await this.inspectRecovery(at);
      if (inspection.action !== 'inspect-stale-run') {
        return {released:false,reason:'stale-run-state-changed-during-recovery',reconciledActions,inspection};
      }
      const released = await repository.releaseStaleLeaseAfterInspection(inspection.runId,at);
      const finalInspection = await this.inspectRecovery(at);
      return {
        ...released,
        reconciledActions,
        heldActions,
        readbackAttemptedJobIds,
        abandonedPrePublicationPosts,
        inspection: finalInspection.staleRun ?? finalInspection
      };
    },
    async run(input = {}) {
      const now = clock.now();
      const runId = input.runId ?? crypto.randomUUID();
      const logicalHeartbeatId = input.logicalHeartbeatId ?? runId;
      const priorReport = await repository.getHeartbeatReport(logicalHeartbeatId);
      const startedAt = priorReport?.startedAt ?? now;
      const scheduledSlot = input.scheduledSlot ?? priorReport?.scheduledSlot ?? null;
      // Seed today's five London-time post slots into the real job queue.
      // Deterministic slot keys make this safe on every wake.
      if (Array.isArray(ideaCards) && ideaCards.length > 0) {
        const liveStartedAt = input.liveStartedAt ?? await ensureLiveStartedAt(repository, now, configuredLiveStartedAt);
        await ensureDailyPostJobs({ repository, at: now, liveStartedAt });
      }
      const listDueJobsAt = (at, limit) => typeof repository.listDueJobs === 'function'
        ? repository.listDueJobs(at, limit)
        : repository.listOpenJobs(limit);
      const initialJobs = await listDueJobsAt(now, maxJobs);
      const scheduledPostRecoveryJobs = [];
      if (typeof repository.listHeldJobs === 'function') {
        const recoverableKinds = new Set(RECOVERABLE_HELD_JOB_KINDS);
        const recoverableReasons = new Set(RECOVERABLE_HELD_JOB_REASONS);
        const held = typeof repository.listRecoverableHeldJobs === 'function'
          ? await repository.listRecoverableHeldJobs(maxJobs, now)
          : await repository.listHeldJobs(maxJobs);
        for (const heldJob of held) {
          if (!recoverableKinds.has(heldJob.kind) || !recoverableReasons.has(heldJob.reason)) continue;
          if (heldJob.nextAttemptAt && Date.parse(heldJob.nextAttemptAt) > Date.parse(now)) continue;
          if (heldJob.kind === 'post' && [
            'ai-post-ai-provider-error', 'ai-post-ai-response-output-limited', 'scheduled-post-slot-expired'
          ].includes(heldJob.reason)) {
            // Keep technical post failures held until the bounded post-recovery
            // gate handles them. Do not relabel them as readback-only work.
            scheduledPostRecoveryJobs.push(heldJob);
            initialJobs.push(heldJob);
            continue;
          }
          if (heldJob.reason === 'public-action-intent-conflict') {
            // Keep the original held state and reason until heartbeat-engine
            // proves the saved intent and uncertain outcome permit readback-only
            // recovery. Requeueing here could erase that gate and draft anew.
            initialJobs.push(heldJob);
            continue;
          }
          const queued = transitionJob(heldJob, 'queued', { reason: 'retrying-readback-only-recovery' });
          if (await repository.updateJob(queued) !== true) throw new Error('held-community-recovery-requeue-not-confirmed');
          initialJobs.push(queued);
        }
      }
      const dueJobs = (items, at) => items.filter((job) =>
        (!job.scheduledAt || Date.parse(job.scheduledAt) <= Date.parse(at)) &&
        (!job.nextAttemptAt || Date.parse(job.nextAttemptAt) <= Date.parse(at))
      );
      const describePending = (items) => items.slice(0, 50).map((job) =>
        `${job.kind} (job ${job.id}) is still waiting to be processed.`
      );
      const resourceSnapshot = (at) => readHeartbeatResourceSnapshot(repository, limits, at);

      const startEvent = {
        id: `${runId}:worker-started`,
        heartbeatId: logicalHeartbeatId,
        at: now,
        type: 'worker-step-started',
        description: 'Rusty started one saved step of this heartbeat.',
        details: { workerRunId: runId, scheduledSlot, wakeSlot: input.wakeSlot ?? null, operationMode: input.operationMode ?? 'unspecified' }
      };
      await saveHeartbeatProgress(repository, {
        heartbeatId: logicalHeartbeatId, startedAt, at: now, status: 'in-progress',
        scheduledSlot, event: startEvent,
        pendingWork: describePending(dueJobs(initialJobs, now))
      });

      const [heartbeatState, jobs] = await Promise.all([
        repository.getHeartbeatState(),
        Promise.resolve(initialJobs)
      ]);
      const leaseMs = input.leaseMs ?? 120_000;
      let result;
      try {
        result = await runHeartbeat({
          ...input,
          runId,
          leaseMs,
          jobs,
          heartbeatState,
          scheduledPostRecoveryJobs
        }, ports);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        const failedAt = clock.now();
        const safeFailure = safeHeartbeatFailureDetails(error);
        const failureEvent = {
          id: `${runId}:error`,
          heartbeatId: logicalHeartbeatId,
          at: failedAt,
          type: 'error-detected',
          description: safeFailure.errorDescription,
          details: { workerRunId: runId, ...safeFailure }
        };
        await saveHeartbeatProgress(repository, {
          heartbeatId: logicalHeartbeatId, startedAt, at: failedAt,
          status: 'failed', scheduledSlot, event: failureEvent,
          pendingWork: describePending(dueJobs(await listDueJobsAt(failedAt, maxJobs), failedAt)),
          problems: [safeFailure.errorDescription],
          resourceUsage: await resourceSnapshot(failedAt)
        });
        throw error;
      }

      const finishedAt = clock.now();
      const notificationSync = result.notificationSync;
      if (notificationSync) {
        const wakeSlot = notificationSync.wakeSlot ?? scheduledSlot;
        // Record every bounded continuation step. A single event per wake hid
        // later page progress and made backlog diagnosis misleading.
        const eventId = `${logicalHeartbeatId}:notification-inbox:${wakeSlot ?? 'unknown'}:${runId}`;
        const existingEvents = typeof repository.listHeartbeatEvents === 'function'
          ? await repository.listHeartbeatEvents(logicalHeartbeatId, 500) : [];
        const notificationDetailsById = new Map((notificationSync.notificationDetails ?? [])
          .filter(item => typeof item?.id === 'string')
          .map(item => [item.id, item]));
        const notificationEvents = [];
        // One durable inbox summary per scheduled wake, even if Cloudflare
        // re-delivers the same wake or a continuation step repeats the read.
        if (!existingEvents.some(event => event.id === eventId)) {
          notificationEvents.push({
            id: eventId,
            heartbeatId: logicalHeartbeatId,
            at: notificationSync.checkedAt ?? finishedAt,
            type: 'notification-inbox-checked',
            description: `Rusty checked Moltbook notifications and saw ${notificationSync.notificationsSeen ?? 0} item(s).`,
            details: {
              wakeSlot: wakeSlot ?? null,
              available: notificationSync.available === true,
              inboxReadFailed: notificationSync.notificationInboxReadFailed === true,
              inboxReadDeferredForBudget: notificationSync.notificationInboxReadDeferredForBudget === true,
              errorCode: notificationSync.errorCode ?? notificationSync.notificationInboxReadErrorCode ?? null,
              errorStatus: notificationSync.errorStatus ?? null,
              failureCategory: notificationSync.failureCategory ?? null,
              errorEndpoint: notificationSync.errorEndpoint ?? null,
              platformError: notificationSync.platformError ?? null,
              platformHint: notificationSync.platformHint ?? null,
              responseBodyKind: notificationSync.responseBodyKind ?? null,
              homeActivityReadStatus: notificationSync.homeActivityReadStatus ?? notificationSync.homeReadStatus ?? 'not-recorded',
              homeActivityPostsAvailable: Number(notificationSync.homeActivityPostsAvailable ?? notificationSync.homeActivityPostsSeen ?? 0),
              homeActivityReadErrorCode: notificationSync.homeActivityReadErrorCode ?? null,
              homeActivityReadErrorStatus: notificationSync.homeActivityReadErrorStatus ?? null,
              homeActivityFailureCategory: notificationSync.homeActivityFailureCategory ?? null,
              homeActivityErrorEndpoint: notificationSync.homeActivityErrorEndpoint ?? null,
              homeActivityPlatformError: notificationSync.homeActivityPlatformError ?? null,
              homeActivityPlatformHint: notificationSync.homeActivityPlatformHint ?? null,
              homeActivityResponseBodyKind: notificationSync.homeActivityResponseBodyKind ?? null,
              unreadCount: notificationSync.unreadNotificationCount ?? null,
              notificationPagesRead: Number(notificationSync.notificationPagesRead ?? 0),
              notificationPagesRemaining: notificationSync.notificationPagesRemaining === true,
              postsAvailableInPage: Number(notificationSync.postsAvailableInPage ?? 0),
              postsSelected: Number(notificationSync.postsSelected ?? 0),
              postsChecked: notificationSync.postsChecked ?? 0,
              postsRemainingInPage: notificationSync.postsRemainingInPage === true,
              commentPagesRemaining: notificationSync.commentPagesRemaining === true,
              paginationCursorUnavailable: notificationSync.paginationCursorUnavailable === true,
              commentsChecked: notificationSync.commentsChecked ?? 0,
              homeActivityCommentsReported: Number(notificationSync.homeActivityCommentsReported ?? 0),
              commentsRecoveredFromHomeActivity: Number(notificationSync.commentsRecoveredFromHomeActivity ?? 0),
              pendingNotificationRecordsLoaded: notificationSync.pendingNotificationRecordsLoaded ?? 0,
              pendingNotificationReplyJobs: notificationSync.pendingNotificationReplyJobs ?? 0,
              outstandingNotificationReplyJobs: notificationSync.outstandingNotificationReplyJobs ?? 0,
              heldNotificationReplyJobs: notificationSync.heldNotificationReplyJobs ?? 0,
              maxPendingNotificationReplyJobs: notificationSync.maxPendingNotificationReplyJobs ?? 0,
              maxOutstandingNotificationReplyJobs: notificationSync.maxOutstandingNotificationReplyJobs ?? 0,
              notificationReplyDraftBudget: notificationSync.notificationReplyDraftBudget ?? 0,
              notificationReplyQueueChecked: notificationSync.notificationReplyQueueChecked === true,
              draftingPausedByBacklog: notificationSync.draftingPausedByBacklog === true,
              draftingPausedByCooldown: notificationSync.draftingPausedByCooldown === true,
              notificationDraftPacingAvailable: notificationSync.notificationDraftPacingAvailable === true,
              notificationDraftPacingSaved: notificationSync.notificationDraftPacingSaved === true,
              notificationDraftCooldownActive: notificationSync.notificationDraftCooldownActive === true,
              notificationDraftCooldownUntil: notificationSync.notificationDraftCooldownUntil ?? null,
              pendingNotificationReadFailed: notificationSync.pendingNotificationReadFailed === true,
              draftAttempts: notificationSync.draftAttempts ?? 0,
              draftLimitReached: notificationSync.draftLimitReached === true,
              replyJobsCreated: notificationSync.replyJobsCreated ?? 0,
              alreadyHandled: notificationSync.alreadyHandled ?? 0,
              noReplyNotificationsSeen: notificationSync.noReplyNotificationsSeen ?? 0,
              noReplyNotificationsRetired: notificationSync.noReplyNotificationsRetired ?? 0,
              notificationsRetiredByCategory: notificationSync.notificationsRetiredByCategory ?? {},
              notificationRetirementFailures: notificationSync.notificationRetirementFailures ?? 0,
              unclassifiedNotificationsHeld: notificationSync.unclassifiedNotificationsHeld ?? 0,
              unclassifiedNotificationTypes: Array.isArray(notificationSync.unclassifiedNotificationTypes)
                ? notificationSync.unclassifiedNotificationTypes : [],
              unclassifiedNotificationTypesOmitted: notificationSync.unclassifiedNotificationTypesOmitted ?? 0,
              pendingWork: Array.isArray(notificationSync.pendingWork) ? notificationSync.pendingWork.length : 0,
              warnings: Array.isArray(notificationSync.warnings) ? notificationSync.warnings.length : 0
            }
          });
        }
        if (notificationSync.notificationInboxReadFailed === true) {
          const id = logicalHeartbeatId + ':notification-inbox:' + (wakeSlot ?? 'unknown') + ':' + runId + ':inbox-unavailable';
          if (!existingEvents.some(event => event.id === id)) {
            notificationEvents.push({
              id,
              heartbeatId: logicalHeartbeatId,
              at: notificationSync.checkedAt ?? finishedAt,
              type: 'notification-inbox-unavailable',
              description: 'The detailed Moltbook notification inbox could not be read; the saved cursor and pending jobs were left untouched.',
              details: {
                wakeSlot: wakeSlot ?? null,
                error: true,
                reason: notificationSync.reason ?? 'notification-inbox-unavailable',
                errorCode: notificationSync.errorCode ?? notificationSync.notificationInboxReadErrorCode ?? null,
                errorStatus: notificationSync.errorStatus ?? null,
                failureCategory: notificationSync.failureCategory ?? null,
                errorEndpoint: notificationSync.errorEndpoint ?? null,
                platformError: notificationSync.platformError ?? null,
                platformHint: notificationSync.platformHint ?? null,
                responseBodyKind: notificationSync.responseBodyKind ?? null,
                homeActivityReadStatus: notificationSync.homeActivityReadStatus ?? notificationSync.homeReadStatus ?? 'not-recorded',
                recoveredByHome: notificationSync.homeActivityReadStatus === 'available' || notificationSync.homeReadStatus === 'available',
                retryable: true,
                affectedTask: 'notification inbox'
              }
            });
          }
        }
        for (const notificationId of notificationSync.notificationIds ?? []) {
          const id = `${logicalHeartbeatId}:notification-seen:${notificationId}`;
          if (existingEvents.some(event => event.id === id)) continue;
          const detail = notificationDetailsById.get(notificationId) ?? {};
          notificationEvents.push({
            id,
            heartbeatId: logicalHeartbeatId,
            at: notificationSync.checkedAt ?? finishedAt,
            type: 'notification-seen',
            description: 'Rusty saved a new public notification from a comment on one of his posts.',
            details: {
              notificationId,
              wakeSlot: wakeSlot ?? null,
              workerRunId: runId,
              ...(typeof detail.category === 'string' ? { category: detail.category } : {}),
              ...(typeof detail.eventType === 'string' ? { eventType: detail.eventType } : {}),
              ...(typeof detail.authorName === 'string' ? { authorName: detail.authorName } : {}),
              ...(detail.authorId !== null && detail.authorId !== undefined ? { actorId: String(detail.authorId) } : {}),
              ...(typeof detail.receivedAt === 'string' ? { receivedAt: detail.receivedAt } : {}),
              ...(typeof detail.postId === 'string' ? { postId: detail.postId } : {}),
              ...(typeof detail.commentId === 'string' ? { commentId: detail.commentId } : {}),
              ...(typeof detail.parentCommentId === 'string' ? { parentCommentId: detail.parentCommentId } : {}),
              ...(typeof detail.content === 'string' ? { content: detail.content } : {})
            }
          });
        }
        for (const retired of notificationSync.retiredNotificationDetails ?? []) {
          const id = `${eventId}:retired:${retired.id}`;
          if (existingEvents.some(event => event.id === id)) continue;
          notificationEvents.push({
            id,
            heartbeatId: logicalHeartbeatId,
            at: notificationSync.checkedAt ?? finishedAt,
            type: 'notification-retired',
            description: retired.reason ?? 'Rusty read and retired a notification because no reply was needed.',
            details: {
              notificationId: retired.id,
              category: retired.category ?? 'no-reply-needed',
              eventType: retired.eventType ?? null,
              ...(typeof retired.authorName === 'string' ? { authorName: retired.authorName } : {}),
              ...(retired.authorId !== null && retired.authorId !== undefined ? { actorId: String(retired.authorId) } : {}),
              ...(typeof retired.receivedAt === 'string' ? { receivedAt: retired.receivedAt } : {}),
              ...(typeof retired.postId === 'string' ? { postId: retired.postId } : {}),
              ...(typeof retired.commentId === 'string' ? { commentId: retired.commentId } : {}),
              ...(typeof retired.content === 'string' ? { content: retired.content } : {}),
              reason: retired.reason ?? 'No reply was needed.',
              wakeSlot: wakeSlot ?? null,
              workerRunId: runId
            }
          });
        }
        for (const [index, warning] of (notificationSync.warnings ?? []).entries()) {
          const id = `${eventId}:warning:${index + 1}`;
          if (existingEvents.some(event => event.id === id)) continue;
          notificationEvents.push({
            id,
            heartbeatId: logicalHeartbeatId,
            at: notificationSync.checkedAt ?? finishedAt,
            type: 'research-warning',
            description: `Notification check warning: ${warning}`,
            details: { warning: true, wakeSlot: wakeSlot ?? null }
          });
        }
        if (notificationEvents.length) {
          if (typeof repository.recordHeartbeatEvents === 'function') {
            await repository.recordHeartbeatEvents(notificationEvents);
          } else {
            for (const event of notificationEvents) await repository.recordHeartbeatEvent(event);
          }
        }
      }

      if (result.job?.kind === 'notification-reply' &&
          result.resolution?.state === 'visible' &&
          typeof result.job.payload?.notificationId === 'string') {
        const notificationId = result.job.payload.notificationId;
        const acknowledged = await repository.acknowledgeNotification(
          notificationId, result.job.id, finishedAt
        );
        await repository.recordHeartbeatEvent({
          id: `${runId}:notification-acknowledged`,
          heartbeatId: logicalHeartbeatId,
          at: finishedAt,
          type: 'notification-acknowledged',
          description: 'Rusty confirmed his public reply and marked the notification handled in his saved records.',
          details: {
            workerRunId: runId,
            notificationId,
            replyJobId: result.job.id,
            acknowledgedAt: acknowledged.acknowledgedAt
          }
        });
        await repository.recordHeartbeatEvent({
          id: `${runId}:notification-reply-confirmed`,
          heartbeatId: logicalHeartbeatId,
          at: finishedAt,
          type: 'notification-reply-confirmed',
          description: 'Rusty sent a reply to the notification and confirmed it appeared on Moltbook.',
          details: { workerRunId: runId, notificationId, replyJobId: result.job.id }
        });
      }

      const workerDescription = result.status === 'idle'
        ? 'Rusty checked the queue and found no due work waiting.'
        : result.status === 'processed'
          ? 'Rusty completed one saved step of the heartbeat.'
          : result.status === 'partial'
            ? `Rusty held this step because ${result.reason ?? 'a required check was not completed'}.`
            : result.status === 'held'
              ? `Rusty safely held this step because ${result.reason ?? 'something needs checking'}.`
              : result.status === 'skipped'
                ? `Rusty did not start this step because ${result.reason ?? 'another step is active'}.`
                : `Rusty saved this step with the result: ${result.status}.`;
      const scheduledPostQaErrors = result.job?.kind === 'post'
        ? (Array.isArray(result.validationErrors) ? result.validationErrors
          : Array.isArray(result.job.payload?.postDraftQaFeedback?.errors) ? result.job.payload.postDraftQaFeedback.errors : [])
        : [];
      const scheduledPostQaFailures = Object.fromEntries([...new Set(scheduledPostQaErrors
        .filter(value => typeof value === 'string' && /^[a-z0-9-]{1,80}$/u.test(value)))].map(value => [value, 1]));
      const scheduledPostReview = result.job?.kind === 'post'
        ? (result.editorialReview ?? result.job.payload?.postDraftEditorialReview ?? null)
        : null;
      const scheduledPostModel = result.job?.kind === 'post'
        ? (result.responseDiagnostics?.providerModel ?? result.job.payload?.postDraftModel ?? null)
        : null;
      const scheduledPostScores = scheduledPostReview?.scores && typeof scheduledPostReview.scores === 'object'
        ? Object.fromEntries(['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge']
          .filter(key => Number.isFinite(scheduledPostReview.scores[key]))
          .map(key => [key, scheduledPostReview.scores[key]]))
        : null;
      const scheduledPostFailedCategories = Array.isArray(scheduledPostReview?.failedCategories)
        ? Object.fromEntries([...new Set(scheduledPostReview.failedCategories
          .filter(value => typeof value === 'string' && /^[a-zA-Z][a-zA-Z0-9-]{0,39}$/u.test(value))
          .map(value => value.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase())))].map(value => [value, 1]))
        : {};
      const stepEvent = {
        id: `${runId}:worker-finished`,
        heartbeatId: logicalHeartbeatId,
        at: finishedAt,
        type: result.status === 'failed' ? 'error-detected' : 'worker-step-finished',
        description: workerDescription,
        details: {
          workerRunId: runId, wakeSlot: input.wakeSlot ?? null, status: result.status,
          reason: result.reason ?? result.job?.reason ?? null, jobId: result.job?.id ?? result.jobId ?? null,
          ...(result.job?.kind ? { actionKind: result.job.kind } : {}),
          ...(typeof result.publicReadback === 'string' ? {
            publicReadbackStatus: result.publicReadback,
            publicReadbackVisible: ['visible', 'visible-unverified'].includes(result.publicReadback)
          } : {}),
          ...(result.resolution?.state ? { resolutionState: result.resolution.state } : {}),
          ...(result.resolution?.reason ? { resolutionReason: String(result.resolution.reason).slice(0, 80) } : {}),
          ...(result.notificationSync && typeof result.notificationSync === 'object' ? {
            notificationContinuity: {
              pendingWorkCount: Number.isSafeInteger(result.notificationSync.pendingWorkCount) &&
                result.notificationSync.pendingWorkCount >= 0 ? result.notificationSync.pendingWorkCount
                  : Array.isArray(result.notificationSync.pendingWork) ? result.notificationSync.pendingWork.length : null,
              postsRemainingInPage: typeof result.notificationSync.postsRemainingInPage === 'boolean'
                ? result.notificationSync.postsRemainingInPage : null,
              pageCursorPersisted: typeof result.notificationSync.notificationPageCursorPersisted === 'boolean'
                ? result.notificationSync.notificationPageCursorPersisted : null,
              pageCursorAdvanced: typeof result.notificationSync.notificationPageCursorAdvanced === 'boolean'
                ? result.notificationSync.notificationPageCursorAdvanced : null,
              pageCursorHasMore: typeof result.notificationSync.notificationPageCursorHasMore === 'boolean'
                ? result.notificationSync.notificationPageCursorHasMore : null,
              durableBacklogAvailable: typeof result.notificationSync.durableBacklogAvailable === 'boolean'
                ? result.notificationSync.durableBacklogAvailable : null,
              inboxReadFailed: typeof result.notificationSync.notificationInboxReadFailed === 'boolean'
                ? result.notificationSync.notificationInboxReadFailed : null,
              inboxReadDeferredForBudget: typeof result.notificationSync.notificationInboxReadDeferredForBudget === 'boolean'
                ? result.notificationSync.notificationInboxReadDeferredForBudget : null,
              errorCode: result.notificationSync.errorCode ?? null,
              errorStatus: result.notificationSync.errorStatus ?? null,
              failureCategory: result.notificationSync.failureCategory ?? null,
              errorEndpoint: result.notificationSync.errorEndpoint ?? null,
              platformError: result.notificationSync.platformError ?? null,
              platformHint: result.notificationSync.platformHint ?? null,
              homeActivityReadStatus: result.notificationSync.homeActivityReadStatus ?? null,
              homeActivityReadErrorCode: result.notificationSync.homeActivityReadErrorCode ?? null,
              homeActivityReadErrorStatus: result.notificationSync.homeActivityReadErrorStatus ?? null,
              homeActivityReadFailureCategory: result.notificationSync.homeActivityReadFailureCategory ?? null,
              homeActivityReadErrorEndpoint: result.notificationSync.homeActivityReadErrorEndpoint ?? null,
              homeActivityReadPlatformError: result.notificationSync.homeActivityReadPlatformError ?? null,
              homeActivityReadPlatformHint: result.notificationSync.homeActivityReadPlatformHint ?? null,
              pendingNotificationRecordsLoaded: result.notificationSync.pendingNotificationRecordsLoaded ?? null,
              pendingNotificationReplyJobs: result.notificationSync.pendingNotificationReplyJobs ?? null,
              notificationPageCursorPersisted: result.notificationSync.notificationPageCursorPersisted ?? null,
              notificationPageCursorAdvanced: result.notificationSync.notificationPageCursorAdvanced ?? null,
              notificationPageCursorHasMore: result.notificationSync.notificationPageCursorHasMore ?? null,
              postScanBlocked: typeof result.notificationSync.postScanBlocked === 'boolean'
                ? result.notificationSync.postScanBlocked : null,
              postScanDeferredForBudget: typeof result.notificationSync.postScanDeferredForBudget === 'boolean'
                ? result.notificationSync.postScanDeferredForBudget : null
            }
          } : {}),
          ...(safeStepBudgetDiagnostic(result.resourceBudgetDiagnostics)
            ? { internalActionBudget: safeStepBudgetDiagnostic(result.resourceBudgetDiagnostics) } : {}),
          ...(safeStepBudgetDiagnostic(result.notificationReplyBudgetDiagnostics)
            ? { notificationReplyBudget: safeStepBudgetDiagnostic(result.notificationReplyBudgetDiagnostics) } : {}),
          ...(Object.keys(scheduledPostQaFailures).length ? { scheduledPostQaFailures } : {}),
          ...(Object.keys(scheduledPostFailedCategories).length ? { scheduledPostFailedCategories } : {}),
          ...(scheduledPostScores ? { scheduledPostEditorialScores: scheduledPostScores } : {}),
          ...(typeof scheduledPostModel === 'string' && /^@cf\/[a-z0-9._/-]{1,120}$/iu.test(scheduledPostModel)
            ? { scheduledPostModel, scheduledPostModelSource: result.responseDiagnostics?.providerModel
              ? 'workers-ai-resolved-model' : result.job.payload?.postDraftModelSource ?? null }
            : {})
        }
      };
      await repository.recordHeartbeatEvent(stepEvent);

      if (result.job && result.resolution) {
        const confirmed = result.resolution?.state === 'visible';
        const verificationRequiredForAction = ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']
          .includes(result.job.kind);
        const visibleUnverified = result.publicReadback === 'visible-unverified' &&
          verificationRequiredForAction && result.publicVerificationStatus !== 'verified';
        const actionName = ({
          post: 'post',
          'ordinary-comment': 'comment',
          'notification-reply': 'notification reply',
          'follow-agent': 'follow',
          'thread-participation': 'discussion reply'
        })[result.job.kind] ?? 'public action';
        // A single Workflow run may complete multiple durable jobs; key each event by its job so same-job retries remain idempotent.
        const actionEvent = {
          id: `${runId}:public-action:${result.job.id}`,
          heartbeatId: logicalHeartbeatId,
          at: finishedAt,
          type: confirmed ? 'public-action-confirmed'
            : result.resolution?.state === 'uncertain' || result.job.state === 'held'
              ? 'public-action-held' : 'public-action-attempted',
          description: publicActionDescription({
            confirmed, visibleUnverified, actionName, publicWrites: result.publicWrites,
            job: result.job, resolution: result.resolution
          }),
          details: {
            workerRunId: runId, wakeSlot: input.wakeSlot ?? null, actionId: result.job.id, jobId: result.job.id,
            actionKind: result.job.kind,
            ...(result.job.kind === 'notification-reply' && typeof result.job.payload?.notificationId === 'string'
              ? { notificationId: result.job.payload.notificationId } : {}),
            attempted: Number(result.publicWrites ?? 0) > 0 || confirmed, confirmed,
            visible: ['visible', 'visible-unverified'].includes(result.publicReadback),
            resolution: result.resolution?.state ?? 'unknown',
            ...(typeof result.job?.reason === 'string' ? { holdReason: result.job.reason } : {}),
            ...(typeof result.resolution?.reason === 'string' ? { resolutionReason: result.resolution.reason } : {}),
            ...(Number.isInteger(result.platformRejectionStatus)
              ? { platformRejectionStatus: result.platformRejectionStatus } : {}),
            ...(typeof result.platformRejectionReason === 'string' && result.platformRejectionReason
              ? { platformRejectionReason: result.platformRejectionReason } : {}),
            ...(typeof result.verificationRequired === 'boolean'
              ? { verificationRequired: result.verificationRequired || visibleUnverified } : {}),
            ...(typeof result.verificationStatus === 'string' ? { verificationStatus: result.verificationStatus } : {}),
            ...(typeof (result.publicVerificationStatus ?? result.publicReadbackEvidence?.verificationStatus) === 'string'
              ? { publicVerificationStatus: result.publicVerificationStatus ?? result.publicReadbackEvidence.verificationStatus } : {}),
            ...(typeof result.publicReadbackEvidence?.renderedVerificationStatus === 'string'
              ? { renderedVerificationStatus: result.publicReadbackEvidence.renderedVerificationStatus } : {}),
            ...(typeof result.publicReadbackEvidence?.remoteId === 'string'
              ? { remoteId: result.publicReadbackEvidence.remoteId } : {}),
            ...(typeof result.publicReadbackEvidence?.threadListed === 'boolean'
              ? { threadListed: result.publicReadbackEvidence.threadListed } : {}),
            ...(typeof result.publicReadbackEvidence?.profileListed === 'boolean'
              ? { profileListed: result.publicReadbackEvidence.profileListed } : {}),
            ...(typeof result.publicReadbackEvidence?.renderedListed === 'boolean'
              ? { renderedListed: result.publicReadbackEvidence.renderedListed } : {}),
            ...(typeof result.publicReadbackEvidence?.parentRelationConfirmed === 'boolean'
              ? { parentRelationConfirmed: result.publicReadbackEvidence.parentRelationConfirmed } : {}),
            ...(typeof result.publicReadbackEvidence?.readbackSource === 'string'
              ? { readbackSource: result.publicReadbackEvidence.readbackSource } : {}),
            ...(typeof result.publicReadbackEvidence?.profileReadbackSource === 'string'
              ? { profileReadbackSource: result.publicReadbackEvidence.profileReadbackSource } : {}),
            ...(result.publicReadbackEvidence?.renderedBadgeEvidence &&
              typeof result.publicReadbackEvidence.renderedBadgeEvidence === 'object'
              ? { renderedBadgeEvidence: result.publicReadbackEvidence.renderedBadgeEvidence } : {}),
            ...(['visible', 'visible-unverified'].includes(result.publicReadback)
              ? { publicReadbackVisible: true } : {}),
            ...(typeof result.publicReadback === 'string' ? { publicReadbackStatus: result.publicReadback } : {}),
            ...(typeof result.publicReadbackEvidence?.readbackSource === 'string'
              ? { publicReadbackSource: result.publicReadbackEvidence.readbackSource } : {}),
            ...(typeof result.verificationReason === 'string' ? { verificationReason: result.verificationReason } : {}),
            ...(Number.isInteger(result.verificationAttemptCount)
              ? { verificationAttemptCount: result.verificationAttemptCount } : {}),
            ...(typeof result.answerSubmissionAttempted === 'boolean'
              ? { answerSubmissionAttempted: result.answerSubmissionAttempted } : {})
          }
        };
        await repository.recordHeartbeatEvent(actionEvent);
      }

      const remainingJobs = dueJobs(await listDueJobsAt(finishedAt, maxJobs), finishedAt);
      const resources = await resourceSnapshot(finishedAt);
      let communityBudgetSnapshot = null;
      try {
        communityBudgetSnapshot = await communityActionBudgetRepository.getCommunityActionBudgetSnapshot(finishedAt);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        communityBudgetSnapshot = null;
      }
      const activityCounter = (snapshot, fallbackLimit, { settledIsVisible = false } = {}) => {
        if (!snapshot || typeof snapshot !== 'object') return null;
        const used = Number(snapshot.used ?? snapshot.committed);
        const limit = Number(snapshot.dailyLimit ?? snapshot.workingLimit ?? fallbackLimit);
        const pending = Number(snapshot.pending ?? snapshot.reserved ?? 0);
        const uncertain = Number(snapshot.uncertain ?? 0);
        const committed = Number(snapshot.committed ?? (used + pending + uncertain));
        const publiclyVisible = Number(snapshot.publiclyVisible ??
          (settledIsVisible ? used : 0));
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
      };
      const utcDay = finishedAt.slice(0, 10);
      const postCountUnavailable = heartbeatState.postCountReadbackStatusByUtcDate?.[utcDay] === 'unavailable';
      const postCount = Number(heartbeatState.postCountByUtcDate?.[utcDay] ?? 0);
      const joinedDiscussionSnapshot = communityBudgetSnapshot?.buckets?.ordinary_comment;
      const dailyActivity = {
        originalPosts: postCountUnavailable
          ? { used: null, limit: 5, remaining: null, status: 'unavailable' }
          : { used: Number.isFinite(postCount) && postCount >= 0 ? postCount : 0, limit: 5 },
        communityComments: activityCounter(resources.ordinaryComments, 50),
        joinedDiscussionComments: activityCounter(joinedDiscussionSnapshot, 50, { settledIsVisible: true }),
        notificationReplies: activityCounter(resources.notificationReplies, 50),
        combinedCommentReplies: (() => {
          const shared = activityCounter(resources.commentReplyAttempts, 50);
          const joined = activityCounter(joinedDiscussionSnapshot, 50, { settledIsVisible: true });
          if (!shared || !joined) return null;
          const committed = shared.committed + joined.committed;
          return {
            used: shared.used + joined.used,
            limit: shared.limit,
            remaining: Math.max(0, shared.limit - committed),
            publiclyVisible: shared.publiclyVisible + joined.publiclyVisible,
            unverified: shared.unverified + joined.unverified,
            heldOrInvisible: shared.heldOrInvisible + joined.heldOrInvisible
          };
        })()
      };
      const exhaustedBuckets = Object.entries(resources)
        .filter(([, item]) => item?.status === 'exhausted')
        .map(([bucket]) => bucket);
      let reportStatus = 'in-progress';
      // The live production runtime has communityActions only when public writes are enabled.
      // Isolated/offline tests cannot publish and must not be treated as production heartbeats.
      const publicActionUnconfirmed = result.publicWrites > 0 && result.resolution?.state !== 'visible';
      if (result.status === 'failed') reportStatus = 'failed';
      else if (result.status === 'held' || publicActionUnconfirmed || result.job?.state === 'held') reportStatus = 'completed-with-holds';
      else if (result.status === 'partial') reportStatus = 'completed-with-holds';
      else if (['deferred', 'safe-work-pending'].includes(result.status)) {
        reportStatus = 'completed-with-holds';
      } else if (remainingJobs.length === 0 && ['processed', 'idle'].includes(result.status)) {
        reportStatus = 'completed';
      } else if (input.logicalHeartbeatComplete === true && remainingJobs.length === 0) {
        reportStatus = 'completed';
      }
      const problems = [...(notificationSync?.warnings ?? [])];
      if (exhaustedBuckets.length) {
        problems.push(
          `Daily working limit reached for ${exhaustedBuckets.join(', ')}; only work requiring those resources is held until the UTC reset. Other work remains eligible.`
        );
      }
      if (result.profileCheck?.available === false) {
        problems.push(`Public profile check unavailable (${result.profileCheck.reason ?? 'unknown'}); public posts and comments were not blocked.`);
      }
      if (typeof result.platformRejectionReason === 'string' && result.platformRejectionReason) {
        const code = Number.isInteger(result.platformRejectionStatus)
          ? 'HTTP ' + result.platformRejectionStatus : 'HTTP status not recorded';
        problems.push('Moltbook rejected the ' + (result.job?.kind ?? 'public action') +
          ' (' + code + '): ' + result.platformRejectionReason);
      }
      const issueReason = result.reason ?? result.resolution?.reason;
      if (issueReason && ['held', 'partial', 'failed'].includes(result.status) ||
          (publicActionUnconfirmed && issueReason)) problems.push(issueReason);
      const finalEvent = {
        id: `${runId}:report-updated`,
        heartbeatId: logicalHeartbeatId,
        at: finishedAt,
        type: 'heartbeat-report-updated',
        description: `The saved report was updated. Current result: ${reportStatus}.`,
        details: { workerRunId: runId, wakeSlot: input.wakeSlot ?? null, reportStatus }
      };
      const saved = await saveHeartbeatProgress(repository, {
        heartbeatId: logicalHeartbeatId, startedAt, at: finishedAt,
        status: reportStatus, scheduledSlot, event: finalEvent,
        pendingWork: describePending(remainingJobs), problems,
        resourceUsage: resources,
        dailyActivity,
        evidence: { lastWorkerRunId: runId, lastWorkerResult: result.status }
      });
      return {
        ...result,
        logicalHeartbeatId,
        heartbeatReport: {
          id: logicalHeartbeatId,
          status: reportStatus,
          outcome: saved.report.outcome,
          finishedAt: reportStatus === 'completed' || reportStatus === 'completed-with-holds'
            ? finishedAt : null,
          statusText: saved.report.statusText,
          text: saved.text
        }
      };
    },
    async runScheduledStep(input = {}) {
      // Recover an expired Worker lease before the scheduler tries to acquire
      // another one. A stale lease must not strand every future Cron wake.
      let staleRunRecovery = null;
      try {
        staleRunRecovery = await this.recoverStaleRun(clock.now());
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) return d1OfflineResult(error, clock.now());
        staleRunRecovery = {
          released: false,
          reason: 'stale-run-recovery-failed',
          errorName: error?.name ?? 'Error'
        };
      }
      // Never try to acquire a new heartbeat lease while the previous stale
      // run still has unresolved actions or recovery itself failed. The next
      // natural Cron wake continues the bounded readback batch; attempting a
      // new logical heartbeat here only collides with the still-active lease.
      if (staleRunRecovery?.released === false &&
          staleRunRecovery.reason !== 'stale-run-not-ready-for-inspection') {
        return {
          status: 'safe-work-pending',
          ran: false,
          finished: false,
          reason: 'stale-run-recovery-incomplete',
          detail: 'The prior heartbeat still has unresolved work; no new heartbeat was started.',
          staleRunRecovery,
          publicWrites: 0,
          ordinaryCommentsSent: 0
        };
      }
      // Save the first-run marker before the schedule controller writes its
      // own operation-mode version, avoiding a version race during the step.
      let liveStartedAt;
      try {
        liveStartedAt = await ensureLiveStartedAt(repository, clock.now(), configuredLiveStartedAt);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) return d1OfflineResult(error, clock.now(), staleRunRecovery);
        throw error;
      }
      const result = await runScheduledHeartbeatStep({
        repository,
        at: clock.now(),
        wakeAt: Number.isFinite(input.scheduledTime) ? new Date(input.scheduledTime).toISOString() : clock.now(),
        runId: input.runId ?? null,
        runStep: (step) => this.run({
          ...input, ...step, liveStartedAt,
          skipReadbackRecoveryJobIds: staleRunRecovery?.readbackAttemptedJobIds ?? []
        })
      });
      return staleRunRecovery?.released === true || staleRunRecovery?.reason !== 'stale-run-not-ready-for-inspection'
        ? { ...result, staleRunRecovery }
        : result;
    },
    async getHeartbeatReport(heartbeatId) {
      const report = await repository.getHeartbeatReport(heartbeatId);
      if (!report) return null;
      return {
        report,
        events: await repository.listHeartbeatEvents(heartbeatId, 500)
      };
    },
    async listHeartbeatReports(limit = 100) {
      return repository.listHeartbeatReports(limit);
    }
  });
}
