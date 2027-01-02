import {
  completeHeartbeatAfterResearch,
  persistPublicActionOutcomeWorkUnit,
  reconcileUncertainPublicAction,
  runHeartbeat,
  settlePublicActionUsageWorkUnit,
  submitPublicActionWorkUnit
} from '../application/heartbeat-engine.js';
import { createPublicActionSubmissionReceipt } from '../domain/public-action-submission.js';
import { isD1DailyResourceLimitError } from '../persistence/d1-resource-errors.js';
import { transitionJob } from '../domain/jobs.js';
import { resolvePublicAction } from '../domain/public-actions.js';
import { nextProfileCommentWake } from '../domain/profile-comment-pacing.js';
import { recordCommentActionAttempt } from '../domain/comment-heartbeat-limit.js';
import { mergeWorkflowPublicActionHeartbeatState } from '../domain/workflow-heartbeat-state.js';
import { createRustyWorkerRuntime } from './runtime-factory.js';
import {
  advanceHeartbeatWorkflowEnvelope,
  createHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepName,
  getHeartbeatWorkflowStepOptions,
  HEARTBEAT_WORKFLOW_LIMITS,
  validateHeartbeatWorkflowEnvelope
} from './workflow-envelope.js';

const MAX_HEARTBEAT_MS = 30 * 60_000;

// A fresh comment can consume at most four immediate-readback requests with
// the configured production identity: exact thread lookup, propagation
// recheck, profile-comments fallback and public post-page fallback. Never
// authorise a new POST unless that full bounded path remains available.
const MINIMUM_IMMEDIATE_PUBLIC_READBACK_REQUESTS = 4;

export async function checkIdleNaturalSlotProfile(runtime, current, now, existingSummary = null) {
  if (existingSummary && typeof existingSummary.available === 'boolean' &&
      existingSummary.wakeSlot === current.scheduledAt) {
    return existingSummary;
  }
  let profileCheck;
  try {
    if (typeof runtime.ports?.platform?.checkPublicProfile !== 'function') {
      throw new TypeError('public profile check port is unavailable');
    }
    profileCheck = await runtime.ports.platform.checkPublicProfile();
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    profileCheck = {
      available: false,
      reason: 'public-profile-check-failed',
      errorCode: error?.code ?? error?.name ?? 'unknown'
    };
  }
  const summary = Object.freeze({
    available: profileCheck?.available === true,
    reason: profileCheck?.available === true
      ? null : profileCheck?.reason ?? 'public-profile-unavailable',
    errorCode: profileCheck?.available === true
      ? null : profileCheck?.errorCode ?? null,
    accountState: profileCheck?.accountState ?? 'unknown',
    profileName: profileCheck?.profile?.name ?? null,
    wakeSlot: current.scheduledAt,
    checkedAt: now
  });
  if (typeof runtime.ports?.storage?.recordHeartbeatEvent === 'function') {
    await runtime.ports.storage.recordHeartbeatEvent({
      id: current.heartbeatId + ':profile-check',
      heartbeatId: current.heartbeatId,
      at: now,
      type: summary.available ? 'profile-check-completed' : 'profile-check-unavailable',
      description: summary.available
        ? 'Rusty checked his public Moltbook profile; exact individual-item readback separately confirms owner visibility.'
        : 'Rusty could not confirm his public profile, but the idle heartbeat continued without a public action.',
      details: {
        workerRunId: current.heartbeatId,
        wakeSlot: current.scheduledAt,
        profileName: summary.profileName,
        available: summary.available,
        reason: summary.reason,
        errorCode: summary.errorCode
      }
    });
  }
  return summary;
}

function hasMinimumImmediatePublicReadbackCapacity(snapshot) {
  const lane = snapshot?.lanes?.['authoritative-readback'];
  return lane?.name === 'authoritative-readback' &&
    Number.isInteger(lane.limit) &&
    Number.isInteger(lane.used) &&
    Number.isInteger(lane.remaining) &&
    lane.remaining === lane.limit - lane.used &&
    lane.remaining >= MINIMUM_IMMEDIATE_PUBLIC_READBACK_REQUESTS;
}

function nextNaturalHeartbeatAt(value) {
  const date = new Date(Date.parse(value));
  const minute = date.getUTCMinutes();
  if (minute < 15) date.setUTCMinutes(15, 0, 0);
  else if (minute < 45) date.setUTCMinutes(45, 0, 0);
  else date.setUTCHours(date.getUTCHours() + 1, 15, 0, 0);
  return date.toISOString();
}
// Keep supported public-action kinds on the durable Workflow path.
// Profile B is restricted to public comments and replies; posts and follows remain Profile A only.
const PROFILE_B_COMMENT_KINDS = new Set(['ordinary-comment', 'notification-reply', 'thread-participation']);
const PUBLIC_ACTION_KINDS = new Set([
  'post',
  'ordinary-comment',
  'notification-reply',
  'thread-participation',
  'follow-agent'
]);

function consumeWorkflowRequestLane(snapshot, previousSnapshot, laneName, amount = 1) {
  if (!snapshot?.lanes || !previousSnapshot?.lanes ||
      snapshot.scopeId !== previousSnapshot.scopeId ||
      snapshot.workProfile !== previousSnapshot.workProfile ||
      !Number.isInteger(amount) || amount < 1) {
    throw new TypeError('Workflow request-budget snapshot is incompatible');
  }
  const lanes = {};
  for (const [name, lane] of Object.entries(snapshot.lanes)) {
    const previousLane = previousSnapshot.lanes[name];
    if (!previousLane || lane.limit !== previousLane.limit) {
      throw new TypeError('Workflow request-budget lane is unavailable: ' + name);
    }
    const used = Math.max(lane.used, previousLane.used);
    if (used > lane.limit) {
      throw new RangeError('Workflow request-budget lane is exhausted: ' + name);
    }
    lanes[name] = { ...lane, used, remaining: lane.limit - used };
  }
  const target = lanes[laneName];
  if (!target) throw new TypeError('Workflow request-budget lane is unavailable: ' + laneName);
  const previousUsed = previousSnapshot.lanes[laneName].used;
  const alreadyConsumed = Math.max(0, target.used - previousUsed);
  const additional = Math.max(0, amount - alreadyConsumed);
  if (target.used + additional > target.limit) {
    throw new RangeError('Workflow request-budget lane is exhausted: ' + laneName);
  }
  if (additional > 0) {
    const used = target.used + additional;
    lanes[laneName] = { ...target, used, remaining: target.limit - used };
  }
  return Object.freeze({
    ...snapshot,
    lanes: Object.freeze(Object.fromEntries(
      Object.entries(lanes).map(([name, lane]) => [name, Object.freeze(lane)])
    ))
  });
}

function validNow(value) {
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  if (!Number.isFinite(time)) throw new TypeError('public-action Workflow requires a valid current timestamp');
  return new Date(time).toISOString();
}

function safeJob(job) {
  if (!job || typeof job.id !== 'string' || typeof job.kind !== 'string') return null;
  return Object.freeze({
    id: job.id,
    kind: job.kind,
    state: typeof job.state === 'string' ? job.state : 'unknown',
    reason: typeof job.reason === 'string' ? job.reason.slice(0, 160) : null,
    nextAttemptAt: typeof job.nextAttemptAt === 'string' ? job.nextAttemptAt : null
  });
}

function runtimeFor(runtimeFactory, env, envelope) {
  const runtime = runtimeFactory(env, {
    workProfile: envelope.workProfile,
    budgetScopeId: envelope.scopeId,
    subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
  });
  if (!runtime?.repository || !runtime?.ports ||
      typeof runtime.ports.clock?.now !== 'function' ||
      typeof runtime.repository.getHeartbeatState !== 'function') {
    throw new TypeError('public-action Workflow runtime is missing heartbeat repository support');
  }
  return runtime;
}

const PENDING_VISIBLE_UNVERIFIED_READBACK_COOLDOWN_MS = 30 * 60_000;

function isSafelyIsolatedQuarantinedPost(pending) {
  const receipt = pending?.submission?.receipt;
  const submissionResult = receipt?.submissionResult;
  const evidence = pending?.outcome?.publicReadbackEvidence;
  const submissionEvidence = pending?.outcome?.submissionEvidence;
  const remoteId = submissionResult?.remoteId;
  const actionId = pending?.submission?.actionId;
  const idempotencyKey = pending?.submission?.idempotencyKey;
  return typeof actionId === 'string' && actionId.trim() &&
    pending?.submission?.jobId === actionId &&
    pending?.intent?.id === actionId &&
    pending?.job?.id === actionId &&
    typeof idempotencyKey === 'string' && idempotencyKey.trim() &&
    pending?.intent?.idempotencyKey === idempotencyKey &&
    pending?.job?.idempotencyKey === idempotencyKey &&
    pending?.submission?.state === 'receipt-saved' &&
    pending?.intent?.kind === 'post' &&
    pending?.job?.kind === 'post' &&
    receipt?.transportOutcome === 'accepted' &&
    submissionResult?.remoteKind === 'post' &&
    submissionResult?.verificationStatus === 'quarantined' &&
    submissionResult?.verificationReason === 'force-direction-ambiguous' &&
    submissionResult?.answerSubmissionAttempted === false &&
    pending?.outcome?.transportOutcome === 'accepted' &&
    pending?.outcome?.publicReadback === 'visible-unverified' &&
    pending?.outcome?.resolution?.state === 'uncertain' &&
    pending?.outcome?.resolution?.reason === 'post-visible-verification-pending' &&
    evidence?.available === true &&
    evidence?.visible === true &&
    typeof remoteId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(remoteId) &&
    evidence.remoteId === remoteId &&
    Number.isFinite(Date.parse(evidence.readbackAt ?? '')) &&
    submissionEvidence?.remoteId === remoteId &&
    submissionEvidence?.verificationStatus === 'quarantined' &&
    submissionEvidence?.verificationReason === 'force-direction-ambiguous' &&
    submissionEvidence?.verificationAnswerWasSubmitted === false;
}

