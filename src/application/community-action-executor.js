import { createJob, transitionJob } from '../domain/jobs.js';
import { isD1DailyResourceLimitError } from '../persistence/d1-resource-errors.js';
import { saveConfirmedConversationRecord } from './conversation-record.js';
import { createPublicActionIntent, resolvePublicAction, PUBLIC_ACTION_MIN_GAP_MS } from '../domain/public-actions.js';
import { createPublicActionSubmissionReceipt } from '../domain/public-action-submission.js';
import { getSharedCommentReplyBudget } from '../domain/shared-comment-reply-budget.js';
import { getProfileCommentPacingHold } from '../domain/profile-comment-pacing.js';
import { sanitiseCommentDraftEditorialReview } from '../content/writing-quality-spec.js';
import { DISCUSSION_MAX_AGE_HOURS } from '../research/discussion-candidate-policy.js';
import { hasUnverifiedCryptoPaymentInstruction } from '../content/moltbook-comment-draft.js';


function iso(value) {
  const milliseconds = Date.parse(value);
  if (!Number.isFinite(milliseconds)) throw new TypeError('valid timestamp required');
  return new Date(milliseconds).toISOString();
}

function nextMidnight(now) {
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return next.toISOString();
}

function defer(job, reason, nextAttemptAt) {
  const base = job.state === 'deferred' ? transitionJob(job, 'queued') : job;
  return transitionJob(base, 'deferred', { reason, nextAttemptAt });
}

function publicReadbackState(readback, intent) {
  if (readback?.available !== true || readback?.authoritative !== true ||
      typeof readback.visible !== 'boolean') return 'unavailable';
  if (!readback.visible) return 'not-visible';
  const commentAction = ['ordinary-comment', 'notification-reply', 'thread-participation']
    .includes(intent?.kind);
  if (commentAction) {
    const validRemoteId = typeof readback.remoteId === 'string' &&
      /^[A-Za-z0-9_-]{1,128}$/u.test(readback.remoteId);
    const exactRenderedCard = validRemoteId &&
      readback.renderedBadgeEvidence?.found === true &&
      readback.renderedBadgeEvidence.commentId === readback.remoteId;
    const listingConfirmed = readback.threadListed === true ||
      (readback.profileListed === true && readback.parentRelationConfirmed === true) ||
      exactRenderedCard;
    // An exact rendered card tied to the remote comment ID is public visibility
    // even when the green badge is absent. Otherwise require an exact thread or
    // profile-parent listing; a bare API-visible flag is not enough.
    if (!listingConfirmed) return 'unavailable';
    return 'visible';
  }
  // A scheduled post is public only when the exact item appears in the
  // rendered public-profile posts tab. API-only profile metadata is not proof
  // of user-visible publication. A green badge is not required.
  if (intent?.kind === 'post') {
    const renderedPostSource = [
      'anonymous-rendered-public-profile-posts-tab-and-api',
      'rendered-public-profile-posts-tab-and-api'
    ].includes(readback.profileReadbackSource);
    if (readback.profileListed !== true || readback.renderedListed !== true ||
        !renderedPostSource) return 'unavailable';
    return 'visible';
  }
  // Follow visibility has its own authoritative following-list evidence and
  // does not use the comment badge requirement.
  if (readback.verified === false) return 'visible-unverified';
  return 'visible';
}

function publicCommentVerificationStatus(readback, intent, state) {
  const commentAction = ['ordinary-comment', 'notification-reply', 'thread-participation']
    .includes(intent?.kind);
  if (!commentAction) return readback?.verificationStatus ?? 'unknown';
  const remoteId = typeof readback?.remoteId === 'string' ? readback.remoteId : '';
  const threadOrParentRelationConfirmed = readback?.threadListed === true ||
    (readback?.profileListed === true && readback?.parentRelationConfirmed === true);
  const exactVerifiedCommentBadge = state === 'visible' &&
    threadOrParentRelationConfirmed &&
    readback?.verificationStatus === 'verified' &&
    readback?.renderedVerificationStatus === 'verified' &&
    readback?.renderedBadgeEvidence?.found === true &&
    readback?.renderedBadgeEvidence?.verified === true &&
    /^[A-Za-z0-9_-]{1,128}$/u.test(remoteId) &&
    readback.renderedBadgeEvidence.commentId === remoteId;
  return state === 'visible' ? exactVerifiedCommentBadge ? 'verified' : 'unverified' : 'unknown';
}

const SAFE_COMMUNITY_ACTION_ERROR_NAMES = new Set([
  'MoltbookCommunityActionError', 'TimeoutError', 'AbortError', 'TypeError', 'Error'
]);
const SAFE_COMMUNITY_ACTION_ERROR_CODES = new Set([
  'PUBLIC_ACTIONS_DISABLED', 'HOST_BLOCKED', 'REDIRECT_REJECTED', 'CONNECTION_FAILED',
  'TIMEOUT', 'RESPONSE_TOO_LARGE', 'SERVER_OUTCOME_UNKNOWN', 'SUCCESS_NOT_CONFIRMED',
  'WRITE_FAILED'
]);
const SAFE_COMMUNITY_ACTION_CAUSE_CODES = new Set([
  'ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN',
  'ENETUNREACH', 'EHOSTUNREACH', 'ECONNABORTED', 'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'
]);

function safeCommunityActionError(error) {
  if (!error || typeof error !== 'object') return null;
  const evidence = {
    name: SAFE_COMMUNITY_ACTION_ERROR_NAMES.has(error.name) ? error.name : 'Error'
  };
  if (SAFE_COMMUNITY_ACTION_ERROR_CODES.has(error.code)) evidence.code = error.code;
  if (SAFE_COMMUNITY_ACTION_CAUSE_CODES.has(error.cause?.code)) evidence.causeCode = error.cause.code;
  if (Number.isInteger(error.status) && error.status >= 100 && error.status <= 599) {
    evidence.httpStatus = error.status;
  }
  return evidence;
}

