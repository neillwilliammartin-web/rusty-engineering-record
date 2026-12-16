import { createJob, transitionJob } from '../domain/jobs.js';
import { isD1DailyRowReadLimitError } from '../persistence/d1-resource-errors.js';
import { saveConfirmedConversationRecord } from './conversation-record.js';
import { createPublicActionIntent, resolvePublicAction, PUBLIC_ACTION_MIN_GAP_MS } from '../domain/public-actions.js';
import { getSharedCommentReplyBudget } from '../domain/shared-comment-reply-budget.js';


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

function publicReadbackState(readback) {
  if (readback?.available !== true || readback?.authoritative !== true ||
      typeof readback.visible !== 'boolean') return 'unavailable';
  // Visibility and verification are separate facts: a visible comment can
  // still be awaiting its challenge. Keep that state distinct from a failed
  // or unavailable readback so recovery never treats it as absent.
  if (readback.visible && readback.verified === false) return 'visible-unverified';
  return readback.visible ? 'visible' : 'not-visible';
}

function submissionEvidenceOf(submission, observedAt = null) {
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
    ...(remoteId ? { remoteId } : {})
  };
}

function reservationKey(job, now) {
  if (typeof job.payload?.communityReservationKey === 'string' && job.payload.communityReservationKey) return job.payload.communityReservationKey;
  const attempt = job.nextAttemptAt ?? 'first-attempt';
  return `${job.idempotencyKey}:community:${now.slice(0, 10)}:${attempt}`;
}

function replacePayload(job, payload) {
  return createJob({ ...job, payload });
}

function communityCommentReadbackEvidence(readback) {
  if (!readback || typeof readback !== 'object') return null;
  const remoteId = readback.remoteId ?? readback.commentId;
  return {
    available: readback.available === true,
    visible: readback.visible === true,
    threadListed: readback.threadListed === true,
    ...(typeof readback.threadReadbackSource === 'string' ? { threadReadbackSource: readback.threadReadbackSource } : {}),
    ...(typeof readback.readbackSource === 'string' ? { readbackSource: readback.readbackSource } : {}),
    ...(typeof remoteId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(remoteId) ? { remoteId } : {}),
    ...(typeof readback.verificationStatus === 'string' ? { verificationStatus: readback.verificationStatus } : {}),
    ...(typeof readback.evidence === 'string' ? { evidence: readback.evidence.slice(0, 240) } : {})
  };
}

