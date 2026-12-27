import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDailyPostJobs } from '../../src/application/post-scheduling.js';
import { createJob } from '../../src/domain/jobs.js';
import { createDailyPostSlots, POST_DRAFT_RECOVERY_VERSION } from '../../src/domain/post-slots.js';

function createRepository({ existingSlots = [], existingJobs = [], existingIntents = [], existingOutcomes = [], existingSubmissions = [] } = {}) {
  const slots = new Map(existingSlots.map(slot => [slot.key, structuredClone(slot)]));
  const jobs = new Map(existingJobs.map(job => [job.id, structuredClone(job)]));
  const intents = new Map(existingIntents.map(intent => [intent.id, structuredClone(intent)]));
  const outcomes = new Map(existingOutcomes.map(outcome => [outcome.actionId, structuredClone(outcome)]));
  const submissions = new Map(existingSubmissions.map(marker => [marker.actionId, structuredClone(marker)]));
  return {
    slots, jobs, intents, outcomes, submissions,
    async listPostSlots(localDate) { return [...slots.values()].filter(slot => slot.localDate === localDate); },
    async upsertPostSlot(slot) {
      const existing = slots.get(slot.key);
      if (existing) return structuredClone(existing);
      slots.set(slot.key, structuredClone(slot));
      return structuredClone(slot);
    },
    async getJob(id) { return jobs.has(id) ? structuredClone(jobs.get(id)) : null; },
    async getPublicActionIntent(id) { return intents.has(id) ? structuredClone(intents.get(id)) : null; },
    async getPublicActionSubmission(id) { return submissions.has(id) ? structuredClone(submissions.get(id)) : null; },
    async listRecoverableHeldJobs(limit = 50) {
      return [...jobs.values()].filter(job =>
        job.state === 'held' && job.reason === 'ai-post-writing-quality-rejected'
      ).slice(0, limit).map(job => structuredClone(job));
    },
    async getPublicOutcome(id) { return outcomes.has(id) ? structuredClone(outcomes.get(id)) : null; },
    async saveJob(job) { jobs.set(job.id, structuredClone(job)); return structuredClone(job); },
    async updateJob(job) {
      if (!jobs.has(job.id)) return false;
      jobs.set(job.id, structuredClone(job));
      if (job.payload?.postSlotKey && slots.has(job.payload.postSlotKey)) {
        slots.set(job.payload.postSlotKey, {
          ...slots.get(job.payload.postSlotKey), state: job.state
        });
      }
      return true;
    },
    async updatePostSlot(slot) { if (!slots.has(slot.key)) return false; slots.set(slot.key, structuredClone(slot)); return true; }
  };
}

test('launching after the last post slot does not publish the earlier slots as catch-up posts', async () => {
  const repository = createRepository();
  const result = await ensureDailyPostJobs({ repository, at: '2026-12-08T22:00:00.000Z', liveStartedAt: '2026-12-08T21:13:00.000Z' });
  assert.deepEqual(result, { localDate: '2026-12-08', slotsChecked: 5, jobsCreated: 0 });
  assert.equal(repository.slots.size, 5);
  assert.equal(repository.jobs.size, 5);
  assert.ok([...repository.jobs.values()].every(job => job.state === 'failed' && job.reason === 'slot-before-live-launch'));
});

test('a slot that is due after launch remains queued for its scheduled time', async () => {
  const repository = createRepository();
  const result = await ensureDailyPostJobs({ repository, at: '2026-12-09T08:30:00.000Z', liveStartedAt: '2026-12-08T21:13:00.000Z' });
  assert.deepEqual(result, { localDate: '2026-12-09', slotsChecked: 5, jobsCreated: 5 });
  const jobs = [...repository.jobs.values()];
  assert.equal(jobs.length, 5);
  assert.ok(jobs.every(job => job.state === 'queued'));
  assert.ok(jobs.some(job => job.scheduledAt === '2026-12-09T09:00:00.000Z'));
});