function hasSafeAcceptedCommentIdentity(pending, remoteId) {
  const submission = pending?.submission;
  const outcome = pending?.outcome;
  const submissionEvidence = outcome?.submissionEvidence;
  const actionId = submission?.actionId;
  const idempotencyKey = submission?.idempotencyKey;
  const kind = pending?.intent?.kind;
  return typeof actionId === 'string' && actionId.trim() &&
    submission?.jobId === actionId &&
    pending?.intent?.id === actionId &&
    pending?.job?.id === actionId &&
    typeof idempotencyKey === 'string' && idempotencyKey.trim() &&
    pending?.intent?.idempotencyKey === idempotencyKey &&
    pending?.job?.idempotencyKey === idempotencyKey &&
    submission?.state === 'receipt-saved' &&
    submission?.receipt?.transportOutcome === 'accepted' &&
    ['ordinary-comment', 'notification-reply', 'thread-participation'].includes(kind) &&
    pending?.intent?.kind === kind &&
    pending?.job?.kind === kind &&
    outcome?.transportOutcome === 'accepted' &&
    typeof remoteId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(remoteId) &&
    submissionEvidence?.remoteId === remoteId &&
    (typeof submission?.usageReservationId !== 'string' ||
      typeof submissionEvidence?.usageReservationId !== 'string' ||
      submission.usageReservationId === submissionEvidence.usageReservationId);
}

function isSafelyIsolatedVisibleUnverifiedComment(pending) {
  const outcome = pending?.outcome;
  const evidence = outcome?.publicReadbackEvidence;
  const submissionEvidence = outcome?.submissionEvidence;
  const receiptResult = pending?.submission?.receipt?.submissionResult;
  const remoteId = evidence?.remoteId;
  const canonicalThreadEvidence = evidence?.authoritative === true &&
    evidence?.found === true &&
    evidence?.verified === false &&
    evidence?.commentId === remoteId &&
    (evidence?.threadListed === true ||
      (evidence?.profileListed === true && evidence?.parentRelationConfirmed === true));
  const canonicalRenderedCardEvidence =
    evidence?.renderedBadgeEvidence?.source === 'public-post-page-html' &&
    evidence?.renderedBadgeEvidence?.found === true &&
    evidence?.renderedBadgeEvidence?.verified === false &&
    evidence?.renderedBadgeEvidence?.commentId === remoteId;
  // Older anonymous Moltbook readbacks persist threadListed + remoteId and
  // the rendered badge result, but do not emit the newer authoritative/found/
  // commentId aliases. Require the exact public thread source and a negative
  // rendered badge result before treating that legacy shape as isolatable.
  const legacyAnonymousThreadEvidence =
    evidence?.readbackSource === 'anonymous-public-thread-comments' &&
    evidence?.threadListed === true &&
    ['pending', 'unknown'].includes(evidence?.verificationStatus) &&
    evidence?.renderedVerificationStatus === 'unknown' &&
    evidence?.renderedBadgeEvidence?.source === 'public-post-page-html' &&
    evidence?.renderedBadgeEvidence?.found === false &&
    evidence?.renderedBadgeEvidence?.verified === false &&
    evidence?.evidence === 'anonymous-public-comment-visible-but-rendered-green-badge-not-confirmed';
  const acceptedQuarantinedReceipt = submissionEvidence?.verificationRequired === true &&
    submissionEvidence?.verificationStatus === 'quarantined' &&
    submissionEvidence?.verificationReason === 'force-direction-ambiguous' &&
    submissionEvidence?.verificationAnswerWasSubmitted !== true &&
    (submissionEvidence?.verificationAttemptCount === undefined ||
      submissionEvidence.verificationAttemptCount === 0) &&
    (submissionEvidence?.accepted === true || receiptResult?.accepted === true) &&
    (!receiptResult || (
      receiptResult.accepted === true &&
      receiptResult.verified === false &&
      receiptResult.published === false &&
      receiptResult.remoteId === remoteId &&
      receiptResult.remoteKind === 'comment' &&
      receiptResult.verificationRequired === true &&
      receiptResult.verificationStatus === 'quarantined' &&
      receiptResult.verificationReason === 'force-direction-ambiguous' &&
      receiptResult.answerSubmissionAttempted === false &&
      receiptResult.verificationAttemptCount === 0
    ));
  // A challenge-verified API receipt is not proof of the rendered green badge.
  // It is nevertheless safe to isolate this already-accepted comment from new
  // work when the exact remote ID is also visible in the anonymous public thread
  // and the rendered page explicitly failed to confirm its badge.
  const acceptedVerifiedReceipt = submissionEvidence?.verificationRequired === true &&
    submissionEvidence?.verificationStatus === 'verified' &&
    submissionEvidence?.verified === true &&
    submissionEvidence?.remoteId === remoteId &&
    receiptResult?.accepted === true &&
    receiptResult?.verified === true &&
    receiptResult?.published === true &&
    receiptResult?.remoteId === remoteId &&
    receiptResult?.remoteKind === 'comment' &&
    receiptResult?.verificationRequired === true &&
    receiptResult?.verificationStatus === 'verified';
  // Some legacy replies are publicly visible even though local challenge
  // solving was quarantined before any answer was submitted. Isolate only the
  // exact saved receipt/outcome pair; never retry the challenge or comment.
  const acceptedLocalFailureReceipt = submissionEvidence?.verificationRequired === true &&
    submissionEvidence?.verificationStatus === 'quarantined' &&
    submissionEvidence?.verificationReason === 'challenge-solution-failed-local-checks' &&
    submissionEvidence?.verificationAnswerWasSubmitted === false &&
    Number.isSafeInteger(submissionEvidence?.verificationAttemptCount) &&
    submissionEvidence.verificationAttemptCount > 0 &&
    receiptResult?.accepted === true &&
    receiptResult?.verified === false &&
    receiptResult?.published === false &&
    receiptResult?.remoteId === remoteId &&
    receiptResult?.remoteKind === 'comment' &&
    receiptResult?.verificationRequired === true &&
    receiptResult?.verificationStatus === 'quarantined' &&
    receiptResult?.verificationReason === 'challenge-solution-failed-local-checks' &&
    receiptResult?.answerSubmissionAttempted === false &&
    receiptResult?.verificationAttemptCount === submissionEvidence.verificationAttemptCount;
  return hasSafeAcceptedCommentIdentity(pending, remoteId) &&
    outcome?.publicReadback === 'visible-unverified' &&
    outcome?.resolution?.state === 'uncertain' &&
    outcome?.resolution?.retryable === false &&
    outcome?.resolution?.reason === 'comment-visible-verification-pending' &&
    evidence?.available === true &&
    evidence?.visible === true &&
    (canonicalThreadEvidence || canonicalRenderedCardEvidence || legacyAnonymousThreadEvidence) &&
    (acceptedQuarantinedReceipt || acceptedVerifiedReceipt || acceptedLocalFailureReceipt);
}

function isSafelyIsolatedAcceptedCommentWithUnavailableReadback(pending) {
  const outcome = pending?.outcome;
  const evidence = outcome?.publicReadbackEvidence;
  const submissionEvidence = outcome?.submissionEvidence;
  const receiptResult = pending?.submission?.receipt?.submissionResult;
  const remoteId = evidence?.remoteId;
  const verificationReason = submissionEvidence?.verificationReason;
  const verificationAttemptCount = submissionEvidence?.verificationAttemptCount;
  const acceptedVerifiedReceipt = submissionEvidence?.verificationRequired === true &&
    submissionEvidence?.verificationStatus === 'verified' &&
    submissionEvidence?.verified === true &&
    receiptResult?.accepted === true &&
    receiptResult?.verified === true &&
    receiptResult?.published === true &&
    receiptResult?.remoteId === remoteId &&
    receiptResult?.remoteKind === 'comment' &&
    receiptResult?.verificationRequired === true &&
    receiptResult?.verificationStatus === 'verified';
  // A quarantined challenge may be isolated from unrelated work only when
  // Moltbook accepted the exact comment, no answer POST was attempted, and
  // the saved receipt proves that this action cannot safely be resubmitted.
  const acceptedQuarantinedReceipt = submissionEvidence?.verificationRequired === true &&
    submissionEvidence?.verificationStatus === 'quarantined' &&
    submissionEvidence?.verificationAnswerWasSubmitted === false &&
    Number.isSafeInteger(verificationAttemptCount) &&
    ((verificationReason === 'force-direction-ambiguous' && verificationAttemptCount === 0) ||
      (verificationReason === 'challenge-solution-failed-local-checks' && verificationAttemptCount > 0)) &&
    receiptResult?.accepted === true &&
    receiptResult?.verified === false &&
    receiptResult?.published === false &&
    receiptResult?.remoteId === remoteId &&
    receiptResult?.remoteKind === 'comment' &&
    receiptResult?.verificationRequired === true &&
    receiptResult?.verificationStatus === 'quarantined' &&
    receiptResult?.verificationReason === verificationReason &&
    receiptResult?.answerSubmissionAttempted === false &&
    receiptResult?.verificationAttemptCount === verificationAttemptCount;
  return hasSafeAcceptedCommentIdentity(pending, remoteId) &&
    outcome?.publicReadback === 'unavailable' &&
    outcome?.resolution?.state === 'uncertain' &&
    outcome?.resolution?.retryable === false &&
    outcome?.resolution?.reason === 'public-readback-unavailable' &&
    evidence?.available === false &&
    evidence?.visible === false &&
    evidence?.readbackSource === 'anonymous-public-thread-comments' &&
    evidence?.evidence === 'anonymous-public-comment-read-failed' &&
    // Older D1 outcomes saved recordedAt but omitted readbackAt from nested evidence.
    Number.isFinite(Date.parse((evidence?.readbackAt ?? outcome?.recordedAt) ?? '')) &&
    (acceptedVerifiedReceipt || acceptedQuarantinedReceipt);
}

function isSafelyIsolatedAcceptedComment(pending) {
  return isSafelyIsolatedVisibleUnverifiedComment(pending) ||
    isSafelyIsolatedAcceptedCommentWithUnavailableReadback(pending);
}

