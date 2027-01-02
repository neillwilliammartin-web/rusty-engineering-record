import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeartbeat } from '../../src/application/heartbeat-engine.js';
import { executeCommunityActionJob } from '../../src/application/community-action-executor.js';
import { runPublicActionPreparationStep } from '../../src/worker/public-action-workflow-coordinator.js';
import { createHeartbeatWorkflowEnvelope } from '../../src/worker/workflow-envelope.js';
import { createJob } from '../../src/domain/jobs.js';
import { createPublicActionIntent } from '../../src/domain/public-actions.js';
import { createInMemoryRepository } from '../../src/testing/in-memory-repository.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { createHarness } from '../helpers/heartbeat.js';
import { createMoltbookCommunityActionClient } from '../../src/platform/moltbook-community-action-client.js';
import { commentActionsUsed } from '../../src/domain/comment-heartbeat-limit.js';
import { reserveUsage, settleUsage } from '../../src/domain/resource-ledger.js';

const limits = createLimitTable({
  aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
  aiCalls: { dailyLimit: null },
  ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
  notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
  commentReplyAttempts: { dailyLimit: 50 }
});
const now = '2026-12-07T12:00:00.000Z';
const validCommentEditorialReview = Object.freeze({
  passed: true,
  tier: 'bronze',
  total: 6,
  scores: Object.freeze({ originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 })
});


async function saveOriginalIntent(storage, job) {
  const { communityReservationKey: _reservationKey, ...payload } = job.payload ?? {};
  return storage.saveIntent(createPublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload, createdAt: job.createdAt
  }));
}


function makeJob(kind = 'thread-participation', id = 'community-1', priority = 4, overrides = {}) {
  return createJob({
    id, idempotencyKey: `community:${id}`, priority, reason: `test ${kind}`,
    kind, sourceId: kind === 'follow-agent' ? 'agent-1' : 'thread-1',
    payload: kind === 'follow-agent' ? { agentId: 'agent-1', agentName: 'Agent One' } : { threadId: 'thread-1', commentText: 'A useful source-grounded reply with a clear next check.', commentDraftEditorialReview: validCommentEditorialReview, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true }, threadTitle: 'A useful discussion', threadAuthorId: 'author-1', threadAuthorName: 'Author One', threadUrl: 'https://www.moltbook.com/post/thread-1', sourceCreatedAt: new Date(Date.parse(overrides.createdAt ?? overrides.scheduledAt ?? now) - 60_000).toISOString(), joinedAt: now },
    createdAt: now, ...overrides
  });
}

function communityPorts(h, { visible = [], readback = null, submit = null } = {}) {
  const repository = createInMemoryRepository({ clock: h.clock, limits });
  const events = h.events;
  const conversationRecords = [];
  const submissionMarkers = new Map();
  const storage = {
    ...h.ports.storage,
    async saveResearchRecord(record) { conversationRecords.push(structuredClone(record)); return record; },
    async saveJob(job) { await repository.saveJob(job); return true; },
    getJob: repository.getJob.bind(repository),
    async updateJob(job) { await repository.updateJob(job); return true; },
    // This adapter tests the supplied in-memory queue; production refresh is covered separately.
    reserveCommunityAction: repository.reserveCommunityAction,
    getCommunityActionReservation: repository.getCommunityActionReservation,
    markCommunityActionUncertain: repository.markCommunityActionUncertain,
    settleCommunityAction: repository.settleCommunityAction,
    releaseCommunityAction: repository.releaseCommunityAction,
    getCommunityActionBudgetSnapshot: repository.getCommunityActionBudgetSnapshot,
    async savePublicActionPreparation(actionId, preparedAt, usageReservationId, heartbeatId, communityReservationId) {
      const current = submissionMarkers.get(actionId);
      if (current?.state === 'readback-saved' && current.resolutionState === 'not-visible' &&
          current.communityReservationId !== communityReservationId) {
        const previousReservation = current.communityReservationId
          ? await repository.getCommunityActionReservation(current.communityReservationId) : null;
        if (previousReservation?.status === 'released') {
          const marker = {
            actionId, preparedAt, usageReservationId, heartbeatId, communityReservationId,
            state: 'prepared'
          };
          submissionMarkers.set(actionId, marker);
          return { status: 'prepared', submission: structuredClone(marker) };
        }
      }
      if (current) return { status: current.state === 'prepared' ? 'already-prepared' : current.state, submission: structuredClone(current) };
      const marker = { actionId, preparedAt, usageReservationId, heartbeatId, communityReservationId, state: 'prepared' };
      submissionMarkers.set(actionId, marker);
      return { status: 'prepared', submission: structuredClone(marker) };
    },
    async getPublicActionSubmission(actionId) {
      const marker = submissionMarkers.get(actionId);
      return marker ? structuredClone(marker) : null;
    },
    async beginPublicActionSubmission(actionId) {
      const marker = submissionMarkers.get(actionId);
      if (!marker || marker.state !== 'prepared') return { status: marker?.state ?? 'not-found' };
      marker.state = 'started';
      return { status: 'started', submission: structuredClone(marker) };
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
      marker.resolutionState = resolution.state;
      return { status: 'completed' };
    }
  };
  const visibleIds = new Set(visible);
  const calls = { submits: [], readbacks: [], readbackSubmissions: [], readbackOptions: [] };
  const communityActions = {
    async submit(intent) {
      events.push('community-submit');
      calls.submits.push(structuredClone(intent));
      return submit ? submit(intent) : { accepted: true, actionId: intent.id };
    },
    async readback(intent, submission, options) {
      events.push('community-readback');
      calls.readbacks.push(intent.id);
      calls.readbackSubmissions.push(structuredClone(submission));
      calls.readbackOptions.push(structuredClone(options));
      if (readback) return readback(intent, submission, options);
      const parentJobId = intent.id.replace(/:community:\d+$/u, '');
      const isVisible = visibleIds.has(intent.id) || visibleIds.has(parentJobId);
      const remoteId = submission?.remoteId ?? intent.id;
      return {
        available: true,
        authoritative: true,
        visible: isVisible,
        verified: isVisible,
        verificationStatus: isVisible ? 'verified' : 'unknown',
        actionId: intent.id,
        ...(isVisible ? { remoteId } : {}),
        ...(isVisible && intent.kind === 'thread-participation' ? {
          threadListed: true,
          renderedVerificationStatus: 'verified',
          renderedBadgeEvidence: {
            source: 'test-rendered-public-post-page', commentId: remoteId, found: true, verified: true
          }
        } : {})
      };
    }
  };
  return { ports: { ...h.ports, storage, communityActions }, repository, calls, conversationRecords, submissionMarkers };
}