test('a missed slot after launch remains queued and can be recovered', async () => {
  const repository = createRepository();
  const result = await ensureDailyPostJobs({ repository, at: '2026-12-08T12:10:00.000Z', liveStartedAt: '2026-12-08T08:00:00.000Z' });
  assert.deepEqual(result, { localDate: '2026-12-08', slotsChecked: 5, jobsCreated: 5 });
  const nine = repository.jobs.get('scheduled-post:2026-12-08:participation');
  assert.equal(nine.state, 'queued');
  assert.equal(nine.scheduledAt, '2026-12-08T09:00:00.000Z');
});



test('an exact prepared scheduled post with no start or receipt is safely requeued using its original intent', async () => {
  const localDate = '2026-12-27';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'participation');
  const jobId = 'scheduled-post:' + slot.key;
  const existingJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'held', reason: 'public-action-intent-conflict', kind: 'post',
    sourceId: slot.key, payload: { text: 'The prepared post body.', postSlotKey: slot.key },
    scheduledAt: slot.scheduledAtUtc, createdAt: '2026-12-27T09:16:00.000Z'
  });
  const savedIntent = {
    id: jobId, idempotencyKey: existingJob.idempotencyKey, kind: 'post',
    sourceId: slot.key, payload: existingJob.payload, createdAt: '2026-12-27T09:16:01.000Z'
  };
  const marker = {
    actionId: jobId, jobId, idempotencyKey: existingJob.idempotencyKey,
    state: 'prepared', startedAt: null, receipt: null, usageReservationId: null
  };
  const repository = createRepository({
    existingSlots: [{ ...slot, state: 'held' }],
    existingJobs: [existingJob],
    existingIntents: [savedIntent],
    existingSubmissions: [marker]
  });

  await ensureDailyPostJobs({
    repository, at: '2026-12-27T12:30:00.000Z',
    liveStartedAt: '2026-12-27T00:00:00.000Z'
  });

  const recovered = repository.jobs.get(jobId);
  assert.equal(recovered.state, 'running');
  assert.equal(recovered.reason, 'prepared-action-not-started-retry');
  assert.equal(recovered.idempotencyKey, existingJob.idempotencyKey);
  assert.deepEqual(repository.intents.get(jobId), savedIntent,
    'the exact saved intent is reused; no replacement intent is created');
  assert.equal(repository.slots.get(slot.key).state, 'running',
    'the pending-submission selector must see the prepared marker on the next step');
  assert.equal(repository.submissions.get(jobId).state, 'prepared');
  assert.equal(repository.submissions.get(jobId).startedAt, null);
});

test('a queued prepared post is promoted to running so the durable submission selector can claim it', async () => {
  const localDate = '2026-12-27';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'provocative-opinion');
  const jobId = 'scheduled-post:' + slot.key;
  const job = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'queued', reason: 'prepared-action-not-started-retry', kind: 'post',
    sourceId: slot.key, payload: { postSlotKey: slot.key, text: 'The same prepared post.' },
    scheduledAt: slot.scheduledAtUtc, createdAt: '2026-12-27T12:16:00.000Z'
  });
  const savedIntent = {
    id: jobId, idempotencyKey: job.idempotencyKey, kind: 'post',
    sourceId: slot.key, payload: job.payload, createdAt: job.createdAt
  };
  const repository = createRepository({
    existingSlots: [{ ...slot, state: 'queued' }],
    existingJobs: [job],
    existingIntents: [savedIntent],
    existingSubmissions: [{
      actionId: jobId, jobId, idempotencyKey: job.idempotencyKey,
      state: 'prepared', startedAt: null, receipt: null, usageReservationId: null
    }]
  });

  await ensureDailyPostJobs({
    repository, at: '2026-12-27T12:45:00.000Z',
    liveStartedAt: '2026-12-27T00:00:00.000Z'
  });

  assert.equal(repository.jobs.get(jobId).state, 'running');
  assert.equal(repository.slots.get(slot.key).state, 'running');
});


