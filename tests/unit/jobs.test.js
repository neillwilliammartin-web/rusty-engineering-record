import test from 'node:test';
import assert from 'node:assert/strict';
import * as jobs from '../../src/domain/jobs.js';

test('creates immutable jobs with stable IDs, priority and optional action details', () => {
  assert.equal(typeof jobs.createJob, 'function');
  const job = jobs.createJob({
    id: 'post-1', idempotencyKey: 'post:slot-1', priority: 1,
    reason: 'scheduled post', kind: 'post', sourceId: 'slot-1',
    payload: { text: 'fresh', tags: ['daily'] },
    scheduledAt: '2026-12-07T09:00:00.000Z'
  });
  assert.equal(job.state, 'queued');
  assert.equal(job.kind, 'post');
  assert.equal(job.sourceId, 'slot-1');
  assert.equal(Object.isFrozen(job), true);
  assert.equal(Object.isFrozen(job.payload.tags), true);
});

test('rejects invalid jobs and duplicate IDs or idempotency keys', () => {
  assert.throws(() => jobs.createJob({ id: '', idempotencyKey: 'k', priority: 1, reason: 'x' }), /id/i);
  assert.throws(() => jobs.createJob({ id: 'j', idempotencyKey: '', priority: 1, reason: 'x' }), /idempotency/i);
  assert.throws(() => jobs.createJob({ id: 'j', idempotencyKey: 'k', priority: 8, reason: 'x' }), /priority/i);
  const registry = jobs.createJobRegistry();
  registry.add(jobs.createJob({ id: 'j1', idempotencyKey: 'same', priority: 1, reason: 'one' }));
  assert.throws(() => registry.add(jobs.createJob({ id: 'j2', idempotencyKey: 'same', priority: 2, reason: 'two' })), /idempotency/i);
  assert.throws(() => registry.add(jobs.createJob({ id: 'j1', idempotencyKey: 'other', priority: 2, reason: 'three' })), /id/i);
});

test('cancels a superseded public job terminally without leaving a retry time', () => {
  const queued = jobs.createJob({
    id: 'notification-superseded-ordinary-comment',
    idempotencyKey: 'notification-superseded-ordinary-comment',
    priority: 2,
    reason: 'ordinary comment queued before notification reply'
  });
  const running = jobs.transitionJob(queued, 'running');
  const cancelled = jobs.transitionJob(running, 'cancelled', {
    reason: 'source-handled-by-notification-lane'
  });
  assert.equal(cancelled.state, 'cancelled');
  assert.equal(cancelled.reason, 'source-handled-by-notification-lane');
  assert.equal(cancelled.nextAttemptAt, null);
  assert.throws(() => jobs.transitionJob(cancelled, 'queued'), /transition/i);
});

test('allows safe state transitions and rejects completed-job retries', () => {
  assert.equal(typeof jobs.transitionJob, 'function');
  const queued = jobs.createJob({ id: 'j', idempotencyKey: 'k', priority: 1, reason: 'queued' });
  const running = jobs.transitionJob(queued, 'running');
  const completed = jobs.transitionJob(running, 'completed');
  assert.equal(completed.state, 'completed');
  assert.throws(() => jobs.transitionJob(queued, 'completed'), /transition/i);
  assert.throws(() => jobs.transitionJob(queued, 'completed', { reason: 'manual-completion' }), /transition/i);
  const readbackCompleted = jobs.transitionJob(queued, 'completed', { reason: 'public-readback-already-confirmed' });
  assert.equal(readbackCompleted.state, 'completed');
  const held = jobs.transitionJob(queued, 'held', { reason: 'temporary-draft-hold' });
  const scheduled = jobs.transitionJob(held, 'deferred', { reason: 'retry-scheduled' });
  assert.equal(scheduled.state, 'deferred');
  const deferred = jobs.transitionJob(queued, 'deferred', { reason: 'readback-wait' });
  const recovered = jobs.transitionJob(deferred, 'completed', { reason: 'public-readback-confirmed-during-recovery' });
  assert.equal(recovered.state, 'completed');
  assert.throws(() => jobs.transitionJob(completed, 'queued'), /transition/i);
});