test('natural :45 Profile B blocks follows but can publish joined-thread comments', async () => {
  const scheduledAt = '2026-12-22T00:45:00.000Z';
  for (const kind of ['follow-agent']) {
    const h = createHarness({ now: scheduledAt });
    const { ports, calls } = communityPorts(h);
    const payload = kind === 'follow-agent'
      ? { agentId: 'agent-1', agentName: 'Agent One', followingStateObservedAt: scheduledAt }
      : makeJob('thread-participation', 'profile-b-thread-payload').payload;
    const candidate = makeJob(kind, 'profile-b-new-' + kind, 2, { scheduledAt, payload });
    const result = await runHeartbeat({
      runId: 'profile-b-new-' + kind,
      logicalHeartbeatId: 'profile-b-new-' + kind,
      scheduledTime: Date.parse(scheduledAt),
      leaseMs: 60_000,
      jobs: [candidate],
      heartbeatState: h.heartbeatState,
      isContinuation: true,
      profileCheckSummary: { available: true },
      deferResearchToCoordinator: true
    }, ports);
    assert.equal(result.publicWrites, 0, kind + ' must not create a new public write on Profile B');
    assert.equal(candidate.state, 'queued', kind + ' must remain queued for Profile A');
    assert.equal(calls.submits.length, 0, kind + ' must not reach the community submit adapter');
  }

  const h = createHarness({ now: scheduledAt, saveIntent: true });
  const { ports, calls, submissionMarkers } = communityPorts(h, { visible: ['profile-b-thread'] });
  const thread = makeJob('thread-participation', 'profile-b-thread', 2, { scheduledAt });
  const result = await runHeartbeat({
    runId: 'profile-b-thread-participation',
    logicalHeartbeatId: 'profile-b-thread-participation',
    scheduledTime: Date.parse(scheduledAt),
    leaseMs: 60_000,
    jobs: [thread],
    heartbeatState: h.heartbeatState,
    isContinuation: true,
    profileCheckSummary: { available: true },
    deferResearchToCoordinator: true
  }, ports);
  assert.equal(result.publicWrites, 1, 'Profile B may publish joined-thread comments');
  assert.equal(calls.submits.length, 1);
  assert.equal(submissionMarkers.get(thread.id + ':community:1')?.state, 'readback-saved',
    'community POST must pass through the durable prepared→started→receipt→readback marker');
});

test('community action fails closed when durable submission-start authority is missing', async () => {
  const h = createHarness({ now, saveIntent: true });
  const { ports, calls } = communityPorts(h);
  delete ports.storage.beginPublicActionSubmission;
  const job = makeJob('thread-participation', 'community-no-marker');
  const result = await runHeartbeat({
    runId: 'community-no-marker',
    logicalHeartbeatId: 'community-no-marker',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState
  }, ports);
  assert.equal(calls.submits.length, 0);
  assert.equal(result.publicWrites, 0);
  assert.match(result.reason ?? '', /beginPublicActionSubmission/);
});

test('follow-agent readback-only recovery reuses its saved reservation and never submits', async () => {
  const h = createHarness({ now });
  const base = makeJob('follow-agent', 'follow-readback-only', 6, {
    payload: {
      agentId: 'agent-1',
      agentName: 'Agent One',
      followingStateObservedAt: now
    }
  });
  const key = base.idempotencyKey + ':community:' + now.slice(0, 10) + ':first-attempt';
  const recovery = createJob({
    ...base,
    state: 'queued',
    payload: { ...base.payload, communityReservationKey: key }
  });
  const { ports, repository, calls, conversationRecords } = communityPorts(h, { visible: [recovery.id] });
  await saveOriginalIntent(ports.storage, recovery);
  await repository.reserveCommunityAction({ idempotencyKey: key, actionType: 'follow-agent', now });

  const result = await executeCommunityActionJob({
    job: recovery,
    now,
    storage: ports.storage,
    communityActions: ports.communityActions,
    jobs: [recovery],
    readbackOnly: true
  });

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.publicWrites, 0);
  assert.deepEqual(calls.submits, []);
  assert.deepEqual(calls.readbacks, [recovery.id]);
  assert.deepEqual(calls.readbackOptions, [{ recovery: true }]);
  assert.equal(result.job.state, 'completed');
  const followed = conversationRecords.find(record => record.kind === 'followed-agent');
  assert.equal(followed?.subjectId === 'agent-1' && followed?.status === 'confirmed', true,
    'GET-only recovery must persist the confirmed follow so later discovery cannot follow the same agent again');
});

test('follow readback recovery propagates D1 daily row-write exhaustion while saving the confirmed follow', async () => {
  const h = createHarness({ now });
  const base = makeJob('follow-agent', 'follow-readback-write-limit', 6, {
    payload: { agentId: 'agent-1', agentName: 'Agent One', followingStateObservedAt: now }
  });
  const key = base.idempotencyKey + ':community:' + now.slice(0, 10) + ':first-attempt';
  const recovery = createJob({
    ...base,
    state: 'queued',
    payload: { ...base.payload, communityReservationKey: key }
  });
  const { ports, repository } = communityPorts(h, { visible: [recovery.id] });
  await saveOriginalIntent(ports.storage, recovery);
  await repository.reserveCommunityAction({ idempotencyKey: key, actionType: 'follow-agent', now });
  const writeLimit = new Error("Your account has exceeded D1's free tier daily row write limit.");
  ports.storage.saveResearchRecord = async () => { throw writeLimit; };

  await assert.rejects(() => executeCommunityActionJob({
    job: recovery,
    now,
    storage: ports.storage,
    communityActions: ports.communityActions,
    jobs: [recovery],
    readbackOnly: true
  }), error => error === writeLimit);
});

test('two older thread reservations are read back in their reserved lane without consuming the fresh action slot', async () => {
  const h = createHarness({ now, visibleIds: ['fresh-comment'] });
  const { ports, repository, calls } = communityPorts(h, {
    readback: async intent => ({
      available: true, authoritative: true, visible: true, verified: true,
      verificationStatus: 'verified', remoteId: 'public-' + intent.id
    })
  });
  const recoveryJobs = [];
  for (const id of ['older-reply-a', 'older-reply-b']) {
    const base = makeJob('thread-participation', id, 2);
    // The uncertain reservation was created yesterday; recovery must use its
    // saved reservation key rather than manufacturing a new day's reservation.
    const reservationAt = '2026-12-06T23:45:00.000Z';
    const reservationKey = `${base.idempotencyKey}:community:2026-12-06:first-attempt`;
    const recovery = createJob({
      ...base,
      state: 'queued',
      reason: 'retrying-readback-only-recovery',
      nextAttemptAt: now,
      payload: { ...base.payload, communityReservationKey: reservationKey }
    });
    await saveOriginalIntent(ports.storage, recovery);
    await repository.reserveCommunityAction({
      idempotencyKey: reservationKey, actionType: 'thread-participation', now: reservationAt
    });
    await repository.markCommunityActionUncertain(reservationKey, reservationAt);
    ports.storage.outcomes.push({
      actionId: id,
      idempotencyKey: recovery.idempotencyKey,
      transportOutcome: 'accepted',
      publicReadback: 'unavailable',
      recordedAt: now,
      submissionEvidence: { accepted: true, remoteId: 'submitted-' + id, submittedAt: now },
      resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
    });
    recoveryJobs.push(recovery);
  }
  ports.storage.getPublicOutcome = async id =>
    [...ports.storage.outcomes].reverse().find(outcome => outcome.actionId === id) ?? null;
  const fresh = createJob({
    id: 'fresh-comment', idempotencyKey: 'fresh-comment-key', priority: 4,
    state: 'queued', reason: 'new-community-comment',
    kind: 'ordinary-comment', sourceId: 'fresh-thread',
    payload: { text: 'A fresh, useful comment.' },
    scheduledAt: now, createdAt: now
  });
  ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };

  const result = await runHeartbeat({
    runId: 'readback-recovery-with-fresh-work',
    logicalHeartbeatId: 'readback-recovery-with-fresh-work',
    leaseMs: 60_000,
    jobs: [...recoveryJobs, fresh],
    heartbeatState: h.heartbeatState
  }, ports);

  assert.equal(result.job.id, 'fresh-comment', 'fresh public work still receives the action slot');
  assert.equal(result.publicWrites, 1);
  assert.deepEqual(calls.readbacks, ['older-reply-a']);
  assert.deepEqual(calls.readbackOptions, [{ recovery: true }]);
  assert.equal(recoveryJobs[1].state, 'queued', 'the second held reservation waits for a later Worker step');
  assert.equal(calls.submits.length, 0, 'neither older reservation is ever resubmitted');
  assert.deepEqual(h.platform.writes.map(write => write.id), ['fresh-comment']);
  assert.equal(commentActionsUsed(h.heartbeatState, 'readback-recovery-with-fresh-work'), 1,
    'readback-only checks do not consume the public comment-action allowance');
  assert.ok(h.events.indexOf('community-readback') < h.events.indexOf('submit'));
});

