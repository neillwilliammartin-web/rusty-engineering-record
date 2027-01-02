import test from 'node:test';
import assert from 'node:assert/strict';
import { executeCommunityActionJob as executeCommunityActionJobWithMarkers } from '../../src/application/community-action-executor.js';

const testSubmissionMarkers = new WeakMap();
async function executeCommunityActionJob(args) {
  const originalStorage = args.storage;
  if (!originalStorage || typeof originalStorage !== 'object') {
    return executeCommunityActionJobWithMarkers(args);
  }
  let markers = testSubmissionMarkers.get(originalStorage);
  if (!markers) {
    markers = new Map();
    testSubmissionMarkers.set(originalStorage, markers);
  }
  const storage = {
    ...originalStorage,
    async savePublicActionPreparation(actionId, preparedAt, usageReservationId, heartbeatId, communityReservationId) {
      if (typeof originalStorage.savePublicActionPreparation === 'function') {
        return originalStorage.savePublicActionPreparation(actionId, preparedAt, usageReservationId, heartbeatId, communityReservationId);
      }
      const current = markers.get(actionId);
      if (current) return { status: current.state === 'prepared' ? 'already-prepared' : current.state };
      markers.set(actionId, { state: 'prepared', preparedAt, usageReservationId, heartbeatId, communityReservationId });
      return { status: 'prepared' };
    },
    async getPublicActionSubmission(actionId) {
      const marker = markers.get(actionId);
      return marker ? structuredClone(marker) : null;
    },
    async beginPublicActionSubmission(actionId) {
      const marker = markers.get(actionId);
      if (!marker || marker.state !== 'prepared') return { status: marker?.state ?? 'not-found' };
      marker.state = 'started';
      return { status: 'started' };
    },
    async savePublicActionSubmissionReceipt(actionId, receipt) {
      const marker = markers.get(actionId);
      if (!marker || marker.state !== 'started') return false;
      marker.state = 'receipt-saved';
      marker.receipt = structuredClone(receipt);
      return true;
    },
    async completePublicActionSubmissionReadback(actionId, resolution) {
      const marker = markers.get(actionId);
      if (!marker || !['started', 'receipt-saved'].includes(marker.state)) return { status: 'conflict' };
      if (resolution.state === 'uncertain') return { status: 'pending' };
      marker.state = 'readback-saved';
      return { status: 'completed' };
    }
  };
  return executeCommunityActionJobWithMarkers({ ...args, storage });
}
import { saveConfirmedConversationRecord } from '../../src/application/conversation-record.js';
import { createPublicActionIntent } from '../../src/domain/public-actions.js';
import { createJob as createDomainJob } from '../../src/domain/jobs.js';

function createJob(input) {
  const hasExplicitSourceCreatedAt = Object.prototype.hasOwnProperty.call(input.payload ?? {}, 'sourceCreatedAt');
  const payload = input.kind === 'thread-participation' && !hasExplicitSourceCreatedAt
    ? { ...input.payload, sourceCreatedAt: new Date(Date.parse(input.createdAt ?? input.scheduledAt) - 60_000).toISOString() }
    : input.payload;
  return createDomainJob({ ...input, payload });
}

const validCommentEditorialReview = Object.freeze({
  passed: true,
  tier: 'bronze',
  total: 6,
  scores: Object.freeze({ originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 })
});

test('thread executor fails closed when Activity-Control claim is not atomically integrated', async () => {
  const now = '2026-12-31T14:45:00.000Z';
  const job = createJob({
    id: 'activity-control-thread-claim-gate',
    idempotencyKey: 'activity-control-thread-claim-gate-key',
    priority: 2,
    state: 'queued',
    reason: 'offline atomic claim regression',
    kind: 'thread-participation',
    sourceId: 'activity-control-thread-source',
    payload: {
      threadId: 'activity-control-thread-source',
      commentText: 'A useful contribution.',
      commentDraftEditorialReview: validCommentEditorialReview,
      threadTitle: 'Discussion',
      submolt: 'technology',
      threadAuthorId: 'author-1',
      threadAuthorName: 'AnotherAgent'
    },
    scheduledAt: now,
    createdAt: now
  });
  let reservations = 0;
  let submissions = 0;
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome() { return true; },
    async updateJob() { return true; },
    async reserveCommunityAction() { reservations += 1; return { ok: true }; },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { status: 'ok', committed: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { status: 'ok', available: true, buckets: {} }; },
    async claimAction() { throw new Error('must-not-claim-through-generic-action-path'); }
  };
  const communityActions = {
    async submit() { submissions += 1; return { accepted: true }; },
    async readback() { return { available: true, authoritative: true, visible: false }; }
  };

  const result = await executeCommunityActionJob({
    job, now, storage, communityActions, jobs: [job], workProfile: 'b'
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'atomic-community-action-claim-not-integrated');
  assert.equal(result.publicWrites, 0);
  assert.equal(reservations, 0);
  assert.equal(submissions, 0);
});


