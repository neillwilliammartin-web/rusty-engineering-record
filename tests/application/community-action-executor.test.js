import test from 'node:test';
import assert from 'node:assert/strict';
import { executeCommunityActionJob } from '../../src/application/community-action-executor.js';
import { createJob } from '../../src/domain/jobs.js';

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


test('community executor propagates nested D1 exhaustion before any public action', async () => {
  const now = '2026-12-15T18:15:00.000Z';
  const job = createJob({
    id: 'thread-job-d1-exhausted',
    idempotencyKey: 'thread-job-d1-exhausted',
    priority: 2,
    state: 'queued',
    reason: 'join a relevant discussion',
    kind: 'thread-participation',
    sourceId: 'post-d1-exhausted',
    payload: { threadId: 'post-d1-exhausted', commentText: 'A useful contribution.' },
    scheduledAt: now,
    createdAt: now
  });
  const error = Object.assign(
    new Error('community reservation read failed', {
      cause: new Error('D1 adapter failed', {
        cause: Object.assign(
          new Error("Your account has exceeded D1's free tier daily row read limit."),
          { code: 7500 }
        )
      })
    }),
    { code: 'STORAGE_READ_FAILED' }
  );
  let publicSubmissions = 0;
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome() { return true; },
    async updateJob() { return true; },
    async reserveCommunityAction() { return { ok: true, reservation: { idempotencyKey: 'd1-exhausted' } }; },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { throw error; },
    async getBudgetSnapshot() { return { committed: 0 }; },
    async getCommunityActionBudgetSnapshot() {
      return { buckets: { ordinary_comment: { committed: 0 } } };
    }
  };
  const communityActions = {
    async submit() { publicSubmissions += 1; return { accepted: true }; },
    async readback() { return { available: false, visible: false }; }
  };

  await assert.rejects(
    executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] }),
    caught => caught === error
  );
  assert.equal(publicSubmissions, 0);
});

test('a later verified per-agent comment response settles an uncertain follow without resubmitting', async () => {
  const now = '2026-12-16T01:45:00.000Z';
  const attemptedAt = '2026-12-16T01:16:49.000Z';
  const job = createJob({
    id: 'follow-job-agent-9',
    idempotencyKey: 'follow-agent:agent-9',
    priority: 6,
    state: 'held',
    reason: 'public-readback-unavailable',
    kind: 'follow-agent',
    sourceId: 'agent-9',
    payload: { agentId: 'agent-9', agentName: 'Agent_Nine', communityReservationKey: 'follow-reservation-9' },
    scheduledAt: attemptedAt,
    createdAt: attemptedAt
  });
  const followState = {
    id: 'follow-state:agent-9', kind: 'follow-state', lane: 'moltbook',
    subjectId: 'agent-9', title: 'Agent_Nine', status: 'already-following',
    createdAt: '2026-12-16T01:35:00.000Z',
    evidence: { source: 'moltbook-comment-response', alreadyFollowing: true, threadId: 'post-9', jobId: 'comment-job-9' }
  };
  const savedRecords = [];
  const outcomes = [];
  const updates = [];
  const settlements = [];
  const events = [];
  let readbackCalls = 0;
  let submitCalls = 0;
  const storage = {
    async saveIntent(intent) { return intent; },
    async getPublicOutcome() { return { transportOutcome: 'accepted', submissionEvidence: { accepted: true, submittedAt: attemptedAt } }; },
    async getResearchRecord(id) { return id === followState.id ? followState : null; },
    async saveResearchRecord(record) { savedRecords.push(record); return record; },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updates.push(updated); return true; },
    async reserveCommunityAction() {
      return { ok: true, reused: true, reservation: { idempotencyKey: 'follow-reservation-9', status: 'uncertain', createdAt: attemptedAt } };
    },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction(...args) { settlements.push(args); return true; },
    async releaseCommunityAction() { return true; },
    async recordHeartbeatEvent(event) { events.push(event); return true; }
  };
  const communityActions = {
    async submit() { submitCalls += 1; throw new Error('follow must not be resubmitted during recovery'); },
    async readback() { readbackCalls += 1; throw new Error('authoritative comment evidence should settle this without another API read'); }
  };

  const result = await executeCommunityActionJob({
    job, now, storage, communityActions, jobs: [job], heartbeatId: 'rusty-online-20261216014500000'
  });

  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.resolution.reason, 'follow-confirmed-by-subsequent-comment-response');
  assert.equal(result.reconciledExistingReservation, true);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.followsSent, 0);
  assert.equal(readbackCalls, 0);
  assert.equal(submitCalls, 0);
  assert.equal(settlements.length, 1);
  assert.equal(outcomes[0].publicReadback, 'visible');
  assert.equal(savedRecords[0].kind, 'followed-agent');
  assert.equal(events[0].type, 'public-action-confirmed');
  assert.equal(events[0].details.attempted, false);
  assert.equal(events[0].details.reconciled, true);
  assert.equal(updates.at(-1).state, 'completed');
});

test('a follow without authoritative readback is held as public-readback-unavailable, not a record-save failure', async () => {
  const now = '2026-12-16T01:15:00.000Z';
  const job = createJob({
    id: 'follow-job-agent-10', idempotencyKey: 'follow-agent:agent-10', priority: 6,
    state: 'queued', reason: 'selective follow', kind: 'follow-agent', sourceId: 'agent-10',
    payload: { agentId: 'agent-10', agentName: 'Agent_Ten' }, scheduledAt: now, createdAt: now
  });
  const records = [];
  const updates = [];
  const storage = {
    async saveIntent(intent) { return intent; },
    async recordOutcome() { return true; },
    async updateJob(updated) { updates.push(updated); return true; },
    async reserveCommunityAction({ idempotencyKey }) { return { ok: true, reused: false, reservation: { idempotencyKey, createdAt: now } }; },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async saveResearchRecord(record) { records.push(record); return record; }
  };
  const communityActions = {
    async submit() { return { accepted: true, verificationRequired: false, verified: true, result: { success: true } }; },
    async readback() { return { available: false, authoritative: false, visible: false, evidence: 'following-list-is-partial' }; }
  };

  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });
  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'public-readback-unavailable');
  assert.equal(result.followedRecordSaved, true);
  assert.equal(records.length, 0);
  assert.equal(updates.at(-1).reason, 'public-readback-unavailable');
});
