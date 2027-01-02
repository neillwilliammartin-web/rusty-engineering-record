import { createJob, transitionJob } from '../domain/jobs.js';
import { createPublicActionSubmissionReceipt, safePublicSubmissionResult } from '../domain/public-action-submission.js';
import { COMMENT_POLICY } from '../domain/comment-policy.js';
import { isD1DailyResourceLimitError } from '../persistence/d1-resource-errors.js';
import { saveResearchRecordWithTransientRetry } from '../persistence/research-record-retry.js';
import { createPublicActionIntent, resolvePublicAction, PUBLIC_ACTION_MIN_GAP_MS, POST_COOLDOWN_MS } from '../domain/public-actions.js';
import { canPublishPost, POST_DRAFT_RECOVERY_VERSION } from '../domain/post-slots.js';
import { acquireHeartbeatLease, completeHeartbeat, isHeartbeatLeaseContinuationValid } from '../domain/heartbeat.js';
import { getBudgetDecision, reserveUsage, settleUsage, holdUnknownUsage } from '../domain/resource-ledger.js';
import { getLondonDate } from '../domain/time.js';
import { sortWorkByPriority } from './priority.js';
import { reserveIdeaForPost } from '../content/idea-service.js';
import { selectPostDraft, createAiPostDraft } from '../content/post-writer.js';
import { MOLTBOOK_POST_BODY_MAX_CHARACTERS } from '../domain/moltbook-limits.js';
import { buildInspirationContext, createCreativeUseRecord } from '../content/inspiration-context.js';
import { buildWritingQualityFeedbackRules } from '../content/writing-quality-feedback.js';
import { EDITORIAL_SCORE_RULES, WRITING_LESSON_GUIDANCE, selectReusableWritingExamples } from '../content/writing-quality-spec.js';
import { moltbookWritingPlaybook } from '../content/moltbook-performance-guidance.js';
import { executeCommunityActionJob } from './community-action-executor.js';
import { getSharedCommentReplyBudget } from '../domain/shared-comment-reply-budget.js';
import { getProfileCommentPacingHold } from '../domain/profile-comment-pacing.js';
import { DISCUSSION_MAX_AGE_HOURS } from '../research/discussion-candidate-policy.js';
import { hasUnverifiedCryptoPaymentInstruction } from '../content/moltbook-comment-draft.js';
import { MAX_COMMENT_ACTIONS_PER_HEARTBEAT, canAttemptCommentAction, commentActionsUsed, recordCommentActionAttempt } from '../domain/comment-heartbeat-limit.js';

const NOTIFICATION_REPLY_FAIRNESS_DELAY_MS = 30 * 60_000;
// Keep a missed scheduled slot recoverable through the same-day window and
// for less than 24 hours into the next London day; never publish stale slots.
const POST_RECOVERY_WINDOW_MS = 24 * 60 * 60_000;
const SCHEDULED_POST_REPAIR_LIMIT = 0;
const MAX_STALE_DISCUSSION_JOBS_EXPIRED_PER_RUN = 50;
const COMMENT_JOB_IMMEDIATE_WINDOW_MS = 30 * 60_000;
const PUBLIC_ACTION_KINDS = new Set(['post', 'ordinary-comment', 'notification-reply', 'follow-agent', 'thread-participation']);
const READBACK_HELD_POST_EXPIRY_REASONS = new Set([
  'public-readback-not-confirmed',
  'public-readback-unavailable'
]);

function resolveEffectiveWorkProfile(input) {
  const explicitProfile = ['a', 'b', 'all'].includes(input?.workProfile) ? input.workProfile : null;
  // A continuation may be awakened by a later natural Cron slot while
  // retaining the original logical heartbeat ID/slot. Route that wake by its
  // own UTC slot, not by the older logical heartbeat slot.
  const scheduledAt = input?.isContinuation === true && input?.wakeSlot
    ? Date.parse(input.wakeSlot)
    : Number.isFinite(input?.scheduledTime)
      ? input.scheduledTime
      : Date.parse(input?.scheduledAt ?? input?.scheduledSlot ?? input?.wakeSlot ?? '');
  const minute = Number.isFinite(scheduledAt) ? new Date(scheduledAt).getUTCMinutes() : null;
  const scheduledProfile = minute === 15 ? 'a' : minute === 45 ? 'b' : null;
  if (scheduledProfile && explicitProfile && explicitProfile !== 'all' &&
      explicitProfile !== scheduledProfile) {
    throw new TypeError('heartbeat work profile does not match its natural UTC schedule slot');
  }
  return scheduledProfile ?? explicitProfile ?? 'all';
}

function isNotificationOnlyBudgetDiagnostics(diagnostics) {
  if (diagnostics?.actionKind !== 'notification-reply' || diagnostics.sharedBudget) return false;
  const buckets = Array.isArray(diagnostics.limitingBuckets) ? diagnostics.limitingBuckets : [];
  return buckets.length > 0 && buckets.every(bucket => bucket === 'notificationReplies');
}

function hasSharedCommentReplyBudgetEvidence(diagnostics) {
  return Boolean(diagnostics?.sharedBudget) ||
    (Array.isArray(diagnostics?.limitingBuckets) && diagnostics.limitingBuckets.includes('commentReplyAttempts'));
}

export const POST_DRAFT_QA_GUIDANCE = WRITING_LESSON_GUIDANCE;

export function postDraftQaRules(feedback) {
  const errors = Array.isArray(feedback?.errors)
    ? [...new Set(feedback.errors.filter(error => Object.hasOwn(POST_DRAFT_QA_GUIDANCE, error)))]
    : [];
  return errors.map(error => POST_DRAFT_QA_GUIDANCE[error]).filter(Boolean).slice(0, 3);
}

export function postDraftQaInstruction(feedback) {
  const errors = Array.isArray(feedback?.errors)
    ? [...new Set(feedback.errors.filter(error => Object.hasOwn(POST_DRAFT_QA_GUIDANCE, error)))]
    : [];
  if (!errors.length) return '';
  return ' Previous automated draft QA findings: ' +
    errors.map(error => POST_DRAFT_QA_GUIDANCE[error]).join(' ') +
    ' Correct every listed issue in this new draft. Do not mention the checks or refer to the previous attempt.';
}

function isPostCountReadbackUnavailable(heartbeatState, utcDate) {
  return heartbeatState?.postCountReadbackStatusByUtcDate?.[utcDate] === 'unavailable';
}

function postRepairAccounting(job, generated) {
  const limit = SCHEDULED_POST_REPAIR_LIMIT;
  const boundedCount = value => {
    const count = Number(value ?? 0);
    return Number.isFinite(count) ? Math.max(0, Math.min(limit, Math.trunc(count))) : 0;
  };
  const priorRepairs = boundedCount(job.payload?.postDraftAttemptCount);
  const currentRepairs = boundedCount(generated?.repairAttempts);
  return {
    repairsUsed: Math.min(limit, priorRepairs + currentRepairs),
    draftAttemptCount: 1 + priorRepairs + currentRepairs
  };
}

function recreateJob(job, { state, reason, nextAttemptAt = null, payload }) {
  return createJob({
    id: job.id,
    idempotencyKey: job.idempotencyKey,
    priority: job.priority,
    state,
    reason,
    nextAttemptAt,
    kind: job.kind,
    sourceId: job.sourceId,
    payload,
    scheduledAt: job.scheduledAt,
    createdAt: job.createdAt
  });
}

async function persistPostDraftRecord(ports, record) {
  return saveResearchRecordWithTransientRetry(ports.researchRepository, record);
}

async function persistVerifiedWritingExample(ports, job, intent, publicReadback, evidence, resolution, now) {
  const isPost = job?.kind === 'post';
  const isComment = ['ordinary-comment', 'notification-reply', 'thread-participation'].includes(job?.kind);
  const contentType = isPost ? 'post' : isComment ? 'comment' : null;
  const review = isPost
    ? job?.payload?.postDraftEditorialReview
    : job?.payload?.commentDraftEditorialReview;
  const text = isPost
    ? job?.payload?.text
    : job?.payload?.text ?? job?.payload?.commentText;
  const stableDraftId = isPost ? job?.payload?.postDraftId : job?.id;
  const remoteId = evidence?.remoteId;
  const listingConfirmed = isPost
    ? evidence?.profileListed === true && evidence?.renderedListed === true &&
      ['anonymous-rendered-public-profile-posts-tab-and-api',
        'rendered-public-profile-posts-tab-and-api'].includes(evidence?.profileReadbackSource)
    : evidence?.threadListed === true &&
      typeof evidence?.readbackSource === 'string' &&
      evidence.readbackSource.includes('+rendered-public-post-page');
  const renderedBadgeConfirmed = evidence?.renderedVerificationStatus === 'verified' &&
    evidence?.renderedBadgeEvidence?.found === true &&
    evidence?.renderedBadgeEvidence?.verified === true &&
    (!isComment || evidence.renderedBadgeEvidence.commentId === remoteId);
  const verificationConfirmed = isComment
    ? evidence?.verificationStatus === 'verified'
    : evidence?.verificationStatus === 'verified';
  const exactPublicProof = Boolean(contentType) &&
    resolution?.state === 'visible' &&
    publicReadback === 'visible' &&
    evidence?.available === true &&
    evidence?.visible === true &&
    listingConfirmed &&
    renderedBadgeConfirmed &&
    verificationConfirmed &&
    typeof remoteId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(remoteId);
  if (!exactPublicProof || review?.passed !== true ||
      !['gold', 'silver'].includes(review.tier) ||
      typeof stableDraftId !== 'string' || !stableDraftId ||
      typeof text !== 'string' || !text.trim()) return null;

  const lane = contentType === 'post' ? 'writing-quality-post' : 'writing-quality-reply';
  return persistPostDraftRecord(ports, {
    id: 'writing-quality-example:' + contentType + ':' + stableDraftId,
    kind: 'writing-quality-example',
    lane,
    subjectId: job.id,
    createdAt: now,
    status: 'approved',
    contentType,
    tier: review.tier,
    scores: review.scores ?? null,
    text: text.trim().slice(0, 220),
    publicEvidence: {
      available: true,
      visible: true,
      actionId: intent.id,
      remoteId,
      verificationStatus: evidence.verificationStatus,
      renderedVerificationStatus: evidence.renderedVerificationStatus,
      renderedBadgeEvidence: {
        source: typeof evidence.renderedBadgeEvidence.source === 'string'
          ? evidence.renderedBadgeEvidence.source.slice(0, 80) : 'public-post-page-html',
        found: true,
        verified: true,
        ...(typeof evidence.renderedBadgeEvidence.commentId === 'string'
          ? { commentId: evidence.renderedBadgeEvidence.commentId.slice(0, 128) } : {}),
        ...(typeof evidence.renderedBadgeEvidence.evidence === 'string'
          ? { evidence: evidence.renderedBadgeEvidence.evidence.slice(0, 180) } : {})
      },
      profileListed: evidence.profileListed === true,
      renderedListed: typeof evidence.renderedListed === 'boolean' ? evidence.renderedListed : null,
      profileReadbackSource: typeof evidence.profileReadbackSource === 'string' ? evidence.profileReadbackSource : null,
      threadListed: evidence.threadListed === true,
      readbackSource: typeof evidence.readbackSource === 'string' ? evidence.readbackSource : null,
      readbackAt: evidence.readbackAt ?? now,
      evidence: typeof evidence.evidence === 'string'
        ? evidence.evidence.slice(0, 240) : 'exact-public-readback-confirmed'
    },
    instruction: 'Study craft only; never copy wording, jokes or distinctive phrasing.'
  });
}

async function persistPostDraftLearning(ports, { job, now, errors, attemptCount, reason, responseDiagnostics, editorialReview }) {
  const diagnosticReasons = [...new Set((Array.isArray(errors) ? errors : [])
    .filter(error => Object.hasOwn(POST_DRAFT_QA_GUIDANCE, error)))].slice(0, 8);
  if (!diagnosticReasons.length) return false;
  return persistPostDraftRecord(ports, {
    id: 'writing-draft-learning:post:' + job.id + ':' + crypto.randomUUID(),
    kind: 'writing-draft-learning',
    lane: 'writing-quality',
    subjectId: job.id,
    createdAt: now,
    status: 'rejected',
    contentType: 'post',
    purpose: 'scheduled-post',
    jobId: job.id,
    rejection: reason ?? 'post-draft-quality-rejected',
    attemptCount,
    firstPass: attemptCount === 1,
    providerModel: typeof responseDiagnostics?.providerModel === 'string' ? responseDiagnostics.providerModel : null,
    diagnosticReasons,
    ...(editorialReview && typeof editorialReview === 'object' ? {
      editorialReview: {
        scores: editorialReview.scores ?? null,
        total: Number.isFinite(editorialReview.total) ? editorialReview.total : null,
        tier: editorialReview.tier ?? 'rejected',
        failedCategories: Array.isArray(editorialReview.failedCategories) ? editorialReview.failedCategories.slice(0, 4) : []
      }
    } : {}),
    ...(responseDiagnostics && typeof responseDiagnostics === 'object' ? {
      responseDiagnostics: {
        failureClass: responseDiagnostics.failureClass ?? null,
        completionState: responseDiagnostics.completionState ?? null,
        finishReason: responseDiagnostics.finishReason ?? null,
        incompleteReason: responseDiagnostics.incompleteReason ?? null,
        responseShape: Array.isArray(responseDiagnostics.responseShape)
          ? responseDiagnostics.responseShape.slice(0, 5) : responseDiagnostics.responseShape ?? null,
        textCharacters: Number.isFinite(responseDiagnostics.textCharacters) ? responseDiagnostics.textCharacters : null,
        inputTokens: Number.isFinite(responseDiagnostics.inputTokens) ? responseDiagnostics.inputTokens : null,
        outputTokens: Number.isFinite(responseDiagnostics.outputTokens) ? responseDiagnostics.outputTokens : null
      }
    } : {})
  });
}

function timestamp(value) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError('valid timestamp required');
  return new Date(ms).toISOString();
}

function isDue(job, nowMs) {
  if (!['queued', 'deferred'].includes(job.state)) return false;
  if (job.scheduledAt && Date.parse(job.scheduledAt) > nowMs) return false;
  if (job.nextAttemptAt && Date.parse(job.nextAttemptAt) > nowMs) return false;
  return true;
}

function nextUtcMidnight(value) {
  const date = new Date(Date.parse(timestamp(value)));
  return new Date(Date.UTC(
    date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0, 0
  )).toISOString();
}

function nextOfficialCronWake(nowMs) {
  const next = new Date(nowMs);
  next.setUTCSeconds(0, 0);
  const minute = next.getUTCMinutes();
  if (minute < 15) next.setUTCMinutes(15);
  else if (minute < 45) next.setUTCMinutes(45);
  else next.setUTCHours(next.getUTCHours() + 1, 15, 0, 0);
  return next.toISOString();
}

const PUBLIC_READBACK_RECOVERY_INTERVAL_MS = 30 * 60_000;

function publicProfileListCounts(publicFeed) {
  const posts = Array.isArray(publicFeed?.posts) ? publicFeed.posts
    : Array.isArray(publicFeed?.recentPosts) ? publicFeed.recentPosts : null;
  const comments = Array.isArray(publicFeed?.comments) ? publicFeed.comments
    : Array.isArray(publicFeed?.recentComments) ? publicFeed.recentComments : null;
  return {
    publicListedPostsCount: posts ? posts.filter(item => item?.publiclyListed === true).length : null,
    publicListedCommentsCount: comments ? comments.filter(item => item?.publiclyListed === true).length : null,
    publicListedVerifiedPostsCount: posts ? posts.filter(item => item?.publiclyListed === true && item?.verificationPassed === true).length : null,
    publicListedVerifiedCommentsCount: comments ? comments.filter(item => item?.publiclyListed === true && item?.verificationStatus === 'verified').length : null
  };
}
const MAX_PUBLIC_READBACK_RECOVERY_CHECKS = 6;

const PUBLIC_ACTION_PAYLOAD_FIELDS = Object.freeze({
  post: ['text', 'content', 'submolt', 'title', 'ideaPremise', 'url'],
  'ordinary-comment': ['postId', 'text', 'content', 'parentCommentId', 'parent_id'],
  'notification-reply': ['postId', 'text', 'content', 'parentCommentId', 'parent_id'],
  'thread-participation': ['threadId', 'commentText', 'parentCommentId', 'submolt'],
  'follow-agent': ['agentName'],
  vote: ['targetType', 'targetId', 'direction']
});

// Only route to communities confirmed to exist on Rusty's public Moltbook profile.
const POST_SUBMOLT_BY_CATEGORY = Object.freeze({
  'local-government': 'shitposts',
  transport: 'shitposts',
  workplace: 'productivity',
  money: 'finance',
  technology: 'technology',
  food: 'shitposts',
  pets: 'shitposts',
  housing: 'shitposts',
  shopping: 'shitposts',
  internet: 'technology',
  'public-services': 'shitposts',
  queues: 'shitposts',
  holidays: 'travel',
  diy: 'buildlogs',
  weather: 'shitposts',
  etiquette: 'shitposts',
  education: 'todayilearned',
  entertainment: 'general',
  delivery: 'shitposts',
  relationships: 'shitposts',
  'health-admin': 'general',
  sport: 'gaming',
  workshops: 'buildlogs'
});

export function selectPostSubmolt(category) {
  const key = typeof category === 'string' ? category.trim().toLowerCase() : '';
  return POST_SUBMOLT_BY_CATEGORY[key] ?? 'general';
}

function savedIntentMatchesJob(savedIntent, candidateIntent) {
  if (!savedIntent || savedIntent.id !== candidateIntent.id ||
      savedIntent.idempotencyKey !== candidateIntent.idempotencyKey ||
      savedIntent.kind !== candidateIntent.kind ||
      savedIntent.sourceId !== candidateIntent.sourceId) return false;
  const savedPayload = savedIntent.payload && typeof savedIntent.payload === 'object'
    ? savedIntent.payload : {};
  const candidatePayload = candidateIntent.payload ?? {};
  // Match only fields that determine the actual public request. Draft/research
  // metadata can legitimately change during recovery and must not block a
  // readback of the immutable saved intent. Unknown action kinds fail closed.
  const identityFields = PUBLIC_ACTION_PAYLOAD_FIELDS[savedIntent.kind];
  return identityFields
    ? identityFields.every(key => JSON.stringify(savedPayload[key] ?? null) === JSON.stringify(candidatePayload[key] ?? null))
    : Object.entries(savedPayload).every(([key, value]) =>
        JSON.stringify(value) === JSON.stringify(candidatePayload[key]));
}

function isVerifiedPostOutcome(job, outcome) {
  if (job?.kind !== 'post') return true;
  const evidence = outcome?.publicReadbackEvidence ?? {};
  const badge = evidence.renderedBadgeEvidence ?? {};
  return outcome?.publicReadback === 'visible' &&
    evidence.available === true &&
    evidence.visible === true &&
    evidence.profileListed === true &&
    evidence.renderedListed === true &&
    ['anonymous-rendered-public-profile-posts-tab-and-api', 'rendered-public-profile-posts-tab-and-api']
      .includes(evidence.profileReadbackSource) &&
    evidence.verificationStatus === 'verified' &&
    evidence.renderedVerificationStatus === 'verified' &&
    badge.found === true &&
    badge.verified === true;
}

function hasExactPublicListing(job, outcome) {
  const evidence = outcome?.publicReadbackEvidence ?? {};
  if (!['visible', 'visible-unverified'].includes(outcome?.publicReadback) ||
      evidence.available !== true || evidence.visible !== true) return false;
  if (job?.kind === 'post') {
    return evidence.profileListed === true && evidence.renderedListed === true &&
      ['anonymous-rendered-public-profile-posts-tab-and-api',
        'rendered-public-profile-posts-tab-and-api'].includes(evidence.profileReadbackSource);
  }
  if (!['ordinary-comment', 'notification-reply', 'thread-participation'].includes(job?.kind)) return false;
  const validRemoteId = typeof evidence.remoteId === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/u.test(evidence.remoteId);
  const submittedRemoteId = outcome?.submissionEvidence?.remoteId;
  const remoteIdMatches = validRemoteId &&
    (typeof submittedRemoteId !== 'string' || submittedRemoteId === evidence.remoteId);
  if (!remoteIdMatches) return false;
  const listedInThread = evidence.threadListed === true ||
    (evidence.profileListed === true && evidence.parentRelationConfirmed === true);
  const exactRenderedCard = evidence.renderedBadgeEvidence?.found === true &&
    evidence.renderedBadgeEvidence.commentId === evidence.remoteId;
  return listedInThread || exactRenderedCard;
}

function isPubliclyVisiblePostOutcome(job, outcome) {
  // Exact rendered profile listing proves publication; the badge is separate metadata.
  return job?.kind === 'post' && hasExactPublicListing(job, outcome);
}

function isPubliclyVisibleCommentOutcome(job, outcome) {
  // Exact thread/parent listing or a matching rendered comment card proves publication.
  return hasExactPublicListing(job, outcome);
}

function isVerifiedCommentOutcome(job, outcome) {
  if (!['ordinary-comment', 'notification-reply', 'thread-participation'].includes(job?.kind)) return false;
  const evidence = outcome?.publicReadbackEvidence ?? {};
  const badge = evidence.renderedBadgeEvidence ?? {};
  const listedInThread = evidence.threadListed === true ||
    (evidence.profileListed === true && evidence.parentRelationConfirmed === true);
  const validRemoteId = typeof evidence.remoteId === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/u.test(evidence.remoteId);
  const renderedReadbackSources = [
    'anonymous-public-thread-comments+rendered-public-post-page',
    'anonymous-public-thread-comments-retry+rendered-public-post-page',
    'public-agent-profile-comments+rendered-public-post-page',
    'anonymous-public-agent-comments+rendered-public-post-page',
    'authenticated-thread-comments+rendered-public-post-page',
    'public-thread-comments-fallback+rendered-public-post-page'
  ];
  return outcome?.publicReadback === 'visible' &&
    evidence.available === true &&
    evidence.visible === true &&
    listedInThread &&
    renderedReadbackSources.includes(evidence.readbackSource) &&
    evidence.verificationStatus === 'verified' &&
    evidence.renderedVerificationStatus === 'verified' &&
    validRemoteId &&
    badge.found === true &&
    badge.verified === true &&
    badge.commentId === evidence.remoteId;
}

function deferWritingExampleCapture(job, nowMs) {
  const attempts = Math.max(0, Number(job.payload?.writingExampleCaptureAttempts ?? 0)) + 1;
  const exhausted = attempts >= 6;
  return recreateJob(job, {
    state: exhausted ? 'held' : 'deferred',
    reason: exhausted ? 'writing-example-capture-exhausted' : 'writing-example-capture-pending',
    nextAttemptAt: exhausted ? null : new Date(nowMs + PUBLIC_READBACK_RECOVERY_INTERVAL_MS).toISOString(),
    payload: { ...(job.payload ?? {}), writingExampleCaptureAttempts: attempts }
  });
}