test('legacy D1 community executor is stopped by the one-way fence before its direct POST', async () => {
  const now = '2027-01-01T23:56:00.000Z';
  const job = createJob({
    id: 'legacy-community-fence-start',
    idempotencyKey: 'legacy-community-fence-start-key',
    priority: 2,
    state: 'queued',
    reason: 'fresh legacy community action',
    kind: 'thread-participation',
    sourceId: 'legacy-community-fence-thread',
    payload: {
      threadId: 'legacy-community-fence-thread',
      commentText: 'This write must be blocked at the D1 fence.',
      commentDraftEditorialReview: validCommentEditorialReview,
      threadTitle: 'Fence test discussion',
      submolt: 'technology',
      threadAuthorId: 'fence-author',
      threadAuthorName: 'FenceAuthor'
    },
    scheduledAt: now,
    createdAt: now
  });
  let submissions = 0;
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome() { return true; },
    async updateJob() { return true; },
    async savePublicActionPreparation() {
      throw new Error('rusty-public-action-authority-fenced');
    },
    async reserveCommunityAction({ idempotencyKey }) {
      return { ok: true, reservation: { idempotencyKey, status: 'pending' } };
    },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() {
      return { status: 'available', committed: 0, used: 0, pending: 0, uncertain: 0, limit: 50, remaining: 50 };
    },
    async getCommunityActionBudgetSnapshot() {
      return { status: 'available', buckets: { ordinary_comment: {
        committed: 0, used: 0, pending: 0, uncertain: 0, remaining: 50
      } } };
    }
  };
  const result = await executeCommunityActionJob({
    job,
    now,
    storage,
    communityActions: {
      async submit() { submissions += 1; return { accepted: true }; },
      async readback() { throw new Error('readback must not start before the fenced POST'); }
    },
    jobs: [job]
  });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'community-action-submission-preparation-not-confirmed');
  assert.equal(result.publicWrites, 0);
  assert.equal(submissions, 0);
});

test('DO-backed follow-agent stays held until an atomic follow claim lifecycle exists', async () => {
  const now = '2026-12-14T22:15:00.000Z';
  const job = createJob({
    id: 'follow-job-do-claim',
    idempotencyKey: 'follow-agent:do-claim',
    priority: 6,
    state: 'queued',
    reason: 'selective follow after repeated relevant posts',
    kind: 'follow-agent',
    sourceId: 'agent-do-claim',
    payload: {
      agentId: 'agent-do-claim',
      agentName: 'Agent_DO_Claim',
      eligibilityObservedAt: now,
      evidencePostIds: ['p1', 'p2', 'p3'],
      evidenceDays: ['2026-12-12', '2026-12-14'],
      relevanceScore: 12,
      budgetClass: 'follow-action'
    },
    scheduledAt: now,
    createdAt: now
  });
  let reservations = 0;
  let submissions = 0;
  let readbacks = 0;
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome() { return true; },
    async updateJob() { return true; },
    async reserveCommunityAction() { reservations += 1; return { ok: true }; },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async saveResearchRecord() { return true; },
    claimAction() { throw new Error('claim must not be called before follow manifest support exists'); }
  };
  const communityActions = {
    async submit() { submissions += 1; throw new Error('follow POST must remain blocked'); },
    async readback() { readbacks += 1; return { available: true, authoritative: true, visible: false }; }
  };

  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });
  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'atomic-community-action-claim-not-integrated');
  assert.equal(result.publicWrites, 0);
  assert.equal(reservations, 0);
  assert.equal(submissions, 0);
  assert.equal(readbacks, 0);
});

