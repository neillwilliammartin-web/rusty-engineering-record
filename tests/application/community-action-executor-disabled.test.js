import test from 'node:test';
import assert from 'node:assert/strict';
import { createJob } from '../../src/domain/jobs.js';
import { executeCommunityActionJob } from '../../src/application/community-action-executor.js';

const validCommentEditorialReview = { passed: true, tier: 'bronze', total: 6, scores: { originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 } };

test('disabled community action is a no-send and does not count as a public write', async () => {
  const released = [];
  const outcomes = [];
  let submitCalls = 0;
  let readbackCalls = 0;
  const now = '2026-12-10T20:00:00.000Z';
  const job = createJob({
    id: 'isolated-disabled-action',
    idempotencyKey: 'isolated-disabled-action-key',
    priority: 1,
    state: 'queued',
    reason: 'isolated regression test',
    kind: 'thread-participation',
    sourceId: 'isolated-thread',
    payload: { threadId: 'isolated-thread', commentText: 'A useful contribution.', commentDraftEditorialReview: validCommentEditorialReview, sourceCreatedAt: '2026-12-10T19:00:00.000Z' },
    createdAt: now,
    scheduledAt: now
  });
  const submissionMarkers = new Map();
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob() { return true; },
    async savePublicActionPreparation(actionId) {
      submissionMarkers.set(actionId, { state: 'prepared' });
      return { status: 'prepared' };
    },
    async beginPublicActionSubmission(actionId) {
      const marker = submissionMarkers.get(actionId);
      if (!marker || marker.state !== 'prepared') return { status: 'conflict' };
      marker.state = 'started';
      return { status: 'started' };
    },
    async savePublicActionSubmissionReceipt(actionId, receipt) {
      const marker = submissionMarkers.get(actionId);
      if (!marker || marker.state !== 'started') return false;
      marker.state = 'receipt-saved';
      marker.receipt = structuredClone(receipt);
      return true;
    },
    async completePublicActionSubmissionReadback(actionId, resolution) {
      const marker = submissionMarkers.get(actionId);
      if (!marker || !['started', 'receipt-saved'].includes(marker.state)) return { status: 'conflict' };
      if (resolution.state === 'uncertain') return { status: 'pending' };
      marker.state = 'readback-saved';
      return { status: 'completed' };
    },
    async reserveCommunityAction({ idempotencyKey }) {
      return { ok: true, reservation: { idempotencyKey, status: 'reserved' } };
    },
    async releaseCommunityAction(idempotencyKey, details) {
      released.push({ idempotencyKey, ...details });
      return true;
    },
    async settleCommunityAction() { throw new Error('must not settle a disabled action as visible'); },
    async markCommunityActionUncertain() { throw new Error('disabled action must not become uncertain'); },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { committed: 0, used: 0, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 0, used: 0, pending: 0, uncertain: 0 } } }; }
  };
  const communityActions = {
    async submit() {
      submitCalls += 1;
      const error = new Error('public actions are disabled');
      error.code = 'PUBLIC_ACTIONS_DISABLED';
      error.notSent = true;
      throw error;
    },
    async readback() {
      readbackCalls += 1;
      throw new Error('readback must be skipped after a known no-send');
    }
  };

  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });

  assert.equal(submitCalls, 1);
  assert.equal(readbackCalls, 0);
  assert.equal(result.transportOutcome, 'disabled');
  assert.equal(result.publicReadback, 'not-visible');
  assert.equal(result.resolution.reason, 'public-actions-disabled');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.ordinaryCommentsSent, 0);
  assert.equal(result.job.state, 'held');
  assert.equal(outcomes.length, 1);
  assert.equal(outcomes[0].transportOutcome, 'disabled');
  assert.equal(released.length, 1);
  assert.equal(released[0].verifiedNotVisible, true);
});