export async function reconcileUncertainPublicAction(input, ports, job, intent, previousOutcome, now, nowMs) {
  if (!['post', 'ordinary-comment', 'notification-reply', 'thread-participation'].includes(job.kind) ||
      !previousOutcome || previousOutcome.resolution?.state !== 'uncertain' ||
      !['accepted', 'timeout', 'unknown-before-recovery', 'not-sent', 'rejected', 'disabled'].includes(previousOutcome.transportOutcome)) return null;

  let ready = job;
  if (job.state === 'completed') {
    // Legacy releases could mark a post complete while its challenge was
    // still pending. Reopen only the local job state for readback-only recovery.
    ready = createJob({ ...job, state: 'queued', reason: 'public-readback-recovery-ready', nextAttemptAt: null });
    await replaceAndSave(input, ports, job, ready);
  } else if (job.state === 'held' || job.state === 'deferred') {
    ready = transitionJob(job, 'queued', {
      reason: 'public-readback-recovery-ready',
      nextAttemptAt: null
    });
    await replaceAndSave(input, ports, job, ready);
  }
  // A started submission marker can outlive the Worker invocation while
  // its owning job remains running. Reuse that state rather than attempting
  // the invalid running -> running transition; only reopen terminal/deferred
  // recovery states above.
  const running = ready.state === 'running'
    ? ready
    : transitionJob(ready, 'running', { reason: 'public-readback-only-recovery' });
  if (running !== ready) await replaceAndSave(input, ports, ready, running);

  let submissionEvidence = previousOutcome.submissionEvidence ?? null;
  let effectiveTransportOutcome = previousOutcome.transportOutcome;
  let usageReservationId = submissionEvidence?.usageReservationId ?? null;
  if (typeof ports.storage.getPublicActionSubmission === 'function') {
    const marker = await ports.storage.getPublicActionSubmission(intent.id);
    if (marker) {
      usageReservationId ??= marker.usageReservationId ?? null;
      if (!submissionEvidence && marker.receipt?.submissionResult &&
          typeof marker.receipt.submissionResult === 'object') {
        submissionEvidence = marker.receipt.submissionResult;
      }
      if (effectiveTransportOutcome === 'unknown-before-recovery' &&
          ['accepted', 'not-sent', 'rejected', 'timeout', 'disabled'].includes(marker.receipt?.transportOutcome)) {
        effectiveTransportOutcome = marker.receipt.transportOutcome;
      }
    }
  }
  // Preparation can stop after the intent or usage reservation is durable but
  // before the submission marker is created. Recover the one exact outstanding
  // reservation by job, bucket and UTC day so readback can settle or hold it.
  // Ambiguous matches fail closed; never guess which allowance to settle.
  if (!usageReservationId && ['ordinary-comment', 'notification-reply'].includes(job.kind) &&
      typeof ports.storage.getPendingUsageReservationForJob === 'function') {
    const bucket = job.kind === 'ordinary-comment' ? 'ordinaryComments' : 'notificationReplies';
    const pending = await ports.storage.getPendingUsageReservationForJob(job.id, bucket);
    if (pending?.status === 'ambiguous') {
      throw new Error('public-action-usage-reservation-ambiguous');
    }
    if (pending?.status === 'found' && typeof pending.reservation?.id === 'string') {
      usageReservationId = pending.reservation.id;
    }
  }
  if (usageReservationId && !submissionEvidence) {
    submissionEvidence = { usageReservationId };
  } else if (usageReservationId && !submissionEvidence.usageReservationId) {
    submissionEvidence = { ...submissionEvidence, usageReservationId };
  }

  let readback = null;
  let readbackAt = now;
  let readbackPerformed = false;
  const definitiveNoPublicResult = ['not-sent', 'rejected', 'disabled'].includes(effectiveTransportOutcome);
  if (definitiveNoPublicResult) {
    // The saved transport receipt is authoritative: no accepted public item
    // exists to discover. Finalise locally without spending a GET or retrying
    // the POST. A retryable not-sent result needs a fresh intent in a later
    // implementation; this marker must not be reused for another submission.
    readback = {
      available: false,
      visible: false,
      verificationStatus: effectiveTransportOutcome === 'disabled' ? 'not-required' : 'unknown',
      evidence: `submission-receipt-confirms-${effectiveTransportOutcome}`
    };
  } else {
    readbackPerformed = true;
    try {
      const savedSubmission = submissionEvidence;
      const submissionForReadback = savedSubmission && typeof savedSubmission === 'object'
        ? {
            ...savedSubmission,
            submittedAt: savedSubmission.submittedAt ?? previousOutcome.recordedAt ?? null
          }
        : savedSubmission;
      if (intent.kind === 'thread-participation' && ports.communityActions?.readback) {
        // Older uncertain replies use the separately reserved recovery lane.
        // This is GET-only reconciliation; it never resubmits the public action.
        readback = await ports.communityActions.readback(intent, submissionForReadback, { recovery: true });
      } else {
        readback = await ports.platform.readPublic(intent.id, intent, submissionForReadback, { recovery: true });
      }
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      // The protected subrequest wrapper rejects an exhausted lane before
      // calling fetch. That blocked attempt consumes no request and must not
      // be charged again by the Workflow envelope after this GET-only step.
      if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && error?.notSent === true) {
        readbackPerformed = false;
      }
      readback = null;
    }
  }
  readbackAt = timestamp(ports.clock.now());

  const commentAction = ['ordinary-comment', 'notification-reply', 'thread-participation'].includes(intent.kind);
  const verificationConfirmed = readback?.verificationStatus === 'verified';
  const validRemoteId = typeof readback?.remoteId === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/u.test(readback.remoteId);
  const submittedRemoteId = typeof submissionEvidence?.remoteId === 'string'
    ? submissionEvidence.remoteId : null;
  const remoteIdMatches = validRemoteId &&
    (submittedRemoteId === null || submittedRemoteId === readback.remoteId);
  const postListingConfirmed = intent.kind !== 'post' || (
    readback?.profileListed === true && readback?.renderedListed === true &&
    ['anonymous-rendered-public-profile-posts-tab-and-api',
      'rendered-public-profile-posts-tab-and-api'].includes(readback?.profileReadbackSource)
  );
  const exactRenderedCommentCard = commentAction &&
    readback?.renderedBadgeEvidence?.found === true &&
    remoteIdMatches &&
    readback.renderedBadgeEvidence.commentId === readback.remoteId;
  const commentListingConfirmed = !commentAction || (
    remoteIdMatches && (
      readback?.threadListed === true ||
      (readback?.profileListed === true && readback?.parentRelationConfirmed === true)
    )
  );
  const commentPublicVisibilityConfirmed = !commentAction || (
    remoteIdMatches && (commentListingConfirmed || exactRenderedCommentCard)
  );
  const renderedBadgeConfirmed = readback?.renderedVerificationStatus === 'verified' &&
    readback?.renderedBadgeEvidence?.found === true &&
    readback?.renderedBadgeEvidence?.verified === true;
  const commentBadgeMatches = !commentAction ||
    (remoteIdMatches && readback.renderedBadgeEvidence?.commentId === readback.remoteId);
  const commentVerificationSources = [
    'anonymous-public-thread-comments+rendered-public-post-page',
    'anonymous-public-thread-comments-retry+rendered-public-post-page',
    'public-agent-profile-comments+rendered-public-post-page',
    'anonymous-public-agent-comments+rendered-public-post-page',
    'authenticated-thread-comments+rendered-public-post-page',
    'public-thread-comments-fallback+rendered-public-post-page'
  ];
  const commentVerificationSourceConfirmed = !commentAction || (
    commentListingConfirmed && commentVerificationSources.includes(readback?.readbackSource)
  );
  const verified = readback?.visible === true && readback?.verified === true &&
    verificationConfirmed && renderedBadgeConfirmed && commentBadgeMatches &&
    commentVerificationSourceConfirmed && postListingConfirmed &&
      (commentListingConfirmed || exactRenderedCommentVisible);
  // Public visibility is publication PASS; badge/challenge state is separate.
  const publicVisibilityConfirmed = intent.kind === 'post'
    ? postListingConfirmed
    : commentAction ? commentPublicVisibilityConfirmed : readback?.visible === true;
  const publicReadback = definitiveNoPublicResult ? 'not-visible'
    : readback?.available === true && readback?.visible === true && publicVisibilityConfirmed
      ? 'visible'
      : readback?.available === false ||
          (readback?.available === true && readback?.visible === true && !publicVisibilityConfirmed)
        ? 'unavailable' : 'not-visible';
  const resolution = resolvePublicAction(intent, effectiveTransportOutcome, publicReadback);
  const remoteId = typeof readback?.remoteId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(readback.remoteId)
    ? readback.remoteId : submissionEvidence?.remoteId ?? null;
  const renderedBadgeEvidence = readback?.renderedBadgeEvidence &&
    typeof readback.renderedBadgeEvidence === 'object'
    ? {
        source: typeof readback.renderedBadgeEvidence.source === 'string'
          ? readback.renderedBadgeEvidence.source.slice(0, 80) : 'public-post-page-html',
        found: readback.renderedBadgeEvidence.found === true,
        verified: readback.renderedBadgeEvidence.verified === true,
        ...(typeof readback.renderedBadgeEvidence.commentId === 'string'
          ? { commentId: readback.renderedBadgeEvidence.commentId.slice(0, 128) } : {}),
        ...(typeof readback.renderedBadgeEvidence.evidence === 'string'
          ? { evidence: readback.renderedBadgeEvidence.evidence.slice(0, 180) } : {})
      }
    : intent.kind === 'post' && readback?.profileListed === true &&
        readback?.renderedListed === true && readback?.renderedVerificationStatus === 'verified'
      ? {
          source: typeof readback.profileReadbackSource === 'string'
            ? readback.profileReadbackSource.slice(0, 80) : 'rendered-public-profile-posts-tab',
          found: true,
          verified: true,
          evidence: 'rendered-public-profile-post-card-green-badge-confirmed'
        }
      : null;
  // Preserve the rendered badge as separate challenge metadata. Exact
  // public listing controls publication status; the badge controls verification only.
  const publicVerificationStatus = verified
    ? 'verified'
    : (commentAction || intent.kind === 'post') && readback?.verificationStatus === 'verified'
      ? 'unverified'
      : typeof readback?.verificationStatus === 'string' ? readback.verificationStatus : 'unknown';
  const publicReadbackEvidence = {
    available: readback?.available === true,
    ...(typeof readback?.authoritative === 'boolean' ? { authoritative: readback.authoritative } : {}),
    visible: readback?.visible === true,
    remoteId,
    verificationStatus: publicVerificationStatus,
    ...(typeof readback?.profileListed === 'boolean' ? { profileListed: readback.profileListed } : {}),
    ...(typeof readback?.renderedListed === 'boolean' ? { renderedListed: readback.renderedListed } : {}),
    ...(typeof readback?.parentRelationConfirmed === 'boolean'
      ? { parentRelationConfirmed: readback.parentRelationConfirmed } : {}),
    ...(readback?.threadListed === true ? { threadListed: true } : {}),
    ...(typeof readback?.profileVerificationStatus === 'string'
      ? { profileVerificationStatus: readback.profileVerificationStatus } : {}),
    ...(typeof readback?.apiVerificationStatus === 'string'
      ? { apiVerificationStatus: readback.apiVerificationStatus } : {}),
    ...(typeof readback?.renderedVerificationStatus === 'string'
      ? { renderedVerificationStatus: readback.renderedVerificationStatus } : {}),
    ...(renderedBadgeEvidence ? { renderedBadgeEvidence } : {}),
    ...(typeof readback?.profileReadbackSource === 'string'
      ? { profileReadbackSource: readback.profileReadbackSource } : {}),
    ...(typeof readback?.readbackSource === 'string' ? { readbackSource: readback.readbackSource } : {}),
    evidence: typeof readback?.evidence === 'string'
      ? readback.evidence.slice(0, 240) : 'readback-evidence-not-provided',
    readbackAt
  };

  let outcomeSaved = false;
  try {
    const persisted = await persistPublicActionOutcomeWorkUnit({
      storage: ports.storage,
      intent,
      transportOutcome: effectiveTransportOutcome,
      submissionResult: submissionEvidence,
      readback: {
        publicReadback,
        publicMetrics: readback?.metrics ?? previousOutcome.publicMetrics ?? {},
        publicReadbackEvidence,
        readbackAt
      },
      resolution,
      reservation: usageReservationId ? { id: usageReservationId } : null
    });
    outcomeSaved = persisted.saved === true || persisted.reused === true;
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    outcomeSaved = false;
  }
  const recoveredUsageActual = ['visible', 'visible-unverified'].includes(publicReadback) ? 1
    : resolution.state === 'not-visible' ? 0 : null;
  if (outcomeSaved && typeof usageReservationId === 'string' &&
      ['ordinary-comment', 'notification-reply'].includes(job.kind)) {
    if (recoveredUsageActual !== null) {
      if (typeof ports.storage.settleUsage === 'function') {
        await ports.storage.settleUsage(usageReservationId, recoveredUsageActual, { usageSource: 'measured' });
      } else if (ports.ledger) {
        settleUsage(ports.ledger, usageReservationId, recoveredUsageActual, { usageSource: 'measured' });
      }
    } else if (resolution.state === 'uncertain') {
      if (typeof ports.storage.markUsageUncertain === 'function') {
        await ports.storage.markUsageUncertain(usageReservationId);
      } else if (ports.ledger) {
        holdUnknownUsage(ports.ledger, usageReservationId);
      }
    }
  }

  const writingQualityExampleSaved = outcomeSaved && resolution.state === 'visible' && publicReadback === 'visible'
    ? await persistVerifiedWritingExample(
        ports, job, intent, publicReadback, publicReadbackEvidence, resolution, readbackAt
      )
    : null;

  const attemptCount = Math.max(0, Number(job.payload?.publicReadbackAttemptCount ?? 0)) + 1;
  const hasMoreChecks = attemptCount < MAX_PUBLIC_READBACK_RECOVERY_CHECKS;
  const nextAttemptAt = hasMoreChecks
    ? new Date(nowMs + PUBLIC_READBACK_RECOVERY_INTERVAL_MS).toISOString()
    : null;

  const submissionWasVerified = submissionEvidence?.verified === true &&
    submissionEvidence?.verificationStatus === 'verified';
  let updated;
  if (outcomeSaved && resolution.state === 'visible' && writingQualityExampleSaved === false) {
    updated = deferWritingExampleCapture(running, nowMs);
  } else if (outcomeSaved && resolution.state === 'visible') {
    updated = transitionJob(running, 'completed', { reason: 'public-readback-confirmed-during-recovery' });
  } else if (outcomeSaved && resolution.state === 'not-visible') {
    const reason = resolution.retryable
      ? 'public-action-not-sent-requires-new-intent'
      : resolution.reason;
    updated = transitionJob(running, 'held', { reason });
  } else if (outcomeSaved && hasMoreChecks) {
    // Readback is observation, never a gate on the next public contribution.
    // Whether the original POST was accepted or timed out, keep its idempotency
    // reservation and schedule GET-only reconciliation; never resubmit it here.
    updated = recreateJob(running, {
      state: 'deferred',
      reason: submissionWasVerified
        ? 'submission-accepted-verification-passed-readback-pending'
        : publicReadback === 'visible-unverified'
          ? 'public-comment-visible-verification-pending'
          : publicReadback === 'not-visible'
            ? 'public-readback-not-confirmed'
            : 'public-readback-unavailable',
      nextAttemptAt,
      payload: { ...(running.payload ?? {}), publicReadbackAttemptCount: attemptCount }
    });
  } else {
    const reason = hasMoreChecks
      ? (publicReadback === 'visible-unverified'
          ? resolution.reason
          : outcomeSaved && publicReadback === 'not-visible'
            ? 'public-readback-not-confirmed' : 'public-readback-unavailable')
      : 'public-readback-recovery-exhausted';
    updated = recreateJob(running, {
      state: 'held',
      reason,
      nextAttemptAt,
      payload: { ...(running.payload ?? {}), publicReadbackAttemptCount: attemptCount }
    });
  }
  await replaceAndSave(input, ports, running, updated);
  if (outcomeSaved) {
    await completePublicSubmissionMarker(
      ports.storage, intent, resolution, readbackAt
    );
  }

  return {
    // A readback-only recovery pass is completed work even when the underlying
    // public action remains safely held pending authoritative evidence.
    status: 'processed',
    job: updated,
    resolution: outcomeSaved ? resolution : {
      state: 'uncertain', retryable: false, reason: 'public-readback-outcome-save-not-confirmed'
    },
    transportOutcome: effectiveTransportOutcome,
    publicReadback,
    verificationRequired: submissionEvidence?.verificationRequired === true,
    verificationStatus: typeof submissionEvidence?.verificationStatus === 'string'
      ? submissionEvidence.verificationStatus : 'unknown',
    publicVerificationStatus: typeof readback?.verificationStatus === 'string'
      ? readback.verificationStatus : 'unknown',
    verificationReason: typeof submissionEvidence?.verificationReason === 'string'
      ? submissionEvidence.verificationReason : null,
    verificationAttemptCount: Number.isInteger(submissionEvidence?.verificationAttemptCount)
      ? submissionEvidence.verificationAttemptCount : 0,
    answerSubmissionAttempted: submissionEvidence?.answerSubmissionAttempted === true ||
      submissionEvidence?.verificationAnswerWasSubmitted === true,
    publicWrites: 0,
    ordinaryCommentsSent: 0,
    publicReadbackEvidence,
    readbackOnlyRecovery: true,
    readbackPerformed,
    ...(writingQualityExampleSaved === null ? {} : { writingQualityExampleSaved }),
    ...(updated.nextAttemptAt ? { nextAttemptAt: updated.nextAttemptAt } : {})
  };
}

function replaceAndSave(input, ports, oldJob, newJob) {
  const index = input.jobs.findIndex((item) => item.id === oldJob.id);
  if (index < 0) throw new Error('job missing from heartbeat queue');
  input.jobs[index] = newJob;
  return ports.storage.updateJob(newJob).then((saved) => {
    if (saved !== true) throw new Error('job-state-save-not-confirmed');
    return newJob;
  });
}