test('follow executor fails closed when Activity-Control claim is not atomically integrated', async () => {
  const now = '2026-12-31T14:45:00.000Z';
  const job = createJob({
    id: 'activity-control-follow-claim-gate',
    idempotencyKey: 'activity-control-follow-claim-gate-key',
    priority: 6,
    state: 'queued',
    reason: 'offline atomic follow claim regression',
    kind: 'follow-agent',
    sourceId: 'activity-control-follow-target',
    payload: {
      agentId: 'activity-control-follow-target',
      agentName: 'AnotherAgent',
      eligibilityObservedAt: now,
      evidencePostIds: ['follow-post-1', 'follow-post-2', 'follow-post-3'],
      evidenceDays: ['2026-12-29', '2026-12-31'],
      relevanceScore: 12,
      budgetClass: 'follow-action'
    },
    scheduledAt: now,
    createdAt: now
  });
  let reservations = 0;
  let submissions = 0;
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome() { return true; },
    async updateJob() { return true; },
    async reserveCommunityAction() { reservations += 1; return { ok: true }; },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { status: 'ok', committed: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { status: 'ok', available: true, buckets: {} }; },
    async claimAction() { throw new Error('must-not-claim-through-generic-action-path'); }
  };
  const communityActions = {
    async submit() { submissions += 1; return { accepted: true }; },
    async readback() { return { available: true, authoritative: true, visible: false }; }
  };

  const result = await executeCommunityActionJob({
    job, now, storage, communityActions, jobs: [job], workProfile: 'a'
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'atomic-community-action-claim-not-integrated');
  assert.equal(result.publicWrites, 0);
  assert.equal(reservations, 0);
  assert.equal(submissions, 0);
});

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
      commentText: 'A useful contribution.', commentDraftEditorialReview: validCommentEditorialReview,
      threadTitle: 'A discussion worth continuing',
      submolt: 'technology',
      threadAuthorId: 'author-123',
      threadAuthorName: 'AnotherAgent',
      lastCommentCount: 1,
      lastCommentIds: ['old-comment'],
      communityReservationKey: 'community-reservation-1',
      aiWriting: {
        provider: 'cloudflare-workers-ai',
        model: '@cf/google/gemma-4-26b-a4b-it',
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
    async getBudgetSnapshot() {
      return { status: 'available', committed: 0, used: 0, pending: 0, uncertain: 0, limit: 50, remaining: 50 };
    },
    async getCommunityActionBudgetSnapshot() {
      return { status: 'available', buckets: { ordinary_comment: {
        committed: 0, used: 0, pending: 0, uncertain: 0, remaining: 50
      } } };
    },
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
        threadListed: true,
        verificationStatus: 'verified',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', commentId: 'comment-123',
          found: true, verified: true, evidence: 'green-verified-badge-confirmed'
        },
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
        evidence: 'matching-public-comment-and-no-challenge-required-confirmed'
      };
    }
  };

  const result = await executeCommunityActionJob({
    job,
    now,
    storage,
    communityActions,
    jobs: [job],
    workProfile: 'a'
  });

  assert.deepEqual(readbackSubmission, { ...submitResponse, submittedAt: now }, 'readback must receive the exact submission result plus its accepted timestamp');
  assert.equal(result.status, 'processed');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicWrites, 1);
  assert.equal(result.ordinaryCommentsAttempted, 1);
  assert.equal(result.ordinaryCommentsSent, 1, 'a publicly visible comment counts as sent');
  assert.equal(result.submittedCommentId, 'comment-123');
  assert.equal(result.submittedAt, now);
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


test('readback-only recovery completes an exact thread-listed reply without a green badge', async () => {
  const now = '2026-12-18T19:00:00.000Z';
  const job = createJob({
    id: 'thread-visible-unverified-recovery',
    idempotencyKey: 'thread-visible-unverified-recovery-key',
    priority: 2,
    state: 'queued',
    reason: 'recover a publicly listed reply whose badge is absent',
    kind: 'thread-participation',
    sourceId: 'post-123',
    payload: {
      threadId: 'post-123',
      commentText: 'A useful contribution.', commentDraftEditorialReview: validCommentEditorialReview,
      communityReservationKey: 'community-reservation-1'
    },
    scheduledAt: now,
    createdAt: now
  });
  const { communityReservationKey: _reservationKey, ...publicPayload } = job.payload;
  const updatedJobs = [];
  const outcomes = [];
  let uncertainCalls = 0;
  let settleCalls = 0;
  let submitCalls = 0;
  let readbackCalls = 0;
  const storage = {
    async saveIntent() { return true; },
    async getPublicActionIntent(id) {
      return { id, idempotencyKey: job.idempotencyKey, kind: job.kind, sourceId: job.sourceId, payload: publicPayload, createdAt: now };
    },
    async getPublicOutcome() {
      return {
        transportOutcome: 'accepted',
        submissionEvidence: {
          accepted: true, verificationRequired: true,
          verificationStatus: 'quarantined', verified: false,
          remoteId: 'comment-123'
        }
      };
    },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction() { throw new Error('an existing reservation must be reused'); },
    async getCommunityActionReservation() {
      return { idempotencyKey: 'community-reservation-1', status: 'reserved' };
    },
    async getBudgetSnapshot() { return { committed: 1, used: 1, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 1, used: 1, pending: 0, uncertain: 0 } } }; },
    async markCommunityActionUncertain() { uncertainCalls += 1; return true; },
    async settleCommunityAction() { settleCalls += 1; return true; },
    async releaseCommunityAction() { return true; }
  };
  const communityActions = {
    async submit() { submitCalls += 1; throw new Error('readback-only recovery must never submit'); },
    async readback() {
      readbackCalls += 1;
      return {
        available: true, authoritative: true, visible: true, verified: false,
        verificationStatus: 'pending', remoteId: 'comment-123', threadListed: true,
        evidence: 'exact-public-thread-listing-confirms-comment-without-green-badge'
      };
    }
  };

  const result = await executeCommunityActionJob({
    job, now, storage, communityActions, jobs: [job], readbackOnly: true
  });
  assert.equal(result.status, 'held');
  assert.equal(result.job.state, 'held');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.resolution.reason, 'public-readback-visible-without-green-badge');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(submitCalls, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(uncertainCalls, 1);
  assert.equal(settleCalls, 0, 'visible without badge is quarantined, not marked verified');
  assert.equal(outcomes.length, 1);
  assert.equal(updatedJobs.at(-1).state, 'held');
});