test('readback-only thread recovery fails closed when its original reservation is missing', async () => {
  const h = createHarness({ now });
  const { ports, calls } = communityPorts(h);
  const base = makeJob('thread-participation', 'missing-recovery-reservation', 2);
  const job = createJob({
    ...base,
    state: 'queued',
    reason: 'retrying-readback-only-recovery',
    nextAttemptAt: now,
    payload: { ...base.payload, communityReservationKey: 'missing-reservation-key' }
  });
  await saveOriginalIntent(ports.storage, job);
  ports.storage.outcomes.push({
    actionId: job.id + ':community:1',
    idempotencyKey: job.payload.communityReservationKey,
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' },
    submissionEvidence: { accepted: true }
  });
  ports.storage.getPublicOutcome = async id =>
    [...ports.storage.outcomes].reverse().find(outcome => outcome.actionId === id) ?? null;

  const result = await runHeartbeat({
    runId: 'missing-recovery-reservation',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState
  }, { ...ports, notifications: { async sync() { return { available: true, pendingWork: [] }; } } });

  assert.ok(['idle', 'deferred', 'safe-work-pending', 'held'].includes(result.status));
  assert.equal(calls.submits.length, 0);
  assert.equal(calls.readbacks.length, 0);
  assert.equal(h.platform.writes.length, 0);
});

test('joined discussions can borrow unused capacity but cannot exceed 50 combined actions', async () => {
  const h = createHarness({ now });
  const { ports, repository, calls } = communityPorts(h, { visible: ['community-shared-cap'] });
  for (let i = 0; i < 35; i++) {
    const key = 'joined-existing-' + i;
    await repository.reserveCommunityAction({ idempotencyKey: key, actionType: 'thread-participation', now });
    await repository.settleCommunityAction(key, { now, verifiedVisible: true });
  }
  for (let i = 0; i < 15; i++) {
    const reserved = reserveUsage(h.ledger, 'notificationReplies', 1, 'notification-existing-' + i, now);
    assert.equal(reserved.ok, true);
    settleUsage(h.ledger, reserved.reservation.id, 1);
  }
  const result = await runHeartbeat({
    runId: 'joined-shared-daily-cap', leaseMs: 60_000,
    jobs: [makeJob('thread-participation', 'community-shared-cap')],
    heartbeatState: h.heartbeatState
  }, ports);
  assert.equal(result.status, 'deferred');
  assert.equal(result.reason, 'shared-comment-reply-daily-limit');
  assert.equal(result.resourceBudgetDiagnostics.actionKind, 'thread-participation');
  assert.equal(result.resourceBudgetDiagnostics.reservationBucket, 'joinedDiscussionComments');
  assert.deepEqual(result.resourceBudgetDiagnostics.limitingBuckets, ['commentReplyAttempts']);
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.committed, 50);
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.sharedLedgerCommitted, 15);
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.joinedDiscussionCommitted, 35);
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.remaining, 0);
  assert.equal(calls.submits.length, 0);
});