function nextRecoveryCheck(now) {
  return new Date(Date.parse(now) + 30 * 60_000).toISOString();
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

async function reconcileFollowStateEvidence({ job, intent, reservation, previousOutcome, now, storage, jobs, heartbeatId }) {
  if (job.kind !== 'follow-agent' || typeof storage.getResearchRecord !== 'function') return null;
  const agentId = intent.payload?.agentId ?? job.payload?.agentId;
  const agentName = intent.payload?.agentName ?? job.payload?.agentName;
  if (typeof agentId !== 'string' || !agentId.trim() || typeof agentName !== 'string' || !agentName.trim()) return null;

  const followState = await storage.getResearchRecord(`follow-state:${agentId}`);
  const reservationAt = Date.parse(reservation?.createdAt ?? reservation?.updatedAt ?? '');
  const evidenceAt = Date.parse(followState?.createdAt ?? '');
  const evidence = followState?.evidence ?? {};
  const identityMatches = followState?.kind === 'follow-state' &&
    followState.status === 'already-following' &&
    followState.subjectId === agentId &&
    String(followState.title ?? '').trim().toLowerCase() === agentName.trim().toLowerCase();
  const publicCommentEvidence = evidence.source === 'moltbook-comment-response' &&
    evidence.alreadyFollowing === true &&
    typeof evidence.threadId === 'string' && evidence.threadId.trim().length > 0 &&
    typeof evidence.jobId === 'string' && evidence.jobId.trim().length > 0 &&
    evidence.jobId !== job.id;
  if (!identityMatches || !publicCommentEvidence || !Number.isFinite(reservationAt) ||
      !Number.isFinite(evidenceAt) || evidenceAt <= reservationAt) return null;

  const publicReadbackEvidence = {
    available: true,
    authoritative: true,
    visible: true,
    evidence: 'subsequent-moltbook-comment-response-already-following',
    agentId,
    agentName,
    commentJobId: evidence.jobId,
    threadId: evidence.threadId,
    followStateRecordId: followState.id,
    observedAt: followState.createdAt
  };
  const resolution = {
    state: 'visible',
    retryable: false,
    reason: 'follow-confirmed-by-subsequent-comment-response'
  };

  const followedRecord = await storage.saveResearchRecord({
    id: `followed-agent:${agentId}`,
    kind: 'followed-agent',
    lane: 'moltbook',
    subjectId: agentId,
    title: agentName,
    status: 'confirmed',
    createdAt: followState.createdAt,
    evidence: {
      source: 'subsequent-moltbook-comment-response',
      followJobId: job.id,
      commentJobId: evidence.jobId,
      threadId: evidence.threadId,
      followStateRecordId: followState.id,
      observedAt: followState.createdAt,
      alreadyFollowing: true
    }
  });
  if (followedRecord === false) return null;

  const settled = await storage.settleCommunityAction(reservation.idempotencyKey, {
    now,
    verifiedVisible: true
  });
  if (settled === false) return null;

  const outcomeSaved = await storage.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: previousOutcome?.transportOutcome ?? 'accepted',
    publicReadback: 'visible',
    resolution,
    publicReadbackEvidence,
    submissionEvidence: previousOutcome?.submissionEvidence ?? null
  });
  if (outcomeSaved === false) return null;

  const running = transitionJob(job, 'running', { reason: 'reconciling-follow-state-evidence' });
  const updated = transitionJob(running, 'completed', { reason: resolution.reason });
  await saveJob(updated, storage, jobs);

  if (heartbeatId && typeof storage.recordHeartbeatEvent === 'function') {
    try {
      await storage.recordHeartbeatEvent({
        id: `follow-confirmed:${job.id}:${followState.createdAt}`,
        heartbeatId,
        at: now,
        type: 'public-action-confirmed',
        description: 'Rusty confirmed a previously uncertain follow using a later public comment response.',
        details: {
          actionKind: 'follow-agent',
          attempted: false,
          confirmed: true,
          reconciled: true,
          agentId,
          agentName,
          commentJobId: evidence.jobId,
          threadId: evidence.threadId
        }
      });
    } catch {
      // The durable action outcome remains authoritative if reporting fails.
    }
  }

  return {
    status: 'processed',
    job: updated,
    publicWrites: 0,
    followsSent: 0,
    followedRecordSaved: true,
    publicReadback: 'visible',
    resolution,
    publicReadbackEvidence,
    reconciledExistingReservation: true
  };
}