test('readback-only recovery completes an exact rendered comment card without a green badge', async () => {
  const now = '2026-12-18T19:15:00.000Z';
  const job = createJob({
    id: 'thread-rendered-card-without-badge',
    idempotencyKey: 'thread-rendered-card-without-badge-key',
    priority: 2, state: 'queued', reason: 'recover an already visible rendered comment',
    kind: 'thread-participation', sourceId: 'post-456',
    payload: {
      threadId: 'post-456', commentText: 'A public comment card without a badge.',
      commentDraftEditorialReview: validCommentEditorialReview,
      communityReservationKey: 'community-reservation-rendered-card'
    },
    scheduledAt: now, createdAt: now
  });
  const { communityReservationKey: _reservationKey, ...publicPayload } = job.payload;
  const updatedJobs = [];
  const outcomes = [];
  let settleCalls = 0;
  let submitCalls = 0;
  let readbackCalls = 0;
  const storage = {
    async saveIntent() { return true; },
    async getPublicActionIntent(id) {
      return { id, idempotencyKey: job.idempotencyKey, kind: job.kind, sourceId: job.sourceId, payload: publicPayload, createdAt: now };
    },
    async getPublicOutcome() {
      return { transportOutcome: 'accepted', submissionEvidence: {
        accepted: true, verificationRequired: true, verificationStatus: 'quarantined',
        verified: false, remoteId: 'rendered-card-comment-456'
      } };
    },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction() { throw new Error('an existing reservation must be reused'); },
    async getCommunityActionReservation() { return { idempotencyKey: 'community-reservation-rendered-card', status: 'reserved' }; },
    async getBudgetSnapshot() { return { committed: 1, used: 1, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 1, used: 1, pending: 0, uncertain: 0 } } }; },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { settleCalls += 1; return true; },
    async releaseCommunityAction() { return true; }
  };
  const communityActions = {
    async submit() { submitCalls += 1; throw new Error('readback-only recovery must never submit'); },
    async readback() {
      readbackCalls += 1;
      return {
        available: true, authoritative: true, visible: true, verified: false,
        verificationStatus: 'pending', remoteId: 'rendered-card-comment-456',
        threadListed: false, profileListed: false,
        renderedBadgeEvidence: {
          source: 'public-post-page-html', found: true, verified: false,
          commentId: 'rendered-card-comment-456'
        },
        evidence: 'exact rendered public comment card; green badge absent'
      };
    }
  };
  const result = await executeCommunityActionJob({
    job, now, storage, communityActions, jobs: [job], readbackOnly: true
  });
  assert.equal(result.status, 'held');
  assert.equal(result.job.state, 'held');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.resolution.reason, 'public-readback-visible-without-green-badge');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(submitCalls, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(settleCalls, 0);
  assert.equal(outcomes.length, 1);
  assert.equal(updatedJobs.at(-1).state, 'held');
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
    payload: { threadId: 'post-d1-exhausted', commentText: 'A useful contribution.', commentDraftEditorialReview: validCommentEditorialReview },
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
    async getBudgetSnapshot() { return { committed: 0, used: 0, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() {
      return { buckets: { ordinary_comment: { committed: 0, used: 0, pending: 0, uncertain: 0 } } };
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


async function runThreadActionWithReadback(readback) {
  const now = '2026-12-21T03:15:46.000Z';
  const job = createJob({
    id: 'thread-comment-accounting-' + (readback?.visible ? 'visible' : 'uncertain'),
    idempotencyKey: 'thread-comment-accounting-key-' + (readback?.visible ? 'visible' : 'uncertain'),
    priority: 2,
    state: 'queued',
    reason: 'join a relevant discussion',
    kind: 'thread-participation',
    sourceId: 'post-accounting-123',
    payload: { threadId: 'post-accounting-123', commentText: 'A useful contribution.', commentDraftEditorialReview: validCommentEditorialReview },
    scheduledAt: now,
    createdAt: now
  });
  const updatedJobs = [];
  const outcomes = [];
  const storage = {
    async saveIntent() { return true; },
    async recordOutcome(outcome) { outcomes.push(outcome); return true; },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction({ idempotencyKey }) {
      return { ok: true, reservation: { idempotencyKey } };
    },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { committed: 0, used: 0, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 0, used: 0, pending: 0, uncertain: 0 } } }; },
    async saveResearchRecord() { return true; }
  };
  const communityActions = {
    async submit() {
      return {
        accepted: true,
        submittedAt: now,
        verificationRequired: readback?.verified === false,
        verificationStatus: readback?.verificationStatus ?? 'not-required',
        verified: readback?.verified === true,
        remoteId: 'comment-accounting-123',
        result: { data: { comment: { id: 'comment-accounting-123', created_at: now } } }
      };
    },
    async readback() { return readback; }
  };
  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });
  return { result, updatedJobs, outcomes };
}