function previousLondonDate(value) {
  const date = new Date(`${value}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

async function preserveOneDayScheduledPostRecovery(input, ports, candidate, now, todayLondon, nowMs, savedIntent = undefined) {
  const scheduledLondonDate = getLondonDate(candidate.scheduledAt);
  if (scheduledLondonDate !== previousLondonDate(todayLondon)) return false;
  if (!['ai-post-exhausted', 'ai-post-daily-neuron-quota-exhausted'].includes(candidate.reason) ||
      !candidate.nextAttemptAt || !isDue(candidate, nowMs)) return false;
  const payload = candidate.payload && typeof candidate.payload === 'object' && !Array.isArray(candidate.payload)
    ? candidate.payload : {};
  const draftAttempts = Number(payload.postDraftAttemptCount ?? 0);
  const technicalRetries = Number(payload.postDraftTechnicalRetryCount ?? 0);
  const recoveryAttempts = Number(payload.postSlotRecoveryAttemptCount ?? 0);
  const hasDraftArtifact = Boolean(payload.postDraftId || payload.text || payload.content);
  const publicIntent = savedIntent === undefined
    ? await ports.storage.getPublicActionIntent(candidate.id)
    : savedIntent;
  if (draftAttempts !== 0 || technicalRetries !== 0 || recoveryAttempts !== 0 ||
      hasDraftArtifact || publicIntent) return false;
  const queued = transitionJob(candidate, 'queued', {
    reason: 'scheduled-post-next-day-recovery-ready',
    nextAttemptAt: null
  });
  const recovered = createJob({
    ...queued,
    payload: {
      ...payload,
      postDraftRecoveryVersion: POST_DRAFT_RECOVERY_VERSION,
      postSlotRecoveryPending: true,
      postSlotRecoveryReadyAt: now,
      postSlotRecoveryAttemptCount: 1
    }
  });
  await replaceAndSave(input, ports, candidate, recovered);
  return true;
}

async function expireStaleScheduledPosts(input, ports, now) {
  const todayLondon = getLondonDate(now);
  const nowMs = Date.parse(now);
  for (const candidate of input.jobs) {
    const queuedOrDeferred = ['queued', 'deferred'].includes(candidate.state);
    const heldForReadback = candidate.state === 'held' &&
      READBACK_HELD_POST_EXPIRY_REASONS.has(candidate.reason);
    if (candidate.kind !== 'post' || (!queuedOrDeferred && !heldForReadback)) continue;
    const postSlotKey = typeof candidate.payload?.postSlotKey === 'string'
      ? candidate.payload.postSlotKey : null;
    const hasPriorEditorialRejection = candidate.reason === 'ai-post-writing-quality-repair-retry' ||
      candidate.reason === 'ai-post-draft-repair-retry' ||
      candidate.reason === 'scheduled-post-editorial-recovery-ready' ||
      candidate.reason === 'ai-post-writing-quality-rejected' ||
      candidate.payload?.postDraftFailureReason === 'ai-post-writing-quality-rejected' ||
      (Array.isArray(candidate.payload?.postDraftQaFeedback?.errors) && candidate.payload.postDraftQaFeedback.errors.length > 0) ||
      Number(candidate.payload?.postDraftRecoveryPreviousAttemptCount ?? 0) > 0;
    if (ports.firstPassOnly && queuedOrDeferred && hasPriorEditorialRejection && postSlotKey) {
      let savedIntent;
      let savedOutcome;
      try {
        if (typeof ports.storage.getPublicActionIntent !== 'function') continue;
        savedIntent = await ports.storage.getPublicActionIntent(candidate.id);
        if (typeof ports.storage.getPublicOutcome === 'function') {
          savedOutcome = await ports.storage.getPublicOutcome(candidate.id);
        }
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        continue;
      }
      if (savedIntent || savedOutcome) continue;
      let savedDraft = null;
      try {
        if (typeof ports.ideaRepository?.getPostDraftBySlot === 'function') {
          savedDraft = await ports.ideaRepository.getPostDraftBySlot(candidate.payload.postSlotKey);
        }
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        continue;
      }
      const savedDraftIsApproved = savedDraft && typeof savedDraft.text === 'string' &&
        savedDraft.text.trim() && savedDraft.editorialReview?.passed === true;
      if (!savedDraftIsApproved) {
        const base = candidate.state === 'deferred' ? transitionJob(candidate, 'queued') : candidate;
        const terminal = recreateJob(base, {
          state: 'held',
          reason: 'ai-post-writing-quality-rejected-terminal',
          nextAttemptAt: null,
          payload: {
            ...(candidate.payload ?? {}),
            postDraftFailureReason: 'ai-post-writing-quality-rejected',
            postSlotRecoveryPending: false
          }
        });
        await replaceAndSave(input, ports, candidate, terminal);
        continue;
      }
    }
    let scheduledLondonDate = null;
    if (typeof candidate.scheduledAt === 'string') {
      try { scheduledLondonDate = getLondonDate(candidate.scheduledAt); }
      catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        scheduledLondonDate = null;
      }
    }
    if (!scheduledLondonDate) {
      // Legacy scheduled-post jobs may predate payload.postSlotKey. Recover
      // their London slot date from durable source/id rather than allowing an
      // old queued job to be backfilled into a later day's heartbeat.
      for (const identity of [postSlotKey, candidate.sourceId, candidate.id]) {
        if (typeof identity !== 'string') continue;
        const keyDate = /(?:^|:)([0-9]{4}-[0-9]{2}-[0-9]{2})(?=:|$)/.exec(identity)?.[1];
        if (keyDate && Number.isFinite(Date.parse(keyDate + 'T12:00:00Z'))) {
          scheduledLondonDate = keyDate;
          break;
        }
      }
    }
    if (!scheduledLondonDate || scheduledLondonDate >= todayLondon) continue;

    // An existing public intent must always be reconciled by readback, never
    // expired or converted into a fresh scheduled-post attempt.
    let savedIntent;
    try {
      if (typeof ports.storage.getPublicActionIntent !== 'function') continue;
      savedIntent = await ports.storage.getPublicActionIntent(candidate.id);
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      continue;
    }
    if (savedIntent) continue;
    if (postSlotKey &&
        await preserveOneDayScheduledPostRecovery(input, ports, candidate, now, todayLondon, nowMs, savedIntent)) continue;

    const expiredPayload = {
      ...(candidate.payload ?? {}),
      postDraftFailureReason: candidate.payload?.postDraftFailureReason ?? candidate.reason
    };
    const expired = candidate.state === 'held'
      ? createJob({ ...candidate, reason: 'scheduled-post-slot-expired', nextAttemptAt: null, payload: expiredPayload })
      : transitionJob(candidate, 'held', {
        reason: 'scheduled-post-slot-expired',
        nextAttemptAt: null,
        payload: expiredPayload
      });
    await replaceAndSave(input, ports, candidate, expired);
  }
}

async function releaseBoundedHeldScheduledPostRecovery(input, ports, now, nowMs) {
  // Recover held scheduled posts once per natural heartbeat within the 24-hour
  // recovery window. The existing UTC daily post cap still applies, so recovery
  // never adds allowance.
  if (typeof ports.storage.getPublicActionIntent !== 'function') return;
  let heldJobs = Array.isArray(input.scheduledPostRecoveryJobs)
    ? input.scheduledPostRecoveryJobs : null;
  if (!heldJobs) {
    if (typeof ports.storage.listHeldJobs !== 'function') return;
    try {
      heldJobs = await ports.storage.listHeldJobs(200);
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      // If the durable held-job list cannot be read, fail closed.
      return;
    }
  }
  const todayLondon = getLondonDate(now);
  const utcDate = now.slice(0, 10);
  if (isPostCountReadbackUnavailable(input.heartbeatState, utcDate)) return;
  const dailyPostCount = input.heartbeatState.postCountByUtcDate?.[utcDate] ?? input.utcDateCount ?? 0;
  if (!Number.isInteger(dailyPostCount) || dailyPostCount >= 5) return;
  let recoveredThisHeartbeat = 0;
  // Recover one held slot per heartbeat so retries cannot crowd out today's
  // five scheduled originals or queue past the remaining daily allowance.
  // Technical failures with no generated draft retain one bounded retry.
  // In first-pass-only mode, editorially rejected drafts are terminal and are
  // never sent back to Gemma. Legacy mode keeps the historical recovery path.
  const recoverableReasons = new Set([
    'ai-post-writing-quality-rejected',
    'ai-post-ai-provider-error',
    'ai-post-ai-writing-pipeline-error',
    'ai-post-ai-response-empty',
    'ai-post-ai-response-malformed',
    'ai-post-ai-response-output-limited',
    'scheduled-post-slot-expired'
  ]);
  for (const candidate of Array.isArray(heldJobs) ? heldJobs : []) {
    if (recoveredThisHeartbeat >= 1) break;
    const payload = candidate?.payload ?? {};
    const draftAttempts = Number(payload.postDraftAttemptCount ?? 0);
    const technicalRetries = Number(payload.postDraftTechnicalRetryCount ?? 0);
    const recoveryAttempts = Number(payload.postSlotRecoveryAttemptCount ?? 0);
    const originalFailureReason = payload.postDraftFailureReason ?? candidate?.reason;
    const editorialRecovery = originalFailureReason === 'ai-post-writing-quality-rejected' ||
      (Array.isArray(payload.postDraftQaFeedback?.errors) && payload.postDraftQaFeedback.errors.length > 0) ||
      Number(payload.postDraftRecoveryPreviousAttemptCount ?? 0) > 0 ||
      (draftAttempts > 0 && technicalRetries === 0);
    // In the live first-pass-only runtime, editorially rejected public posts
    // are terminal. Legacy harnesses can still exercise the older recovery path.
    if (editorialRecovery && ports.firstPassOnly) continue;
    const maxDraftAttempts = editorialRecovery ? 48 : EDITORIAL_SCORE_RULES.rewriteLimit;
    const recoveryLimitReached = editorialRecovery ? recoveryAttempts >= 48
      : recoveryAttempts >= 2 && !(originalFailureReason === 'ai-post-ai-response-output-limited' &&
        payload.postDraftRecoveryVersion !== POST_DRAFT_RECOVERY_VERSION &&
        draftAttempts === 0 && technicalRetries <= 1);
    const hasDraftArtifact = typeof payload.postDraftId === 'string' ||
      typeof payload.text === 'string' || typeof payload.content === 'string';
    const modelRevisionRecovery = originalFailureReason === 'ai-post-ai-response-output-limited' &&
      recoveryAttempts === 2 &&
      payload.postDraftRecoveryVersion !== POST_DRAFT_RECOVERY_VERSION &&
      draftAttempts === 0 && technicalRetries <= 1;
    if (candidate?.kind !== 'post' || candidate.state !== 'held' ||
        !recoverableReasons.has(candidate.reason) ||
        !payload.postSlotKey ||
        hasDraftArtifact ||
        !Number.isInteger(draftAttempts) || draftAttempts < 0 || draftAttempts > maxDraftAttempts ||
        !Number.isInteger(technicalRetries) || technicalRetries < 0 || technicalRetries > 1 ||
        !Number.isInteger(recoveryAttempts) || recoveryLimitReached ||
        (candidate.nextAttemptAt && !Number.isFinite(Date.parse(candidate.nextAttemptAt))) ||
        !isDue({ ...candidate, state: 'queued' }, nowMs)) continue;
    let scheduledLondonDate;
    try {
      scheduledLondonDate = getLondonDate(candidate.scheduledAt);
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      continue;
    }
    const sameDayRecovery = scheduledLondonDate === todayLondon;
    const nextDayRecovery = scheduledLondonDate === previousLondonDate(todayLondon);
    if (!sameDayRecovery && !nextDayRecovery) continue;
    const scheduledAtMs = Date.parse(candidate.scheduledAt);
    if (!Number.isFinite(scheduledAtMs) || nowMs < scheduledAtMs) continue;
    if (sameDayRecovery && nowMs > scheduledAtMs + POST_RECOVERY_WINDOW_MS) {
      // Reconcile a missed same-day slot explicitly once its bounded catch-up
      // window closes. Never expire an action with a saved public intent:
      // that still requires readback-only reconciliation.
      let expiredIntent;
      try {
        expiredIntent = await ports.storage.getPublicActionIntent(candidate.id);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        continue;
      }
      if (expiredIntent) continue;
      if (!input.jobs.some(job => job.id === candidate.id)) input.jobs.push(candidate);
      const expired = createJob({
        ...candidate,
        state: 'held',
        reason: 'scheduled-post-slot-expired',
        nextAttemptAt: null,
        payload: {
          ...(candidate.payload ?? {}),
          postDraftFailureReason: candidate.payload?.postDraftFailureReason ?? candidate.reason
        }
      });
      await replaceAndSave(input, ports, candidate, expired);
      continue;
    }
    if (nextDayRecovery && nowMs > scheduledAtMs + 24 * 60 * 60_000) continue;
    // Recover at most one held slot per natural heartbeat. Editorial retries
    // remain bounded by the 48-wake/24-hour window; technical retries keep their
    // tighter count. The UTC daily post cap still applies before every write.

    let savedIntent;
    try {
      savedIntent = await ports.storage.getPublicActionIntent(candidate.id);
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      // An unreadable intent is not proof that no public action was started.
      continue;
    }
    if (savedIntent) continue;

    if (!input.jobs.some(job => job.id === candidate.id)) input.jobs.push(candidate);
    const recoveryReason = editorialRecovery
      ? 'scheduled-post-editorial-recovery-ready'
      : originalFailureReason === 'ai-post-ai-provider-error'
        ? 'scheduled-post-provider-recovery-ready'
        : 'scheduled-post-quality-recovery-ready';
    const transitioned = transitionJob(candidate, 'queued', {
      reason: recoveryReason,
      nextAttemptAt: null
    });
    const recovered = createJob({
      ...transitioned,
      // Previous-day catch-up must never outrank a due post for today. It is
      // still recoverable within 24 hours, but shares the normal discussion
      // work tier so it cannot consume the two post-priority worker steps first.
      priority: nextDayRecovery ? 2 : candidate.priority,
      payload: {
        ...Object.fromEntries(Object.entries(payload).filter(([key]) => key !== 'postDraftFailureReason')),
        ...(editorialRecovery ? {
          postDraftRecoveryPreviousAttemptCount: draftAttempts,
          postDraftAttemptCount: 0
        } : {}),
        postDraftRecoveryVersion: POST_DRAFT_RECOVERY_VERSION,
        postSlotRecoveryAttemptCount: recoveryAttempts + 1,
        postSlotRecoveryPending: true,
        postSlotRecoveryAttemptedAt: now
      }
    });
    await replaceAndSave(input, ports, candidate, recovered);
    recoveredThisHeartbeat += 1;
  }
}

async function parkDailyLimitedPosts(input, ports, now, nowMs) {
  const utcDate = now.slice(0, 10);
  if (isPostCountReadbackUnavailable(input.heartbeatState, utcDate)) return;
  const count = input.heartbeatState.postCountByUtcDate?.[utcDate] ?? input.utcDateCount ?? 0;
  if (!Number.isInteger(count) || count < 5) return;

  const duePosts = input.jobs.filter((candidate) =>
    candidate.kind === 'post' && isDue(candidate, nowMs)
  );
  for (const job of duePosts) {
    if (job.payload?.postSlotKey) {
      const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
      const deferred = transitionJob(base, 'deferred', {
        reason: 'utc-daily-post-limit-reached',
        nextAttemptAt: nextUtcMidnight(now)
      });
      await replaceAndSave(input, ports, job, deferred);
    } else {
      const held = transitionJob(job, 'held', { reason: 'utc-daily-post-limit-reached' });
      await replaceAndSave(input, ports, job, held);
    }
  }
}

async function runResearchCycleOnce(input, ports, now) {
  if (input.researchCycleAttemptedThisStep === true || input.researchCycleAllowed !== true ||
      typeof ports.research?.runCycle !== 'function') return;
  const slotMinute = Number.isFinite(Date.parse(input.scheduledSlot ?? ''))
    ? new Date(input.scheduledSlot).getUTCMinutes() : null;
  const workProfile = ['a', 'b', 'all'].includes(input.workProfile)
    ? input.workProfile : slotMinute === 15 ? 'a' : slotMinute === 45 ? 'b' : 'all';
  const completedProfiles = Array.isArray(input.researchProfilesCompleted)
    ? input.researchProfilesCompleted : [];
  const attemptedProfiles = [
    ...(Array.isArray(input.researchProfilesAttempted) ? input.researchProfilesAttempted : []),
    ...(typeof input.researchProfileAttempted === 'string' ? [input.researchProfileAttempted] : [])
  ];
  if (completedProfiles.includes(workProfile) || attemptedProfiles.includes(workProfile) ||
      (input.isContinuation === true && workProfile === 'all')) return;
  input.researchCycleAttemptedThisStep = true;
  input.researchProfileAttempted = workProfile;
  try {
    const summary = await ports.research.runCycle({
      now,
      workProfile,
      publicActionState: input.heartbeatState,
      workUnit: input.researchWorkUnit ?? null
    });
    if (!summary || typeof summary !== 'object' || Array.isArray(summary)) throw new Error('research-cycle-returned-no-summary');
    input.researchSummary = summary;
    input.researchProfileStatus = summary.failed === true ? 'failed' :
      Array.isArray(summary.warnings) && summary.warnings.length > 0 ? 'completed-with-warnings' : 'completed';
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    input.researchSummary = { warnings: ['research-cycle:' + (error?.message ?? 'unknown')] };
    input.researchProfileStatus = 'failed';
  }
  input.researchCycleRan = true;
  if (input.researchProfileStatus !== 'failed') input.researchProfileCompleted = workProfile;
}

/**
 * Run the heartbeat's research lane as an explicit phase.
 *
 * The legacy finish() path still calls this phase inline for now. The
 * Workflow coordinator will call the same contract as a separate durable
 * step once the research cycle itself has been decomposed into bounded units.
 */
export async function runHeartbeatResearchPhase(input, ports, now) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('heartbeat research phase input is required');
  }
  const activeRun = input.heartbeatState?.activeRun;
  if (!activeRun || activeRun.runId !== input.runId) {
    throw new Error('heartbeat-research-phase-requires-active-lease');
  }
  const currentAt = typeof ports?.clock?.now === 'function'
    ? timestamp(ports.clock.now()) : timestamp(now);
  const leaseExpiryMs = Date.parse(activeRun.leaseExpiresAt ?? '');
  if (Number.isFinite(leaseExpiryMs) && leaseExpiryMs <= Date.parse(currentAt)) {
    throw new Error('heartbeat-research-phase-lease-expired');
  }
  const deadlineMs = Date.parse(input.deadlineAt ?? '');
  if (Number.isFinite(deadlineMs) && Date.parse(currentAt) >= deadlineMs) {
    input.researchPhaseInvokedThisStep = true;
    input.researchProfileStatus = 'deferred';
    input.researchSummary = { warnings: ['research-phase-skipped-after-logical-heartbeat-deadline'] };
    return {
      attempted: false,
      profile: input.researchProfileAttempted ?? null,
      completedProfile: input.researchProfileCompleted ?? null,
      status: input.researchProfileStatus,
      summary: input.researchSummary
    };
  }
  const phaseNow = timestamp(now ?? currentAt);
  const alreadyAttempted = input.researchCycleAttemptedThisStep === true;
  await runResearchCycleOnce(input, ports, phaseNow);
  input.researchPhaseInvokedThisStep = true;
  return {
    attempted: !alreadyAttempted && input.researchCycleAttemptedThisStep === true,
    profile: input.researchProfileAttempted ?? null,
    completedProfile: input.researchProfileCompleted ?? null,
    status: input.researchProfileStatus ?? null,
    summary: input.researchSummary ?? null
  };
}

function buildHeartbeatFinishResult(input, finalStatus, details, finishedAt, completionReason, deadlineReached, extra = {}) {
  return {
    status: finalStatus,
    publicWrites: details.publicWrites ?? 0,
    ordinaryCommentsSent: details.ordinaryCommentsSent ?? 0,
    research: input.researchSummary ?? null,
    researchProfileAttempted: input.researchProfileAttempted ?? null,
    researchProfileCompleted: input.researchProfileCompleted ?? null,
    researchProfileStatus: input.researchProfileStatus ?? null,
    notificationSync: input.notificationSyncThisStep ?? null,
    profileCheck: input.profileCheckSummary ?? null,
    pendingNotificationWork: input.pendingNotificationWork ?? [],
    ...(Array.isArray(input.readbackRecoveries) && input.readbackRecoveries.length
      ? { readbackRecoveries: input.readbackRecoveries } : {}),
    ...(input.resourceBudgetDiagnostics && !details.resourceBudgetDiagnostics &&
        details.job?.kind === input.resourceBudgetDiagnostics.actionKind
      ? { resourceBudgetDiagnostics: input.resourceBudgetDiagnostics } : {}),
    ...(input.notificationReplyBudgetDiagnostics && !details.notificationReplyBudgetDiagnostics
      ? { notificationReplyBudgetDiagnostics: input.notificationReplyBudgetDiagnostics } : {}),
    ...details,
    ...(deadlineReached ? {
      logicalHeartbeatDeadlineReached: true,
      deadlineAt: input.deadlineAt ?? null,
      reason: completionReason
    } : {}),
    ...(input.pendingHeartbeatCompletion ? {
      pendingHeartbeatCompletion: {
        finishedAt: input.pendingHeartbeatCompletion.finishedAt,
        finalStatus: input.pendingHeartbeatCompletion.finalStatus,
        completionReason: input.pendingHeartbeatCompletion.completionReason,
        deadlineReached: input.pendingHeartbeatCompletion.deadlineReached
      }
    } : {}),
    ...extra,
    heartbeatState: structuredClone(input.heartbeatState)
  };
}

async function finalizeHeartbeatAfterResearch(input, ports, pending, details) {
  const observedAt = typeof ports?.clock?.now === 'function'
    ? timestamp(ports.clock.now()) : pending.finishedAt;
  const deadlineMs = Date.parse(input.deadlineAt ?? '');
  const deadlineReached = pending.deadlineReached === true ||
    (Number.isFinite(deadlineMs) && Date.parse(observedAt) >= deadlineMs);
  const finishedAt = deadlineReached || Date.parse(observedAt) > Date.parse(pending.finishedAt)
    ? observedAt : pending.finishedAt;
  const finalStatus = deadlineReached ? 'safe-work-pending' : pending.finalStatus;
  const completionStatus = deadlineReached || finalStatus === 'partial' ? 'partial'
    : finalStatus === 'failed' ? 'failed' : 'completed';
  const completionReason = deadlineReached
    ? input.deadlineReason ?? 'logical-heartbeat-time-limit-reached'
    : pending.completionReason;
  if (typeof ports.storage.completeHeartbeat === 'function') {
    await ports.storage.completeHeartbeat(input.runId, finishedAt, {
      status: completionStatus,
      reason: completionReason
    }, input.heartbeatState.nextHeartbeatAt ?? null, input.heartbeatState);
  }
  if (input.heartbeatState.activeRun?.runId === input.runId) {
    completeHeartbeat(input.heartbeatState, input.runId, {
      status: completionStatus,
      reason: completionReason
    }, finishedAt);
  }
  input.pendingHeartbeatCompletion = null;
  return {
    ...buildHeartbeatFinishResult(input, finalStatus, details, finishedAt, completionReason, deadlineReached),
    heartbeatFinishedAt: finishedAt
  };
}

/**
 * Complete a heartbeat whose public-work phase deferred its research lane.
 * The Workflow coordinator calls this only after runHeartbeatResearchPhase()
 * has returned and its mutated input has been durably checkpointed.
 */
export async function completeHeartbeatAfterResearch(input, ports, heartbeatResult) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('heartbeat completion input is required');
  }
  const pending = input.pendingHeartbeatCompletion ??
    heartbeatResult?.pendingHeartbeatCompletion ?? null;
  if (!pending || typeof pending !== 'object' || Array.isArray(pending) ||
      !Number.isFinite(Date.parse(pending.finishedAt ?? '')) ||
      typeof pending.finalStatus !== 'string' ||
      typeof pending.completionReason !== 'string' ||
      typeof pending.deadlineReached !== 'boolean') {
    throw new Error('heartbeat-research-completion-is-not-pending');
  }
  // The first durable Workflow step returns this compact completion contract.
  // A fresh isolate can restore it without depending on the original input object.
  input.pendingHeartbeatCompletion = Object.freeze({
    finishedAt: new Date(Date.parse(pending.finishedAt)).toISOString(),
    finalStatus: pending.finalStatus,
    completionReason: pending.completionReason,
    deadlineReached: pending.deadlineReached
  });
  const researchCheckpointed = input.researchPhaseInvokedThisStep === true;
  const safeHoldCheckpointed = input.researchPhaseSkippedThisStep === true &&
    pending.finalStatus === 'partial' &&
    typeof input.researchPhaseSkipReason === 'string' && input.researchPhaseSkipReason.trim().length > 0;
  if (!researchCheckpointed && !safeHoldCheckpointed) {
    throw new Error('heartbeat-research-phase-has-not-been-checkpointed');
  }
  const activeRun = input.heartbeatState?.activeRun;
  if (!activeRun || activeRun.runId !== input.runId) {
    throw new Error('heartbeat-completion-requires-active-lease');
  }
  const currentAt = typeof ports?.clock?.now === 'function'
    ? timestamp(ports.clock.now()) : pending.finishedAt;
  const leaseExpiryMs = Date.parse(activeRun.leaseExpiresAt ?? '');
  if (Number.isFinite(leaseExpiryMs) && leaseExpiryMs <= Date.parse(currentAt)) {
    throw new Error('heartbeat-completion-lease-expired');
  }
  const {
    status: ignoredStatus,
    researchPhasePending: ignoredPending,
    research: ignoredResearch,
    researchProfileAttempted: ignoredProfileAttempted,
    researchProfileCompleted: ignoredProfileCompleted,
    researchProfileStatus: ignoredProfileStatus,
    ...details
  } = heartbeatResult && typeof heartbeatResult === 'object' ? heartbeatResult : {};
  return finalizeHeartbeatAfterResearch(input, ports, pending, details);
}

async function finish(input, ports, now, status, details = {}) {
  // Public work can consume enough time for a scheduled research task to
  // become due. Use the live finish time for the research pass, rather than
  // the timestamp captured before the write, so that due work gets this wake.
  let finishedAt = now;
  try {
    const observedAt = timestamp(ports.clock.now());
    if (Date.parse(observedAt) > Date.parse(finishedAt)) finishedAt = observedAt;
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    /* A clock refresh must not prevent safe heartbeat completion. */
  }
  const deadlineMs = Date.parse(input.deadlineAt ?? '');
  const deadlineReached = Number.isFinite(deadlineMs) && Date.parse(finishedAt) >= deadlineMs;
  const skipResearch = details.skipResearch === true || deadlineReached;
  const finalStatus = deadlineReached ? 'safe-work-pending' : status;
  const completionReason = deadlineReached
    ? input.deadlineReason ?? 'logical-heartbeat-time-limit-reached'
    : details.reason ?? status;
  if (!skipResearch && input.deferResearchToCoordinator === true) {
    if (input.pendingHeartbeatCompletion) throw new Error('heartbeat-research-completion-already-pending');
    input.pendingHeartbeatCompletion = Object.freeze({
      finishedAt,
      finalStatus,
      completionReason,
      deadlineReached
    });
    return buildHeartbeatFinishResult(
      input, 'research-pending', details, finishedAt, completionReason, false,
      {
        researchPhasePending: true,
        pendingHeartbeatCompletion: input.pendingHeartbeatCompletion
      }
    );
  }
  if (!skipResearch) await runHeartbeatResearchPhase(input, ports, finishedAt);
  const pending = { finishedAt, finalStatus, completionReason, deadlineReached };
  return finalizeHeartbeatAfterResearch(input, ports, pending, details);
}

function heartbeatDeadlineReached(input, ports) {
  const deadlineMs = Date.parse(input?.deadlineAt ?? '');
  if (!Number.isFinite(deadlineMs)) return false;
  const observedAt = Date.parse(ports.clock.now());
  return Number.isFinite(observedAt) && observedAt >= deadlineMs;
}

async function finishAtHeartbeatDeadline(input, ports) {
  const finishedAt = timestamp(ports.clock.now());
  return finish(input, ports, finishedAt, 'safe-work-pending', {
    reason: input.deadlineReason ?? 'logical-heartbeat-time-limit-reached',
    logicalHeartbeatDeadlineReached: true,
    heartbeatFinishedAt: finishedAt,
    deadlineAt: input.deadlineAt ?? null,
    safeWorkAllowed: true,
    skipResearch: true
  });
}

/**
 * Submit one already-reserved public action. This is deliberately separate
 * from API readback so a durable Workflow can checkpoint the transport result
 * before starting a GET-only observation step. The caller owns intent
 * persistence, usage reservation and zero-retry Workflow semantics.
 */
export async function submitPublicActionWorkUnit({
  platform,
  intent,
  storage = null,
  reservation = null,
  sourcePostReadback = null,
  heartbeatId = null,
  nowProvider = () => new Date().toISOString()
} = {}) {
  if (!platform || typeof platform.submit !== 'function' ||
      !intent || typeof intent !== 'object' || Array.isArray(intent) ||
      typeof intent.id !== 'string' || !intent.id.trim() ||
      typeof intent.idempotencyKey !== 'string' || !intent.idempotencyKey.trim() ||
      typeof intent.kind !== 'string' || !intent.kind.trim() ||
      typeof nowProvider !== 'function') {
    throw new TypeError('public action submission requires a platform, saved intent and clock');
  }
  let markerStatus = 'not-supported';
  const durableHeartbeatId = typeof heartbeatId === 'string' &&
    /^rusty-online-\d{17}$/u.test(heartbeatId) ? heartbeatId : null;
  const startedAt = timestamp(nowProvider());
  let submissionStartedAt = startedAt;
  const supportsPreparation = typeof storage?.savePublicActionPreparation === 'function';
  const supportsSubmissionMarker = typeof storage?.beginPublicActionSubmission === 'function';
  if (supportsPreparation !== supportsSubmissionMarker) {
    throw new Error('public action preparation and submission markers must be available together');
  }
  if (!supportsSubmissionMarker) {
    throw new Error('public action submission requires durable preparation and start markers');
  }
  if (supportsSubmissionMarker) {
    // The legacy Cron path does not have a separate Workflow preparation
    // step. Create the same durable prepared marker here before the atomic
    // started transition, so stale recovery cannot race a direct started
    // insert and authorise a POST after the owning job has been held.
    const preparation = await storage.savePublicActionPreparation(
      intent.id,
      startedAt,
      reservation?.id ?? null,
      durableHeartbeatId
    );
    if (!preparation || ![
      'prepared', 'already-prepared', 'receipt-saved', 'readback-saved', 'already-started'
    ].includes(preparation.status)) {
      throw new Error('public action preparation was not authorised by its durable marker: ' +
        String(preparation?.status ?? 'invalid-result'));
    }
    const begun = await storage.beginPublicActionSubmission(
      intent.id,
      startedAt,
      reservation?.id ?? null,
      durableHeartbeatId
    );
    if (!begun || typeof begun.status !== 'string') {
      throw new TypeError('public action submission marker returned an invalid result');
    }
    markerStatus = begun.status;
    if (['receipt-saved', 'readback-saved'].includes(begun.status)) {
      if (!begun.submission?.receipt) {
        throw new Error('saved public action submission marker omitted its receipt');
      }
      return Object.freeze({
        ...createPublicActionSubmissionReceipt(begun.submission.receipt),
        submissionMarkerStatus: begun.status,
        submissionStartedAt: begun.submission?.startedAt ?? null,
        receiptSaved: true
      });
    }
    if (begun.status === 'already-started') {
      // Another execution owns the marker. Do not manufacture a timeout
      // receipt: the owner may still be in flight and must be allowed to save
      // its actual transport result. This execution may only reconcile by GET.
      return Object.freeze({
        ...createPublicActionSubmissionReceipt({
          transportOutcome: 'unknown-before-recovery',
          submissionResult: null
        }),
        submissionMarkerStatus: begun.status,
        submissionStartedAt: begun.submission?.startedAt ?? null,
        receiptSaved: false
      });
    }
    if (begun.status !== 'started') {
      throw new Error('public action submission was not authorised by its durable marker: ' + begun.status);
    }
  }

  let transportOutcome;
  let submissionResult = null;
  try {
    if (intent.kind === 'ordinary-comment') {
      const expectedPostId = String(intent.payload?.postId ?? intent.sourceId ?? '');
      const checkedAtMs = Date.parse(sourcePostReadback?.checkedAt ?? '');
      const submissionAtMs = Date.parse(startedAt);
      const sourceProofMatches = sourcePostReadback?.status === 'available' &&
        String(sourcePostReadback.postId ?? '') === expectedPostId &&
        Number.isInteger(sourcePostReadback.contentLength) && sourcePostReadback.contentLength > 0 &&
        Number.isFinite(checkedAtMs) && Number.isFinite(submissionAtMs) &&
        checkedAtMs <= submissionAtMs && submissionAtMs - checkedAtMs <= 30 * 60_000;
      if (!sourceProofMatches) {
        if (typeof platform.readSourcePost !== 'function') {
          const error = new Error('ordinary comment source-post reader is unavailable; comment was not sent');
          error.code = 'SOURCE_POST_READ_UNAVAILABLE';
          error.notSent = true;
          throw error;
        }
        let sourcePost;
        try {
          sourcePost = await platform.readSourcePost(expectedPostId);
        } catch (error) {
          const unavailable = new Error('ordinary comment source post could not be confirmed; comment was not sent');
          unavailable.code = 'SOURCE_POST_READ_FAILED';
          unavailable.notSent = true;
          unavailable.sourceReadCode = error?.code ?? error?.transportErrorCode ?? error?.name ?? 'unknown';
          throw unavailable;
        }
        if (sourcePost?.available !== true ||
            String(sourcePost.postId ?? '') !== expectedPostId ||
            !Number.isInteger(sourcePost.contentLength) || sourcePost.contentLength < 1) {
          const error = new Error('ordinary comment source post did not match the saved intent; comment was not sent');
          error.code = 'SOURCE_POST_NOT_CONFIRMED';
          error.notSent = true;
          throw error;
        }
      }
    }
    submissionResult = safePublicSubmissionResult(await platform.submit({
      id: intent.id,
      idempotencyKey: intent.idempotencyKey,
      kind: intent.kind,
      sourceId: intent.sourceId,
      payload: intent.payload
    }));
    transportOutcome = submissionResult?.accepted === true ? 'accepted'
      : submissionResult?.notSent === true ? 'not-sent' : 'rejected';
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    if (error?.code === 'PUBLIC_ACTIONS_DISABLED') {
      transportOutcome = 'disabled';
      submissionResult = { notSent: true, reason: 'public-actions-disabled' };
    } else if (error?.notSent === true) {
      transportOutcome = 'not-sent';
      submissionResult = {
        notSent: true,
        reason: typeof error?.code === 'string' ? error.code : 'public-action-not-sent',
        ...(typeof error?.sourceReadCode === 'string' ? { sourceReadCode: error.sourceReadCode } : {})
      };
    } else {
      transportOutcome = 'timeout';
    }
  }
  const receipt = createPublicActionSubmissionReceipt({ transportOutcome, submissionResult });
  let receiptSaved = false;
  if (markerStatus === 'started' &&
      typeof storage?.savePublicActionSubmissionReceipt === 'function') {
    try {
      receiptSaved = await storage.savePublicActionSubmissionReceipt(
        intent.id, receipt, timestamp(nowProvider())
      ) === true;
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      // The started marker prevents a replay from POSTing again. The heartbeat
      // still persists its own outcome and the later GET-only step can recover.
    }
  }
  return Object.freeze({
    ...receipt,
    submissionMarkerStatus: markerStatus,
    submissionStartedAt,
    receiptSaved
  });
}

/**
 * Perform one GET-only public readback for a previously submitted intent.
 * Rendered badge details are optional challenge metadata; exact public
 * listing/card evidence determines publication. This never submits or retries
 * the public action and is safe to checkpoint independently.
 */
export async function readPublicActionWorkUnit({
  platform,
  intent,
  submissionResult = null,
  transportOutcome,
  nowProvider
} = {}) {
  if (!platform || typeof platform.readPublic !== 'function' ||
      !intent || typeof intent !== 'object' || Array.isArray(intent) ||
      typeof intent.id !== 'string' || !intent.id.trim() ||
      !['accepted', 'not-sent', 'rejected', 'timeout', 'disabled', 'unknown-before-recovery'].includes(transportOutcome) ||
      typeof nowProvider !== 'function') {
    throw new TypeError('public action readback requires a saved intent, transport result and clock');
  }
  let publicReadback = 'unavailable';
  let publicMetrics = {};
  let publicReadbackEvidence = {
    available: false,
    visible: false,
    verificationStatus: 'unknown',
    evidence: 'public-readback-not-completed'
  };
  if (['disabled', 'not-sent', 'rejected'].includes(transportOutcome)) {
    publicReadback = 'not-visible';
    const readbackAt = timestamp(nowProvider());
    publicReadbackEvidence = {
      available: false,
      visible: false,
      verificationStatus: transportOutcome === 'disabled' ? 'not-required' : 'unknown',
      evidence: transportOutcome === 'disabled' ? 'public-actions-disabled-before-network'
        : transportOutcome === 'not-sent' ? 'submission-receipt-confirms-not-sent'
          : 'submission-receipt-confirms-platform-rejection',
      readbackAt
    };
    return Object.freeze({
      publicReadback,
      publicMetrics,
      publicReadbackEvidence: Object.freeze(publicReadbackEvidence),
      readbackAt
    });
  } else {
    let result = null;
    try {
      result = await platform.readPublic(intent.id, intent, submissionResult);
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      const readbackAt = timestamp(nowProvider());
      publicReadbackEvidence = {
        available: false,
        visible: false,
        verificationStatus: 'unknown',
        evidence: 'public-readback-threw-before-confirmation',
        errorCode: typeof error?.code === 'string' ? error.code.slice(0, 80) : 'unknown',
        readbackAt
      };
      return Object.freeze({
        publicReadback: 'unavailable',
        publicMetrics,
        publicReadbackEvidence: Object.freeze(publicReadbackEvidence),
        readbackAt
      });
    }
    const readbackAt = timestamp(nowProvider());
    const commentAction = ['ordinary-comment', 'notification-reply', 'thread-participation'].includes(intent.kind);
    const verificationConfirmed = commentAction
      ? result?.verificationStatus === 'verified'
      : result?.verificationStatus === 'verified';
    const renderedBadgeEvidence = result?.renderedBadgeEvidence &&
      typeof result.renderedBadgeEvidence === 'object'
      ? {
          source: typeof result.renderedBadgeEvidence.source === 'string'
            ? result.renderedBadgeEvidence.source.slice(0, 80) : 'public-post-page-html',
          found: result.renderedBadgeEvidence.found === true,
          verified: result.renderedBadgeEvidence.verified === true,
          ...(typeof result.renderedBadgeEvidence.commentId === 'string'
            ? { commentId: result.renderedBadgeEvidence.commentId.slice(0, 128) } : {}),
          ...(typeof result.renderedBadgeEvidence.evidence === 'string'
            ? { evidence: result.renderedBadgeEvidence.evidence.slice(0, 180) } : {})
        }
      : null;
    const renderedBadgeConfirmed = result?.renderedVerificationStatus === 'verified' &&
      renderedBadgeEvidence?.found === true && renderedBadgeEvidence?.verified === true;
    const validRemoteId = typeof result?.remoteId === 'string' &&
      /^[A-Za-z0-9_-]{1,128}$/u.test(result.remoteId);
    const submittedRemoteId = typeof submissionResult?.remoteId === 'string'
      ? submissionResult.remoteId : null;
    const remoteIdMatches = validRemoteId &&
      (submittedRemoteId === null || submittedRemoteId === result.remoteId);
    const commentBadgeMatches = !commentAction ||
      (remoteIdMatches && renderedBadgeEvidence?.commentId === result.remoteId);
    const postListingConfirmed = intent.kind !== 'post' || (
      result?.profileListed === true && result?.renderedListed === true &&
      ['anonymous-rendered-public-profile-posts-tab-and-api',
        'rendered-public-profile-posts-tab-and-api'].includes(result?.profileReadbackSource)
    );
    const postPublicVisibilityConfirmed = intent.kind !== 'post' ||
      (remoteIdMatches && postListingConfirmed);
    const exactRenderedCommentVisible = commentAction &&
      renderedBadgeEvidence?.found === true &&
      remoteIdMatches &&
      renderedBadgeEvidence.commentId === result.remoteId;
    const commentListingConfirmed = !commentAction || (
      remoteIdMatches && (
        result?.threadListed === true ||
        (result?.profileListed === true && result?.parentRelationConfirmed === true)
      )
    );
    const commentPublicVisibilityConfirmed = !commentAction || (
      remoteIdMatches && (commentListingConfirmed || exactRenderedCommentVisible)
    );
    const commentVerificationSources = [
      'anonymous-public-thread-comments+rendered-public-post-page',
      'anonymous-public-thread-comments-retry+rendered-public-post-page',
      'public-agent-profile-comments+rendered-public-post-page',
      'anonymous-public-agent-comments+rendered-public-post-page',
      'authenticated-thread-comments+rendered-public-post-page',
      'public-thread-comments-fallback+rendered-public-post-page'
    ];
    const commentVerificationSourceConfirmed = !commentAction || exactRenderedCommentVisible || (
      commentListingConfirmed && commentVerificationSources.includes(result?.readbackSource)
    );
    const verifiedPublicResult = result?.visible === true &&
      result?.verified === true && verificationConfirmed &&
      renderedBadgeConfirmed && commentBadgeMatches &&
      commentVerificationSourceConfirmed && postListingConfirmed && commentPublicVisibilityConfirmed;
    const publicVisibilityConfirmed = intent.kind === 'post'
      ? postPublicVisibilityConfirmed
      : commentAction ? commentPublicVisibilityConfirmed : result?.visible === true;
    const publicVerificationStatus = verifiedPublicResult
      ? 'verified'
      : (commentAction || intent.kind === 'post') && result?.verificationStatus === 'verified'
        ? 'unverified'
        : typeof result?.verificationStatus === 'string' ? result.verificationStatus : 'unknown';
    publicReadback = result?.available === true && result?.visible === true && publicVisibilityConfirmed
      ? 'visible'
      : result?.available === false ||
          (result?.available === true && result?.visible === true && !publicVisibilityConfirmed)
        ? 'unavailable' : 'not-visible';
    if (result?.metrics && typeof result.metrics === 'object' && !Array.isArray(result.metrics)) {
      publicMetrics = result.metrics;
    }
    const remoteId = typeof result?.remoteId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(result.remoteId)
      ? result.remoteId : null;
    const threadPostId = intent.kind === 'post' ? remoteId
      : (intent.payload?.postId ?? intent.payload?.post_id ?? intent.sourceId);
    const safeThreadPostId = typeof threadPostId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(threadPostId)
      ? threadPostId : null;
    const publicUrl = intent.kind === 'post' && remoteId
      ? `https://www.moltbook.com/post/${encodeURIComponent(remoteId)}`
      : intent.kind === 'thread-participation' && safeThreadPostId
        ? `https://www.moltbook.com/post/${encodeURIComponent(safeThreadPostId)}`
        : intent.kind === 'follow-agent' && typeof intent.payload?.agentName === 'string'
          ? `https://www.moltbook.com/u/${encodeURIComponent(intent.payload.agentName)}`
          : null;
    publicReadbackEvidence = {
      available: result?.available === true,
      ...(typeof result?.authoritative === 'boolean' ? { authoritative: result.authoritative } : {}),
      visible: result?.visible === true,
      remoteId,
      threadPostId: safeThreadPostId,
      publicUrl,
      verificationStatus: publicVerificationStatus,
      ...(typeof result?.profileListed === 'boolean' ? { profileListed: result.profileListed } : {}),
      ...(typeof result?.renderedListed === 'boolean' ? { renderedListed: result.renderedListed } : {}),
      ...(typeof result?.parentRelationConfirmed === 'boolean'
        ? { parentRelationConfirmed: result.parentRelationConfirmed } : {}),
      ...(result?.threadListed === true ? { threadListed: true } : {}),
      ...(typeof result?.profileVerificationStatus === 'string'
        ? { profileVerificationStatus: result.profileVerificationStatus } : {}),
      ...(typeof result?.apiVerificationStatus === 'string'
        ? { apiVerificationStatus: result.apiVerificationStatus } : {}),
      ...(typeof result?.renderedVerificationStatus === 'string'
        ? { renderedVerificationStatus: result.renderedVerificationStatus } : {}),
      ...(renderedBadgeEvidence ? { renderedBadgeEvidence } : {}),
      ...(typeof result?.profileReadbackSource === 'string'
        ? { profileReadbackSource: result.profileReadbackSource } : {}),
      ...(typeof result?.readbackSource === 'string' ? { readbackSource: result.readbackSource } : {}),
      evidence: typeof result?.evidence === 'string'
        ? result.evidence.slice(0, 240) : 'readback-evidence-not-provided',
      readbackAt
    };
    return Object.freeze({
      publicReadback,
      publicMetrics,
      publicReadbackEvidence: Object.freeze(publicReadbackEvidence),
      readbackAt
    });
  }
  const readbackAt = timestamp(nowProvider());
  return Object.freeze({
    publicReadback,
    publicMetrics,
    publicReadbackEvidence: Object.freeze(publicReadbackEvidence),
    readbackAt
  });
}