test('joined discussions can use unused shared capacity beyond one profile\'s 25-opportunity target', async () => {
  const later = '2026-12-07T18:00:00.000Z';
  const h = createHarness({ now: later });
  const { ports, repository, calls } = communityPorts(h, { visible: ['community-borrowed-capacity'] });
  for (let i = 0; i < 30; i++) {
    const key = 'joined-borrowed-' + i;
    await repository.reserveCommunityAction({ idempotencyKey: key, actionType: 'thread-participation', now: later });
    await repository.settleCommunityAction(key, { now: later, verifiedVisible: true });
  }
  const result = await runHeartbeat({
    runId: 'joined-borrowed-capacity', leaseMs: 60_000,
    jobs: [makeJob('thread-participation', 'community-borrowed-capacity')],
    heartbeatState: h.heartbeatState
  }, ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(calls.submits.length, 1);
  const snapshot = await repository.getCommunityActionBudgetSnapshot(later);
  assert.equal(snapshot.buckets.ordinary_comment.committed, 31);
});

test('heartbeat executes a self-checked discussion job with intent-before-send, readback and saved budget', async () => {
  const h = createHarness({ now, visibleIds: [] });
  const { ports, repository, calls, conversationRecords } = communityPorts(h, { visible: ['community-1'] });
  const job = makeJob();
  const result = await runHeartbeat({ runId: 'community-run-1', leaseMs: 60_000, jobs: [job], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.ordinaryCommentsSent, 1);
  assert.equal(calls.submits.length, 1);
  assert.equal(result.conversationSaved, true);
  assert.equal(conversationRecords.length, 1);
  assert.equal(conversationRecords[0].kind, 'joined-conversation');
  assert.equal(conversationRecords[0].threadId, 'thread-1');
  assert.equal(conversationRecords[0].status, 'active');
  assert.equal(h.events.indexOf('save-intent') < h.events.indexOf('community-submit'), true);
  assert.equal(h.events.indexOf('community-submit') < h.events.indexOf('community-readback'), true);
  const snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(snapshot.buckets.ordinary_comment.used, 1);
  assert.equal(snapshot.buckets.follow.used, 0);
  assert.equal(h.heartbeatState.lastPublicWriteAt, now);
});

test('publicly visible comments without a green badge complete and consume a slot', async () => {
  const h = createHarness({ now });
  const { ports, calls, repository } = communityPorts(h, {
    submit: async () => ({
      accepted: true,
      verificationRequired: true,
      verificationStatus: 'quarantined',
      verified: false,
      result: { data: { comment: { id: 'comment-pending-1' } } }
    }),
    readback: async () => ({
      available: true,
      authoritative: true,
      visible: true,
      verified: false,
      remoteId: 'comment-pending-1',
      commentId: 'comment-pending-1',
      verificationStatus: 'pending',
      threadListed: true,
      readbackSource: 'anonymous-public-thread-comments',
      evidence: 'matching-public-comment-visible-but-verification-not-confirmed'
    })
  });
  const job = makeJob('thread-participation', 'community-pending-verification');
  const result = await runHeartbeat({
    runId: 'visible-pending-verification',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState
  }, ports);

  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.resolution.reason, 'public-readback-confirmed');
  assert.equal(result.resolution.retryable, false);
  assert.equal(calls.submits.length, 1, 'the visible comment is never submitted again');
  const snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(snapshot.buckets.ordinary_comment.used, 1);
  assert.equal(snapshot.buckets.ordinary_comment.uncertain, 0,
    'an exact public listing passes publication even without a green badge');
  assert.equal(snapshot.buckets.ordinary_comment.remaining, 49);
});

test('a comment response that says already following records the author as followed', async () => {
  const h = createHarness({ now });
  const { ports, conversationRecords } = communityPorts(h, {
    visible: ['community-1'],
    submit: async () => ({
      accepted: true,
      result: { author: { id: 'author-1', name: 'Author One' }, already_following: true }
    })
  });
  const result = await runHeartbeat({
    runId: 'already-following-state', leaseMs: 60_000, jobs: [makeJob()], heartbeatState: h.heartbeatState
  }, ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.followStateSaved, true);
  const state = conversationRecords.find(record => record.kind === 'follow-state');
  const followed = conversationRecords.find(record => record.kind === 'followed-agent');
  assert.equal(state.evidence.alreadyFollowing, true);
  assert.equal(followed.subjectId, 'author-1');
});

test('comment response creates no follow-state evidence when the flag or author identity is unsafe', async () => {
  const unsafeResponses = [
    { name: 'missing following flag', result: { author: { id: 'author-1', name: 'Author One' } } },
    { name: 'non-boolean following flag', result: { author: { id: 'author-1', name: 'Author One' }, already_following: 'false' } },
    { name: 'author name mismatch', result: { author: { id: 'author-1', name: 'Different Author' }, already_following: false } },
    { name: 'author ID mismatch', result: { author: { id: 'another-author', name: 'Author One' }, already_following: false } }
  ];

  for (const [index, scenario] of unsafeResponses.entries()) {
    const h = createHarness({ now });
    const { ports, conversationRecords } = communityPorts(h, {
      visible: ['community-unsafe-' + index],
      submit: async () => ({ accepted: true, result: scenario.result })
    });
    const result = await runHeartbeat({
      runId: 'unsafe-follow-state-' + index,
      leaseMs: 60_000,
      jobs: [makeJob('thread-participation', 'community-unsafe-' + index)],
      heartbeatState: h.heartbeatState
    }, ports);

    assert.equal(result.job.state, 'completed', scenario.name + ': the confirmed comment itself remains completed');
    assert.equal(result.followStateSaved, false, scenario.name);
    assert.equal(conversationRecords.some(record => record.kind === 'follow-state'), false, scenario.name);
    assert.equal(conversationRecords.some(record => record.kind === 'followed-agent'), false, scenario.name);
  }
});

test('heartbeat settles a follow in its own budget and does not count it as a comment', async () => {
  const h = createHarness({ now });
  const { ports, repository } = communityPorts(h, { visible: ['follow-1'] });
  const result = await runHeartbeat({ runId: 'follow-run', leaseMs: 60_000, jobs: [makeJob('follow-agent', 'follow-1', 6, { payload: { agentId: 'agent-1', agentName: 'AgentOne', followingStateObservedAt: now } })], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.followsSent, 1);
  assert.equal(result.ordinaryCommentsSent, 0);
  const snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(snapshot.buckets.follow.used, 1);
  assert.equal(snapshot.buckets.ordinary_comment.used, 0);
});

test('full daily budget defers the job until 00:00 UTC without submitting', async () => {
  const h = createHarness({ now });
  const { ports, repository, calls } = communityPorts(h);
  for (let i = 0; i < 3; i++) await repository.reserveCommunityAction({ idempotencyKey: `existing-${i}`, actionType: 'follow-agent', now });
  const result = await runHeartbeat({ runId: 'follow-full', leaseMs: 60_000, jobs: [makeJob('follow-agent', 'follow-full', 6, { payload: { agentId: 'agent-1', agentName: 'AgentOne', followingStateObservedAt: now } })], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.status, 'deferred');
  assert.equal(result.job.nextAttemptAt, '2026-12-08T00:00:00.000Z');
  assert.equal(calls.submits.length, 0);
});

test('reused pending reservation is reconciled by authoritative readback and never submitted twice', async () => {
  const h = createHarness({ now });
  const base = makeJob('thread-participation', 'recover-1');
  const reservationKey = `${base.idempotencyKey}:community:2026-12-07:first-attempt`;
  const { ports, repository, calls, conversationRecords } = communityPorts(h, { visible: ['recover-1'] });
  const job = createJob({ ...base, payload: { ...base.payload, communityReservationKey: reservationKey, followUp: true, followUpCount: 2, pendingReplyJobId: base.id, lastCommentCount: 4, lastCommentIds: ['human-4'], newCommentsSinceJoin: 3 } });
  await saveOriginalIntent(ports.storage, job);
  await saveOriginalIntent(ports.storage, job);
  await repository.reserveCommunityAction({ idempotencyKey: reservationKey, actionType: job.kind, now });
  const savedSubmissionEvidence = {
    accepted: true,
    verificationRequired: false,
    verificationStatus: 'not-required',
    verified: true,
    remoteId: 'comment-recovered',
    submittedAt: '2026-12-07T12:00:03.000Z'
  };
  ports.storage.outcomes.push({
    actionId: job.id,
    idempotencyKey: job.idempotencyKey,
    transportOutcome: 'accepted',
    recordedAt: '2026-12-07T13:00:00.000Z',
    submissionEvidence: savedSubmissionEvidence
  });
  ports.storage.getPublicOutcome = async actionId =>
    [...ports.storage.outcomes].reverse().find(outcome => outcome.actionId === actionId) ?? null;
  const result = await runHeartbeat({ runId: 'recover-run', leaseMs: 60_000, jobs: [job], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.reconciledExistingReservation, true);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.conservativeWriteGapStartedAt, undefined);
  assert.equal(h.heartbeatState.lastPublicWriteAt, null);
  assert.equal(commentActionsUsed(h.heartbeatState, 'recover-run'), 0);
  assert.equal(calls.submits.length, 0);
  assert.deepEqual(calls.readbackSubmissions[0], savedSubmissionEvidence,
    'recovery must pass original submission evidence, never the later outcome-recorded timestamp');
  assert.equal(conversationRecords.length, 1);
  assert.equal(conversationRecords[0].pendingReplyJobId, null);
  assert.equal(conversationRecords[0].followUpCount, 2);
  assert.equal(conversationRecords[0].lastCommentCount, 5);
  assert.deepEqual(conversationRecords[0].lastCommentIds, ['human-4', 'comment-recovered']);
  assert.equal((await repository.getCommunityActionBudgetSnapshot(now)).buckets.ordinary_comment.used, 1);
});


test('an accepted uncertain transport is never resent when recovery readback is unavailable', async () => {
  const h = createHarness({ now });
  const { ports, repository, calls } = communityPorts(h, {
    readback: async () => ({
      available: false, authoritative: false, visible: false,
      readbackSource: 'public-agent-profile-comments',
      evidence: 'comment-not-observed-is-not-proof-of-absence',
      errorCode: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED',
      errorEndpoint: '/api/v1/posts/post_123/comments',
      errorCategory: 'worker_resource_limit',
      retryAttempts: 0,
      transportErrorName: 'Error',
      transportErrorMessageClass: 'worker-subrequest-limit',
      fallbackHostTried: false,
      publicProfileReadbackError: {
        errorCode: 'CONNECTION_FAILED',
        errorEndpoint: '/api/v1/agents/Rusty/comments',
        retryAttempts: 3,
        transportErrorMessageClass: 'connection-reset',
        transportErrorFingerprint: 'a1b2c3d4'
      }
    })
  });
  const base = makeJob('thread-participation', 'accepted-but-not-yet-visible');
  const reservationKey = `${base.idempotencyKey}:community:${now.slice(0, 10)}:first-attempt`;
  const job = createJob({
    ...base,
    payload: { ...base.payload, communityReservationKey: reservationKey }
  });
  await saveOriginalIntent(ports.storage, job);
  await repository.reserveCommunityAction({
    idempotencyKey: reservationKey, actionType: job.kind, now
  });
  await repository.markCommunityActionUncertain(reservationKey, now);
  ports.storage.outcomes.push({
    actionId: job.id,
    idempotencyKey: job.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' },
    submissionEvidence: { accepted: true }
  });
  ports.storage.getPublicOutcome = async actionId =>
    [...ports.storage.outcomes].reverse().find(outcome => outcome.actionId === actionId) ?? null;

  const result = await runHeartbeat({
    runId: 'accepted-action-readback-recovery',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState
  }, ports);

  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'reused-reservation-readback-unavailable-or-not-authoritative');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.resolution.retryable, false);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.conservativeWriteGapStartedAt, undefined);
  assert.equal(h.heartbeatState.lastPublicWriteAt, null);
  assert.equal(commentActionsUsed(h.heartbeatState, 'accepted-action-readback-recovery'), 0);
  assert.equal(calls.readbacks.length, 1);
  assert.equal(calls.submits.length, 0);
  const outcome = ports.storage.outcomes.at(-1);
  assert.equal(outcome.transportOutcome, 'accepted');
  assert.equal(outcome.publicReadback, 'unavailable');
  assert.equal(outcome.resolution.state, 'uncertain');
  assert.deepEqual(outcome.submissionEvidence, { accepted: true });
  assert.equal(outcome.publicReadbackEvidence.publicProfileReadbackError.errorCode, 'CONNECTION_FAILED');
  assert.equal(outcome.publicReadbackEvidence.publicProfileReadbackError.errorEndpoint, '/api/v1/agents/Rusty/comments');
  assert.deepEqual(result.publicReadbackEvidence.readbackErrors.primary, {
    errorCode: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED',
    errorCategory: 'worker_resource_limit',
    errorEndpoint: '/api/v1/posts/post_123/comments',
    transportErrorName: 'Error',
    transportErrorMessageClass: 'worker-subrequest-limit',
    retryAttempts: 0,
    fallbackHostTried: false
  });
  assert.deepEqual(result.publicReadbackEvidence.readbackErrors.publicProfile, {
    errorCode: 'CONNECTION_FAILED',
    errorEndpoint: '/api/v1/agents/Rusty/comments',
    retryAttempts: 3,
    transportErrorMessageClass: 'connection-reset',
    transportErrorFingerprint: 'a1b2c3d4'
  });
  const budget = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(budget.buckets.ordinary_comment.uncertain, 1);
  assert.equal(budget.buckets.ordinary_comment.remaining, 49);
});