test('an already-running prepared post stays in the submission selector instead of becoming held', async () => {
  const localDate = '2026-12-27';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'provocative-opinion');
  const jobId = 'scheduled-post:' + slot.key;
  const existingJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'running', reason: 'intent-saved; awaiting public result', kind: 'post',
    sourceId: slot.key, payload: { text: 'The prepared 12:00 post.', postSlotKey: slot.key },
    scheduledAt: slot.scheduledAtUtc, createdAt: '2026-12-27T12:16:00.000Z'
  });
  const savedIntent = {
    id: jobId, idempotencyKey: existingJob.idempotencyKey, kind: 'post',
    sourceId: slot.key, payload: existingJob.payload, createdAt: '2026-12-27T12:16:01.000Z'
  };
  const marker = {
    actionId: jobId, jobId, idempotencyKey: existingJob.idempotencyKey,
    state: 'prepared', startedAt: null, receipt: null, receiptSavedAt: null,
    resolutionState: null, completedAt: null, usageReservationId: null
  };
  const repository = createRepository({
    existingSlots: [{ ...slot, state: 'running' }],
    existingJobs: [existingJob],
    existingIntents: [savedIntent],
    existingSubmissions: [marker]
  });

  await ensureDailyPostJobs({
    repository, at: '2026-12-27T12:30:00.000Z',
    liveStartedAt: '2026-12-27T00:00:00.000Z'
  });

  assert.equal(repository.jobs.get(jobId).state, 'running');
  assert.equal(repository.jobs.get(jobId).reason, 'intent-saved; awaiting public result');
  assert.equal(repository.slots.get(slot.key).state, 'running');
  assert.deepEqual(repository.intents.get(jobId), savedIntent);
});

test('a started public-action marker is never requeued by scheduled-post recovery', async () => {
  const localDate = '2026-12-27';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'participation');
  const jobId = 'scheduled-post:' + slot.key;
  const existingJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'held', reason: 'public-action-intent-conflict', kind: 'post',
    sourceId: slot.key, payload: { text: 'A possibly sent post.', postSlotKey: slot.key },
    scheduledAt: slot.scheduledAtUtc, createdAt: '2026-12-27T09:16:00.000Z'
  });
  const savedIntent = {
    id: jobId, idempotencyKey: existingJob.idempotencyKey, kind: 'post',
    sourceId: slot.key, payload: existingJob.payload, createdAt: '2026-12-27T09:16:01.000Z'
  };
  const marker = {
    actionId: jobId, jobId, idempotencyKey: existingJob.idempotencyKey,
    state: 'started', startedAt: '2026-12-27T09:16:02.000Z', receipt: null, usageReservationId: null
  };
  const repository = createRepository({
    existingSlots: [{ ...slot, state: 'held' }],
    existingJobs: [existingJob],
    existingIntents: [savedIntent],
    existingSubmissions: [marker]
  });

  await ensureDailyPostJobs({
    repository, at: '2026-12-27T12:30:00.000Z',
    liveStartedAt: '2026-12-27T00:00:00.000Z'
  });

  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.jobs.get(jobId).reason, 'public-action-intent-conflict');
  assert.equal(repository.slots.get(slot.key).state, 'held');
});