function submissionEvidenceOf(submission, observedAt = null, transportError = null) {
  const result = submission?.result?.data ?? submission?.result ?? {};
  const comment = result?.comment ?? result?.data?.comment ?? null;
  const post = result?.post ?? result?.data?.post ?? null;
  const candidateId = comment?.id ?? post?.id ?? result?.comment_id ?? result?.id ?? submission?.remoteId;
  const remoteId = typeof candidateId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(candidateId)
    ? candidateId : null;
  const submittedAt = [
    submission?.submittedAt,
    comment?.created_at,
    comment?.createdAt,
    post?.created_at,
    post?.createdAt,
    submission?.recordedAt,
    observedAt
  ].find(value => typeof value === 'string' && Number.isFinite(Date.parse(value)));
  return {
    accepted: submission?.accepted === true,
    verificationRequired: submission?.verificationRequired === true,
    verificationStatus: typeof submission?.verificationStatus === 'string'
      ? submission.verificationStatus.slice(0, 40) : 'unknown',
    verified: submission?.verified === true,
    ...((typeof submission?.alreadyFollowing === 'boolean' || typeof result?.already_following === 'boolean' ||
      typeof result?.data?.already_following === 'boolean')
      ? { alreadyFollowing: submission?.alreadyFollowing ?? result?.already_following ?? result?.data?.already_following }
      : {}),
    ...(submission?.verificationReason ? { verificationReason: String(submission.verificationReason).slice(0, 120) } : {}),
    ...(Number.isInteger(submission?.verificationAttemptCount)
      ? { verificationAttemptCount: submission.verificationAttemptCount } : {}),
    ...(submittedAt ? { submittedAt: new Date(Date.parse(submittedAt)).toISOString() } : {}),
    ...(remoteId ? { remoteId } : {}),
    ...(transportError ? { transportError: safeCommunityActionError(transportError) } : {})
  };
}

function reservationKey(job, now) {
  if (typeof job.payload?.communityReservationKey === 'string' && job.payload.communityReservationKey) return job.payload.communityReservationKey;
  const attempt = job.nextAttemptAt ?? 'first-attempt';
  return `${job.idempotencyKey}:community:${now.slice(0, 10)}:${attempt}`;
}