async function reconcileReusedReservation({ job, intent, reservation, previousOutcome, now, storage, communityActions, jobs, heartbeatId }) {
  const followStateReconciliation = await reconcileFollowStateEvidence({
    job, intent, reservation, previousOutcome, now, storage, jobs, heartbeatId
  });
  if (followStateReconciliation) return followStateReconciliation;
  // recordedAt is when the outcome was saved, not when Moltbook accepted the comment.
  // Only pass durable submission evidence; otherwise the client falls back to the original intent time.
  const readbackSubmission = previousOutcome?.submissionEvidence ?? null;
  let readback;
  try { readback = await communityActions.readback(intent, readbackSubmission); } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
          readback = null;
        }
  const state = publicReadbackState(readback);
  const running = transitionJob(job, 'running', { reason: 'reconciling-existing-community-action-reservation' });
  const priorTransport = previousOutcome?.transportOutcome ?? 'unknown-before-recovery';
  const safeToRetry = ['not-sent', 'rejected'].includes(priorTransport) &&
    previousOutcome?.resolution?.state === 'not-visible' &&
    previousOutcome?.resolution?.retryable === true;
  let resolution;
  if (state === 'visible' || state === 'visible-unverified') {
    resolution = state === 'visible-unverified'
      ? { state: 'visible', retryable: false, reason: 'public-readback-confirmed-verification-pending' }
      : { state: 'visible', retryable: false, reason: 'reused-reservation-publicly-visible' };
    await storage.settleCommunityAction(reservation.idempotencyKey, { now, verifiedVisible: true });
  } else if (state === 'not-visible' && safeToRetry) {
    resolution = { state: 'not-visible', retryable: true, reason: 'reused-reservation-publicly-not-visible-after-confirmed-unsent-or-rejected-transport' };
    await storage.releaseCommunityAction(reservation.idempotencyKey, { now, verifiedNotVisible: true });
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
          ? 'reused-reservation-comment-visible-verification-pending'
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
  let conversationSaved = true;
  if (resolution.state === 'visible' && job.kind === 'thread-participation') {
    try { await saveConfirmedConversationRecord({ job, now, readback, storage }); }
    catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
          conversationSaved = false;
        }
  }
  let updated;
  if (!conversationSaved) updated = transitionJob(running, 'held', { reason: 'conversation-record-save-not-confirmed', nextAttemptAt: nextRecoveryCheck(now) });
  else if (resolution.state === 'visible') updated = transitionJob(running, 'completed', { reason: resolution.reason });
  else if (resolution.state === 'not-visible' && safeToRetry) {
    const retryable = replacePayload(running, { ...(running.payload ?? {}), communityReservationKey: null });
    updated = defer(retryable, resolution.reason, new Date(Date.parse(now) + PUBLIC_ACTION_MIN_GAP_MS).toISOString());
  } else updated = transitionJob(running, 'held', {
    reason: resolution.reason,
    nextAttemptAt: nextRecoveryCheck(now)
  });
  await saveJob(updated, storage, jobs);
  if (!conversationSaved) {
    return { status: 'partial', job: updated, resolution, publicReadback: state, publicReadbackEvidence: communityCommentReadbackEvidence(readback), publicWrites: 0, ordinaryCommentsSent: 0, reconciledExistingReservation: true };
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
    publicWrites: 0,
    ordinaryCommentsSent: 0,
    reconciledExistingReservation: true
  };
}