/**
 * Persist the bounded transport and API-readback outcome after their separate
 * durable steps. This operation performs no platform request and checks the
 * current D1 outcome before appending, so a save/checkpoint crash cannot add
 * duplicate history on replay.
 */
async function completePublicSubmissionMarker(storage, intent, resolution, completedAt) {
  if (typeof storage?.completePublicActionSubmissionReadback !== 'function') {
    return Object.freeze({ status: 'not-supported' });
  }
  const result = await storage.completePublicActionSubmissionReadback(
    intent.id, resolution, completedAt
  );
  if (!result || !['not-found', 'pending', 'outcome-not-confirmed', 'completed', 'already-completed'].includes(result.status)) {
    throw new Error('public-action-submission-readback-marker-not-confirmed');
  }
  return result;
}

export async function persistPublicActionOutcomeWorkUnit({
  storage,
  intent,
  transportOutcome,
  submissionResult = null,
  readback,
  resolution,
  reservation = null
} = {}) {
  if (!storage || typeof storage.recordOutcome !== 'function' ||
      !intent || typeof intent !== 'object' || Array.isArray(intent) ||
      typeof intent.id !== 'string' || !intent.id.trim() ||
      typeof intent.idempotencyKey !== 'string' || !intent.idempotencyKey.trim() ||
      !['accepted', 'not-sent', 'rejected', 'timeout', 'disabled', 'unknown-before-recovery'].includes(transportOutcome) ||
      !readback || typeof readback !== 'object' || Array.isArray(readback) ||
      !['visible', 'visible-unverified', 'unavailable', 'not-visible'].includes(readback.publicReadback) ||
      !resolution || typeof resolution !== 'object' || Array.isArray(resolution) ||
      typeof resolution.state !== 'string') {
    throw new TypeError('public action outcome persistence requires a saved intent and completed readback');
  }
  const safeSubmission = safePublicSubmissionResult(submissionResult);
  const outcome = {
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome,
    publicReadback: readback.publicReadback,
    publicReadbackEvidence: readback.publicReadbackEvidence ?? {},
    publicMetrics: readback.publicMetrics ?? {},
    submissionEvidence: {
      status: Number.isInteger(safeSubmission?.status) ? safeSubmission.status : null,
      remoteId: safeSubmission?.remoteId ?? null,
      submittedAt: safeSubmission?.submittedAt ?? null,
      verificationRequired: safeSubmission?.verificationRequired === true,
      verificationStatus: safeSubmission?.verificationStatus ?? 'unknown',
      verified: safeSubmission?.verified === true,
      verificationReason: safeSubmission?.verificationReason ?? null,
      verificationAttemptCount: safeSubmission?.verificationAttemptCount ?? 0,
      verificationAnswerWasSubmitted: safeSubmission?.answerSubmissionAttempted === true,
      ...(reservation?.id ? { usageReservationId: reservation.id } : {}),
      verificationFeedback: safeSubmission?.verificationFeedback ?? null,
      verificationLearningRecordSaved: safeSubmission?.verificationLearningRecordSaved === true
    },
    resolution
  };
  if (typeof storage.getPublicOutcome !== 'function') {
    throw new TypeError('public action outcome persistence requires an idempotent outcome reader');
  }
  const previous = await storage.getPublicOutcome(intent.id);
  const sameOutcome = previous &&
    ['transportOutcome', 'publicReadback', 'publicReadbackEvidence', 'publicMetrics',
      'submissionEvidence', 'resolution'].every(key =>
      JSON.stringify(previous[key] ?? null) === JSON.stringify(outcome[key] ?? null));
  if (sameOutcome) {
    return Object.freeze({
      saved: false,
      reused: true,
      actionId: intent.id,
      resolutionState: resolution.state
    });
  }
  await storage.recordOutcome(outcome);
  return Object.freeze({
    saved: true,
    reused: false,
    actionId: intent.id,
    resolutionState: resolution.state
  });
}

/**
 * Settle the existing usage reservation from the authoritative API readback.
 * Ambiguous outcomes remain charged as uncertain and are never treated as a
 * successful visible action.
 */
export async function settlePublicActionUsageWorkUnit({
  storage,
  ledger,
  reservation = null,
  publicReadback,
  resolution
} = {}) {
  if (!['visible', 'visible-unverified', 'unavailable', 'not-visible'].includes(publicReadback) ||
      !resolution || typeof resolution !== 'object' || typeof resolution.state !== 'string') {
    throw new TypeError('public action usage settlement requires a readback and resolution');
  }
  if (!reservation) return Object.freeze({ settled: false, status: 'not-required' });
  if (typeof reservation.id !== 'string' || !reservation.id.trim()) {
    throw new TypeError('public action usage settlement requires a saved reservation ID');
  }
  if (publicReadback === 'visible' || publicReadback === 'visible-unverified') {
    if (typeof storage?.settleUsage === 'function') {
      await storage.settleUsage(reservation.id, 1, { usageSource: 'measured' });
    } else {
      if (!ledger) throw new TypeError('public action usage settlement requires durable storage or a ledger');
      settleUsage(ledger, reservation.id, 1, { usageSource: 'measured' });
    }
    return Object.freeze({ settled: true, status: 'settled-visible', reservationId: reservation.id });
  }
  if (resolution.state === 'not-visible') {
    if (typeof storage?.settleUsage === 'function') await storage.settleUsage(reservation.id, 0);
    else {
      if (!ledger) throw new TypeError('public action usage settlement requires durable storage or a ledger');
      settleUsage(ledger, reservation.id, 0);
    }
    return Object.freeze({ settled: true, status: 'settled-not-visible', reservationId: reservation.id });
  }
  if (resolution.state === 'uncertain') {
    if (typeof storage?.markUsageUncertain === 'function') {
      await storage.markUsageUncertain(reservation.id);
    } else {
      if (!ledger) throw new TypeError('uncertain public action usage requires durable storage or a ledger');
      holdUnknownUsage(ledger, reservation.id);
    }
    return Object.freeze({ settled: true, status: 'uncertain', reservationId: reservation.id });
  }
  return Object.freeze({ settled: false, status: 'unchanged', reservationId: reservation.id });
}

function safePlatformRejectionReason(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  return value
    .replace(/Bearer\s+[^\s,;]+/giu, 'Bearer [redacted]')
    .replace(/(?:moltbook[_ -]?api[_ -]?key|api[_ -]?key)\s*[:=]\s*[^\s,;]+/giu, 'API key [redacted]')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, 300);
}

function nextMidnight(now) {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return next.toISOString();
}

async function readOrdinaryCommentSourcePost(ports, job, now) {
  const postId = job?.payload?.postId ?? job?.sourceId;
  if (typeof postId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/u.test(postId)) {
    return { status: 'held', reason: 'ordinary-comment-source-post-id-invalid' };
  }
  const reader = ports.platform;
  if (!reader || typeof reader.readSourcePost !== 'function') {
    return { status: 'held', reason: 'ordinary-comment-source-reader-unavailable' };
  }
  let response;
  try {
    response = await reader.readSourcePost(postId);
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    const budgetExhausted = error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' ||
      error?.transportErrorCode === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED';
    return {
      status: 'deferred',
      reason: budgetExhausted && error?.notSent === true
        ? 'ordinary-comment-source-read-budget-exhausted'
        : 'ordinary-comment-source-read-unavailable',
      nextAttemptAt: new Date(Date.parse(now) + 30 * 60_000).toISOString()
    };
  }
  if (response?.available !== true || String(response.postId ?? '') !== postId ||
      !Number.isInteger(response.contentLength) || response.contentLength < 1) {
    return { status: 'held', reason: 'ordinary-comment-source-post-invalid' };
  }
  return {
    status: 'available',
    postId,
    contentLength: response.contentLength,
    checkedAt: now
  };
}

/**
 * Select one eligible public action using the same priority and recovery order
 * as the heartbeat runner. Eligibility remains caller-owned so the scheduled
 * path and durable Workflow work units can share this ordering without
 * duplicating their own budget, cooldown or readback gates.
 */
export function selectRunnablePublicActionJob({
  jobs,
  nowMs,
  isRunnableNow,
  isReadbackRecoveryJob,
  lastServedLane = null
} = {}) {
  if (!Array.isArray(jobs) || !Number.isFinite(nowMs) ||
      typeof isRunnableNow !== 'function' || typeof isReadbackRecoveryJob !== 'function') {
    throw new TypeError('public action selection requires jobs, a timestamp and eligibility functions');
  }
  const runnable = jobs.filter(candidate => isRunnableNow(candidate) === true);
  // Thread-participation readback recovery is handled in its own reserved
  // lane and must never fall back into a public submission path.
  const withoutThreadRecovery = runnable.filter(candidate =>
    candidate.kind !== 'thread-participation' || !isReadbackRecoveryJob(candidate)
  );
  // Other saved-intent recovery remains behind fresh public work.
  const fresh = withoutThreadRecovery.filter(candidate => !isReadbackRecoveryJob(candidate));
  const candidates = fresh.length ? fresh : withoutThreadRecovery;
  const preferredLane = lastServedLane === 'discussion' ? 'notification' : 'discussion';
  const laneFor = candidate => candidate.kind === 'notification-reply' ? 'notification' :
    ['ordinary-comment', 'thread-participation'].includes(candidate.kind) ? 'discussion' : null;
  const effectivePriority = candidate => {
    // When a notification was served last, let the discussion lane join the
    // priority-1 band so the existing lane alternation can give it the next
    // opportunity before its 30-minute immediate-publish window expires.
    if (lastServedLane === 'notification' && laneFor(candidate) === 'discussion' && candidate.priority === 2) {
      return Math.min(candidate.priority, 1);
    }
    // A recovered scheduled post has already consumed at least one editorial
    // attempt. Keep it eligible, but let fresh public conversation work take
    // the next available slot rather than allowing repeated recovery drafts to
    // monopolise the single-action selector.
    if (candidate.kind === 'post' &&
        (Number.isInteger(candidate.payload?.postSlotRecoveryAttemptCount) &&
          candidate.payload.postSlotRecoveryAttemptCount > 0 ||
          Number.isInteger(candidate.payload?.postDraftAttemptCount) &&
          candidate.payload.postDraftAttemptCount > 0)) {
      return Math.max(candidate.priority, 4);
    }
    // Age every waiting notification reply into the ordinary-comment
    // priority band after one official :15/:45 interval.
    if (candidate.kind === 'notification-reply') {
      const createdAt = Date.parse(candidate.createdAt ?? candidate.scheduledAt ?? '');
      if (Number.isFinite(createdAt) && nowMs - createdAt >= NOTIFICATION_REPLY_FAIRNESS_DELAY_MS) {
        return 2;
      }
    }
    // Joined-thread work and aged inbox replies share the same priority band.
    if (candidate.kind === 'thread-participation') return Math.max(candidate.priority, 2);
    return candidate.priority;
  };
  return candidates.map((candidate, index) => ({
    candidate,
    index,
    priority: effectivePriority(candidate),
    laneOrder: laneFor(candidate) === null ? 0 : laneFor(candidate) === preferredLane ? 0 : 1,
    // A fresh inbox reply remains behind joined-thread participation;
    // once aged into priority 2 it naturally moves ahead of that lane.
    kindOrder: candidate.kind === 'thread-participation' ? 0 :
      candidate.kind === 'notification-reply' ? 1 : 0,
    scheduledAt: Date.parse(candidate.scheduledAt ?? candidate.createdAt ?? '') || 0
  })).sort((a, b) =>
    a.priority - b.priority || a.laneOrder - b.laneOrder ||
    a.kindOrder - b.kindOrder || a.scheduledAt - b.scheduledAt || a.index - b.index
  )[0]?.candidate ?? null;
}