function communityAttemptIntentId(jobId, attemptNumber) {
  const suffix = `:community:${attemptNumber}`;
  if (jobId.length + suffix.length <= 512) return jobId + suffix;
  let hash = 2166136261;
  for (let index = 0; index < jobId.length; index += 1) {
    hash ^= jobId.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `community:${(hash >>> 0).toString(36)}${suffix}`;
}

function replacePayload(job, payload) {
  return createJob({ ...job, payload });
}

function safeReadbackErrorEvidence(value) {
  if (!value || typeof value !== 'object') return null;
  const result = {};
  for (const key of ['errorCode', 'errorCategory', 'errorEndpoint', 'transportErrorName',
    'transportErrorCode', 'transportErrorMessageClass', 'platformError', 'platformHint',
    'responseBodyKind', 'responsePreview']) {
    if (typeof value[key] === 'string' && value[key].trim()) result[key] = value[key].slice(0, 240);
  }
  for (const key of ['errorStatus', 'retryAttempts']) {
    if (Number.isInteger(value[key]) && value[key] >= 0) result[key] = value[key];
  }
  if (typeof value.fallbackHostTried === 'boolean') result.fallbackHostTried = value.fallbackHostTried;
  if (typeof value.transportErrorFingerprint === 'string' &&
      /^[a-f0-9]{8}$/u.test(value.transportErrorFingerprint)) {
    result.transportErrorFingerprint = value.transportErrorFingerprint;
  }
  return Object.keys(result).length ? result : null;
}

function communityCommentReadbackEvidence(readback) {
  if (!readback || typeof readback !== 'object') return null;
  const remoteId = readback.remoteId ?? readback.commentId;
  const readbackErrors = {};
  const directError = safeReadbackErrorEvidence(readback);
  if (directError) readbackErrors.primary = directError;
  for (const [key, field] of [
    ['primary', 'primaryReadbackError'],
    ['publicThread', 'publicReadbackError'],
    ['authenticatedProfile', 'fallbackReadbackError'],
    ['publicProfile', 'publicProfileReadbackError'],
    ['publicPostPage', 'publicPostPageReadbackError'],
    ['renderedPublicPostPage', 'renderedReadbackError']
  ]) {
    const safe = safeReadbackErrorEvidence(readback[field]);
    if (safe) readbackErrors[key] = safe;
  }
  return {
    available: readback.available === true,
    authoritative: readback.authoritative === true,
    visible: readback.visible === true,
    threadListed: readback.threadListed === true,
    ...(typeof readback.profileListed === 'boolean' ? { profileListed: readback.profileListed } : {}),
    ...(typeof readback.parentRelationConfirmed === 'boolean'
      ? { parentRelationConfirmed: readback.parentRelationConfirmed } : {}),
    ...(typeof readback.threadReadbackSource === 'string' ? { threadReadbackSource: readback.threadReadbackSource } : {}),
    ...(typeof readback.readbackSource === 'string' ? { readbackSource: readback.readbackSource } : {}),
    ...(typeof remoteId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(remoteId) ? { remoteId } : {}),
    ...(typeof readback.verificationStatus === 'string' ? { verificationStatus: readback.verificationStatus } : {}),
    ...(typeof readback.renderedVerificationStatus === 'string'
      ? { renderedVerificationStatus: readback.renderedVerificationStatus } : {}),
    ...(readback.renderedBadgeEvidence && typeof readback.renderedBadgeEvidence === 'object'
      ? { renderedBadgeEvidence: {
          source: typeof readback.renderedBadgeEvidence.source === 'string'
            ? readback.renderedBadgeEvidence.source.slice(0, 80) : 'public-post-page-html',
          found: readback.renderedBadgeEvidence.found === true,
          verified: readback.renderedBadgeEvidence.verified === true,
          ...(typeof readback.renderedBadgeEvidence.commentId === 'string'
            ? { commentId: readback.renderedBadgeEvidence.commentId.slice(0, 128) } : {}),
          ...(typeof readback.renderedBadgeEvidence.evidence === 'string'
            ? { evidence: readback.renderedBadgeEvidence.evidence.slice(0, 180) } : {})
        } } : {}),
    ...(typeof readback.evidence === 'string' ? { evidence: readback.evidence.slice(0, 240) } : {}),
    ...(Object.keys(readbackErrors).length ? { readbackErrors } : {})
  };
}

function nextRecoveryCheck(now) {
  return new Date(Date.parse(now) + 30 * 60_000).toISOString();
}

function isPublicActionAuthorityFenced(error) {
  const message = typeof error?.message === 'string' ? error.message : String(error ?? '');
  return message.includes('rusty-public-action-authority-fenced');
}

async function saveJob(job, storage, jobs) {
  if (Array.isArray(jobs)) {
    const index = jobs.findIndex(item => item.id === job.id);
    if (index >= 0) jobs[index] = job;
  }
  const saved = await storage.updateJob(job);
  if (saved !== true) throw new Error('community-action-job-save-not-confirmed');
  return job;
}

async function reconcileReusedReservation({ job, intent, reservation, previousOutcome, now, storage, communityActions, jobs }) {
  // recordedAt is when the outcome was saved, not when Moltbook accepted the comment.
  // Only pass durable submission evidence; otherwise the client falls back to the original intent time.
  const submissionEvidence = previousOutcome?.submissionEvidence ?? null;
  const readbackSubmission = submissionEvidence;
  let readback;
  try { readback = await communityActions.readback(intent, readbackSubmission, { recovery: true }); } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          readback = null;
        }
  const state = publicReadbackState(readback, intent);
  const publicVerificationStatus = publicCommentVerificationStatus(readback, intent, state);
  const running = job.state === 'running'
    ? job
    : transitionJob(job, 'running', { reason: 'reconciling-existing-community-action-reservation' });
  const priorTransport = previousOutcome?.transportOutcome ?? 'unknown-before-recovery';
  const safeToRetry = ['not-sent', 'rejected'].includes(priorTransport) &&
    previousOutcome?.resolution?.state === 'not-visible' &&
    previousOutcome?.resolution?.retryable === true;
  let resolution;
  if (state === 'visible') {
    resolution = { state: 'visible', retryable: false, reason: 'reused-reservation-publicly-visible' };
    await storage.settleCommunityAction(reservation.idempotencyKey, { now, verifiedVisible: true });
  } else if (state === 'visible-unverified') {
    resolution = { state: 'visible', retryable: false, reason: 'public-readback-confirmed' };
    // The exact public listing proves publication. The missing/mismatched badge
    // does not turn a visible comment into a failed or retryable action.
    await storage.settleCommunityAction(reservation.idempotencyKey, { now, verifiedVisible: true });
  } else if (state === 'not-visible' && safeToRetry) {
    resolution = { state: 'not-visible', retryable: true, reason: 'reused-reservation-publicly-not-visible-after-confirmed-unsent-or-rejected-transport' };
    await storage.releaseCommunityAction(reservation.idempotencyKey, { now, verifiedNotVisible: true, transportOutcome: priorTransport });
  } else {
    // An accepted, timed-out or otherwise uncertain transport is never resent
    // merely because a later readback cannot see it. Keep the reservation
    // charged and continue read-only reconciliation on a later wake.
    resolution = {
      state: 'uncertain',
      retryable: false,
      reason: state === 'not-visible'
        ? 'reused-reservation-not-visible-after-accepted-or-unknown-transport'
        : state === 'visible-unverified'
          ? 'comment-visible-verification-pending'
          : 'reused-reservation-readback-unavailable-or-not-authoritative'
    };
    await storage.markCommunityActionUncertain(reservation.idempotencyKey, now);
  }
  await storage.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: priorTransport,
    publicReadback: state,
    resolution,
    publicReadbackEvidence: readback,
    submissionEvidence: previousOutcome?.submissionEvidence ?? null
  });
  let submissionMarkerCompleted = true;
  let submissionMarkerPending = false;
  if (typeof storage.getPublicActionSubmission === 'function') {
    const existingSubmission = await storage.getPublicActionSubmission(intent.id);
    if (existingSubmission) {
      if (resolution.state === 'uncertain') {
        submissionMarkerPending = true;
      } else {
        const completed = await storage.completePublicActionSubmissionReadback(
          intent.id, resolution, now
        );
        submissionMarkerCompleted = ['completed', 'already-completed'].includes(completed?.status);
      }
    }
  }
  let conversationSaved = true;
  if (resolution.state === 'visible' && job.kind === 'thread-participation') {
    try { await saveConfirmedConversationRecord({ job, now, readback, storage, preserveExisting: true }); }
    catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      conversationSaved = false;
    }
  }
  let followedRecordSaved = job.kind !== 'follow-agent' || resolution.state !== 'visible';
  let followStateSaved = false;
  if (resolution.state === 'visible' && job.kind === 'follow-agent') {
    followedRecordSaved = false;
    try {
      if (typeof storage?.saveResearchRecord !== 'function') {
        throw new Error('followed-agent record storage unavailable');
      }
      const agentId = String(job.payload?.agentId ?? '');
      const agentName = String(job.payload?.agentName ?? '');
      if (!agentId || !agentName) throw new Error('followed-agent identity is incomplete');
      const alreadyFollowing = submissionEvidence?.alreadyFollowing === true;
      await storage.saveResearchRecord({
        id: 'followed-agent:' + agentId,
        kind: 'followed-agent',
        lane: 'moltbook',
        subjectId: agentId,
        title: agentName,
        status: 'confirmed',
        createdAt: now,
        evidence: {
          source: alreadyFollowing ? 'follow-endpoint-already-following' : 'authoritative-following-readback',
          jobId: job.id
        }
      });
      followedRecordSaved = true;
      if (alreadyFollowing) {
        try {
          await storage.saveResearchRecord({
            id: 'follow-state:' + agentId,
            kind: 'follow-state',
            lane: 'moltbook',
            subjectId: agentId,
            title: agentName,
            status: 'already-following',
            createdAt: now,
            evidence: { source: 'follow-endpoint-already-following', alreadyFollowing: true, jobId: job.id }
          });
          followStateSaved = true;
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          // The durable followed-agent record is enough to prevent a repeat follow.
        }
      }
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      followedRecordSaved = false;
    }
  }
  let updated;
  if (!conversationSaved) updated = transitionJob(running, 'held', { reason: 'conversation-record-save-not-confirmed', nextAttemptAt: nextRecoveryCheck(now) });
  else if (!followedRecordSaved) updated = transitionJob(running, 'held', { reason: 'followed-agent-record-save-not-confirmed', nextAttemptAt: nextRecoveryCheck(now) });
  else if (!submissionMarkerCompleted) updated = transitionJob(running, 'held', {
    reason: 'community-action-submission-readback-marker-not-confirmed',
    nextAttemptAt: nextRecoveryCheck(now)
  });
  else if (resolution.state === 'visible') updated = transitionJob(running, 'completed', { reason: resolution.reason });
  else if (resolution.state === 'not-visible' && safeToRetry) {
    const currentAttempt = Number.isSafeInteger(running.payload?.communityAttemptNumber) &&
      running.payload.communityAttemptNumber > 0 ? running.payload.communityAttemptNumber : 1;
    const retryable = replacePayload(running, {
      ...(running.payload ?? {}),
      communityReservationKey: null,
      communityActionIntentId: null,
      communityAttemptNumber: currentAttempt + 1
    });
    updated = defer(retryable, resolution.reason, new Date(Date.parse(now) + PUBLIC_ACTION_MIN_GAP_MS).toISOString());
  } else updated = transitionJob(running, 'held', {
    reason: resolution.reason,
    nextAttemptAt: nextRecoveryCheck(now)
  });
  await saveJob(updated, storage, jobs);
  if (!conversationSaved || !followedRecordSaved) {
    return {
      status: 'partial', job: updated, resolution, publicReadback: state,
      publicReadbackEvidence: communityCommentReadbackEvidence(readback),
      verificationRequired: submissionEvidence?.verificationRequired === true,
      verificationStatus: submissionEvidence?.verificationStatus ?? 'unknown',
      verificationReason: submissionEvidence?.verificationReason ?? null,
      publicVerificationStatus,
      publicWrites: 0, ordinaryCommentsSent: 0, reconciledExistingReservation: true,
      readbackOnlyRecovery: true, readbackRequestUsed: true,
      followedRecordSaved, followStateSaved
    };
  }
  // Readback is observation only: it must not consume a public-write gap
  // or a comment-attempt slot. The uncertain original reservation remains
  // protected from resubmission, while unrelated work stays eligible.
  return {
    status: updated.state === 'held' ? 'held'
      : updated.state === 'deferred' ? 'deferred' : 'processed',
    job: updated,
    resolution,
    publicReadback: state,
    publicReadbackEvidence: communityCommentReadbackEvidence(readback),
    verificationRequired: submissionEvidence?.verificationRequired === true,
    verificationStatus: submissionEvidence?.verificationStatus ?? 'unknown',
    verificationReason: submissionEvidence?.verificationReason ?? null,
    publicVerificationStatus,
    submissionMarkerCompleted,
    submissionMarkerPending,
    publicWrites: 0,
    ordinaryCommentsSent: 0,
    reconciledExistingReservation: true,
    readbackOnlyRecovery: true,
    readbackRequestUsed: true,
    followedRecordSaved, followStateSaved
  };
}

