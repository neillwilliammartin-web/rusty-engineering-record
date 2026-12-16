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


test('uncertain follow with unavailable readback stays held without a false local-record failure', async () => {
  const now = '2026-12-16T01:16:49.928Z';
  const job = createJob({
    id: 'follow-job-uncertain-agent',
    idempotencyKey: 'follow-agent:uncertain-agent',
    priority: 6,
    state: 'queued',
    reason: 'selective follow after repeated relevant posts',
    kind: 'follow-agent',
    sourceId: 'uncertain-agent',
    payload: {
      agentId: 'uncertain-agent',
      agentName: 'UncertainAgent',
      eligibilityObservedAt: now,
      evidencePostIds: ['post-1', 'post-2', 'post-3'],
      evidenceDays: ['2026-12-15', '2026-12-16'],
      relevanceScore: 12,
      budgetClass: 'follow-action'
    },
    scheduledAt: now,
    createdAt: now
  });
  const outcomes = [];
  const updatedJobs = [];
  const savedResearchRecords = [];
  const uncertainReservations = [];
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction({ idempotencyKey }) {
      return { ok: true, reservation: { idempotencyKey } };
    },
    async markCommunityActionUncertain(key) { uncertainReservations.push(key); return true; },
    async settleCommunityAction() { throw new Error('uncertain follow must not be settled'); },
    async releaseCommunityAction() { throw new Error('uncertain follow must not be released'); },
    async saveResearchRecord(record) { savedResearchRecords.push(record); return record; }
  };
  const communityActions = {
    async submit() {
      throw Object.assign(new Error('temporary transport failure'), { code: 'TIMEOUT' });
    },
    async readback() {
      return {
        available: false,
        authoritative: false,
        visible: false,
        evidence: 'public-readback-failed'
      };
    }
  };

  const result = await executeCommunityActionJob({
    job, now, storage, communityActions, jobs: [job]
  });

  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.status, 'held');
  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'public-readback-unavailable');
  assert.equal(result.followedRecordSaved, true, 'no success record is required before public confirmation');
  assert.equal(savedResearchRecords.length, 0, 'do not create a followed-agent record without authoritative visibility');
  assert.equal(uncertainReservations.length, 1);
  assert.equal(outcomes.length, 1);
  assert.equal(outcomes[0].resolution.state, 'uncertain');
  assert.equal(result.budgetSaved, true);
  assert.equal(result.outcomeSaved, true);
  assert.equal(result.publicWrites, 1);
  assert.equal(result.followsSent, 1);
  assert.equal(updatedJobs.at(-1).state, 'held');
});


test('accepted and explicitly verified thread comment defers only readback, not the comment queue', async () => {
  const now = '2026-12-16T10:00:00.000Z';
  const job = createJob({
    id: 'notification-reply-accepted-readback-pending',
    idempotencyKey: 'notification-reply-accepted-readback-pending',
    priority: 3,
    state: 'queued',
    reason: 'reply to a notification',
    kind: 'thread-participation',
    sourceId: 'thread-verified-1',
    payload: { threadId: 'thread-verified-1', commentText: 'A useful, verified reply.' },
    scheduledAt: now,
    createdAt: now
  });
  const outcomes = [];
  const updatedJobs = [];
  const uncertainReservations = [];
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction({ idempotencyKey }) { return { ok: true, reservation: { idempotencyKey } }; },
    async markCommunityActionUncertain(key) { uncertainReservations.push(key); return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { committed: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 0 } } }; },
    async settleCommunityAction() { throw new Error('readback-pending writes must not be marked publicly visible'); },
    async releaseCommunityAction() { throw new Error('accepted writes must not be released for resubmission'); },
    async saveResearchRecord() { return true; }
  };
  const communityActions = {
    async submit() {
      return {
        accepted: true,
        verificationRequired: true,
        verificationStatus: 'verified',
        verified: true,
        result: { data: { comment: { id: 'comment-verified-1' } } }
      };
    },
    async readback() {
      return { available: false, authoritative: false, visible: false, evidence: 'public-readback-failed' };
    }
  };

  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });

  assert.equal(result.transportOutcome, 'accepted');
  assert.equal(result.publicReadback, 'unavailable');
  assert.deepEqual(result.resolution, {
    state: 'accepted', retryable: false, reason: 'submission-accepted-and-verified-readback-pending'
  });
  assert.equal(result.status, 'deferred');
  assert.equal(result.job.state, 'deferred');
  assert.equal(result.job.reason, 'submission-accepted-and-verified-readback-pending');
  assert.equal(result.publicWrites, 1);
  assert.equal(uncertainReservations.length, 1, 'retain the idempotency reservation to prevent a duplicate');
  assert.equal(outcomes[0].submissionEvidence.verified, true);
  assert.equal(outcomes[0].publicReadback, 'unavailable');
  assert.equal(updatedJobs.at(-1).state, 'deferred');
});


test('accepted explicitly verified notification reply with unavailable readback is deferred for reconciliation, not held', async () => {
  const now = '2026-12-16T09:45:00.000Z';
  const job = createJob({
    id: 'notification-reply-readback-outage',
    idempotencyKey: 'notification-reply-readback-outage',
    priority: 1,
    state: 'queued',
    reason: 'reply to a notification',
    kind: 'notification-reply',
    sourceId: 'notification-123',
    payload: { threadId: 'thread-123', commentText: 'A useful reply.' },
    scheduledAt: now,
    createdAt: now
  });
  const outcomes = [];
  const updatedJobs = [];
  const uncertain = [];
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction({ idempotencyKey }) { return { ok: true, reservation: { idempotencyKey } }; },
    async markCommunityActionUncertain(key) { uncertain.push(key); return true; },
    async settleCommunityAction() { throw new Error('readback unavailable must not be counted as visible'); },
    async releaseCommunityAction() { throw new Error('accepted write must not release its duplicate guard'); }
  };
  const communityActions = {
    async submit() {
      return {
        accepted: true,
        verificationRequired: true,
        verificationStatus: 'verified',
        verified: true,
        result: { data: { comment: { id: 'comment-verified-123' } } }
      };
    },
    async readback() {
      return { available: false, authoritative: false, visible: false, evidence: 'temporary-readback-outage' };
    }
  };

  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });

  assert.equal(result.transportOutcome, 'accepted');
  assert.equal(result.resolution.state, 'accepted');
  assert.equal(result.publicReadback, 'unavailable');
  assert.equal(result.status, 'deferred');
  assert.equal(result.job.state, 'deferred');
  assert.equal(result.job.reason, 'submission-accepted-and-verified-readback-pending');
  assert.equal(result.publicWrites, 1);
  assert.equal(uncertain.length, 1, 'retain the idempotency reservation until read-only reconciliation');
  assert.equal(outcomes.length, 1);
  assert.equal(outcomes[0].submissionEvidence.verified, true);
  assert.equal(updatedJobs.at(-1).state, 'deferred');
});