test('an uncertain accepted scheduled post is held for readback and never requeued from its queued slot', async () => {
  const localDate = '2026-12-13';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'everyday-verdict');
  const jobId = 'scheduled-post:' + slot.key;
  const payload = { text: 'The exact original 18:00 post text.' };
  const existingJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'queued', reason: 'scheduled-original-post', kind: 'post',
    sourceId: slot.key, payload, scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-13T18:16:00.000Z'
  });
  const repository = createRepository({
    existingSlots: [slot], existingJobs: [existingJob],
    existingIntents: [{
      id: jobId, idempotencyKey: existingJob.idempotencyKey,
      kind: 'post', sourceId: slot.key, payload, createdAt: existingJob.createdAt
    }],
    existingOutcomes: [{
      actionId: jobId, idempotencyKey: existingJob.idempotencyKey,
      transportOutcome: 'accepted',
      submissionEvidence: { remoteId: 'uncertain-18-00-post-id' },
      publicReadback: 'not-visible',
      resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed' }
    }]
  });

  await ensureDailyPostJobs({
    repository, at: '2026-12-13T18:45:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.jobs.get(jobId).reason, 'public-action-intent-conflict');
  assert.equal(repository.jobs.get(jobId).nextAttemptAt, null);
  assert.equal(repository.slots.get(slot.key).state, 'held');

  await ensureDailyPostJobs({
    repository, at: '2026-12-13T19:00:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.jobs.get(jobId).reason, 'public-action-intent-conflict');
  assert.equal(repository.slots.get(slot.key).state, 'held');
  assert.equal(repository.jobs.size, 5);
});


test('current-day held posts are recovered before older held backlog even when the repository returns oldest first', async () => {
  const localDate = '2026-12-23';
  const previousDate = '2026-12-22';
  const oldSlot = createDailyPostSlots(previousDate).find(item => item.name === 'participation');
  const todaySlot = createDailyPostSlots(localDate).find(item => item.name === 'participation');
  const makeHeld = slot => createJob({
    id: 'scheduled-post:' + slot.key, idempotencyKey: 'post-slot:' + slot.key,
    priority: 1, state: 'held', reason: 'ai-post-writing-quality-rejected',
    kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key,
      postDraftRecoveryVersion: 'gpt-oss-low-reasoning-v3-2026-12-18',
      postDraftAttemptCount: 1, postSlotRecoveryAttemptCount: 0 },
    scheduledAt: slot.scheduledAtUtc, createdAt: slot.scheduledAtUtc
  });
  const todaySlots = createDailyPostSlots(localDate).map(slot =>
    slot.key === todaySlot.key ? { ...slot, state: 'held' } : slot);
  const repository = createRepository({
    existingSlots: [{ ...oldSlot, state: 'held' }, ...todaySlots],
    // Deliberately oldest-first, matching the live D1 query.
    existingJobs: [makeHeld(oldSlot), makeHeld(todaySlot)]
  });
  await ensureDailyPostJobs({
    repository, at: '2026-12-23T12:45:00.000Z',
    liveStartedAt: '2026-12-23T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get('scheduled-post:' + todaySlot.key).state, 'queued');
  assert.equal(repository.jobs.get('scheduled-post:' + todaySlot.key).reason, 'post-draft-recovery-version-updated');
  assert.equal(repository.jobs.get('scheduled-post:' + todaySlot.key).priority, 3,
    'recovery must not pre-empt current scheduled posts, comments or notification replies');
  assert.equal(repository.jobs.get('scheduled-post:' + oldSlot.key).state, 'held');
});

test('a quality-rejected post older than the next-day 24-hour recovery window is not requeued', async () => {
  const oldDate = '2026-12-21';
  const oldSlot = createDailyPostSlots(oldDate).find(item => item.name === 'participation');
  const oldJob = createJob({
    id: 'scheduled-post:' + oldSlot.key, idempotencyKey: 'post-slot:' + oldSlot.key,
    priority: 1, state: 'held', reason: 'ai-post-writing-quality-rejected',
    kind: 'post', sourceId: oldSlot.key,
    payload: { postSlotName: oldSlot.name, postSlotKey: oldSlot.key,
      postDraftRecoveryVersion: 'gpt-oss-low-reasoning-v3-2026-12-18',
      postDraftAttemptCount: 1, postSlotRecoveryAttemptCount: 0 },
    scheduledAt: oldSlot.scheduledAtUtc, createdAt: oldSlot.scheduledAtUtc
  });
  const repository = createRepository({
    existingSlots: [{ ...oldSlot, state: 'held' }],
    existingJobs: [oldJob]
  });
  await ensureDailyPostJobs({
    repository, at: '2026-12-23T12:45:00.000Z',
    liveStartedAt: '2026-12-23T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(oldJob.id).state, 'held');
  assert.equal(repository.jobs.get(oldJob.id).reason, 'ai-post-writing-quality-rejected');
});

test('a quality-rejected missed post is recovered once after a new writing version with no public intent', async () => {
  const localDate = '2026-12-18';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'mischief-humour');
  const jobId = 'scheduled-post:' + slot.key;
  const oldJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'held', reason: 'ai-post-writing-quality-rejected', kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name, postSlotKey: slot.key,
      postDraftRecoveryVersion: 'gpt-oss-low-reasoning-v2-2026-12-17',
      postDraftAttemptCount: 2, postDraftQaFeedback: { errors: ['editorial-wit-and-edge-below-minimum'] },
      postSlotRecoveryAttemptCount: 0, postSlotRecoveryPending: false
    },
    scheduledAt: slot.scheduledAtUtc, createdAt: '2026-12-18T00:15:00.000Z'
  });
  const repository = createRepository({
    existingSlots: [{ ...slot, state: 'held' }],
    existingJobs: [oldJob]
  });
  await ensureDailyPostJobs({
    repository, at: '2026-12-19T00:15:00.000Z',
    liveStartedAt: '2026-12-18T00:00:00.000Z'
  });
  const recovered = repository.jobs.get(jobId);
  assert.equal(recovered.state, 'queued');
  assert.equal(recovered.reason, 'post-draft-recovery-version-updated');
  assert.equal(recovered.idempotencyKey, oldJob.idempotencyKey);
  assert.equal(recovered.payload.postDraftRecoveryVersion, POST_DRAFT_RECOVERY_VERSION);
  assert.equal(recovered.payload.postDraftAttemptCount, 0);
  assert.deepEqual(recovered.payload.postDraftQaFeedback, oldJob.payload.postDraftQaFeedback, 'the recovery keeps the prior editorial rejection lessons');
  assert.equal(recovered.payload.postSlotRecoveryPending, true);
  assert.equal(recovered.payload.postSlotRecoveryAttemptCount, 1);
  assert.equal(recovered.priority, 2, "a previous-day recovery must not outrank today's due posts");
  assert.equal(repository.slots.get(slot.key).state, 'queued');
  await ensureDailyPostJobs({
    repository, at: '2026-12-19T00:30:00.000Z',
    liveStartedAt: '2026-12-18T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'queued');
  assert.equal(repository.jobs.size, 6);
});


test('a quality-rejected missed post with an exhausted recovery count stays held after a new writing version', async () => {
  const localDate = '2026-12-18';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'mischief-humour');
  const jobId = 'scheduled-post:' + slot.key;
  const oldJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'held', reason: 'ai-post-writing-quality-rejected', kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name,
      postSlotKey: slot.key,
      postDraftRecoveryVersion: 'gpt-oss-low-reasoning-v2-2026-12-17',
      postDraftAttemptCount: 2,
      postSlotRecoveryAttemptCount: 1,
      postSlotRecoveryPending: false
    },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-18T00:15:00.000Z'
  });
  const repository = createRepository({
    existingSlots: [{ ...slot, state: 'held' }],
    existingJobs: [oldJob]
  });

  await ensureDailyPostJobs({
    repository,
    at: '2026-12-19T00:15:00.000Z',
    liveStartedAt: '2026-12-18T00:00:00.000Z'
  });

  const saved = repository.jobs.get(jobId);
  assert.equal(saved.state, 'held');
  assert.equal(saved.reason, 'ai-post-writing-quality-rejected');
  assert.equal(saved.payload.postDraftRecoveryVersion, 'gpt-oss-low-reasoning-v2-2026-12-17');
  assert.equal(saved.payload.postSlotRecoveryAttemptCount, 1);
  assert.equal(repository.slots.get(slot.key).state, 'held');
});