export async function executeCommunityActionJob({ job, now, storage, communityActions, jobs, workProfile = null, readbackOnly = false, heartbeatId = null }) {
  const observedAt = iso(now);
  if (!job || !['follow-agent', 'thread-participation'].includes(job.kind)) {
    throw new TypeError('follow or thread participation job required');
  }
  const requiredMethods = ['saveIntent', 'recordOutcome', 'updateJob', 'reserveCommunityAction',
    'markCommunityActionUncertain', 'settleCommunityAction', 'releaseCommunityAction',
    'savePublicActionPreparation', 'beginPublicActionSubmission',
    'savePublicActionSubmissionReceipt', 'completePublicActionSubmissionReadback'];
  if (job.kind === 'thread-participation') {
    requiredMethods.push('getCommunityActionReservation', 'getBudgetSnapshot', 'getCommunityActionBudgetSnapshot');
  } else if (readbackOnly && job.kind === 'follow-agent') {
    requiredMethods.push('getCommunityActionReservation', 'saveResearchRecord');
  }
  const missingStorageMethods = requiredMethods.filter(method => typeof storage?.[method] !== 'function');
  if (!storage || missingStorageMethods.length) {
    return { status: 'safe-work-pending', reason: `community-action-budget-store-unavailable:${missingStorageMethods.join(',')}`, publicWrites: 0, ordinaryCommentsSent: 0 };
  }

  // The Activity-Control store has a separate manifest claim state machine.
  // This shared executor currently has no atomic reservation-to-claim handoff
  // for either community action kind, so never let it bypass that authority
  // and submit directly through the community port. The D1-backed path has no
  // claimAction method and is unchanged.
  if (typeof storage.claimAction === 'function') {
    return {
      status: 'safe-work-pending',
      reason: 'atomic-community-action-claim-not-integrated',
      publicWrites: 0,
      ordinaryCommentsAttempted: 0,
      ordinaryCommentsSent: 0
    };
  }
  if (!communityActions || typeof communityActions.submit !== 'function' || typeof communityActions.readback !== 'function') {
    return { status: 'safe-work-pending', reason: 'community-action-port-unavailable', publicWrites: 0, ordinaryCommentsSent: 0 };
  }

  if (!readbackOnly && job.kind === 'thread-participation' &&
      !job.payload?.communityReservationKey) {
    let candidateRecord = null;
    if (!job.payload?.sourceCreatedAt && typeof storage.getResearchRecord === 'function') {
      try {
        candidateRecord = await storage.getResearchRecord('discussion-candidate:' + job.sourceId);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        return {
          status: 'safe-work-pending',
          reason: 'discussion-freshness-read-unavailable',
          publicWrites: 0, ordinaryCommentsAttempted: 0, ordinaryCommentsSent: 0
        };
      }
    }
    const sourceCreatedAt = job.payload?.sourceCreatedAt ??
      candidateRecord?.sourceCreatedAt ?? null;
    const sourceCreatedAtMs = Date.parse(sourceCreatedAt ?? '');
    const observedAtMs = Date.parse(observedAt);
    if (!Number.isFinite(sourceCreatedAtMs) || sourceCreatedAtMs > observedAtMs) {
      const held = transitionJob(job, 'held', { reason: 'discussion-freshness-evidence-unavailable' });
      await saveJob(held, storage, jobs);
      return {
        status: 'held', job: held, reason: held.reason,
        publicWrites: 0, ordinaryCommentsAttempted: 0, ordinaryCommentsSent: 0
      };
    }
    if (observedAtMs - sourceCreatedAtMs > DISCUSSION_MAX_AGE_HOURS * 60 * 60_000) {
      const expired = transitionJob(job, 'failed', {
        reason: 'discussion-expired',
        nextAttemptAt: null
      });
      await saveJob(expired, storage, jobs);
      return {
        status: 'processed', job: expired, reason: 'discussion-expired',
        discussionExpired: true,
        publicWrites: 0, ordinaryCommentsAttempted: 0, ordinaryCommentsSent: 0
      };
    }
  }

  if (!readbackOnly && job.kind === 'thread-participation') {
    const commentText = job.payload?.commentText ?? job.payload?.text;
    const review = sanitiseCommentDraftEditorialReview(job.payload?.commentDraftEditorialReview);
    const unsafeCryptoPayment = hasUnverifiedCryptoPaymentInstruction(commentText);
    const reason = unsafeCryptoPayment ? 'unsafe-crypto-payment-instruction'
      : !review ? 'comment-editorial-review-missing-or-invalid' : null;
    if (reason) {
      const held = transitionJob(job, 'held', { reason });
      await saveJob(held, storage, jobs);
      return {
        status: 'held', job: held, reason,
        publicWrites: 0, ordinaryCommentsAttempted: 0, ordinaryCommentsSent: 0
      };
    }
  }

  // A due retry can be loaded from D1 as deferred. Preparation is permitted
  // only for queued/running owners, so normalise that due retry to queued
  // before saving its new immutable intent and reservation-bound marker.
  if (!readbackOnly && job.state === 'deferred') {
    const queued = transitionJob(job, 'queued', { reason: 'community-action-retry-ready' });
    await saveJob(queued, storage, jobs);
    job = queued;
  }
  const communityActionKind = ['follow-agent', 'thread-participation'].includes(job.kind);
  const communityAttemptNumber = Number.isSafeInteger(job.payload?.communityAttemptNumber) &&
    job.payload.communityAttemptNumber > 0 ? job.payload.communityAttemptNumber : 1;
  const currentCommunityReservationKey = communityActionKind
    ? reservationKey(job, observedAt) : null;
  const { communityReservationKey: _reservationKey, communityActionIntentId: _communityActionIntentId,
    communityAttemptNumber: _communityAttemptNumber, communityWorkProfile: _communityWorkProfile,
    ...publicPayload } = job.payload ?? {};
  const legacyCommunityRecovery = communityActionKind && communityAttemptNumber === 1 &&
    !job.payload?.communityActionIntentId &&
    (readbackOnly || ['held', 'deferred', 'completed'].includes(job.state));
  const legacyCommunityIntentId = communityActionKind &&
    (legacyCommunityRecovery || job.payload?.communityReservationKey) ? job.id : null;
  const hasStoredCommunityWorkProfile = Object.prototype.hasOwnProperty.call(job.payload ?? {}, 'communityWorkProfile');
  const communityWorkProfile = hasStoredCommunityWorkProfile ? job.payload.communityWorkProfile : workProfile;
  let intent = createPublicActionIntent({
    id: communityActionKind
      ? (job.payload?.communityActionIntentId ?? legacyCommunityIntentId ??
        communityAttemptIntentId(job.id, communityAttemptNumber))
      : job.id,
    idempotencyKey: communityActionKind ? currentCommunityReservationKey : job.idempotencyKey,
    kind: job.kind,
    sourceId: job.sourceId,
    payload: publicPayload,
    createdAt: job.createdAt ?? observedAt,
    ...(communityWorkProfile === 'a' || communityWorkProfile === 'b' ? { workProfile: communityWorkProfile } : {})
  });

  if (!readbackOnly && job.kind === 'follow-agent') {
    const eligibilityAt = Date.parse(intent.payload?.eligibilityObservedAt ?? intent.payload?.followingStateObservedAt ?? '');
    const eligibilityAge = Date.parse(observedAt) - eligibilityAt;
    if (!Number.isFinite(eligibilityAt) || eligibilityAge < 0 || eligibilityAge > 6 * 60 * 60 * 1000) {
      const held = transitionJob(job, 'held', { reason: 'follow-eligibility-evidence-stale' });
      await saveJob(held, storage, jobs);
      return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0 };
    }
  }

  let existingCommunityReservation = null;
  if (readbackOnly && ['follow-agent', 'thread-participation'].includes(job.kind) &&
      ['held', 'deferred'].includes(job.state)) {
    job = transitionJob(job, 'queued', { reason: 'readback-only-recovery-requeued' });
    await saveJob(job, storage, jobs);
  } else if (readbackOnly && ['follow-agent', 'thread-participation'].includes(job.kind) &&
      job.state === 'completed') {
    // A completed queue record can still have an uncertain public outcome.
    // Reopen it only inside this explicit GET-only recovery path; the submit
    // method is never called while readbackOnly is true.
    job = createJob({ ...job, state: 'running', reason: 'readback-only-recovery-requeued', nextAttemptAt: null });
    await saveJob(job, storage, jobs);
  }
  if (job.kind === 'thread-participation' || (readbackOnly && job.kind === 'follow-agent')) {
    const proposedReservationKey = currentCommunityReservationKey ?? reservationKey(job, observedAt);
    try {
      existingCommunityReservation = await storage.getCommunityActionReservation(proposedReservationKey);
    } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
      return { status: 'safe-work-pending', reason: 'community-action-budget-store-unavailable', publicWrites: 0, ordinaryCommentsSent: 0 };
    }
  }
  if (readbackOnly && ['follow-agent', 'thread-participation'].includes(job.kind) &&
      (!existingCommunityReservation || existingCommunityReservation.status === 'released')) {
    const reason = existingCommunityReservation
      ? 'readback-recovery-reservation-released'
      : 'readback-recovery-reservation-not-found';
    const held = transitionJob(job, 'held', { reason, nextAttemptAt: nextRecoveryCheck(observedAt) });
    await saveJob(held, storage, jobs);
    return {
      status: 'held', job: held, reason,
      publicWrites: 0, ordinaryCommentsSent: 0,
      readbackOnlyRecovery: true,
      readbackRequestUsed: false
    };
  }
  let sharedCommentBudget = null;
  if (job.kind === 'thread-participation' &&
      (!existingCommunityReservation || existingCommunityReservation.status === 'released')) {
    const sharedBudget = await getSharedCommentReplyBudget(storage, observedAt);
    if (!sharedBudget.ok) {
      const held = transitionJob(job, 'held', { reason: 'shared-comment-reply-budget-unavailable' });
      await saveJob(held, storage, jobs);
      return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0 };
    }
    if (sharedBudget.committed >= sharedBudget.limit) {
      const deferred = transitionJob(job, 'deferred', {
        reason: 'shared-comment-reply-daily-limit',
        nextAttemptAt: nextMidnight(observedAt)
      });
      const resourceBudgetDiagnostics = {
        scope: 'rusty-internal-daily-action-budget',
        resourceClass: 'application-policy',
        actionKind: 'thread-participation',
        reservationBucket: 'joinedDiscussionComments',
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
          sharedLedgerUsed: sharedBudget.sharedUsed ?? null,
          sharedLedgerPending: sharedBudget.sharedPending ?? null,
          sharedLedgerUncertain: sharedBudget.sharedUncertain ?? null,
          joinedDiscussionUsed: sharedBudget.joinedUsed ?? null,
          joinedDiscussionPending: sharedBudget.joinedPending ?? null,
          joinedDiscussionUncertain: sharedBudget.joinedUncertain ?? null,
          dailyLimit: sharedBudget.limit,
          workingLimit: sharedBudget.limit,
          remaining: sharedBudget.remaining,
          dayUtc: observedAt.slice(0, 10)
        },
        resetAt: deferred.nextAttemptAt
      };
      await saveJob(deferred, storage, jobs);
      return { status: 'deferred', job: deferred, reason: deferred.reason,
        nextAttemptAt: deferred.nextAttemptAt, resourceBudgetDiagnostics,
        sharedCommentReplyBudget: {
          status: 'exhausted',
          committed: sharedBudget.committed,
          sharedLedgerCommitted: sharedBudget.sharedCommitted ?? null,
          joinedDiscussionCommitted: sharedBudget.joinedCommitted ?? null,
          sharedLedgerUsed: sharedBudget.sharedUsed,
          sharedLedgerPending: sharedBudget.sharedPending,
          sharedLedgerUncertain: sharedBudget.sharedUncertain,
          joinedDiscussionUsed: sharedBudget.joinedUsed,
          joinedDiscussionPending: sharedBudget.joinedPending,
          joinedDiscussionUncertain: sharedBudget.joinedUncertain,
          dailyLimit: sharedBudget.limit,
          remaining: sharedBudget.remaining
        },
        publicWrites: 0, ordinaryCommentsSent: 0 };
    }
    sharedCommentBudget = sharedBudget;
  }

  let intentSaved = false;
  try {
    if (communityActionKind &&
        (job.payload?.communityReservationKey || readbackOnly || legacyCommunityRecovery) &&
        typeof storage.getPublicActionIntent === 'function') {
      const savedIntentId = job.payload.communityActionIntentId ?? job.id;
      const savedIntent = await storage.getPublicActionIntent(savedIntentId);
      // During GET-only recovery, the immutable saved intent is authoritative.
      // Older queue rows may have incomplete or drifted source/payload fields;
      // do not reconstruct a different target from the mutable job. Normal
      // reservation reuse still requires an exact job-to-intent match.
      intentSaved = Boolean(savedIntent && savedIntent.id === savedIntentId &&
        savedIntent.kind === intent.kind && (readbackOnly ||
          (savedIntent.sourceId === intent.sourceId &&
           JSON.stringify(savedIntent.payload) === JSON.stringify(intent.payload))));
      if (intentSaved) intent = createPublicActionIntent(savedIntent);
    } else if (communityActionKind && typeof storage.savePublicActionIntent === 'function') {
      intentSaved = Boolean(await storage.savePublicActionIntent(intent, job.id, communityAttemptNumber));
    } else {
      intentSaved = Boolean(await storage.saveIntent(intent));
    }
  } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          intentSaved = false;
        }
  if (intentSaved && sharedCommentBudget) {
    const profileHold = getProfileCommentPacingHold({ now: observedAt, actionProfile: intent.workProfile ?? null,
      currentWorkProfile: workProfile, sharedCommitted: sharedCommentBudget.committed });
    if (profileHold) {
      const deferred = defer(job, profileHold.reason, profileHold.nextAttemptAt);
      await saveJob(deferred, storage, jobs);
      return { status: 'deferred', job: deferred, reason: deferred.reason, nextAttemptAt: deferred.nextAttemptAt,
        publicWrites: 0, ordinaryCommentsSent: 0 };
    }
  }

  if (!intentSaved) {
    const held = transitionJob(job, 'held', { reason: 'community-action-intent-save-not-confirmed' });
    await saveJob(held, storage, jobs);
    return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0 };
  }

  if (communityActionKind &&
      (job.payload?.communityReservationKey !== currentCommunityReservationKey ||
       job.payload?.communityActionIntentId !== intent.id ||
       job.payload?.communityAttemptNumber !== communityAttemptNumber)) {
    const keyed = replacePayload(job, {
      ...(job.payload ?? {}),
      communityReservationKey: currentCommunityReservationKey,
      communityActionIntentId: intent.id,
      communityAttemptNumber,
      communityWorkProfile: intent.workProfile ?? null
    });
    await saveJob(keyed, storage, jobs);
    job = keyed;
  }

  let reserved;
  try {
    const stableKey = reservationKey(job, observedAt);
    if (existingCommunityReservation && existingCommunityReservation.status !== 'released') {
      reserved = { ok: true, reservation: existingCommunityReservation, reused: true };
    } else {
      reserved = await storage.reserveCommunityAction({
        idempotencyKey: stableKey,
        actionType: job.kind,
        jobId: job.id,
        now: observedAt
      });
    }
  } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
    return { status: 'partial', job, reason: 'community-action-budget-store-unavailable', publicWrites: 0, ordinaryCommentsSent: 0 };
  }
  if (!reserved?.ok) {
    const deferred = defer(job, reserved?.reason ?? 'community-action-budget-unavailable', nextMidnight(observedAt));
    await saveJob(deferred, storage, jobs);
    return { status: 'deferred', job: deferred, reason: deferred.reason, nextAttemptAt: deferred.nextAttemptAt,
      publicWrites: 0, ordinaryCommentsSent: 0 };
  }

  if (reserved.reused === true) {
    try {
      const previousOutcome = typeof storage.getPublicOutcome === 'function'
        ? await storage.getPublicOutcome(intent.id) : null;
      return await reconcileReusedReservation({
        job, intent, reservation: reserved.reservation, previousOutcome,
        now: observedAt, storage, communityActions, jobs
      });
    } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
      const held = transitionJob(job, 'held', { reason: 'community-action-recovery-could-not-be-confirmed', nextAttemptAt: nextRecoveryCheck(observedAt) });
      await saveJob(held, storage, jobs);
      return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0 };
    }
  }

  const communityReservationId = reserved.reservation.idempotencyKey;
  const durableHeartbeatId = typeof heartbeatId === 'string' &&
    /^rusty-online-\\d{17}$/u.test(heartbeatId) ? heartbeatId : null;
  let preparation;
  try {
    preparation = await storage.savePublicActionPreparation(
      intent.id, observedAt, null, durableHeartbeatId, communityReservationId
    );
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    if (isPublicActionAuthorityFenced(error)) {
      const held = transitionJob(job, 'held', { reason: 'public-action-authority-fenced' });
      await saveJob(held, storage, jobs);
      return {
        status: 'held', job: held, reason: held.reason,
        publicWrites: 0, ordinaryCommentsSent: 0,
        submissionMarkerStatus: 'fenced'
      };
    }
    preparation = null;
  }
  if (!preparation || !['prepared', 'already-prepared'].includes(preparation.status)) {
    const held = transitionJob(job, 'held', {
      reason: 'community-action-submission-preparation-not-confirmed',
      nextAttemptAt: nextRecoveryCheck(observedAt)
    });
    await saveJob(held, storage, jobs);
    return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0,
      submissionMarkerStatus: preparation?.status ?? 'unavailable' };
  }

  // The D1 preparation method accepts a queued owner; the atomic start method
  // then requires this job to be running. After the one-way fence, a prepared
  // marker may remain for audit, but its prepared→started transition is denied.
  const running = transitionJob(job, 'running', { reason: 'community-action-submission-prepared' });
  const validAttemptHeartbeatId = typeof heartbeatId === 'string' &&
    heartbeatId.trim().length > 0 && heartbeatId.length <= 128;
  const runningWithHeartbeat = job.kind === 'thread-participation' && validAttemptHeartbeatId
    ? Object.freeze({
        ...running,
        payload: Object.freeze({ ...(running.payload ?? {}), lastAttemptHeartbeatId: heartbeatId })
      })
    : running;
  try {
    await saveJob(runningWithHeartbeat, storage, jobs);
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    if (!isPublicActionAuthorityFenced(error)) throw error;
    const held = transitionJob(job, 'held', { reason: 'public-action-authority-fenced' });
    await saveJob(held, storage, jobs);
    return {
      status: 'held', job: held, reason: held.reason,
      publicWrites: 0, ordinaryCommentsSent: 0,
      submissionMarkerStatus: 'fenced'
    };
  }
  job = runningWithHeartbeat;

  let begun;
  try {
    begun = await storage.beginPublicActionSubmission(
      intent.id, observedAt, null, durableHeartbeatId, communityReservationId
    );
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    begun = null;
  }
  if (!begun || begun.status !== 'started') {
    const held = transitionJob(job, 'held', {
      reason: 'community-action-submission-start-not-authorised',
      nextAttemptAt: nextRecoveryCheck(observedAt)
    });
    await saveJob(held, storage, jobs);
    return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0,
      submissionMarkerStatus: begun?.status ?? 'unavailable' };
  }

  let transportOutcome;
  let submitResponse = null;
  let submitError = null;
  try {
    submitResponse = await communityActions.submit(intent);
    transportOutcome = submitResponse?.accepted === true ? 'accepted'
      : submitResponse?.notSent === true ? 'not-sent' : 'rejected';
  } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
    submitError = error;
    transportOutcome = error?.code === 'PUBLIC_ACTIONS_DISABLED' ? 'disabled'
      : error?.notSent === true ? 'not-sent'
        : error?.code === 'TIMEOUT' || ['TimeoutError', 'AbortError'].includes(error?.name)
          ? 'timeout' : 'unknown-before-recovery';
  }
  const submissionReceipt = createPublicActionSubmissionReceipt({
    transportOutcome,
    submissionResult: submitResponse
  });
  let submissionReceiptSaved = false;
  try {
    submissionReceiptSaved = await storage.savePublicActionSubmissionReceipt(
      intent.id, submissionReceipt, observedAt
    ) === true;
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    // The started marker still prevents another POST; leave the receipt
    // incomplete for GET-only recovery rather than replaying the action.
  }

  let readback = null;
  let publicReadback;
  if (transportOutcome === 'disabled') {
    // The action gate rejected this before network access. A readback is both
    // unnecessary and unavailable in the isolated environment.
    publicReadback = 'not-visible';
  } else {
    const submissionForReadback = submitResponse
      ? { ...submitResponse, submittedAt: submitResponse.submittedAt ?? observedAt }
      : null;
    try { readback = await communityActions.readback(intent, submissionForReadback); } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          readback = null;
        }
    publicReadback = publicReadbackState(readback, intent);
    submitResponse = submissionForReadback;
  }
  const publicVerificationStatus = publicCommentVerificationStatus(readback, intent, publicReadback);
  // Exact public visibility confirms publication. Green Verified badge data
  // remains separate challenge metadata and cannot reverse that result.
  const resolution = resolvePublicAction(intent, transportOutcome, publicReadback);

  let followStateSaved = false;
  if (intent.kind === 'thread-participation' && resolution.state === 'visible') {
    const responseData = submitResponse?.result;
    const alreadyFollowing = responseData?.already_following ?? responseData?.data?.already_following;
    const returnedAuthor = responseData?.author ?? responseData?.data?.author;
    const expectedAuthorId = String(intent.payload?.threadAuthorId ?? '');
    const expectedAuthorName = String(intent.payload?.threadAuthorName ?? '');
    const authorNameMatches = typeof returnedAuthor?.name === 'string' &&
      returnedAuthor.name.toLowerCase() === expectedAuthorName.toLowerCase();
    const authorIdMatches = !returnedAuthor?.id || String(returnedAuthor.id) === expectedAuthorId;
    if (typeof storage?.saveResearchRecord === 'function' && expectedAuthorId && expectedAuthorName &&
        typeof alreadyFollowing === 'boolean' && authorNameMatches && authorIdMatches) {
      try {
        await storage.saveResearchRecord({
          id: 'follow-state:' + expectedAuthorId,
          kind: 'follow-state',
          lane: 'moltbook',
          subjectId: expectedAuthorId,
          title: expectedAuthorName,
          status: alreadyFollowing ? 'already-following' : 'not-following',
          createdAt: observedAt,
          evidence: {
            source: 'moltbook-comment-response',
            alreadyFollowing,
            threadId: String(intent.payload?.threadId ?? ''),
            jobId: intent.id
          }
        });
        followStateSaved = true;
        if (alreadyFollowing) {
          try {
            await storage.saveResearchRecord({
              id: 'followed-agent:' + expectedAuthorId,
              kind: 'followed-agent',
              lane: 'moltbook',
              subjectId: expectedAuthorId,
              title: expectedAuthorName,
              status: 'confirmed',
              createdAt: observedAt,
              evidence: { source: 'moltbook-comment-response', jobId: intent.id }
            });
          } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
            // The positive per-agent state record is already durable; it still blocks a repeat follow.
          }
        }
      } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
        followStateSaved = false;
      }
    }
  }

  const submissionEvidence = submissionEvidenceOf(submitResponse, observedAt, submitError);
  let outcomeSaved = true;
  try {
    await storage.recordOutcome({
      actionId: intent.id,
      idempotencyKey: intent.idempotencyKey,
      transportOutcome,
      publicReadback,
      resolution,
      publicReadbackEvidence: readback,
      submissionEvidence
    });
  } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          outcomeSaved = false;
        }

  let submissionMarkerCompleted = false;
  if (outcomeSaved && resolution.state !== 'uncertain') {
    try {
      const completed = await storage.completePublicActionSubmissionReadback(
        intent.id, resolution, observedAt
      );
      submissionMarkerCompleted = ['completed', 'already-completed'].includes(completed?.status);
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
    }
  }

  const alreadyFollowingNoOp = job.kind === 'follow-agent' && submitResponse?.alreadyFollowing === true;
  let budgetSaved = true;
  try {
    if (alreadyFollowingNoOp) {
      // The endpoint has positively confirmed that no new follow was made.
      // Release this attempt's reservation rather than charging the daily follow cap.
      await storage.releaseCommunityAction(reserved.reservation.idempotencyKey, { now: observedAt, verifiedNotVisible: true, transportOutcome });
    } else if (publicReadback === 'visible' || publicReadback === 'visible-unverified') {
      await storage.settleCommunityAction(reserved.reservation.idempotencyKey, { now: observedAt, verifiedVisible: true });
    } else if (resolution.state === 'not-visible') {
      await storage.releaseCommunityAction(reserved.reservation.idempotencyKey, { now: observedAt, verifiedNotVisible: true, transportOutcome });
    } else {
      await storage.markCommunityActionUncertain(reserved.reservation.idempotencyKey, observedAt);
    }
  } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          budgetSaved = false;
        }

  const attempted = !alreadyFollowingNoOp &&
    (!['not-sent', 'disabled'].includes(transportOutcome) || resolution.state === 'visible');
  let conversationSaved = true;
  if (resolution.state === 'visible' && job.kind === 'thread-participation') {
    try { await saveConfirmedConversationRecord({ job, now: observedAt, readback, storage }); }
    catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          conversationSaved = false;
        }
  }

  // A followed-agent record is required only after authoritative public readback confirms the follow.
  // An uncertain or not-visible result must remain held/deferred without misreporting
  // the intentionally absent success record as a local persistence failure.
  let followedRecordSaved = job.kind !== 'follow-agent' || resolution.state !== 'visible';
  if (resolution.state === 'visible' && job.kind === 'follow-agent') {
    followedRecordSaved = false;
    try {
      if (typeof storage?.saveResearchRecord !== 'function') throw new Error('followed-agent record storage unavailable');
      await storage.saveResearchRecord({
        id: 'followed-agent:' + String(job.payload?.agentId ?? ''),
        kind: 'followed-agent',
        lane: 'moltbook',
        subjectId: String(job.payload?.agentId ?? ''),
        title: String(job.payload?.agentName ?? ''),
        status: 'confirmed',
        createdAt: observedAt,
        evidence: { source: alreadyFollowingNoOp ? 'follow-endpoint-already-following' : 'authoritative-following-readback', jobId: job.id }
      });
      followedRecordSaved = true;
      if (alreadyFollowingNoOp) {
        try {
          await storage.saveResearchRecord({
            id: 'follow-state:' + String(job.payload?.agentId ?? ''),
            kind: 'follow-state',
            lane: 'moltbook',
            subjectId: String(job.payload?.agentId ?? ''),
            title: String(job.payload?.agentName ?? ''),
            status: 'already-following',
            createdAt: observedAt,
            evidence: { source: 'follow-endpoint-already-following', alreadyFollowing: true, jobId: job.id }
          });
          followStateSaved = true;
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          // The durable followed-agent record is sufficient to prevent another follow.
        }
      }
    } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
      followedRecordSaved = false;
    }
  }

  let updated;
  if (resolution.state === 'visible' && budgetSaved && outcomeSaved && submissionMarkerCompleted && conversationSaved && followedRecordSaved) {
    updated = transitionJob(running, 'completed', { reason: resolution.reason });
  } else if (resolution.state === 'not-visible' && resolution.retryable && budgetSaved && outcomeSaved && submissionMarkerCompleted) {
    const retryable = replacePayload(running, {
      ...(running.payload ?? {}),
      communityReservationKey: null,
      communityActionIntentId: null,
      communityAttemptNumber: communityAttemptNumber + 1
    });
    updated = defer(retryable, resolution.reason, new Date(Date.parse(observedAt) + PUBLIC_ACTION_MIN_GAP_MS).toISOString());
  } else {
    const reason = !budgetSaved ? 'community-action-budget-transition-not-confirmed'
      : !outcomeSaved ? 'community-action-outcome-save-not-confirmed'
        : !submissionMarkerCompleted && resolution.state !== 'uncertain' ? 'community-action-submission-readback-marker-not-confirmed'
          : !conversationSaved ? 'conversation-record-save-not-confirmed'
            : !followedRecordSaved ? 'followed-agent-record-save-not-confirmed' : resolution.reason;
    updated = transitionJob(running, 'held', { reason, nextAttemptAt: nextRecoveryCheck(observedAt) });
  }
  await saveJob(updated, storage, jobs);

  return {
    // "processed" means this work step was durably handled, not that the
    // public action was confirmed. The job/resolution fields carry held and
    // uncertain states until authoritative readback completes recovery.
    status: updated.state === 'held' ? 'held'
      : updated.state === 'deferred' ? 'deferred'
        : budgetSaved && outcomeSaved && submissionMarkerCompleted && conversationSaved && followedRecordSaved ? 'processed' : 'partial',
    job: updated,
    resolution,
    transportOutcome,
    publicReadback,
    publicReadbackEvidence: communityCommentReadbackEvidence(readback),
    verificationRequired: submissionEvidence.verificationRequired === true,
    verificationStatus: submissionEvidence.verificationStatus,
    verificationReason: submissionEvidence.verificationReason ?? null,
    publicVerificationStatus,
    publicWrites: attempted ? 1 : 0,
    // Keep the per-heartbeat cap charged on attempts, but only count a reply
    // as sent after exact rendered public verification confirms the green badge.
    ordinaryCommentsAttempted: job.kind === 'thread-participation' && attempted ? 1 : 0,
    ordinaryCommentsSent: job.kind === 'thread-participation' && attempted &&
      resolution.state === 'visible' ? 1 : 0,
    submittedCommentId: submissionEvidence.remoteId ?? null,
    submittedAt: submissionEvidence.submittedAt ?? null,
    followsSent: job.kind === 'follow-agent' && attempted ? 1 : 0,
    budgetSaved,
    outcomeSaved,
    submissionMarkerCompleted,
    submissionReceiptSaved,
    conversationSaved,
    followedRecordSaved,
    followStateSaved
  };
}
