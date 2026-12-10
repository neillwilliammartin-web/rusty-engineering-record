import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDailyPostJobs } from '../../src/application/post-scheduling.js';

function createRepository({ existingSlots = [], existingJobs = [] } = {}) {
  const slots = new Map(existingSlots.map(slot => [slot.key, structuredClone(slot)]));
  const jobs = new Map(existingJobs.map(job => [job.id, structuredClone(job)]));
  return {
    slots, jobs,
    async listPostSlots(localDate) { return [...slots.values()].filter(slot => slot.localDate === localDate); },
    async upsertPostSlot(slot) {
      const existing = slots.get(slot.key);
      if (existing) return structuredClone(existing);
      slots.set(slot.key, structuredClone(slot));
      return structuredClone(slot);
    },
    async getJob(id) { return jobs.has(id) ? structuredClone(jobs.get(id)) : null; },
    async saveJob(job) { jobs.set(job.id, structuredClone(job)); return structuredClone(job); },
    async updateJob(job) { if (!jobs.has(job.id)) return false; jobs.set(job.id, structuredClone(job)); return true; }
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