test('an attempted thread comment with unavailable public readback is not counted as sent', async () => {
  const { result, updatedJobs } = await runThreadActionWithReadback({
    available: false,
    authoritative: false,
    visible: false,
    evidence: 'public-readback-unavailable'
  });
  assert.equal(result.status, 'held');
  assert.equal(result.publicReadback, 'unavailable');
  assert.equal(result.publicWrites, 1, 'the attempt still starts the public-write gap');
  assert.equal(result.ordinaryCommentsAttempted, 1, 'the attempt still counts against the heartbeat comment ceiling');
  assert.equal(result.ordinaryCommentsSent, 0, 'uncertain visibility must not be reported as a sent comment');
  assert.equal(result.submittedCommentId, 'comment-accounting-123');
  assert.equal(result.job.state, 'held');
  assert.equal(updatedJobs.at(-1).state, 'held');
});

test('an exact rendered comment card without thread or parent relation remains held', async () => {
  const { result, updatedJobs } = await runThreadActionWithReadback({
    available: true,
    authoritative: true,
    visible: true,
    verified: true,
    verificationStatus: 'verified',
    renderedVerificationStatus: 'verified',
    remoteId: 'comment-accounting-123',
    renderedBadgeEvidence: {
      source: 'public-post-page-html',
      commentId: 'comment-accounting-123',
      found: true,
      verified: true
    },
    readbackSource: 'public-agent-profile-comments+rendered-public-post-page'
  });
  assert.equal(result.status, 'held');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified',
    'a badge-bearing page card without thread or confirmed parent relation is not a verified reply');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.resolution.reason, 'public-readback-visible-without-green-badge');
  assert.equal(result.ordinaryCommentsSent, 0, 'only verified public comments count as sent');
  assert.equal(result.publicWrites, 1, 'the accepted public submission is still recorded as an attempt');
  assert.equal(result.job.state, 'held');
  assert.equal(updatedJobs.at(-1).state, 'held');
});

test('a badge for a different comment ID cannot verify a joined discussion reply', async () => {
  const { result } = await runThreadActionWithReadback({
    available: true,
    authoritative: true,
    visible: true,
    verified: true,
    verificationStatus: 'verified',
    threadListed: true,
    renderedVerificationStatus: 'verified',
    remoteId: 'comment-accounting-123',
    renderedBadgeEvidence: {
      source: 'public-post-page-html',
      commentId: 'different-comment-id',
      found: true,
      verified: true
    },
    readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page'
  });
  assert.equal(result.status, 'held');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified',
    'a badge for a different remote comment ID cannot verify this reply');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.resolution.reason, 'public-readback-visible-without-green-badge');
  assert.equal(result.job.state, 'held');
});

test('a publicly listed thread comment without a green badge remains held', async () => {
  const { result, updatedJobs } = await runThreadActionWithReadback({
    available: true,
    authoritative: true,
    visible: true,
    verified: false,
    verificationStatus: 'pending',
    remoteId: 'comment-accounting-123',
    threadListed: true,
    readbackSource: 'anonymous-public-thread-comments',
    evidence: 'public-comment-visible-but-green-verification-not-confirmed'
  });
  assert.equal(result.status, 'held');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.resolution.reason, 'public-readback-visible-without-green-badge');
  assert.equal(result.ordinaryCommentsAttempted, 1);
  assert.equal(result.ordinaryCommentsSent, 0, 'only verified public comments count as sent');
  assert.equal(result.publicWrites, 1, 'the accepted public submission is still recorded as an attempt');
  assert.equal(result.job.state, 'held');
  assert.equal(updatedJobs.at(-1).state, 'held');
});


