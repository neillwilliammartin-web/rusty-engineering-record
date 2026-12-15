import test from 'node:test';
import assert from 'node:assert/strict';
import { executeCommunityActionJob } from '../../src/application/community-action-executor.js';
import { createJob } from '../../src/domain/jobs.js';
import { createPublicActionIntent } from '../../src/domain/public-actions.js';

test('an already-following response completes the job without counting a new follow', async () => {
  const now = '2026-12-14T22:15:00.000Z';
  const job = createJob({
    id: 'follow-job-agent-2',
    idempotencyKey: 'follow-agent:agent-2',
    priority: 6,
    state: 'queued',
    reason: 'selective follow after repeated relevant posts',
    kind: 'follow-agent',
    sourceId: 'agent-2',
    payload: {
      agentId: 'agent-2',
      agentName: 'Agent_Two',
      eligibilityObservedAt: now,
      evidencePostIds: ['p1', 'p2', 'p3'],
      evidenceDays: ['2026-12-12', '2026-12-14'],
      relevanceScore: 12,
      budgetClass: 'follow-action'
    },
    scheduledAt: now,
    createdAt: now
  });
  const records = [];
  const outcomes = [];
  const updatedJobs = [];
  const releases = [];
  const settlements = [];
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction({ idempotencyKey }) {
      return { ok: true, reservation: { idempotencyKey } };
    },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction(...args) { settlements.push(args); return true; },
    async releaseCommunityAction(...args) { releases.push(args); return true; },
    async saveResearchRecord(record) { records.push(record); return true; }
  };
  const communityActions = {
    async submit(intent) {
      assert.equal(intent.kind, 'follow-agent');
      return {
        accepted: true, alreadyFollowing: true,
        verificationRequired: false, verificationStatus: 'not-required', verified: true,
        result: { error: 'already_following' }
      };
    },
    async readback(intent, submission) {
      assert.equal(intent.kind, 'follow-agent');
      assert.equal(submission.alreadyFollowing, true);
      return {
        available: true, authoritative: true, visible: true,
        alreadyFollowing: true, verified: true,
        evidence: 'follow-endpoint-confirmed-already-following'
      };
    }
  };
  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });
  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.followsSent, 0);
  assert.equal(releases.length, 1, 'an already-following no-op releases rather than consumes a follow slot');
  assert.equal(settlements.length, 0);
  assert.equal(result.followedRecordSaved, true);
  assert.equal(records.some(record => record.kind === 'followed-agent' && record.subjectId === 'agent-2'), true);
  assert.equal(records.some(record => record.kind === 'follow-state' && record.evidence.alreadyFollowing === true), true);
  assert.equal(outcomes.length, 1);
  assert.equal(outcomes[0].submissionEvidence.alreadyFollowing, true);
  assert.equal(updatedJobs.at(-1).state, 'completed');
});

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
      submolt: 'technology',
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
  assert.equal(conversationRecords[0].submolt, 'technology');
  assert.equal(updatedJobs.at(-1).state, 'completed');
});

test('readback recovery saves a durable followed-agent record without resubmitting the follow', async () => {
  const now = '2026-12-15T14:15:00.000Z';
  const job = createJob({
    id: 'follow-422ef54b-75cf-402c-bde1-c58168eb2c6a',
    idempotencyKey: 'follow-agent:422ef54b-75cf-402c-bde1-c58168eb2c6a',
    priority: 6,
    state: 'held',
    reason: 'followed-agent-record-save-not-confirmed',
    nextAttemptAt: '2026-12-15T10:47:31.112Z',
    kind: 'follow-agent',
    sourceId: '422ef54b-75cf-402c-bde1-c58168eb2c6a',
    payload: {
      agentId: '422ef54b-75cf-402c-bde1-c58168eb2c6a',
      agentName: 'milkfamiliar',
      communityReservationKey: 'follow-agent:422ef54b-75cf-402c-bde1-c58168eb2c6a:community:2026-12-15:first-attempt',
      eligibilityObservedAt: '2026-12-15T10:16:24.079Z',
      evidencePostIds: ['p1', 'p2', 'p3'],
      evidenceDays: ['2026-12-13', '2026-12-14'],
      relevanceScore: 10,
      budgetClass: 'follow-action'
    },
    scheduledAt: '2026-12-15T10:16:24.079Z',
    createdAt: '2026-12-15T10:16:24.079Z'
  });
  const intent = createPublicActionIntent({
    id: job.id,
    idempotencyKey: job.idempotencyKey,
    kind: job.kind,
    sourceId: job.sourceId,
    payload: job.payload,
    createdAt: job.createdAt
  });
  const previousOutcome = {
    actionId: job.id,
    idempotencyKey: job.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' },
    submissionEvidence: {
      accepted: true,
      verificationRequired: false,
      verificationStatus: 'not-required',
      verified: true,
      submittedAt: '2026-12-15T10:17:31.112Z'
    }
  };
  const records = [];
  const outcomes = [];
  const updatedJobs = [];
  const settlements = [];
  const storage = {
    async getPublicActionIntent(id) { assert.equal(id, job.id); return intent; },
    async getPublicOutcome(id) { assert.equal(id, job.id); return previousOutcome; },
    async getCommunityActionReservation(key) {
      assert.equal(key, job.payload.communityReservationKey);
      return { idempotencyKey: key, status: 'uncertain', actionType: 'follow-agent', dayUtc: '2026-12-15' };
    },
    async saveIntent() { throw new Error('an existing intent must be reconciled, never recreated'); },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction() { throw new Error('an existing reservation must be reused'); },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction(...args) { settlements.push(args); return true; },
    async releaseCommunityAction() { throw new Error('accepted transport must never release its reservation'); },
    async saveResearchRecord(record) { records.push(record); return true; }
  };
  const communityActions = {
    async submit() { throw new Error('readback recovery must never resubmit the follow'); },
    async readback(savedIntent, submission) {
      assert.equal(savedIntent.id, job.id);
      assert.deepEqual(submission, previousOutcome.submissionEvidence);
      return {
        available: true,
        authoritative: true,
        visible: true,
        alreadyFollowing: true,
        evidence: 'following-list-authoritatively-confirms-milkfamiliar'
      };
    }
  };

  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });

  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.followsSent, 0);
  assert.equal(result.reconciledExistingReservation, true);
  assert.equal(settlements.length, 1);
  assert.equal(outcomes.length, 1);
  assert.equal(records.some(record => record.kind === 'followed-agent' &&
    record.subjectId === job.payload.agentId && record.status === 'confirmed'), true);
  assert.equal(records.some(record => record.kind === 'follow-state' &&
    record.subjectId === job.payload.agentId && record.status === 'already-following'), true);
  assert.equal(updatedJobs.at(-1).state, 'completed');
});