export async function executeCommunityActionJob({ job, now, storage, communityActions, jobs, heartbeatId = null }) {
  const observedAt = iso(now);
  if (!job || !['follow-agent', 'thread-participation'].includes(job.kind)) {
    throw new TypeError('follow or thread participation job required');
  }
  const requiredMethods = ['saveIntent', 'recordOutcome', 'updateJob', 'reserveCommunityAction',
    'markCommunityActionUncertain', 'settleCommunityAction', 'releaseCommunityAction'];
  if (job.kind === 'thread-participation') {
    requiredMethods.push('getCommunityActionReservation', 'getBudgetSnapshot', 'getCommunityActionBudgetSnapshot');
  }
  const missingStorageMethods = requiredMethods.filter(method => typeof storage?.[method] !== 'function');
  if (!storage || missingStorageMethods.length) {
    return { status: 'safe-work-pending', reason: `community-action-budget-store-unavailable:${missingStorageMethods.join(',')}`, publicWrites: 0, ordinaryCommentsSent: 0 };
  }
  if (!communityActions || typeof communityActions.submit !== 'function' || typeof communityActions.readback !== 'function') {
    return { status: 'safe-work-pending', reason: 'community-action-port-unavailable', publicWrites: 0, ordinaryCommentsSent: 0 };
  }

  const { communityReservationKey: _reservationKey, ...publicPayload } = job.payload ?? {};
  const intent = createPublicActionIntent({
    id: job.id,
    idempotencyKey: job.idempotencyKey,
    kind: job.kind,
    sourceId: job.sourceId,
    payload: publicPayload,
    createdAt: job.createdAt ?? observedAt
  });

  if (job.kind === 'follow-agent') {
    const eligibilityAt = Date.parse(intent.payload?.eligibilityObservedAt ?? intent.payload?.followingStateObservedAt ?? '');
    const eligibilityAge = Date.parse(observedAt) - eligibilityAt;
    if (!Number.isFinite(eligibilityAt) || eligibilityAge < 0 || eligibilityAge > 6 * 60 * 60 * 1000) {
      const held = transitionJob(job, 'held', { reason: 'follow-eligibility-evidence-stale' });
      await saveJob(held, storage, jobs);
      return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0 };
    }
  }

  let existingCommunityReservation = null;
  if (job.kind === 'thread-participation') {
    const proposedReservationKey = reservationKey(job, observedAt);
    try {
      existingCommunityReservation = await storage.getCommunityActionReservation(proposedReservationKey);
    } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
      return { status: 'safe-work-pending', reason: 'community-action-budget-store-unavailable', publicWrites: 0, ordinaryCommentsSent: 0 };
    }
  }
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
      await saveJob(deferred, storage, jobs);
      return { status: 'deferred', job: deferred, reason: deferred.reason,
        nextAttemptAt: deferred.nextAttemptAt, publicWrites: 0, ordinaryCommentsSent: 0 };
    }
  }

  let intentSaved = false;
  try {
    if (job.payload?.communityReservationKey && typeof storage.getPublicActionIntent === 'function') {
      const savedIntent = await storage.getPublicActionIntent(job.id);
      intentSaved = Boolean(savedIntent && savedIntent.idempotencyKey === intent.idempotencyKey &&
        savedIntent.kind === intent.kind && savedIntent.sourceId === intent.sourceId &&
        JSON.stringify(savedIntent.payload) === JSON.stringify(intent.payload));
    } else {
      intentSaved = Boolean(await storage.saveIntent(intent));
    }
  } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
          intentSaved = false;
        }
  if (!intentSaved) {
    const held = transitionJob(job, 'held', { reason: 'community-action-intent-save-not-confirmed' });
    await saveJob(held, storage, jobs);
    return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0 };
  }

  if (!job.payload?.communityReservationKey) {
    const keyed = replacePayload(job, { ...(job.payload ?? {}), communityReservationKey: reservationKey(job, observedAt) });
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
        now: observedAt
      });
    }
  } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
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
        now: observedAt, storage, communityActions, jobs, heartbeatId
      });
    } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
      const held = transitionJob(job, 'held', { reason: 'community-action-recovery-could-not-be-confirmed', nextAttemptAt: nextRecoveryCheck(observedAt) });
      await saveJob(held, storage, jobs);
      return { status: 'held', job: held, reason: held.reason, publicWrites: 0, ordinaryCommentsSent: 0 };
    }
  }

  const running = transitionJob(job, 'running', { reason: 'community-action-intent-and-budget-saved' });
  await saveJob(running, storage, jobs);

  let transportOutcome;
  let submitResponse = null;
  try {
    submitResponse = await communityActions.submit(intent);
    transportOutcome = submitResponse?.accepted === true ? 'accepted'
      : submitResponse?.notSent === true ? 'not-sent' : 'rejected';
  } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
    transportOutcome = error?.code === 'PUBLIC_ACTIONS_DISABLED' ? 'disabled'
      : error?.notSent === true ? 'not-sent' : 'timeout';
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
          if (isD1DailyRowReadLimitError(error)) throw error;
          readback = null;
        }
    publicReadback = publicReadbackState(readback);
    submitResponse = submissionForReadback;
  }
  const resolution = publicReadback === 'visible-unverified' && intent.kind === 'thread-participation'
    ? {
        state: 'visible',
        retryable: false,
        reason: 'public-readback-confirmed-verification-pending'
      }
    : resolvePublicAction(intent, transportOutcome, publicReadback);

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
          if (isD1DailyRowReadLimitError(error)) throw error;
            // The positive per-agent state record is already durable; it still blocks a repeat follow.
          }
        }
      } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
        followStateSaved = false;
      }
    }
  }

  let outcomeSaved = true;
  try {
    await storage.recordOutcome({
      actionId: intent.id,
      idempotencyKey: intent.idempotencyKey,
      transportOutcome,
      publicReadback,
      resolution,
      publicReadbackEvidence: readback,
      submissionEvidence: submissionEvidenceOf(submitResponse, observedAt)
    });
  } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
          outcomeSaved = false;
        }

  const alreadyFollowingNoOp = job.kind === 'follow-agent' && submitResponse?.alreadyFollowing === true;
  let budgetSaved = true;
  try {
    if (alreadyFollowingNoOp) {
      // The endpoint has positively confirmed that no new follow was made.
      // Release this attempt's reservation rather than charging the daily follow cap.
      await storage.releaseCommunityAction(reserved.reservation.idempotencyKey, { now: observedAt, verifiedNotVisible: true });
    } else if (resolution.state === 'visible') {
      await storage.settleCommunityAction(reserved.reservation.idempotencyKey, { now: observedAt, verifiedVisible: true });
    } else if (resolution.state === 'not-visible') {
      await storage.releaseCommunityAction(reserved.reservation.idempotencyKey, { now: observedAt, verifiedNotVisible: true });
    } else {
      await storage.markCommunityActionUncertain(reserved.reservation.idempotencyKey, observedAt);
    }
  } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
          budgetSaved = false;
        }

  const attempted = !alreadyFollowingNoOp &&
    (!['not-sent', 'disabled'].includes(transportOutcome) || resolution.state === 'visible');
  let conversationSaved = true;
  if (resolution.state === 'visible' && job.kind === 'thread-participation') {
    try { await saveConfirmedConversationRecord({ job, now: observedAt, readback, storage }); }
    catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
          conversationSaved = false;
        }
  }

  let followedRecordSaved = true;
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
          if (isD1DailyRowReadLimitError(error)) throw error;
          // The durable followed-agent record is sufficient to prevent another follow.
        }
      }
    } catch (error) {
          if (isD1DailyRowReadLimitError(error)) throw error;
      followedRecordSaved = false;
    }
  }

  let updated;
  if (resolution.state === 'visible' && budgetSaved && outcomeSaved && conversationSaved && followedRecordSaved) {
    updated = transitionJob(running, 'completed', { reason: resolution.reason });
  } else if (resolution.state === 'not-visible' && resolution.retryable && budgetSaved && outcomeSaved) {
    const retryable = replacePayload(running, { ...(running.payload ?? {}), communityReservationKey: null });
    updated = defer(retryable, resolution.reason, new Date(Date.parse(observedAt) + PUBLIC_ACTION_MIN_GAP_MS).toISOString());
  } else {
    const reason = !budgetSaved ? 'community-action-budget-transition-not-confirmed'
      : !outcomeSaved ? 'community-action-outcome-save-not-confirmed'
        : !conversationSaved ? 'conversation-record-save-not-confirmed'
          : !followedRecordSaved ? 'followed-agent-record-save-not-confirmed' : resolution.reason;
    updated = transitionJob(running, 'held', { reason, nextAttemptAt: nextRecoveryCheck(observedAt) });
  }
  await saveJob(updated, storage, jobs);

  return {
    // "processed" means this work step was durably handled, not that the
    // public action was confirmed. The job/resolution fields carry held and
    // uncertain states until authoritative readback completes recovery.
    status: budgetSaved && outcomeSaved && conversationSaved && followedRecordSaved
      ? 'processed'
      : updated.state === 'held' ? 'held'
        : updated.state === 'deferred' ? 'deferred' : 'partial',
    job: updated,
    resolution,
    transportOutcome,
    publicReadback,
    publicReadbackEvidence: communityCommentReadbackEvidence(readback),
    publicWrites: attempted ? 1 : 0,
    ordinaryCommentsSent: job.kind === 'thread-participation' && attempted ? 1 : 0,
    followsSent: job.kind === 'follow-agent' && attempted ? 1 : 0,
    budgetSaved,
    outcomeSaved,
    conversationSaved,
    followedRecordSaved,
    followStateSaved
  };
}