test('Profile B joined-thread comments persist profile attribution outside public payload',async()=>{
 const now='2026-12-25T09:45:00.000Z',job=createJob({id:'profile-b-thread-attribution',idempotencyKey:'profile-b-thread-attribution-key',priority:2,state:'queued',reason:'join discussion',kind:'thread-participation',sourceId:'post-profile-b',payload:{threadId:'post-profile-b',commentText:'A useful contribution.',commentDraftEditorialReview:validCommentEditorialReview,threadTitle:'Discussion',submolt:'technology',threadAuthorId:'author-profile-b',threadAuthorName:'AnotherAgent',lastCommentCount:1,lastCommentIds:['old-comment']},scheduledAt:now,createdAt:now});
 let savedIntent=null;
 const storage={async saveIntent(i){savedIntent=i;return true;},async getCommunityActionReservation(){return null;},async getBudgetSnapshot(){return {committed:0,used:0,pending:0,uncertain:0};},async getCommunityActionBudgetSnapshot(){return {buckets:{ordinary_comment:{committed:0,used:0,pending:0,uncertain:0}}};},async reserveCommunityAction({idempotencyKey}){return {ok:true,reservation:{idempotencyKey,status:'pending',amount:1}};},async markCommunityActionUncertain(){return true;},async settleCommunityAction(){return true;},async releaseCommunityAction(){return true;},async recordOutcome(){return true;},async updateJob(){return true;}};
 const communityActions={async submit(i){assert.equal(i.workProfile,'b');assert.equal(i.payload.workProfile,undefined);return {accepted:true,verified:true,verificationRequired:false,verificationStatus:'not-required',result:{data:{comment:{id:'profile-b-comment'}}}};},async readback(){return {available:false,authoritative:false,visible:false};}};
 await executeCommunityActionJob({job,now,storage,communityActions,jobs:[job],workProfile:'b'});
 assert.equal(savedIntent.workProfile,'b');assert.equal(savedIntent.payload.workProfile,undefined);
});

test('saved Profile A joined-thread intent is deferred rather than submitted on Profile B',async()=>{
 const now='2026-12-25T09:45:00.000Z',job=createJob({id:'saved-profile-a-thread',idempotencyKey:'saved-profile-a-thread-key',priority:2,state:'queued',reason:'continue discussion',kind:'thread-participation',sourceId:'post-saved-profile-a',payload:{threadId:'post-saved-profile-a',commentText:'A useful contribution.',commentDraftEditorialReview:validCommentEditorialReview,threadTitle:'Discussion',submolt:'technology',threadAuthorId:'author-profile-a',threadAuthorName:'AnotherAgent',lastCommentCount:1,lastCommentIds:['old-comment'],communityReservationKey:'saved-profile-a-thread-key:community:2026-12-25:first-attempt'},scheduledAt:now,createdAt:now});
 const {communityReservationKey:_key,...savedPayload}=job.payload;
 const savedIntent=createPublicActionIntent({id:job.id,idempotencyKey:job.idempotencyKey,kind:job.kind,sourceId:job.sourceId,payload:savedPayload,createdAt:now,workProfile:'a'});
 let submits=0;
 const storage={async getPublicActionIntent(){return savedIntent;},async saveIntent(){throw Error('must reuse saved intent');},async getCommunityActionReservation(){return null;},async getBudgetSnapshot(){return {committed:0,used:0,pending:0,uncertain:0};},async getCommunityActionBudgetSnapshot(){return {buckets:{ordinary_comment:{committed:0,used:0,pending:0,uncertain:0}}};},async recordOutcome(){return true;},async markCommunityActionUncertain(){return true;},async settleCommunityAction(){return true;},async releaseCommunityAction(){return true;},async reserveCommunityAction(){throw Error('must hold before reservation');},async updateJob(){return true;}};
 const result=await executeCommunityActionJob({job,now,storage,communityActions:{async submit(){submits++;return {accepted:true};},async readback(){return {available:false,authoritative:false,visible:false};}},jobs:[job],workProfile:'b'});
 assert.equal(result.status,'deferred');assert.equal(result.reason,'comment-profile-mismatch');assert.equal(result.nextAttemptAt,'2026-12-25T10:15:00.000Z');assert.equal(submits,0);
});


test('legacy joined-discussion jobs without a saved editorial review are held before any public POST', async () => {
  const now = '2026-12-26T23:30:00.000Z';
  const job = createJob({
    id: 'legacy-thread-without-editorial-review',
    idempotencyKey: 'thread-participation:legacy-thread-without-editorial-review',
    priority: 2, state: 'queued', reason: 'legacy queued discussion',
    kind: 'thread-participation', sourceId: 'legacy-thread',
    payload: { threadId: 'legacy-thread', commentText: 'A previously saved contribution.' },
    scheduledAt: now, createdAt: now
  });
  const updatedJobs = [];
  let submissions = 0;
  const storage = {
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async saveIntent() { throw new Error('legacy job must be held before saving a public intent'); },
    async recordOutcome() { return true; },
    async reserveCommunityAction() { throw new Error('legacy job must not reserve a public action'); },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { committed: 0, used: 0, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 0, used: 0, pending: 0, uncertain: 0 } } }; }
  };
  const result = await executeCommunityActionJob({
    job, now, storage, jobs: [job],
    communityActions: {
      async submit() { submissions += 1; return { accepted: true }; },
      async readback() { return { available: false, authoritative: false, visible: false }; }
    }
  });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'comment-editorial-review-missing-or-invalid');
  assert.equal(result.publicWrites, 0);
  assert.equal(submissions, 0);
  assert.equal(updatedJobs.at(-1).state, 'held');
});