test('a quality-rejected post with any saved public intent is never reopened by a writing-version change', async () => {
  const localDate = '2026-12-18';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'mischief-humour');
  const jobId = 'scheduled-post:' + slot.key;
  const oldJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'held', reason: 'ai-post-writing-quality-rejected', kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key,
      postDraftRecoveryVersion: 'gpt-oss-low-reasoning-v2-2026-12-17' },
    scheduledAt: slot.scheduledAtUtc, createdAt: '2026-12-18T00:15:00.000Z'
  });
  const repository = createRepository({
    existingSlots: [{ ...slot, state: 'held' }],
    existingJobs: [oldJob],
    existingIntents: [{ id: jobId, idempotencyKey: oldJob.idempotencyKey,
      kind: 'post', sourceId: slot.key, payload: { text: 'already submitted' },
      createdAt: oldJob.createdAt }]
  });
  await ensureDailyPostJobs({
    repository, at: '2026-12-19T00:15:00.000Z',
    liveStartedAt: '2026-12-18T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.slots.get(slot.key).state, 'held');
});

test('a visible but unverified post remains held and cannot be mistaken for a completed slot', async () => {
  const localDate = '2026-12-14';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'provocative-opinion');
  const jobId = 'scheduled-post:' + slot.key;
  const payload = { text: 'Visible but still pending verification.' };
  const existingJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'completed', reason: 'public-readback-confirmed-verification-pending', kind: 'post',
    sourceId: slot.key, payload, scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-14T12:16:00.000Z'
  });
  const repository = createRepository({
    existingSlots: [slot], existingJobs: [existingJob],
    existingIntents: [{
      id: jobId, idempotencyKey: existingJob.idempotencyKey,
      kind: 'post', sourceId: slot.key, payload, createdAt: existingJob.createdAt
    }],
    existingOutcomes: [{
      actionId: jobId, idempotencyKey: existingJob.idempotencyKey,
      transportOutcome: 'accepted', publicReadback: 'visible-unverified',
      submissionEvidence: { remoteId: 'pending-post-id', verificationRequired: true,
        verificationStatus: 'quarantined', verified: false },
      resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed-verification-pending' }
    }]
  });
  await ensureDailyPostJobs({
    repository, at: '2026-12-14T12:45:00.000Z',
    liveStartedAt: '2026-12-14T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.slots.get(slot.key).state, 'held');
  assert.equal(repository.jobs.size, 5);
});