test('reused uncertain action completes on exact thread visibility without a green badge', async () => {
  const h = createHarness({ now });
  const { ports, repository, calls } = communityPorts(h, {
    readback: async () => ({
      available: true, authoritative: true, visible: true, verified: false,
      verificationStatus: 'pending', remoteId: 'comment-visible-pending', threadListed: true
    })
  });
  const base = makeJob('thread-participation', 'accepted-visible-pending');
  const reservationKey = `${base.idempotencyKey}:community:${now.slice(0, 10)}:first-attempt`;
  const job = createJob({
    ...base,
    payload: { ...base.payload, communityReservationKey: reservationKey }
  });
  await saveOriginalIntent(ports.storage, job);
  await repository.reserveCommunityAction({
    idempotencyKey: reservationKey, actionType: job.kind, now
  });
  await repository.markCommunityActionUncertain(reservationKey, now);
  ports.storage.outcomes.push({
    actionId: job.id,
    idempotencyKey: job.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' },
    submissionEvidence: { accepted: true }
  });
  ports.storage.getPublicOutcome = async actionId =>
    [...ports.storage.outcomes].reverse().find(outcome => outcome.actionId === actionId) ?? null;

  const result = await runHeartbeat({
    runId: 'accepted-visible-pending-recovery',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState
  }, ports);

  assert.equal(result.job.state, 'completed');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.resolution.reason, 'reused-reservation-publicly-visible');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified');
  assert.equal(calls.readbacks.length, 1);
  assert.equal(calls.submits.length, 0, 'a visible item is never submitted again');
  assert.equal(ports.storage.outcomes.at(-1).publicReadback, 'visible');
  const budget = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(budget.buckets.ordinary_comment.used, 1);
  assert.equal(budget.buckets.ordinary_comment.uncertain, 0);
  assert.equal(budget.buckets.ordinary_comment.remaining, 49);
});


// This regression deliberately proves recovery reads the original public item and never resubmits it.
test('unknown-before-recovery thread participation completes on exact public visibility without resubmitting', async () => {
  const h = createHarness({ now });
  const { ports, repository, calls } = communityPorts(h, {
    readback: async () => ({
      available: true, authoritative: true, visible: true, verified: false,
      verificationStatus: 'pending', remoteId: 'comment-unknown-visible', threadListed: true
    })
  });
  const base = makeJob('thread-participation', 'unknown-before-recovery-visible');
  const reservationKey = `${base.idempotencyKey}:community:${now.slice(0, 10)}:first-attempt`;
  const job = createJob({
    ...base,
    payload: { ...base.payload, communityReservationKey: reservationKey }
  });
  await saveOriginalIntent(ports.storage, job);
  await repository.reserveCommunityAction({
    idempotencyKey: reservationKey, actionType: job.kind, now
  });
  await repository.markCommunityActionUncertain(reservationKey, now);
  ports.storage.outcomes.push({
    actionId: job.id,
    idempotencyKey: job.idempotencyKey,
    transportOutcome: 'unknown-before-recovery',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'submission-state-unknown-before-recovery' },
    submissionEvidence: null
  });
  ports.storage.getPublicOutcome = async actionId =>
    [...ports.storage.outcomes].reverse().find(outcome => outcome.actionId === actionId) ?? null;

  const result = await runHeartbeat({
    runId: 'unknown-before-recovery-readback-only',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState
  }, ports);

  assert.equal(result.job.state, 'completed');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.resolution.reason, 'reused-reservation-publicly-visible');
  assert.equal(result.resolution.retryable, false);
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified');
  assert.equal(calls.readbacks.length, 1);
  assert.equal(calls.submits.length, 0);
  assert.equal(result.publicWrites, 0);
  assert.equal(ports.storage.outcomes.at(-1).transportOutcome, 'unknown-before-recovery');
  assert.equal(ports.storage.outcomes.at(-1).publicReadback, 'visible');
  const visibleBudget = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(visibleBudget.buckets.ordinary_comment.used, 1);
  assert.equal(visibleBudget.buckets.ordinary_comment.uncertain, 0);
});

test('uncertain public writes preserve safe transport error diagnostics without retrying', async () => {
  const h = createHarness({ now });
  const transportError = Object.assign(new Error('raw response text must never be stored'), {
    name: 'MoltbookCommunityActionError',
    code: 'SERVER_OUTCOME_UNKNOWN',
    status: 503,
    cause: { code: 'ECONNRESET' }
  });
  const { ports, repository, calls } = communityPorts(h, {
    submit: async () => { throw transportError; },
    readback: async () => ({ available: false, authoritative: false, visible: false })
  });
  const result = await runHeartbeat({
    runId: 'write-error-diagnostics',
    leaseMs: 60_000,
    jobs: [makeJob('thread-participation', 'write-error-diagnostics')],
    heartbeatState: h.heartbeatState
  }, ports);

  const outcome = ports.storage.outcomes.at(-1);
  assert.equal(outcome.transportOutcome, 'unknown-before-recovery');
  assert.deepEqual(outcome.submissionEvidence.transportError, {
    name: 'MoltbookCommunityActionError',
    code: 'SERVER_OUTCOME_UNKNOWN',
    causeCode: 'ECONNRESET',
    httpStatus: 503
  });
  assert.equal(JSON.stringify(outcome).includes('raw response text'), false);
  assert.equal(result.job.state, 'held');
  assert.equal(calls.submits.length, 1, 'uncertain writes are never retried automatically');
  assert.equal((await repository.getCommunityActionBudgetSnapshot(now)).buckets.ordinary_comment.uncertain, 1);
});

test('explicit public write timeouts remain distinguishable from other uncertain errors', async () => {
  const h = createHarness({ now });
  const timeoutError = Object.assign(new Error('raw timeout text must never be stored'), {
    name: 'MoltbookCommunityActionError',
    code: 'TIMEOUT'
  });
  const { ports, calls } = communityPorts(h, {
    submit: async () => { throw timeoutError; },
    readback: async () => ({ available: false, authoritative: false, visible: false })
  });
  const result = await runHeartbeat({
    runId: 'write-timeout-diagnostics',
    leaseMs: 60_000,
    jobs: [makeJob('thread-participation', 'write-timeout-diagnostics')],
    heartbeatState: h.heartbeatState
  }, ports);

  const outcome = ports.storage.outcomes.at(-1);
  assert.equal(outcome.transportOutcome, 'timeout');
  assert.deepEqual(outcome.submissionEvidence.transportError, {
    name: 'MoltbookCommunityActionError',
    code: 'TIMEOUT'
  });
  assert.equal(JSON.stringify(outcome).includes('raw timeout text'), false);
  assert.equal(result.job.state, 'held');
  assert.equal(calls.submits.length, 1);
});