export async function runHeartbeat(input, ports) {
  if (!input || !Array.isArray(input.jobs) || !input.heartbeatState) {
    throw new TypeError('jobs and heartbeatState are required');
  }
  if (!ports?.clock || typeof ports.clock.now !== 'function' ||
      !ports.platform || typeof ports.platform.submit !== 'function' ||
      typeof ports.platform.readPublic !== 'function' ||
      typeof ports.platform.checkPublicProfile !== 'function' ||
      !ports.storage || typeof ports.storage.saveIntent !== 'function' ||
      typeof ports.storage.recordOutcome !== 'function' ||
      typeof ports.storage.updateJob !== 'function' || (!ports.ledger && typeof ports.storage.reserveUsage !== 'function')) {
    throw new TypeError('heartbeat ports are incomplete');
  }

  // The Workflow supplies an explicit profile. The legacy scheduled fallback
  // supplies only the natural Cron timestamp, so derive the same A/B split
  // here before selecting any public action.
  const effectiveWorkProfile = resolveEffectiveWorkProfile(input);
  input.workProfile = effectiveWorkProfile;
  // Workflow continuations share one heartbeat lease but are separate durable work units.
  // Scope repeatable diagnostic events so a later unit cannot conflict with an earlier event.
  const eventIdScope = typeof input.eventScopeId === 'string' &&
    /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/u.test(input.eventScopeId)
    ? ':' + input.eventScopeId : '';

  let now = timestamp(ports.clock.now());
  let nowMs = Date.parse(now);
  const refreshClock = () => {
    const observed = timestamp(ports.clock.now());
    if (Date.parse(observed) > nowMs) { now = observed; nowMs = Date.parse(observed); }
    return now;
  };
  let lease;
  if (input.leaseContinuation !== undefined && input.leaseContinuation !== null) {
    if (!isHeartbeatLeaseContinuationValid(input.heartbeatState, input.runId, input.leaseContinuation, now)) {
      return {
        status: 'skipped',
        reason: 'heartbeat-lease-continuation-invalid',
        publicWrites: 0,
        ordinaryCommentsSent: 0
      };
    }
    // Continue only the exact lease tuple returned by the earlier durable
    // Workflow step. Never reacquire or extend it, and never accept a
    // same-heartbeat ID without the original start/expiry identity.
    lease = {
      acquired: true,
      runId: input.runId,
      startedAt: input.heartbeatState.activeRun.startedAt,
      leaseExpiresAt: input.heartbeatState.activeRun.leaseExpiresAt
    };
  } else {
    lease = typeof ports.storage.acquireHeartbeatLease === 'function'
      ? await ports.storage.acquireHeartbeatLease(input.runId, now, input.leaseMs)
      : acquireHeartbeatLease(input.heartbeatState, input.runId, now, input.leaseMs);
  }
  if (!lease.acquired) {
    return { status: 'skipped', reason: lease.reason, retryAt: lease.retryAt, publicWrites: 0, ordinaryCommentsSent: 0 };
  }
  if (lease.leaseExpiresAt) {
    input.heartbeatState.activeRun = {
      runId: input.runId,
      startedAt: lease.startedAt ?? now,
      leaseExpiresAt: lease.leaseExpiresAt
    };
    input.heartbeatState.recoveryAlarm = lease.leaseExpiresAt;
  }
  input.researchCycleAllowed = true;
  if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);

  const canReuseProfileCheck = input.isContinuation === true &&
    input.profileCheckSummary && typeof input.profileCheckSummary.available === 'boolean' &&
    (typeof input.wakeSlot !== 'string' || input.profileCheckSummary.wakeSlot === input.wakeSlot);
  if (!canReuseProfileCheck) {
    let profileCheck;
    try {
      profileCheck = await ports.platform.checkPublicProfile();
    } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
      profileCheck = {
        available: false,
        reason: 'public-profile-check-failed',
        errorCode: error?.code ?? error?.name ?? 'unknown'
      };
    }
    input.profileCheckSummary = {
      available: profileCheck?.available === true,
      reason: profileCheck?.available === true ? null : profileCheck?.reason ?? 'public-profile-unavailable',
      errorCode: profileCheck?.available === true ? null : profileCheck?.errorCode ?? null,
      errorStatus: profileCheck?.errorStatus ?? null,
      failureCategory: profileCheck?.failureCategory ?? null,
      errorEndpoint: profileCheck?.errorEndpoint ?? null,
      platformError: profileCheck?.platformError ?? null,
      platformHint: profileCheck?.platformHint ?? null,
      responseBodyKind: profileCheck?.responseBodyKind ?? null,
      responsePreview: profileCheck?.responsePreview ?? null,
      agentStatus: profileCheck?.agentStatus ?? null,
      agentStatusError: profileCheck?.agentStatusError ?? null,
      accountState: profileCheck?.accountState ?? 'unknown',
      profileName: profileCheck?.profile?.name ?? null,
      publicRecentPostsCount: Number.isInteger(profileCheck?.publicFeed?.recentPosts) ? profileCheck.publicFeed.recentPosts : null,
      publicRecentCommentsCount: Number.isInteger(profileCheck?.publicFeed?.recentComments) ? profileCheck.publicFeed.recentComments : null,
      ...publicProfileListCounts(profileCheck?.publicFeed),
      latestPublicPostId: profileCheck?.publicFeed?.latestPostId ?? null,
      latestPublicPostAt: profileCheck?.publicFeed?.latestPostAt ?? null,
      latestPublicCommentId: profileCheck?.publicFeed?.latestCommentId ?? null,
      latestPublicCommentAt: profileCheck?.publicFeed?.latestCommentAt ?? null,
      publicActivitySnapshot: profileCheck?.available === true ? profileCheck.publicFeed ?? null : null,
      wakeSlot: typeof input.wakeSlot === 'string' ? input.wakeSlot : null,
      checkedAt: now
    };

    if (typeof ports.storage.recordHeartbeatEvent === 'function' && input.logicalHeartbeatId) {
      const verified = input.profileCheckSummary.available;
      await ports.storage.recordHeartbeatEvent({
        id: `${input.runId}${eventIdScope}:profile-check`,
        heartbeatId: input.logicalHeartbeatId,
        at: now,
        type: verified ? 'profile-check-completed' : 'profile-check-unavailable',
        description: verified
          ? 'Rusty checked his public Moltbook profile and saved the returned post/comment lists. Exact individual-item readback separately confirms owner visibility; platform challenge status is recorded independently and does not gate unrelated heartbeat work.'
          : 'Rusty could not confirm his public profile, but continued the heartbeat. Normal post and comment safeguards still apply.',
        details: {
          workerRunId: input.runId, wakeSlot: input.wakeSlot ?? null, profileName: input.profileCheckSummary.profileName,
          available: verified, reason: input.profileCheckSummary.reason,
          errorCode: input.profileCheckSummary.errorCode,
          errorStatus: input.profileCheckSummary.errorStatus,
          failureCategory: input.profileCheckSummary.failureCategory,
          errorEndpoint: input.profileCheckSummary.errorEndpoint,
          platformError: input.profileCheckSummary.platformError,
          platformHint: input.profileCheckSummary.platformHint,
          responseBodyKind: input.profileCheckSummary.responseBodyKind,
          responsePreview: input.profileCheckSummary.responsePreview,
          agentStatus: input.profileCheckSummary.agentStatus,
          agentStatusError: input.profileCheckSummary.agentStatusError,
          accountState: input.profileCheckSummary.accountState,
          publicRecentPostsCount: input.profileCheckSummary.publicRecentPostsCount,
          publicRecentCommentsCount: input.profileCheckSummary.publicRecentCommentsCount,
          publicListedPostsCount: input.profileCheckSummary.publicListedPostsCount,
          publicListedCommentsCount: input.profileCheckSummary.publicListedCommentsCount,
          publicListedVerifiedPostsCount: input.profileCheckSummary.publicListedVerifiedPostsCount,
          publicListedVerifiedCommentsCount: input.profileCheckSummary.publicListedVerifiedCommentsCount,
          latestPublicPostId: input.profileCheckSummary.latestPublicPostId,
          latestPublicPostAt: input.profileCheckSummary.latestPublicPostAt,
          latestPublicCommentId: input.profileCheckSummary.latestPublicCommentId,
          latestPublicCommentAt: input.profileCheckSummary.latestPublicCommentAt,
          publicActivitySnapshot: input.profileCheckSummary.publicActivitySnapshot
        }
      });
    }
  }
  await expireStaleScheduledPosts(input, ports, now);
  await releaseBoundedHeldScheduledPostRecovery(input, ports, now, nowMs);
  if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);

  // A full daily post allowance parks post work only. It must not stop comments,
  // notification replies or research from using their separate daily allowances.
  await parkDailyLimitedPosts(input, ports, now, nowMs);

  // Do not spend a read on notifications while higher-priority public work is due.
  // A notification-reply job itself is not a reason to skip the inbox check.
  const postDailyLimitReached = (candidate) => {
    if (candidate.kind !== 'post') return false;
    if (isPostCountReadbackUnavailable(input.heartbeatState, now.slice(0, 10))) return true;
    const count = input.heartbeatState.postCountByUtcDate?.[now.slice(0, 10)] ?? input.utcDateCount ?? 0;
    return Number.isInteger(count) && count >= 5;
  };
  const logicalHeartbeatId = input.logicalHeartbeatId ?? input.runId;
  const commentLimitReached = (candidate) =>
    !canAttemptCommentAction(input.heartbeatState, logicalHeartbeatId, candidate.kind);
  // Only an earlier original-post attempt starts the post cooldown.
  const previousPostAttempt = input.heartbeatState.lastPostAttemptAt ?? null;
  const postCooldownActive = (candidate) => {
    if (candidate.kind !== 'post' || !previousPostAttempt) return false;
    const previous = Date.parse(previousPostAttempt);
    return !Number.isFinite(previous) || nowMs < previous + POST_COOLDOWN_MS;
  };
  const publicWriteGapActive = (candidate) => {
    if (!PUBLIC_ACTION_KINDS.has(candidate.kind) || !input.heartbeatState.lastPublicWriteAt) return false;
    const previous = Date.parse(input.heartbeatState.lastPublicWriteAt);
    return !Number.isFinite(previous) || nowMs < previous + PUBLIC_ACTION_MIN_GAP_MS;
  };
  // A saved-intent action with an uncertain or missing outcome is a
  // readback-only reservation. Rebuild this set from the final durable job
  // snapshot immediately before selection, so inbox/list refreshes cannot
  // accidentally make an old reservation look like fresh work.
  const heldReadbackRecoveryIds = new Set();
  const readbackRecoveryCheckCache = new Map();
  const skipReadbackRecoveryJobIds = new Set(
    Array.isArray(input.skipReadbackRecoveryJobIds) ? input.skipReadbackRecoveryJobIds : []
  );
  const staleRunRecoveredActionIds = new Set(
    Array.isArray(input.staleRunRecoveredActionIds)
      ? input.staleRunRecoveredActionIds.filter(id => typeof id === 'string') : []
  );
  const wasRecoveredByStaleRun = candidate =>
    staleRunRecoveredActionIds.has(candidate.id) ||
    (typeof candidate.payload?.communityActionIntentId === 'string' &&
      staleRunRecoveredActionIds.has(candidate.payload.communityActionIntentId));
  const refreshReadbackRecoveryIds = async () => {
    heldReadbackRecoveryIds.clear();
    const candidates = input.jobs.filter(candidate =>
      !skipReadbackRecoveryJobIds.has(candidate.id) &&
      ['queued', 'deferred', 'running', 'held', 'completed'].includes(candidate.state) &&
      PUBLIC_ACTION_KINDS.has(candidate.kind) &&
      !wasRecoveredByStaleRun(candidate) &&
      isDue({ ...candidate, state: 'queued' }, nowMs));
    const unchecked = candidates.filter(candidate => !readbackRecoveryCheckCache.has(candidate.id));
    if (unchecked.length) {
      if (typeof ports.storage.listPublicActionStatesForJobs === 'function') {
        try {
          const states = await ports.storage.listPublicActionStatesForJobs(unchecked.map(candidate => candidate.id));
          if (!Array.isArray(states)) throw new Error('public-action-state-bulk-read-invalid');
          const byJobId = new Map(states.map(state => [state.jobId, state]));
          for (const candidate of unchecked) {
            const state = byJobId.get(candidate.id);
            if (!state?.intent) {
              readbackRecoveryCheckCache.set(candidate.id, false);
              continue;
            }
            const outcome = state.outcome ?? null;
            const outcomeAllowsReadback = !outcome || outcome.publicReadback === 'visible-unverified' ||
              (['accepted', 'timeout', 'unknown-before-recovery'].includes(outcome.transportOutcome) &&
                !['visible', 'not-visible'].includes(outcome.resolution?.state));
            readbackRecoveryCheckCache.set(candidate.id, outcomeAllowsReadback);
          }
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          // A failed bulk lookup is not evidence that an intent is absent.
          for (const candidate of unchecked) readbackRecoveryCheckCache.set(candidate.id, true);
        }
      } else if (typeof ports.storage.getPublicActionIntent === 'function') {
        for (const candidate of unchecked) {
          try {
            const savedIntent = await ports.storage.getPublicActionIntent(candidate.id);
            if (!savedIntent) {
              readbackRecoveryCheckCache.set(candidate.id, false);
              continue;
            }
            const outcome = typeof ports.storage.getPublicOutcome === 'function'
              ? await ports.storage.getPublicOutcome(candidate.id) : null;
            const outcomeAllowsReadback = !outcome || outcome.publicReadback === 'visible-unverified' ||
              (['accepted', 'timeout', 'unknown-before-recovery'].includes(outcome.transportOutcome) &&
                !['visible', 'not-visible'].includes(outcome.resolution?.state));
            readbackRecoveryCheckCache.set(candidate.id, outcomeAllowsReadback);
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            // An unreadable intent/outcome remains held; never guess and never submit.
            readbackRecoveryCheckCache.set(candidate.id, true);
          }
        }
      }
    }
    for (const candidate of candidates) {
      if (readbackRecoveryCheckCache.get(candidate.id) === true) {
        heldReadbackRecoveryIds.add(candidate.id);
      }
    }
  };

  const isReadbackRecoveryJob = candidate => heldReadbackRecoveryIds.has(candidate.id);
  // Each older joined-thread reservation may consume both requests in the
  // dedicated recovery pool (exact thread read, then public-profile fallback).
  // Process at most one held reservation per Worker step; counting jobs as
  // requests allowed a second job to exhaust the same two-request pool.
  let threadRecoveryJobsRemaining = 1;
  let lastThreadReadbackRecoveryResult = null;
  const runReservedThreadReadbackLane = async () => {
    if (threadRecoveryJobsRemaining <= 0 || heartbeatDeadlineReached(input, ports) ||
        typeof ports.communityActions?.readback !== 'function') return 0;
    const candidates = sortWorkByPriority(input.jobs.filter(candidate =>
      candidate.kind === 'thread-participation' &&
      isReadbackRecoveryJob(candidate) &&
      ['queued', 'deferred', 'held', 'completed'].includes(candidate.state) &&
      isDue({ ...candidate, state: 'queued' }, nowMs)
    ));
    let processed = 0;
    let candidatesChecked = 0;
    for (const candidate of candidates) {
      if (threadRecoveryJobsRemaining <= 0 || candidatesChecked >= 4) break;
      candidatesChecked += 1;
      let result;
      try {
        result = await executeCommunityActionJob({
          job: candidate, now, storage: ports.storage,
          communityActions: ports.communityActions, jobs: input.jobs,
          readbackOnly: true
        });
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        continue;
      }
      if (result?.readbackRequestUsed === true) threadRecoveryJobsRemaining -= 1;
      if (result?.readbackOnlyRecovery !== true) continue;
      heldReadbackRecoveryIds.delete(candidate.id);
      readbackRecoveryCheckCache.set(candidate.id, false);
      lastThreadReadbackRecoveryResult = result;
      processed += 1;
      if (!Array.isArray(input.readbackRecoveries)) input.readbackRecoveries = [];
      input.readbackRecoveries.push({
        jobId: candidate.id,
        kind: candidate.kind,
        jobState: typeof result.job?.state === 'string' ? result.job.state : 'unknown',
        publicReadback: result.publicReadback ?? 'unavailable',
        publicVerificationStatus: result.publicVerificationStatus ??
          result.publicReadbackEvidence?.verificationStatus ?? 'unknown',
        resolution: result.resolution ?? null,
        // Preserve bounded, sanitised readback diagnostics without a new request.
        publicReadbackEvidence: result.publicReadbackEvidence ?? null,
        publicWrites: 0,
        recoveryPoolLimit: 2,
        readbackRequestUsed: result.readbackRequestUsed === true
      });
      now = refreshClock();
      nowMs = Date.parse(now);
    }
    return processed;
  };
  const isPublicJobRunnable = (candidate) => {
    if (!isDue(candidate, nowMs) && !isReadbackRecoveryJob(candidate)) return false;
    // Existing uncertain submissions remain GET-only. Fresh Profile B work
    // is restricted to the three comment kinds by the public-action allowlist.
    if (isReadbackRecoveryJob(candidate)) return true;
    const ownerProfile = candidate.payload?.ownerProfile;
    if (ownerProfile !== undefined &&
        (!['a', 'b'].includes(ownerProfile) || ownerProfile !== effectiveWorkProfile)) return false;
    if (effectiveWorkProfile === 'b' && !['ordinary-comment', 'notification-reply', 'thread-participation'].includes(candidate.kind)) return false;
    return !postDailyLimitReached(candidate) &&
      !commentLimitReached(candidate) &&
      canAttemptCommentAction(input.heartbeatState, logicalHeartbeatId, candidate.kind) &&
      !postCooldownActive(candidate);
  };

  // A logical heartbeat has at most three public comment actions shared across
  // ordinary comments, joined-thread participation and notification replies.
  // Defer remaining comments until the next official heartbeat.
  const commentCapReached = commentActionsUsed(input.heartbeatState, logicalHeartbeatId) >= MAX_COMMENT_ACTIONS_PER_HEARTBEAT;
  if (commentCapReached) {
    const nextAttemptAt = nextOfficialCronWake(nowMs);
    for (const candidate of [...input.jobs]) {
      if (!['ordinary-comment', 'thread-participation', 'notification-reply'].includes(candidate.kind) ||
          !['queued', 'deferred'].includes(candidate.state) || !isDue(candidate, nowMs)) continue;
      const base = candidate.state === 'deferred' ? transitionJob(candidate, 'queued') : candidate;
      const deferred = transitionJob(base, 'deferred', {
        reason: 'three-comment-per-heartbeat-limit-reached',
        nextAttemptAt
      });
      await replaceAndSave(input, ports, candidate, deferred);
    }
  }

  // Read the inbox once per scheduled wake, even when an original post is due.
  // Continuation steps in the same wake reuse the saved result; a later :15/:45
  // wake performs a fresh scan so held replies cannot hide new notifications.
  if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);
  const inboxCheckedThisWake = typeof input.wakeSlot === 'string' &&
    input.notificationSyncSummary?.wakeSlot === input.wakeSlot;
  const inboxHasSafeContinuation = input.notificationSyncSummary?.available === true && (
    input.notificationSyncSummary.postsRemainingInPage === true ||
    input.notificationSyncSummary.commentPagesRemaining === true ||
    (input.notificationSyncSummary.notificationPagesRemaining === true &&
      input.notificationSyncSummary.paginationCursorUnavailable !== true)
  );
  const shouldCheckInbox = typeof input.wakeSlot === 'string'
    ? !inboxCheckedThisWake || (input.isContinuation === true && inboxHasSafeContinuation)
    : input.isContinuation !== true;
  let notificationSync = null;
  if (typeof ports.notifications?.sync === 'function' && shouldCheckInbox) {
    try {
      notificationSync = await ports.notifications.sync({ now });
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      const errorCode = error?.code ?? error?.name ?? 'unknown';
      const errorMessage = String(error?.message ?? '').replace(/Bearer\s+\S+/giu, 'Bearer [redacted]').slice(0, 180);
      notificationSync = {
        available: false,
        reason: 'notification-inbox-check-failed',
        errorCode,
        errorMessage,
        retryAttempts: Number.isSafeInteger(error?.retryAttempts) && error.retryAttempts >= 0
          ? error.retryAttempts : null,
        fallbackHostTried: error?.fallbackHostTried === true,
        transportErrorName: typeof error?.transportErrorName === 'string' ? error.transportErrorName : null,
        transportErrorCode: typeof error?.transportErrorCode === 'string' ? error.transportErrorCode : null,
        errorStatus: Number.isInteger(error?.status) ? error.status : null,
        failureCategory: typeof error?.failureCategory === 'string' ? error.failureCategory : null,
        errorEndpoint: typeof error?.endpoint === 'string' ? error.endpoint : null,
        platformError: typeof error?.platformError === 'string' ? error.platformError : null,
        platformHint: typeof error?.platformHint === 'string' ? error.platformHint : null,
        responseBodyKind: typeof error?.responseBodyKind === 'string' ? error.responseBodyKind : null,
        responsePreview: typeof error?.responsePreview === 'string' ? error.responsePreview : null,
        warnings: [`notification-inbox-check-failed:${errorCode}${errorMessage ? `:${errorMessage}` : ''}`]
      };
    }
    input.notificationSyncSummary = { ...notificationSync, wakeSlot: input.wakeSlot ?? null };
    input.notificationSyncThisStep = input.notificationSyncSummary;
    const notificationInboxUnavailable = notificationSync.available !== true ||
      notificationSync.notificationInboxReadFailed === true ||
      notificationSync.notificationInboxReadDeferredForBudget === true;
    const durableNotificationBacklogAvailable = notificationInboxUnavailable &&
      (notificationSync.durableBacklogAvailable === true ||
        notificationSync.pendingNotificationRecordsLoaded > 0 ||
        notificationSync.replyJobsCreated > 0 || notificationSync.replyJobsResumed > 0);
    if (notificationSync.available === true || durableNotificationBacklogAvailable) {
      input.pendingNotificationWork = Array.isArray(notificationSync.pendingWork)
        ? notificationSync.pendingWork : [];
      // The single refresh immediately before job selection incorporates any
      // notification jobs created or resumed above; avoid a second full D1 queue scan.
      if (durableNotificationBacklogAvailable) {
        input.notificationSyncSummary = {
          ...input.notificationSyncSummary,
          durableBacklogAvailable: true
        };
      }
    } else {
      // A live inbox outage must not strand already-saved replies. Only durable
      // pending notifications may run; the page cursor remains unchanged.
      input.pendingNotificationWork = [];
      input.notificationSyncSummary = {
        ...notificationSync,
        durableBacklogAvailable: false,
        warnings: Array.isArray(notificationSync.warnings) ? notificationSync.warnings
          : [`notification-inbox-unavailable:${notificationSync.reason ?? 'unknown'}`]
      };
      if (typeof ports.storage.recordHeartbeatEvent === 'function' && input.logicalHeartbeatId) {
        await ports.storage.recordHeartbeatEvent({
          id: `${input.runId}${eventIdScope}:notification-inbox-unavailable`,
          heartbeatId: input.logicalHeartbeatId,
          at: now,
          type: 'notification-inbox-unavailable',
          description: durableNotificationBacklogAvailable
            ? 'The live inbox is unavailable; Rusty is safely processing saved notification replies without advancing the inbox cursor.'
            : 'Rusty could not read notifications; saved replies remain queued until a safe read is available. Scheduled posts and comments may still continue.',
          details: {
            workerRunId: input.runId,
            wakeSlot: input.wakeSlot ?? null,
            reason: notificationSync.reason ?? 'unknown',
            available: false,
            notificationInboxReadFailed: notificationSync.notificationInboxReadFailed === true,
            durableBacklogAvailable: durableNotificationBacklogAvailable,
            notificationReplyProcessingHeld: !durableNotificationBacklogAvailable,
            errorCode: notificationSync.errorCode ?? null,
            errorMessage: notificationSync.errorMessage ?? null,
            errorStatus: notificationSync.errorStatus ?? null,
            failureCategory: notificationSync.failureCategory ?? null,
            errorEndpoint: notificationSync.errorEndpoint ?? null,
            platformError: notificationSync.platformError ?? null,
            platformHint: notificationSync.platformHint ?? null,
            responseBodyKind: notificationSync.responseBodyKind ?? null,
            responsePreview: notificationSync.responsePreview ?? null,
            homeActivityReadStatus: notificationSync.homeActivityReadStatus ?? null,
            homeActivityReadErrorCode: notificationSync.homeActivityReadErrorCode ?? null,
            homeActivityReadErrorStatus: notificationSync.homeActivityReadErrorStatus ?? null,
            homeActivityReadFailureCategory: notificationSync.homeActivityReadFailureCategory ?? null,
            homeActivityReadErrorEndpoint: notificationSync.homeActivityReadErrorEndpoint ?? null,
            homeActivityReadPlatformError: notificationSync.homeActivityReadPlatformError ?? null,
            homeActivityReadPlatformHint: notificationSync.homeActivityReadPlatformHint ?? null,
            pendingNotificationRecordsLoaded: notificationSync.pendingNotificationRecordsLoaded ?? null,
            pendingNotificationReplyJobs: notificationSync.pendingNotificationReplyJobs ?? null,
            notificationPageCursorPersisted: notificationSync.notificationPageCursorPersisted ?? null,
            notificationPageCursorAdvanced: notificationSync.notificationPageCursorAdvanced ?? null,
            notificationPageCursorHasMore: notificationSync.notificationPageCursorHasMore ?? null,
            retryAttempts: Number.isSafeInteger(notificationSync.retryAttempts) && notificationSync.retryAttempts >= 0
              ? notificationSync.retryAttempts : null,
            fallbackHostTried: notificationSync.fallbackHostTried === true,
            transportErrorName: notificationSync.transportErrorName ?? null,
            transportErrorCode: notificationSync.transportErrorCode ?? null
          }
        });
      }
    }
  }

  // /home can keep the overall check-in available while the detailed inbox
  // endpoint is still denied. Persist that partial failure separately so the
  // owner report does not lose the 403 details or mistake the cursor for read.
  const partialInboxSync = input.notificationSyncSummary;
  if (partialInboxSync?.available === true && partialInboxSync.notificationInboxReadFailed === true &&
      typeof ports.storage.recordHeartbeatEvent === 'function' && input.logicalHeartbeatId) {
    await ports.storage.recordHeartbeatEvent({
      id: `${input.runId}${eventIdScope}:notification-inbox-unavailable`,
      heartbeatId: input.logicalHeartbeatId,
      at: now,
      type: 'notification-inbox-unavailable',
      description: partialInboxSync.durableBacklogAvailable === true
        ? 'The detailed notification inbox could not be refreshed, but the /home check-in succeeded and the previously saved notification backlog is verified. Public activity and those saved replies remain available; the inbox cursor was retained.'
        : 'The detailed notification inbox could not be refreshed, but the /home check-in succeeded. Public activity remains available; saved replies stay queued until the inbox or a verified backlog is available; the inbox cursor was retained.',
      details: {
        workerRunId: input.runId,
        wakeSlot: input.wakeSlot ?? null,
        reason: partialInboxSync.reason ?? partialInboxSync.errorCode ?? 'notification-inbox-unavailable',
        available: true,
        notificationInboxReadFailed: true,
        durableBacklogAvailable: partialInboxSync.durableBacklogAvailable === true,
        notificationReplyProcessingHeld: partialInboxSync.durableBacklogAvailable !== true,
        notificationInboxReadDeferredForBudget: partialInboxSync.notificationInboxReadDeferredForBudget === true,
        errorCode: partialInboxSync.errorCode ?? null,
        errorMessage: partialInboxSync.errorMessage ?? null,
        errorStatus: partialInboxSync.errorStatus ?? null,
        failureCategory: partialInboxSync.failureCategory ?? null,
        errorEndpoint: partialInboxSync.errorEndpoint ?? null,
        platformError: partialInboxSync.platformError ?? null,
        platformHint: partialInboxSync.platformHint ?? null,
        responseBodyKind: partialInboxSync.responseBodyKind ?? null,
        responsePreview: partialInboxSync.responsePreview ?? null,
        homeActivityReadStatus: partialInboxSync.homeActivityReadStatus ?? null,
        homeActivityReadErrorCode: partialInboxSync.homeActivityReadErrorCode ?? null,
        homeActivityReadErrorStatus: partialInboxSync.homeActivityReadErrorStatus ?? null,
        homeActivityReadFailureCategory: partialInboxSync.homeActivityReadFailureCategory ?? null,
        homeActivityReadErrorEndpoint: partialInboxSync.homeActivityReadErrorEndpoint ?? null,
        homeActivityReadPlatformError: partialInboxSync.homeActivityReadPlatformError ?? null,
        homeActivityReadPlatformHint: partialInboxSync.homeActivityReadPlatformHint ?? null,
        homeActivityPostsAvailable: partialInboxSync.homeActivityPostsAvailable ?? null,
        pendingNotificationRecordsLoaded: partialInboxSync.pendingNotificationRecordsLoaded ?? null,
        pendingNotificationReplyJobs: partialInboxSync.pendingNotificationReplyJobs ?? null,
        notificationPageCursorPersisted: partialInboxSync.notificationPageCursorPersisted ?? null,
        notificationPageCursorAdvanced: partialInboxSync.notificationPageCursorAdvanced ?? null,
        notificationPageCursorHasMore: partialInboxSync.notificationPageCursorHasMore ?? null,
        retryAttempts: Number.isSafeInteger(partialInboxSync.retryAttempts) && partialInboxSync.retryAttempts >= 0
          ? partialInboxSync.retryAttempts : null,
        fallbackHostTried: partialInboxSync.fallbackHostTried === true,
        transportErrorName: partialInboxSync.transportErrorName ?? null,
        transportErrorCode: partialInboxSync.transportErrorCode ?? null
      }
    });
  }

  // A saved reply can run while inbox sync is unavailable only when the
  // sync layer explicitly confirms that it came from a previously verified
  // durable backlog. A genuinely failed read must not send an unverified old
  // reply, and must not prevent independent public work from running.
  const isRunnableNow = (candidate) => isPublicJobRunnable(candidate) &&
    // A due original post gets one attempt per logical heartbeat. Without this
    // fairness guard, two queued post slots can consume both worker steps and
    // leave freshly discovered replies/comments waiting behind the post backlog.
    !(candidate.kind === 'post' && !isReadbackRecoveryJob(candidate) &&
      input.heartbeatState.lastPostJobHeartbeatId === logicalHeartbeatId) &&
    !(candidate.kind === 'notification-reply' &&
      !isReadbackRecoveryJob(candidate) &&
      (input.notificationReplyBudgetHold === true ||
        (typeof ports.notifications?.sync === 'function' &&
         (input.notificationSyncSummary?.available === false ||
          input.notificationSyncSummary?.notificationInboxReadFailed === true ||
          input.notificationSyncSummary?.notificationInboxReadDeferredForBudget === true) &&
         input.notificationSyncSummary?.durableBacklogAvailable !== true)));
  const applyPersistedNotificationReplyBudgetHold = () => {
    // Notification replies have their own 15/day sub-cap inside the shared
    // 50/day comment/reply ledger.
    if (COMMENT_POLICY.NOTIFICATION_PER_DAY >= COMMENT_POLICY.PER_DAY) {
      if (input.heartbeatState) input.heartbeatState.notificationReplyDailyLimitHold = null;
      delete input.notificationReplyBudgetHold;
      delete input.notificationReplyBudgetHoldUntil;
      delete input.notificationReplyBudgetSnapshot;
      delete input.notificationReplyBudgetDiagnostics;
      if (isNotificationOnlyBudgetDiagnostics(input.resourceBudgetDiagnostics)) {
        input.resourceBudgetDiagnostics = null;
      }
      return;
    }
    const hold = input.heartbeatState?.notificationReplyDailyLimitHold;
    if (!hold) {
      if (input.heartbeatState) input.heartbeatState.notificationReplyDailyLimitHold = null;
      return;
    }
    const currentNowMs = Date.parse(now);
    const storedResetAt = typeof hold.resetAt === 'string' ? hold.resetAt : null;
    const storedResetMs = Date.parse(storedResetAt ?? '');
    if (!Number.isFinite(storedResetMs) || storedResetMs <= currentNowMs) {
      input.heartbeatState.notificationReplyDailyLimitHold = null;
      delete input.notificationReplyBudgetDiagnostics;
      delete input.notificationReplyBudgetSnapshot;
      if (isNotificationOnlyBudgetDiagnostics(input.resourceBudgetDiagnostics)) {
        input.resourceBudgetDiagnostics = null;
      }
      return;
    }
    const snapshot = hold.snapshot;
    const holdStatus = hold.status ?? snapshot?.status;
    if (!snapshot || !['exhausted', 'temporarily-held'].includes(holdStatus)) return;

    // This persisted hold mirrors the notification-reply sub-cap. The
    // combined 50/day comment ceiling is checked fresh by each comment lane;
    // an older shared-budget snapshot must never be attached to another job.
    const originalBuckets = Array.isArray(hold.limitingBuckets) ? hold.limitingBuckets : [];
    const committed = Number(snapshot.committed);
    const hasCount = Number.isFinite(committed) && committed >= 0;
    const notificationBucketAttribution = originalBuckets.length === 0 ||
      originalBuckets.includes('notificationReplies');
    const notificationTemporarilyHeld = snapshot.status === 'temporarily-held' &&
      notificationBucketAttribution;
    const notificationExhausted = notificationBucketAttribution && (hasCount
      ? committed >= COMMENT_POLICY.NOTIFICATION_PER_DAY
      : snapshot.status === 'exhausted');
    const limitingBuckets = notificationTemporarilyHeld || notificationExhausted || !hasCount
      ? ['notificationReplies'] : [];
    if (!limitingBuckets.length) {
      input.heartbeatState.notificationReplyDailyLimitHold = null;
      delete input.notificationReplyBudgetDiagnostics;
      delete input.notificationReplyBudgetSnapshot;
      if (isNotificationOnlyBudgetDiagnostics(input.resourceBudgetDiagnostics)) {
        input.resourceBudgetDiagnostics = null;
      }
      return;
    }

    const refreshedSnapshot = {
      ...snapshot,
      status: notificationExhausted ? 'exhausted' : 'temporarily-held',
      dailyLimit: COMMENT_POLICY.NOTIFICATION_PER_DAY,
      workingLimit: COMMENT_POLICY.NOTIFICATION_PER_DAY,
      ...(hasCount ? {
        remaining: Math.max(0, COMMENT_POLICY.NOTIFICATION_PER_DAY - committed)
      } : {})
    };
    const resetAt = notificationExhausted ? nextMidnight(now) : storedResetAt;
    const refreshedReason = notificationExhausted
      ? 'notification-reply-daily-limit' : hold.reason ?? 'temporarily-held';
    const refreshedHold = {
      ...hold,
      status: refreshedSnapshot.status,
      reason: refreshedReason,
      resetAt,
      snapshot: refreshedSnapshot,
      sharedBudget: null,
      limitingBuckets
    };
    input.heartbeatState.notificationReplyDailyLimitHold = refreshedHold;
    input.notificationReplyBudgetHold = true;
    input.notificationReplyBudgetHoldUntil = resetAt;
    input.notificationReplyBudgetSnapshot = refreshedSnapshot;
    input.notificationReplyBudgetDiagnostics = {
      scope: 'rusty-internal-daily-action-budget',
      resourceClass: 'application-policy',
      actionKind: 'notification-reply',
      reservationBucket: 'notificationReplies',
      parentBucket: 'commentReplyAttempts',
      reservationReason: refreshedReason,
      limitingBuckets,
      attributionStatus: hasCount ? 'identified' : 'unconfirmed',
      actionBudget: refreshedSnapshot,
      sharedBudget: null,
      resetAt
    };
    if (!hasSharedCommentReplyBudgetEvidence(input.resourceBudgetDiagnostics)) {
      input.resourceBudgetDiagnostics = input.notificationReplyBudgetDiagnostics;
    }
  };

  const selectRunnableJob = () => {
    const selected = selectRunnablePublicActionJob({
      jobs: input.jobs,
      nowMs,
      isRunnableNow,
      isReadbackRecoveryJob,
      lastServedLane: input.heartbeatState.lastCommentLane?.dayUtc === now.slice(0, 10)
        ? input.heartbeatState.lastCommentLane.lane : null
    });
    // A persisted notification hold describes only that lane. Do not attach
    // its diagnostics to an unrelated thread-participation or ordinary-comment
    // step; those actions perform their own fresh combined-budget check.
    if (selected && selected.kind !== 'notification-reply' &&
        isNotificationOnlyBudgetDiagnostics(input.resourceBudgetDiagnostics)) {
      input.resourceBudgetDiagnostics = null;
    }
    if (selected?.kind === 'notification-reply' && input.notificationReplyBudgetDiagnostics &&
        !hasSharedCommentReplyBudgetEvidence(input.resourceBudgetDiagnostics)) {
      input.resourceBudgetDiagnostics = input.notificationReplyBudgetDiagnostics;
    }
    return selected;
  };
  const staleCommentJobIdsChecked = new Set();
  const expireStaleDiscussionJobs = async () => {
    if (staleCommentJobIdsChecked.size >= MAX_STALE_DISCUSSION_JOBS_EXPIRED_PER_RUN ||
        typeof ports.storage.listPublicActionStatesForJobs !== 'function') return;
    const candidates = input.jobs
      .filter(candidate =>
        ['thread-participation', 'ordinary-comment', 'notification-reply'].includes(candidate?.kind) &&
        ['queued', 'deferred'].includes(candidate.state) &&
        !candidate.payload?.communityReservationKey &&
        !staleCommentJobIdsChecked.has(candidate.id))
      .sort((a, b) => (Date.parse(a.createdAt ?? a.scheduledAt ?? '') || 0) -
        (Date.parse(b.createdAt ?? b.scheduledAt ?? '') || 0))
      .slice(0, MAX_STALE_DISCUSSION_JOBS_EXPIRED_PER_RUN - staleCommentJobIdsChecked.size);
    const stale = [];
    const currentNowMs = Date.parse(now);
    for (const candidate of candidates) {
      staleCommentJobIdsChecked.add(candidate.id);
      const createdAtMs = Date.parse(candidate.createdAt ?? candidate.scheduledAt ?? '');
      let sourceCreatedAtMs = Date.parse(candidate.payload?.sourceCreatedAt ?? '');
      if (candidate.kind === 'thread-participation' && !Number.isFinite(sourceCreatedAtMs) &&
          typeof ports.storage.getResearchRecord === 'function' &&
          typeof candidate.sourceId === 'string' && candidate.sourceId.trim()) {
        try {
          const candidateRecord = await ports.storage.getResearchRecord(
            'discussion-candidate:' + candidate.sourceId
          );
          sourceCreatedAtMs = Date.parse(candidateRecord?.sourceCreatedAt ?? candidateRecord?.createdAt ?? '');
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
        }
      }
      // A job deferred by profile pacing is due at the next natural :15/:45
      // wake, exactly 30 minutes later. Keep that boundary eligible; expire it
      // only after its final scheduled opportunity has passed.
      const jobExpired = Number.isFinite(createdAtMs) && Number.isFinite(currentNowMs) &&
        currentNowMs - createdAtMs > COMMENT_JOB_IMMEDIATE_WINDOW_MS;
      const sourceExpired = candidate.kind === 'thread-participation' &&
        Number.isFinite(sourceCreatedAtMs) && Number.isFinite(currentNowMs) &&
        sourceCreatedAtMs <= currentNowMs &&
        currentNowMs - sourceCreatedAtMs > DISCUSSION_MAX_AGE_HOURS * 60 * 60_000;
      if (jobExpired || sourceExpired) stale.push({ ...candidate, staleExpiryReason: sourceExpired ? 'discussion-expired' : 'comment-expired-before-immediate-publish' });
    }
    if (!stale.length) return;
    let states;
    try {
      states = await ports.storage.listPublicActionStatesForJobs(stale.map(candidate => candidate.id));
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      return;
    }
    const jobsWithPublicIntent = new Set((Array.isArray(states) ? states : [])
      .filter(state => state?.intent).map(state => state.jobId));
    for (const candidate of stale) {
      if (jobsWithPublicIntent.has(candidate.id) || candidate.payload?.communityReservationKey) continue;
      const { staleExpiryReason, ...jobToExpire } = candidate;
      const expired = transitionJob(jobToExpire, 'failed', {
        reason: staleExpiryReason ?? 'comment-expired-before-immediate-publish',
        nextAttemptAt: null
      });
      const saved = await ports.storage.updateJob(expired);
      if (saved === false) continue;
      const index = input.jobs.findIndex(item => item.id === candidate.id);
      if (index >= 0) input.jobs[index] = expired;
    }
  };
  const refreshOpenJobs = async () => {
    const refreshed = typeof ports.storage.listOpenJobs === 'function'
      ? await ports.storage.listOpenJobs(500)
      : typeof ports.storage.listDueJobs === 'function'
        ? await ports.storage.listDueJobs(refreshClock(), 500) : null;
    if (refreshed) input.jobs.splice(0, input.jobs.length, ...refreshed);
    now = refreshClock();
    await expireStaleDiscussionJobs();
  };
  // Re-read durable jobs after the inbox await. A retry can become due during
  // that read, and the in-memory snapshot may also be stale after a continuation.
  await refreshOpenJobs();
  now = refreshClock();
  if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);
  await refreshReadbackRecoveryIds();
  await runReservedThreadReadbackLane();

  applyPersistedNotificationReplyBudgetHold();
  let job = selectRunnableJob();
  if (!job) {
    if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);
    // Pending notification replies are isolated work: an unsafe or held draft
    // must never starve independent discovery, community comments or research.
    // Continue through the independent research lane before reporting the hold.
    // Inbox trouble only holds notification replies. It must never stop the
    // independent post, comment, RSS or discussion-discovery lanes.
    if (input.deferResearchToCoordinator !== true) {
      await runHeartbeatResearchPhase(input, ports, now);
    }
    if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);
    // Reload unconditionally: research may have queued work, and a previously
    // deferred job may have crossed its due time while the cycle was running.
    await refreshOpenJobs();
    now = refreshClock();
    await refreshReadbackRecoveryIds();
    await runReservedThreadReadbackLane();
      applyPersistedNotificationReplyBudgetHold();
    job = selectRunnableJob();
  }
  if (!job && input.pendingNotificationWork?.length) {
    await refreshOpenJobs();
    now = refreshClock();
    await refreshReadbackRecoveryIds();
      applyPersistedNotificationReplyBudgetHold();
    job = selectRunnableJob();
  }
  if (!job && input.pendingNotificationWork?.length) {
    return finish(input, ports, now, 'safe-work-pending', {
      reason: input.notificationReplyBudgetHold === true ? 'notification-reply-daily-limit'
        : commentCapReached ? 'three-comment-per-heartbeat-limit-reached' : 'notification-reply-needs-a-safe-draft',
      safeWorkAllowed: true
    });
  }
  if (!job && input.notificationSyncSummary?.available === false) {
    return finish(input, ports, now, 'safe-work-pending', {
      reason: commentCapReached ? 'three-comment-per-heartbeat-limit-reached' : 'notification-inbox-unavailable',
      safeWorkAllowed: false
    });
  }
  if (!job && lastThreadReadbackRecoveryResult) {
    const { status: recoveryStatus, ...recoveryDetails } = lastThreadReadbackRecoveryResult;
    return finish(input, ports, now, recoveryStatus, {
      ...recoveryDetails,
      readbackOnlyRecovery: true,
      publicWrites: 0,
      ordinaryCommentsSent: 0
    });
  }
  if (!job) return finish(input, ports, now, 'idle', commentCapReached
    ? { reason: 'three-comment-per-heartbeat-limit-reached' }
    : {});
  if (!['post', 'ordinary-comment', 'notification-reply', 'follow-agent', 'thread-participation'].includes(job.kind)) {
    return finish(input, ports, now, 'safe-work-pending', { jobId: job.id, safeWorkAllowed: true });
  }

  if (job.kind === 'post' && !isReadbackRecoveryJob(job)) {
    input.heartbeatState.lastPostJobHeartbeatId = logicalHeartbeatId;
  }

  const utcDate = now.slice(0, 10);
  if (job.kind === 'post' && !isReadbackRecoveryJob(job)) {
    if (isPostCountReadbackUnavailable(input.heartbeatState, utcDate)) {
      const nextAttemptAt = nextOfficialCronWake(nowMs);
      const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
      const deferred = transitionJob(base, 'deferred', {
        reason: 'post-count-readback-unavailable',
        nextAttemptAt
      });
      await replaceAndSave(input, ports, job, deferred);
      return finish(input, ports, now, 'deferred', {
        job: deferred, reason: deferred.reason, nextAttemptAt
      });
    }
    const count = input.heartbeatState.postCountByUtcDate?.[utcDate] ?? input.utcDateCount ?? 0;
    const allowed = canPublishPost({ utcDateCount: count, slotState: job.state });
    if (!allowed.allowed) {
      if (allowed.reason === 'utc-daily-post-limit-reached') {
        if (job.payload?.postSlotKey) {
          const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
          const nextAttemptAt = nextUtcMidnight(now);
          const deferred = transitionJob(base, 'deferred', {
            reason: allowed.reason,
            nextAttemptAt
          });
          await replaceAndSave(input, ports, job, deferred);
          return finish(input, ports, now, 'deferred', {
            job: deferred, reason: allowed.reason, nextAttemptAt
          });
        }
        const held = transitionJob(job, 'held', { reason: allowed.reason });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'deferred', { job: held, reason: held.reason });
      }
      const held = transitionJob(job, 'held', { reason: allowed.reason });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason: held.reason });
    }
  }

  if (job.kind === 'post' && !isReadbackRecoveryJob(job)) {
    // A catch-up heartbeat can find several missed daily slots due at once.
    // Keep original posts at least 30 minutes apart, even after a rejection.
    const previousPostAttempt = input.heartbeatState.lastPostAttemptAt ?? null;
    if (previousPostAttempt) {
      const lastPostAt = Date.parse(previousPostAttempt);
      if (!Number.isFinite(lastPostAt)) {
        const held = transitionJob(job, 'held', { reason: 'last-post-attempt-time-unknown' });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'held', { job: held, reason: held.reason });
      }
      const postReadyAt = lastPostAt + POST_COOLDOWN_MS;
      if (nowMs < postReadyAt) {
        const nextAttemptAt = new Date(postReadyAt).toISOString();
        const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
        const deferred = transitionJob(base, 'deferred', {
          reason: 'moltbook-post-cooldown',
          nextAttemptAt
        });
        await replaceAndSave(input, ports, job, deferred);
        return finish(input, ports, now, 'deferred', {
          job: deferred,
          reason: deferred.reason,
          nextAttemptAt
        });
      }
    }
  }

  if (!isReadbackRecoveryJob(job) && input.heartbeatState.lastPublicWriteAt) {
    const last = Date.parse(input.heartbeatState.lastPublicWriteAt);
    if (!Number.isFinite(last)) {
      const held = transitionJob(job, 'held', { reason: 'last-public-write-time-unknown' });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason: held.reason });
    }
    if (nowMs < last + PUBLIC_ACTION_MIN_GAP_MS) {
      const nextAttemptAt = new Date(last + PUBLIC_ACTION_MIN_GAP_MS).toISOString();
      const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
      const deferred = transitionJob(base, 'deferred', { reason: 'minimum-public-write-gap', nextAttemptAt });
      await replaceAndSave(input, ports, job, deferred);
      return finish(input, ports, now, 'deferred', { job: deferred, nextAttemptAt });
    }
  }

  if (job.kind === 'follow-agent' || job.kind === 'thread-participation') {
    if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);
    const communityResult = await executeCommunityActionJob({
      job, now, storage: ports.storage, communityActions: ports.communityActions, jobs: input.jobs,
      workProfile: effectiveWorkProfile === 'a' || effectiveWorkProfile === 'b' ? effectiveWorkProfile : null,
      readbackOnly: effectiveWorkProfile === 'b' && isReadbackRecoveryJob(job),
      heartbeatId: logicalHeartbeatId
    });
    const publicWriteAt = communityResult.conservativeWriteGapStartedAt ??
      communityResult.submittedAt ??
      communityResult.submissionEvidence?.submittedAt ??
      now;
    if (communityResult.conservativeWriteGapStartedAt || communityResult.publicWrites > 0) {
      input.heartbeatState.lastPublicWriteAt = publicWriteAt;
    }
    if (job.kind === 'thread-participation' &&
        (communityResult.publicWrites > 0 || communityResult.conservativeWriteGapStartedAt)) {
      recordCommentActionAttempt(input.heartbeatState, logicalHeartbeatId, job.kind, publicWriteAt);
    }
    let writingExampleSaved = null;
    if (job.kind === 'thread-participation' && communityResult.resolution?.state === 'visible') {
      writingExampleSaved = await persistVerifiedWritingExample(
        ports, job, { id: job.id }, communityResult.publicReadback,
        communityResult.publicReadbackEvidence, communityResult.resolution, now
      );
    }
    return finish(input, ports, now, communityResult.status, {
      ...communityResult,
      ...(job.kind === 'thread-participation' ? { writingExampleSaved: writingExampleSaved === true } : {})
    });
  }

  let savedIntent = null;
  let savedIntentRead = false;
  let previousOutcome = null;
  // Resolve an existing public action before any scheduled-post preparation.
  // A saved intent/outcome means this is a retry or readback recovery, not a
  // fresh editorial task; never regenerate or mutate its submitted payload.
  if (job.kind === 'post') {
    if (typeof ports.storage.getPublicActionIntent === 'function') {
      try {
        savedIntent = await ports.storage.getPublicActionIntent(job.id);
        savedIntentRead = true;
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        const held = transitionJob(job, 'held', { reason: 'saved-public-action-intent-unavailable' });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'held', { job: held, reason: held.reason });
      }
    }
    if (typeof ports.storage.getPublicOutcome === 'function') {
      try {
        previousOutcome = await ports.storage.getPublicOutcome(job.id);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        const held = transitionJob(job, 'held', { reason: 'public-action-outcome-unavailable' });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'held', { job: held, reason: held.reason });
      }
    }
  }
  const hasExistingPublicAction = Boolean(savedIntent || previousOutcome);

  if (job.kind === 'post' && Array.isArray(ports.ideaCards) && !hasExistingPublicAction) {
    if (!ports.ideaRepository || typeof ports.ideaRepository.listIdeaHistory !== 'function' ||
        typeof ports.ideaRepository.saveIdeaUse !== 'function' ||
        typeof ports.ideaRepository.recordIdeaPerformance !== 'function' ||
        typeof ports.ideaRepository.listPostDraftHistory !== 'function' ||
        typeof ports.ideaRepository.getPostDraftBySlot !== 'function' ||
        typeof ports.ideaRepository.savePostDraft !== 'function') {
      const held = transitionJob(job, 'held', { reason: 'idea-repository-not-available' });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason: held.reason });
    }
    const postSlotName = job.payload?.postSlotName;
    const postSlotKey = job.payload?.postSlotKey;
    if (typeof postSlotName !== 'string' || !postSlotName ||
        typeof postSlotKey !== 'string' || !postSlotKey) {
      const held = transitionJob(job, 'held', { reason: 'post-slot-theme-missing' });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason: held.reason });
    }
    let selected;
    try {
      selected = await reserveIdeaForPost(ports.ideaRepository, ports.ideaCards, {
        theme: postSlotName,
        postSlotKey,
        selectedAt: now
      });
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      const held = transitionJob(job, 'held', { reason: 'idea-reservation-failed' });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason: held.reason });
    }
    if (!selected?.card || (job.payload.ideaCardId && job.payload.ideaCardId !== selected.card.id)) {
      const reason = selected?.card ? 'reserved-idea-does-not-match-job' : 'no-fresh-idea-available';
      const held = transitionJob(job, 'held', { reason });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason });
    }
    const [recentDraftHistory, savedSlotDraft] = await Promise.all([
      ports.ideaRepository.listPostDraftHistory(40),
      ports.ideaRepository.getPostDraftBySlot(postSlotKey)
    ]);
    const draftHistory = [...recentDraftHistory];
    if (savedSlotDraft && !draftHistory.some(item => item?.draftId === savedSlotDraft.draftId)) {
      // Preserve idempotency for a missed slot even when its saved draft is
      // older than the bounded recent-history window.
      draftHistory.push(savedSlotDraft);
    }
    draftHistory.sort((a, b) =>
      (Date.parse(a?.createdAt ?? '') || 0) - (Date.parse(b?.createdAt ?? '') || 0)
    );
    const savedSlotDraftIsApproved = savedSlotDraft &&
      typeof savedSlotDraft.text === 'string' && savedSlotDraft.text.trim() &&
      savedSlotDraft.editorialReview?.passed === true;
    const priorPostDraftAttempts = Number(job.payload?.postDraftAttemptCount ?? 0);
    const hasPriorEditorialRejection = job.reason === 'ai-post-writing-quality-repair-retry' ||
      job.reason === 'ai-post-draft-repair-retry' ||
      job.reason === 'scheduled-post-editorial-recovery-ready' ||
      job.reason === 'ai-post-writing-quality-rejected' ||
      job.payload?.postDraftFailureReason === 'ai-post-writing-quality-rejected' ||
      (Array.isArray(job.payload?.postDraftQaFeedback?.errors) && job.payload.postDraftQaFeedback.errors.length > 0) ||
      Number(job.payload?.postDraftRecoveryPreviousAttemptCount ?? 0) > 0;
    if (ports.firstPassOnly && hasPriorEditorialRejection && !savedSlotDraftIsApproved) {
      const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
      const held = recreateJob(base, {
        state: 'held',
        reason: 'ai-post-writing-quality-rejected-terminal',
        nextAttemptAt: null,
        payload: {
          ...job.payload,
          postDraftFailureReason: 'ai-post-writing-quality-rejected',
          postDraftAttemptCount: Math.max(1, Number.isFinite(priorPostDraftAttempts) ? priorPostDraftAttempts : 0),
          postSlotRecoveryPending: false
        }
      });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', {
        job: held, reason: held.reason,
        validationErrors: Array.isArray(job.payload?.postDraftQaFeedback?.errors)
          ? job.payload.postDraftQaFeedback.errors : []
      });
    }
    let draft = selectPostDraft(selected.card, {
      history: draftHistory,
      createdAt: now,
      postSlotKey
    });
    if (draft.status === 'held') {
      if (['saved-ai-post-failed-current-editorial-gate', 'saved-ai-post-failed-current-validation'].includes(draft.reason)) {
        await persistPostDraftLearning(ports, {
          job, now, errors: draft.validationErrors, attemptCount: 1,
          reason: draft.reason, responseDiagnostics: draft.responseDiagnostics,
          editorialReview: draft.editorialReview
        });
      }
      const held = transitionJob(job, 'held', { reason: draft.reason });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', {
        job: held, reason: held.reason, editorialReview: draft.editorialReview,
        validationErrors: draft.validationErrors ?? []
      });
    }
    if (draft.aiGenerated !== true) {
      if (draftHistory.some(item => item.postSlotKey === postSlotKey)) {
        const held = transitionJob(job, 'held', { reason: 'saved-post-draft-was-not-ai-generated' });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'held', { job: held, reason: held.reason });
      }
      if (typeof ports.writing?.draftPost !== 'function') {
        const held = transitionJob(job, 'held', { reason: 'accounted-ai-post-writer-unavailable' });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'held', { job: held, reason: held.reason });
      }
      let researchRecords = [];
      try {
        if (typeof ports.researchRepository?.listResearchRecords === 'function') {
          researchRecords = await ports.researchRepository.listResearchRecords({ limit: 100 });
        }
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        researchRecords = [];
      }
      // When the mixed research window is full, load the small writing-example
      // shelf by kind so newer RSS/community rows cannot hide proven examples.
      let writingExampleRecords = researchRecords;
      if (researchRecords.length >= 100 &&
          typeof ports.researchRepository?.listResearchRecords === 'function') {
        try {
          const approved = await ports.researchRepository.listResearchRecords({
            kind: 'writing-quality-example', lane: 'writing-quality-post', limit: 24
          });
          if (Array.isArray(approved)) writingExampleRecords = approved;
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          writingExampleRecords = researchRecords;
        }
      }
      // The mixed research window is intentionally bounded. When it is full,
      // load durable writing lessons by kind so newer RSS/community rows cannot
      // hide a rejected-draft lesson from the next scheduled post prompt.
      let writingLessonRecords = researchRecords.filter(item =>
        item?.kind === 'writing-draft-learning' && item.status === 'rejected'
      ).slice(0, 12);
      if (researchRecords.length >= 100 &&
          typeof ports.researchRepository?.listResearchRecords === 'function') {
        try {
          const lessons = await ports.researchRepository.listResearchRecords({
            kind: 'writing-draft-learning', limit: 12
          });
          if (Array.isArray(lessons)) writingLessonRecords = lessons;
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          // Keep any lessons present in the mixed window if the indexed read
          // has a transient failure; never turn this into a public-write retry.
        }
      }
      const usedCreativeHistory = [
        ...draftHistory,
        ...researchRecords.filter(item => item.kind === 'creative-use' && item.status === 'used')
      ];
      const inspirationContext = buildInspirationContext({
        now, history: usedCreativeHistory, research: researchRecords, ideaCards: [],
        maxInspiration: 3, maxResearch: 2, maxVocabulary: 4,
        vocabularySeed: `${postSlotKey}:${selected.card.id}`
      });
      const compactCreativeContext = {
        timestamp: inspirationContext.timestamp,
        // Put the dialect material before longer context so the live post prompt retains it under strict input limits.
        cockneyVocabulary: inspirationContext.cockneyVocabulary.slice(0, 4).map(item => ({
          phrase: item.phrase, meaning: item.meaning, category: item.category
        })),
        inspiration: inspirationContext.inspiration.slice(0, 3).map(item => ({
          id: item.id, kind: item.kind, guidance: String(item.guidance ?? '').slice(0, 150),
          tags: (item.tags ?? []).slice(0, 2)
        })),
        research: inspirationContext.research.slice(0, 2).map(item => ({
          id: item.id, title: String(item.title ?? '').slice(0, 80),
          summary: String(item.summary ?? '').slice(0, 180), source: item.source
        })),
        recentHistory: inspirationContext.recentHistory.slice(-10).map(item => ({
          createdAt: item.createdAt ?? null, topicKey: item.topicKey, category: item.category,
          premise: String(item.premise ?? '').slice(0, 100),
          angle: String(item.angle ?? '').slice(0, 80),
          angleKey: String(item.angleKey ?? '').slice(0, 32),
          jokeMechanism: String(item.jokeMechanism ?? '').slice(0, 60),
          openingPattern: String(item.openingPattern ?? '').slice(0, 48),
          structureKey: String(item.structureKey ?? '').slice(0, 32),
          openingKey: String(item.openingKey ?? '').slice(0, 32),
          topics: (item.topics ?? []).slice(0, 3),
          vocabularyTags: (item.vocabularyTags ?? []).slice(0, 3),
          text: String(item.text ?? '').slice(0, 160)
        })),
        rules: inspirationContext.rules.slice(0, 5).map(rule => String(rule).slice(0, 110)),
        successfulExamples: selectReusableWritingExamples(writingExampleRecords, 'post', now, 3),
        writingFeedbackRules: buildWritingQualityFeedbackRules(
          writingLessonRecords.filter(item => item?.kind === 'writing-draft-learning' && item.status === 'rejected').slice(0, 12),
          'post'
        )
      };
      const writingBrief = {
        version: 'rusty-final-v2-ai-post-2026-12-18',
        kind: 'post', voice: moltbookWritingPlaybook.voice,
        evidence: moltbookWritingPlaybook.evidence,
        themes: moltbookWritingPlaybook.themes,
        rules: moltbookWritingPlaybook.postRules,
        successfulExamples: compactCreativeContext.successfulExamples,
        // Carry learned feedback into the actual brief consumed by compact prompts.
        writingFeedbackRules: [
          ...postDraftQaRules(job.payload?.postDraftQaFeedback),
          ...compactCreativeContext.writingFeedbackRules
        ].slice(0, 3),
        instruction: 'Write a cheeky London post in British English, East End rhythm and a varied opening. Take a confident stance sharpened by contrast. Give readers a recognisable point with two precise premise details; use a third when the premise naturally supports it. Never pad or invent facts. Use a premise-specific comic turn when the seed naturally supports one; otherwise land a sharp, original opinion or recognisable observation with a clear contrast and memorable final point. A joke is optional, not a mandatory format. Do not hold a sound post solely because its premise does not support a punchline.' +
          postDraftQaInstruction(job.payload?.postDraftQaFeedback)
      };
      if (job.payload?.postSlotRecoveryPending === true) {
        const recoveryStarted = createJob({
          ...job,
          payload: {
            ...job.payload,
            postSlotRecoveryPending: false,
            postSlotRecoveryAttemptCount: Math.max(1, Number(job.payload?.postSlotRecoveryAttemptCount ?? 1)),
            postSlotRecoveryStartedAt: now
          }
        });
        await replaceAndSave(input, ports, job, recoveryStarted);
        job = recoveryStarted;
      }
      let generated;
      try {
        if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);
        generated = await ports.writing.draftPost({
          purpose: 'scheduled-post',
          reservationScopeId: `r:${input.heartbeatId ?? input.scopeId ?? 'unscoped'}:post:${job.id}:draft-${Math.max(0, Math.trunc(Number(job.payload?.postDraftAttemptCount ?? 0) || 0))}`,
          // The live scheduled-post lane has already hit finish_reason=length
          // at both 192 and 320 tokens. Use the budgeted 512-token ceiling on
          // the first pass as well as the one bounded technical retry; this is
          // not an editorial rewrite and cannot create another public action.
          maxOutputTokens: 512,
          // Use the bounded scheduled-post prompt so the approved idea card
          // remains intact when the system brief grows across a full-day run.
          compactPrompt: 'scheduled-post',
          // Share one editorial repair allowance across the AI writer and the
          // heartbeat retry. A resumed repair must not start a second repair.
          repairAttempt: Number(job.payload?.postSlotRecoveryAttemptCount ?? 0) > 0
            ? 0
            : Math.max(0, Math.min(SCHEDULED_POST_REPAIR_LIMIT, Math.trunc(Number(job.payload?.postDraftAttemptCount ?? 0) || 0))),
          subject: `${postSlotName}: create an original Moltbook post`,
          context: JSON.stringify(compactCreativeContext),
          sharedCreativeContext: compactCreativeContext,
          sourceText: JSON.stringify({
            ideaPremise: selected.card.premise,
            ideaCategory: selected.card.category,
            ideaSeed: selected.card.seed,
            jokeMechanism: selected.card.jokeMechanism,
            openingPattern: selected.card.openingPattern,
            structure: selected.card.structure,
            scheduledTheme: postSlotName
          }),
          writingBrief
        });
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        // Only the AI service's inference boundary may label a failure as a
        // provider error. Exceptions escaping the complete writing pipeline
        // can originate in context preparation or persistence, so preserve
        // their safe type/code without falsely blaming Gemma.
        const pipelineErrorName = typeof error?.name === 'string' && /^[a-z][a-z0-9]{0,31}$/iu.test(error.name)
          ? error.name.toLowerCase() : null;
        const safePipelineCodes = [
          ['approved-post-source-does-not-fit-reserved-input', 'approved-post-source-does-not-fit-reserved-input'],
          ['writing-context-exceeds-reserved-input-limit', 'writing-context-exceeds-reserved-input-limit'],
          ['real discussion or subject context is required', 'writing-context-empty']
        ];
        const safeMessageCode = safePipelineCodes.find(([message]) =>
          typeof error?.message === 'string' && error.message.includes(message))?.[1] ?? null;
        const pipelineErrorCode = typeof error?.code === 'string' && /^[a-z0-9_.-]{1,48}$/iu.test(error.code)
          ? error.code.toLowerCase() : safeMessageCode;
        const failureStage = error?.stage === 'usage-settlement' ? 'usage-settlement' : 'writing-pipeline';
        generated = {
          accepted: false,
          reason: 'ai-writing-pipeline-error',
          responseDiagnostics: {
            responseShape: 'none', failureClass: 'pipeline-error', completionState: 'pipeline-error',
            failureStage, pipelineErrorName, pipelineErrorCode, providerCode: null, providerInvoked: null,
            textReturned: false, textCharacters: 0, inputTokens: null, outputTokens: null
          }
        };
      }
      if (generated?.accepted !== true) {
        const reason = generated?.reason ?? 'ai-post-draft-not-accepted';
        const responseDiagnostics = generated?.responseDiagnostics && typeof generated.responseDiagnostics === 'object'
          ? generated.responseDiagnostics : null;
        if (reason === 'ai-daily-neuron-quota-exhausted') {
          const nextAttemptAt = nextUtcMidnight(now);
          const deferred = recreateJob(job, {
            state: 'deferred',
            reason: 'ai-post-daily-neuron-quota-exhausted',
            nextAttemptAt,
            payload: job.payload
          });
          await replaceAndSave(input, ports, job, deferred);
          return finish(input, ports, now, 'deferred', {
            job: deferred, reason: deferred.reason, nextAttemptAt,
            responseDiagnostics
          });
        }
        const qualityErrors = Array.isArray(generated?.draftDiagnostics?.reasons)
          ? [...new Set(generated.draftDiagnostics.reasons.filter(error => Object.hasOwn(POST_DRAFT_QA_GUIDANCE, error)))]
          : [];
        const { repairsUsed, draftAttemptCount } = postRepairAccounting(job, generated);
        const technicalRetries = Number(job.payload?.postDraftTechnicalRetryCount ?? 0);
        const technicalFailure = ['provider-error', 'pipeline-error', 'refusal', 'output-limit', 'malformed-output', 'empty-output']
          .includes(responseDiagnostics?.failureClass);
        if (technicalFailure) {
          await persistPostDraftRecord(ports, {
            id: 'writing-draft-outcome:post:' + job.id + ':' + crypto.randomUUID(),
            kind: 'writing-draft-outcome', lane: 'writing-quality', subjectId: job.id,
            createdAt: now, status: 'technical-failure', reason,
            failureClass: responseDiagnostics.failureClass,
            responseDiagnostics: {
              failureClass: responseDiagnostics.failureClass ?? null,
              providerCode: responseDiagnostics.providerCode ?? null,
              failureStage: responseDiagnostics.failureStage ?? null,
              providerErrorName: responseDiagnostics.providerErrorName ?? null,
              providerHttpStatus: Number.isInteger(responseDiagnostics.providerHttpStatus) ? responseDiagnostics.providerHttpStatus : null,
              providerCauseCode: responseDiagnostics.providerCauseCode ?? null,
              pipelineErrorName: responseDiagnostics.pipelineErrorName ?? null,
              pipelineErrorCode: responseDiagnostics.pipelineErrorCode ?? null,
              providerInvoked: responseDiagnostics.providerInvoked ?? null,
              responseShape: responseDiagnostics.responseShape ?? null,
              completionState: responseDiagnostics.completionState ?? null,
              finishReason: responseDiagnostics.finishReason ?? null,
              incompleteReason: responseDiagnostics.incompleteReason ?? null,
              textCharacters: responseDiagnostics.textCharacters ?? 0,
              inputTokens: responseDiagnostics.inputTokens ?? null,
              outputTokens: responseDiagnostics.outputTokens ?? null
            }
          });
          const retry = technicalRetries < 1 && reason !== 'ai-response-refused';
          const nextAttemptAt = retry ? nextOfficialCronWake(nowMs) : null;
          const updated = retry ? recreateJob(job, {
            state: 'deferred', reason: 'ai-post-' + reason, nextAttemptAt,
            payload: { ...job.payload, postDraftTechnicalRetryCount: technicalRetries + 1, postDraftAttemptCount: repairsUsed }
          }) : transitionJob(job, 'held', { reason: 'ai-post-' + reason });
          await replaceAndSave(input, ports, job, updated);
          return finish(input, ports, now, updated.state, {
            job: updated, reason: updated.reason, nextAttemptAt, responseDiagnostics
          });
        }
        if (qualityErrors.length) {
          await persistPostDraftLearning(ports, {
            job, now, errors: qualityErrors, attemptCount: draftAttemptCount, reason,
            responseDiagnostics, editorialReview: generated?.editorialReview
          });
        }
        if (!ports.firstPassOnly && reason === 'writing-quality-rejected' && qualityErrors.length && repairsUsed < SCHEDULED_POST_REPAIR_LIMIT) {
          const nextAttemptAt = nextOfficialCronWake(nowMs);
          const deferred = recreateJob(job, {
            state: 'deferred', reason: 'ai-post-writing-quality-repair-retry', nextAttemptAt,
            payload: {
              ...job.payload,
              postDraftAttemptCount: repairsUsed + 1,
              postDraftQaFeedback: { errors: qualityErrors },
              postDraftModel: generated?.model ?? generated?.aiWriting?.model ?? responseDiagnostics?.providerModel ?? null,
              postDraftModelSource: (generated?.model ?? generated?.aiWriting?.model ?? responseDiagnostics?.providerModel)
                ? 'workers-ai-resolved-model' : null
            }
          });
          await replaceAndSave(input, ports, job, deferred);
          return finish(input, ports, now, 'deferred', {
            job: deferred, reason: deferred.reason, nextAttemptAt, validationErrors: qualityErrors,
            editorialReview: generated?.editorialReview ?? generated?.draftDiagnostics?.editorialReview ?? null,
            responseDiagnostics
          });
        }
        const nextAttemptAt = ['neuron-budget-reservation-denied', 'exhausted'].includes(reason)
          ? new Date(Math.floor(Date.parse(now) / 86_400_000) * 86_400_000 + 86_400_000).toISOString()
          : reason === 'ai-request-failed' ? nextOfficialCronWake(nowMs) : null;
        const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
        const updated = nextAttemptAt
          ? transitionJob(base, 'deferred', { reason: `ai-post-${reason}`, nextAttemptAt })
          : qualityErrors.length
            ? recreateJob(job, {
                state: 'held', reason: `ai-post-${reason}`,
                payload: {
                  ...job.payload,
                  postDraftAttemptCount: draftAttemptCount,
                  postDraftQaFeedback: { errors: qualityErrors },
                  postDraftModel: generated?.model ?? generated?.aiWriting?.model ?? responseDiagnostics?.providerModel ?? null,
                  postDraftModelSource: (generated?.model ?? generated?.aiWriting?.model ?? responseDiagnostics?.providerModel)
                    ? 'workers-ai-resolved-model' : null
                }
              })
            : transitionJob(base, 'held', { reason: `ai-post-${reason}` });
        await replaceAndSave(input, ports, job, updated);
        return finish(input, ports, now, updated.state, {
          job: updated, reason: updated.reason, nextAttemptAt,
          validationErrors: qualityErrors,
          editorialReview: generated?.editorialReview ?? generated?.draftDiagnostics?.editorialReview ?? null,
          responseDiagnostics
        });
      }
      draft = createAiPostDraft(selected.card, { ...draft, postSlotKey }, generated.text, {
        history: draftHistory, createdAt: now, maximumCharacters: MOLTBOOK_POST_BODY_MAX_CHARACTERS,
        model: generated.model ?? generated.aiWriting?.model ?? generated.responseDiagnostics?.providerModel ?? null,
        inspirationIds: inspirationContext.inspiration.map(item => item.id),
        researchIds: inspirationContext.research.map(item => item.id),
        responseDiagnostics: generated.responseDiagnostics ?? null
      });
      if (draft.status === 'held') {
        const validationErrors = Array.isArray(draft.errors)
          ? [...new Set(draft.errors.filter(error => Object.hasOwn(POST_DRAFT_QA_GUIDANCE, error)))]
          : [];
        const { repairsUsed, draftAttemptCount } = postRepairAccounting(job, generated);
        if (validationErrors.length) {
          await persistPostDraftLearning(ports, {
            job, now, errors: validationErrors, attemptCount: draftAttemptCount,
            reason: draft.reason, responseDiagnostics: draft.responseDiagnostics,
            editorialReview: draft.editorialReview
          });
        }
        if (!ports.firstPassOnly && draft.reason === 'ai-post-draft-failed-validation' && validationErrors.length && repairsUsed < 1) {
          const nextAttemptAt = nextOfficialCronWake(nowMs);
          const deferred = recreateJob(job, {
            state: 'deferred',
            reason: 'ai-post-draft-repair-retry',
            nextAttemptAt,
            payload: {
              ...job.payload,
              postDraftAttemptCount: repairsUsed + 1,
              postDraftQaFeedback: { errors: validationErrors }
            }
          });
          await replaceAndSave(input, ports, job, deferred);
          return finish(input, ports, now, 'deferred', {
            job: deferred, reason: deferred.reason, nextAttemptAt, validationErrors,
            editorialReview: draft.editorialReview ?? null,
            responseDiagnostics: draft.responseDiagnostics ?? null
          });
        }
        const held = validationErrors.length
          ? recreateJob(job, {
              state: 'held',
              reason: draft.reason,
              payload: {
                ...job.payload,
                postDraftAttemptCount: draftAttemptCount,
                postDraftQaFeedback: { errors: validationErrors },
                postDraftModel: draft.aiModel ?? draft.responseDiagnostics?.providerModel ?? null,
                postDraftModelSource: (draft.aiModel ?? draft.responseDiagnostics?.providerModel)
                  ? 'workers-ai-resolved-model' : null
              }
            })
          : transitionJob(job, 'held', { reason: draft.reason });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'held', {
          job: held, reason: held.reason, validationErrors: draft.errors ?? [],
          editorialReview: draft.editorialReview ?? null,
          responseDiagnostics: draft.responseDiagnostics ?? null
        });
      }
    }
    const savedDraft = await ports.ideaRepository.savePostDraft(draft);
    const {
      postDraftAttemptCount: _postDraftAttemptCount,
      postDraftQaFeedback: _postDraftQaFeedback,
      postDraftTechnicalRetryCount: _postDraftTechnicalRetryCount,
      ...cleanJobPayload
    } = job.payload ?? {};
    const preparedPayload = structuredClone({
      ...cleanJobPayload,
      text: savedDraft.text,
      submolt: selectPostSubmolt(selected.card.category),
      ideaCardId: selected.card.id,
      ideaPremise: selected.card.premise,
      ideaSeed: selected.card.seed,
      ideaTheme: postSlotName,
      ideaRepetitionScore: selected.repetitionScore,
      postDraftId: savedDraft.draftId,
      postDraftModel: savedDraft.aiModel ?? null,
      postDraftModelSource: savedDraft.aiModel ? 'workers-ai-resolved-model' : null,
      postDraftEditorialReview: draft.editorialReview && typeof draft.editorialReview === 'object' ? {
        passed: draft.editorialReview.passed === true,
        tier: ['gold', 'silver'].includes(draft.editorialReview.tier) ? draft.editorialReview.tier : null,
        scores: draft.editorialReview.scores && typeof draft.editorialReview.scores === 'object'
          ? Object.fromEntries(['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge']
            .filter(key => Number.isFinite(draft.editorialReview.scores[key]))
            .map(key => [key, draft.editorialReview.scores[key]]))
          : null
      } : null,
      postDraftOpening: savedDraft.openingKey,
      postDraftStructure: savedDraft.structureKey,
      postDraftMechanism: savedDraft.mechanismKey,
      creativeInspirationIds: draft.creativeInspirationIds ?? job.payload.creativeInspirationIds ?? [],
      creativeResearchIds: draft.creativeResearchIds ?? job.payload.creativeResearchIds ?? [],
      creativeTopicKey: draft.topicKey,
      creativeOpeningKey: draft.openingKey,
      creativeStructureKey: draft.structureKey,
      creativePremise: draft.premise ?? selected.card.premise,
      creativeAngle: draft.angle ?? selected.card.angle,
      creativeAngleKey: draft.angleKey,
      creativeJokeMechanism: draft.jokeMechanism ?? selected.card.jokeMechanism,
      creativeOpeningPattern: draft.openingPattern ?? selected.card.openingPattern,
      creativeTopics: draft.topics ?? selected.card.topics ?? [selected.card.category],
      creativeVocabularyTags: draft.vocabularyTags ?? selected.card.vocabularyTags ?? []
    });
    const preparedJob = Object.freeze({ ...job, payload: Object.freeze(preparedPayload) });
    await replaceAndSave(input, ports, job, preparedJob);
    job = preparedJob;
  }

  const bucket = job.kind === 'ordinary-comment' ? 'ordinaryComments'
    : job.kind === 'notification-reply' ? 'notificationReplies' : null;
  let reservation = null;

  const candidateIntent = createPublicActionIntent({
    id: job.id,
    idempotencyKey: job.idempotencyKey,
    kind: job.kind,
    sourceId: job.sourceId,
    payload: job.payload ?? {},
    createdAt: now,
    ...(effectiveWorkProfile === 'a' || effectiveWorkProfile === 'b' ? { workProfile: effectiveWorkProfile } : {})
  });

  if (job.kind !== 'post') {
    if (typeof ports.storage.getPublicActionIntent === 'function') {
      try {
        savedIntent = await ports.storage.getPublicActionIntent(candidateIntent.id);
        savedIntentRead = true;
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        const held = transitionJob(job, 'held', { reason: 'saved-public-action-intent-unavailable' });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'held', { job: held, reason: held.reason });
      }
    }

    if (typeof ports.storage.getPublicOutcome === 'function') {
      try {
        previousOutcome = await ports.storage.getPublicOutcome(candidateIntent.id);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        const held = transitionJob(job, 'held', { reason: 'public-action-outcome-unavailable' });
        await replaceAndSave(input, ports, job, held);
        return finish(input, ports, now, 'held', { job: held, reason: held.reason });
      }
    }
  }

  const holdCurrentJob = reason => {
    const base = job.state === 'held' ? transitionJob(job, 'queued') : job;
    return transitionJob(base, 'held', { reason });
  };
  let intent = candidateIntent;
  if (savedIntent) {
    if (!savedIntentMatchesJob(savedIntent, candidateIntent)) {
      const held = holdCurrentJob('public-action-intent-conflict');
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason: held.reason });
    }
    try {
      intent = createPublicActionIntent(savedIntent);
    } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
      const held = holdCurrentJob('saved-public-action-intent-invalid');
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason: held.reason });
    }
  }

  if (previousOutcome && (!savedIntentRead || !savedIntent)) {
    const held = transitionJob(job, 'held', { reason: 'saved-public-action-intent-unavailable' });
    await replaceAndSave(input, ports, job, held);
    return finish(input, ports, now, 'held', { job: held, reason: held.reason });
  }

  // An intent without an outcome may mean the worker stopped after a public
  // submission but before persisting its result. Treat it as uncertain and
  // reconcile by public readback only; never submit it again blindly.
  if (!previousOutcome && savedIntent) {
    previousOutcome = {
      actionId: intent.id,
      idempotencyKey: intent.idempotencyKey,
      transportOutcome: 'unknown-before-recovery',
      publicReadback: 'unavailable',
      publicReadbackEvidence: {
        available: false,
        visible: false,
        verificationStatus: 'unknown',
        evidence: 'saved-intent-exists-without-recorded-outcome'
      },
      submissionEvidence: null,
      resolution: {
        state: 'uncertain',
        retryable: false,
        reason: 'submission-state-unknown-before-recovery'
      }
    };
  }

  const supportedPublicKind = ['post', 'ordinary-comment', 'notification-reply', 'thread-participation'].includes(job.kind);
  const previousOutcomeIsVerified = job.kind === 'post'
    ? isVerifiedPostOutcome(job, previousOutcome)
    : isVerifiedCommentOutcome(job, previousOutcome);
  const previousOutcomeIsPubliclyVisible = job.kind === 'post'
    ? isPubliclyVisiblePostOutcome(job, previousOutcome)
    : isPubliclyVisibleCommentOutcome(job, previousOutcome);

  if (previousOutcome?.resolution?.state === 'visible' && supportedPublicKind &&
      !previousOutcomeIsPubliclyVisible) {
    // A legacy terminal state without exact public listing evidence is still
    // rechecked GET-only. A missing green badge alone is not a publication failure.
    previousOutcome = {
      ...previousOutcome,
      publicReadback: 'unavailable',
      resolution: { state: 'uncertain', retryable: false, reason: 'public-visibility-proof-incomplete' }
    };
  }

  if (previousOutcome?.resolution?.state === 'visible' && previousOutcomeIsPubliclyVisible) {
    const writingQualityExampleSaved = previousOutcomeIsVerified
      ? await persistVerifiedWritingExample(
          ports, job, intent, previousOutcome.publicReadback,
          previousOutcome.publicReadbackEvidence, previousOutcome.resolution, now
        )
      : null;
    if (writingQualityExampleSaved === false) {
      const deferred = deferWritingExampleCapture(job, nowMs);
      await replaceAndSave(input, ports, job, deferred);
      await completePublicSubmissionMarker(
        ports.storage, intent, previousOutcome.resolution,
        previousOutcome.publicReadbackEvidence?.readbackAt ?? now
      );
      return finish(input, ports, now, deferred.state, {
        job: deferred, reason: deferred.reason, publicWrites: 0,
        writingQualityExampleSaved: false, nextAttemptAt: deferred.nextAttemptAt ?? null
      });
    }
    const completed = transitionJob(job, 'completed', { reason: 'public-readback-already-confirmed' });
    await replaceAndSave(input, ports, job, completed);
    await completePublicSubmissionMarker(
      ports.storage, intent, previousOutcome.resolution,
      previousOutcome.publicReadbackEvidence?.readbackAt ?? now
    );
    return finish(input, ports, now, 'processed', {
      job: completed, resolution: previousOutcome.resolution,
      publicReadback: previousOutcome.publicReadback,
      publicVerificationStatus: previousOutcome.publicReadbackEvidence?.verificationStatus ?? 'unknown',
      publicReadbackEvidence: previousOutcome.publicReadbackEvidence ?? null,
      publicWrites: 0,
      ...(writingQualityExampleSaved === null ? {} : { writingQualityExampleSaved })
    });
  }

  if (heldReadbackRecoveryIds.has(job.id) && input.deferPublicReadback === true) {
    return finish(input, ports, now, 'deferred', {
      job,
      actionId: intent.id,
      readbackOnlyRecovery: true,
      publicWrites: 0,
      reason: 'public-action-readback-deferred-to-workflow'
    });
  }

  const recoveredAction = await reconcileUncertainPublicAction(
    input, ports, job, intent, previousOutcome, now, nowMs
  );
  if (recoveredAction) return finish(input, ports, now, recoveredAction.status, recoveredAction);

  // Apply the same final-content payment guard to ordinary comments and
  // notification replies before their public intent is persisted. Existing
  // saved intents/outcomes have already taken the GET-only recovery path above.
  if (!savedIntent && !previousOutcome &&
      ['ordinary-comment', 'notification-reply'].includes(job.kind)) {
    const commentText = job.payload?.text ?? job.payload?.content ?? job.payload?.commentText;
    if (hasUnverifiedCryptoPaymentInstruction(commentText)) {
      const held = transitionJob(job, 'held', { reason: 'unsafe-crypto-payment-instruction' });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', {
        job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsAttempted: 0
      });
    }
  }

  let sourcePostReadback = null;

  let sharedCommentReplyBudget = null;
  if (bucket) {
    const sharedBudget = await getSharedCommentReplyBudget(ports.storage, now);
    if (!sharedBudget.ok) {
      const held = transitionJob(job, 'held', { reason: 'shared-comment-reply-budget-unavailable' });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', { job: held, reason: held.reason });
    }
    sharedCommentReplyBudget = sharedBudget;
    if (sharedBudget.committed >= sharedBudget.limit) {
      const deferred = transitionJob(job, 'deferred', {
        reason: 'shared-comment-reply-daily-limit',
        nextAttemptAt: nextMidnight(now)
      });
      const resourceBudgetDiagnostics = {
        scope: 'rusty-internal-daily-action-budget',
        resourceClass: 'application-policy',
        actionKind: job.kind,
        reservationBucket: bucket,
        parentBucket: 'commentReplyAttempts',
        reservationReason: 'shared-comment-reply-daily-limit',
        limitingBuckets: ['commentReplyAttempts'],
        attributionStatus: 'identified',
        actionBudget: null,
        sharedBudget: {
          status: 'exhausted',
          committed: sharedBudget.committed,
          sharedLedgerCommitted: sharedBudget.sharedCommitted ?? null,
          joinedDiscussionCommitted: sharedBudget.joinedCommitted ?? null,
          dailyLimit: sharedBudget.limit,
          workingLimit: sharedBudget.limit,
          remaining: sharedBudget.remaining,
          dayUtc: now.slice(0, 10),
          snapshotAt: sharedBudget.snapshotAt ?? null
        },
        sharedBudgetSnapshotAt: sharedBudget.snapshotAt ?? null,
        resetAt: deferred.nextAttemptAt
      };
      await replaceAndSave(input, ports, job, deferred);
      return finish(input, ports, now, 'deferred', {
        job: deferred,
        reason: deferred.reason,
        nextAttemptAt: deferred.nextAttemptAt,
        resourceBudgetDiagnostics
      });
    }
  }

  if (sharedCommentReplyBudget) {
    const profileHold = getProfileCommentPacingHold({ now, actionProfile: intent.workProfile ?? null,
      currentWorkProfile: effectiveWorkProfile, sharedCommitted: sharedCommentReplyBudget.committed });
    if (profileHold) {
      const deferred = transitionJob(job, 'deferred', { reason: profileHold.reason, nextAttemptAt: profileHold.nextAttemptAt });
      const resourceBudgetDiagnostics = {
        scope: 'rusty-internal-daily-action-budget', resourceClass: 'application-policy',
        actionKind: job.kind, reservationBucket: bucket, parentBucket: 'commentReplyAttempts',
        reservationReason: profileHold.reason, limitingBuckets: profileHold.reason === 'comment-profile-mismatch' ? ['profileOwnership'] : ['commentReplyAttempts'],
        attributionStatus: intent.workProfile ? 'identified' : 'unattributed', actionBudget: null,
        sharedBudget: { status: 'temporarily-held', committed: sharedCommentReplyBudget.committed,
          sharedLedgerCommitted: sharedCommentReplyBudget.sharedCommitted ?? null,
          joinedDiscussionCommitted: sharedCommentReplyBudget.joinedCommitted ?? null,
          profileACommitted: sharedCommentReplyBudget.profileACommitted,
          profileBCommitted: sharedCommentReplyBudget.profileBCommitted,
          profileUnknownCommitted: sharedCommentReplyBudget.profileUnknownCommitted,
          dailyLimit: sharedCommentReplyBudget.limit, workingLimit: sharedCommentReplyBudget.limit,
          remaining: sharedCommentReplyBudget.remaining, dayUtc: now.slice(0,10),
          snapshotAt: sharedCommentReplyBudget.snapshotAt ?? null },
        sharedBudgetSnapshotAt: sharedCommentReplyBudget.snapshotAt ?? null, resetAt: deferred.nextAttemptAt
      };
      await replaceAndSave(input, ports, job, deferred);
      return finish(input, ports, now, 'deferred', { job: deferred, reason: deferred.reason,
        nextAttemptAt: deferred.nextAttemptAt, resourceBudgetDiagnostics });
    }
  }

  if (!savedIntent && !previousOutcome && job.kind === 'ordinary-comment') {
    if (typeof ports.storage.getNotificationCommentPageState !== 'function') {
      const held = transitionJob(job, 'held', { reason: 'notification-post-history-unavailable' });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', {
        job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsAttempted: 0
      });
    }
    let notificationPageState;
    try {
      notificationPageState = await ports.storage.getNotificationCommentPageState(
        job.payload?.postId ?? job.sourceId
      );
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      const held = transitionJob(job, 'held', { reason: 'notification-post-history-unavailable' });
      await replaceAndSave(input, ports, job, held);
      return finish(input, ports, now, 'held', {
        job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsAttempted: 0
      });
    }
    if (notificationPageState) {
      const cancelled = transitionJob(job, 'cancelled', {
        reason: 'source-handled-by-notification-lane'
      });
      await replaceAndSave(input, ports, job, cancelled);
      return finish(input, ports, now, 'processed', {
        job: cancelled,
        reason: 'ordinary-comment-superseded-by-notification-lane',
        publicWrites: 0,
        ordinaryCommentsAttempted: 0
      });
    }
    const sourceRead = await readOrdinaryCommentSourcePost(ports, job, now);
    if (sourceRead.status !== 'available') {
      const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
      const updated = transitionJob(base, sourceRead.status, {
        reason: sourceRead.reason,
        nextAttemptAt: sourceRead.nextAttemptAt ?? null
      });
      await replaceAndSave(input, ports, job, updated);
      return finish(input, ports, now, sourceRead.status, {
        job: updated,
        reason: sourceRead.reason,
        nextAttemptAt: sourceRead.nextAttemptAt ?? null,
        publicWrites: 0,
        ordinaryCommentsAttempted: 0
      });
    }
    sourcePostReadback = sourceRead;
  }

  let saved = false;
  try {
    saved = await ports.storage.saveIntent(intent) === true;
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    saved = false;
  }
  if (!saved) {
    if (reservation) {
      if (typeof ports.storage.settleUsage === 'function') {
        await ports.storage.settleUsage(reservation.id, 0, { usageSource: 'measured' });
      } else settleUsage(ports.ledger, reservation.id, 0, { usageSource: 'measured' });
    }
    const held = transitionJob(job, 'held', { reason: 'intent-save-not-confirmed' });
    await replaceAndSave(input, ports, job, held);
    return finish(input, ports, now, 'held', { job: held, reason: held.reason });
  }

  if (bucket) {
    const reserved = typeof ports.storage.reserveUsage === 'function'
      ? await ports.storage.reserveUsage(bucket, 1, job.id, now)
      : reserveUsage(ports.ledger, bucket, 1, job.id, now);
    if (!reserved.ok) {
      // The combined shared-limit pre-check already read the shared ledger and
      // joined-discussion reservations. Reuse that evidence here rather than
      // spending another production D1 read for diagnostics.
      const decision = bucket === 'notificationReplies' && input.notificationReplyBudgetSnapshot
        ? input.notificationReplyBudgetSnapshot
        : typeof ports.storage.getBudgetSnapshot === 'function'
          ? await ports.storage.getBudgetSnapshot(bucket, now)
          : getBudgetDecision(ports.ledger, bucket, now);
      const parentBucket = 'commentReplyAttempts';
      const parentTemporarilyHeld = sharedCommentReplyBudget?.parentStatus === 'temporarily-held';
      const parentExhausted = sharedCommentReplyBudget?.parentStatus === 'exhausted';
      const limitingBuckets = [
        ...(['exhausted', 'temporarily-held'].includes(decision?.status) ? [bucket] : []),
        ...(sharedCommentReplyBudget?.remaining === 0 || parentTemporarilyHeld || parentExhausted
          ? [parentBucket] : [])
      ];
      const temporarilyHeld = decision.status === 'temporarily-held' || parentTemporarilyHeld;
      const exhausted = decision.status === 'exhausted' || reserved.reason === 'exhausted' || parentExhausted;
      const notificationBucketExhausted = bucket === 'notificationReplies' &&
        COMMENT_POLICY.NOTIFICATION_PER_DAY < COMMENT_POLICY.PER_DAY &&
        (decision.status === 'exhausted' ||
          (Number.isFinite(Number(decision.remaining)) && Number(decision.remaining) === 0) ||
          (Number.isFinite(Number(decision.committed)) &&
            Number(decision.committed) >= COMMENT_POLICY.NOTIFICATION_PER_DAY));
      const nextAttemptAt = notificationBucketExhausted ? nextMidnight(now)
        : temporarilyHeld ? (decision.retryAt ?? sharedCommentReplyBudget?.parentRetryAt ?? null)
          : exhausted ? nextMidnight(now) : null;
      if (notificationBucketExhausted && nextAttemptAt) {
        input.heartbeatState.notificationReplyDailyLimitHold = {
          status: 'exhausted',
          resetAt: nextAttemptAt,
          reason: 'notification-reply-daily-limit',
          limitingBuckets: ['notificationReplies'],
          snapshot: decision,
          sharedBudget: null,
          recordedAt: now
        };
      }
      const nextState = temporarilyHeld || exhausted ? 'deferred' : 'held';
      const base = job.state === 'deferred' && nextState === 'deferred'
        ? transitionJob(job, 'queued') : job;
      const actionReason = parentTemporarilyHeld
        ? 'resource-temporarily-held'
        : notificationBucketExhausted ? 'notification-reply-daily-limit'
          : parentExhausted ? 'shared-comment-reply-daily-limit' : `resource-${reserved.reason}`;
      const updated = transitionJob(base, nextState, {
        reason: actionReason,
        nextAttemptAt
      });
      const resourceBudgetDiagnostics = {
        scope: 'rusty-internal-daily-action-budget',
        resourceClass: 'application-policy',
        actionKind: job.kind,
        reservationBucket: bucket,
        parentBucket,
        reservationReason: actionReason,
        limitingBuckets,
        attributionStatus: limitingBuckets.length ? 'identified' : 'unconfirmed',
        actionBudget: decision,
        sharedBudget: sharedCommentReplyBudget ? {
          status: parentTemporarilyHeld ? 'temporarily-held'
            : parentExhausted || sharedCommentReplyBudget.remaining === 0 ? 'exhausted'
              : 'available',
          parentStatus: sharedCommentReplyBudget.parentStatus ?? null,
          parentReason: sharedCommentReplyBudget.parentReason ?? null,
          parentRetryAt: sharedCommentReplyBudget.parentRetryAt ?? null,
          committed: sharedCommentReplyBudget.committed,
          sharedLedgerCommitted: sharedCommentReplyBudget.sharedCommitted ?? null,
          joinedDiscussionCommitted: sharedCommentReplyBudget.joinedCommitted ?? null,
          dailyLimit: sharedCommentReplyBudget.limit,
          workingLimit: sharedCommentReplyBudget.limit,
          remaining: sharedCommentReplyBudget.remaining,
          dayUtc: now.slice(0, 10)
        } : null,
        resetAt: nextAttemptAt
      };
      await replaceAndSave(input, ports, job, updated);
      return finish(input, ports, now, nextState, {
        job: updated,
        reason: updated.reason,
        nextAttemptAt,
        resourceBudgetDiagnostics
      });
    }
    reservation = reserved.reservation;
  }

  const running = transitionJob(job, 'running', { reason: 'intent-saved; awaiting public result' });
  await replaceAndSave(input, ports, job, running);

  if (input.deferPublicReadback === true && input.deferResearchToCoordinator !== true) {
    throw new TypeError('public readback may be deferred only to the durable Workflow coordinator');
  }
  if (input.deferPublicSubmissionToCoordinator === true &&
      (input.deferPublicReadback !== true || input.deferResearchToCoordinator !== true)) {
    throw new TypeError('public submission may be deferred only to the durable Workflow coordinator');
  }
  if (heartbeatDeadlineReached(input, ports)) return finishAtHeartbeatDeadline(input, ports);
  if (input.deferPublicSubmissionToCoordinator === true) {
    return finish(input, ports, now, 'public-action-prepared', {
      job: running,
      preparedPublicAction: Object.freeze({
        actionId: intent.id,
        reservationId: reservation?.id ?? null,
        heartbeatId: logicalHeartbeatId,
        kind: job.kind,
        utcDate: now.slice(0, 10),
        ...(sourcePostReadback ? { sourcePostReadback } : {})
      }),
      publicWrites: 0,
      reason: 'public-action-prepared-for-durable-submission'
    });
  }
  const submission = await submitPublicActionWorkUnit({
    platform: ports.platform,
    intent,
    storage: ports.storage,
    reservation,
    sourcePostReadback,
    heartbeatId: logicalHeartbeatId,
    nowProvider: refreshClock
  });
  const transportOutcome = submission.transportOutcome;
  const submissionResult = submission.submissionResult;
  const readback = input.deferPublicReadback === true
    ? Object.freeze({
        publicReadback: 'unavailable',
        publicMetrics: Object.freeze({}),
        publicReadbackEvidence: Object.freeze({
          available: false,
          visible: false,
          verificationStatus: 'unknown',
          evidence: 'public-readback-deferred-to-durable-workflow-step'
        }),
        readbackAt: timestamp(refreshClock())
      })
    : await readPublicActionWorkUnit({
        platform: ports.platform,
        intent,
        submissionResult,
        transportOutcome,
        nowProvider: refreshClock
      });
  now = readback.readbackAt;
  nowMs = Date.parse(now);
  const publicReadback = readback.publicReadback;
  const publicMetrics = readback.publicMetrics;
  const publicReadbackEvidence = readback.publicReadbackEvidence;

  const acceptedAndVerified = transportOutcome === 'accepted' &&
    submissionResult?.accepted === true &&
    submissionResult?.verified === true &&
    submissionResult?.verificationStatus === 'verified';
  const resolution = resolvePublicAction(intent, transportOutcome, publicReadback);
  await persistPublicActionOutcomeWorkUnit({
    storage: ports.storage,
    intent,
    transportOutcome,
    submissionResult,
    readback,
    resolution,
    reservation
  });

  const writingQualityExampleSaved = await persistVerifiedWritingExample(
    ports, job, intent, publicReadback, publicReadbackEvidence, resolution, now
  );

  let creativeUseRecordSaved = null;
  if (job.kind === 'post' && resolution.state === 'visible' && typeof ports.storage.saveResearchRecord === 'function' &&
      Array.isArray(job.payload?.creativeInspirationIds)) {
    try {
      const creativeUse = createCreativeUseRecord({
        id: `creative-use:${job.id}`, createdAt: now, text: job.payload.text,
        topicKey: job.payload.creativeTopicKey ?? job.payload.ideaTheme,
        structureKey: job.payload.creativeStructureKey ?? job.payload.postDraftStructure,
        openingKey: job.payload.creativeOpeningKey ?? job.payload.postDraftOpening,
        premise: job.payload.creativePremise ?? job.payload.ideaPremise,
        angle: job.payload.creativeAngle,
        angleKey: job.payload.creativeAngleKey,
        jokeMechanism: job.payload.creativeJokeMechanism,
        openingPattern: job.payload.creativeOpeningPattern,
        topics: job.payload.creativeTopics ?? [],
        vocabularyTags: job.payload.creativeVocabularyTags ?? [],
        inspirationIds: job.payload.creativeInspirationIds,
        researchIds: job.payload.creativeResearchIds ?? []
      });
      await ports.storage.saveResearchRecord(creativeUse);
      creativeUseRecordSaved = true;
    } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    creativeUseRecordSaved = false;
  }
  }

  let ideaLearningRecordSaved = null;
  if (job.kind === 'post' && resolution.state === 'visible' && job.payload?.ideaCardId && ports.ideaRepository) {
    try {
      await ports.ideaRepository.recordIdeaPerformance({
        cardId: job.payload.ideaCardId,
        postId: intent.id,
        observedAt: now,
        outcome: 'published_and_verified',
        metrics: publicMetrics
      });
      ideaLearningRecordSaved = true;
    } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    ideaLearningRecordSaved = false;
  }
  }

  const attempted = !['not-sent', 'disabled'].includes(transportOutcome) || resolution.state === 'visible';
  if (attempted) recordCommentActionAttempt(input.heartbeatState, logicalHeartbeatId, job.kind, now);
  await settlePublicActionUsageWorkUnit({
    storage: ports.storage,
    ledger: ports.ledger,
    reservation,
    publicReadback,
    resolution
  });
  if (attempted) input.heartbeatState.lastPublicWriteAt = now;
  if (job.kind === 'post' && attempted) {
    input.heartbeatState.lastPostAttemptAt = now;
    input.heartbeatState.postCountByUtcDate ??= {};
    input.heartbeatState.postCountByUtcDate[utcDate] =
      (input.heartbeatState.postCountByUtcDate[utcDate] ?? input.utcDateCount ?? 0) + 1;
  }

  let state = 'held';
  let nextAttemptAt = null;
  let captureDeferredJob = null;
  if (resolution.state === 'visible' && writingQualityExampleSaved === false) {
    captureDeferredJob = deferWritingExampleCapture(running, nowMs);
    state = captureDeferredJob.state;
    nextAttemptAt = captureDeferredJob.nextAttemptAt;
  } else if (resolution.state === 'visible') state = 'completed';
  else if (resolution.state === 'not-visible' && resolution.retryable) {
    // The durable submission marker is terminal for this intent. A safe retry
    // needs a fresh intent/idempotency key; never defer and replay this marker.
    state = 'held';
  } else if (resolution.state === 'uncertain') {
    // A readback outage or ambiguous transport must never hold up fresh comments.
    // Defer this one idempotent action to GET-only reconciliation; never resend it.
    state = 'deferred';
    nextAttemptAt = new Date(nowMs + PUBLIC_READBACK_RECOVERY_INTERVAL_MS).toISOString();
  }
  const updated = captureDeferredJob ?? transitionJob(running, state, {
    reason: captureDeferredJob ? captureDeferredJob.reason :
      (resolution.state === 'not-visible' && resolution.retryable
        ? 'public-action-not-sent-requires-new-intent'
        : state === 'deferred' && resolution.state === 'uncertain' && acceptedAndVerified
          ? 'submission-accepted-verification-passed-readback-pending' : resolution.reason),
    nextAttemptAt
  });
  await replaceAndSave(input, ports, running, updated);
  await completePublicSubmissionMarker(ports.storage, intent, resolution, readback.readbackAt);

  const stepStatus = state === 'completed' ||
    (state === 'held' && resolution.state === 'uncertain')
    ? 'processed' : state;
  return finish(input, ports, now, stepStatus, {
    job: updated,
    resolution,
    transportOutcome,
    publicReadback,
    ...(transportOutcome === 'rejected' ? {
      platformRejectionStatus: Number.isInteger(submissionResult?.status)
        ? submissionResult.status : null,
      platformRejectionReason: safePlatformRejectionReason(submissionResult?.reason)
    } : {}),
    publicWrites: attempted ? 1 : 0,
    verificationRequired: submissionResult?.verificationRequired === true,
    ...(typeof submissionResult?.verificationStatus === 'string'
      ? { verificationStatus: submissionResult.verificationStatus } : {}),
    publicReadbackEvidence,
    publicVerificationStatus: publicReadbackEvidence.verificationStatus,
    ...(typeof submissionResult?.verificationReason === 'string'
      ? { verificationReason: submissionResult.verificationReason } : {}),
    verificationAttemptCount: Number.isInteger(submissionResult?.verificationAttemptCount)
      ? submissionResult.verificationAttemptCount : 0,
    answerSubmissionAttempted: submissionResult?.answerSubmissionAttempted === true,
    ordinaryCommentsSent: job.kind === 'ordinary-comment' && attempted ? 1 : 0,
    ...(ideaLearningRecordSaved === null ? {} : { ideaLearningRecordSaved }),
    ...(creativeUseRecordSaved === null ? {} : { creativeUseRecordSaved }),
    ...(writingQualityExampleSaved === null ? {} : { writingQualityExampleSaved })
  });
}