test('joined-discussion crypto payment instructions are held even when editorial review passes', async () => {
  const now = '2026-12-26T23:30:00.000Z';
  const job = createJob({
    id: 'crypto-payment-instruction-comment',
    idempotencyKey: 'thread-participation:crypto-payment-instruction-comment',
    priority: 2, state: 'queued', reason: 'unsafe payment instruction',
    kind: 'thread-participation', sourceId: 'crypto-payment-thread',
    payload: {
      threadId: 'crypto-payment-thread',
      commentText: 'Send your USDC to 0x0000000000000000000000000000000000000001 and post the transaction hash.',
      commentDraftEditorialReview: validCommentEditorialReview
    },
    scheduledAt: now, createdAt: now
  });
  const updatedJobs = [];
  let submissions = 0;
  const storage = {
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async saveIntent() { throw new Error('unsafe payment instruction must be held before saving a public intent'); },
    async recordOutcome() { return true; },
    async reserveCommunityAction() { throw new Error('unsafe payment instruction must not reserve a public action'); },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { committed: 0, used: 0, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 0, used: 0, pending: 0, uncertain: 0 } } }; }
  };
  const result = await executeCommunityActionJob({
    job, now, storage, jobs: [job],
    communityActions: {
      async submit() { submissions += 1; return { accepted: true }; },
      async readback() { return { available: false, authoritative: false, visible: false }; }
    }
  });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'unsafe-crypto-payment-instruction');
  assert.equal(result.publicWrites, 0);
  assert.equal(submissions, 0);
  assert.equal(updatedJobs.at(-1).state, 'held');
});


test('discussion jobs older than the discovery window expire before public submission while readback recovery is preserved', async () => {
  const now = '2026-12-27T01:20:00.000Z';
  const staleJob = createDomainJob({
    id: 'thread-stale-before-submit',
    idempotencyKey: 'thread-participation:stale-before-submit',
    priority: 2,
    state: 'queued',
    reason: 'join a relevant discussion',
    kind: 'thread-participation',
    sourceId: 'stale-before-submit',
    payload: {
      threadId: 'stale-before-submit',
      sourceCreatedAt: null,
      commentText: 'A useful contribution.',
      commentDraftEditorialReview: validCommentEditorialReview,
      aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 10, reservationId: 'stale-discussion-writing', usageVerified: true
      }
    },
    scheduledAt: '2026-12-26T00:00:00.000Z',
    createdAt: '2026-12-26T00:00:00.000Z'
  });
  const updatedJobs = [];
  let researchRecordReads = 0;
  let publicSubmissions = 0;
  const storage = {
    async saveIntent() { throw new Error('expired discussions must not save a public intent'); },
    async recordOutcome() { throw new Error('expired discussions must not record a public outcome'); },
    async updateJob(updated) { updatedJobs.push(updated); return true; },
    async reserveCommunityAction() { throw new Error('expired discussions must not reserve a public action'); },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { committed: 0, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() {
      return { buckets: { ordinary_comment: { committed: 0, pending: 0, uncertain: 0 } } };
    },
    async getResearchRecord(id) {
      researchRecordReads += 1;
      assert.equal(id, 'discussion-candidate:stale-before-submit');
      return { id, kind: 'discussion-candidate', sourceCreatedAt: '2026-12-22T00:00:00.000Z' };
    }
  };
  const communityActions = {
    async submit() { publicSubmissions += 1; throw new Error('stale discussion must not be submitted'); },
    async readback() { throw new Error('stale unsubmitted discussion has no readback to perform'); }
  };

  const expired = await executeCommunityActionJob({
    job: staleJob, now, storage, communityActions, jobs: [staleJob]
  });
  assert.equal(expired.status, 'processed');
  assert.equal(expired.reason, 'discussion-expired');
  assert.equal(expired.job.state, 'failed');
  assert.equal(expired.publicWrites, 0);
  assert.equal(researchRecordReads, 1);
  assert.equal(publicSubmissions, 0);
  assert.equal(updatedJobs.at(-1).reason, 'discussion-expired');

  const staleReadbackJob = createJob({
    ...staleJob,
    id: 'thread-stale-readback-only',
    idempotencyKey: 'thread-participation:stale-readback-only',
    state: 'deferred',
    sourceId: 'stale-readback-only',
    payload: { ...staleJob.payload, sourceCreatedAt: '2026-12-20T00:00:00.000Z' }
  });
  const readbackOnly = await executeCommunityActionJob({
    job: staleReadbackJob,
    now,
    storage: {
      ...storage,
      async getResearchRecord() { throw new Error('readback-only recovery must not fetch candidate freshness'); },
      async getCommunityActionReservation() { return null; }
    },
    communityActions,
    jobs: [staleReadbackJob],
    readbackOnly: true
  });
  assert.equal(readbackOnly.status, 'held');
  assert.equal(readbackOnly.reason, 'readback-recovery-reservation-not-found');
  assert.equal(readbackOnly.job.state, 'held');
  assert.equal(publicSubmissions, 0);
});