test('an already-visible saved post completes its queued job instead of submitting again', async () => {
  const localDate = '2026-12-13';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'everyday-verdict');
  const jobId = 'scheduled-post:' + slot.key;
  const payload = { text: 'The exact original visible post text.' };
  const existingJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'queued', reason: 'scheduled-original-post', kind: 'post',
    sourceId: slot.key, payload, scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-13T18:16:00.000Z'
  });
  const repository = createRepository({
    existingSlots: [slot], existingJobs: [existingJob],
    existingIntents: [{
      id: jobId, idempotencyKey: existingJob.idempotencyKey,
      kind: 'post', sourceId: slot.key, payload, createdAt: existingJob.createdAt
    }],
    existingOutcomes: [{
      actionId: jobId, idempotencyKey: existingJob.idempotencyKey,
      transportOutcome: 'accepted', publicReadback: 'visible',
      submissionEvidence: { remoteId: 'already-visible-post-id' },
      resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
    }]
  });

  await ensureDailyPostJobs({
    repository, at: '2026-12-13T19:00:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'completed');
  assert.equal(repository.jobs.get(jobId).reason, 'scheduled-post-already-confirmed');
  assert.equal(repository.slots.get(slot.key).state, 'completed');
  await ensureDailyPostJobs({
    repository, at: '2026-12-13T19:15:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'completed');
  assert.equal(repository.slots.get(slot.key).state, 'completed');
  assert.equal(repository.jobs.size, 5);
});


test('a saved outcome explicitly proving no submission may be queued for its safe retry', async () => {
  const localDate = '2026-12-13';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'everyday-verdict');
  const jobId = 'scheduled-post:' + slot.key;
  const payload = { text: 'The exact post that was confirmed not sent.' };
  const existingJob = createJob({
    id: jobId,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'held',
    reason: 'public-readback-not-confirmed',
    nextAttemptAt: '2026-12-13T18:30:00.000Z',
    kind: 'post',
    sourceId: slot.key,
    payload,
    scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-13T18:16:00.000Z'
  });
  const repository = createRepository({
    existingSlots: [slot],
    existingJobs: [existingJob],
    existingIntents: [{
      id: jobId,
      idempotencyKey: existingJob.idempotencyKey,
      kind: 'post',
      sourceId: slot.key,
      payload,
      createdAt: existingJob.createdAt
    }],
    existingOutcomes: [{
      actionId: jobId,
      idempotencyKey: existingJob.idempotencyKey,
      transportOutcome: 'not-sent',
      publicReadback: 'not-visible',
      resolution: { state: 'not-visible', retryable: true, reason: 'submission-not-sent' }
    }]
  });

  await ensureDailyPostJobs({
    repository,
    at: '2026-12-13T19:00:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });

  assert.equal(repository.jobs.get(jobId).state, 'queued', JSON.stringify({ job: repository.jobs.get(jobId), slot: repository.slots.get(slot.key), intent: repository.intents.get(jobId), outcome: repository.outcomes.get(jobId) }));
  assert.equal(repository.jobs.get(jobId).reason, 'confirmed-no-send-retry');
  assert.equal(repository.slots.get(slot.key).state, 'queued');
});


test('a held calendar slot cannot leave a stale queued post job runnable', async () => {
  const localDate = '2026-12-13';
  const slot = {
    ...createDailyPostSlots(localDate).find(item => item.name === 'everyday-verdict'),
    state: 'held'
  };
  const jobId = 'scheduled-post:' + slot.key;
  const queuedJob = createJob({
    id: jobId, idempotencyKey: 'post-slot:' + slot.key, priority: 1,
    state: 'queued', reason: 'scheduled-original-post', kind: 'post',
    sourceId: slot.key, payload: { postSlotKey: slot.key },
    scheduledAt: slot.scheduledAtUtc, createdAt: '2026-12-13T18:16:00.000Z'
  });
  const repository = createRepository({ existingSlots: [slot], existingJobs: [queuedJob] });
  await ensureDailyPostJobs({
    repository, at: '2026-12-13T19:00:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.jobs.get(jobId).reason, 'post-slot-not-runnable');
  assert.equal(repository.jobs.get(jobId).nextAttemptAt, null);
});


test('a saved scheduled-post intent protects its calendar slot even if the job row is missing', async () => {
  const localDate = '2026-12-13';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'everyday-verdict');
  const jobId = 'scheduled-post:' + slot.key;
  const repository = createRepository({
    existingSlots: [slot],
    existingIntents: [{
      id: jobId, idempotencyKey: 'post-slot:' + slot.key,
      kind: 'post', sourceId: slot.key,
      payload: { text: 'Previously submitted exact text.' },
      createdAt: '2026-12-13T18:16:00.000Z'
    }]
  });
  await ensureDailyPostJobs({
    repository, at: '2026-12-13T19:00:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(repository.slots.get(slot.key).state, 'held');
  assert.equal(repository.jobs.has(jobId), false,
    'a durable submission intent must not be replaced by a newly queued scheduled post');
  assert.equal(repository.jobs.size, 4);
});


test('held 09:00 post reconciles its stale calendar row without reopening the slot', async () => {
  const localDate = '2026-12-16';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'participation');
  const jobId = 'scheduled-post:' + slot.key;
  const heldJob = createJob({
    id: jobId,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'held',
    reason: 'scheduled-post-slot-expired',
    nextAttemptAt: null,
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key, postDraftTechnicalRetryCount: 1, postSlotRecoveryAttemptCount: 0 },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-16T09:00:00.000Z'
  });
  const repository = createRepository({ existingSlots: [slot], existingJobs: [heldJob] });
  await ensureDailyPostJobs({ repository, at: '2026-12-16T12:15:00.000Z', liveStartedAt: '2026-12-16T00:45:00.000Z' });
  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.jobs.get(jobId).reason, 'scheduled-post-slot-expired');
  assert.equal(repository.jobs.get(jobId).payload.postDraftTechnicalRetryCount, 1);
  assert.equal(repository.jobs.get(jobId).payload.postSlotRecoveryAttemptCount, 0);
  assert.equal(repository.slots.get(slot.key).state, 'held');
  assert.equal(repository.jobs.get('scheduled-post:2026-12-16:provocative-opinion').state, 'queued');
  assert.equal(repository.jobs.size, 5);
});
