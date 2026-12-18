import { createJob, transitionJob } from '../domain/jobs.js';
import { createDailyPostSlots, POST_DRAFT_RECOVERY_VERSION } from '../domain/post-slots.js';
import { getLondonDate } from '../domain/time.js';

const POST_SLOT_RECOVERY_MAX_AGE_MS = 48 * 60 * 60 * 1000;

export async function ensureDailyPostJobs({ repository, at, liveStartedAt = at } = {}) {
  if (!repository || typeof repository.upsertPostSlot !== 'function' ||
      typeof repository.listPostSlots !== 'function' ||
      typeof repository.getJob !== 'function' ||
      typeof repository.saveJob !== 'function') {
    throw new TypeError('post scheduling requires slot and job repository methods');
  }
  const instant = new Date(at).getTime();
  if (!Number.isFinite(instant)) throw new TypeError('post scheduling time must be valid');
  const now = new Date(instant).toISOString();
  const launchInstant = new Date(liveStartedAt).getTime();
  if (!Number.isFinite(launchInstant)) throw new TypeError('live start time must be valid');
  const localDate = getLondonDate(now);
  const existingSlots = await repository.listPostSlots(localDate);
  const byKey = new Map(existingSlots.map(slot => [slot.key, slot]));
  const plannedSlots = createDailyPostSlots(localDate);
  const jobIds = plannedSlots.map(slot => 'scheduled-post:' + slot.key);
  const existingJobs = typeof repository.listJobsByIds === 'function'
    ? await repository.listJobsByIds(jobIds)
    : await Promise.all(jobIds.map((id) => repository.getJob(id)));
  const jobsById = new Map(existingJobs.filter(Boolean).map(job => [job.id, job]));
  let jobsCreated = 0;

  // A new, tested writing-prompt version may safely recover an old held post
  // only when the durable record proves no public-action intent was ever saved.
  if (typeof repository.listRecoverableHeldJobs === 'function' &&
      typeof repository.getPublicActionIntent === 'function') {
    const heldJobs = await repository.listRecoverableHeldJobs(50);
    const slotsByDate = new Map();
    let recoveredHeldPost = false;
    for (const held of heldJobs) {
      const heldScheduledAt = Date.parse(held?.scheduledAt ?? '');
      if (held?.kind !== 'post' || held.state !== 'held' ||
          held.reason !== 'ai-post-writing-quality-rejected' ||
          held.payload?.postDraftRecoveryVersion === POST_DRAFT_RECOVERY_VERSION ||
          !Number.isFinite(heldScheduledAt) || heldScheduledAt > instant ||
          instant - heldScheduledAt > POST_SLOT_RECOVERY_MAX_AGE_MS) continue;
      const intent = await repository.getPublicActionIntent(held.id);
      if (intent) continue;
      const slotKey = typeof held.payload?.postSlotKey === 'string'
        ? held.payload.postSlotKey : held.sourceId;
      if (typeof slotKey !== 'string' || !/^\d{4}-\d{2}-\d{2}:[a-z-]+$/u.test(slotKey)) continue;
      const date = slotKey.slice(0, 10);
      if (!slotsByDate.has(date)) {
        const slots = await repository.listPostSlots(date);
        slotsByDate.set(date, new Map(slots.map(item => [item.key, item])));
      }
      const slot = slotsByDate.get(date).get(slotKey);
      if (!slot || !['held', 'queued', 'deferred'].includes(slot.state)) continue;
      const queued = transitionJob(held, 'queued', {
        reason: 'post-draft-recovery-version-updated',
        nextAttemptAt: null
      });
      const recovered = createJob({
        ...queued,
        payload: {
          ...held.payload,
          postDraftRecoveryVersion: POST_DRAFT_RECOVERY_VERSION,
          postDraftAttemptCount: 0,
          postDraftQaFeedback: null,
          postDraftTechnicalRetryCount: 0,
          postSlotRecoveryPending: true,
          postSlotRecoveryAttemptCount: 0,
          postSlotRecoveryAttemptedAt: null,
          postSlotRecoveryStartedAt: null
        }
      });
      if (typeof repository.updateJob !== 'function' || await repository.updateJob(recovered) !== true) {
        throw new Error('version-upgraded held post could not be safely requeued');
      }
      const recoveredSlot = { ...slot, state: 'queued' };
      if (typeof repository.updatePostSlot !== 'function' ||
          await repository.updatePostSlot(recoveredSlot) !== true) {
        throw new Error('version-upgraded held post slot could not be safely reopened');
      }
      slotsByDate.get(date).set(slotKey, recoveredSlot);
      recoveredHeldPost = true;
      break;
    }
  }

  for (const plannedSlot of plannedSlots) {
    let slot = byKey.get(plannedSlot.key) ?? await repository.upsertPostSlot(plannedSlot);
    const jobId = 'scheduled-post:' + slot.key;
    const existingJob = jobsById.get(jobId) ?? null;
    let confirmedNotSentRetry = false;
    if (typeof repository.getPublicActionIntent === 'function') {
      // The durable intent is authoritative even if a stale job row is absent
      // or the calendar slot was only partly updated by an earlier invocation.
      const savedIntent = await repository.getPublicActionIntent(jobId);
      if (savedIntent) {
        const outcome = typeof repository.getPublicOutcome === 'function'
          ? await repository.getPublicOutcome(jobId) : null;
        const submission = outcome?.submissionEvidence ?? {};
        const verificationStatus = submission.verificationStatus ??
          outcome?.publicReadbackEvidence?.verificationStatus;
        const verificationPending = submission.verificationRequired === true ||
          verificationStatus === 'pending' || verificationStatus === 'quarantined' ||
          outcome?.publicReadback === 'visible-unverified';
        const verificationPassed = submission.verified === true ||
          verificationStatus === 'verified' || verificationStatus === 'not-required';
        const alreadyConfirmedVisible = (outcome?.resolution?.state === 'visible' ||
          outcome?.publicReadback === 'visible') && (!verificationPending || verificationPassed);
        const confirmedNotVisibleRetryable = outcome?.transportOutcome === 'not-sent' &&
          outcome.resolution?.state === 'not-visible' && outcome.resolution.retryable === true;
        confirmedNotSentRetry = confirmedNotVisibleRetryable;
        let protectedJob = existingJob;
        if (verificationPending && !verificationPassed && existingJob?.state === 'completed') {
          // Repair legacy completion rows from releases that counted a pending
          // challenge as a successful post. This only reopens readback recovery.
          protectedJob = createJob({ ...existingJob, state: 'held',
            reason: 'post-visible-verification-pending', nextAttemptAt: null });
        } else if (alreadyConfirmedVisible && existingJob &&
            ['queued', 'deferred', 'held', 'running'].includes(existingJob.state)) {
          let next = existingJob;
          if (next.state === 'held' || next.state === 'deferred') {
            next = transitionJob(next, 'queued', { reason: 'scheduled-post-already-confirmed' });
          }
          if (next.state === 'queued') {
            next = transitionJob(next, 'running', { reason: 'scheduled-post-already-confirmed' });
          }
          if (next.state === 'running') {
            next = transitionJob(next, 'completed', { reason: 'scheduled-post-already-confirmed' });
          }
          protectedJob = next;
        } else if (confirmedNotVisibleRetryable && existingJob?.state === 'held') {
          // Only an authoritative, explicitly retryable not-visible result can
          // release a prior hold; missing/uncertain readback stays fail-closed.
          protectedJob = transitionJob(existingJob, 'queued', {
            reason: 'confirmed-no-send-retry',
            nextAttemptAt: null
          });
        } else if (!confirmedNotVisibleRetryable && existingJob &&
            ['queued', 'deferred', 'running'].includes(existingJob.state)) {
          protectedJob = transitionJob(existingJob, 'held', {
            reason: verificationPending && !verificationPassed
              ? 'post-visible-verification-pending' : 'public-action-intent-conflict',
            nextAttemptAt: null
          });
        }
        if (protectedJob && (protectedJob !== existingJob || alreadyConfirmedVisible) &&
            (typeof repository.updateJob !== 'function' || await repository.updateJob(protectedJob) !== true)) {
          throw new Error('saved scheduled post intent could not be protected from resubmission');
        }
        const protectedSlot = {
          ...slot,
          state: alreadyConfirmedVisible ? 'completed' : confirmedNotVisibleRetryable ? 'queued' : 'held'
        };
        if ((slot.state !== protectedSlot.state || alreadyConfirmedVisible) &&
            (typeof repository.updatePostSlot !== 'function' ||
              await repository.updatePostSlot(protectedSlot) !== true)) {
          throw new Error('scheduled post slot state could not be protected from resubmission');
        }
        slot = protectedSlot;
        if (!confirmedNotVisibleRetryable) continue;
      }
    }
    if (existingJob?.state === 'held' && existingJob.reason === 'scheduled-post-slot-expired' &&
        ['queued', 'deferred'].includes(slot.state)) {
      // Keep the durable calendar view aligned with a held no-draft job. Do
      // not reset its recovery count, reservation or original idempotency key.
      const heldSlot = { ...slot, state: 'held' };
      if (typeof repository.updatePostSlot !== 'function' ||
          await repository.updatePostSlot(heldSlot) !== true) {
        throw new Error('held scheduled post could not reconcile its calendar slot');
      }
      slot = heldSlot;
      continue;
    }
    if (!['queued', 'deferred'].includes(slot.state)) {
      if (existingJob && ['queued', 'deferred'].includes(existingJob.state)) {
        const held = transitionJob(existingJob, 'held', {
          reason: 'post-slot-not-runnable',
          nextAttemptAt: null
        });
        if (typeof repository.updateJob !== 'function' || await repository.updateJob(held) !== true) {
          throw new Error('non-runnable scheduled post slot could not safely hold its queued job');
        }
      }
      continue;
    }
    if (Date.parse(slot.scheduledAtUtc) < launchInstant) {
      // Slots that had already passed before this V1 launch are not backlog.
      // Missed slots occurring after launch remain retryable as normal.
      if (existingJob && ['queued', 'deferred'].includes(existingJob.state)) {
        const skipped = transitionJob(existingJob, 'failed', { reason: 'slot-before-live-launch' });
        if (typeof repository.updateJob !== 'function' || await repository.updateJob(skipped) !== true) {
          throw new Error('pre-launch post slot could not be safely closed');
        }
      } else if (!existingJob) {
        await repository.saveJob(createJob({
          id: jobId,
          idempotencyKey: 'post-slot:' + slot.key,
          priority: 1,
          state: 'failed',
          reason: 'slot-before-live-launch',
          nextAttemptAt: null,
          kind: 'post',
          sourceId: slot.key,
          payload: { postSlotName: slot.name, postSlotKey: slot.key },
          scheduledAt: slot.scheduledAtUtc,
          createdAt: now
        }));
      }
      continue;
    }
    if (existingJob) continue;

    const job = createJob({
      id: jobId,
      idempotencyKey: 'post-slot:' + slot.key,
      priority: 1,
      state: 'queued',
      reason: 'scheduled-original-post',
      nextAttemptAt: null,
      kind: 'post',
      sourceId: slot.key,
      payload: {
        postSlotName: slot.name,
        postSlotKey: slot.key,
        postDraftRecoveryVersion: POST_DRAFT_RECOVERY_VERSION
      },
      scheduledAt: slot.scheduledAtUtc,
      createdAt: now
    });
    await repository.saveJob(job);
    jobsCreated += 1;
  }

  return { localDate, slotsChecked: 5, jobsCreated };
}
