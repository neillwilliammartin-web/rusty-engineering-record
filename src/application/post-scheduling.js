import { createJob, transitionJob } from '../domain/jobs.js';
import { createDailyPostSlots } from '../domain/post-slots.js';
import { getLondonDate } from '../domain/time.js';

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

  for (const plannedSlot of plannedSlots) {
    const slot = byKey.get(plannedSlot.key) ?? await repository.upsertPostSlot(plannedSlot);
    const jobId = 'scheduled-post:' + slot.key;
    const existingJob = jobsById.get(jobId) ?? null;
    if (existingJob && ['queued', 'deferred', 'held'].includes(existingJob.state) &&
        typeof repository.getPublicActionIntent === 'function') {
      // A saved intent means the public action may already have been submitted.
      // Never let a still-queued calendar slot create a second submission.
      const savedIntent = await repository.getPublicActionIntent(jobId);
      if (savedIntent) {
        const outcome = typeof repository.getPublicOutcome === 'function'
          ? await repository.getPublicOutcome(jobId) : null;
        const alreadyConfirmedVisible = outcome?.resolution?.state === 'visible' ||
          outcome?.publicReadback === 'visible';
        const confirmedRetryableNoSend = outcome?.transportOutcome === 'not-sent' &&
          outcome?.resolution?.state === 'not-visible' && outcome?.resolution?.retryable === true;
        let protectedJob = existingJob;
        if (alreadyConfirmedVisible) {
          const queued = existingJob.state === 'held'
            ? transitionJob(existingJob, 'queued', { reason: 'scheduled-post-already-confirmed' })
            : existingJob;
          protectedJob = transitionJob(transitionJob(queued, 'running', {
            reason: 'scheduled-post-already-confirmed'
          }), 'completed', {
            reason: 'scheduled-post-already-confirmed'
          });
        } else if (confirmedRetryableNoSend && existingJob.state === 'held') {
          protectedJob = transitionJob(existingJob, 'queued', {
            reason: 'confirmed-no-send-retry',
            nextAttemptAt: null
          });
        } else if (!confirmedRetryableNoSend && ['queued', 'deferred'].includes(existingJob.state)) {
          protectedJob = transitionJob(existingJob, 'held', {
            reason: 'public-action-intent-conflict',
            nextAttemptAt: null
          });
        }
        if (protectedJob !== existingJob &&
            (typeof repository.updateJob !== 'function' || await repository.updateJob(protectedJob) !== true)) {
          throw new Error('saved scheduled post intent could not be protected from resubmission');
        }
        if (!confirmedRetryableNoSend) {
          const protectedSlot = {
            ...slot,
            state: alreadyConfirmedVisible ? 'completed' : 'held'
          };
          if (typeof repository.updatePostSlot === 'function' &&
              await repository.updatePostSlot(protectedSlot) !== true) {
            throw new Error('scheduled post slot state could not be protected from resubmission');
          }
        }
      }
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
        postSlotKey: slot.key
      },
      scheduledAt: slot.scheduledAtUtc,
      createdAt: now
    });
    await repository.saveJob(job);
    jobsCreated += 1;
  }

  return { localDate, slotsChecked: 5, jobsCreated };
}