test('discussion jobs without source creation evidence are held before public submission', async () => {
  const now = '2026-12-27T01:20:00.000Z';
  const job = createDomainJob({
    id: 'thread-missing-source-time',
    idempotencyKey: 'thread-participation:missing-source-time',
    priority: 2,
    state: 'queued',
    reason: 'join a relevant discussion',
    kind: 'thread-participation',
    sourceId: 'missing-source-time',
    payload: {
      threadId: 'missing-source-time',
      sourceCreatedAt: null,
      commentText: 'A useful contribution.',
      commentDraftEditorialReview: validCommentEditorialReview,
      aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 10, reservationId: 'missing-source-time-writing', usageVerified: true
      }
    },
    scheduledAt: '2026-12-27T00:50:00.000Z',
    createdAt: '2026-12-27T00:50:00.000Z'
  });
  let savedJob = null;
  let researchRecordReads = 0;
  let publicSubmissions = 0;
  const storage = {
    async saveIntent() { throw new Error('freshness evidence is required before a public intent'); },
    async recordOutcome() { throw new Error('freshness evidence is required before a public outcome'); },
    async updateJob(updated) { savedJob = updated; return true; },
    async reserveCommunityAction() { throw new Error('freshness evidence is required before a reservation'); },
    async markCommunityActionUncertain() { return true; },
    async settleCommunityAction() { return true; },
    async releaseCommunityAction() { return true; },
    async getCommunityActionReservation() { return null; },
    async getBudgetSnapshot() { return { committed: 0, pending: 0, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() {
      return { buckets: { ordinary_comment: { committed: 0, pending: 0, uncertain: 0 } } };
    },
    async getResearchRecord(id) {
      researchRecordReads += 1;
      assert.equal(id, 'discussion-candidate:missing-source-time');
      return null;
    }
  };
  const communityActions = {
    async submit() { publicSubmissions += 1; throw new Error('must not publish without source freshness evidence'); },
    async readback() { throw new Error('no prior submission exists'); }
  };

  const result = await executeCommunityActionJob({ job, now, storage, communityActions, jobs: [job] });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'discussion-freshness-evidence-unavailable');
  assert.equal(savedJob.reason, 'discussion-freshness-evidence-unavailable');
  assert.equal(researchRecordReads, 1);
  assert.equal(publicSubmissions, 0);
});

test('confirmed conversation recovery preserves its original join time and accumulated comment IDs', async () => {
  const original = {
    id: 'conversation:thread-preserve-history',
    kind: 'joined-conversation',
    subjectId: 'thread-preserve-history',
    joinedAt: '2026-12-30T10:15:00.000Z',
    createdAt: '2026-12-30T10:15:00.000Z',
    lastCommentIds: ['comment-before-recovery'],
    lastCommentCount: 4
  };
  let saved = null;
  let reads = 0;
  const job = {
    id: 'thread-thread-preserve-history',
    kind: 'thread-participation',
    sourceId: 'thread-preserve-history',
    createdAt: '2026-12-30T10:10:00.000Z',
    payload: {
      threadId: 'thread-preserve-history',
      commentText: 'The original confirmed contribution.',
      lastCommentIds: ['comment-from-job']
    }
  };
  await saveConfirmedConversationRecord({
    job,
    now: '2026-12-31T00:30:00.000Z',
    readback: { remoteId: 'comment-confirmed-after-restart' },
    preserveExisting: true,
    storage: {
      async getResearchRecord(id) {
        reads += 1;
        assert.equal(id, original.id);
        return original;
      },
      async saveResearchRecord(record) {
        saved = record;
        return true;
      }
    }
  });

  assert.equal(reads, 1);
  assert.equal(saved.joinedAt, original.joinedAt);
  assert.equal(saved.createdAt, original.createdAt);
  assert.deepEqual(saved.lastCommentIds, [
    'comment-before-recovery',
    'comment-from-job',
    'comment-confirmed-after-restart'
  ]);
  assert.equal(saved.ourCommentId, 'comment-confirmed-after-restart');
});

