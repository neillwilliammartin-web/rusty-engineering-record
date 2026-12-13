import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDailyPostJobs } from '../../src/application/post-scheduling.js';
import { createJob } from '../../src/domain/jobs.js';
import { createJob } from '../../src/domain/jobs.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createJob } from '../../src/domain/jobs.js';

function createRepository({ existingSlots = [], existingJobs = [], intents = [], outcomes = [] } = {}) {
  const slots = new Map(existingSlots.map(slot => [slot.key, structuredClone(slot)]));
  const jobs = new Map(existingJobs.map(job => [job.id, structuredClone(job)]));
  const savedIntents = new Map(intents.map(item => [item.id, structuredClone(item)]));
  const savedOutcomes = new Map(outcomes.map(item => [item.actionId, structuredClone(item)]));
  const intents = new Map(existingIntents.map(intent => [intent.id, structuredClone(intent)]));
  const outcomes = new Map(existingOutcomes.map(outcome => [outcome.actionId, structuredClone(outcome)]));
  const savedIntents = new Map(intents.map(item => [item.id, structuredClone(item)]));
  const savedOutcomes = new Map(outcomes.map(item => [item.actionId, structuredClone(item)]));
  return {
    slots, jobs, intents, outcomes,
    async listPostSlots(localDate) { return [...slots.values()].filter(slot => slot.localDate === localDate); },
    async upsertPostSlot(slot) {
      const existing = slots.get(slot.key);
      if (existing) return structuredClone(existing);
      slots.set(slot.key, structuredClone(slot));
      return structuredClone(slot);
    },
    async getJob(id) { return jobs.has(id) ? structuredClone(jobs.get(id)) : null; },
    async getPublicActionIntent(id) { return savedIntents.has(id) ? structuredClone(savedIntents.get(id)) : null; },
    async getPublicOutcome(id) { return savedOutcomes.has(id) ? structuredClone(savedOutcomes.get(id)) : null; },
    async getPublicActionIntent(id) { return intents.has(id) ? structuredClone(intents.get(id)) : null; },
    async getPublicOutcome(id) { return outcomes.has(id) ? structuredClone(outcomes.get(id)) : null; },
    async getPublicActionIntent(id) { return savedIntents.has(id) ? structuredClone(savedIntents.get(id)) : null; },
    async getPublicOutcome(id) { return savedOutcomes.has(id) ? structuredClone(savedOutcomes.get(id)) : null; },
    async saveJob(job) { jobs.set(job.id, structuredClone(job)); return structuredClone(job); },
    async updateJob(job) { if (!jobs.has(job.id)) return false; jobs.set(job.id, structuredClone(job)); return true; },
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


test('an accepted uncertain scheduled post is parked for readback and never requeued for submission', async () => {
  const key = '2026-12-13:everyday-verdict';
  const id = 'scheduled-post:' + key;
  const slot = {
    key, localDate: '2026-12-13', name: 'everyday-verdict',
    localTime: '18:00', theme: 'everyday Rusty verdict',
    scheduledAtUtc: '2026-12-13T18:00:00.000Z', state: 'queued'
  };
  const job = createJob({
    id, idempotencyKey: 'post-slot:' + key, priority: 1,
    state: 'queued', reason: 'scheduled-original-post', kind: 'post',
    sourceId: key, payload: { postSlotName: slot.theme, postSlotKey: key },
    scheduledAt: slot.scheduledAtUtc, createdAt: '2026-12-13T17:00:00.000Z'
  });
  const repository = createRepository({
    existingSlots: [slot],
    existingJobs: [job],
    intents: [{ id, idempotencyKey: job.idempotencyKey, kind: 'post' }],
    outcomes: [{
      actionId: id, transportOutcome: 'accepted',
      resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed' }
    }]
  });

  const result = await ensureDailyPostJobs({
    repository,
    at: '2026-12-13T18:15:00.000Z',
    liveStartedAt: '2026-12-13T18:00:00.000Z'
  });

  assert.equal(result.jobsCreated, 1, 'only the later 21:00 slot should be newly queued');
  assert.equal(repository.jobs.get(id).state, 'held');
  assert.equal(repository.jobs.get(id).reason, 'public-action-intent-conflict');
  assert.equal(repository.jobs.get(id).nextAttemptAt, null);
});


test('an uncertain accepted scheduled post is held for readback and never requeued from its queued slot', async () => {
  const localDate = '2026-12-13';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'everyday-verdict');
  const jobId = 'scheduled-post:' + slot.key;
  const payload = { text: 'The exact original 18:00 post text.' };
  const existingJob = createJob({
    id: jobId,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'queued',
    reason: 'scheduled-original-post',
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
      transportOutcome: 'accepted',
      submissionEvidence: { remoteId: 'uncertain-18-00-post-id' },
      publicReadback: 'not-visible',
      resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed' }
    }]
  });

  await ensureDailyPostJobs({
    repository,
    at: '2026-12-13T18:45:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });

  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.jobs.get(jobId).reason, 'public-action-intent-conflict');
  assert.equal(repository.jobs.get(jobId).nextAttemptAt, null);
  assert.equal(repository.slots.get(slot.key).state, 'held',
    'the calendar slot itself must be held so it cannot be recreated as fresh work');

  await ensureDailyPostJobs({
    repository,
    at: '2026-12-13T19:00:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });

  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.jobs.get(jobId).reason, 'public-action-intent-conflict');
  assert.equal(repository.slots.get(slot.key).state, 'held');
  assert.equal(repository.jobs.size, 5, 'the existing uncertain job is not duplicated');
});


test('an already-visible saved post completes its queued job instead of submitting again', async () => {
  const localDate = '2026-12-13';
  const slot = createDailyPostSlots(localDate).find(item => item.name === 'everyday-verdict');
  const jobId = 'scheduled-post:' + slot.key;
  const payload = { text: 'The exact original visible post text.' };
  const existingJob = createJob({
    id: jobId,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'queued',
    reason: 'scheduled-original-post',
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
      transportOutcome: 'accepted',
      publicReadback: 'visible',
      submissionEvidence: { remoteId: 'already-visible-post-id' },
      resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
    }]
  });

  await ensureDailyPostJobs({
    repository,
    at: '2026-12-13T19:00:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });

  assert.equal(repository.jobs.get(jobId).state, 'completed');
  assert.equal(repository.jobs.get(jobId).reason, 'scheduled-post-already-confirmed');
  assert.equal(repository.slots.get(slot.key).state, 'completed');
  await ensureDailyPostJobs({
    repository,
    at: '2026-12-13T19:15:00.000Z',
    liveStartedAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(repository.jobs.get(jobId).state, 'completed');
  assert.equal(repository.slots.get(slot.key).state, 'completed');
  assert.equal(repository.jobs.size, 5);
});