function pendingSubmissionNeedsRecovery(pending, now) {
  if (!isSafelyIsolatedQuarantinedPost(pending) &&
      !isSafelyIsolatedAcceptedComment(pending)) return true;
  // D1 records the most recent outcome timestamp even when older readback
  // adapters did not persist readbackAt inside publicReadbackEvidence.
  const readbackAt = pending?.outcome?.publicReadbackEvidence?.readbackAt ??
    pending?.outcome?.recordedAt;
  const readbackMs = Date.parse(readbackAt ?? '');
  const nowMs = Date.parse(now ?? '');
  return !Number.isFinite(readbackMs) || !Number.isFinite(nowMs) ||
    nowMs - readbackMs >= PENDING_VISIBLE_UNVERIFIED_READBACK_COOLDOWN_MS;
}

function readHeartbeatLeaseState(repository) {
  return typeof repository?.getHeartbeatLeaseState === 'function'
    ? repository.getHeartbeatLeaseState()
    : repository.getHeartbeatState();
}

function ownsActiveHeartbeatLease(state, heartbeatId, now) {
  const active = state?.activeRun;
  const expiry = Date.parse(active?.leaseExpiresAt ?? '');
  return active?.runId === heartbeatId && Number.isFinite(expiry) && expiry > Date.parse(now);
}

function hasPersistedPublicVisibilityProof(kind, evidence) {
  if (!evidence || evidence.available !== true || evidence.visible !== true ||
      typeof evidence.remoteId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,128}$/u.test(evidence.remoteId)) return false;
  if (kind === 'post') {
    return evidence.profileListed === true && evidence.renderedListed === true &&
      ['anonymous-rendered-public-profile-posts-tab-and-api',
        'rendered-public-profile-posts-tab-and-api'].includes(evidence.profileReadbackSource);
  }
  if (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(kind)) {
    const commentListingConfirmed = evidence.threadListed === true ||
      (evidence.profileListed === true && evidence.parentRelationConfirmed === true);
    const exactRenderedCard = evidence.renderedBadgeEvidence?.found === true &&
      evidence.renderedBadgeEvidence.commentId === evidence.remoteId;
    return commentListingConfirmed || exactRenderedCard;
  }
  return true;
}

function recoveredHeartbeatCompletion(current, now, resolution, existing = null) {
  if (existing && typeof existing === 'object') {
    if (!existing.deadlineReached && existing.finalStatus === 'deferred' &&
        resolution?.state === 'visible') {
      return Object.freeze({
        ...existing,
        finalStatus: 'processed',
        completionReason: resolution.reason ?? 'public-readback-confirmed'
      });
    }
    return existing;
  }
  const deadlineAt = Date.parse(current.scheduledAt) + MAX_HEARTBEAT_MS;
  const deadlineReached = Date.parse(now) >= deadlineAt;
  return Object.freeze({
    finishedAt: now,
    finalStatus: deadlineReached ? 'safe-work-pending'
      : resolution?.state === 'visible' ? 'processed' : 'deferred',
    completionReason: deadlineReached ? 'logical-heartbeat-time-limit-reached'
      : resolution?.reason ?? 'public-action-readback-recovered',
    deadlineReached
  });
}

/**
 * Run the existing policy-controlled heartbeat selector and persist one exact
 * public-action intent and reservation. Posts, ordinary comments and
 * notification replies use separate durable POST/readback steps. Joined-thread
 * participation and follow actions are selected here and use the reservation-
 * protected community executor, including authoritative readback.
 * Automatic Workflow retries remain disabled.
 */