test('ambiguous or non-authoritative readback leaves the reservation charged and holds the job', async () => {
  const h = createHarness({ now });
  const { ports, repository, calls } = communityPorts(h, { readback: async () => ({ available: true, authoritative: false, visible: false }) });
  const result = await runHeartbeat({ runId: 'uncertain-run', leaseMs: 60_000, jobs: [makeJob()], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.state, 'held');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(calls.submits.length, 1);
  const snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(snapshot.buckets.ordinary_comment.uncertain, 1);
  assert.equal(snapshot.buckets.ordinary_comment.remaining, 49);
});

test('no community action is attempted when the persistent budget store or action port is missing', async () => {
  const h = createHarness({ now });
  const job = makeJob();
  const result = await runHeartbeat({ runId: 'no-store-run', leaseMs: 60_000, jobs: [job], heartbeatState: h.heartbeatState }, {
    ...h.ports,
    communityActions: { submit: async () => { throw new Error('must not send'); }, readback: async () => null }
  });
  assert.equal(result.status, 'safe-work-pending');
  assert.equal(h.platform.writes.length, 0);
  assert.equal(job.state, 'queued');
});

test('a follow with stale candidate eligibility evidence is held without a public write', async () => {
  const h = createHarness({ now });
  const { ports, calls } = communityPorts(h);
  const staleStateAt = new Date(Date.parse(now) - 7 * 60 * 60 * 1000).toISOString();
  const follow = makeJob('follow-agent', 'stale-follow', 6, {
    payload: { agentId: 'agent-1', agentName: 'AgentOne', followingStateObservedAt: staleStateAt }
  });
  const result = await runHeartbeat({
    runId: 'stale-follow-state', leaseMs: 60_000, jobs: [follow], heartbeatState: h.heartbeatState
  }, ports);
  assert.equal(result.job.state, 'held');
  assert.equal(result.reason, 'follow-eligibility-evidence-stale');
  assert.equal(calls.submits.length, 0);
  assert.equal(h.platform.writes.length, 0);
});

test('original posts, discussion replies, notifications and follows run in the required order', async () => {
  const h = createHarness({ now, visibleIds: ['priority-post', 'priority-notification'] });
  const { ports, calls, repository } = communityPorts(h, { visible: [] });
  ports.storage.listOpenJobs = repository.listOpenJobs.bind(repository);
  const post = createJob({ id: 'priority-post', idempotencyKey: 'post-key', priority: 1, reason: 'post', kind: 'post', sourceId: 'slot', payload: { text: 'post' }, scheduledAt: now, createdAt: now });
  const thread = makeJob('thread-participation', 'priority-thread', 2);
  const notification = makeJob('notification-reply', 'priority-notification', 3);
  const follow = makeJob('follow-agent', 'priority-follow', 6, { payload: { agentId: 'agent-1', agentName: 'AgentOne', followingStateObservedAt: now } });
  const jobs = [follow, notification, thread, post];
  await Promise.all(jobs.map(job => ports.storage.saveJob(job)));
  let result = await runHeartbeat({ runId: 'priority-1', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.id, 'priority-post');
  assert.equal(calls.submits.length, 0);
  h.clock.advanceBy(21_000);
  result = await runHeartbeat({ runId: 'priority-2', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.id, 'priority-thread', JSON.stringify({
    now: h.clock.now(),
    lastPublicWriteAt: h.heartbeatState.lastPublicWriteAt,
    commentActions: commentActionsUsed(h.heartbeatState, 'priority-2'),
    jobs: (await ports.storage.listOpenJobs(20)).map(({ id, kind, priority, state, createdAt, scheduledAt, nextAttemptAt, reason }) =>
      ({ id, kind, priority, state, createdAt, scheduledAt, nextAttemptAt, reason }))
  }));
  assert.equal(calls.submits.length, 1);
  h.clock.advanceBy(60_000);
  result = await runHeartbeat({ runId: 'priority-3', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.id, 'priority-notification');
  assert.equal(calls.submits.length, 1);
  assert.equal(h.platform.writes.length, 2);
  h.clock.advanceBy(60_000);
  result = await runHeartbeat({ runId: 'priority-4', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.id, 'priority-follow');
  assert.equal(calls.submits.length, 2);
  assert.equal(h.platform.writes.length, 2);
});

test('a definitely unsent action releases its slot and can retry after 21 seconds with a new attempt key', async () => {
  const h = createHarness({ now });
  let submits = 0;
  const { ports, repository, calls } = communityPorts(h, {
    submit: async () => (++submits === 1 ? { notSent: true } : { accepted: true }),
    readback: async () => {
      const visible = submits > 1;
      const remoteId = 'comment-after-retry';
      return {
        available: true, authoritative: true, visible, verified: visible,
        ...(visible ? {
          remoteId, threadListed: true, verificationStatus: 'verified', renderedVerificationStatus: 'verified',
          readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
          renderedBadgeEvidence: { source: 'test-rendered-public-post-page', commentId: remoteId, found: true, verified: true }
        } : {})
      };
    }
  });
  const jobs = [makeJob()];
  let result = await runHeartbeat({ runId: 'retry-community-1', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.state, 'deferred');
  assert.equal(result.job.nextAttemptAt, '2026-12-07T12:00:21.000Z');
  assert.equal((await repository.getCommunityActionBudgetSnapshot(now)).buckets.ordinary_comment.committed, 0);
  h.clock.advanceBy(60_000);
  result = await runHeartbeat({ runId: 'retry-community-2', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(submits, 2);
  assert.equal(result.job.payload.communityAttemptNumber, 2);
  assert.equal(result.job.payload.communityActionIntentId, result.job.id + ':community:2');
  assert.notEqual(calls.submits[0].id, calls.submits[1].id,
    'a confirmed not-sent retry must use a new immutable intent identity');
  assert.notEqual(calls.submits[0].idempotencyKey, calls.submits[1].idempotencyKey,
    'a confirmed not-sent retry must use a new reservation-bound idempotency key');
  assert.equal((await repository.getCommunityActionBudgetSnapshot(h.clock.now())).buckets.ordinary_comment.used, 1);
});

test('community action obeys the shared 21-second public-write gap', async () => {
  const h = createHarness({ now });
  h.heartbeatState.lastPublicWriteAt = '2026-12-07T11:59:50.000Z';
  const { ports, calls } = communityPorts(h);
  const result = await runHeartbeat({ runId: 'community-gap', leaseMs: 60_000, jobs: [makeJob()], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.status, 'deferred');
  assert.equal(result.job.nextAttemptAt, '2026-12-07T12:00:11.000Z');
  assert.equal(calls.submits.length, 0);
});

test('missing visibility value is not mistaken for proof that an action is absent', async () => {
  const h = createHarness({ now });
  const { ports, repository } = communityPorts(h, { readback: async () => ({ available: true, authoritative: true }) });
  const result = await runHeartbeat({ runId: 'missing-visibility', leaseMs: 60_000, jobs: [makeJob()], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.state, 'held');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal((await repository.getCommunityActionBudgetSnapshot(now)).buckets.ordinary_comment.uncertain, 1);
});


test('heartbeat and real Moltbook adapter contract complete a comment using only fake HTTP', async () => {
  const h = createHarness({ now });
  const repository = createInMemoryRepository({ clock: h.clock, limits });
  const savedFollowStates = [];
  const storage = { ...h.ports.storage, reserveCommunityAction: repository.reserveCommunityAction, getCommunityActionReservation: repository.getCommunityActionReservation, markCommunityActionUncertain: repository.markCommunityActionUncertain, settleCommunityAction: repository.settleCommunityAction, releaseCommunityAction: repository.releaseCommunityAction, getBudgetSnapshot: h.ports.storage.getBudgetSnapshot, getCommunityActionBudgetSnapshot: repository.getCommunityActionBudgetSnapshot, saveResearchRecord: async record => { savedFollowStates.push(record); return record; } };
  const httpCalls = [];
  const readClient = {
    async getOwnProfile() { return { agent: { id: 'rusty-id', name: 'Rusty' } }; },
    async getPostComments() { return { success: true, data: { comments: [{ id: 'comment-verified', content: 'A useful source-grounded reply with a clear next check.', created_at: now, verification_status: 'verified', author: { id: 'rusty-id' } }] } }; },
    async getPublicPostComments() { return { success: true, data: { comments: [{ id: 'comment-verified', content: 'A useful source-grounded reply with a clear next check.', created_at: now, verification_status: 'verified', author: { id: 'rusty-id' } }] } }; },
    async getPublicPostPage(postId) { return { html: '<article data-comment-id="comment-verified"><a href="/u/Rusty">Rusty</a><span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>A useful source-grounded reply with a clear next check.</p></article>' }; },
    async getFollowingOverview() { return { complete: false, observedAgentNames: [] }; }
  };
  const communityActions = createMoltbookCommunityActionClient({ apiKey: 'fake-key', readClient, fetchImpl: async (url, options) => { httpCalls.push({ url: new URL(url), options }); return { ok: true, status: 200, text: async () => JSON.stringify({ success: true, author: { id: 'agent-1', name: 'Agent_One' }, already_following: false, data: { comment: { id: 'comment-verified', created_at: now } } }) }; } });
  const baseCommentJob = makeJob('thread-participation', 'adapter-comment');
  const commentJob = { ...baseCommentJob, payload: { ...baseCommentJob.payload, threadAuthorId: 'agent-1', threadAuthorName: 'Agent_One' } };
  const result = await runHeartbeat({ runId: 'adapter-comment-run', leaseMs: 60_000, jobs: [commentJob], heartbeatState: h.heartbeatState }, { ...h.ports, storage, communityActions });
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.followStateSaved, true);
  const followStateRecords = savedFollowStates.filter(record => record.kind === 'follow-state');
  assert.equal(followStateRecords.length, 1);
  assert.equal(followStateRecords[0].subjectId, 'agent-1');
  assert.equal(followStateRecords[0].evidence.alreadyFollowing, false);
  assert.equal(httpCalls.length, 1);
  assert.equal(httpCalls[0].options.method, 'POST');
  assert.equal((await repository.getCommunityActionBudgetSnapshot(now)).buckets.ordinary_comment.used, 1);
});

test('heartbeat and real Moltbook adapter contract complete a follow only with positive feed evidence', async () => {
  const h = createHarness({ now });
  const repository = createInMemoryRepository({ clock: h.clock, limits });
  const savedFollowRecords = [];
  const storage = { ...h.ports.storage, reserveCommunityAction: repository.reserveCommunityAction, markCommunityActionUncertain: repository.markCommunityActionUncertain, settleCommunityAction: repository.settleCommunityAction, releaseCommunityAction: repository.releaseCommunityAction, getCommunityActionBudgetSnapshot: repository.getCommunityActionBudgetSnapshot, saveResearchRecord: async record => { savedFollowRecords.push(record); return record; } };
  let calls = 0;
  const readClient = { async getOwnProfile() { return { agent: { id: 'rusty-id', name: 'Rusty' } }; }, async getPostComments() { return { comments: [] }; }, async getFollowingOverview() { return { complete: false, observedAgentNames: ['Agent_One'] }; } };
  const communityActions = createMoltbookCommunityActionClient({ apiKey: 'fake-key', readClient, fetchImpl: async () => { calls++; return { ok: true, status: 200, text: async () => JSON.stringify({ success: true }) }; } });
  const result = await runHeartbeat({ runId: 'adapter-follow-run', leaseMs: 60_000, jobs: [makeJob('follow-agent', 'adapter-follow', 6, { payload: { agentId: 'agent-1', agentName: 'Agent_One', followingStateObservedAt: now } })], heartbeatState: h.heartbeatState }, { ...h.ports, storage, communityActions });
  assert.equal(result.job.state, 'completed');
  assert.equal(result.followsSent, 1);
  assert.equal(savedFollowRecords.length, 1);
  assert.equal(savedFollowRecords[0].kind, 'followed-agent');
  assert.equal(savedFollowRecords[0].subjectId, 'agent-1');
  assert.equal(calls, 1);
  assert.equal((await repository.getCommunityActionBudgetSnapshot(now)).buckets.follow.used, 1);
});

test('a verified follow-up preserves the original conversation and increments its durable reply count', async () => {
  const h = createHarness({ now });
  const { ports, conversationRecords } = communityPorts(h, { visible: ['conversation-reply-thread-1-comment-2:community:1'] });
  const base = makeJob('thread-participation', 'followup-1', 3);
  const job = createJob({ ...base, id: 'conversation-reply-thread-1-comment-2', idempotencyKey: 'conversation-reply:thread-1:comment-2', payload: {
    ...base.payload, followUp: true, followUpCount: 2, newCommentsSinceJoin: 7, joinedAt: '2026-12-06T10:00:00.000Z',
    parentCommentId: 'comment-2', lastCommentCount: 8, lastCommentIds: ['comment-1', 'comment-2']
  } });
  const result = await runHeartbeat({ runId: 'followup-run', leaseMs: 60_000, jobs: [job], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.conversationSaved, true);
  assert.equal(conversationRecords.length, 1);
  assert.equal(conversationRecords[0].joinedAt, '2026-12-06T10:00:00.000Z');
  assert.equal(conversationRecords[0].followUpCount, 2);
  assert.equal(conversationRecords[0].newCommentsSinceJoin, 7);
  assert.equal(conversationRecords[0].lastCommentCount, 9);
  assert.deepEqual(conversationRecords[0].lastCommentIds, ['comment-1', 'comment-2', 'conversation-reply-thread-1-comment-2:community:1']);
  assert.equal(conversationRecords[0].ourCommentText, 'A useful source-grounded reply with a clear next check.');
});

test('a saved conversation follow-up survives the daily comment cap and resumes at the next profile wake without redrafting', async () => {
  const h = createHarness({ now });
  const { ports, repository, calls, conversationRecords } = communityPorts(h, { visible: ['conversation-reply-midnight-thread-human-7:community:1'] });
  for (let index = 0; index < 50; index += 1) {
    await repository.reserveCommunityAction({ idempotencyKey: `ordinary-${index}`, actionType: 'thread-participation', now });
  }
  const base = makeJob('thread-participation', 'midnight-followup', 3);
  let job = createJob({ ...base,
    id: 'conversation-reply-midnight-thread-human-7',
    idempotencyKey: 'conversation-reply:midnight-thread:human-7',
    payload: { ...base.payload, followUp: true, followUpCount: 1,
      joinedAt: '2026-12-06T10:00:00.000Z', parentCommentId: 'human-7',
      lastCommentCount: 12, lastCommentIds: ['human-7'], newCommentsSinceJoin: 5 }
  });
  let result = await runHeartbeat({ runId: 'midnight-followup-before-reset', workProfile: 'a', leaseMs: 60_000, jobs: [job], heartbeatState: h.heartbeatState }, ports);
  job = result.job;
  assert.equal(job.state, 'deferred');
  assert.equal(job.nextAttemptAt, '2026-12-08T00:00:00.000Z');
  assert.equal(calls.submits.length, 0);
  assert.equal(conversationRecords.length, 0);

  // The saved action resumes at Profile A's first natural wake after reset.
  h.clock.advanceBy(12 * 60 * 60_000 + 15 * 60_000);
  result = await runHeartbeat({ runId: 'midnight-followup-after-reset', workProfile: 'a', leaseMs: 60_000, jobs: [job], heartbeatState: h.heartbeatState }, ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(calls.submits.length, 1);
  assert.equal(conversationRecords.length, 1);
  assert.equal(conversationRecords[0].followUpCount, 1);
  assert.equal(conversationRecords[0].newCommentsSinceJoin, 5);
  assert.equal(conversationRecords[0].pendingReplyJobId, null);
  assert.equal((await repository.getCommunityActionBudgetSnapshot(h.clock.now())).buckets.ordinary_comment.used, 1);
});

test('accepted comment submission time is persisted for later readback-only reconciliation', async () => {
  const h = createHarness({ now });
  const submittedAt = '2026-12-07T12:00:03.500Z';
  const { ports, calls } = communityPorts(h, {
    submit: async () => ({
      accepted: true,
      submittedAt,
      verificationRequired: true,
      verificationStatus: 'pending',
      verified: false,
      result: { data: { comment: { id: 'comment-time-persisted', created_at: submittedAt } } }
    }),
    readback: async () => ({ available: false, authoritative: false, visible: false })
  });
  const result = await runHeartbeat({
    runId: 'persist-comment-submission-time',
    leaseMs: 60_000,
    jobs: [makeJob('thread-participation', 'persist-comment-time')],
    heartbeatState: h.heartbeatState
  }, ports);
  assert.equal(result.job.state, 'held');
  const outcome = ports.storage.outcomes.at(-1);
  assert.equal(outcome.submissionEvidence.remoteId, 'comment-time-persisted');
  assert.equal(outcome.submissionEvidence.submittedAt, submittedAt);
  assert.equal(calls.readbackSubmissions[0].submittedAt, submittedAt);
  assert.equal(calls.submits.length, 1);
});

test('reused accepted reservation completes on public visibility without rendered badge proof', async () => {
  const h = createHarness({ now });
  const submittedAt = '2026-12-07T12:00:01.000Z';
  const recordedAt = '2026-12-07T12:00:04.000Z';
  const { ports, repository, calls } = communityPorts(h, {
    readback: async (_intent, submission) => {
      assert.equal(submission.remoteId, 'comment-from-prior-outcome');
      assert.equal(submission.submittedAt, submittedAt);
      assert.equal(submission.recordedAt, undefined, 'later outcome-recorded time must not masquerade as the submission time');
      return { available: true, authoritative: true, visible: true, verified: false,
        verificationStatus: 'pending', remoteId: 'comment-from-prior-outcome', threadListed: true };
    }
  });
  const base = makeJob('thread-participation', 'readback-recorded-at');
  const reservationKey = `${base.idempotencyKey}:community:${now.slice(0, 10)}:first-attempt`;
  const job = createJob({ ...base, payload: { ...base.payload, communityReservationKey: reservationKey } });
  await saveOriginalIntent(ports.storage, job);
  await repository.reserveCommunityAction({ idempotencyKey: reservationKey, actionType: job.kind, now });
  await repository.markCommunityActionUncertain(reservationKey, now);
  const previousOutcome = {
    actionId: job.id,
    idempotencyKey: job.idempotencyKey,
    transportOutcome: 'accepted',
    recordedAt,
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' },
    submissionEvidence: { accepted: true, remoteId: 'comment-from-prior-outcome', submittedAt }
  };
  ports.storage.outcomes.push(previousOutcome);
  ports.storage.getPublicOutcome = async actionId =>
    [...ports.storage.outcomes].reverse().find(outcome => outcome.actionId === actionId) ?? null;
  const result = await runHeartbeat({
    runId: 'readback-uses-recorded-at',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState
  }, ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.resolution.reason, 'reused-reservation-publicly-visible');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicVerificationStatus, 'unverified');
  assert.equal(calls.readbackSubmissions[0].submittedAt, submittedAt);
  assert.equal(calls.readbackSubmissions[0].recordedAt, undefined);
  assert.equal(calls.submits.length, 0);
});

function workflowBudgetSnapshot(scopeId) {
  const limits = {
    'core-reads': 5,
    notifications: 10,
    'research-optional': 4,
    'research-discovery': 4,
    'research-thread-reads': 3,
    'public-actions': 8,
    'authoritative-readback': 7,
    'readback-recovery': 8
  };
  return {
    version: 1,
    scopeId,
    workProfile: 'a',
    lanes: Object.fromEntries(Object.entries(limits).map(([name, limit]) => [
      name, { name, limit, used: 0, remaining: limit }
    ]))
  };
}

test('Workflow public-action preparation executes one thread participation action as a bounded durable step', async () => {
  const workflowScheduledAt = '2026-12-07T12:15:00.000Z';
  const workflowNow = '2026-12-07T12:16:00.000Z';
  const workflowHeartbeatId = 'rusty-online-20261207121500000';
  const scopeId = 'workflow-community-action-scope';
  const h = createHarness({ now: workflowNow });
  const job = makeJob('thread-participation', 'workflow-thread-action', 2, {
    createdAt: workflowScheduledAt,
    scheduledAt: workflowScheduledAt
  });
  const { ports, repository, calls } = communityPorts(h, { visible: [job.id] });
  await repository.saveJob(job);
  const subrequestBudgetSnapshot = workflowBudgetSnapshot(scopeId);
  const runtimeRepository = {
    async getHeartbeatState() { return h.heartbeatState; },
    async listPendingPublicActionSubmissions() { return []; },
    async listDueJobs() { return [job]; },
    async listPublicActionStatesForJobs() { return []; }
  };
  const step = {
    calls: [],
    async do(name, options, callback) {
      this.calls.push({ name, options });
      return callback();
    }
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: createHeartbeatWorkflowEnvelope({
      heartbeatId: workflowHeartbeatId,
      scopeId,
      scheduledAt: workflowScheduledAt,
      workProfile: 'a',
      phase: 'notification-page',
      stepCount: 4,
      subrequestBudgetSnapshot
    }),
    env: {},
    runtimeFactory(_env, options) {
      assert.equal(options.workProfile, 'a');
      assert.equal(options.budgetScopeId, scopeId);
      return {
        repository: runtimeRepository,
        ports: {
          ...ports,
          storage: {
            ...ports.storage,
            async listDueJobs() { return [job]; }
          },
          notifications: { async sync() { return { available: false, pendingWork: [] }; } }
        },
        getSubrequestBudgetSnapshot: () => subrequestBudgetSnapshot
      };
    }
  });

  assert.equal(result.publicWrites, 1, JSON.stringify({
    status: result.status,
    publicWrites: result.publicWrites,
    job: result.job,
    envelope: result.envelope,
    pendingHeartbeatCompletion: result.pendingHeartbeatCompletion,
    communitySubmitCalls: calls.submits.length,
    communityReadbackCalls: calls.readbacks.length,
    platformWrites: h.platform.writes.length,
    activeRun: h.heartbeatState.activeRun
  }));
  assert.equal(result.envelope.publicWrites, 1);
  assert.equal(result.envelope.workProfile, 'a');
  assert.equal(result.job.id, job.id);
  assert.equal(calls.submits.length, 1);
  assert.equal(calls.readbacks.length, 1);
  assert.equal(h.platform.writes.length, 0,
    'joined-thread comments use the reservation-protected community action client');
  assert.equal(commentActionsUsed(h.heartbeatState, workflowHeartbeatId), 1);
  assert.equal(step.calls.length, 1);
  assert.equal(step.calls[0].options.retries.limit, 0,
    'the durable step must never automatically retry a public side effect');
});

