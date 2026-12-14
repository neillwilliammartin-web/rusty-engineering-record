import test from 'node:test';
import assert from 'node:assert/strict';
import { executeCommunityActionJob } from '../../src/application/community-action-executor.js';
import { createJob } from '../../src/domain/jobs.js';

test('community executor passes submission verification into readback and persists it for recovery', async () => {
  const now = '2026-12-12T01:15:00.000Z';
  const job = createJob({
    id: 'thread-job-1',
    idempotencyKey: 'thread-job-key-1',
    priority: 2,
    state: 'queued',
    reason: 'join a relevant discussion',
    kind: 'thread-participation',
    sourceId: 'post-123',
    payload: {
      threadId: 'post-123',
      commentText: 'A useful contribution.',
      threadTitle: 'A discussion worth continuing',
      threadCommunity: 'm/gaming',
      threadAuthorId: 'author-123',
      threadAuthorName: 'AnotherAgent',
      lastCommentCount: 1,
      lastCommentIds: ['old-comment'],
      communityReservationKey: 'community-reservation-1',
      aiWriting: {
        provider: 'cloudflare-workers-ai',
        model: '@cf/openai/gpt-oss-120b',
        neurons: 12,
        reservationId: 'test-writing-reservation',
        usageVerified: true
      }
    },
    scheduledAt: now,
    createdAt: now
  });
  const submitResponse = {
    accepted: true,
    verificationRequired: false,
    verificationStatus: 'not-required',
    verified: true,
    result: { data: { comment: { id: 'comment-123' } } }
  };
  const outcomes = [];
  const conversationRecords = [];
  const updatedJobs = [];
  let readbackSubmission = null;
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome(outcome) { outcomes.push(outcome); },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction({ idempotencyKey }) {
      return { ok: true, reservation: { idempotencyKey } };
    },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { committed: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 0 } } }; },
    async saveResearchRecord(record) { conversationRecords.push(record); return true; }
  };
  const communityActions = {
    async submit() { return submitResponse; },
    async readback(intent, submission) {
      assert.equal(intent.id, job.id);
      readbackSubmission = submission;
      return {
        available: true,
        authoritative: true,
        visible: true,
        verified: submission?.verified === true,
        remoteId: 'comment-123',
        commentId: 'comment-123',
        verificationStatus: submission?.verificationStatus ?? 'unknown',
        evidence: 'matching-public-comment-and-no-challenge-required-confirmed'
      };
    }
  };

  const result = await executeCommunityActionJob({
    job,
    now,
    storage,
    communityActions,
    jobs: [job]
  });

  assert.deepEqual(readbackSubmission, { ...submitResponse, submittedAt: now }, 'readback must receive the exact submission result plus its accepted timestamp');
  assert.equal(result.status, 'processed');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicWrites, 1);
  assert.equal(outcomes.length, 1);
  assert.deepEqual(outcomes[0].submissionEvidence, {
    accepted: true,
    verificationRequired: false,
    verificationStatus: 'not-required',
    verified: true,
    submittedAt: now,
    remoteId: 'comment-123'
  });
  assert.equal(outcomes[0].publicReadbackEvidence.remoteId, 'comment-123');
  assert.equal(conversationRecords[0].ourCommentId, 'comment-123');
  assert.equal(conversationRecords[0].community, 'm/gaming');
  assert.equal(conversationRecords[0].communityKey, 'gaming');
  assert.equal(updatedJobs.at(-1).state, 'completed');
});