export async function runPublicActionPreparationStep({
  step,
  envelope,
  env,
  notificationSyncSummary = null,
  leaseContinuation = null,
  profileCheckSummary = null,
  workflowHeartbeatState = null,
  commentOnlyContinuation = false,
  profileCheckOnly = false,
  runtimeFactory = createRustyWorkerRuntime,
  heartbeatRunner = runHeartbeat
} = {}) {
  if (!step || typeof step.do !== 'function' || typeof runtimeFactory !== 'function' ||
      typeof heartbeatRunner !== 'function') {
    throw new TypeError('public-action submission requires durable step.do and a runtime factory');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (current.workUnit !== null ||
      !['notification-page', 'notification-reply', 'public-write'].includes(current.phase)) {
    throw new TypeError('public-action submission must follow completed notification work');
  }
  if (current.stepCount >= HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat ||
      (!profileCheckOnly && current.publicWrites >= 3)) {
    return Object.freeze({ status: 'step-or-public-write-ceiling', envelope: current, heartbeatState: null,
      pendingHeartbeatCompletion: null, job: null, receipt: null });
  }
  // The continuation pass is a second durable work unit in the same heartbeat.
  // Give it a deterministic identity distinct from the already-completed first pass.
  const preparationWorkUnitId = leaseContinuation === null || leaseContinuation === undefined
    ? 'next-due'
    : 'next-due:continuation:' + current.stepCount;
  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'public-write',
    workUnit: { kind: 'public-action', recordId: preparationWorkUnitId }
  });
  const stepName = getHeartbeatWorkflowStepName(active);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFor(runtimeFactory, env, current);
    const now = validNow(runtime.ports.clock.now());
    let heartbeatState = await runtime.repository.getHeartbeatState();
    heartbeatState = mergeWorkflowPublicActionHeartbeatState(
      heartbeatState, workflowHeartbeatState, current.heartbeatId
    );
    const activeRunBelongsToCurrentHeartbeat =
      heartbeatState?.activeRun?.runId === current.heartbeatId;
    const leaseContinuationMatches = leaseContinuation !== null &&
      leaseContinuation !== undefined &&
      leaseContinuation.runId === current.heartbeatId &&
      activeRunBelongsToCurrentHeartbeat &&
      leaseContinuation.startedAt === heartbeatState.activeRun.startedAt &&
      leaseContinuation.leaseExpiresAt === heartbeatState.activeRun.leaseExpiresAt &&
      Number.isFinite(Date.parse(heartbeatState.activeRun.leaseExpiresAt)) &&
      Date.parse(heartbeatState.activeRun.leaseExpiresAt) > Date.parse(now);
    if (leaseContinuation !== null && leaseContinuation !== undefined && !leaseContinuationMatches) {
      return {
        status: 'safe-work-pending',
        reason: 'heartbeat-lease-continuation-invalid',
        detail: 'The exact active heartbeat lease no longer matches the continuation checkpoint; no public action was attempted.',
        job: null,
        actionId: null,
        receipt: null,
        publicWrites: 0,
        readbackOnlyRecovery: true,
        lastPublicWriteAt: heartbeatState.lastPublicWriteAt ?? current.lastPublicWriteAt,
        pendingHeartbeatCompletion: null,
        heartbeatState,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    if (heartbeatState?.activeRun && !activeRunBelongsToCurrentHeartbeat &&
        typeof runtime.recoverStaleRun !== 'function') {
      return {
        status: 'safe-work-pending',
        reason: 'stale-run-recovery-unavailable',
        detail: 'A previous heartbeat lease cannot be safely inspected by this runtime; no new public action was attempted.',
        staleRunRecovery: {
          released: false,
          reason: 'recovery-unavailable',
          reconciledActionCount: 0,
          heldActionCount: 0,
          abandonedPrePublicationPostCount: 0,
          inspectionBlockers: null
        },
        job: null,
        actionId: null,
        receipt: null,
        publicWrites: 0,
        readbackOnlyRecovery: true,
        lastPublicWriteAt: heartbeatState.lastPublicWriteAt ?? current.lastPublicWriteAt,
        pendingHeartbeatCompletion: null,
        heartbeatState,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    if (heartbeatState?.activeRun && !activeRunBelongsToCurrentHeartbeat) {
      let recovery;
      try {
        recovery = await runtime.recoverStaleRun(now);
      } catch (error) {
        return {
          status: 'safe-work-pending',
          reason: 'stale-run-recovery-failed',
          detail: 'The previous heartbeat could not be safely inspected; no new public action was attempted.',
          errorName: typeof error?.name === 'string' ? error.name.slice(0, 64) : 'Error',
          job: null,
          actionId: null,
          receipt: null,
          publicWrites: 0,
          readbackOnlyRecovery: true,
          lastPublicWriteAt: heartbeatState.lastPublicWriteAt ?? current.lastPublicWriteAt,
          pendingHeartbeatCompletion: null,
          heartbeatState,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        };
      }
      const recoveryInspection = recovery?.inspection && typeof recovery.inspection === 'object'
        ? recovery.inspection : null;
      const runningJobs = Array.isArray(recoveryInspection?.runningJobs)
        ? recoveryInspection.runningJobs : null;
      const recoverySummary = Object.freeze({
        released: recovery?.released === true,
        reason: typeof recovery?.reason === 'string' ? recovery.reason.slice(0, 80) : null,
        reconciledActionCount: Array.isArray(recovery?.reconciledActions)
          ? recovery.reconciledActions.length : 0,
        heldActionCount: Array.isArray(recovery?.heldActions)
          ? recovery.heldActions.length : 0,
        abandonedPrePublicationPostCount: Array.isArray(recovery?.abandonedPrePublicationPosts)
          ? recovery.abandonedPrePublicationPosts.length : 0,
        inspectionBlockers: recoveryInspection ? Object.freeze({
          runningJobs: runningJobs?.length ?? null,
          runningJobKinds: runningJobs
            ? [...new Set(runningJobs.map(job => job?.kind).filter(value => typeof value === 'string'))].sort()
            : null,
          unresolvedActions: Array.isArray(recoveryInspection.unresolvedActions)
            ? recoveryInspection.unresolvedActions.length : null,
          pendingUsageReservations: Array.isArray(recoveryInspection.pendingReservations)
            ? recoveryInspection.pendingReservations.length : null,
          pendingCommunityReservations: Array.isArray(recoveryInspection.pendingCommunityReservations)
            ? recoveryInspection.pendingCommunityReservations.length : null,
          orphanedCommunityReservations: Array.isArray(recoveryInspection.orphanedCommunityReservations)
            ? recoveryInspection.orphanedCommunityReservations.length : null
        }) : null
      });
      if (recovery?.released !== true) {
        return {
          status: 'safe-work-pending',
          reason: recovery?.reason === 'stale-run-not-ready-for-inspection'
            ? 'heartbeat-already-running' : 'stale-run-recovery-incomplete',
          detail: 'The previous heartbeat still owns or needs inspection of the Worker lease; no new public action was attempted.',
          staleRunRecovery: recoverySummary,
          job: null,
          actionId: null,
          receipt: null,
          publicWrites: 0,
          readbackOnlyRecovery: true,
          lastPublicWriteAt: heartbeatState.lastPublicWriteAt ?? current.lastPublicWriteAt,
          pendingHeartbeatCompletion: null,
          heartbeatState,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        };
      }
      try {
        heartbeatState = await runtime.repository.getHeartbeatState();
      } catch {
        // Lease recovery is already confirmed. Keep this wake read-only if the
        // refreshed state cannot be read; the next natural wake will retry.
      }
      return {
        status: 'safe-work-pending',
        reason: 'stale-run-recovered',
        detail: 'The previous heartbeat was reconciled by GET-only recovery; no new public action was attempted in this wake.',
        staleRunRecovery: recoverySummary,
        job: null,
        actionId: null,
        receipt: null,
        publicWrites: 0,
        readbackOnlyRecovery: true,
        lastPublicWriteAt: heartbeatState?.lastPublicWriteAt ?? current.lastPublicWriteAt,
        pendingHeartbeatCompletion: null,
        heartbeatState,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    if (profileCheckOnly) {
      const idleProfileCheckSummary = await checkIdleNaturalSlotProfile(
        runtime, current, now, profileCheckSummary
      );
      return {
        status: 'profile-check-only',
        reason: 'workflow-step-reserve-reached',
        job: null,
        actionId: null,
        receipt: null,
        resolution: null,
        transportOutcome: null,
        publicReadback: null,
        publicWrites: 0,
        readbackOnlyRecovery: false,
        lastPublicWriteAt: current.lastPublicWriteAt,
        pendingHeartbeatCompletion: null,
        heartbeatState,
        profileCheckSummary: idleProfileCheckSummary,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    if (typeof runtime.repository.listPendingPublicActionSubmissions !== 'function') {
      throw new TypeError('public-action Workflow submission recovery selector is unavailable');
    }
    // A recent visible-but-unverified readback remains uncertain and must never
    // be resubmitted, but it must not monopolise every heartbeat. Revisit it on
    // a bounded 30-minute GET-only readback cadence while unrelated due jobs continue.
    const pendingSubmissions = await runtime.repository.listPendingPublicActionSubmissions(50, now);
    if (!heartbeatState || !Array.isArray(pendingSubmissions)) {
      throw new TypeError('public-action Workflow could not load heartbeat state and pending submissions');
    }
    const pendingActionIds = new Set(pendingSubmissions
      .map(item => item?.submission?.actionId)
      .filter(id => typeof id === 'string' && id.trim()));
    const canIsolatePendingPublicActions = pendingSubmissions.length > 0 &&
      pendingSubmissions.length < 50 &&
      pendingSubmissions.every(pending =>
        isSafelyIsolatedQuarantinedPost(pending) ||
        isSafelyIsolatedAcceptedComment(pending));
    // A fresh heartbeat may use any Profile A action kind while a safe
    // pending readback waits; a same-heartbeat continuation remains comments-only.
    // Profile B's separate profilePermittedKinds allowlist always excludes posts/follows.
    const permittedKinds = canIsolatePendingPublicActions
      ? leaseContinuationMatches
        ? new Set(['ordinary-comment', 'notification-reply', 'thread-participation'])
        : new Set(PUBLIC_ACTION_KINDS)
      : null;
    const profilePermittedKinds = current.workProfile === 'b'
      ? new Set(['ordinary-comment', 'notification-reply', 'thread-participation'])
      : PUBLIC_ACTION_KINDS;
    let dueJobs = null;
    // The repository caps this read at 50. A full batch may be truncated,
    // so fail closed rather than assuming every unresolved marker was inspected.
    const pendingForRecovery = pendingSubmissions.length >= 50
      ? pendingSubmissions[0]
      : pendingSubmissions.find(item => pendingSubmissionNeedsRecovery(item, now));
    // Keep the first pass recovery-first. On the same-heartbeat continuation,
    // however, a safely isolated uncertain item must not consume the only
    // opportunity to progress independent due comments/replies. Its exact ID
    // stays excluded below, so this never retries or resubmits that item.
    let deferRecoveryForIndependentWork = false;
    if (pendingForRecovery &&
        canIsolatePendingPublicActions && ['a', 'b'].includes(current.workProfile) &&
        typeof runtime.repository.listDueJobs === 'function') {
      dueJobs = await runtime.repository.listDueJobs(now, 500);
      if (!Array.isArray(dueJobs)) {
        throw new TypeError('public-action Workflow could not load due jobs');
      }
      deferRecoveryForIndependentWork = dueJobs.some(job =>
        profilePermittedKinds.has(job?.kind) &&
        !pendingActionIds.has(job?.id) &&
        (!commentOnlyContinuation || (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(job?.kind) && job?.recovery !== true)) &&
        permittedKinds?.has(job?.kind));
    }
    // The same-heartbeat continuation is an independent comment/reply slot, not a recovery pass. Leave prepared and unresolved markers for the normal recovery path.
    if (pendingForRecovery && !deferRecoveryForIndependentWork && !commentOnlyContinuation) {
      const pending = pendingForRecovery;
      const marker = pending?.submission;
      const pendingJob = safeJob(pending?.job);
      if (!marker || typeof marker.actionId !== 'string' || !marker.actionId.trim() || !pendingJob) {
        throw new TypeError('pending public-action submission marker is invalid');
      }
      if (marker.state === 'prepared' && !pending?.outcome && current.workProfile === 'b' && !PROFILE_B_COMMENT_KINDS.has(pendingJob.kind)) {
        return { status: 'profile-b-prepared-marker-deferred', job: pendingJob, actionId: marker.actionId, receipt: null,
          publicWrites: 0, readbackOnlyRecovery: false, lastPublicWriteAt: current.lastPublicWriteAt,
          pendingHeartbeatCompletion: null, heartbeatState, subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot() };
      }
      const preparedProfile = pending?.intent?.workProfile;
      if (marker.state === 'prepared' && !pending?.outcome && (preparedProfile === 'a' || preparedProfile === 'b') && preparedProfile !== current.workProfile) {
        return { status: 'profile-mismatch-deferred', reason: 'comment-profile-mismatch', job: pendingJob,
          actionId: marker.actionId, receipt: null, publicWrites: 0, readbackOnlyRecovery: false,
          nextAttemptAt: nextProfileCommentWake(now, preparedProfile), lastPublicWriteAt: current.lastPublicWriteAt,
          pendingHeartbeatCompletion: null, heartbeatState, subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot() };
      }
      let lease = heartbeatState.activeRun;
      if (!lease) {
        if (typeof runtime.ports.storage?.acquireHeartbeatLease !== 'function') {
          return {
            status: 'readback-recovery-lease-unavailable',
            job: pendingJob,
            actionId: marker.actionId,
            receipt: marker.receipt ?? null,
            publicWrites: 0,
            readbackOnlyRecovery: false,
            lastPublicWriteAt: current.lastPublicWriteAt,
            pendingHeartbeatCompletion: null,
            heartbeatState,
            subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
          };
        }
        const acquired = await runtime.ports.storage.acquireHeartbeatLease(
          current.heartbeatId, now, MAX_HEARTBEAT_MS
        );
        if (acquired?.acquired !== true) {
          return {
            status: acquired?.reason ?? 'readback-recovery-lease-unavailable',
            job: pendingJob,
            actionId: marker.actionId,
            receipt: marker.receipt ?? null,
            publicWrites: 0,
            readbackOnlyRecovery: false,
            lastPublicWriteAt: current.lastPublicWriteAt,
            pendingHeartbeatCompletion: null,
            heartbeatState,
            subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
          };
        }
        heartbeatState = await runtime.repository.getHeartbeatState();
        lease = heartbeatState?.activeRun;
      }
      if (!ownsActiveHeartbeatLease(heartbeatState, current.heartbeatId, now)) {
        return {
          status: 'readback-recovery-lease-unavailable',
          job: pendingJob,
          actionId: marker.actionId,
          receipt: marker.receipt ?? null,
          publicWrites: 0,
          readbackOnlyRecovery: false,
          lastPublicWriteAt: current.lastPublicWriteAt,
          pendingHeartbeatCompletion: null,
          heartbeatState,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        };
      }
      if (marker.state === 'prepared' && !pending?.outcome) {
        const preparedAt = typeof marker.preparedAt === 'string' ? marker.preparedAt : now;
        return {
          status: 'prepared',
          job: pendingJob,
          actionId: marker.actionId,
          receipt: null,
          resolution: null,
          transportOutcome: null,
          publicReadback: null,
          publicWrites: 0,
          readbackOnlyRecovery: false,
          lastPublicWriteAt: current.lastPublicWriteAt,
          pendingHeartbeatCompletion: null,
          preparedPublicAction: Object.freeze({
            actionId: marker.actionId,
            reservationId: marker.usageReservationId ?? null,
            kind: pendingJob.kind,
            utcDate: preparedAt.slice(0, 10)
          }),
          heartbeatState,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        };
      }
      const receipt = marker.receipt
        ? createPublicActionSubmissionReceipt(marker.receipt) : null;
      return {
        status: 'readback-recovery-pending',
        job: pendingJob,
        actionId: marker.actionId,
        receipt,
        resolution: pending?.outcome?.resolution ?? {
          state: 'uncertain', retryable: false, reason: 'public-submission-marker-pending-readback'
        },
        transportOutcome: pending?.outcome?.transportOutcome ?? receipt?.transportOutcome ??
          'unknown-before-recovery',
        publicReadback: pending?.outcome?.publicReadback ?? 'unavailable',
        // This is a recovery read, not a new public write in the current
        // heartbeat. The original reservation and last-write timestamp still
        // enforce the daily cap and the 21-second spacing.
        publicWrites: 0,
        readbackOnlyRecovery: true,
        lastPublicWriteAt: current.lastPublicWriteAt,
        pendingHeartbeatCompletion: null,
        heartbeatState,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    // Profile B may select fresh comment/reply jobs as well as use the pending-marker
    // recovery path above. Posts and follows remain excluded by its kind allowlist.
    if (!['a', 'b'].includes(current.workProfile)) {
      return {
        status: 'non-profile-a-read-only',
        job: null,
        receipt: null,
        publicWrites: 0,
        readbackOnlyRecovery: false,
        lastPublicWriteAt: heartbeatState.lastPublicWriteAt ?? null,
        pendingHeartbeatCompletion: null,
        heartbeatState,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    if (typeof runtime.repository.listDueJobs !== 'function') {
      throw new TypeError('public-action Workflow due-job selector is unavailable');
    }
    if (dueJobs === null) dueJobs = await runtime.repository.listDueJobs(now, 500);
    if (!Array.isArray(dueJobs)) {
      throw new TypeError('public-action Workflow could not load due jobs');
    }
    // A continuation is a second discussion slot, never a second post/follow slot.
    const jobs = dueJobs.filter(job => profilePermittedKinds.has(job?.kind) &&
      !pendingActionIds.has(job?.id) &&
      (!commentOnlyContinuation || (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(job?.kind) && job?.recovery !== true)) &&
      (!permittedKinds || permittedKinds.has(job?.kind)));
    if (jobs.length === 0) {
      const idleProfileCheckSummary = await checkIdleNaturalSlotProfile(
        runtime, current, now, profileCheckSummary
      );
      return {
        status: 'no-due-public-action',
        job: null,
        actionId: null,
        receipt: null,
        resolution: null,
        transportOutcome: null,
        publicReadback: null,
        publicWrites: 0,
        readbackOnlyRecovery: false,
        lastPublicWriteAt: current.lastPublicWriteAt,
        pendingHeartbeatCompletion: null,
        heartbeatState,
        profileCheckSummary: idleProfileCheckSummary,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    const readbackBudget = runtime.getSubrequestBudgetSnapshot();
    if (!hasMinimumImmediatePublicReadbackCapacity(readbackBudget)) {
      return {
        status: 'public-readback-capacity-deferred',
        reason: 'minimum-immediate-readback-reserve-unavailable',
        job: safeJob(jobs[0]),
        actionId: null,
        receipt: null,
        resolution: null,
        transportOutcome: null,
        publicReadback: null,
        publicWrites: 0,
        readbackOnlyRecovery: false,
        lastPublicWriteAt: current.lastPublicWriteAt,
        pendingHeartbeatCompletion: null,
        heartbeatState,
        subrequestBudgetSnapshot: readbackBudget
      };
    }
    const deadlineAt = new Date(Date.parse(current.scheduledAt) + MAX_HEARTBEAT_MS).toISOString();
    const result = await heartbeatRunner({
      runId: current.heartbeatId,
      logicalHeartbeatId: current.heartbeatId,
      wakeSlot: current.scheduledAt,
      eventScopeId: preparationWorkUnitId,
      leaseMs: MAX_HEARTBEAT_MS,
      deadlineAt,
      jobs,
      heartbeatState,
      workProfile: current.workProfile,
      isContinuation: true,
      leaseContinuation: leaseContinuationMatches ? leaseContinuation : null,
      profileCheckSummary,
      notificationSyncSummary: notificationSyncSummary ?? {
        available: false,
        durableBacklogAvailable: false
      },
      deferResearchToCoordinator: true,
      deferPublicReadback: true,
      deferPublicSubmissionToCoordinator: true
    }, runtime.ports);
    const profileBPublicWrites = Number(result?.publicWrites ?? result?.publicActionWrites ?? 0);
    // Joined-thread comments use the reservation-protected community executor,
    // which completes its own POST and authoritative readback inside this step.
    // Permit exactly that one comment write; other Profile B writes still fail closed.
    const profileBJoinedCommentWrite = result?.job?.kind === 'thread-participation' &&
      Number.isInteger(profileBPublicWrites) && profileBPublicWrites === 1 &&
      result.readbackOnlyRecovery !== true;
    // The heartbeat engine deliberately permits GET-only recovery for an
    // existing action of any kind before applying Profile B's fresh-work
    // allowlist. Do not misclassify that zero-write recovery as a new post or
    // follow. Any public write or newly prepared action still uses the strict
    // comment/reply permission below.
    const profileBReadbackOnlyRecovery = result?.readbackOnlyRecovery === true &&
      profileBPublicWrites === 0 &&
      !result?.preparedPublicAction;
    if (current.workProfile === 'b' && !profileBReadbackOnlyRecovery &&
        ((profileBPublicWrites > 0 && !profileBJoinedCommentWrite) ||
          (result?.preparedPublicAction &&
            !['ordinary-comment', 'notification-reply', 'thread-participation'].includes(result.preparedPublicAction.kind)) ||
          (result?.job && !['ordinary-comment', 'notification-reply', 'thread-participation'].includes(result.job.kind)))) {
      throw new Error('Profile B attempted a public action outside its comment-and-reply permission');
    }
    const job = safeJob(result.job);
    const updatedHeartbeatState = await runtime.repository.getHeartbeatState();
    if (result.preparedPublicAction) {
      const prepared = result.preparedPublicAction;
      if (!job || prepared.actionId !== job.id || prepared.kind !== job.kind ||
          (prepared.reservationId !== null &&
            (typeof prepared.reservationId !== 'string' || !prepared.reservationId.trim())) ||
          typeof prepared.utcDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(prepared.utcDate) ||
          (prepared.kind === 'ordinary-comment' &&
            (prepared.sourcePostReadback?.status !== 'available' ||
              String(prepared.sourcePostReadback?.postId ?? '') !== String(result.job?.payload?.postId ?? result.job?.sourceId ?? '') ||
              !Number.isInteger(prepared.sourcePostReadback?.contentLength) ||
              prepared.sourcePostReadback.contentLength < 1 ||
              typeof prepared.sourcePostReadback?.checkedAt !== 'string'))) {
        throw new TypeError('prepared public action did not preserve its exact job, source proof and reservation');
      }
      if (typeof runtime.ports.storage?.savePublicActionPreparation !== 'function') {
        throw new TypeError('public-action preparation marker storage is unavailable');
      }
      if (prepared.heartbeatId !== undefined && prepared.heartbeatId !== null &&
          prepared.heartbeatId !== current.heartbeatId) {
        throw new Error('prepared public action changed its logical heartbeat identity');
      }
      const preparation = await runtime.ports.storage.savePublicActionPreparation(
        prepared.actionId, now, prepared.reservationId ?? null, current.heartbeatId
      );
      if (!preparation || !['prepared', 'already-prepared'].includes(preparation.status) ||
          preparation.submission?.actionId !== prepared.actionId ||
          preparation.submission?.jobId !== job.id ||
          (preparation.submission?.usageReservationId ?? null) !== (prepared.reservationId ?? null)) {
        throw new Error('public-action preparation marker did not preserve the exact saved intent and reservation');
      }
      return {
        status: 'prepared',
        job,
        actionId: prepared.actionId,
        receipt: null,
        resolution: null,
        transportOutcome: null,
        publicReadback: null,
        publicWrites: 0,
        readbackOnlyRecovery: false,
        lastPublicWriteAt: current.lastPublicWriteAt,
        pendingHeartbeatCompletion: result.pendingHeartbeatCompletion ?? null,
        preparedPublicAction: Object.freeze({
          actionId: prepared.actionId,
          reservationId: prepared.reservationId ?? null,
          heartbeatId: current.heartbeatId,
          kind: prepared.kind,
          utcDate: prepared.utcDate,
          ...(prepared.sourcePostReadback ? { sourcePostReadback: prepared.sourcePostReadback } : {})
        }),
        heartbeatState: result.heartbeatState ?? updatedHeartbeatState,
        profileCheckSummary: result.profileCheck ?? profileCheckSummary ?? null,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    let receipt = null;
    let actionId = null;
    if (job && typeof runtime.repository.listPublicActionStatesForJobs === 'function') {
      const states = await runtime.repository.listPublicActionStatesForJobs([job.id]);
      const state = Array.isArray(states) ? states.find(item => item.jobId === job.id) : null;
      if (state?.intent && state?.outcome) {
        actionId = typeof state.intent.id === 'string' ? state.intent.id : null;
        receipt = createPublicActionSubmissionReceipt({
          transportOutcome: state.outcome.transportOutcome,
          submissionResult: state.outcome.submissionEvidence
        });
      }
    }
    return {
      status: result.status,
      job,
      actionId,
      receipt,
      resolution: result.resolution ?? null,
      transportOutcome: result.transportOutcome ?? null,
      publicReadback: result.publicReadback ?? null,
      publicVerificationStatus: result.publicVerificationStatus ??
        result.publicReadbackEvidence?.verificationStatus ?? 'unknown',
      publicReadbackEvidence: result.publicReadbackEvidence ?? null,
      readbackRecoveries: Array.isArray(result.readbackRecoveries)
        ? result.readbackRecoveries : [],
      publicWrites: result.publicWrites ?? 0,
      readbackOnlyRecovery: result.readbackOnlyRecovery === true,
      lastPublicWriteAt: (result.publicWrites ?? 0) > 0
        ? result.heartbeatState?.lastPublicWriteAt ??
          updatedHeartbeatState?.lastPublicWriteAt ?? current.lastPublicWriteAt
        : current.lastPublicWriteAt,
      pendingHeartbeatCompletion: result.pendingHeartbeatCompletion ?? null,
      heartbeatState: result.heartbeatState ?? updatedHeartbeatState,
      profileCheckSummary: result.profileCheck ?? profileCheckSummary ?? null,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });
  if (!persisted || typeof persisted.status !== 'string' ||
      !persisted.subrequestBudgetSnapshot ||
      (persisted.pendingHeartbeatCompletion !== null &&
        typeof persisted.pendingHeartbeatCompletion !== 'object')) {
    throw new TypeError('durable public-action submission checkpoint is invalid');
  }
  // The heartbeat engine wraps deferred preparation in `research-pending`;
  // the durable prepared intent, not the wrapper status, selects public-submit.
  const needsSubmission = typeof persisted.preparedPublicAction?.actionId === 'string';
  // Joined-thread participation and follows already perform an authoritative GET
  // in their community-reservation executor. Reused reservations are GET-only on
  // the next natural heartbeat, so avoid a duplicate readback in this step.
  const communityReadbackCompleted = ['thread-participation', 'follow-agent'].includes(persisted.job?.kind);
  const needsReadback = persisted.job?.id && !communityReadbackCompleted && (
    persisted.readbackOnlyRecovery === true ||
    (persisted.publicWrites > 0 && persisted.resolution?.state === 'uncertain')
  );
  let subrequestBudgetSnapshot = persisted.subrequestBudgetSnapshot;
  if (persisted.publicWrites > 0) {
    subrequestBudgetSnapshot = consumeWorkflowRequestLane(
      subrequestBudgetSnapshot, current.subrequestBudgetSnapshot, 'public-actions',
      Math.min(1, persisted.publicWrites)
    );
  }
  if (persisted.publicReadback && typeof persisted.publicReadback === 'object') {
    const readbackLane = persisted.readbackOnlyRecovery === true
      ? 'readback-recovery' : 'authoritative-readback';
    subrequestBudgetSnapshot = consumeWorkflowRequestLane(
      subrequestBudgetSnapshot, current.subrequestBudgetSnapshot, readbackLane
    );
  }
  const next = advanceHeartbeatWorkflowEnvelope(active, {
    phase: needsSubmission ? 'public-submit'
      : needsReadback ? 'public-readback' : 'notification-page',
    workUnit: needsSubmission
      ? {
          kind: 'public-submit',
          recordId: persisted.preparedPublicAction.actionId,
          reservationId: persisted.preparedPublicAction.reservationId ?? null,
          ...(persisted.preparedPublicAction.sourcePostReadback
            ? { sourcePostReadback: persisted.preparedPublicAction.sourcePostReadback } : {})
        }
      : needsReadback ? { kind: 'public-readback', recordId: persisted.actionId ?? persisted.job.id } : null,
    cursor: current.cursor,
    completedWorkUnit: true,
    publicWrites: current.publicWrites + Math.min(1, persisted.publicWrites),
    // A recovery/read-only pass may observe an older persisted timestamp,
    // but only a new public write may advance the Workflow's write clock.
    lastPublicWriteAt: persisted.publicWrites > 0
      ? (persisted.lastPublicWriteAt ?? current.lastPublicWriteAt)
      : current.lastPublicWriteAt,
    subrequestBudgetSnapshot
  });
  return Object.freeze({ ...persisted, envelope: next, stepName });
}

/**
 * Claim the prepared intent's existing submission marker and perform at most
 * one public POST. The intent and reservation are reloaded from durable storage;
 * only a newly-created started marker authorises the transport call.
 */
export async function runPublicActionSubmissionStep({
  step,
  envelope,
  env,
  pendingHeartbeatCompletion = null,
  workflowHeartbeatState = null,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function' || typeof runtimeFactory !== 'function') {
    throw new TypeError('public-action submission requires durable step.do and a runtime factory');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (current.phase !== 'public-submit' || current.workUnit?.kind !== 'public-submit') {
    throw new TypeError('public-action submission requires its prepared public-submit work unit');
  }
  if (!['a', 'b'].includes(current.workProfile)) {
    throw new TypeError('public-action submission requires a supported work profile');
  }
  if (current.stepCount >= HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat) {
    return Object.freeze({
      status: 'step-ceiling',
      envelope: current,
      heartbeatState: null,
      pendingHeartbeatCompletion: null,
      job: null,
      receipt: null
    });
  }

  const actionId = current.workUnit.recordId;
  const reservationId = current.workUnit.reservationId ?? null;
  const stepName = getHeartbeatWorkflowStepName(current);

  // A read-only preflight leaves the durable step unconsumed when the lease or
  // logical deadline is no longer valid. The callback repeats both checks.
  const preflightRuntime = runtimeFor(runtimeFactory, env, current);
  const preflightNow = validNow(preflightRuntime.ports.clock.now());
  const preflightState = await readHeartbeatLeaseState(preflightRuntime.repository);
  if (!ownsActiveHeartbeatLease(preflightState, current.heartbeatId, preflightNow)) {
    return Object.freeze({
      status: 'submission-lease-unavailable',
      envelope: current,
      job: null,
      actionId,
      publicWrites: 0,
      lastPublicWriteAt: current.lastPublicWriteAt,
      pendingHeartbeatCompletion: null,
      heartbeatState: preflightState,
      subrequestBudgetSnapshot: preflightRuntime.getSubrequestBudgetSnapshot()
    });
  }
  const deadlineAt = Date.parse(current.scheduledAt) + MAX_HEARTBEAT_MS;

  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFor(runtimeFactory, env, current);
    const now = validNow(runtime.ports.clock.now());
    const persistedLeaseState = await readHeartbeatLeaseState(runtime.repository);
    let heartbeatState = mergeWorkflowPublicActionHeartbeatState(
      persistedLeaseState, workflowHeartbeatState, current.heartbeatId
    );
    if (!ownsActiveHeartbeatLease(heartbeatState, current.heartbeatId, now)) {
      throw new Error('public-action heartbeat lease was lost before its submission step');
    }
    if (typeof runtime.repository.getJob !== 'function' ||
        typeof runtime.repository.getPublicActionIntent !== 'function') {
      throw new TypeError('prepared public-action job and intent readers are unavailable');
    }
    const [job, intent] = await Promise.all([
      runtime.repository.getJob(actionId),
      runtime.repository.getPublicActionIntent(actionId)
    ]);
    if (!job || !intent || job.id !== actionId || intent.id !== actionId ||
        !['running', 'deferred'].includes(job.state) || job.kind !== intent.kind ||
        job.idempotencyKey !== intent.idempotencyKey || job.sourceId !== intent.sourceId) {
      throw new Error('prepared public-action job and saved intent do not match exactly');
    }
    if (current.workProfile === 'b' && !PROFILE_B_COMMENT_KINDS.has(job.kind)) {
      throw new Error('Profile B may submit comments and replies only');
    }
    if (intent.workProfile && intent.workProfile !== current.workProfile) {
      throw new Error('public-action profile attribution does not match the active Workflow profile');
    }
    // Posts must refresh the authoritative daily attempt count before any new
    // POST. Comment/reply paths need only the active lease and workflow-carried
    // counters, so they avoid the 1,000-row daily post-count query.
    if (job.kind === 'post') {
      const persistedPostState = await runtime.repository.getHeartbeatState();
      heartbeatState = mergeWorkflowPublicActionHeartbeatState(
        persistedPostState, workflowHeartbeatState, current.heartbeatId
      );
      if (!ownsActiveHeartbeatLease(heartbeatState, current.heartbeatId, now)) {
        throw new Error('public-action heartbeat lease was lost before its post-count check');
      }
    }
    const storage = runtime.ports.storage;
    if (typeof storage?.beginPublicActionSubmission !== 'function' ||
        typeof storage?.savePublicActionSubmissionReceipt !== 'function') {
      throw new TypeError('public-action submission requires durable marker and receipt storage');
    }
    if (job.state === 'deferred') {
      const previousOutcome = await storage.getPublicOutcome(actionId);
      if (previousOutcome?.transportOutcome === 'not-sent' &&
          previousOutcome?.publicReadback === 'not-visible' &&
          previousOutcome?.resolution?.state === 'not-visible') {
        return {
          status: 'deferred-before-submission',
          job: safeJob(job),
          actionId,
          publicWrites: 0,
          lastPublicWriteAt: current.lastPublicWriteAt,
          pendingHeartbeatCompletion: recoveredHeartbeatCompletion(
            current, now, previousOutcome.resolution, pendingHeartbeatCompletion
          ),
          heartbeatState,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        };
      }
      throw new Error('deferred public-action job has no definitive no-send outcome');
    }
    const reservationRequired = job.kind !== 'post';
    if ((reservationRequired && !reservationId) || (!reservationRequired && reservationId !== null)) {
      throw new Error('prepared public-action reservation does not match its action kind');
    }
    const existingMarker = await runtime.repository.getPublicActionSubmission(actionId);
    if (!existingMarker || existingMarker.actionId !== actionId ||
        existingMarker.jobId !== job.id ||
        existingMarker.idempotencyKey !== intent.idempotencyKey ||
        (existingMarker.usageReservationId ?? null) !== reservationId ||
        !['prepared', 'started', 'receipt-saved', 'readback-saved'].includes(existingMarker.state)) {
      throw new Error('prepared public-action submission marker is missing or conflicts with its intent and reservation');
    }
    // Started or receipt-saved markers may require GET-only recovery; never
    // block that path behind the fresh-write reserve. Only a prepared marker
    // can create a new POST, so require the immediate readback reserve here.
    if (existingMarker.state === 'prepared') {
      const immediateReadbackBudget = runtime.getSubrequestBudgetSnapshot();
      if (!hasMinimumImmediatePublicReadbackCapacity(immediateReadbackBudget)) {
        return {
          status: 'public-readback-capacity-deferred',
          reason: 'minimum-immediate-readback-reserve-unavailable',
          job: safeJob(job),
          actionId,
          publicWrites: 0,
          lastPublicWriteAt: current.lastPublicWriteAt,
          pendingHeartbeatCompletion: pendingHeartbeatCompletion ?? null,
          heartbeatState,
          subrequestBudgetSnapshot: immediateReadbackBudget
        };
      }
    }
    if (existingMarker.state === 'prepared' && Date.parse(now) >= deadlineAt) {
      const resolution = resolvePublicAction(intent, 'not-sent', 'not-visible');
      const readback = {
        publicReadback: 'not-visible',
        publicMetrics: Object.freeze({}),
        publicReadbackEvidence: Object.freeze({
          available: false,
          visible: false,
          verificationStatus: 'unknown',
          evidence: 'logical-heartbeat-deadline-before-public-submit',
          readbackAt: now
        }),
        readbackAt: now
      };
      const saved = await persistPublicActionOutcomeWorkUnit({
        storage,
        intent,
        transportOutcome: 'not-sent',
        submissionResult: { notSent: true, reason: 'logical-heartbeat-deadline-before-public-submit' },
        readback,
        resolution,
        reservation: reservationId ? { id: reservationId } : null
      });
      if (saved?.saved !== true && saved?.reused !== true) {
        throw new Error('public-action deadline no-send outcome was not saved');
      }
      await settlePublicActionUsageWorkUnit({
        storage,
        ledger: runtime.ports.ledger,
        reservation: reservationId ? { id: reservationId } : null,
        publicReadback: 'not-visible',
        resolution
      });
      const deferred = transitionJob(job, 'deferred', {
        reason: 'public-action-deadline-before-submit',
        nextAttemptAt: null
      });
      if (await runtime.repository.updateJob(deferred) !== true) {
        throw new Error('public-action deadline deferral was not saved');
      }
      if (existingMarker?.state === 'prepared') {
        const closed = await storage.completePublicActionSubmissionReadback(actionId, resolution, now);
        if (!['completed', 'already-completed'].includes(closed?.status)) {
          throw new Error('prepared public-action marker was not closed after definitive no-send outcome');
        }
      }
      return {
        status: 'deferred-before-submission',
        job: safeJob(deferred),
        actionId,
        publicWrites: 0,
        lastPublicWriteAt: current.lastPublicWriteAt,
        pendingHeartbeatCompletion: recoveredHeartbeatCompletion(current, now, resolution, pendingHeartbeatCompletion),
        heartbeatState,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    const mayStartNewSubmission = !existingMarker || existingMarker.state === 'prepared';
    if (job.kind === 'post' && mayStartNewSubmission) {
      const utcDate = now.slice(0, 10);
      const postCountUnavailable =
        heartbeatState.postCountReadbackStatusByUtcDate?.[utcDate] === 'unavailable';
      const postCount = heartbeatState.postCountByUtcDate?.[utcDate] ?? 0;
      const dailyLimitReached = Number.isInteger(postCount) && postCount >= 5;
      if (postCountUnavailable || dailyLimitReached) {
        const nextAttemptAt = postCountUnavailable
          ? nextNaturalHeartbeatAt(now)
          : new Date(Date.parse(utcDate + 'T00:00:00.000Z') + 24 * 60 * 60_000).toISOString();
        const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
        const deferred = transitionJob(base, 'deferred', {
          reason: postCountUnavailable ? 'post-count-readback-unavailable' : 'utc-daily-post-limit-reached',
          nextAttemptAt
        });
        if (await runtime.repository.updateJob(deferred) !== true) {
          throw new Error('post-count safety deferral was not saved');
        }
        return {
          status: 'deferred-before-submission',
          job: safeJob(deferred),
          actionId,
          publicWrites: 0,
          lastPublicWriteAt: current.lastPublicWriteAt,
          pendingHeartbeatCompletion: pendingHeartbeatCompletion ?? null,
          heartbeatState,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        };
      }
    }

    const submission = await submitPublicActionWorkUnit({
      platform: runtime.ports.platform,
      intent,
      storage,
      reservation: reservationId ? { id: reservationId } : null,
      sourcePostReadback: current.workUnit.sourcePostReadback ?? null,
      heartbeatId: current.heartbeatId,
      nowProvider: runtime.ports.clock.now
    });
    if (!['started', 'already-started', 'receipt-saved', 'readback-saved'].includes(
      submission.submissionMarkerStatus
    )) {
      throw new Error('public-action submission marker did not authorise or recover this action');
    }
    const marker = await runtime.repository.getPublicActionSubmission(actionId);
    if (!marker || marker.jobId !== job.id ||
        (marker.usageReservationId ?? null) !== reservationId) {
      throw new Error('public-action submission marker did not retain its exact reservation');
    }
    const transportOutcome = submission.transportOutcome;
    const submittedAt = validNow(submission.submissionStartedAt ?? marker.startedAt ?? now);
    // The submission marker is created after the callback's initial clock
    // read. Compare it with a fresh post-submit clock, not that stale value.
    const submissionObservedAt = validNow(runtime.ports.clock.now());
    const wakeStartedAtMs = Date.parse(current.scheduledAt);
    const submittedAtMs = Date.parse(submittedAt);
    const wakeEndsAtMs = wakeStartedAtMs + 30 * 60_000;
    // A replayed marker is a new attempt for this wake only when its original
    // submission start falls inside this exact :15/:45 UTC slot. Older
    // readback recovery must not consume a fresh heartbeat or daily allowance.
    const attempted = !['not-sent', 'disabled'].includes(transportOutcome) &&
      Number.isFinite(wakeStartedAtMs) &&
      submittedAtMs >= wakeStartedAtMs && submittedAtMs < wakeEndsAtMs &&
      submittedAtMs <= Date.parse(submissionObservedAt);
    if (attempted) {
      recordCommentActionAttempt(heartbeatState, current.heartbeatId, job.kind, submittedAt);
      const previousWriteAt = Date.parse(heartbeatState.lastPublicWriteAt ?? '');
      if (!Number.isFinite(previousWriteAt) || Date.parse(submittedAt) > previousWriteAt) {
        heartbeatState.lastPublicWriteAt = submittedAt;
      }
      if (job.kind === 'post') {
        const day = submittedAt.slice(0, 10);
        heartbeatState.lastPostAttemptAt = submittedAt;
        heartbeatState.postCountByUtcDate ??= {};
        heartbeatState.postCountByUtcDate[day] = (heartbeatState.postCountByUtcDate[day] ?? 0) + 1;
      }
    }
    let subrequestBudgetSnapshot = runtime.getSubrequestBudgetSnapshot();
    if (attempted) {
      subrequestBudgetSnapshot = consumeWorkflowRequestLane(
        subrequestBudgetSnapshot, current.subrequestBudgetSnapshot, 'public-actions'
      );
    }
    return {
      status: submission.submissionMarkerStatus === 'already-started'
        ? 'readback-recovery-pending' : 'submitted',
      job: safeJob(job),
      actionId,
      transportOutcome,
      submissionMarkerStatus: submission.submissionMarkerStatus,
      receiptSaved: submission.receiptSaved === true,
      publicWrites: attempted ? 1 : 0,
      lastPublicWriteAt: attempted
        ? (heartbeatState.lastPublicWriteAt ?? submittedAt)
        : current.lastPublicWriteAt,
      pendingHeartbeatCompletion,
      heartbeatState,
      subrequestBudgetSnapshot
    };
  });

  if (!persisted || typeof persisted.status !== 'string' ||
      !persisted.subrequestBudgetSnapshot || persisted.actionId !== actionId) {
    throw new TypeError('durable public-action submission checkpoint is invalid');
  }
  const needsReadback = ['submitted', 'readback-recovery-pending'].includes(persisted.status);
  const next = advanceHeartbeatWorkflowEnvelope(current, {
    phase: needsReadback ? 'public-readback' : 'notification-page',
    workUnit: needsReadback ? { kind: 'public-readback', recordId: actionId } : null,
    cursor: current.cursor,
    completedWorkUnit: true,
    publicWrites: current.publicWrites + Math.min(1, persisted.publicWrites ?? 0),
    lastPublicWriteAt: (persisted.publicWrites ?? 0) > 0
      ? persisted.lastPublicWriteAt ?? current.lastPublicWriteAt
      : current.lastPublicWriteAt,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({ ...persisted, envelope: next, stepName });
}

/** GET-only recovery for the exact job and saved public-action intent. */
export async function runPublicActionReadbackStep({
  step,
  envelope,
  env,
  heartbeatState,
  pendingHeartbeatCompletion = null,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function' || typeof runtimeFactory !== 'function') {
    throw new TypeError('public-action readback requires durable step.do and a runtime factory');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (current.phase !== 'public-readback' || current.workUnit?.kind !== 'public-readback') {
    throw new TypeError('public-action readback requires its selected durable work unit');
  }
  const actionId = current.workUnit.recordId;
  const stepName = getHeartbeatWorkflowStepName(current);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFor(runtimeFactory, env, current);
    const repository = runtime.repository;
    if (typeof repository.getPublicActionIntent !== 'function' ||
        typeof repository.getPublicOutcome !== 'function' ||
        typeof repository.getJob !== 'function') {
      throw new TypeError('public-action readback repository methods are unavailable');
    }
    const marker = typeof repository.getPublicActionSubmission === 'function'
      ? await repository.getPublicActionSubmission(actionId) : null;
    const jobId = marker?.jobId ?? actionId;
    const job = await repository.getJob(jobId);
    const intent = await repository.getPublicActionIntent(actionId);
    if (!job || !intent) {
      return {
        status: 'evidence-unavailable',
        job: safeJob(job),
        heartbeatState: heartbeatState?.activeRun?.runId === current.heartbeatId
          ? heartbeatState : await readHeartbeatLeaseState(repository),
        pendingHeartbeatCompletion: null,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    if (job.id !== actionId || intent.id !== actionId ||
        job.idempotencyKey !== intent.idempotencyKey ||
        job.kind !== intent.kind || job.sourceId !== intent.sourceId) {
      throw new Error('public-action readback job and saved intent do not match exactly');
    }
    if (marker && (marker.actionId !== actionId || marker.jobId !== job.id ||
        marker.idempotencyKey !== intent.idempotencyKey ||
        !['prepared', 'started', 'receipt-saved', 'readback-saved'].includes(marker.state))) {
      throw new Error('public-action readback submission marker conflicts with its exact job and intent');
    }
    // Validate marker-close support only after identity checks, so a mismatched
    // marker is rejected before any unrelated repository capability is required.
    if (marker && typeof repository.completePublicActionSubmissionReadback !== 'function') {
      throw new TypeError('public-action submission marker cannot be closed by this repository');
    }

    const now = validNow(runtime.ports.clock.now());
    const persistedHeartbeatState = heartbeatState?.activeRun?.runId === current.heartbeatId
      ? await readHeartbeatLeaseState(repository)
      : await repository.getHeartbeatState();
    const currentHeartbeatState = heartbeatState?.activeRun?.runId === current.heartbeatId
      ? mergeWorkflowPublicActionHeartbeatState(
          persistedHeartbeatState, heartbeatState, current.heartbeatId
        )
      : persistedHeartbeatState;
    if (!ownsActiveHeartbeatLease(currentHeartbeatState, current.heartbeatId, now)) {
      return {
        status: 'readback-recovery-lease-unavailable',
        job: safeJob(job),
        heartbeatState: currentHeartbeatState ?? heartbeatState ?? null,
        pendingHeartbeatCompletion: null,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
    const existingOutcome = await repository.getPublicOutcome(actionId);
    if (existingOutcome && (existingOutcome.actionId !== actionId ||
        existingOutcome.idempotencyKey !== intent.idempotencyKey)) {
      throw new Error('public-action readback outcome conflicts with its exact saved intent');
    }
    const legacyVisibleWithoutVisibilityProof = existingOutcome?.resolution?.state === 'visible' &&
      !hasPersistedPublicVisibilityProof(job.kind, existingOutcome.publicReadbackEvidence);
    let outcome = null;
    if (existingOutcome && existingOutcome.resolution?.state !== 'uncertain' &&
        !legacyVisibleWithoutVisibilityProof) {
      const usageReservationId = existingOutcome.submissionEvidence?.usageReservationId ??
        marker?.usageReservationId ?? null;
      await settlePublicActionUsageWorkUnit({
        storage: runtime.ports.storage,
        ledger: runtime.ports.ledger,
        reservation: usageReservationId ? { id: usageReservationId } : null,
        publicReadback: existingOutcome.publicReadback,
        resolution: existingOutcome.resolution
      });
      let resolvedJob = job;
      const resolution = existingOutcome.resolution;
      if (!['completed', 'failed'].includes(job.state) &&
          !(resolution.state === 'visible' && job.reason === 'writing-example-capture-pending') &&
          !(resolution.state === 'not-visible' && job.state === 'held')) {
        if (resolution.state === 'visible') {
          resolvedJob = transitionJob(job, 'completed', {
            reason: 'public-readback-confirmed-during-recovery'
          });
        } else if (resolution.state === 'not-visible') {
          resolvedJob = transitionJob(job, 'held', {
            reason: resolution.retryable
              ? 'public-action-not-sent-requires-new-intent' : resolution.reason
          });
        }
        if (resolvedJob !== job) {
          const saved = await repository.updateJob(resolvedJob);
          if (saved !== true) throw new Error('public-action recovered job state was not saved');
        }
      }
      let completed = { status: 'not-required' };
      if (marker) {
        completed = await repository.completePublicActionSubmissionReadback(
          actionId, resolution, now
        );
        if (!['completed', 'already-completed'].includes(completed?.status)) {
          throw new Error('saved public-action outcome could not close its submission marker');
        }
      }
      outcome = {
        status: 'processed',
        job: resolvedJob,
        resolution,
        publicReadback: existingOutcome.publicReadback,
        publicVerificationStatus: existingOutcome.publicReadbackEvidence?.verificationStatus ?? 'unknown',
        publicReadbackEvidence: existingOutcome.publicReadbackEvidence ?? null,
        readbackOnlyRecovery: true,
        readbackPerformed: false,
        nextAttemptAt: resolvedJob.nextAttemptAt ?? null
      };
    } else {
      // An interrupted preparation can leave its exact intent in queued,
      // deferred or running state before the prepared marker is checkpointed.
      // No marker means the submission step never authorised a POST; reconcile
      // by GET only and recover any exact pending reservation by job/bucket/day.
      const orphanedIntent = !marker && !existingOutcome &&
        ['queued', 'deferred', 'running', 'held'].includes(job.state) &&
        intent.id === actionId && intent.idempotencyKey === job.idempotencyKey &&
        intent.kind === job.kind && intent.sourceId === job.sourceId;
      if (!marker && !existingOutcome && !orphanedIntent) {
        return {
          status: 'evidence-unavailable',
          job: safeJob(job),
          heartbeatState: currentHeartbeatState,
          pendingHeartbeatCompletion: null,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        };
      }
      const savedReceipt = marker?.receipt ?? null;
      const recoveryReason = marker
        ? 'public-action-submission-marker-recovery'
        : 'orphaned-public-action-intent-recovery';
      const previousOutcome = existingOutcome
        ? legacyVisibleWithoutVisibilityProof
          ? {
              ...existingOutcome,
              // A legacy terminal state without an exact public listing is
              // rechecked GET-only. Badge absence alone does not undo visibility.
              transportOutcome: ['accepted', 'timeout', 'unknown-before-recovery']
                .includes(existingOutcome.transportOutcome)
                ? existingOutcome.transportOutcome : 'unknown-before-recovery',
              resolution: {
                state: 'uncertain',
                retryable: false,
                reason: 'legacy-visible-outcome-without-public-visibility-proof'
              }
            }
          : existingOutcome
        : {
            actionId,
            idempotencyKey: intent.idempotencyKey,
            transportOutcome: savedReceipt?.transportOutcome ?? 'unknown-before-recovery',
            publicReadback: 'unavailable',
            publicReadbackEvidence: {
              available: false,
              visible: false,
              verificationStatus: 'unknown',
              evidence: recoveryReason
            },
            submissionEvidence: {
              ...(savedReceipt?.submissionResult ?? {}),
              ...(marker?.usageReservationId ? { usageReservationId: marker.usageReservationId } : {})
            },
            resolution: {
              state: 'uncertain',
              retryable: false,
              reason: recoveryReason
            }
          };
      outcome = await reconcileUncertainPublicAction({
        jobs: [job],
        heartbeatState: currentHeartbeatState ?? heartbeatState ?? null,
        logicalHeartbeatId: current.heartbeatId
      }, runtime.ports, job, intent, previousOutcome, now, Date.parse(now));
      outcome = {
        ...outcome,
        readbackPerformed: outcome?.readbackPerformed === true
      };
    }
    const resolution = outcome?.resolution ?? existingOutcome?.resolution ?? null;
    const completion = recoveredHeartbeatCompletion(current, now, resolution, pendingHeartbeatCompletion);
    return {
      status: outcome?.status ?? 'not-required',
      job: safeJob(outcome?.job ?? job),
      actionId,
      resolution,
      publicReadback: outcome?.publicReadback ?? existingOutcome?.publicReadback ?? null,
      publicVerificationStatus: outcome?.publicVerificationStatus ??
        outcome?.publicReadbackEvidence?.verificationStatus ??
        existingOutcome?.publicReadbackEvidence?.verificationStatus ?? 'unknown',
      publicReadbackEvidence: outcome?.publicReadbackEvidence ??
        existingOutcome?.publicReadbackEvidence ?? null,
      readbackOnlyRecovery: outcome?.readbackOnlyRecovery === true,
      readbackPerformed: outcome?.readbackPerformed === true,
      nextAttemptAt: outcome?.nextAttemptAt ?? job.nextAttemptAt ?? null,
      heartbeatState: currentHeartbeatState ?? heartbeatState ?? null,
      pendingHeartbeatCompletion: completion,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });
  if (!persisted || typeof persisted.status !== 'string' || !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable public-action readback checkpoint is invalid');
  }
  let subrequestBudgetSnapshot = persisted.subrequestBudgetSnapshot;
  if (persisted.readbackPerformed === true) {
    // This coordinator performs GET-only reconciliation. Every public-action
    // kind uses the isolated recovery client; fresh writes retain the seven-request
    // authoritative lane and its immediate-readback reserve.
    subrequestBudgetSnapshot = consumeWorkflowRequestLane(
      subrequestBudgetSnapshot, current.subrequestBudgetSnapshot, 'readback-recovery'
    );
  }
  const next = advanceHeartbeatWorkflowEnvelope(current, {
    phase: 'notification-page',
    workUnit: null,
    cursor: current.cursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot
  });
  return Object.freeze({ ...persisted, envelope: next, stepName });
}

/** Finalise the heartbeat only after the Workflow research lane has returned. */
export async function runPublicActionHeartbeatCompletionStep({
  step,
  envelope,
  env,
  heartbeatState,
  pendingHeartbeatCompletion,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function' || typeof runtimeFactory !== 'function') {
    throw new TypeError('heartbeat completion requires durable step.do and a runtime factory');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (!pendingHeartbeatCompletion) {
    return Object.freeze({ status: 'not-pending', envelope: current });
  }
  const active = createHeartbeatWorkflowEnvelope({ ...current, phase: 'report', workUnit: null });
  const stepName = getHeartbeatWorkflowStepName(active);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFor(runtimeFactory, env, current);
    const currentHeartbeatState = heartbeatState?.activeRun?.runId === current.heartbeatId
      ? heartbeatState : await runtime.repository.getHeartbeatState();
    const result = await completeHeartbeatAfterResearch({
      runId: current.heartbeatId,
      heartbeatState: currentHeartbeatState,
      pendingHeartbeatCompletion,
      researchPhaseInvokedThisStep: true
    }, runtime.ports, { pendingHeartbeatCompletion });
    return { status: result.status, heartbeatFinishedAt: result.heartbeatFinishedAt ?? pendingHeartbeatCompletion.finishedAt };
  });
  if (!persisted || typeof persisted.status !== 'string') {
    throw new TypeError('heartbeat completion checkpoint is invalid');
  }
  const next = advanceHeartbeatWorkflowEnvelope(active, {
    phase: 'complete',
    workUnit: null,
    cursor: current.cursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
  });
  return Object.freeze({ ...persisted, envelope: next, stepName });
}
