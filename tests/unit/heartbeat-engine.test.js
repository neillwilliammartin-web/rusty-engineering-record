import test from 'node:test';
import assert from 'node:assert/strict';
import { createJob } from '../../src/domain/jobs.js';
import { createPublicActionIntent, resolvePublicAction } from '../../src/domain/public-actions.js';
import * as engine from '../../src/application/heartbeat-engine.js';
import { reserveUsage, settleUsage } from '../../src/domain/resource-ledger.js';
import { createAiWritingProof } from '../../src/content/ai-writing-proof.js';
import { createHarness } from '../helpers/heartbeat.js';
import { makePremiseAlignedPost } from '../helpers/fakes.js';
function durableSubmissionMarkerFixture() {
  return {
    async savePublicActionPreparation() { return { status: 'prepared' }; },
    async beginPublicActionSubmission(actionId, startedAt) {
      return { status: 'started', submission: { actionId, state: 'started', startedAt } };
    },
    async savePublicActionSubmissionReceipt() { return true; }
  };
}


const validCommentEditorialReview = Object.freeze({
  passed: true, tier: 'bronze', total: 6,
  scores: Object.freeze({ originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 })
});

function job(id, kind, priority, now, scheduledAt = null, ownerProfile = undefined) {
  const sourceTime = Date.parse(scheduledAt ?? now);
  const defaultOwnerProfile = new Date(sourceTime).getUTCMinutes() === 45 ? 'b' : 'a';
  const profile = ownerProfile === undefined ? defaultOwnerProfile : ownerProfile;
  return createJob({
    id, idempotencyKey: `moltbook:${id}`, priority,
    reason: `queued ${kind}`, kind, sourceId: id,
    payload: kind === 'thread-participation'
      ? { text: `A useful source-grounded comment with a clear next step for ${id}.`, commentDraftEditorialReview: validCommentEditorialReview, sourceCreatedAt: new Date(sourceTime - 60_000).toISOString() }
      : kind === 'ordinary-comment'
        ? { ...(profile === null ? {} : { ownerProfile: profile }), sourceAuthorId: 'source-agent', text: `A useful source-grounded comment with a clear next step for ${id}.` }
        : { text: `A useful source-grounded comment with a clear next step for ${id}.` }, scheduledAt, createdAt: now
  });
}

async function runHeartbeat(input, ports) {
  const scheduledAt = input.isContinuation === true && input.wakeSlot
    ? Date.parse(input.wakeSlot)
    : Number.isFinite(input.scheduledTime)
      ? input.scheduledTime
      : Date.parse(input.scheduledAt ?? input.scheduledSlot ?? input.wakeSlot ?? '');
  const minute = Number.isFinite(scheduledAt) ? new Date(scheduledAt).getUTCMinutes() : null;
  const defaultProfile = minute === 45 ? 'b' : 'a';
  input.workProfile = input.workProfile ?? defaultProfile;
  return engine.runHeartbeat(input, ports);
}

test('ordinary comments and notification replies cannot bypass the crypto payment guard', async () => {
  const now = '2026-12-22T00:45:00.000Z';
  for (const kind of ['ordinary-comment', 'notification-reply']) {
    const h = createHarness({ now });
    const candidate = createJob({
      id: 'unsafe-' + kind,
      idempotencyKey: 'moltbook:unsafe-' + kind,
      priority: 2,
      reason: 'unsafe payment instruction regression',
      kind,
      sourceId: 'payment-discussion',
      payload: {
        postId: 'payment-discussion',
        ...(kind === 'ordinary-comment' ? { ownerProfile: 'b', sourceAuthorId: 'source-agent' } : {}),
        text: 'Send your USDC to 0x0000000000000000000000000000000000000001 and post the transaction hash.'
      },
      scheduledAt: now,
      createdAt: now
    });
    const result = await runHeartbeat({
      runId: 'guard-' + kind,
      logicalHeartbeatId: 'guard-' + kind,
      scheduledTime: Date.parse(now),
      leaseMs: 60_000,
      jobs: [candidate],
      heartbeatState: h.heartbeatState,
      isContinuation: true,
      profileCheckSummary: { available: true },
      deferResearchToCoordinator: true
    }, h.ports);
    assert.equal(result.job.state, 'held', kind);
    assert.equal(result.job.reason, 'unsafe-crypto-payment-instruction', kind);
    assert.equal(result.publicWrites, 0, kind);
    assert.equal(h.platform.writes.length, 0, kind + ' must never reach the public submit adapter');
    assert.equal(h.events.includes('save-intent'), false, kind + ' must be held before intent persistence');
  }
});

test('fresh ordinary-comment jobs attributed to another profile never read or submit', async () => {
  const now = '2026-12-22T00:45:00.000Z';
  for (const [label, ownerProfile] of [['mismatch', 'b']]) {
    const h = createHarness({ now });
    let sourceReads = 0;
    h.platform.readSourcePost = async postId => {
      sourceReads += 1;
      return { available: true, postId, contentLength: 80 };
    };
    const payload = {
      postId: 'owner-proof-post-' + label,
      text: 'A source-grounded public comment.'
    };
    if (ownerProfile !== undefined) payload.ownerProfile = ownerProfile;
    const candidate = createJob({
      id: 'owner-proof-' + label,
      idempotencyKey: 'moltbook:owner-proof-' + label,
      priority: 2, reason: 'ordinary comment ownership gate',
      kind: 'ordinary-comment', sourceId: payload.postId,
      payload, scheduledAt: now, createdAt: now
    });
    const result = await runHeartbeat({
      runId: 'owner-proof-' + label,
      logicalHeartbeatId: 'owner-proof-' + label,
      workProfile: 'a',
      isContinuation: true,
      profileCheckSummary: { available: true },
      leaseMs: 60_000,
      jobs: [candidate],
      heartbeatState: h.heartbeatState
    }, h.ports);

    assert.equal(sourceReads, 0, label + ' owner must be rejected before a source-post GET');
    assert.equal(h.platform.writes.length, 0, label + ' owner must never reach public transport');
    assert.equal(h.events.includes('save-intent'), false, label + ' owner must not persist a public intent');
    assert.notEqual(result.status, 'processed', label);
  }
});

test('ordinary comments are cancelled when the notification lane already owns the source post', async () => {
  const now = '2026-12-22T01:15:00.000Z';
  const h = createHarness({ now });
  let notificationChecks = 0;
  h.storage.getNotificationCommentPageState = async postId => {
    notificationChecks += 1;
    assert.equal(postId, 'notification-owned-post');
    return { postId, processedCommentIds: ['notification-comment-1'] };
  };
  const candidate = createJob({
    id: 'ordinary-comment-superseded-by-notification',
    idempotencyKey: 'moltbook:ordinary-comment-superseded-by-notification',
    priority: 2,
    reason: 'ordinary comment queued before notification lane handled source',
    kind: 'ordinary-comment',
    sourceId: 'notification-owned-post',
    payload: {
      postId: 'notification-owned-post',
      ownerProfile: 'a',
      text: 'A separate top-level comment that must now be retired.'
    },
    scheduledAt: now,
    createdAt: now
  });
  const result = await runHeartbeat({
    runId: 'ordinary-comment-notification-race',
    logicalHeartbeatId: 'ordinary-comment-notification-race',
    scheduledTime: Date.parse(now),
    workProfile: 'a',
    leaseMs: 60_000,
    jobs: [candidate],
    heartbeatState: h.heartbeatState,
    isContinuation: true,
    profileCheckSummary: { available: true },
    deferResearchToCoordinator: true
  }, h.ports);
  assert.equal(notificationChecks, 1);
  assert.equal(result.job.state, 'cancelled');
  assert.equal(result.job.reason, 'source-handled-by-notification-lane');
  assert.equal(result.publicWrites, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.events.includes('save-intent'), false,
    'a notification-owned source must be retired before public intent persistence');
});

test('ordinary comment submission requires an exact source-post GET before transport', async () => {
  const events = [];
  let submissions = 0;
  const intent = {
    id: 'source-post-preflight',
    idempotencyKey: 'moltbook:source-post-preflight',
    kind: 'ordinary-comment',
    sourceId: 'source-post-1',
    payload: { postId: 'source-post-1', text: 'A source-grounded public comment.' }
  };
  const platform = {
    async readSourcePost(postId) {
      events.push(['source-get', postId]);
      return { available: true, postId, contentLength: 80 };
    },
    async submit() {
      events.push(['submit']);
      submissions += 1;
      return { accepted: true, status: 201, remoteId: 'remote-source-comment' };
    }
  };
  const result = await engine.submitPublicActionWorkUnit({ platform, intent, storage: durableSubmissionMarkerFixture() });
  assert.equal(result.transportOutcome, 'accepted');
  assert.deepEqual(events, [['source-get', 'source-post-1'], ['submit']]);
  assert.equal(submissions, 1);
});

test('public submission fails closed when durable submission marker storage is missing', async () => {
  let submissions = 0;
  await assert.rejects(engine.submitPublicActionWorkUnit({
    platform: { async submit() { submissions += 1; return { accepted: true }; } },
    intent: {
      id: 'markerless-public-action',
      idempotencyKey: 'markerless-public-action-key',
      kind: 'post',
      sourceId: 'markerless-slot',
      payload: { text: 'Must remain unsent without durable authority.' }
    }
  }), /durable preparation and start markers/u);
  assert.equal(submissions, 0);
});

test('ordinary comment submission refuses mismatched or empty source-post evidence', async () => {
  for (const [label, sourcePost] of [
    ['mismatch', { available: true, postId: 'different-post', contentLength: 80 }],
    ['empty-content', { available: true, postId: 'source-post-1', contentLength: 0 }]
  ]) {
    let submissions = 0;
    const result = await engine.submitPublicActionWorkUnit({
      storage: durableSubmissionMarkerFixture(),
      platform: {
        async readSourcePost() { return sourcePost; },
        async submit() { submissions += 1; return { accepted: true }; }
      },
      intent: {
        id: 'source-post-' + label,
        idempotencyKey: 'moltbook:source-post-' + label,
        kind: 'ordinary-comment',
        sourceId: 'source-post-1',
        payload: { postId: 'source-post-1', text: 'A source-grounded public comment.' }
      }
    });
    assert.equal(result.transportOutcome, 'not-sent', label);
    assert.equal(result.submissionResult?.notSent, true, label);
    assert.equal(submissions, 0, label);
  }
});

test('ordinary comment submission refuses transport when the protected source-read lane fails', async () => {
  let submissions = 0;
  const result = await engine.submitPublicActionWorkUnit({
    storage: durableSubmissionMarkerFixture(),
    platform: {
      async readSourcePost() { throw new Error('protected source read unavailable'); },
      async submit() { submissions += 1; return { accepted: true }; }
    },
    intent: {
      id: 'source-post-unavailable',
      idempotencyKey: 'moltbook:source-post-unavailable',
      kind: 'ordinary-comment',
      sourceId: 'source-post-1',
      payload: { postId: 'source-post-1', text: 'A source-grounded public comment.' }
    }
  });
  assert.equal(result.transportOutcome, 'not-sent');
  assert.equal(result.submissionResult?.notSent, true);
  assert.equal(submissions, 0);
});

test('stale unsubmitted discussion jobs are retired before the public-action selector can publish them', async () => {
  const now = '2026-12-27T01:20:00.000Z';
  const h = createHarness({ now });
  const stale = createJob({
    id: 'stale-discussion-queue-item',
    idempotencyKey: 'moltbook:stale-discussion-queue-item',
    priority: 2,
    reason: 'queued thread-participation',
    kind: 'thread-participation',
    sourceId: 'stale-discussion-queue-item',
    payload: {
      text: 'A useful source-grounded comment with a clear next step.',
      commentDraftEditorialReview: validCommentEditorialReview,
      sourceCreatedAt: null
    },
    scheduledAt: '2026-12-20T00:00:00.000Z',
    createdAt: now
  });
  let dueRefreshes = 0;
  h.storage.listDueJobs = async () => dueRefreshes++ === 0 ? [stale] : [];
  const statesRequested = [];
  const candidateReads = [];
  h.storage.getResearchRecord = async id => {
    candidateReads.push(id);
    return { id, kind: 'discussion-candidate', sourceCreatedAt: '2026-12-19T00:00:00.000Z' };
  };
  h.storage.listPublicActionStatesForJobs = async ids => {
    statesRequested.push(...ids);
    return [];
  };

  const result = await runHeartbeat({
    runId: 'stale-discussion-expiry-sweep',
    logicalHeartbeatId: 'stale-discussion-expiry-sweep',
    scheduledTime: Date.parse(now),
    leaseMs: 60_000,
    jobs: [stale],
    heartbeatState: h.heartbeatState,
    isContinuation: true,
    profileCheckSummary: { available: true },
    deferResearchToCoordinator: true
  }, h.ports);

  assert.deepEqual(candidateReads, ['discussion-candidate:stale-discussion-queue-item']);
  assert.deepEqual(statesRequested, ['stale-discussion-queue-item']);
  assert.equal(h.storage.jobs[0].state, 'failed');
  assert.equal(h.storage.jobs[0].reason, 'discussion-expired');
  assert.equal(result.publicWrites, 0);
  assert.equal(h.platform.writes.length, 0, 'expired queued work must never reach Moltbook');
});


test('explicit work profile fails closed when it conflicts with the natural wake slot', async () => {
  const h = createHarness({ now: '2026-12-22T00:45:00.000Z' });
  await assert.rejects(() => runHeartbeat({
    runId: 'profile-mismatch',
    logicalHeartbeatId: 'profile-mismatch',
    scheduledSlot: '2026-12-22T00:45:00.000Z',
    workProfile: 'a',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports), /does not match its natural UTC schedule slot/);
});

test('natural :45 Profile B can publish comments and replies but not original posts', async () => {
  const now = '2026-12-22T00:45:00.000Z';
  for (const kind of ['ordinary-comment', 'notification-reply']) {
    const h = createHarness({ now });
    const candidate = job('profile-b-new-' + kind, kind, 2, now, now, 'b');
    const result = await runHeartbeat({
      runId: 'profile-b-new-' + kind,
      logicalHeartbeatId: 'profile-b-new-' + kind,
      scheduledTime: Date.parse(now),
      leaseMs: 60_000,
      jobs: [candidate],
      heartbeatState: h.heartbeatState,
      isContinuation: true,
      profileCheckSummary: { available: true },
      deferResearchToCoordinator: true
    }, h.ports);
    assert.equal(result.publicWrites, 1, kind + ' should be eligible for Profile B');
    assert.equal(h.platform.writes.length, 1, kind + ' should reach the public submit adapter');
  }

  const h = createHarness({ now });
  const post = job('profile-b-new-post', 'post', 2, now, now);
  const result = await runHeartbeat({
    runId: 'profile-b-new-post',
    logicalHeartbeatId: 'profile-b-new-post',
    scheduledTime: Date.parse(now),
    leaseMs: 60_000,
    jobs: [post],
    heartbeatState: h.heartbeatState,
    isContinuation: true,
    profileCheckSummary: { available: true },
    deferResearchToCoordinator: true
  }, h.ports);
  assert.equal(result.publicWrites, 0, 'Profile B must not publish original posts');
  assert.equal(post.state, 'queued');
  assert.equal(h.platform.writes.length, 0);
});

test('profile-attributed ordinary comments are only submitted by their owning profile', async () => {
  const scenarios = [
    { ownerProfile: 'a', workProfile: 'b', now: '2026-12-22T00:45:00.000Z' },
    { ownerProfile: 'b', workProfile: 'a', now: '2026-12-22T01:15:00.000Z' }
  ];
  for (const scenario of scenarios) {
    const h = createHarness({ now: scenario.now });
    const candidate = createJob({
      id: 'owned-comment-' + scenario.ownerProfile,
      idempotencyKey: 'moltbook:owned-comment-' + scenario.ownerProfile,
      priority: 2,
      reason: 'profile-owned ordinary comment',
      kind: 'ordinary-comment',
      sourceId: 'source-' + scenario.ownerProfile,
      payload: {
        postId: 'source-' + scenario.ownerProfile,
        ownerProfile: scenario.ownerProfile,
        text: 'A source-grounded comment owned by one profile.'
      },
      scheduledAt: scenario.now,
      createdAt: scenario.now
    });
    const result = await runHeartbeat({
      runId: 'wrong-profile-' + scenario.ownerProfile,
      logicalHeartbeatId: 'wrong-profile-' + scenario.ownerProfile,
      scheduledTime: Date.parse(scenario.now),
      workProfile: scenario.workProfile,
      leaseMs: 60_000,
      jobs: [candidate],
      heartbeatState: h.heartbeatState,
      isContinuation: true,
      profileCheckSummary: { available: true },
      deferResearchToCoordinator: true
    }, h.ports);
    assert.equal(result.publicWrites, 0, scenario.ownerProfile + ' job must not be submitted by ' + scenario.workProfile);
    assert.equal(h.platform.writes.length, 0, 'wrong profile must never reach the public submit adapter');
  }
});

test('Profile B preserves GET-only recovery for an existing uncertain public comment', async () => {
  const firstAt = '2026-12-22T00:15:00.000Z';
  const secondAt = '2026-12-22T00:45:00.000Z';
  const h = createHarness({ now: firstAt });
  const candidate = job('profile-b-existing-uncertain-comment', 'ordinary-comment', 2, firstAt, firstAt);
  const first = await runHeartbeat({
    runId: 'profile-a-start-uncertain-comment',
    logicalHeartbeatId: 'profile-a-start-uncertain-comment',
    scheduledTime: Date.parse(firstAt),
    leaseMs: 60_000,
    jobs: [candidate],
    heartbeatState: h.heartbeatState,
    isContinuation: true,
    profileCheckSummary: { available: true },
  }, h.ports);
  assert.equal(first.resolution.state, 'uncertain');
  assert.equal(first.publicWrites, 1);

  h.clock.set(secondAt);
  const recoveryJob = createJob({
    ...first.job,
    state: 'queued',
    reason: 'retrying-readback-only-recovery',
    nextAttemptAt: null
  });
  h.platform.readbacks.push(recoveryJob.id);
  const second = await runHeartbeat({
    runId: 'profile-b-readback-only-comment',
    logicalHeartbeatId: 'profile-b-readback-only-comment',
    scheduledTime: Date.parse(secondAt),
    leaseMs: 60_000,
    jobs: [recoveryJob],
    heartbeatState: h.heartbeatState,
    isContinuation: true,
    profileCheckSummary: { available: true },
  }, h.ports);

  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.publicWrites, 0);
  assert.equal(h.platform.writes.length, 1, 'Profile B must not resubmit the uncertain comment');
});

test('public submission and API readback are independent bounded work units', async () => {
  const intent = {
    id: 'workflow-public-action-1',
    idempotencyKey: 'moltbook:workflow-public-action-1',
    kind: 'ordinary-comment',
    sourceId: 'post-1',
    payload: { postId: 'post-1', parentCommentId: 'parent-1', text: 'A public comment.' }
  };
  let submissions = 0;
  let readbacks = 0;
  const platform = {
    async readSourcePost(postId) {
      return { available: true, postId, contentLength: 18 };
    },
    async submit(value) {
      submissions += 1;
      assert.equal(value.id, intent.id);
      assert.equal(value.idempotencyKey, intent.idempotencyKey);
      return {
        accepted: true, status: 201, remoteId: 'remote-comment-1',
        verificationRequired: true, verificationStatus: 'verified', verified: true,
        submittedAt: '2026-12-22T00:30:00.000Z'
      };
    },
    async readPublic(actionId, savedIntent, submissionResult) {
      readbacks += 1;
      assert.equal(actionId, intent.id);
      assert.equal(savedIntent, intent);
      assert.equal(submissionResult.remoteId, 'remote-comment-1');
      return {
        available: true, visible: true, verified: true, verificationStatus: 'verified',
        remoteId: 'remote-comment-1', threadListed: true,
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'remote-comment-1', found: true, verified: true },
        metrics: { likes: 2 }, evidence: 'exact public comment and rendered green badge found'
      };
    }
  };

  const submitted = await engine.submitPublicActionWorkUnit({ platform, intent, storage: durableSubmissionMarkerFixture() });
  assert.equal(submitted.transportOutcome, 'accepted');
  assert.equal(submitted.submissionResult.remoteId, 'remote-comment-1');
  assert.equal(submissions, 1);
  assert.equal(readbacks, 0);

  const observed = await engine.readPublicActionWorkUnit({
    platform, intent,
    submissionResult: submitted.submissionResult,
    transportOutcome: submitted.transportOutcome,
    nowProvider: () => '2026-12-22T00:30:02.000Z'
  });
  assert.equal(observed.publicReadback, 'visible');
  assert.equal(observed.publicReadbackEvidence.remoteId, 'remote-comment-1');
  assert.equal(observed.publicReadbackEvidence.threadPostId, 'post-1');
  assert.equal(observed.publicReadbackEvidence.threadListed, true);
  assert.equal(observed.publicReadbackEvidence.renderedBadgeEvidence.verified, true);
  assert.deepEqual(observed.publicMetrics, { likes: 2 });
  assert.equal(observed.readbackAt, '2026-12-22T00:30:02.000Z');
  assert.equal(submissions, 1, 'API readback must never resubmit the public action');
  assert.equal(readbacks, 1);
});

test('legacy public submission persists preparation before the atomic start marker and transport', async () => {
  const events = [];
  const intent = {
    id: 'legacy-prepared-public-action',
    idempotencyKey: 'moltbook:legacy-prepared-public-action',
    kind: 'ordinary-comment',
    sourceId: 'post-legacy',
    payload: { postId: 'post-legacy', text: 'A safely prepared public comment.' }
  };
  const storage = {
    async savePublicActionPreparation(actionId, preparedAt, reservationId, heartbeatId) {
      events.push(['prepare', actionId, preparedAt, reservationId, heartbeatId]);
      return { status: 'prepared' };
    },
    async beginPublicActionSubmission(actionId, startedAt, reservationId, heartbeatId) {
      events.push(['begin', actionId, startedAt, reservationId, heartbeatId]);
      return { status: 'started', submission: { actionId, state: 'started', startedAt } };
    },
    async savePublicActionSubmissionReceipt(actionId, receipt, receivedAt) {
      events.push(['receipt', actionId, receipt.transportOutcome, receivedAt]);
      return true;
    }
  };
  const platform = {
    async readSourcePost(postId) {
      return { available: true, postId, contentLength: 18 };
    },
    async submit() {
      events.push(['transport']);
      return { accepted: true, status: 201, remoteId: 'legacy-remote-comment' };
    }
  };
  const result = await engine.submitPublicActionWorkUnit({
    platform,
    intent,
    storage,
    reservation: { id: 'legacy-comment-reservation' },
    heartbeatId: 'synthetic-test-run',
    nowProvider: () => '2026-12-22T23:30:00.000Z'
  });
  assert.deepEqual(events.map(item => item[0]), ['prepare', 'begin', 'transport', 'receipt']);
  assert.equal(events[0][3], 'legacy-comment-reservation');
  assert.equal(events[1][3], 'legacy-comment-reservation');
  assert.equal(events[0][4], null, 'noncanonical test/run IDs are not persisted as heartbeat attribution');
  assert.equal(events[1][4], null, 'noncanonical test/run IDs do not block the start marker');
  assert.equal(result.submissionMarkerStatus, 'started');
  assert.equal(result.receiptSaved, true);
  assert.equal(result.submissionResult.remoteId, 'legacy-remote-comment');
});

test('legacy public submission refuses transport when preparation cannot be claimed', async () => {
  let submissions = 0;
  let startCalls = 0;
  const result = await assert.rejects(() => engine.submitPublicActionWorkUnit({
    platform: { async submit() { submissions += 1; return { accepted: true }; } },
    intent: {
      id: 'legacy-preparation-denied',
      idempotencyKey: 'moltbook:legacy-preparation-denied',
      kind: 'post',
      sourceId: 'slot-denied',
      payload: { text: 'Must not be sent.' }
    },
    storage: {
      async savePublicActionPreparation() { return { status: 'job-not-running' }; },
      async beginPublicActionSubmission() { startCalls += 1; return { status: 'started' }; }
    }
  }), /preparation was not authorised/);
  assert.equal(result, undefined);
  assert.equal(startCalls, 0);
  assert.equal(submissions, 0);
});

test('API-only profile data does not prove a post is publicly visible', async () => {
  const intent = {
    id: 'workflow-api-only-post',
    idempotencyKey: 'moltbook:workflow-api-only-post',
    kind: 'post',
    sourceId: 'slot-api-only',
    payload: { text: 'A post returned by API but absent from rendered profile listing.' }
  };
  const platform = {
    async readPublic() {
      return {
        available: true, visible: true, verified: true,
        remoteId: 'api-only-remote-post',
        verificationStatus: 'verified',
        profileListed: true,
        renderedListed: false,
        profileReadbackSource: 'anonymous-public-profile-api-only',
        renderedVerificationStatus: 'unknown',
        renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: false, verified: false },
        evidence: 'API-only profile listing; rendered profile listing unavailable'
      };
    }
  };
  const observed = await engine.readPublicActionWorkUnit({
    platform, intent, submissionResult: { remoteId: 'rendered-visible-post-no-badge' },
    transportOutcome: 'accepted', nowProvider: () => '2026-12-22T00:30:02.000Z'
  });
  assert.equal(observed.publicReadback, 'unavailable');
  assert.equal(observed.publicReadbackEvidence.visible, true);
  assert.equal(observed.publicReadbackEvidence.profileReadbackSource, 'anonymous-public-profile-api-only');
  assert.equal(observed.publicReadbackEvidence.renderedBadgeEvidence.found, false);
});

test('an exact rendered public profile listing proves post visibility without a green badge', async () => {
  const intent = {
    id: 'workflow-api-only-post',
    idempotencyKey: 'moltbook:workflow-api-only-post',
    kind: 'post',
    sourceId: 'slot-api-only',
    payload: { text: 'A visible post without a rendered profile badge.' }
  };
  const platform = {
    async readPublic() {
      return {
        available: true, visible: true, verified: false,
        remoteId: 'rendered-visible-post-no-badge',
        verificationStatus: 'pending',
        profileListed: true,
        renderedListed: true,
        profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
        renderedVerificationStatus: 'unverified',
        renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: false, verified: false },
        evidence: 'exact rendered public profile post listing; no green badge'
      };
    }
  };
  const observed = await engine.readPublicActionWorkUnit({
    platform, intent, submissionResult: { remoteId: 'rendered-visible-post-no-badge' },
    transportOutcome: 'accepted', nowProvider: () => '2026-12-22T00:30:02.000Z'
  });
  assert.equal(observed.publicReadback, 'visible');
  assert.equal(observed.publicReadbackEvidence.visible, true,
    'exact rendered profile listing proves publication even though badge metadata is unverified');
  assert.equal(observed.publicReadbackEvidence.renderedBadgeEvidence.found, false);
  assert.equal(observed.publicReadbackEvidence.renderedBadgeEvidence.verified, false);
});

test('Workflow readback accepts an exact rendered comment card without a separate thread listing', async () => {
  const intent = {
    id: 'workflow-page-only-comment',
    idempotencyKey: 'moltbook:workflow-page-only-comment',
    kind: 'ordinary-comment',
    sourceId: 'post-page-only',
    payload: { postId: 'post-page-only', parentCommentId: 'parent-page-only', text: 'A visible comment with no exact thread listing.' }
  };
  const platform = {
    async readPublic() {
      return {
        available: true,
        visible: true,
        verified: true,
        verificationStatus: 'verified',
        remoteId: 'page-only-comment',
        readbackSource: 'public-post-page-html',
        threadListed: false,
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', commentId: 'page-only-comment',
          found: true, verified: true,
          evidence: 'exact comment card contains green Verified badge'
        }
      };
    }
  };
  const observed = await engine.readPublicActionWorkUnit({
    platform,
    intent,
    submissionResult: { remoteId: 'page-only-comment' },
    transportOutcome: 'accepted',
    nowProvider: () => '2026-12-22T00:30:02.000Z'
  });
  assert.equal(observed.publicReadback, 'visible',
    'an exact rendered comment card with the matching remote ID proves public listing');
  assert.equal(observed.publicReadbackEvidence.visible, true,
    'the raw rendered-card evidence remains available for GET-only recovery');
  assert.equal(observed.publicReadbackEvidence.renderedVerificationStatus, 'verified',
    'the rendered badge fact remains recorded');
  assert.equal(observed.publicReadbackEvidence.renderedBadgeEvidence.verified, true);
  assert.equal(observed.publicReadbackEvidence.verificationStatus, 'verified',
    'the exact rendered card carries matching green badge evidence even without a separate thread listing');
});

test('Workflow readback preserves the rendered green badge evidence in its durable checkpoint', async () => {
  const intent = {
    id: 'workflow-rendered-post',
    idempotencyKey: 'moltbook:workflow-rendered-post',
    kind: 'post',
    sourceId: 'slot-rendered',
    payload: { text: 'A post with a rendered green badge.' }
  };
  const platform = {
    async readPublic() {
      return {
        available: true, visible: true, verified: true,
        remoteId: 'rendered-remote-post',
        verificationStatus: 'verified',
        profileListed: true, renderedListed: true,
        profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-profile-posts-tab-html', found: true, verified: true,
          evidence: 'exact rendered card contains green Verified badge'
        },
        evidence: 'exact post and rendered badge matched'
      };
    }
  };
  const observed = await engine.readPublicActionWorkUnit({
    platform, intent, submissionResult: { remoteId: 'rendered-remote-post' },
    transportOutcome: 'accepted', nowProvider: () => '2026-12-22T00:30:02.000Z'
  });
  assert.equal(observed.publicReadback, 'visible');
  assert.equal(observed.publicReadbackEvidence.renderedBadgeEvidence.found, true);
  assert.equal(observed.publicReadbackEvidence.renderedBadgeEvidence.verified, true);
});

test('Workflow public submission checkpoints the transport result before a separate GET-only readback', async () => {
  const now = '2026-12-22T00:30:00.000Z';
  const h = createHarness({ now });
  let submissions = 0;
  let readbacks = 0;
  h.ports.platform.submit = async intent => {
    submissions += 1;
    return {
      accepted: true,
      status: 201,
      remoteId: 'workflow-public-comment',
      verificationRequired: true,
      verificationStatus: 'verified',
      verified: true,
      submittedAt: now,
      actionId: intent.id
    };
  };
  h.ports.platform.readPublic = async (_actionId, _intent, _submission, options) => {
    readbacks += 1;
    assert.equal(options?.recovery, true,
      'GET-only reconciliation must select the isolated recovery request pool');
    return {
      available: true,
      visible: true,
      verified: true,
      verificationStatus: 'verified',
      remoteId: 'workflow-public-comment',
      threadListed: true,
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'workflow-public-comment', found: true, verified: true },
      evidence: 'exact public comment and rendered green badge found'
    };
  };
  const jobs = [job('workflow-public-comment', 'ordinary-comment', 2, now)];
  const write = await runHeartbeat({
    runId: 'workflow-public-comment-heartbeat',
    logicalHeartbeatId: 'workflow-public-comment-heartbeat',
    leaseMs: 60 * 60_000,
    jobs,
    heartbeatState: h.heartbeatState,
    isContinuation: true,
    profileCheckSummary: { available: true },
    deferResearchToCoordinator: true,
    deferPublicReadback: true,
    workProfile: 'a'
  }, h.ports);

  assert.equal(write.status, 'research-pending');
  assert.equal(write.pendingHeartbeatCompletion?.finalStatus, 'deferred');
  assert.equal(write.publicWrites, 1);
  assert.equal(write.transportOutcome, 'accepted');
  assert.equal(write.publicReadback, 'unavailable');
  assert.equal(write.resolution.state, 'uncertain');
  assert.equal(write.job.state, 'deferred');
  assert.equal(h.storage.outcomes.at(-1).publicReadbackEvidence.evidence,
    'public-readback-deferred-to-durable-workflow-step');
  assert.equal(h.heartbeatState.activeRun.runId, 'workflow-public-comment-heartbeat');
  assert.equal(submissions, 1);
  assert.equal(readbacks, 0, 'the public-write step must not also perform the API GET');

  h.clock.set('2026-12-22T00:30:02.000Z');
  const recovered = await engine.reconcileUncertainPublicAction(
    {
      jobs: [write.job],
      heartbeatState: h.heartbeatState,
      logicalHeartbeatId: 'workflow-public-comment-heartbeat'
    },
    h.ports,
    write.job,
    h.storage.intents.at(-1),
    h.storage.outcomes.at(-1),
    h.clock.now(),
    Date.parse(h.clock.now())
  );

  assert.equal(recovered.readbackOnlyRecovery, true);
  assert.equal(recovered.publicReadback, 'visible');
  assert.equal(recovered.resolution.state, 'visible');
  assert.equal(recovered.job.state, 'completed');
  assert.equal(recovered.publicWrites, 0);
  assert.equal(submissions, 1, 'the readback step must never submit again');
  assert.equal(readbacks, 1);
  const budget = await h.ports.storage.getBudgetSnapshot('ordinaryComments', h.clock.now());
  assert.equal(budget.used, 1);
  assert.equal(budget.uncertain, 0);
});

test('Workflow preparation persists intent and allowance without issuing the public POST', async () => {
  const now = '2026-12-22T01:00:00.000Z';
  const h = createHarness({ now });
  const candidate = job('prepared-comment-before-submit', 'ordinary-comment', 2, now);
  const result = await runHeartbeat({
    runId: 'prepared-comment-heartbeat',
    logicalHeartbeatId: 'prepared-comment-heartbeat',
    leaseMs: 60_000,
    jobs: [candidate],
    heartbeatState: h.heartbeatState,
    isContinuation: true,
    profileCheckSummary: { available: true },
    deferResearchToCoordinator: true,
    deferPublicReadback: true,
    deferPublicSubmissionToCoordinator: true
  }, h.ports);

  assert.equal(result.status, 'research-pending');
  assert.equal(result.preparedPublicAction.actionId, candidate.id);
  assert.equal(typeof result.preparedPublicAction.reservationId, 'string');
  assert.equal(result.preparedPublicAction.kind, 'ordinary-comment');
  assert.equal(result.job.state, 'running');
  assert.equal(h.storage.intents.length, 1);
  assert.equal(h.storage.jobs.find(item => item.id === candidate.id)?.state, 'running');
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.heartbeatState.lastPublicWriteAt, null);
  const budget = await h.ports.storage.getBudgetSnapshot('ordinaryComments', now);
  assert.equal(budget.pending, 1);
});

test('disabled public action readback is a no-network terminal observation', async () => {
  const intent = {
    id: 'workflow-public-action-disabled',
    idempotencyKey: 'moltbook:workflow-public-action-disabled',
    kind: 'notification-reply',
    sourceId: 'post-1',
    payload: { postId: 'post-1', text: 'A reply.' }
  };
  let submissions = 0;
  let readbacks = 0;
  const platform = {
    async submit() {
      submissions += 1;
      throw Object.assign(new Error('disabled'), { code: 'PUBLIC_ACTIONS_DISABLED' });
    },
    async readPublic() {
      readbacks += 1;
      throw new Error('disabled action must not be read back');
    }
  };
  const submitted = await engine.submitPublicActionWorkUnit({ platform, intent, storage: durableSubmissionMarkerFixture() });
  assert.equal(submitted.transportOutcome, 'disabled');
  const observed = await engine.readPublicActionWorkUnit({
    platform, intent,
    submissionResult: submitted.submissionResult,
    transportOutcome: submitted.transportOutcome,
    nowProvider: () => '2026-12-22T00:31:00.000Z'
  });
  assert.equal(observed.publicReadback, 'not-visible');
  assert.equal(observed.publicReadbackEvidence.verificationStatus, 'not-required');
  assert.equal(submissions, 1);
  assert.equal(readbacks, 0);
});

test('shared public action selector preserves notification fairness and cross-lane priority', () => {
  const now = Date.parse('2026-12-22T00:30:00.000Z');
  const freshNotification = job(
    'fresh-notification', 'notification-reply', 3, '2026-12-22T00:15:00.000Z'
  );
  const thread = job(
    'joined-thread', 'thread-participation', 2, '2026-12-22T00:10:00.000Z'
  );
  const ordinary = job(
    'ordinary-comment', 'ordinary-comment', 2, '2026-12-22T00:05:00.000Z'
  );
  const eligible = () => true;
  const noRecovery = () => false;

  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [freshNotification, thread],
    nowMs: now,
    isRunnableNow: eligible,
    isReadbackRecoveryJob: noRecovery
  }).id, 'joined-thread');

  const agedNotification = job(
    'aged-notification', 'notification-reply', 3, '2026-12-21T23:59:00.000Z'
  );
  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [agedNotification, thread],
    nowMs: now,
    isRunnableNow: eligible,
    isReadbackRecoveryJob: noRecovery,
    lastServedLane: 'discussion'
  }).id, 'aged-notification');
  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [agedNotification, thread],
    nowMs: now,
    isRunnableNow: eligible,
    isReadbackRecoveryJob: noRecovery,
    lastServedLane: 'notification'
  }).id, 'joined-thread',
  'an aged notification reply must yield the next equal-priority slot to discussion after notification was last served');

  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [agedNotification, ordinary],
    nowMs: now,
    isRunnableNow: eligible,
    isReadbackRecoveryJob: noRecovery
  }).id, 'ordinary-comment');
});

test('fresh comments and replies outrank recovered scheduled posts without starving an otherwise eligible post', () => {
  const now = Date.parse('2026-12-24T08:15:00.000Z');
  const recoveredPost = createJob({
    ...job('recovered-scheduled-post', 'post', 2, '2026-12-23T12:00:00.000Z'),
    payload: {
      postSlotKey: '2026-12-23:participation',
      postSlotRecoveryAttemptCount: 1,
      postDraftAttemptCount: 1
    }
  });
  const ordinary = job('fresh-ordinary-comment', 'ordinary-comment', 2, '2026-12-24T08:15:00.000Z');
  const thread = job('fresh-thread-comment', 'thread-participation', 2, '2026-12-24T08:15:00.000Z');
  const agedNotification = job(
    'aged-notification-reply', 'notification-reply', 3, '2026-12-24T07:30:00.000Z'
  );
  const eligible = () => true;
  const noRecovery = () => false;
  const select = jobs => engine.selectRunnablePublicActionJob({
    jobs, nowMs: now, isRunnableNow: eligible, isReadbackRecoveryJob: noRecovery
  });

  assert.equal(select([recoveredPost, ordinary]).id, ordinary.id,
    'fresh ordinary discussion must not wait behind an editorially recovered post');
  assert.equal(select([recoveredPost, thread]).id, thread.id,
    'fresh joined-thread comments must not wait behind an editorially recovered post');
  assert.equal(select([recoveredPost, agedNotification]).id, agedNotification.id,
    'an aged notification reply must not wait behind an editorially recovered post');
  assert.equal(select([recoveredPost]).id, recoveredPost.id,
    'a recovered post remains eligible when no comment or reply is due');

  const freshScheduledPost = job('fresh-scheduled-post', 'post', 1, '2026-12-24T08:15:00.000Z');
  assert.equal(select([freshScheduledPost, ordinary]).id, freshScheduledPost.id,
    'a fresh scheduled original keeps its normal higher priority');
});

test('shared public action selector alternates notification and discussion lanes', () => {
  const now = Date.parse('2026-12-23T12:00:00.000Z');
  const notification = job('alternate-notification', 'notification-reply', 2, '2026-12-23T11:45:00.000Z');
  const discussion = job('alternate-discussion', 'ordinary-comment', 2, '2026-12-23T11:45:00.000Z');
  const eligible = () => true;
  const noRecovery = () => false;

  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [notification, discussion], nowMs: now,
    isRunnableNow: eligible, isReadbackRecoveryJob: noRecovery,
    lastServedLane: 'discussion'
  }).id, notification.id);
  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [notification, discussion], nowMs: now,
    isRunnableNow: eligible, isReadbackRecoveryJob: noRecovery,
    lastServedLane: 'notification'
  }).id, discussion.id);
});

test('shared public action selector keeps fresh work ahead of readback recovery and excludes thread recovery', () => {
  const now = Date.parse('2026-12-22T00:30:00.000Z');
  const fresh = job('fresh-comment', 'ordinary-comment', 3, '2026-12-22T00:20:00.000Z');
  const recovery = job('reply-recovery', 'notification-reply', 1, '2026-12-21T20:00:00.000Z');
  const threadRecovery = job('thread-recovery', 'thread-participation', 1, '2026-12-21T20:00:00.000Z');
  const recoveryIds = new Set([recovery.id, threadRecovery.id]);
  const isRecovery = candidate => recoveryIds.has(candidate.id);
  const eligible = () => true;

  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [recovery, fresh],
    nowMs: now,
    isRunnableNow: eligible,
    isReadbackRecoveryJob: isRecovery
  }).id, 'fresh-comment');

  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [recovery],
    nowMs: now,
    isRunnableNow: eligible,
    isReadbackRecoveryJob: isRecovery
  }).id, 'reply-recovery');

  assert.equal(engine.selectRunnablePublicActionJob({
    jobs: [threadRecovery],
    nowMs: now,
    isRunnableNow: eligible,
    isReadbackRecoveryJob: isRecovery
  }), null);
});

test('accepted and challenge-verified public writes are not held by unavailable readback', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  let submissions = 0;
  let readbacks = 0;
  h.ports.platform.submit = async intent => {
    submissions += 1;
    return {
      accepted: true, status: 201, remoteId: 'accepted-verified-comment',
      verificationRequired: true, verificationStatus: 'verified', verified: true,
      submittedAt: now, actionId: intent.id
    };
  };
  h.ports.platform.readPublic = async () => {
    readbacks += 1;
    return { available: false, visible: false, verificationStatus: 'unknown',
      evidence: 'temporary-readback-unavailable' };
  };
  const jobs = [job('accepted-verified-comment', 'ordinary-comment', 2, now)];
  const first = await runHeartbeat({
    runId: 'accepted-verified-readback-outage-first', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(first.resolution.state, 'uncertain', 'public visibility must remain unconfirmed');
  assert.equal(first.publicReadback, 'unavailable');
  assert.equal(first.job.state, 'deferred', 'accepted, verified submission must enter readback-only recovery, not held state');
  assert.equal(first.job.reason, 'submission-accepted-verification-passed-readback-pending');
  assert.equal(first.publicWrites, 1);
  assert.equal(submissions, 1);
  assert.equal(h.storage.outcomes.at(-1).submissionEvidence.verified, true, JSON.stringify(h.storage.outcomes.at(-1)));
  assert.equal(typeof h.storage.outcomes.at(-1).submissionEvidence.usageReservationId, 'string');
  const firstBudget = await h.ports.storage.getBudgetSnapshot('ordinaryComments', now);
  assert.equal(firstBudget.used, 0, 'an accepted action without public readback is not successful usage');
  assert.equal(firstBudget.pending, 0);
  assert.equal(firstBudget.uncertain, 1);
  assert.equal(h.ports.storage.outcomes[0].publicReadbackEvidence.visible, false);

  h.clock.set('2026-12-07T12:30:00.000Z');
  jobs[0] = first.job;
  const second = await runHeartbeat({
    runId: 'accepted-verified-readback-outage-recheck', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(second.readbackOnlyRecovery, true);
  assert.notEqual(second.job.state, 'held', 'later readback outage must remain background work, not a hold');
  assert.equal(second.job.state, 'deferred', 'later readback outage must remain background work, not held');
  assert.equal(second.job.reason, 'submission-accepted-verification-passed-readback-pending');
  assert.equal(second.resolution.state, 'uncertain');
  assert.equal(second.publicWrites, 0);
  assert.equal(submissions, 1, 'readback recovery must never resubmit an accepted action');
  assert.equal(readbacks, 2);
  const secondBudget = await h.ports.storage.getBudgetSnapshot('ordinaryComments', h.clock.now());
  assert.equal(secondBudget.used, 0);
  assert.equal(secondBudget.uncertain, 1, 'a second unavailable readback keeps the reservation uncertain');
});


test('readback-only recovery returns public verification status separately from submission status', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  let submissions = 0;
  let readbacks = 0;
  h.ports.platform.submit = async intent => {
    submissions += 1;
    return {
      accepted: true, status: 201, remoteId: 'recovered-verified-comment',
      verificationRequired: true, verificationStatus: 'verified', verified: true,
      submittedAt: now, actionId: intent.id
    };
  };
  h.ports.platform.readPublic = async () => {
    readbacks += 1;
    if (readbacks === 1) return {
      available: false, visible: false, verified: false, verificationStatus: 'unknown',
      evidence: 'temporary-readback-unavailable'
    };
    return {
      available: true, visible: true, verified: true, verificationStatus: 'verified',
      remoteId: 'recovered-verified-comment',
      threadListed: true,
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'recovered-verified-comment', found: true, verified: true },
      evidence: 'public-badge-confirmed'
    };
  };
  const jobs = [job('recovered-verified-comment', 'ordinary-comment', 2, now)];
  const first = await runHeartbeat({
    runId: 'recovered-verified-comment-first', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(first.job.state, 'deferred');
  h.clock.set('2026-12-07T12:30:00.000Z');
  jobs[0] = first.job;
  const second = await runHeartbeat({
    runId: 'recovered-verified-comment-second', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.resolution.state, 'visible');
  assert.equal(second.job.state, 'completed');
  assert.equal(second.verificationRequired, true);
  assert.equal(second.verificationStatus, 'verified');
  assert.equal(second.publicVerificationStatus, 'verified');
  assert.equal(second.publicWrites, 0);
  assert.equal(submissions, 1, 'readback recovery must never resubmit the public action');
  const recoveredBudget = await h.ports.storage.getBudgetSnapshot('ordinaryComments', h.clock.now());
  assert.equal(recoveredBudget.used, 1, 'authoritative public visibility settles the usage reservation');
  assert.equal(recoveredBudget.uncertain, 0);
});

test('readback recovery counts an exact rendered comment card as published without its green badge', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  let submissions = 0;
  let readbacks = 0;
  h.ports.platform.submit = async intent => {
    submissions += 1;
    return {
      accepted: true, status: 201, remoteId: 'recovered-visible-comment',
      verificationRequired: true, verificationStatus: 'pending', verified: false,
      submittedAt: now, actionId: intent.id
    };
  };
  h.ports.platform.readPublic = async () => {
    readbacks += 1;
    if (readbacks === 1) return {
      available: false, visible: false, verified: false,
      verificationStatus: 'unknown', evidence: 'temporary-readback-unavailable'
    };
    return {
      available: true, visible: true, verified: false,
      verificationStatus: 'unknown',
      remoteId: 'recovered-visible-comment',
      threadListed: false,
      profileListed: false,
      readbackSource: 'public-post-page-html',
      renderedVerificationStatus: 'unverified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html',
        commentId: 'recovered-visible-comment',
        found: true,
        verified: false,
        evidence: 'exact public comment card matched; green badge absent'
      },
      evidence: 'exact rendered public comment card found without green badge'
    };
  };
  const jobs = [job('recovered-visible-comment', 'ordinary-comment', 2, now)];
  const first = await runHeartbeat({
    runId: 'recovered-visible-comment-no-badge-first', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(first.job.state, 'deferred');
  h.clock.set('2026-12-07T12:30:00.000Z');
  jobs[0] = first.job;
  const second = await runHeartbeat({
    runId: 'recovered-visible-comment-no-badge-second', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.publicReadback, 'visible');
  assert.equal(second.resolution.state, 'visible');
  assert.equal(second.job.state, 'completed');
  assert.equal(second.publicWrites, 0);
  assert.equal(submissions, 1, 'a visible comment must never be resubmitted because its badge is absent');
  const recoveredBudget = await h.ports.storage.getBudgetSnapshot('ordinaryComments', h.clock.now());
  assert.equal(recoveredBudget.used, 1);
  assert.equal(recoveredBudget.uncertain, 0,
    'exact public visibility settles the reservation without requiring challenge metadata');
});

test('public visibility without a green badge is publication success and non-retryable', () => {
  for (const kind of ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']) {
    const intent = createPublicActionIntent({
      id: 'action-' + kind, idempotencyKey: 'key-' + kind,
      kind, sourceId: 'source-' + kind, payload: { text: 'Exact public text.' },
      createdAt: '2026-12-15T19:00:00.000Z'
    });
    const result = resolvePublicAction(intent, 'accepted', 'visible-unverified');
    assert.equal(result.state, 'visible', kind);
    assert.equal(result.retryable, false, kind);
    assert.equal(result.reason, 'public-readback-confirmed', kind);
  }
});

test('saved public outcomes trust exact public listing without requiring a green badge', async () => {
  const now = '2026-12-23T12:00:00.000Z';
  const scenarios = [
    {
      name: 'rendered-post',
      kind: 'post',
      sourceId: 'post-slot-rendered',
      payload: {
        text: 'The exact saved public post.',
        postDraftId: 'AI-saved-rendered-public-post',
        postDraftEditorialReview: {
          passed: true, tier: 'gold',
          scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }
        }
      },
      remoteId: 'rendered-public-post',
      evidence: {
        available: true, visible: true, remoteId: 'rendered-public-post',
        verificationStatus: 'verified', profileListed: true, renderedListed: true,
        profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-profile-posts-tab-html', found: true, verified: true
        },
        readbackSource: 'anonymous-public-individual-post-api'
      },
      expectedReadbacks: 0
    },
    {
      name: 'rendered-comment',
      kind: 'ordinary-comment',
      sourceId: 'parent-post-rendered',
      payload: { postId: 'parent-post-rendered', text: 'The exact saved public comment.' },
      remoteId: 'rendered-public-comment',
      evidence: {
        available: true, visible: true, remoteId: 'rendered-public-comment',
        verificationStatus: 'verified', threadListed: true,
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', found: true, verified: true,
          commentId: 'rendered-public-comment'
        }
      },
      expectedReadbacks: 0
    },
    {
      name: 'api-only-post',
      kind: 'post',
      sourceId: 'post-slot-api-only',
      payload: { text: 'The exact saved API-only post.' },
      remoteId: 'api-only-public-post',
      evidence: {
        available: true, visible: true, remoteId: 'api-only-public-post',
        verificationStatus: 'verified', profileListed: true, renderedListed: null,
        profileReadbackSource: 'public-profile-api-only-fallback',
        renderedVerificationStatus: 'unknown',
        renderedBadgeEvidence: {
          source: 'public-profile-posts-tab-html', found: false, verified: false
        },
        readbackSource: 'anonymous-public-individual-post-api'
      },
      expectedReadbacks: 1
    },
    {
      name: 'api-only-comment',
      kind: 'ordinary-comment',
      sourceId: 'parent-post-api-only',
      payload: { postId: 'parent-post-api-only', text: 'The exact saved API-only comment.' },
      remoteId: 'api-only-public-comment',
      evidence: {
        available: true, visible: true, remoteId: 'api-only-public-comment',
        verificationStatus: 'verified', threadListed: true,
        readbackSource: 'authenticated-thread-comments',
        renderedVerificationStatus: 'unknown',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', found: false, verified: false
        }
      },
      expectedReadbacks: 0
    }
  ];

  for (const scenario of scenarios) {
    const h = createHarness({ now });
    h.ports.researchRepository = { saveResearchRecord: async () => true };
    const id = 'saved-outcome-' + scenario.name;
    const idempotencyKey = 'moltbook:' + id;
    const intent = createPublicActionIntent({
      id, idempotencyKey, kind: scenario.kind, sourceId: scenario.sourceId,
      payload: scenario.payload, createdAt: now
    });
    h.storage.intents.push(intent);
    h.storage.outcomes.push({
      actionId: id,
      idempotencyKey,
      transportOutcome: 'accepted',
      publicReadback: 'visible',
      publicReadbackEvidence: { ...scenario.evidence, remoteId: scenario.remoteId },
      submissionEvidence: {
        status: 201, remoteId: scenario.remoteId, submittedAt: now,
        verificationRequired: true, verificationStatus: 'verified', verified: true
      },
      recordedAt: now,
      resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
    });

    const candidate = createJob({
      id, idempotencyKey, priority: 2, state: 'queued',
      reason: 'resume saved public outcome',
      kind: scenario.kind, sourceId: scenario.sourceId,
      payload: scenario.payload, createdAt: now
    });
    let readbackCalls = 0;
    let submitCalls = 0;
    h.ports.platform.readPublic = async () => {
      readbackCalls += 1;
      return {
        available: false, visible: false, verified: false,
        verificationStatus: 'unknown', evidence: 'readback-unavailable'
      };
    };
    h.ports.platform.submit = async () => {
      submitCalls += 1;
      throw new Error('saved public outcomes must never be resubmitted');
    };

    const result = await runHeartbeat({
      runId: 'resume-' + scenario.name,
      leaseMs: 60_000,
      jobs: [candidate],
      heartbeatState: h.heartbeatState
    }, h.ports);

    assert.equal(readbackCalls, scenario.expectedReadbacks, scenario.name);
    assert.equal(submitCalls, 0, scenario.name);
    assert.equal(result.publicWrites, 0, scenario.name);
    if (scenario.expectedReadbacks === 0) {
      assert.equal(result.job.state, 'completed', scenario.name);
      assert.equal(result.job.reason, 'public-readback-already-confirmed', scenario.name);
    } else {
      assert.notEqual(result.job.state, 'completed', scenario.name);
      assert.equal(result.publicReadback, 'unavailable', scenario.name);
    }
  }
});


test('a publicly visible comment counts as published even when its green badge is absent', async () => {
  const now = '2026-12-07T12:05:00.000Z';
  const h = createHarness({ now });
  h.ports.platform.submit = async intent => ({
    accepted: true, status: 201, remoteId: 'visible-pending-badge',
    verificationRequired: true, verificationStatus: 'pending', verified: false,
    submittedAt: now, actionId: intent.id
  });
  h.ports.platform.readPublic = async () => ({
    available: true, visible: true, verified: false,
    verificationStatus: 'pending', remoteId: 'visible-pending-badge', threadListed: true,
    readbackSource: 'anonymous-public-thread-comments',
    evidence: 'exact comment is public but its green badge is pending'
  });
  const result = await runHeartbeat({
    runId: 'visible-pending-badge', leaseMs: 60_000,
    jobs: [job('visible-pending-badge', 'ordinary-comment', 2, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  const budget = await h.ports.storage.getBudgetSnapshot('ordinaryComments', now);
  assert.equal(budget.used, 1);
  assert.equal(budget.uncertain, 0,
    'exact public thread listing settles the reservation; badge metadata is separate');
});

test('a rejected and publicly absent comment releases its reservation instead of consuming daily usage', async () => {
  const now = '2026-12-07T12:06:00.000Z';
  const h = createHarness({ now });
  h.ports.platform.submit = async () => ({ accepted: false, status: 422, reason: 'rejected' });
  h.ports.platform.readPublic = async () => ({
    available: true, visible: false, verified: false,
    verificationStatus: 'unknown', threadListed: false,
    readbackSource: 'authenticated-thread-comments',
    evidence: 'rejected-comment-not-visible'
  });
  const result = await runHeartbeat({
    runId: 'rejected-comment-not-visible', leaseMs: 60_000,
    jobs: [job('rejected-comment-not-visible', 'ordinary-comment', 2, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.transportOutcome, 'rejected');
  assert.equal(result.resolution.state, 'not-visible');
  const budget = await h.ports.storage.getBudgetSnapshot('ordinaryComments', now);
  assert.equal(budget.used, 0);
  assert.equal(budget.pending, 0);
  assert.equal(budget.uncertain, 0);
});

test('prioritises a due original post and saves intent before submit and public readback', async () => {
  assert.equal(typeof engine.runHeartbeat, 'function');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-1'] });
  const jobs = [
    job('comment-1', 'ordinary-comment', 2, now),
    job('post-1', 'post', 1, now, now)
  ];
  const result = await runHeartbeat({
    runId: 'run-1', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'post-1');
  assert.equal(result.job.state, 'completed'); // Public readback is visible and Moltbook did not require a challenge.
  assert.equal(h.events.indexOf('save-intent') < h.events.indexOf('submit'), true);
  assert.equal(h.events.indexOf('submit') < h.events.indexOf('readback'), true);
  assert.equal(h.heartbeatState.postCountByUtcDate['2026-12-07'], 1);
});


test('closes a queued action with an already-confirmed public outcome without resubmitting', async () => {
  const now = '2026-12-13T21:45:00.000Z';
  const h = createHarness({ now });
  const queued = job('old-notification-reply', 'notification-reply', 1, now);
  const intent = createPublicActionIntent({
    id: queued.id,
    idempotencyKey: queued.idempotencyKey,
    kind: 'notification-reply',
    sourceId: queued.sourceId,
    payload: queued.payload,
    createdAt: now
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: queued.id,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true, visible: true, threadListed: true,
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
      verificationStatus: 'verified', remoteId: 'moltbook-comment-queued-reply',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', found: true, verified: true,
        commentId: 'moltbook-comment-queued-reply'
      },
      readbackAt: now, evidence: 'independent-thread-readback-and-rendered-green-badge-confirmed'
    },
    submissionEvidence: { status: 201, remoteId: 'moltbook-comment-queued-reply', submittedAt: now },
    resolution: { state: 'visible', retryable: false, reason: 'browser-public-readback-confirmed' }
  });

  const result = await runHeartbeat({
    runId: 'close-already-visible-reply',
    leaseMs: 60_000,
    jobs: [queued],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'processed', JSON.stringify(result));
  assert.equal(result.job.state, 'completed');
  assert.equal(result.job.reason, 'public-readback-already-confirmed');
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.events.includes('submit'), false);
  assert.equal(h.events.includes('readback'), false);
});

test('legacy exact rendered comment card without its green badge is accepted as published', async () => {
  const now = '2026-12-13T21:45:00.000Z';
  const id = 'legacy-rendered-card-comment-outcome';
  const remoteId = 'legacy-rendered-card-comment';
  const h = createHarness({ now });
  const queued = job(id, 'ordinary-comment', 1, now);
  const intent = createPublicActionIntent({
    id: queued.id, idempotencyKey: queued.idempotencyKey, kind: 'ordinary-comment',
    sourceId: queued.sourceId, payload: queued.payload, createdAt: now
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: id,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true, visible: true, threadListed: false, profileListed: false,
      remoteId, readbackSource: 'public-post-page-html',
      renderedVerificationStatus: 'unverified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', commentId: remoteId, found: true, verified: false
      },
      readbackAt: now, evidence: 'exact rendered public comment card without a green badge'
    },
    submissionEvidence: { status: 201, remoteId, submittedAt: now },
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });

  const result = await runHeartbeat({
    runId: 'recheck-legacy-rendered-card-comment',
    scheduledSlot: now,
    leaseMs: 60_000,
    jobs: [queued],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.job?.state, 'completed',
    'an exact rendered comment card is a publication PASS without challenge metadata');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.publicWrites ?? 0, 0);
  assert.equal(h.events.includes('submit'), false,
    'legacy recovery must never repeat the public submission');
  assert.equal(h.platform.writes.length, 0,
    'GET-only recovery must never repeat the public submission');
});

test('legacy API-only comment outcome trusts its exact saved public visibility without a green badge', async () => {
  const now = '2026-12-13T21:45:00.000Z';
  const id = 'legacy-api-only-comment-outcome';
  const h = createHarness({ now, visibleIds: [id] });
  const queued = job(id, 'notification-reply', 1, now);
  const intent = createPublicActionIntent({
    id: queued.id, idempotencyKey: queued.idempotencyKey, kind: 'notification-reply',
    sourceId: queued.sourceId, payload: queued.payload, createdAt: now
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: id,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true, visible: true, threadListed: true,
      readbackSource: 'authenticated-thread-comments',
      verificationStatus: 'verified', remoteId: 'legacy-api-only-comment',
      readbackAt: now, evidence: 'legacy API-only thread listing without rendered badge'
    },
    submissionEvidence: { status: 201, remoteId: 'legacy-api-only-comment', submittedAt: now },
    resolution: { state: 'visible', retryable: false, reason: 'legacy-api-visible' }
  });

  const result = await runHeartbeat({
    runId: 'recheck-legacy-api-only-comment',
    leaseMs: 60_000,
    jobs: [queued],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(h.events.includes('readback'), false,
    'an exact saved public thread listing is sufficient without a rendered badge');
  assert.equal(h.events.includes('submit'), false,
    'legacy recovery must never repeat the public submission');
  assert.equal(h.platform.writes.length, 0);
});

test('legacy API-only post outcome remains unconfirmed after one GET-only recovery', async () => {
  const now = '2026-12-13T21:45:00.000Z';
  const id = 'legacy-api-only-post-outcome';
  const h = createHarness({ now, visibleIds: [id], apiOnlyPostIds: [id] });
  const queued = job(id, 'post', 1, now, now);
  const intent = createPublicActionIntent({
    id: queued.id, idempotencyKey: queued.idempotencyKey, kind: 'post',
    sourceId: queued.sourceId, payload: queued.payload, createdAt: now
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: id,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true, visible: true, profileListed: true,
      renderedListed: null,
      profileReadbackSource: 'public-profile-api-only-fallback',
      verificationStatus: 'verified', remoteId: 'legacy-api-only-post',
      renderedVerificationStatus: 'unknown',
      renderedBadgeEvidence: { found: false, verified: false },
      readbackAt: now, evidence: 'legacy API-only profile listing without rendered badge'
    },
    submissionEvidence: { status: 201, remoteId: 'legacy-api-only-post', submittedAt: now },
    resolution: { state: 'visible', retryable: false, reason: 'legacy-api-visible' }
  });

  const result = await runHeartbeat({
    runId: 'recheck-legacy-api-only-post',
    leaseMs: 60_000,
    jobs: [queued],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.notEqual(result.job.state, 'completed',
    'API-only profile data must not complete a post as publicly visible');
  assert.equal(result.publicReadback, 'unavailable');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(h.events.includes('readback'), true,
    'legacy API-only evidence requires one bounded GET-only reconciliation');
  assert.equal(h.events.includes('submit'), false,
    'legacy recovery must never repeat the public submission');
  assert.equal(h.platform.writes.length, 0);
});

test('failed verified-example storage resumes as a local learning task without another public write', async () => {
  const now = '2026-12-15T19:00:00.000Z';
  const h = createHarness({ now });
  const id = 'verified-post-learning-retry';
  const payload = {
    text: 'The kettle has promoted the calendar because tea breaks have better attendance.',
    title: 'A practical promotion',
    postDraftId: 'AI-verified-post-learning-retry',
    postDraftEditorialReview: {
      passed: true, tier: 'gold',
      scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }
    }
  };
  const queued = createJob({
    id, idempotencyKey: 'moltbook:' + id, priority: 1, kind: 'post',
    sourceId: 'slot-2026-12-15-18', reason: 'verified post example capture retry',
    payload, scheduledAt: now, createdAt: now
  });
  const intent = createPublicActionIntent({
    id, idempotencyKey: queued.idempotencyKey, kind: 'post',
    sourceId: queued.sourceId, payload, createdAt: now
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: id,
    idempotencyKey: queued.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true, visible: true, remoteId: 'remote-post-verified-retry',
      verificationStatus: 'verified', profileListed: true, renderedListed: true,
      profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: true, verified: true },
      readbackAt: now, evidence: 'exact author, post and rendered green challenge confirmed in the public profile'
    },
    submissionEvidence: {
      remoteId: 'remote-post-verified-retry', verificationRequired: true,
      verificationStatus: 'verified', verified: true
    },
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });

  let saveAttempts = 0;
  const savedRecords = [];
  const researchRepository = {
    async listResearchRecords() { return savedRecords; },
    async saveResearchRecord(record) {
      if (record.kind === 'writing-quality-example') {
        saveAttempts += 1;
        if (saveAttempts <= 2) {
          throw Object.assign(new Error('temporary storage network timeout'), { code: 'ETIMEDOUT' });
        }
      }
      savedRecords.push(record);
      return record;
    }
  };
  let submitCalls = 0;
  let readbackCalls = 0;
  h.ports.platform.submit = async () => {
    submitCalls += 1;
    throw new Error('a saved verified action must never be submitted again');
  };
  h.ports.platform.readPublic = async () => {
    readbackCalls += 1;
    throw new Error('the saved verified receipt should be sufficient for local learning retry');
  };

  const first = await runHeartbeat({
    runId: 'verified-example-capture-first', leaseMs: 60_000,
    jobs: [queued], heartbeatState: h.heartbeatState
  }, { ...h.ports, researchRepository });
  assert.equal(first.status, 'deferred');
  assert.equal(first.job.reason, 'writing-example-capture-pending');
  assert.equal(first.job.payload.writingExampleCaptureAttempts, 1);
  assert.equal(first.publicWrites, 0);
  assert.equal(saveAttempts, 2);

  h.clock.advanceBy(60 * 60_000);
  const second = await runHeartbeat({
    runId: 'verified-example-capture-retry', leaseMs: 60_000,
    jobs: [first.job], heartbeatState: h.heartbeatState
  }, { ...h.ports, researchRepository });
  assert.equal(second.status, 'processed');
  assert.equal(second.job.state, 'completed');
  assert.equal(second.job.reason, 'public-readback-already-confirmed');
  assert.equal(second.publicWrites, 0);
  assert.equal(saveAttempts, 3);
  assert.equal(submitCalls, 0);
  assert.equal(readbackCalls, 0);
  const examples = savedRecords.filter(record => record.kind === 'writing-quality-example');
  assert.equal(examples.length, 1);
  assert.equal(examples[0].publicEvidence.remoteId, 'remote-post-verified-retry');
});

test('rechecks deferred jobs after inbox work so a retry becoming due mid-invocation is not missed', async () => {
  let clockNow = '2026-12-11T04:15:47.000Z';
  const h = createHarness({ now: clockNow, visibleIds: ['comment-due-during-wake'] });
  h.ports.clock = { now: () => clockNow };
  h.ports.notifications = { async sync() {
    clockNow = '2026-12-11T04:15:51.000Z';
    return { available: true, pendingWork: [] };
  } };
  const dueDuringWake = createJob({
    id: 'comment-due-during-wake',
    idempotencyKey: 'comment-due-during-wake',
    priority: 2,
    state: 'deferred',
    reason: 'controlled-retry',
    nextAttemptAt: '2026-12-11T04:15:50.000Z',
    kind: 'ordinary-comment',
    sourceId: 'comment-due-during-wake',
    payload: { text: 'A short, safe comment.' },
    createdAt: '2026-12-11T04:00:00.000Z'
  });
  const result = await runHeartbeat({
    runId: 'retry-due-during-invocation',
    leaseMs: 60_000,
    jobs: [dueDuringWake],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'comment-due-during-wake');
  assert.equal(h.platform.writes.length, 1);
});

test('a due scheduled post is processed first, then the independent research cycle still runs', async () => {
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-priority-1'] });
  let researchCalls = 0;
  let notificationSyncCalls = 0;
  h.ports.notifications = { async sync() { notificationSyncCalls += 1; return { available: true, pendingWork: [] }; } };
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 10 }; } };
  const result = await runHeartbeat({
    runId: 'post-before-research', leaseMs: 60_000,
    jobs: [job('post-priority-1', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'post-priority-1');
  assert.equal(researchCalls, 1);
  assert.equal(notificationSyncCalls, 1);
});

test('a second due post cannot occupy the second step of the same logical heartbeat', async () => {
  const now = '2026-12-07T09:00:00.000Z';
  const logicalHeartbeatId = 'logical-post-fairness-heartbeat';
  const h = createHarness({ now, visibleIds: ['post-fairness-first', 'comment-fairness-second'] });
  const first = await runHeartbeat({
    runId: 'post-fairness-first-step',
    logicalHeartbeatId,
    leaseMs: 60_000,
    jobs: [
      job('post-fairness-first', 'post', 1, now, now),
      job('post-fairness-second', 'post', 1, now, now),
      job('comment-fairness-second', 'ordinary-comment', 2, now, now)
    ],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  assert.equal(first.job.kind, 'post');
  assert.equal(h.heartbeatState.lastPostJobHeartbeatId, logicalHeartbeatId);

  const second = await runHeartbeat({
    runId: 'post-fairness-second-step',
    logicalHeartbeatId,
    leaseMs: 60_000,
    jobs: [
      job('post-fairness-second', 'post', 1, now, now),
      job('comment-fairness-second', 'ordinary-comment', 2, now, now)
    ],
    heartbeatState: h.heartbeatState,
    utcDateCount: 1
  }, h.ports);
  assert.equal(second.job.kind, 'ordinary-comment');
  assert.equal(second.job.id, 'comment-fairness-second');
});

test('a waiting notification reply gets the second step instead of a second due post', async () => {
  const now = '2026-12-07T09:00:00.000Z';
  const logicalHeartbeatId = 'logical-notification-fairness-heartbeat';
  const h = createHarness({ now, visibleIds: ['post-notification-first', 'notification-second-step'] });
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };
  const first = await runHeartbeat({
    runId: 'notification-fairness-first-step',
    logicalHeartbeatId,
    leaseMs: 60_000,
    jobs: [
      job('post-notification-first', 'post', 1, now, now),
      job('post-notification-second', 'post', 1, now, now)
    ],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  assert.equal(first.job.kind, 'post');

  const reply = job('notification-second-step', 'notification-reply', 3, now, now);
  const second = await runHeartbeat({
    runId: 'notification-fairness-second-step',
    logicalHeartbeatId,
    leaseMs: 60_000,
    jobs: [
      job('post-notification-second', 'post', 1, now, now),
      reply
    ],
    heartbeatState: h.heartbeatState,
    utcDateCount: 1
  }, h.ports);
  assert.equal(second.job.kind, 'notification-reply');
  assert.equal(second.job.id, reply.id);
});

test('a due community comment is processed first and discovery still runs afterwards', async () => {
  const now = '2026-12-07T09:02:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-before-notification'] });
  let researchCalls = 0;
  let notificationSyncCalls = 0;
  h.ports.notifications = { async sync() { notificationSyncCalls += 1; return { available: false, reason: 'inbox-unavailable' }; } };
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 10 }; } };
  const result = await runHeartbeat({
    runId: 'comment-before-notification', leaseMs: 60_000,
    jobs: [job('comment-before-notification', 'ordinary-comment', 4, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'comment-before-notification');
  assert.equal(notificationSyncCalls, 1);
  assert.equal(researchCalls, 1);
});

test('an unverified inbox never sends an old notification reply but does not block an ordinary comment', async () => {
  const now = '2026-12-07T09:03:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-during-inbox-outage'] });
  h.ports.notifications = { async sync() { return { available: false, reason: 'inbox-unavailable' }; } };
  const jobs = [
    job('old-notification-reply', 'notification-reply', 1, now),
    job('comment-during-inbox-outage', 'ordinary-comment', 4, now)
  ];
  await Promise.all(jobs.map(item => h.ports.storage.saveJob(item)));
  const result = await runHeartbeat({
    runId: 'safe-comment-during-inbox-outage', leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed', JSON.stringify({ result, events: h.events, writes: h.platform.writes, heartbeatState: h.heartbeatState }));
  assert.equal(result.job.id, 'comment-during-inbox-outage');
  assert.equal(h.events.includes('submit'), true);
  assert.equal(h.events.some(item => item.includes('old-notification-reply')), false);
});

test('the daily post cap parks posts until UTC reset but still allows ordinary comments', async () => {
  const now = '2026-12-08T22:50:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-after-daily-post-cap'] });
  h.heartbeatState.postCountByUtcDate = { '2026-12-08': 5 };
  let notificationSyncCalls = 0;
  h.ports.notifications = { async sync() { notificationSyncCalls += 1; return { available: true, pendingWork: [] }; } };
  const scheduledPostBase = job('post-after-daily-post-cap', 'post', 1, now);
  const scheduledPost = { ...scheduledPostBase, payload: { ...scheduledPostBase.payload, postSlotKey: '2026-12-08:mischief-humour' } };
  const jobs = [scheduledPost, job('comment-after-daily-post-cap', 'ordinary-comment', 4, now)];
  const result = await runHeartbeat({
    runId: 'comment-after-daily-post-cap',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'comment-after-daily-post-cap');
  assert.equal(notificationSyncCalls, 1);
  assert.equal(h.events.includes('submit'), true);
  assert.equal(jobs[0].state, 'deferred');
  assert.equal(jobs[0].nextAttemptAt, '2026-12-09T00:00:00.000Z');
});

test('the daily post cap does not block notifications or research when no other work is due', async () => {
  const now = '2026-12-08T22:51:00.000Z';
  const h = createHarness({ now });
  h.heartbeatState.postCountByUtcDate = { '2026-12-08': 5 };
  let notificationSyncCalls = 0;
  let researchCalls = 0;
  h.ports.notifications = { async sync() { notificationSyncCalls += 1; return { available: true, pendingWork: [] }; } };
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 3 }; } };
  const result = await runHeartbeat({
    runId: 'research-after-daily-post-cap',
    leaseMs: 60_000,
    jobs: [job('post-after-daily-post-cap', 'post', 1, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(notificationSyncCalls, 1);
  assert.equal(researchCalls, 1);
  assert.equal(h.events.includes('submit'), false);
});

test('a notification inbox outage does not stop independent discussion discovery', async () => {
  const now = '2026-12-07T09:04:00.000Z';
  const h = createHarness({ now });
  let researchCalls = 0;
  h.ports.notifications = { async sync() { return { available: false, reason: 'inbox-unavailable' }; } };
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 10 }; } };
  const result = await runHeartbeat({
    runId: 'inbox-outage-before-discovery', leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'notification-inbox-unavailable');
  assert.equal(researchCalls, 1);
});

test('held notification work does not starve independent research or discovery', async () => {
  const now = '2026-12-07T09:05:00.000Z';
  const h = createHarness({ now });
  let researchCalls = 0;
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [{ id: 'notification-1' }] }; } };
  h.ports.storage.listOpenJobs = async () => [];
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 10 }; } };
  const result = await runHeartbeat({
    runId: 'notification-does-not-starve-research', leaseMs: 60_000, jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'notification-reply-needs-a-safe-draft');
  assert.equal(researchCalls, 1, 'discovery must run even while a notification reply remains held');
  assert.deepEqual(result.pendingNotificationWork, [{ id: 'notification-1' }]);
});

test('research-created community work can proceed while a notification reply remains held', async () => {
  const now = '2026-12-07T09:06:00.000Z';
  const h = createHarness({ now, visibleIds: ['discovered-comment'] });
  const discovered = job('discovered-comment', 'ordinary-comment', 4, now);
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [{ id: 'held-notification' }] }; } };
  h.ports.research = { async runCycle() {
    return { initialCommentsQueued: 1, discussionsFound: 1 };
  } };
  h.ports.storage.listOpenJobs = async () => [discovered];
  const result = await runHeartbeat({
    runId: 'community-work-with-held-notification', leaseMs: 60_000, jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'discovered-comment');
  assert.equal(h.platform.writes.length, 1);
  assert.deepEqual(result.pendingNotificationWork, [{ id: 'held-notification' }]);
});

test('defers a write until 21 seconds after the last public attempt', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-1'] });
  h.heartbeatState.lastPublicWriteAt = '2026-12-07T11:59:50.000Z';
  const jobs = [job('comment-1', 'ordinary-comment', 2, now)];
  const result = await runHeartbeat({
    runId: 'run-2', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'deferred');
  assert.equal(jobs[0].state, 'deferred');
  assert.equal(jobs[0].nextAttemptAt, '2026-12-07T12:00:11.000Z');
  assert.equal(h.platform.writes.length, 0);
});

test('an orphaned running intent defers its GET to the durable Workflow readback step', async () => {
  const now = '2026-12-07T12:30:00.000Z';
  const originalCreatedAt = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const id = 'comment-intent-deferred-readback';
  const idempotencyKey = 'moltbook:comment-intent-deferred-readback';
  const payload = { text: 'A previously intended public comment.' };
  h.storage.intents.push(createPublicActionIntent({
    id, idempotencyKey, kind: 'ordinary-comment', sourceId: 'post-44',
    payload, createdAt: originalCreatedAt
  }));
  const jobs = [createJob({
    id, idempotencyKey, priority: 3, state: 'running',
    reason: 'interrupted-public-action-preparation', kind: 'ordinary-comment',
    sourceId: 'post-44', payload, createdAt: originalCreatedAt
  })];
  const reservation = reserveUsage(h.ledger, 'ordinaryComments', 1, id, now);
  assert.equal(reservation.ok, true);
  h.storage.getPendingUsageReservationForJob = async (jobId, bucket) => {
    assert.equal(jobId, id);
    assert.equal(bucket, 'ordinaryComments');
    return { status: 'found', reservation: reservation.reservation };
  };
  let readbackCalls = 0;
  h.platform.readPublic = async () => {
    readbackCalls += 1;
    return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'deferred-to-workflow' };
  };
  const result = await runHeartbeat({
    runId: 'intent-without-outcome-deferred-readback',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState,
    deferPublicReadback: true,
    deferPublicSubmissionToCoordinator: true
  }, h.ports);
  assert.equal(result.readbackOnlyRecovery, true, JSON.stringify(result));
  assert.equal(result.actionId, id);
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 0, 'the preparation step must leave the single GET to its own durable readback step');
  assert.equal(h.storage.outcomes.length, 0, 'preparation must not persist a speculative readback outcome');
  assert.equal(h.platform.writes.length, 0);
});

test('an orphaned queued intent saved before reservation defers its GET to durable Workflow readback', async () => {
  const now = '2026-12-07T12:30:00.000Z';
  const originalCreatedAt = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const id = 'comment-intent-before-reservation';
  const idempotencyKey = 'moltbook:comment-intent-before-reservation';
  const payload = { text: 'A previously intended public comment.' };
  h.storage.intents.push(createPublicActionIntent({
    id, idempotencyKey, kind: 'ordinary-comment', sourceId: 'post-45',
    payload, createdAt: originalCreatedAt
  }));
  const jobs = [createJob({
    id, idempotencyKey, priority: 3, state: 'queued',
    reason: 'interrupted-public-action-preparation', kind: 'ordinary-comment',
    sourceId: 'post-45', payload, createdAt: originalCreatedAt
  })];
  h.storage.getPendingUsageReservationForJob = async (jobId, bucket) => {
    assert.equal(jobId, id);
    assert.equal(bucket, 'ordinaryComments');
    return { status: 'not-found', reservation: null };
  };
  let readbackCalls = 0;
  h.platform.readPublic = async () => {
    readbackCalls += 1;
    return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'deferred-to-workflow' };
  };
  const result = await runHeartbeat({
    runId: 'queued-intent-without-reservation-deferred-readback',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState,
    deferPublicReadback: true,
    deferPublicSubmissionToCoordinator: true
  }, h.ports);

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.actionId, id);
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 0, 'the preparation step leaves the GET to its durable readback step');
  assert.equal(h.storage.outcomes.length, 0, 'preparation must not persist a speculative readback outcome');
  assert.equal(h.platform.writes.length, 0, 'an intent without a reservation or submission marker must never POST');
});

test('an orphaned running intent without an outcome is read back before any resubmission', async () => {
  const now = '2026-12-07T12:30:00.000Z';
  const originalCreatedAt = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const id = 'comment-intent-without-outcome';
  const idempotencyKey = 'moltbook:comment-intent-without-outcome';
  const payload = { text: 'A previously intended public comment.' };
  h.storage.intents.push(createPublicActionIntent({
    id, idempotencyKey, kind: 'ordinary-comment', sourceId: 'post-43',
    payload, createdAt: originalCreatedAt
  }));
  const jobs = [createJob({
    id, idempotencyKey, priority: 3, state: 'running',
    reason: 'interrupted-public-action-preparation', kind: 'ordinary-comment',
    sourceId: 'post-43', payload, createdAt: originalCreatedAt
  })];
  const reservation = reserveUsage(h.ledger, 'ordinaryComments', 1, id, now);
  assert.equal(reservation.ok, true);
  h.storage.getPendingUsageReservationForJob = async (jobId, bucket) => {
    assert.equal(jobId, id);
    assert.equal(bucket, 'ordinaryComments');
    return { status: 'found', reservation: reservation.reservation };
  };
  let readbackCalls = 0;
  h.platform.readPublic = async (_actionId, intent, submission) => {
    readbackCalls += 1;
    assert.equal(intent.createdAt, originalCreatedAt);
    assert.equal(submission.usageReservationId, reservation.reservation.id,
      'readback receives the exact recovered usage reservation without exposing action text');
    return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'temporary-readback-unavailable' };
  };
  const result = await runHeartbeat({
    runId: 'intent-without-outcome-readback', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.job.state, 'deferred');
  assert.equal(result.job.reason, 'public-readback-unavailable');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.storage.outcomes.at(-1).transportOutcome, 'unknown-before-recovery');
  assert.equal(h.storage.outcomes.at(-1).submissionEvidence.usageReservationId, reservation.reservation.id);
  const budget = await h.storage.getBudgetSnapshot('ordinaryComments', now);
  assert.equal(budget.uncertain, 1, 'the original reservation must remain charged when public visibility is unknown');
});

test('reconciles an uncertain notification reply by readback only and never resubmits it', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const jobs = [job('notification-reply-uncertain', 'notification-reply', 2, now)];
  const first = await runHeartbeat({
    runId: 'run-3', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(first.resolution.state, 'uncertain');
  assert.equal(first.job.state, 'deferred');

  h.clock.set('2026-12-07T12:30:00.000Z');
  h.platform.readbacks.push('notification-reply-uncertain');
  jobs[0] = createJob({
    ...first.job, state: 'queued', reason: 'retrying-readback-only-recovery', nextAttemptAt: null
  });
  const second = await runHeartbeat({
    runId: 'run-4', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.resolution.state, 'visible');
  assert.equal(second.job.state, 'completed');
  assert.equal(second.publicWrites, 0);
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.events.filter(event => event === 'readback').length, 2);
});

test('defers uncertain actions with a bounded readback-only retry time', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const jobs = [job('comment-still-uncertain', 'ordinary-comment', 2, now)];
  const first = await runHeartbeat({
    runId: 'run-uncertain-first', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  h.clock.set('2026-12-07T12:30:00.000Z');
  jobs[0] = createJob({
    ...first.job, state: 'queued', reason: 'retrying-readback-only-recovery', nextAttemptAt: null
  });
  const second = await runHeartbeat({
    runId: 'run-uncertain-second', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.job.state, 'deferred');
  assert.equal(second.job.reason, 'submission-accepted-verification-passed-readback-pending');
  assert.equal(second.job.nextAttemptAt, '2026-12-07T13:00:00.000Z');
  assert.equal(second.publicWrites, 0);
  assert.equal(h.platform.writes.length, 1);
});

test('stops automatic readback recovery after six checks without resending the public action', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const jobs = [job('comment-recovery-limit', 'ordinary-comment', 2, now)];
  const first = await runHeartbeat({
    runId: 'run-recovery-limit-first', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(first.job.state, 'deferred');

  let result = first;
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    h.clock.set(result.job.nextAttemptAt);
    jobs[0] = createJob({
      ...result.job,
      state: 'queued',
      reason: 'retrying-readback-only-recovery',
      nextAttemptAt: null
    });
    result = await runHeartbeat({
      runId: `run-recovery-limit-${attempt}`,
      leaseMs: 60_000,
      jobs,
      heartbeatState: h.heartbeatState
    }, h.ports);
  }

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'public-readback-recovery-exhausted');
  assert.equal(result.job.nextAttemptAt, null);
  assert.equal(result.job.payload.publicReadbackAttemptCount, 6);
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.events.filter(event => event === 'readback').length, 7);
});

test('does not send if the intent cannot be saved first', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-1'], saveIntent: false });
  const jobs = [job('comment-1', 'ordinary-comment', 2, now)];
  const result = await runHeartbeat({
    runId: 'run-5', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'held');
  assert.equal(result.job.reason, 'intent-save-not-confirmed');
  assert.equal(h.platform.writes.length, 0);
});

test('parks a sixth post until the next UTC day without stopping other work', async () => {
  const now = '2026-12-07T22:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-6'] });
  h.heartbeatState.postCountByUtcDate['2026-12-07'] = 5;
  const jobs = [job('post-6', 'post', 1, now, now)];
  const result = await runHeartbeat({
    runId: 'run-6', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState, utcDateCount: 5
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(h.platform.writes.length, 0);
  assert.equal(jobs[0].state, 'held');
});

test('one heartbeat allows up to three ordinary comments', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const ids = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  const h = createHarness({ now, visibleIds: ids });
  const jobs = ids.map((id) => job(id, 'ordinary-comment', 2, now));
  const result = await runHeartbeat({
    runId: 'run-7', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.ordinaryCommentsSent <= 3, true);
  assert.equal(h.platform.writes.length <= 3, true);
});

test('checks the public profile on every acquired heartbeat, even with an empty queue', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now });
  const result = await runHeartbeat({
    runId: 'run-profile-check', leaseMs: 60_000, jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(h.platform.profileChecks.length, 1);
  assert.equal(h.events[0], 'profile-check');
});

test('every heartbeat saves the full public post and comment snapshot for owner readback', async () => {
  const now = '2026-12-09T07:45:00.000Z';
  const h = createHarness({ now });
  h.platform.setPublicProfileSnapshot({
    available: true,
    profile: { name: 'rustybollocks', id: 'rusty-1', publicUrl: 'https://www.moltbook.com/u/rustybollocks' },
    publicFeed: {
      source: 'moltbook-public-agent-profile',
      publicProfileUrl: 'https://www.moltbook.com/u/rustybollocks',
      recentPosts: 1,
      recentComments: 1,
      posts: [
        { id: 'post-live-1', title: 'A post', text: 'Exact public post text.',
          verificationStatus: 'verified', publiclyListed: true, verificationPassed: true, profileListedAndVerified: true,
          publicUrl: 'https://www.moltbook.com/post/post-live-1' },
        { id: 'post-pending-2', title: 'A pending post', text: 'Visible while verification is pending.',
          verificationStatus: 'pending', publiclyListed: true, verificationPassed: false, profileListedAndVerified: false,
          publicUrl: 'https://www.moltbook.com/post/post-pending-2' }
      ],
      comments: [
        { id: 'comment-live-1', postId: 'post-live-1', text: 'Exact public comment text.',
          verificationStatus: 'verified', publiclyListed: true, profileListedAndVerified: true,
          publicUrl: 'https://www.moltbook.com/post/post-live-1' },
        { id: 'comment-pending-2', postId: 'post-live-1', text: 'Visible pending comment.',
          verificationStatus: 'pending', publiclyListed: true, profileListedAndVerified: false,
          publicUrl: 'https://www.moltbook.com/post/post-live-1' }
      ]
    }
  });
  const result = await runHeartbeat({
    runId: 'run-profile-snapshot', logicalHeartbeatId: 'logical-profile-snapshot',
    wakeSlot: now, leaseMs: 60_000, jobs: [], heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(result.profileCheck.wakeSlot, now);
  const saved = h.storage.heartbeatEvents.find(event => event.type === 'profile-check-completed');
  assert.ok(saved);
  assert.equal(saved.details.publicActivitySnapshot.posts[0].text, 'Exact public post text.');
  assert.equal(saved.details.publicActivitySnapshot.comments[0].text, 'Exact public comment text.');
  assert.equal(saved.details.publicActivitySnapshot.comments[0].verificationStatus, 'verified');
  assert.equal(saved.details.publicListedPostsCount, 2, 'the rendered profile card list is counted separately');
  assert.equal(saved.details.publicListedCommentsCount, 2, 'profile API comment entries are counted separately from verification');
  assert.equal(saved.details.publicListedVerifiedPostsCount, 1);
  assert.equal(saved.details.publicListedVerifiedCommentsCount, 1);
});

test('unavailable public profile is recorded but does not block an original post', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-profile'] });
  h.platform.setProfileAvailable(false);
  const jobs = [job('post-profile', 'post', 1, now, now)];
  const result = await runHeartbeat({
    runId: 'run-profile-unavailable', leaseMs: 60_000, jobs,
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.platform.writes[0].kind, 'post');
  assert.equal(jobs[0].state, 'completed');
  assert.equal(h.events.includes('profile-check'), true);
  assert.equal(h.events.indexOf('profile-check') < h.events.indexOf('submit'), true);
});

test('unavailable public profile does not block an ordinary comment', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-profile'] });
  h.platform.setProfileAvailable(false);
  const jobs = [job('comment-profile', 'ordinary-comment', 2, now)];
  const result = await runHeartbeat({
    runId: 'run-comment-profile-unavailable', leaseMs: 60_000, jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.platform.writes[0].kind, 'ordinary-comment');
  assert.equal(jobs[0].state, 'completed');
});

test('notification inbox failure does not block a due original post', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-notification-outage'] });
  h.ports.notifications = { sync: async () => ({ available: false, reason: 'inbox-temporarily-unavailable' }) };
  const jobs = [job('post-notification-outage', 'post', 1, now, now)];
  const result = await runHeartbeat({
    runId: 'run-inbox-unavailable', leaseMs: 60_000, jobs,
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(jobs[0].state, 'completed');
});

test('saves the action intent before attempting a resource reservation', async () => {
  const now = '2026-12-07T14:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-budget'] });
  const jobToRun = job('comment-budget', 'ordinary-comment', 2, now);
  const state = h.ledger;
  const reserved = state.reservations;
  const result = await runHeartbeat({
    runId: 'run-budget-order', leaseMs: 60_000, jobs: [jobToRun],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(h.storage.intents.length, 1);
  assert.equal(reserved.size, 1);
});

test('an unavailable durable post count blocks posts but does not block when readback becomes available', async () => {
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-count-recovered'] });
  const post = job('post-count-recovered', 'post', 1, now, now);
  await h.storage.saveJob(post);
  h.heartbeatState.postCountReadbackStatusByUtcDate = { '2026-12-07': 'unavailable' };

  const blocked = await runHeartbeat({
    runId: 'post-count-unavailable',
    logicalHeartbeatId: 'post-count-unavailable-hb',
    leaseMs: 60_000,
    jobs: [post],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  assert.equal(blocked.status, 'idle');
  assert.equal(h.platform.writes.length, 0);
  assert.equal((await h.storage.getJob(post.id)).state, 'queued');
  assert.equal(h.heartbeatState.postCountByUtcDate?.['2026-12-07'], undefined);

  h.clock.set('2026-12-07T09:45:00.000Z');
  h.heartbeatState.postCountReadbackStatusByUtcDate['2026-12-07'] = 'available';
  h.heartbeatState.postCountByUtcDate = { '2026-12-07': 2 };
  const resumed = await runHeartbeat({
    runId: 'post-count-available',
    logicalHeartbeatId: 'post-count-available-hb',
    leaseMs: 60_000,
    jobs: [await h.storage.getJob(post.id)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 2
  }, h.ports);
  assert.equal(resumed.job.state, 'completed');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.heartbeatState.postCountByUtcDate['2026-12-07'], 3);
});

test('post heartbeat automatically publishes its saved, self-checked draft without owner approval', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-idea-auto'] });
  h.ports.firstPassOnly = true;
  const slot = createDailyPostSlots('2026-12-07')[0];
  const post = createJob({ id: 'post-idea-auto', idempotencyKey: 'moltbook:auto-post', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key }, scheduledAt: now, createdAt: now });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const draftHistoryLimits = [];
  const draftSlotLookups = [];
  const listDraftHistory = ideaRepository.listPostDraftHistory.bind(ideaRepository);
  const getDraftBySlot = ideaRepository.getPostDraftBySlot.bind(ideaRepository);
  ideaRepository.listPostDraftHistory = async (limit) => {
    draftHistoryLimits.push(limit);
    return listDraftHistory(limit);
  };
  ideaRepository.getPostDraftBySlot = async (slotKey) => {
    draftSlotLookups.push(slotKey);
    return getDraftBySlot(slotKey);
  };
  const learnedDrafts = [{
    kind: 'writing-draft-learning', lane: 'writing-quality', contentType: 'post',
    status: 'rejected',
    diagnosticReasons: [
      'editorial-reader-value-needs-improvement',
      'editorial-wit-and-edge-needs-improvement',
      'editorial-score-below-threshold'
    ]
  }];
  // The newest mixed-history window is full of unrelated records; the
  // indexed writing-lesson read must still recover this older post lesson.
  const mixedResearchHistory = Array.from({ length: 100 }, (_, index) => ({
    id: 'newer-mixed-research-' + index,
    kind: 'rss-item', status: 'new', createdAt: '2026-12-07T08:59:00.000Z'
  }));
  const researchQueries = [];
  let writingInput;
  let expectedText;
  const writing = { async draftPost(input) {
    writingInput = input;
    expectedText = makePremiseAlignedPost(input);
    return { accepted: true, text: expectedText };
  } };
  const result = await runHeartbeat({ runId: 'run-auto-post', leaseMs: 60000, jobs: [post], heartbeatState: h.heartbeatState, utcDateCount: 0 },
    { ...h.ports, ideaRepository, ideaCards, writing, researchRepository: {
      async listResearchRecords(options = {}) {
        researchQueries.push(options);
        if (options.kind === 'writing-draft-learning') return learnedDrafts;
        if (options.kind === 'writing-quality-example') return [];
        return mixedResearchHistory;
      },
      async saveResearchRecord(record) { return record; }
    } });
  assert.equal(result.status, 'processed', JSON.stringify(result));
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.events.includes('save-intent'), true);
  assert.deepEqual(draftHistoryLimits, [40], 'post drafting reads only the recent 40-draft window');
  assert.deepEqual(draftSlotLookups, [slot.key], 'the exact slot lookup preserves old saved-draft recovery');
  const [savedDraft] = await ideaRepository.listPostDraftHistory(10);
  assert.equal(savedDraft.status, 'ready');
  assert.equal(savedDraft.aiGenerated, true);
  assert.equal(savedDraft.text, expectedText);
  assert.equal(writingInput.writingBrief.kind, 'post');
  assert.equal(writingInput.writingBrief.themes.length, 5);
  assert.ok(writingInput.writingBrief.rules.some(rule => rule.includes('Choose post length and structure from the approved idea')));
  assert.match(writingInput.writingBrief.instruction, /two precise premise details; use a third when the premise naturally supports it/u);
  assert.doesNotMatch(writingInput.writingBrief.instruction, /20–60|8–19-word|one sentence/u);
  assert.match(writingInput.writingBrief.instruction, /confident stance sharpened by contrast/u);
  assert.doesNotMatch(writingInput.writingBrief.instruction, /8–18 words \(never more than 25\)/u);
  assert.match(writingInput.writingBrief.instruction, /Use a premise-specific comic turn when the seed naturally supports one/u);
  assert.match(writingInput.writingBrief.instruction, /sharp, original opinion or recognisable observation with a clear contrast and memorable final point/u);
  assert.match(writingInput.writingBrief.instruction, /Do not hold a sound post solely because its premise does not support a punchline/u);
  assert.ok(writingInput.sharedCreativeContext);
  assert.ok(Array.isArray(writingInput.sharedCreativeContext.recentHistory));
  assert.ok(Array.isArray(writingInput.sharedCreativeContext.writingFeedbackRules));
  assert.ok(researchQueries.some(query => query.kind === 'writing-draft-learning'),
    'scheduled post must load lessons through the dedicated indexed query when mixed history is full');
  assert.deepEqual(writingInput.writingBrief.writingFeedbackRules, [
    'For an original post, use two concrete details to make the situation recognisable; add a third only when the premise supports it. Connect them to a memorable opinion, recognisable truth or comic payoff when one fits. For a comment, make the useful point explicit with one worthwhile observation, distinction or genuine follow-up.',
    'For an original post, make the point distinctive with explicit contrast, a fair challenge, a pointed question or a premise-specific comic turn. Humour is optional; avoid stock punchlines, literal checker cues and forced formulas. For a serious comment, use a precise distinction, fair contrast or pointed challenge.',
    'Reach at least 7/10 while every category scores at least one; improve weak categories when useful, but do not pad or hold a sound contribution for polish alone.'
  ]);
  assert.equal(Object.hasOwn(savedDraft, 'reviewStatus'), false);
});

test('post heartbeat holds a legacy saved AI draft below the current editorial gate and records the lesson', async () => {
  const { createHash } = await import('node:crypto');
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const { reserveIdeaForPost } = await import('../../src/content/idea-service.js');
  const { selectPostDraft } = await import('../../src/content/post-writer.js');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now });
  const slot = createDailyPostSlots('2026-12-07')[0];
  const post = createJob({
    id: 'post-legacy-low-editorial-score',
    idempotencyKey: 'moltbook:legacy-low-editorial-score',
    priority: 1,
    reason: 'scheduled original post',
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now,
    createdAt: now
  });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const selected = await reserveIdeaForPost(ideaRepository, ideaCards, {
    theme: slot.name, postSlotKey: slot.key, selectedAt: now
  });
  const baseDraft = selectPostDraft(selected.card, {
    createdAt: now, postSlotKey: slot.key
  });
  const weakText = 'The office has added another dashboard for every meeting. The calendar has a new colour, the printer has a new label, and the filing cabinet has a new reminder. Everyone seems very pleased with the new system.';
  await ideaRepository.savePostDraft({
    ...baseDraft,
    draftId: 'AI-legacy-below-current-editorial-score',
    text: weakText,
    contentHash: createHash('sha256').update(weakText).digest('hex'),
    aiGenerated: true,
    editorialReview: {
      scores: { originality: 2, specificity: 2, personality: 1, readerValue: 1, witAndEdge: 1 },
      total: 7, maximum: 10, failedCategories: [], passed: true, tier: 'silver'
    }
  });

  let writingCalls = 0;
  const learningRecords = [];
  const result = await runHeartbeat({
    runId: 'run-legacy-low-editorial-score',
    leaseMs: 60_000,
    jobs: [post],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, {
    ...h.ports,
    ideaRepository,
    ideaCards,
    writing: { async draftPost() { writingCalls += 1; throw new Error('legacy draft should be held before AI generation'); } },
    researchRepository: {
      async saveResearchRecord(record) { learningRecords.push(record); return record; },
      async listResearchRecords() { return []; }
    }
  });

  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'saved-ai-post-failed-current-editorial-gate');
  assert.equal(result.job.state, 'held');
  assert.equal(writingCalls, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.events.includes('save-intent'), false);
  assert.equal(h.events.includes('submit'), false);
  assert.equal(learningRecords.length, 1);
  assert.equal(learningRecords[0].kind, 'writing-draft-learning');
  assert.ok(learningRecords[0].diagnosticReasons.includes('editorial-score-below-threshold'));
  assert.ok(learningRecords[0].diagnosticReasons.includes('editorial-wit-and-edge-below-minimum'));
});

test('post heartbeat holds safely when no fresh theme-matched idea exists', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now });
  const slot = createDailyPostSlots('2026-12-07')[0];
  const post = createJob({
    id: 'post-no-idea', idempotencyKey: 'moltbook:no-idea', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { text: 'prepared text', postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now, createdAt: now,
  });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 },
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const result = await runHeartbeat({
    runId: 'run-no-idea', leaseMs: 60_000, jobs: [post], heartbeatState: h.heartbeatState, utcDateCount: 0,
  }, { ...h.ports, ideaRepository, ideaCards: [] });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'no-fresh-idea-available');
  assert.equal(h.events.includes('save-intent'), false);
  assert.equal(h.events.includes('submit'), false);
});

test('failed idea learning storage never repeats an already visible public post', async () => {
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { reserveIdeaForPost } = await import('../../src/content/idea-service.js');
  const { selectPostDraft, createAiPostDraft } = await import('../../src/content/post-writer.js');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-learning-fail'] });
  const slot = createDailyPostSlots('2026-12-07')[0];
  const post = createJob({
    id: 'post-learning-fail', idempotencyKey: `moltbook:${slot.key}`, priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { text: 'prepared post text', postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now, createdAt: now,
  });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 },
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const selected = await reserveIdeaForPost(ideaRepository, ideaCards, { theme: slot.name, postSlotKey: slot.key, selectedAt: now });
  const baseDraft = selectPostDraft(selected.card, { history: [], createdAt: now, postSlotKey: slot.key });
  const draft = createAiPostDraft(selected.card, baseDraft, makePremiseAlignedPost(selected.card), { history: [], createdAt: now });
  const savedDraft = await ideaRepository.savePostDraft(draft);
  ideaRepository.recordIdeaPerformance = async () => { throw new Error('offline learning store'); };
  const input = { runId: 'run-learning-fail-1', leaseMs: 60_000, jobs: [post], heartbeatState: h.heartbeatState, utcDateCount: 0 };
  const ports = {
    ...h.ports, ideaRepository, ideaCards,
    researchRepository: { async saveResearchRecord(record) { return record; } }
  };
  const first = await runHeartbeat(input, ports);
  assert.equal(first.status, 'processed', JSON.stringify(first));
  assert.equal(first.job.state, 'completed');
  assert.equal(first.ideaLearningRecordSaved, false);
  assert.equal(h.events.filter((event) => event === 'submit').length, 1);
  const second = await runHeartbeat({ ...input, runId: 'run-learning-fail-2' }, ports);
  assert.equal(second.status, 'idle');
  assert.equal(h.events.filter((event) => event === 'submit').length, 1);
});

test('heartbeat research can run as an explicit, idempotent phase', async () => {
  const now = '2026-12-07T09:45:00.000Z';
  const input = {
    runId: 'explicit-research-phase',
    scheduledSlot: now,
    researchCycleAllowed: true,
    heartbeatState: { activeRun: { runId: 'explicit-research-phase' } },
    researchProfilesCompleted: [],
    researchProfilesAttempted: []
  };
  const calls = [];
  const ports = {
    research: {
      async runCycle(options) {
        calls.push(options);
        return { discussionsFound: 7, warnings: [] };
      }
    }
  };

  const first = await engine.runHeartbeatResearchPhase(input, ports, now);
  assert.equal(first.attempted, true);
  assert.equal(first.profile, 'b');
  assert.equal(first.completedProfile, 'b');
  assert.equal(first.status, 'completed');
  assert.deepEqual(first.summary, { discussionsFound: 7, warnings: [] });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].workProfile, 'b');
  assert.equal(calls[0].publicActionState, input.heartbeatState);

  const resumedInput = JSON.parse(JSON.stringify(input));
  const second = await engine.runHeartbeatResearchPhase(resumedInput, ports, now);
  assert.equal(second.attempted, false);
  assert.equal(second.profile, 'b');
  assert.equal(calls.length, 1, 'a persisted attempted phase must not invoke research twice');
});

test('explicit heartbeat research phase forwards one durable discussion work unit', async () => {
  const now = '2026-12-21T20:45:00.000Z';
  const workUnit = {
    kind: 'discussion-candidate',
    recordId: 'discussion-candidate:resume-this-thread'
  };
  const input = {
    runId: 'explicit-research-unit-phase',
    scheduledSlot: now,
    researchCycleAllowed: true,
    researchWorkUnit: workUnit,
    heartbeatState: { activeRun: { runId: 'explicit-research-unit-phase' } },
    researchProfilesCompleted: [],
    researchProfilesAttempted: []
  };
  const calls = [];
  const ports = {
    research: {
      async runCycle(options) {
        calls.push(options);
        return {
          workUnit: { ...workUnit, completed: true },
          discussionsFound: 1,
          initialThreadsChecked: 1,
          warnings: []
        };
      }
    }
  };

  const result = await engine.runHeartbeatResearchPhase(input, ports, now);
  assert.equal(result.attempted, true);
  assert.equal(result.profile, 'b');
  assert.strictEqual(calls[0].workUnit, workUnit);
  assert.equal(calls[0].workProfile, 'b');
  assert.equal(result.summary.workUnit.completed, true);
});

test('explicit heartbeat research phase isolates non-D1 failures and records a failed phase result', async () => {
  const now = '2026-12-07T09:15:00.000Z';
  const input = {
    runId: 'explicit-research-phase-failure',
    scheduledSlot: now,
    researchCycleAllowed: true,
    heartbeatState: { activeRun: { runId: 'explicit-research-phase-failure' } },
    researchProfilesCompleted: [],
    researchProfilesAttempted: []
  };
  const result = await engine.runHeartbeatResearchPhase(input, {
    research: { async runCycle() { throw new Error('feed timeout'); } }
  }, now);

  assert.equal(result.attempted, true);
  assert.equal(result.profile, 'a');
  assert.equal(result.completedProfile, null);
  assert.equal(result.status, 'failed');
  assert.deepEqual(result.summary, { warnings: ['research-cycle:feed timeout'] });
});

test('heartbeat can defer research to a durable phase without releasing its lease', async () => {
  const now = '2026-12-11T03:45:00.000Z';
  const h = createHarness({ now });
  let researchCalls = 0;
  h.ports.research = {
    async runCycle({ workProfile }) {
      researchCalls += 1;
      return { discussionsFound: 4, profile: workProfile, warnings: [] };
    }
  };
  const input = {
    runId: 'deferred-research-phase',
    scheduledSlot: now,
    workProfile: 'b',
    leaseMs: 60_000,
    deferResearchToCoordinator: true,
    jobs: [],
    heartbeatState: h.heartbeatState
  };

  const pending = await runHeartbeat(input, h.ports);
  assert.equal(pending.status, 'research-pending');
  assert.equal(pending.researchPhasePending, true);
  assert.equal(researchCalls, 0, 'the public-work phase must not run research inline');
  assert.equal(h.heartbeatState.activeRun?.runId, input.runId, 'the lease remains held across the phase boundary');
  assert.ok(pending.pendingHeartbeatCompletion,
    'the durable completion checkpoint is returned for the Workflow boundary');

  const phase = await engine.runHeartbeatResearchPhase(input, h.ports, h.clock.now());
  assert.equal(phase.attempted, true);
  assert.equal(researchCalls, 1);
  // The durable Workflow can continue with POST/readback and research after the
  // public-work phase first produced its pending completion checkpoint.
  const actualWorkflowFinish = '2026-12-11T03:45:05.000Z';
  h.clock.set(actualWorkflowFinish);
  // Simulate a new Workflow isolate: only the returned durable completion
  // contract crosses the boundary, not the original mutable input object.
  delete input.pendingHeartbeatCompletion;
  const completed = await engine.completeHeartbeatAfterResearch(input, h.ports, pending);
  assert.equal(completed.status, 'idle');
  assert.equal(completed.researchProfileCompleted, 'b');
  assert.deepEqual(completed.pendingHeartbeatCompletion, pending.pendingHeartbeatCompletion,
    'the returned completion checkpoint remains available after a fresh-isolate handoff');
  assert.equal(researchCalls, 1);
  assert.equal(completed.heartbeatFinishedAt, actualWorkflowFinish);
  assert.equal(h.heartbeatState.lastRun.finishedAt, actualWorkflowFinish,
    'the heartbeat finish time must include durable Workflow work after the pending checkpoint');
  assert.equal(h.heartbeatState.activeRun, null, 'only finalization releases the lease');
  assert.equal(input.pendingHeartbeatCompletion, null);
});

test('heartbeat research phase refuses to run after its lease expires', async () => {
  const now = '2026-12-11T03:50:00.000Z';
  let researchCalls = 0;
  const input = {
    runId: 'expired-research-phase',
    researchCycleAllowed: true,
    heartbeatState: {
      activeRun: {
        runId: 'expired-research-phase',
        leaseExpiresAt: '2026-12-11T03:39:59.999Z'
      }
    }
  };
  await assert.rejects(
    engine.runHeartbeatResearchPhase(input, {
      clock: { now: () => now },
      research: { async runCycle() { researchCalls += 1; return {}; } }
    }, now),
    /heartbeat-research-phase-lease-expired/
  );
  assert.equal(researchCalls, 0);
});

test('runs bounded autonomous research after the required public profile check without blocking posting', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now });
  h.ports.research = { async runCycle() { return { agentsFound: 2, discussionsFound: 3, feedItemsFound: 4 }; } };
  const result = await runHeartbeat({ runId: 'research-run', leaseMs: 60_000, jobs: [], heartbeatState: h.heartbeatState }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(result.research.agentsFound, 2);
  assert.equal(result.research.discussionsFound, 3);
  assert.equal(h.events.includes('profile-check'), true);
});

test('research failure is isolated and does not stop normal heartbeat processing', async () => {
  const now = '2026-12-07T13:05:00.000Z';
  const h = createHarness({ now });
  h.ports.research = { async runCycle() { throw new Error('feed timeout'); } };
  const result = await runHeartbeat({ runId: 'research-fail-run', leaseMs: 60_000, jobs: [], heartbeatState: h.heartbeatState }, h.ports);
  assert.equal(result.status, 'idle');
  assert.deepEqual(result.research.warnings, ['research-cycle:feed timeout']);
});


test('scheduled post is held rather than publishing a deterministic draft when the AI writer is unavailable', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-08T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-no-ai-writer'] });
  const slot = createDailyPostSlots('2026-12-08')[0];
  const post = createJob({ id: 'post-no-ai-writer', idempotencyKey: 'moltbook:no-ai-writer', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key }, scheduledAt: now, createdAt: now });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const result = await runHeartbeat({ runId: 'run-post-no-ai-writer', leaseMs: 60_000, jobs: [post], heartbeatState: h.heartbeatState, utcDateCount: 0 },
    { ...h.ports, ideaRepository, ideaCards });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'accounted-ai-post-writer-unavailable');
  assert.equal(h.platform.writes.length, 0);
  assert.equal((await ideaRepository.listPostDraftHistory(10)).length, 0);
});


test('original posts wait thirty minutes after a previous post attempt', async () => {
  const now = '2026-12-07T09:15:00.000Z';
  const h = createHarness({ now });
  h.heartbeatState.lastPostAttemptAt = '2026-12-07T09:00:00.000Z';
  const result = await runHeartbeat({
    runId: 'post-cooldown', leaseMs: 60_000,
    jobs: [job('post-cooldown', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);

  assert.equal(result.status, 'idle');
  assert.equal(h.events.includes('submit'), false);
  assert.equal(h.platform.writes.length, 0);
});

test('the over-limit legacy comment count does not stop research or discovery', async () => {
  const now = '2026-12-07T11:00:00.000Z';
  const h = createHarness({ now });
  h.heartbeatState.commentActionsByHeartbeat = { heartbeatId: 'logical-hb-1', count: 5 };
  let researchCalls = 0;
  let notificationReads = 0;
  h.ports.notifications = {
    async sync() { notificationReads += 1; return { available: true, pendingWork: [] }; }
  };
  h.ports.research = {
    async runCycle() { researchCalls += 1; return { discussionsFound: 6 }; }
  };

  const result = await runHeartbeat({
    runId: 'run-comment-cap', logicalHeartbeatId: 'logical-hb-1',
    leaseMs: 60_000,
    jobs: [
      job('ordinary-at-cap', 'ordinary-comment', 2, now),
      job('joined-thread-at-cap', 'thread-participation', 2, now)
    ],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'idle');
  assert.equal(notificationReads, 1);
  assert.equal(researchCalls, 1);
  assert.equal(h.events.includes('submit'), false);
  assert.equal(h.heartbeatState.commentActionsByHeartbeat.count, 5);
});

test('notification replies cannot exceed the shared three-comment heartbeat cap', async () => {
  const now = '2026-12-07T11:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['notification-at-cap'] });
  h.heartbeatState.commentActionsByHeartbeat = { heartbeatId: 'logical-hb-1', count: 3 };

  const result = await runHeartbeat({
    runId: 'run-notification-shared-cap',
    logicalHeartbeatId: 'logical-hb-1',
    leaseMs: 60_000,
    jobs: [job('notification-at-cap', 'notification-reply', 3, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'idle');
  assert.equal(h.events.includes('submit'), false);
  assert.equal(h.heartbeatState.commentActionsByHeartbeat.count, 3);
  assert.equal(h.heartbeatState.notificationReplyActionsByHeartbeat?.count ?? 0, 0);
});

test('notification replies keep their 15/day sub-cap without blocking ordinary comments', async () => {
  const now = '2026-12-19T20:15:00.000Z';
  const h = createHarness({
    now,
    visibleIds: ['notification-after-subcap', 'ordinary-after-notification']
  });
  for (let index = 0; index < 15; index += 1) {
    const reservation = reserveUsage(h.ledger, 'notificationReplies', 1, 'prior-notification-' + index, now);
    assert.equal(reservation.ok, true);
    settleUsage(h.ledger, reservation.reservation.id, 1);
  }

  const notification = job('notification-after-subcap', 'notification-reply', 3, now);
  const result = await runHeartbeat({
    runId: 'notification-subcap',
    logicalHeartbeatId: 'notification-subcap',
    leaseMs: 60_000,
    jobs: [notification],
    heartbeatState: h.heartbeatState,
    pendingNotificationWork: [{ id: 'notification-after-subcap' }]
  }, h.ports);

  assert.equal(result.status, 'deferred');
  assert.equal(result.job.kind, 'notification-reply');
  assert.equal(result.job.reason, 'notification-reply-daily-limit');
  assert.equal(result.publicWrites, 0);
  assert.notEqual(h.heartbeatState.notificationReplyDailyLimitHold, null);
  assert.equal(h.platform.writes.length, 0);

  h.clock.advanceBy(21_000);
  const ordinary = job('ordinary-after-notification', 'ordinary-comment', 2, h.clock.now());
  const spillover = await runHeartbeat({
    runId: 'ordinary-shared-pool-spillover',
    logicalHeartbeatId: 'ordinary-shared-pool-spillover',
    leaseMs: 60_000,
    jobs: [ordinary],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(spillover.status, 'processed');
  assert.equal(spillover.publicWrites, 1);
  assert.equal(h.platform.writes.length, 1, 'the notification-only sub-cap must not consume ordinary comment capacity');
  assert.notEqual(h.heartbeatState.notificationReplyDailyLimitHold, null);
});

test('a persisted 15/day notification-only hold continues to block notification replies', async () => {
  const now = '2026-12-19T20:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['legacy-notification-subcap'] });
  h.heartbeatState.notificationReplyDailyLimitHold = {
    status: 'exhausted',
    resetAt: '2026-12-20T00:00:00.000Z',
    reason: 'notification-reply-daily-limit',
    limitingBuckets: ['notificationReplies'],
    snapshot: { status: 'exhausted', committed: 15, dailyLimit: 15, workingLimit: 15, remaining: 0 }
  };
  const notification = job('legacy-notification-subcap', 'notification-reply', 3, now);
  const result = await runHeartbeat({
    runId: 'legacy-notification-subcap-recovery',
    logicalHeartbeatId: 'legacy-notification-subcap-heartbeat',
    leaseMs: 60_000,
    jobs: [notification],
    heartbeatState: h.heartbeatState,
    pendingNotificationWork: [{ id: 'legacy-notification-subcap' }]
  }, h.ports);

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'notification-reply-daily-limit');
  assert.equal(h.heartbeatState.notificationReplyDailyLimitHold.status, 'exhausted');
  assert.equal(h.heartbeatState.notificationReplyDailyLimitHold.resetAt, '2026-12-20T00:00:00.000Z');
  assert.equal(h.platform.writes.length, 0);
});

test('ordinary-comment daily-cap hold happens before the source-post GET', async () => {
  const now = '2026-12-19T20:15:00.000Z';
  const h = createHarness({ now });
  for (let index = 0; index < 50; index += 1) {
    const reservation = reserveUsage(h.ledger, 'ordinaryComments', 1, 'prior-ordinary-source-read-' + index, now);
    assert.equal(reservation.ok, true);
    settleUsage(h.ledger, reservation.reservation.id, 1);
  }
  let sourceReads = 0;
  h.platform.readSourcePost = async postId => {
    sourceReads += 1;
    return { available: true, postId, contentLength: 80 };
  };
  const candidate = createJob({
    id: 'ordinary-at-shared-cap-before-source-read',
    idempotencyKey: 'moltbook:ordinary-at-shared-cap-before-source-read',
    priority: 2,
    reason: 'ordinary comment at shared daily cap',
    kind: 'ordinary-comment',
    sourceId: 'source-post-at-cap',
    payload: { ownerProfile: 'a', postId: 'source-post-at-cap', text: 'A useful source-grounded comment.' },
    scheduledAt: now,
    createdAt: now
  });
  const result = await runHeartbeat({
    runId: 'ordinary-shared-cap-before-source-read',
    logicalHeartbeatId: 'ordinary-shared-cap-before-source-read',
    leaseMs: 60_000,
    jobs: [candidate],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.job.state, 'deferred');
  assert.equal(result.job.reason, 'shared-comment-reply-daily-limit');
  assert.equal(sourceReads, 0, 'an action blocked by the shared daily cap must not spend a source-post GET');
  assert.equal(h.platform.writes.length, 0);
});

test('shared 50-per-day exhaustion is identified as Rusty internal policy with its exact counters', async () => {
  const now = '2026-12-19T20:15:00.000Z';
  const h = createHarness({ now });
  for (let index = 0; index < 50; index += 1) {
    const reservation = reserveUsage(h.ledger, 'ordinaryComments', 1, 'prior-ordinary-' + index, now);
    assert.equal(reservation.ok, true);
    settleUsage(h.ledger, reservation.reservation.id, 1);
  }

  const notification = job('notification-at-shared-daily-cap', 'notification-reply', 3, now);
  const result = await runHeartbeat({
    runId: 'shared-daily-cap-diagnostics',
    logicalHeartbeatId: 'shared-daily-cap-heartbeat',
    leaseMs: 60_000,
    jobs: [notification],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.job.reason, 'shared-comment-reply-daily-limit');
  assert.equal(result.job.state, 'deferred');
  assert.equal(result.resourceBudgetDiagnostics.scope, 'rusty-internal-daily-action-budget');
  assert.equal(result.resourceBudgetDiagnostics.resourceClass, 'application-policy');
  assert.equal(result.resourceBudgetDiagnostics.reservationBucket, 'notificationReplies');
  assert.equal(result.resourceBudgetDiagnostics.parentBucket, 'commentReplyAttempts');
  assert.deepEqual(result.resourceBudgetDiagnostics.limitingBuckets, ['commentReplyAttempts']);
  assert.equal(result.resourceBudgetDiagnostics.attributionStatus, 'identified');
  assert.equal(result.resourceBudgetDiagnostics.actionBudget, null);
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.committed, 50);
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.sharedLedgerCommitted, 50);
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.joinedDiscussionCommitted, 0);
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.remaining, 0);
  assert.equal(result.resourceBudgetDiagnostics.resetAt, '2026-12-20T00:00:00.000Z');
  assert.equal(h.platform.writes.length, 0);
});

test('legacy unattributed comments are not submitted until profile ownership is proven', async () => {
  const now='2026-12-19T12:00:00.000Z',h=createHarness({now});
  for(let i=0;i<30;i++){const r=reserveUsage(h.ledger,'ordinaryComments',1,'legacy-comment-'+i,now);assert.equal(r.ok,true);settleUsage(h.ledger,r.reservation.id,1);}
  const waiting=job('legacy-unattributed-comment','ordinary-comment',2,now,null,null);
  const result=await runHeartbeat({runId:'legacy-unattributed-comment',logicalHeartbeatId:'legacy-unattributed-comment-hb',leaseMs:60000,jobs:[waiting],heartbeatState:h.heartbeatState},h.ports);
  assert.equal(result.publicWrites,0);
  assert.equal(h.platform.writes.length,0);
  assert.equal(waiting.payload.ownerProfile, undefined,
    'the fixture intentionally models an old queued job with no verified owner');
});

test('the shared 50-action pool is paced across both profiles without a hard 25-action cap', async () => {
  const scenarios=[
    {profile:'a',now:'2026-12-25T11:15:00.000Z',a:13,b:11,total:24,reason:'profile-comment-pacing',next:'2026-12-25T11:45:00.000Z'},
    {profile:'b',now:'2026-12-25T11:45:00.000Z',a:13,b:13,total:26,reason:'profile-comment-pacing',next:'2026-12-25T12:15:00.000Z'},
    {profile:'a',now:'2026-12-25T23:15:00.000Z',a:35,b:15,total:50,reason:'shared-comment-reply-daily-limit',next:'2026-12-26T00:00:00.000Z'},
    {profile:'b',now:'2026-12-25T23:45:00.000Z',a:30,b:19,total:49,reason:null}
  ];
  for(const s of scenarios){
    const id='profile-paced-'+s.profile,h=createHarness({now:s.now,visibleIds:[id]});
    h.storage.getSharedCommentReplyBudgetSnapshot=async at=>({dayUtc:at.slice(0,10),snapshotAt:at,sharedCommitted:s.total,joinedCommitted:0,committed:s.total,sharedUsed:s.total,sharedPending:0,sharedUncertain:0,joinedUsed:0,joinedPending:0,joinedUncertain:0,profileACommitted:s.a,profileBCommitted:s.b,profileUnknownCommitted:0,limit:50,remaining:50-s.total});
    const candidate=job(id,'ordinary-comment',2,s.now,s.now);
    const result=await runHeartbeat({runId:id,logicalHeartbeatId:id,scheduledTime:Date.parse(s.now),workProfile:s.profile,leaseMs:60000,jobs:[candidate],heartbeatState:h.heartbeatState,profileCheckSummary:{available:true},deferResearchToCoordinator:true},h.ports);
    if(s.reason){assert.equal(result.job.reason,s.reason);assert.equal(result.job.nextAttemptAt,s.next);assert.equal(h.platform.writes.length,0);}
    else{assert.equal(result.publicWrites,1);assert.equal(h.platform.writes.length,1);}
  }
});

test('a ready community discussion takes priority over a waiting notification reply', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const notification = createJob({
    id: 'notification-oldest', idempotencyKey: 'notification-oldest', priority: 3,
    reason: 'notification reply', kind: 'notification-reply', sourceId: 'post-1',
    payload: { text: 'A timely reply.', notificationReceivedAt: '2026-12-07T09:00:00.000Z' },
    createdAt: now, scheduledAt: now
  });
  const discussion = job('discussion-ready', 'ordinary-comment', 2, now);
  const h = createHarness({ now, visibleIds: ['discussion-ready'] });
  let inboxReads = 0;
  h.ports.notifications = {
    async sync() { inboxReads += 1; return { available: true, pendingWork: [] }; }
  };

  const result = await runHeartbeat({
    runId: 'community-before-notification-run',
    logicalHeartbeatId: 'notification-fairness-hb',
    leaseMs: 60_000,
    jobs: [discussion, notification],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(inboxReads, 1, 'the inbox is checked even while discussion comments are ready');
  assert.equal(result.job.id, 'discussion-ready');
  assert.equal(result.job.state, 'completed');
  assert.equal(h.heartbeatState.commentActionsByHeartbeat.count, 1);
  assert.equal(h.heartbeatState.notificationReplyActionsByHeartbeat?.count ?? 0, 0);
});

test('returns actual community submission time and heartbeat state to the Workflow coordinator', async () => {
  const scheduledAt = '2026-12-07T13:15:00.000Z';
  const submittedAt = '2026-12-07T13:15:08.469Z';
  const h = createHarness({ now: submittedAt, visibleIds: ['discussion-state-handoff'], saveIntent: true });
  h.heartbeatState.notificationReplyDailyLimitHold = {
    status: 'exhausted',
    dayUtc: '2026-12-06',
    resetAt: '2026-12-07T00:00:00.000Z'
  };
  h.storage.getCommunityActionReservation = async () => null;
  h.storage.reserveCommunityAction = async ({ idempotencyKey }) => ({
    ok: true, reservation: { idempotencyKey }
  });
  h.storage.markCommunityActionUncertain = async () => true;
  h.storage.settleCommunityAction = async () => true;
  h.storage.releaseCommunityAction = async () => true;
  h.storage.saveResearchRecord = async () => true;
  h.ports.communityActions = {
    async submit(intent) {
      const result = await h.platform.submit(intent);
      return { ...result, submittedAt, result: { data: { comment: { id: 'remote-state-handoff' } } } };
    },
    async readback(intent) {
      const result = await h.platform.readPublic(intent.id, intent);
      return {
        ...result,
        verified: false,
        remoteId: 'remote-state-handoff',
        commentId: 'remote-state-handoff',
        verificationStatus: 'pending',
        renderedVerificationStatus: 'unknown',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', commentId: 'remote-state-handoff', found: false, verified: false
        }
      };
    }
  };
  const discussion = createJob({
    id: 'discussion-state-handoff',
    idempotencyKey: 'moltbook:discussion-state-handoff',
    priority: 2,
    reason: 'queued thread-participation',
    kind: 'thread-participation',
    sourceId: 'discussion-state-handoff',
    payload: {
      postId: 'discussion-state-handoff-post',
      parentCommentId: 'discussion-state-handoff-parent',
      sourceCreatedAt: new Date(Date.parse(submittedAt) - 60_000).toISOString(),
      text: 'A useful source-grounded comment with a clear next step for this discussion.',
      commentDraftEditorialReview: validCommentEditorialReview
    },
    createdAt: submittedAt,
    scheduledAt
  });

  const result = await runHeartbeat({
    runId: 'discussion-state-handoff',
    logicalHeartbeatId: 'discussion-state-handoff',
    scheduledAt,
    scheduledTime: Date.parse(scheduledAt),
    leaseMs: 60_000,
    jobs: [discussion],
    heartbeatState: h.heartbeatState,
    deferResearchToCoordinator: true
  }, h.ports);

  assert.equal(result.publicWrites, 1);
  assert.equal(h.platform.writes.length, 1);
  assert.equal(result.heartbeatState.lastPublicWriteAt, submittedAt,
    'the conservative gap must start at the actual POST time, not the scheduled slot');
  assert.deepEqual(result.heartbeatState.commentActionsByHeartbeat, {
    heartbeatId: 'discussion-state-handoff', count: 1
  });
  assert.equal(result.heartbeatState.lastCommentLane.lane, 'discussion');
  assert.equal(result.heartbeatState.lastCommentLane.at, submittedAt);
  assert.equal(result.heartbeatState.notificationReplyDailyLimitHold, null,
    'the retired notification-only hold is explicitly cleared for the Workflow handoff');
});

test('fresh discussion work gets the action slot before an older readback-only reservation', async () => {
  const now = '2026-12-07T13:01:00.000Z';
  const h = createHarness({ now, visibleIds: ['fresh-discussion-comment'] });
  const recoveryPayload = { text: 'The exact older comment already submitted.', postId: 'parent-post' };
  h.storage.intents.push(createPublicActionIntent({
    id: 'old-readback-recovery',
    idempotencyKey: 'old-readback-recovery',
    kind: 'ordinary-comment',
    sourceId: 'parent-post',
    payload: recoveryPayload,
    createdAt: '2026-12-07T12:00:00.000Z'
  }));
  h.storage.outcomes.push({
    actionId: 'old-readback-recovery',
    idempotencyKey: 'old-readback-recovery',
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    submissionEvidence: { remoteId: 'old-remote-comment', submittedAt: '2026-12-07T12:00:01.000Z' },
    recordedAt: '2026-12-07T12:00:02.000Z',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed-verification-pending' }
  });
  const recovery = createJob({
    id: 'old-readback-recovery',
    idempotencyKey: 'old-readback-recovery',
    priority: 1,
    state: 'held',
    reason: 'public-action-intent-conflict',
    nextAttemptAt: null,
    kind: 'ordinary-comment',
    sourceId: 'parent-post',
    payload: recoveryPayload,
    createdAt: '2026-12-07T12:00:00.000Z'
  });
  const fresh = job('fresh-discussion-comment', 'ordinary-comment', 4, now);
  const readbackOrder = [];
  const originalReadPublic = h.ports.platform.readPublic;
  h.ports.platform.readPublic = async (actionId, intent, submission) => {
    readbackOrder.push(actionId);
    if (actionId === 'old-readback-recovery') {
      return {
        available: true, visible: true, verified: true,
        remoteId: 'old-remote-comment',
        evidence: 'exact older comment found'
      };
    }
    return originalReadPublic(actionId, intent, submission);
  };
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };

  const result = await runHeartbeat({
    runId: 'fresh-work-before-readback-recovery',
    leaseMs: 60_000,
    jobs: [recovery, fresh],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(h.platform.writes[0]?.id, 'fresh-discussion-comment');
  assert.equal(h.platform.writes.some(write => write.id === 'old-readback-recovery'), false);
  assert.ok(readbackOrder.includes('fresh-discussion-comment'), 'the fresh public action must receive its own readback');
  if (readbackOrder.includes('old-readback-recovery')) {
    assert.ok(readbackOrder.indexOf('fresh-discussion-comment') < readbackOrder.indexOf('old-readback-recovery'),
      'a fresh comment must be processed before an older readback-only reservation');
  }
});

test('readback reservations loaded by the final durable refresh still yield to fresh work', async () => {
  const now = '2026-12-13T15:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['fresh-after-refresh'] });
  const recoveryPayload = { text: 'Previously submitted exact text.', postId: 'old-parent' };
  const intent = createPublicActionIntent({
    id: 'late-loaded-readback', idempotencyKey: 'late-loaded-readback',
    kind: 'ordinary-comment', sourceId: 'old-parent',
    payload: recoveryPayload, createdAt: '2026-12-13T14:00:00.000Z'
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: intent.id, idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted', publicReadback: 'unavailable',
    submissionEvidence: { remoteId: 'old-remote-comment' },
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
  });
  const recovery = createJob({
    id: intent.id, idempotencyKey: intent.idempotencyKey, priority: 1,
    state: 'held', reason: 'public-action-intent-conflict',
    nextAttemptAt: null, kind: 'ordinary-comment',
    sourceId: 'old-parent', payload: recoveryPayload,
    createdAt: '2026-12-13T14:00:00.000Z'
  });
  const fresh = job('fresh-after-refresh', 'ordinary-comment', 4, now);
  let listOpenJobsCalls = 0;
  h.storage.listOpenJobs = async () => {
    listOpenJobsCalls += 1;
    return listOpenJobsCalls === 1 ? [] : [recovery, fresh];
  };
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };
  const readbacks = [];
  const originalReadPublic = h.ports.platform.readPublic;
  h.ports.platform.readPublic = async (id, savedIntent, submission) => {
    readbacks.push(id);
    return originalReadPublic(id, savedIntent, submission);
  };

  const result = await runHeartbeat({
    runId: 'late-loaded-readback-fairness',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(listOpenJobsCalls, 2, 'the recovery reservation arrives only in the post-research durable refresh');
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'fresh-after-refresh');
  assert.deepEqual(h.platform.writes.map(write => write.id), ['fresh-after-refresh']);
  assert.deepEqual(readbacks, ['fresh-after-refresh']);
});

test('after its reserved notification reply, the same heartbeat can serve discussions before more notifications', async () => {
  const now = '2026-12-07T14:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['discussion-second'] });
  h.heartbeatState.commentActionsByHeartbeat = {
    heartbeatId: 'notification-fairness-hb-2', count: 1
  };
  h.heartbeatState.notificationReplyActionsByHeartbeat = {
    heartbeatId: 'notification-fairness-hb-2', count: 1
  };
  const discussion = job('discussion-second', 'ordinary-comment', 2, now);
  const notification = job('notification-second', 'notification-reply', 3, now);
  h.ports.notifications = {
    async sync() { return { available: true, pendingWork: [] }; }
  };

  const result = await runHeartbeat({
    runId: 'notification-fairness-run-2',
    logicalHeartbeatId: 'notification-fairness-hb-2',
    leaseMs: 60_000,
    jobs: [notification, discussion],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.job.id, 'discussion-second');
  assert.equal(result.job.state, 'completed');
  assert.equal(h.heartbeatState.commentActionsByHeartbeat.count, 2);
  assert.equal(h.heartbeatState.notificationReplyActionsByHeartbeat.count, 1);
});

test('a recent community comment never delays a due original post', async () => {
  const now = '2026-12-09T09:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-due-after-community-comment'] });
  h.heartbeatState.lastPublicWriteAt = '2026-12-09T09:06:00.000Z';
  h.heartbeatState.lastPostAttemptAt = null;
  const duePost = createJob({
    id: 'post-due-after-community-comment',
    idempotencyKey: '2026-12-09:participation',
    priority: 1,
    reason: 'scheduled original post',
    kind: 'post',
    sourceId: '2026-12-09:participation',
    payload: { text: 'The scheduled original post is due now.' },
    scheduledAt: now,
    createdAt: '2026-12-09T00:00:00.000Z'
  });
  const result = await runHeartbeat({
    runId: 'post-after-community-comment',
    logicalHeartbeatId: 'post-after-community-comment',
    leaseMs: 60_000,
    jobs: [duePost],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.job.kind, 'post');
  assert.equal(h.platform.writes.length, 1);
});

test('a public post visible without a green badge is completed and never resubmitted', async () => {
  const now = '2026-12-09T09:00:00.000Z';
  const h = createHarness({ now });
  h.ports.platform.submit = async intent => ({
    accepted: true, status: 201, remoteId: 'visible-unverified-post',
    verificationRequired: true, verificationStatus: 'pending', verified: false, actionId: intent.id
  });
  h.ports.platform.readPublic = async (_actionId, _intent, submission) => ({
    available: true, visible: true, verified: false,
    remoteId: submission.remoteId, verificationStatus: 'pending',
    profileListed: true, renderedListed: true,
    profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
    evidence: 'rendered-public-profile-post-visible-but-verification-not-confirmed'
  });
  const result = await runHeartbeat({
    runId: 'run-visible-unverified',
    leaseMs: 60_000,
    jobs: [job('visible-unverified-post', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0,
    logicalHeartbeatId: 'heartbeat-visible-unverified'
  }, h.ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.publicReadbackEvidence.visible, true);
  assert.equal(result.publicReadbackEvidence.verificationStatus, 'pending');
  assert.equal(h.ports.storage.outcomes[0].publicReadback, 'visible');
  assert.equal(h.heartbeatState.postCountByUtcDate?.['2026-12-09'] ?? 0, 1,
    'the daily safety cap still counts the public submission attempt');
  assert.equal(h.ports.storage.outcomes[0].publicReadbackEvidence.visible, true);
  assert.equal(h.ports.storage.outcomes[0].publicReadbackEvidence.verificationStatus, 'pending');
  assert.equal(h.platform.writes.length, 0, 'the readback must not trigger a second public write');
});


test('a public comment without a green badge still counts as published', async () => {
  const now = '2026-12-09T09:00:00.000Z';
  const h = createHarness({ now });
  h.ports.platform.submit = async intent => ({
    accepted: true, status: 201, remoteId: 'comment-no-green',
    verificationRequired: false, verificationStatus: 'not-required', verified: true, actionId: intent.id
  });
  h.ports.platform.readPublic = async (_actionId, _intent, submission) => ({
    available: true, visible: true, verified: true,
    remoteId: submission.remoteId, verificationStatus: 'not-required',
    threadListed: true, readbackSource: 'authenticated-thread-comments',
    evidence: 'public-comment-visible-without-green-verification'
  });
  const result = await runHeartbeat({
    runId: 'run-comment-no-green',
    leaseMs: 60_000,
    jobs: [job('comment-no-green', 'ordinary-comment', 2, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.publicReadback, 'visible');
  assert.equal(h.ports.storage.outcomes[0].publicReadbackEvidence.verificationStatus, 'not-required');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.equal(h.ports.storage.outcomes[0].publicReadback, 'visible');
});

test('a visible comment completes and does not block the next heartbeat post', async () => {
  const firstNow = '2026-12-09T09:00:00.000Z';
  const h = createHarness({ now: firstNow });
  const submitted = [];
  h.ports.platform.submit = async intent => {
    submitted.push(intent.kind);
    if (intent.kind === 'ordinary-comment') {
      return { accepted: true, verificationRequired: true, verificationStatus: 'pending',
        verified: false, remoteId: 'pending-comment-1' };
    }
    return { accepted: true, status: 201, verificationStatus: 'verified',
      verified: true, remoteId: 'verified-post-1' };
  };
  h.ports.platform.readPublic = async (_actionId, intent, submission) => {
    const verifiedPost = intent.kind === 'post';
    return {
      available: true,
      authoritative: true,
      visible: true,
      verified: verifiedPost,
      remoteId: submission.remoteId,
      verificationStatus: verifiedPost ? 'verified' : 'pending',
      ...(verifiedPost ? {
        profileListed: true,
        renderedListed: true,
        profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api'
      } : {
        threadListed: true,
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page'
      }),
      renderedVerificationStatus: verifiedPost ? 'verified' : 'pending',
      renderedBadgeEvidence: {
        source: verifiedPost ? 'public-profile-posts-tab-html' : 'public-post-page-html',
        found: true,
        verified: verifiedPost
      },
      evidence: verifiedPost ? 'public-post-visible-and-verified' : 'public-comment-visible-verification-pending'
    };
  };

  const held = await runHeartbeat({
    runId: 'visible-pending-comment-wake',
    leaseMs: 60_000,
    jobs: [job('pending-comment-1', 'ordinary-comment', 2, firstNow)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(held.job.state, 'completed');
  assert.equal(held.resolution.state, 'visible');
  assert.equal(held.publicReadback, 'visible');

  h.clock.set('2026-12-09T09:15:00.000Z');
  const postNow = '2026-12-09T09:15:00.000Z';
  const posted = await runHeartbeat({
    runId: 'unrelated-post-after-pending-comment',
    leaseMs: 60_000,
    jobs: [job('unrelated-post-1', 'post', 1, postNow, postNow)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  assert.equal(posted.job.state, 'completed');
  assert.equal(posted.job.kind, 'post');
  assert.deepEqual(submitted, ['ordinary-comment', 'post']);
});

test('heartbeat timestamps public readback after the exact platform submission', async () => {
  const now = '2026-12-09T09:00:00.000Z';
  let current = now;
  const h = createHarness({ now, visibleIds: ['proof-post-1'] });
  h.ports.clock = { now: () => current };
  h.ports.platform.submit = async (intent) => {
    current = '2026-12-09T09:00:05.000Z';
    return {
    accepted: true,
    status: 201,
    remoteId: 'moltbook-post-proof-1',
    submittedAt: current,
    verificationRequired: true,
    verificationStatus: 'verified',
    verified: true,
    answerSubmissionAttempted: true,
    actionId: intent.id
    };
  };
  h.ports.platform.readPublic = async (actionId, intent, submission) => {
    current = '2026-12-09T09:00:07.000Z';
    return {
    available: true,
    visible: true,
    verified: true,
    remoteId: submission.remoteId,
    profileListed: true,
    renderedListed: true,
    profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
    verificationStatus: 'verified',
    renderedVerificationStatus: 'verified',
    renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: true, verified: true },
    evidence: 'public-post-id-content-author-time-and-rendered-verification-confirmed'
    };
  };

  const result = await runHeartbeat({
    runId: 'run-public-proof',
    leaseMs: 60_000,
    jobs: [job('proof-post-1', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0,
    logicalHeartbeatId: 'heartbeat-public-proof'
  }, h.ports);

  assert.equal(result.status, 'processed', JSON.stringify(result));
  assert.equal(h.ports.storage.outcomes.length, 1);
  const outcome = h.ports.storage.outcomes[0];
  assert.equal(outcome.transportOutcome, 'accepted');
  assert.equal(outcome.publicReadback, 'visible');
  assert.equal(outcome.submissionEvidence.status, 201);
  assert.equal(outcome.submissionEvidence.remoteId, 'moltbook-post-proof-1');
  assert.equal(outcome.submissionEvidence.submittedAt, '2026-12-09T09:00:05.000Z');
  assert.ok(Date.parse(outcome.publicReadbackEvidence.readbackAt) >= Date.parse(outcome.submissionEvidence.submittedAt),
    'public readback evidence must be timestamped after the platform submission');
  assert.equal(outcome.publicReadbackEvidence.readbackAt, '2026-12-09T09:00:07.000Z');
  assert.equal(outcome.submissionEvidence.verificationRequired, true);
  assert.equal(outcome.submissionEvidence.verificationStatus, 'verified');
  assert.equal(outcome.submissionEvidence.verified, true);
  assert.equal(outcome.submissionEvidence.verificationAnswerWasSubmitted, true);
  assert.equal(Object.hasOwn(outcome.submissionEvidence, 'verificationAnswerSubmitted'), false);
  assert.equal(outcome.publicReadbackEvidence.available, true);
  assert.equal(outcome.publicReadbackEvidence.visible, true);
  assert.equal(outcome.publicReadbackEvidence.remoteId, 'moltbook-post-proof-1');
  assert.equal(outcome.publicReadbackEvidence.publicUrl, 'https://www.moltbook.com/post/moltbook-post-proof-1');
  assert.equal(outcome.publicReadbackEvidence.verificationStatus, 'verified');
  assert.equal(outcome.publicReadbackEvidence.evidence, 'public-post-id-content-author-time-and-rendered-verification-confirmed');
  assert.equal(outcome.resolution.state, 'visible');
});


test('saved notification replies stay runnable when inbox sync is intentionally skipped, but not when it failed', async () => {
  const now = '2026-12-09T14:15:30.000Z';
  const reply = job('saved-notification-reply', 'notification-reply', 3, now, now);
  const h = createHarness({ now, visibleIds: [reply.id] });
  let syncCalls = 0;
  h.ports.notifications = { async sync() { syncCalls += 1; return { available: false }; } };
  await h.ports.storage.saveJob(reply);

  // This is a continuation after a due post already caused inbox sync to be
  // skipped. The queued reply came from an earlier successful read, so it
  // must still be allowed to run without repeating that read.
  const result = await runHeartbeat({
    runId: 'worker-notification-continuation',
    logicalHeartbeatId: 'rusty-normal-20261209074500000',
    isContinuation: true,
    leaseMs: 60_000,
    jobs: [reply],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  assert.equal(syncCalls, 0, 'continuations must not repeat the inbox read');
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, reply.id);

  const blocked = createHarness({ now, visibleIds: [] });
  const unread = job('saved-notification-reply-after-failed-read', 'notification-reply', 3, now, now);
  blocked.ports.notifications = { async sync() { throw new Error('the inbox read really failed'); } };
  await blocked.ports.storage.saveJob(unread);
  const held = await runHeartbeat({
    runId: 'worker-notification-failed-read',
    logicalHeartbeatId: 'rusty-normal-20261209081500000',
    isContinuation: true,
    notificationSyncSummary: { available: true, notificationInboxReadFailed: true },
    leaseMs: 60_000,
    jobs: [unread],
    heartbeatState: blocked.heartbeatState,
    utcDateCount: 0
  }, blocked.ports);
  assert.notEqual(held.job?.id, unread.id, JSON.stringify({ held, writes: blocked.platform.writes }));
  assert.equal(blocked.platform.writes.length, 0, 'a recorded failed inbox read must still hold notification replies');
});


test('durable saved notification replies remain runnable during a live inbox outage without advancing its cursor', async () => {
  const now = '2026-12-09T14:15:30.000Z';
  const reply = job('durable-saved-notification-reply', 'notification-reply', 3, now, now);
  const h = createHarness({ now, visibleIds: [reply.id] });
  let syncCalls = 0;
  h.ports.notifications = {
    async sync() {
      syncCalls += 1;
      return {
        available: true,
        notificationInboxReadFailed: true,
        durableBacklogAvailable: true,
        pendingNotificationRecordsLoaded: 2,
        replyJobsResumed: 1,
        pendingWork: ['The live inbox page remains queued; saved notification replies are safe to process.']
      };
    }
  };
  h.ports.storage.listOpenJobs = async () => [reply];

  const result = await runHeartbeat({
    runId: 'worker-durable-notification-backlog',
    logicalHeartbeatId: 'rusty-normal-20261209141500000',
    wakeSlot: '2026-12-09T14:15:00.000Z',
    leaseMs: 60_000,
    jobs: [reply],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);

  assert.equal(syncCalls, 1);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, reply.id);
  assert.equal(h.platform.writes.length, 1);
  assert.deepEqual(result.pendingNotificationWork, [
    'The live inbox page remains queued; saved notification replies are safe to process.'
  ]);
});

test('environment-disabled public action is a confirmed no-send and never becomes uncertain', async () => {
  const now = '2026-12-10T19:45:00.000Z';
  const h = createHarness({ now });
  let readbackCalls = 0;
  h.ports.platform.submit = async () => {
    const error = new Error('Rusty public actions are disabled by the environment');
    error.code = 'PUBLIC_ACTIONS_DISABLED';
    error.notSent = true;
    throw error;
  };
  h.ports.platform.readPublic = async () => {
    readbackCalls += 1;
    return { available: false, visible: false };
  };
  const jobs = [job('post-disabled', 'post', 1, now, now)];
  const result = await runHeartbeat({
    runId: 'run-public-actions-disabled', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);

  assert.equal(result.transportOutcome, 'disabled');
  assert.deepEqual(result.resolution, {
    state: 'not-visible', retryable: false, reason: 'public-actions-disabled'
  });
  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'public-actions-disabled');
  assert.equal(result.publicWrites, 0);
  assert.equal(h.heartbeatState.lastPublicWriteAt, null);
  assert.deepEqual(h.heartbeatState.postCountByUtcDate, {});
  assert.equal(readbackCalls, 0, 'a disabled action must not attempt public readback');
  assert.equal(h.ports.storage.outcomes[0].transportOutcome, 'disabled');
  assert.equal(h.ports.storage.outcomes[0].resolution.state, 'not-visible');
});


test('environment-disabled public action performs no readback and is not counted as an attempt', async () => {
  const now = '2026-12-10T20:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['disabled-public-action'] });
  let readbackCalls = 0;
  h.ports.platform.submit = async () => {
    const error = new Error('Rusty public actions are disabled by the environment');
    error.code = 'PUBLIC_ACTIONS_DISABLED';
    error.notSent = true;
    throw error;
  };
  h.ports.platform.readPublic = async () => {
    readbackCalls += 1;
    throw new Error('readback must not run for a confirmed no-send');
  };
  const jobs = [job('disabled-public-action', 'ordinary-comment', 2, now)];
  const result = await runHeartbeat({
    runId: 'disabled-public-action-run',
    workProfile: 'a',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'held', JSON.stringify(result)); // Confirmed no-send is safely held without consuming an attempt.
  assert.equal(result.transportOutcome, 'disabled');
  assert.equal(result.resolution.state, 'not-visible');
  assert.equal(result.resolution.reason, 'public-actions-disabled');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.ordinaryCommentsSent, 0);
  assert.equal(readbackCalls, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.heartbeatState.lastPublicWriteAt ?? null, null);
  assert.equal(h.heartbeatState.commentReplyAttemptsByUtcDate?.['2026-12-10'] ?? 0, 0);
  assert.equal(jobs[0].state, 'held');
});


test('daily AI quota exhaustion defers post drafting to midnight without spending a technical retry', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-11T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-ai-quota-lock'] });
  const slot = createDailyPostSlots('2026-12-11')[0];
  const post = createJob({ id: 'post-ai-quota-lock', idempotencyKey: 'moltbook:ai-quota-lock', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key }, scheduledAt: now, createdAt: now });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const records = [];
  let aiAttempts = 0;
  const writing = { async draftPost() {
    aiAttempts += 1;
    return {
      accepted: false,
      reason: 'ai-daily-neuron-quota-exhausted',
      responseDiagnostics: { failureClass: 'provider-error', providerCode: 'daily-neuron-quota-exhausted' }
    };
  } };
  const result = await runHeartbeat({
    runId: 'run-ai-quota-lock', leaseMs: 60_000, jobs: [post],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, {
    ...h.ports, ideaRepository, ideaCards, writing,
    researchRepository: {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    }
  });

  assert.equal(result.status, 'deferred');
  assert.equal(result.job.reason, 'ai-post-daily-neuron-quota-exhausted');
  assert.equal(result.job.nextAttemptAt, '2026-12-12T00:00:00.000Z');
  assert.equal(result.job.payload.postDraftTechnicalRetryCount ?? 0, 0);
  assert.equal(aiAttempts, 1);
  assert.equal(h.storage.intents.length, 0);
  assert.equal(h.platform.writes.length, 0);
});

test('heartbeat keeps output-limit failures technical, defers once and never attempts a public write', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-11T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-output-limit'] });
  let blockedPublicWrites = 0;
  h.platform.submit = async () => {
    blockedPublicWrites += 1;
    throw Object.assign(new Error('public writes blocked in regression'), { notSent: true });
  };
  const slot = createDailyPostSlots('2026-12-11')[0];
  const post = createJob({ id: 'post-output-limit', idempotencyKey: 'moltbook:output-limit', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key }, scheduledAt: now, createdAt: now });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const records = [];
  const requestedOutputTokens = [];
  const writing = { async draftPost(input) {
    requestedOutputTokens.push(input.maxOutputTokens);
    return { accepted: false, reason: 'ai-response-output-limited',
      responseDiagnostics: { failureClass: 'output-limit', finishReason: 'length', outputTokens: input.maxOutputTokens } };
  } };
  const result = await runHeartbeat({
    runId: 'run-output-limit', leaseMs: 60_000, jobs: [post],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, {
    ...h.ports, ideaRepository, ideaCards,
    writing,
    researchRepository: {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    }
  });
  assert.equal(result.status, 'deferred');
  assert.equal(result.job.payload.postDraftTechnicalRetryCount, 1);
  assert.equal(result.job.payload.postDraftAttemptCount ?? 0, 0, 'technical failure must not consume editorial rewrite');
  assert.equal(result.job.reason, 'ai-post-ai-response-output-limited');
  assert.deepEqual(requestedOutputTokens, [512], 'first attempt receives the full budgeted output ceiling');

  h.clock.advanceBy(31 * 60_000);
  const retry = await runHeartbeat({
    runId: 'run-output-limit-technical-retry', leaseMs: 60_000, jobs: [result.job],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, {
    ...h.ports, ideaRepository, ideaCards, writing,
    researchRepository: {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    }
  });
  assert.equal(retry.status, 'held', 'only one technical retry is allowed');
  assert.deepEqual(requestedOutputTokens, [512, 512], 'technical retry stays bounded at the same full output ceiling');

  assert.equal(h.storage.intents.length, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(blockedPublicWrites, 0);
  assert.equal(records.some(record => record.kind === 'writing-draft-learning'), false);
});

test('scheduled post prompt selects the three newest approved writing examples', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-15T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-newest-writing-examples'] });
  const slot = createDailyPostSlots('2026-12-15')[0];
  const post = createJob({ id: 'post-newest-writing-examples', idempotencyKey: 'moltbook:newest-writing-examples',
    priority: 1, reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key }, scheduledAt: now, createdAt: now });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits: createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 50 }
  }) });
  const publicEvidence = (id, verificationStatus = 'verified') => ({
    available: true,
    visible: true,
    actionId: 'post-action-' + id,
    remoteId: 'moltbook-' + id,
    verificationStatus,
    profileListed: true,
    renderedListed: true,
    profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
    renderedVerificationStatus: verificationStatus === 'verified' ? 'verified' : 'unverified',
    renderedBadgeEvidence: {
      source: 'public-profile-posts-tab-html', found: true,
      verified: verificationStatus === 'verified'
    },
    readbackSource: 'anonymous-public-individual-post-api',
    readbackAt: '2026-12-15T08:30:00.000Z',
    evidence: 'exact public post readback confirmed'
  });
  const records = [
    // Newer legacy editorial approvals have no publication evidence and must not be
    // presented to Gemma as successful public examples.
    { id: 'legacy-unconfirmed', kind: 'writing-quality-example', status: 'approved', tier: 'gold', text: 'LEGACY UNCONFIRMED EXAMPLE', createdAt: '2026-12-15T09:00:00.000Z' },
    { id: 'direct-link-only', kind: 'writing-quality-example', contentType: 'post', status: 'approved', tier: 'gold',
      scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 },
      text: 'DIRECT LINK ONLY EXAMPLE', createdAt: '2026-12-15T08:45:00.000Z',
      publicEvidence: { ...publicEvidence('direct-link'), profileListed: false } },
    { id: 'api-only-fallback', kind: 'writing-quality-example', contentType: 'post', status: 'approved', tier: 'gold',
      scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 },
      text: 'API ONLY FALLBACK EXAMPLE', createdAt: '2026-12-15T08:40:00.000Z',
      publicEvidence: {
        ...publicEvidence('api-only'), renderedListed: null,
        profileReadbackSource: 'public-profile-api-only-fallback',
        renderedVerificationStatus: 'unknown',
        renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: false, verified: false }
      } },
    { id: 'challenge-pending', kind: 'writing-quality-example', status: 'approved', tier: 'gold', text: 'PENDING CHALLENGE EXAMPLE', createdAt: '2026-12-15T08:30:00.000Z',
      publicEvidence: publicEvidence('pending', 'pending') },
    { id: 'example-newest', kind: 'writing-quality-example', contentType: 'post', status: 'approved', tier: 'gold', scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }, text: 'NEWEST APPROVED EXAMPLE', createdAt: '2026-12-15T08:00:00.000Z', publicEvidence: publicEvidence('newest') },
    { id: 'example-second', kind: 'writing-quality-example', contentType: 'post', status: 'approved', tier: 'silver', scores: { originality: 2, specificity: 2, personality: 2, readerValue: 1, witAndEdge: 1 }, text: 'SECOND NEWEST APPROVED EXAMPLE', createdAt: '2026-12-15T07:00:00.000Z', publicEvidence: publicEvidence('second') },
    { id: 'example-third', kind: 'writing-quality-example', contentType: 'post', status: 'approved', tier: 'silver', scores: { originality: 2, specificity: 2, personality: 2, readerValue: 1, witAndEdge: 1 }, text: 'THIRD NEWEST APPROVED EXAMPLE', createdAt: '2026-12-15T06:00:00.000Z', publicEvidence: publicEvidence('third') },
    { id: 'example-oldest', kind: 'writing-quality-example', contentType: 'post', status: 'approved', tier: 'gold', scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }, text: 'OLDEST APPROVED EXAMPLE', createdAt: '2026-12-14T06:00:00.000Z', publicEvidence: publicEvidence('oldest') }
  ];
  let capturedExamples = [];
  const writing = { async draftPost(input) {
    capturedExamples = input.writingBrief.successfulExamples;
    return { accepted: true, text: makePremiseAlignedPost(input) };
  } };
  const researchRepository = {
    async listResearchRecords() { return records; },
    async saveResearchRecord(record) { records.push(record); return record; }
  };
  await runHeartbeat({
    runId: 'run-newest-writing-examples', leaseMs: 60_000, jobs: [post],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, { ...h.ports, ideaRepository, ideaCards, writing, researchRepository });
  assert.deepEqual(capturedExamples.map(item => item.text), [
    'NEWEST APPROVED EXAMPLE',
    'SECOND NEWEST APPROVED EXAMPLE',
    'THIRD NEWEST APPROVED EXAMPLE'
  ]);
  assert.ok(capturedExamples.every(item =>
    item.publicationConfirmed === true && item.verificationStatus === 'verified'
  ), 'only publicly confirmed and verified examples may be called successful');
  assert.equal(capturedExamples.some(item => /LEGACY UNCONFIRMED|PENDING CHALLENGE|DIRECT LINK ONLY|API ONLY FALLBACK/u.test(item.text)), false);
});


test('verified reply examples require exact public thread readback and completed verification', async () => {
  const now = '2026-12-15T12:00:00.000Z';
  const scores = { originality: 2, specificity: 2, personality: 2, readerValue: 1, witAndEdge: 1 };
  for (const scenario of [
    { name: 'verified', verified: true, verificationStatus: 'verified', expectSaved: true },
    { name: 'pending', verified: false, verificationStatus: 'pending', expectSaved: false }
  ]) {
    const h = createHarness({ now });
    const originalSubmit = h.ports.platform.submit.bind(h.ports.platform);
    h.ports.platform.submit = async action => ({
      ...(await originalSubmit(action)),
      remoteId: 'public-comment-' + scenario.name,
      verificationStatus: scenario.verificationStatus,
      verified: scenario.verified
    });
    const records = [];
    const reply = createJob({
      id: 'reply-example-' + scenario.name,
      idempotencyKey: 'reply-example:' + scenario.name,
      priority: 3,
      reason: 'reply to a new Moltbook notification',
      kind: 'notification-reply',
      sourceId: 'parent-post-1',
      payload: {
        text: 'The evidence is useful; check the public record before trusting the headline.',
        commentDraftEditorialReview: { passed: true, tier: 'silver', total: 8, scores }
      },
      scheduledAt: now,
      createdAt: now
    });
    h.ports.platform.readPublic = async () => ({
      available: true,
      visible: true,
      verified: scenario.verified,
      remoteId: 'public-comment-' + scenario.name,
      verificationStatus: scenario.verificationStatus,
      threadListed: true,
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'public-comment-' + scenario.name, found: true, verified: true },
      evidence: 'exact comment id, parent thread, author, text, timestamp and rendered green badge matched'
    });
    h.ports.researchRepository = {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    };
    const result = await runHeartbeat({
      runId: 'reply-example-run-' + scenario.name,
      leaseMs: 60_000,
      jobs: [reply],
      heartbeatState: h.heartbeatState
    }, h.ports);
    const examples = records.filter(record => record.kind === 'writing-quality-example');
    assert.equal(examples.length, scenario.expectSaved ? 1 : 0,
      'only a fully verified thread-listed reply may become a reusable writing example');
    if (scenario.expectSaved) {
      assert.equal(result.job.state, 'completed');
      assert.equal(examples[0].contentType, 'comment');
      assert.equal(examples[0].lane, 'writing-quality-reply');
      assert.equal(examples[0].tier, 'silver');
      assert.equal(examples[0].text, reply.payload.text);
      assert.equal(examples[0].publicEvidence.threadListed, true);
      assert.equal(examples[0].publicEvidence.readbackSource, 'anonymous-public-thread-comments+rendered-public-post-page');
      assert.equal(examples[0].publicEvidence.renderedBadgeEvidence.verified, true);
      assert.equal(examples[0].publicEvidence.remoteId, 'public-comment-verified');
      assert.equal(Object.hasOwn(examples[0].publicEvidence, 'profileListed'), true);
      assert.equal(examples[0].publicEvidence.profileListed, false);
    }
  }
});

test('a rejected scheduled post is terminal after its first editorial review and never enters the success library', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-11T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-editorial-rewrite'] });
  h.ports.firstPassOnly = true;
  const slot = createDailyPostSlots('2026-12-11')[0];
  const post = createJob({ id: 'post-editorial-rewrite', idempotencyKey: 'moltbook:editorial-rewrite', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key }, scheduledAt: now, createdAt: now });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const records = [];
  const calls = [];
  let approvedText;
  const writing = { async draftPost(input) {
    calls.push(input);
    const text = calls.length === 1
      ? 'The kettle has more authority in this house than the calendar; at least it knows when everyone needs a proper break'
      : makePremiseAlignedPost(input);
    if (calls.length > 1) approvedText = text;
    return { accepted: true, text };
  } };
  let exampleSaveAttempts = 0;
  const researchRepository = {
    async listResearchRecords() { return records; },
    async saveResearchRecord(record) {
      if (record.kind === 'writing-quality-example') {
        exampleSaveAttempts += 1;
        if (exampleSaveAttempts === 1) {
          throw Object.assign(new Error('temporary storage network timeout'), { code: 'ETIMEDOUT' });
        }
      }
      records.push(record);
      return record;
    }
  };
  const originalReadPublic = h.ports.platform.readPublic.bind(h.ports.platform);
  h.ports.platform.readPublic = async (...args) => {
    assert.equal(records.some(record => record.kind === 'writing-quality-example'), false,
      'an editorial pass must not enter the successful-writing library before public readback');
    return originalReadPublic(...args);
  };
  const first = await runHeartbeat({
    runId: 'run-editorial-rewrite-1', leaseMs: 60_000, jobs: [post],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, { ...h.ports, ideaRepository, ideaCards, writing, researchRepository });
  assert.equal(first.status, 'held');
  assert.equal(first.job.state, 'held');
  assert.equal(first.job.reason, 'ai-post-draft-failed-validation');
  assert.equal(first.job.payload.postDraftAttemptCount, 1);
  assert.ok(first.job.payload.postDraftQaFeedback.errors.includes('post ending is incomplete or unpunctuated'));
  const rejection = records.find(record => record.kind === 'writing-draft-learning');
  assert.ok(rejection, 'the rejected draft must create a durable learning record');
  assert.equal(rejection.status, 'rejected');
  assert.equal(rejection.attemptCount, 1);
  assert.equal(rejection.firstPass, true);
  assert.ok(rejection.diagnosticReasons.includes('post ending is incomplete or unpunctuated'));
  assert.equal(Object.hasOwn(rejection, 'text'), false, 'rejected draft text is not retained as a lesson');
  assert.equal(h.platform.writes.length, 0);

  h.clock.set('2026-12-11T09:31:00.000Z');
  const second = await runHeartbeat({
    runId: 'run-editorial-rewrite-2', leaseMs: 60_000, jobs: [first.job],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, { ...h.ports, ideaRepository, ideaCards, writing, researchRepository });
  assert.equal(calls.length, 1, 'a held editorial failure is never drafted again on the next wake');
  assert.equal(second.publicWrites, 0);
  assert.equal(h.platform.writes.length, 0);
  const examples = records.filter(record => record.kind === 'writing-quality-example');
  assert.equal(examples.length, 0, 'a rejected first draft cannot enter the successful-writing library');
  assert.equal(exampleSaveAttempts, 0);
});

test('readback-only recovery promotes a scheduled post example only after later verification', async () => {
  const now = '2026-12-14T09:30:00.000Z';
  const createdAt = '2026-12-14T09:00:00.000Z';
  const h = createHarness({ now });
  const id = 'post-learn-after-recovery';
  const idempotencyKey = 'moltbook:' + id;
  const payload = {
    text: 'The council gave the kettle a deciding vote after another meeting ran over.',
    submolt: 'general',
    postDraftId: 'AI-post-learn-after-recovery',
    postDraftEditorialReview: {
      passed: true,
      tier: 'gold',
      scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }
    }
  };
  const intent = createPublicActionIntent({
    id, idempotencyKey, kind: 'post', sourceId: '2026-12-14:participation',
    payload, createdAt
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: id,
    idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    submissionEvidence: {
      status: 201,
      remoteId: 'remote-post-recovered',
      submittedAt: createdAt,
      verificationRequired: true,
      verificationStatus: 'pending',
      verified: false
    },
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
  });
  const recoveryJob = createJob({
    id, idempotencyKey, priority: 1, state: 'held',
    reason: 'public-readback-unavailable', nextAttemptAt: null,
    kind: 'post', sourceId: '2026-12-14:participation',
    payload, scheduledAt: createdAt, createdAt
  });
  const records = [];
  let submitCalls = 0;
  let readbackCalls = 0;
  h.ports.platform.submit = async () => {
    submitCalls += 1;
    throw new Error('readback recovery must never resubmit a scheduled post');
  };
  h.ports.platform.readPublic = async (_actionId, savedIntent) => {
    readbackCalls += 1;
    assert.equal(savedIntent.payload.postDraftId, payload.postDraftId);
    return {
      available: true,
      visible: true,
      verified: true,
      remoteId: 'remote-post-recovered',
      verificationStatus: 'verified',
      profileListed: true,
      renderedListed: true,
      profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
      profileVerificationStatus: 'verified',
      apiVerificationStatus: 'verified',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: true, verified: true },
      evidence: 'author-profile-listing-matched-exact-post-and-rendered-challenge'
    };
  };
  const result = await runHeartbeat({
    runId: 'post-learn-after-recovery-run',
    leaseMs: 60_000,
    jobs: [recoveryJob],
    heartbeatState: h.heartbeatState,
    utcDateCount: 1
  }, {
    ...h.ports,
    researchRepository: {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    }
  });
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicWrites, 0);
  assert.equal(submitCalls, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(records.length, 1);
  assert.equal(records[0].kind, 'writing-quality-example');
  assert.equal(records[0].status, 'approved');
  assert.equal(records[0].publicEvidence.remoteId, 'remote-post-recovered');
  assert.equal(records[0].publicEvidence.verificationStatus, 'verified');
  assert.equal(result.writingQualityExampleSaved, true);
});

test('scheduled post editorial failure is terminal after one first-pass draft', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-13T12:45:00.000Z';
  const slot = createDailyPostSlots('2026-12-13')[0];
  const errors = [
    'editorial-personality-needs-improvement',
    'editorial-reader-value-needs-improvement',
    'editorial-wit-and-edge-needs-improvement',
    'editorial-premise-alignment-below-minimum',
    'editorial-score-below-threshold'
  ];
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });

  async function runPost(job, generated) {
    const h = createHarness({ now });
    h.ports.firstPassOnly = true;
    const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
    const records = [];
    const calls = [];
    const writing = { async draftPost(input) {
      calls.push(input);
      if (generated instanceof Error) throw generated;
      return generated;
    } };
    const researchRepository = {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    };
    const result = await runHeartbeat({
      runId: 'run-shared-post-repair-' + job.id,
      leaseMs: 60_000,
      jobs: [job],
      heartbeatState: h.heartbeatState,
      utcDateCount: 0
    }, { ...h.ports, ideaRepository, ideaCards, writing, researchRepository });
    return { result, calls, records, h };
  }

  const original = createJob({
    id: 'post-shared-repair-first-attempt',
    idempotencyKey: 'moltbook:post-shared-repair-first-attempt',
    priority: 1,
    reason: 'scheduled original post',
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now,
    createdAt: now
  });
  const rejectedAfterInternalRepair = {
    accepted: false,
    reason: 'writing-quality-rejected',
    repairAttempts: 0,
    draftDiagnostics: { reasons: errors },
    responseDiagnostics: { failureClass: 'content-candidate', responseShape: 'text', completionState: 'complete', textCharacters: 110 }
  };
  const first = await runPost(original, rejectedAfterInternalRepair);
  assert.equal(first.calls.length, 1);
  assert.equal(first.calls[0].repairAttempt, 0);
  assert.equal(first.result.status, 'held', 'editorial failure remains held after its single repair');
  assert.equal(first.result.job.reason, 'ai-post-writing-quality-rejected');
  assert.equal(first.result.job.payload.postDraftAttemptCount, 1);
  assert.equal(first.h.platform.writes.length, 0);
  const firstLearning = first.records.find(record => record.kind === 'writing-draft-learning');
  assert.equal(firstLearning.attemptCount, 1);
  assert.equal(firstLearning.firstPass, true);

  const resumed = createJob({
    ...original,
    state: 'deferred',
    reason: 'ai-post-writing-quality-repair-retry',
    nextAttemptAt: now,
    payload: { ...original.payload, postDraftAttemptCount: 1, postDraftQaFeedback: { errors } }
  });
  const rejectedWithoutInternalRepair = {
    ...rejectedAfterInternalRepair,
    repairAttempts: 0
  };
  const second = await runPost(resumed, rejectedWithoutInternalRepair);
  assert.equal(second.calls.length, 0, 'a legacy deferred editorial-repair job is terminal');
  assert.equal(second.h.storage.jobs.find(item => item.id === resumed.id)?.reason, 'ai-post-writing-quality-rejected-terminal');
  assert.equal(second.h.storage.jobs.find(item => item.id === resumed.id)?.state, 'held');
  assert.equal(second.h.storage.jobs.find(item => item.id === resumed.id)?.payload.postDraftAttemptCount, 1);
  assert.equal(second.records.some(record => record.kind === 'writing-draft-learning'), false);
  assert.equal(second.h.platform.writes.length, 0);

  const technicalFailureAfterRepair = {
    accepted: false,
    reason: 'ai-request-failed',
    repairAttempts: 0,
    responseDiagnostics: { failureClass: 'provider-error', responseShape: 'error', completionState: 'failed', textCharacters: 0 }
  };
  const technicalFirst = await runPost(original, technicalFailureAfterRepair);
  assert.equal(technicalFirst.result.status, 'deferred');
  assert.equal(technicalFirst.result.job.payload.postDraftAttemptCount, 0,
    'a technical retry does not spend an editorial repair or create a draft artifact');

  const technicalResumed = createJob({
    ...original,
    state: 'deferred',
    reason: technicalFirst.result.job.reason,
    nextAttemptAt: now,
    payload: technicalFirst.result.job.payload
  });
  const technicalSecond = await runPost(technicalResumed, {
    ...technicalFailureAfterRepair,
    repairAttempts: 0
  });
  assert.equal(technicalSecond.calls[0].repairAttempt, 0,
    'technical retry still starts with a single first-pass draft');
  assert.equal(technicalSecond.result.status, 'held');
  assert.equal(technicalSecond.result.job.payload.postDraftAttemptCount, 0);
  assert.equal(technicalSecond.h.platform.writes.length, 0);

  const pipelineError = Object.assign(new TypeError('private context failure'), { code: 'ERR_CONTEXT_BUILD' });
  const pipelineFailure = await runPost(original, pipelineError);
  assert.equal(pipelineFailure.result.status, 'deferred');
  assert.equal(pipelineFailure.result.job.reason, 'ai-post-ai-writing-pipeline-error');
  assert.equal(pipelineFailure.result.responseDiagnostics.failureClass, 'pipeline-error');
  assert.equal(pipelineFailure.result.responseDiagnostics.failureStage, 'writing-pipeline');
  assert.equal(pipelineFailure.result.responseDiagnostics.pipelineErrorName, 'typeerror');
  assert.equal(pipelineFailure.result.responseDiagnostics.pipelineErrorCode, 'err_context_build');
  const compactSourceFailure = await runPost(original, new Error('approved-post-source-does-not-fit-reserved-input'));
  assert.equal(compactSourceFailure.result.responseDiagnostics.pipelineErrorCode,
    'approved-post-source-does-not-fit-reserved-input',
    'known safe prompt-construction failures retain a useful stable code');
  assert.equal(compactSourceFailure.result.responseDiagnostics.providerCode, null);
  assert.equal(pipelineFailure.result.responseDiagnostics.providerCode, null,
    'an exception outside the inference boundary must not be blamed on Gemma');
  assert.equal(pipelineFailure.h.platform.writes.length, 0);
  assert.doesNotMatch(JSON.stringify(pipelineFailure.records), /private context failure/u);
});

test('a deferred scheduled post with prior editorial failure is held without another draft', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-13T12:45:00.000Z';
  const h = createHarness({ now });
  h.ports.firstPassOnly = true;
  const slot = createDailyPostSlots('2026-12-13').find(item => item.name === 'provocative-opinion');
  const post = createJob({
    id: 'post-due-deferred-retry',
    idempotencyKey: 'moltbook:post-due-deferred-retry',
    priority: 1,
    reason: 'ai-post-writing-quality-repair-retry',
    state: 'deferred',
    nextAttemptAt: now,
    kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name,
      postSlotKey: slot.key,
      postDraftAttemptCount: 1
    },
    scheduledAt: '2026-12-13T12:00:00.000Z',
    createdAt: '2026-12-13T12:00:00.000Z'
  });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 4_058, emergencyReserve: 5_942 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const records = [];
  let draftCalls = 0;
  const writing = { async draftPost() {
    draftCalls += 1;
    return {
      accepted: false,
      reason: 'ai-request-failed',
      responseDiagnostics: { failureClass: null, providerCode: null }
    };
  } };

  const result = await runHeartbeat({
    runId: 'run-due-deferred-post-retry',
    leaseMs: 60_000,
    jobs: [post],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, {
    ...h.ports,
    ideaRepository,
    ideaCards,
    writing,
    researchRepository: {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    }
  });

  assert.equal(draftCalls, 0, 'the previous editorial rejection is never sent back to the writer');
  const terminal = h.storage.jobs.find(item => item.id === post.id);
  assert.equal(result.status, 'idle', 'terminalising an ineligible old job does not invent a public action');
  assert.equal(terminal.state, 'held');
  assert.equal(terminal.reason, 'ai-post-writing-quality-rejected-terminal');
  assert.equal(terminal.nextAttemptAt, null);
  assert.equal(terminal.payload.postDraftFailureReason, 'ai-post-writing-quality-rejected');
  assert.equal(h.platform.writes.length, 0);
});

test('technical empty AI post response is persisted and deferred without editorial rewrite or public write', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-11T03:00:00.000Z';
  const h = createHarness({ now });
  const slot = createDailyPostSlots('2026-12-11')[0];
  const post = createJob({
    id: 'post-empty-ai-simulation', idempotencyKey: 'post-empty-ai-simulation',
    priority: 1, reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now, createdAt: now
  });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const records = [];
  const result = await runHeartbeat({
    runId: 'blocked-write-empty-ai', leaseMs: 60_000, jobs: [post],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, {
    ...h.ports,
    ideaRepository,
    ideaCards,
    writing: { async draftPost() {
      return {
        accepted: false,
        reason: 'ai-response-empty',
        responseDiagnostics: {
          failureClass: 'empty-output', providerCode: 'upstream-unavailable', responseShape: ['response'],
          status: 'completed', finishReason: 'stop', incompleteReason: null,
          textCharacters: 0, inputTokens: 33, outputTokens: 0
        }
      };
    } },
    researchRepository: {
      async listResearchRecords() { return []; },
      async saveResearchRecord(record) { records.push(structuredClone(record)); return true; }
    }
  });
  assert.equal(result.status, 'deferred');
  assert.equal(result.reason, 'ai-post-ai-response-empty');
  assert.equal(result.job.payload.postDraftTechnicalRetryCount, 1);
  assert.equal(result.job.payload.postDraftAttemptCount ?? 0, 0, 'technical failure must not consume editorial rewrite budget');
  assert.equal(h.platform.writes.length, 0, 'the blocked public-write simulation must make no Moltbook writes');
  assert.equal(h.events.includes('save-intent'), false);
  assert.equal(records.length, 1);
  assert.equal(records[0].kind, 'writing-draft-outcome');
  assert.equal(records[0].status, 'technical-failure');
  assert.equal(records[0].responseDiagnostics.failureClass, 'empty-output');
  assert.equal(records[0].responseDiagnostics.providerCode, 'upstream-unavailable');
  assert.equal(records[0].responseDiagnostics.inputTokens, 33);
  assert.equal(Object.hasOwn(records[0], 'text'), false);
});
test('research runs once for a new logical heartbeat after a queued action, using its scheduled-slot profile', async () => {
  const now = '2026-12-11T03:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['profiled-post'] });
  const profiles = [];
  h.ports.research = { async runCycle(input) { profiles.push(input.workProfile); return { discussionsFound: 0 }; } };
  const result = await runHeartbeat({
    runId: 'profiled-post-run', scheduledSlot: now, leaseMs: 60_000,
    jobs: [job('profiled-post', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.deepEqual(profiles, ['a']);
});



test('a public action finishing beyond the logical heartbeat deadline skips further research', async () => {
  const start = '2026-12-11T23:45:47.000Z';
  const deadline = '2026-12-11T23:46:00.000Z';
  const finished = '2026-12-11T23:46:27.000Z';
  const h = createHarness({ now: start, visibleIds: ['deadline-after-public-action'] });
  const submit = h.ports.platform.submit.bind(h.ports.platform);
  h.ports.platform.submit = async action => {
    const result = await submit(action);
    h.clock.set(finished);
    return result;
  };
  const researchRuns = [];
  h.ports.research = { async runCycle(input) {
    researchRuns.push(input);
    return { warnings: [] };
  } };

  const result = await runHeartbeat({
    runId: 'public-action-crosses-heartbeat-deadline',
    scheduledSlot: '2026-12-11T23:15:00.000Z',
    deadlineAt: deadline,
    workProfile: 'a',
    leaseMs: 60_000,
    jobs: [job('deadline-after-public-action', 'ordinary-comment', 2, start, '2026-12-11T23:15:00.000Z')],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.logicalHeartbeatDeadlineReached, true);
  assert.equal(result.heartbeatFinishedAt, finished);
  assert.equal(result.reason, 'logical-heartbeat-time-limit-reached');
  assert.equal(h.platform.writes.length, 1, 'the action started before the deadline and must not be duplicated');
  assert.equal(researchRuns.length, 0, 'no research or further work should start after the deadline');
});

test('research uses live finish time when a scheduled task becomes due during public work', async () => {
  const start = '2026-12-11T23:15:47.000Z';
  const finished = '2026-12-11T23:16:27.000Z';
  const h = createHarness({ now: start, visibleIds: ['research-due-after-submit'] });
  const submit = h.ports.platform.submit.bind(h.ports.platform);
  h.ports.platform.submit = async action => {
    const result = await submit(action);
    h.clock.set(finished);
    return result;
  };
  const researchRuns = [];
  h.ports.research = { async runCycle(input) {
    researchRuns.push({ now: input.now, workProfile: input.workProfile });
    return { discussionsFound: 0, warnings: [] };
  } };

  const result = await runHeartbeat({
    runId: 'research-due-after-public-work',
    scheduledSlot: '2026-12-11T23:15:00.000Z',
    workProfile: 'a',
    leaseMs: 60_000,
    jobs: [job('research-due-after-submit', 'ordinary-comment', 2, start)],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'processed');
  assert.deepEqual(researchRuns, [{ now: finished, workProfile: 'a' }]);
});

test('a new scheduled wake on an active heartbeat checks inbox and runs the other research profile once', async () => {
  const now = '2026-12-11T03:45:00.000Z';
  const h = createHarness({ now });
  let inboxReads = 0;
  const profiles = [];
  h.ports.notifications = { async sync() {
    inboxReads += 1;
    return { available: true, pendingWork: [] };
  } };
  h.ports.research = { async runCycle(input) {
    profiles.push(input.workProfile);
    return { discussionsFound: 0 };
  } };
  const result = await runHeartbeat({
    runId: 'continued-heartbeat-wake-b',
    leaseMs: 60_000,
    isContinuation: true,
    wakeSlot: now,
    workProfile: 'b',
    researchProfilesCompleted: ['a'],
    notificationSyncSummary: { available: true, wakeSlot: '2026-12-11T03:15:00.000Z' },
    jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(inboxReads, 1);
  assert.deepEqual(profiles, ['b']);
  assert.equal(result.researchProfileCompleted, 'b');
  assert.equal(result.notificationSync.wakeSlot, now);
});

test('a second step in the same scheduled wake does not repeat inbox or profile work', async () => {
  const now = '2026-12-11T03:45:00.000Z';
  const h = createHarness({ now });
  let inboxReads = 0;
  let researchReads = 0;
  h.ports.notifications = { async sync() { inboxReads += 1; return { available: true, pendingWork: [] }; } };
  h.ports.research = { async runCycle() { researchReads += 1; return {}; } };
  const result = await runHeartbeat({
    runId: 'same-wake-second-step',
    leaseMs: 60_000,
    isContinuation: true,
    wakeSlot: now,
    workProfile: 'b',
    researchProfilesCompleted: ['a', 'b'],
    notificationSyncSummary: { available: true, wakeSlot: now },
    jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(inboxReads, 0);
  assert.equal(researchReads, 0);
  assert.equal(result.researchProfileCompleted, null);
  assert.equal(result.notificationSync, null, 'do not re-record a previous wake inbox result');
});


test('a job that becomes due during inbox and research work is selected before the notification hold', async () => {
  const start = '2026-12-07T12:00:47.000Z';
  const dueAt = '2026-12-07T12:00:50.000Z';
  const h = createHarness({ now: start, visibleIds: ['late-comment'] });
  const late = createJob({
    id: 'late-comment', idempotencyKey: 'moltbook:late-comment',
    priority: 2, state: 'deferred', reason: 'one controlled retry',
    nextAttemptAt: dueAt, kind: 'ordinary-comment', sourceId: 'late-comment',
    payload: { text: 'A safe comment that was deferred until just after the wake began.' },
    createdAt: start
  });
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [{ id: 'held-notification' }] }; } };
  h.ports.research = { async runCycle() {
    h.clock.set('2026-12-07T12:00:59.000Z');
    return { discussionsFound: 1 };
  } };
  const result = await runHeartbeat({
    runId: 'late-due-during-wake', leaseMs: 60_000,
    jobs: [late], heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'late-comment');
  assert.equal(h.platform.writes.length, 1);
  assert.deepEqual(result.pendingNotificationWork, [{ id: 'held-notification' }]);
});


test('a continuing scheduled wake runs its own research profile after the previous profile already ran', async () => {
  const now = '2026-12-11T04:15:05.000Z';
  const h = createHarness({ now });
  const profiles = [];
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };
  h.ports.research = { async runCycle({ workProfile, publicActionState }) {
    profiles.push(workProfile);
    assert.equal(publicActionState, h.heartbeatState,
      'research receives the same durable public-action throttle state as the heartbeat engine');
    publicActionState.lastPublicWriteAt = now;
    return { feedItemsFound: 2, warnings: [] };
  } };
  const result = await runHeartbeat({
    runId: 'continued-profile-a',
    leaseMs: 60_000,
    logicalHeartbeatId: 'rusty-normal-20261211034500000',
    scheduledSlot: '2026-12-11T03:45:00.000Z',
    wakeSlot: '2026-12-11T04:15:00.000Z',
    workProfile: 'a',
    isContinuation: true,
    researchCycleRan: true,
    researchProfilesCompleted: ['b'],
    researchProfilesAttempted: [],
    jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.deepEqual(profiles, ['a']);
  assert.equal(result.researchProfileAttempted, 'a');
  assert.equal(result.researchProfileCompleted, 'a');
  assert.equal(result.researchProfileStatus, 'completed');
  assert.equal(h.heartbeatState.lastPublicWriteAt, now,
    'research public actions update the state later public writes consult');
});

test('same-wake continuation resumes notification pagination when saved page work remains', async () => {
  const now = '2026-12-11T03:45:00.000Z';
  const h = createHarness({ now });
  let inboxReads = 0;
  h.ports.notifications = {
    async sync() {
      inboxReads += 1;
      return {
        available: true,
        wakeSlot: now,
        postsRemainingInPage: false,
        notificationPagesRemaining: false,
        pendingWork: []
      };
    }
  };
  const result = await runHeartbeat({
    runId: 'same-wake-inbox-page-continuation',
    logicalHeartbeatId: 'rusty-normal-20261211031500000',
    isContinuation: true,
    wakeSlot: now,
    notificationSyncSummary: {
      available: true,
      wakeSlot: now,
      postsRemainingInPage: true,
      notificationPagesRemaining: true,
      commentPagesRemaining: false,
      paginationCursorUnavailable: false
    },
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);

  assert.equal(inboxReads, 1, 'a saved unfinished page must be resumed during a bounded continuation');
  assert.equal(result.notificationSync.postsRemainingInPage, false);
  assert.equal(result.notificationSync.wakeSlot, now);
});

test('a new scheduled wake refreshes the profile check even when the logical heartbeat continues', async () => {
  const wakeSlot = '2026-12-12T09:45:00.000Z';
  const h = createHarness({ now: wakeSlot });
  let profileChecks = 0;
  h.ports.platform.checkPublicProfile = async () => {
    profileChecks += 1;
    return { available: true, profile: { name: 'Rusty' }, publicFeed: { recentPosts: 0, recentComments: 0 } };
  };
  h.ports.research = { async runCycle() { return { discussionsFound: 0, warnings: [] }; } };

  const result = await runHeartbeat({
    runId: 'profile-check-new-wake',
    logicalHeartbeatId: 'rusty-normal-20261212091500000',
    isContinuation: true,
    wakeSlot,
    workProfile: 'b',
    researchProfilesCompleted: ['a'],
    profileCheckSummary: { available: true, wakeSlot: '2026-12-12T09:15:00.000Z' },
    notificationSyncSummary: { available: true, wakeSlot },
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);

  assert.equal(profileChecks, 1, 'a prior wake profile check must not mask this scheduled wake');
  assert.equal(result.profileCheck.available, true);
  assert.equal(result.researchProfileCompleted, 'b');
});



test('readback-only recovery uses the saved outcome timestamp for an old comment job', async () => {
  const jobCreatedAt = '2026-12-12T01:15:52.688Z';
  const submittedAt = '2026-12-13T01:45:57.614Z';
  const now = '2026-12-13T02:15:57.000Z';
  const h = createHarness({ now });
  const id = 'old-comment-job-current-submission';
  const idempotencyKey = 'moltbook:' + id;
  const payload = { text: 'The exact comment submitted on the current day.', postId: 'parent-post' };
  h.storage.intents.push(createPublicActionIntent({
    id, idempotencyKey, kind: 'ordinary-comment', sourceId: 'parent-post',
    payload, createdAt: jobCreatedAt
  }));
  h.storage.outcomes.push({
    actionId: id,
    idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible-unverified',
    publicReadbackEvidence: { available: true, visible: true, verificationStatus: 'pending', evidence: 'legacy visible comment awaiting verification' },
    submissionEvidence: {
      status: 201,
      remoteId: 'comment-from-current-day',
      submittedAt: null,
      verificationRequired: true,
      verificationStatus: 'pending',
      verified: false
    },
    recordedAt: submittedAt,
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
  });
  const jobs = [createJob({
    id, idempotencyKey, priority: 2, state: 'held',
    reason: 'public-readback-confirmed-verification-pending',
    nextAttemptAt: null,
    kind: 'ordinary-comment', sourceId: 'parent-post', payload,
    createdAt: jobCreatedAt
  })];
  let readbackCalls = 0;
  let submitCalls = 0;
  h.ports.platform.submit = async () => {
    submitCalls += 1;
    throw new Error('readback recovery must never resubmit the comment');
  };
  h.ports.platform.readPublic = async (_actionId, intent, submission) => {
    readbackCalls += 1;
    assert.equal(intent.createdAt, jobCreatedAt, 'the original saved intent timestamp must remain unchanged');
    assert.equal(submission.remoteId, 'comment-from-current-day');
    assert.equal(submission.submittedAt, submittedAt, 'the saved outcome time is the fallback for older outcomes');
    return {
      available: true,
      visible: true,
      verified: false,
      remoteId: 'comment-from-current-day',
      verificationStatus: 'pending',
      threadListed: true,
      readbackSource: 'anonymous-public-thread-comments',
      evidence: 'public-comment-visible-but-verification-not-confirmed'
    };
  };

  const result = await runHeartbeat({
    runId: 'recover-old-comment-by-readback',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(submitCalls, 0);
});


test('readback-only recovery settles a quarantined post once rendered public visibility is confirmed', async () => {
  const createdAt = '2026-12-23T10:00:00.000Z';
  const now = '2026-12-28T11:15:00.000Z';
  const h = createHarness({ now });
  const id = 'old-quarantined-visible-post';
  const idempotencyKey = 'moltbook:' + id;
  const remoteId = 'remote-quarantined-visible-post';
  const payload = { text: 'The exact post previously accepted by Moltbook.' };
  const intent = createPublicActionIntent({
    id, idempotencyKey, kind: 'post', sourceId: 'scheduled-post-slot',
    payload, createdAt
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: id,
    idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible-unverified',
    publicReadbackEvidence: {
      available: true, visible: true, remoteId,
      profileListed: true, renderedListed: true,
      profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
      verificationStatus: 'quarantined', readbackAt: now
    },
    submissionEvidence: {
      status: 201, remoteId, submittedAt: createdAt,
      accepted: true, verified: false, verificationRequired: true,
      verificationStatus: 'quarantined',
      verificationReason: 'force-direction-ambiguous',
      verificationAnswerWasSubmitted: false,
      verificationAttemptCount: 0
    },
    recordedAt: now,
    resolution: { state: 'uncertain', retryable: false, reason: 'post-visible-verification-pending' }
  });
  const oldJob = createJob({
    id, idempotencyKey, priority: 1, state: 'held',
    reason: 'post-visible-verification-pending', nextAttemptAt: null,
    kind: 'post', sourceId: 'scheduled-post-slot', payload,
    scheduledAt: createdAt, createdAt
  });
  let readbackCalls = 0;
  let submitCalls = 0;
  h.ports.platform.submit = async () => {
    submitCalls += 1;
    throw new Error('readback recovery must never resubmit the quarantined post');
  };
  h.ports.platform.readPublic = async (_actionId, savedIntent, submission) => {
    readbackCalls += 1;
    assert.equal(savedIntent.id, id);
    assert.equal(submission.remoteId, remoteId);
    return {
      available: true, visible: true, verified: false, remoteId,
      verificationStatus: 'quarantined',
      profileListed: true, renderedListed: true,
      profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
      evidence: 'exact-rendered-public-profile-post-visible-without-green-badge'
    };
  };

  const result = await runHeartbeat({
    runId: 'recover-old-quarantined-visible-post',
    leaseMs: 60_000,
    jobs: [oldJob],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(submitCalls, 0);
});

test('fresh public comments run before a held notification-reply readback recovery', async () => {
  const now = '2026-12-13T15:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['fresh-comment'] });
  const recoveryId = 'old-readback-notification';
  const recoveryKey = 'notification-reply:old-readback-notification';
  const recoveryPayload = { text: 'The exact previously submitted notification reply.' };
  const recoveryIntent = createPublicActionIntent({
    id: recoveryId, idempotencyKey: recoveryKey, kind: 'notification-reply',
    sourceId: 'thread-123', payload: recoveryPayload,
    createdAt: '2026-12-13T14:00:00.000Z'
  });
  h.storage.intents.push(recoveryIntent);
  h.storage.outcomes.push({
    actionId: recoveryId, idempotencyKey: recoveryKey,
    transportOutcome: 'timeout', publicReadback: 'unavailable',
    submissionEvidence: { accepted: false, verificationRequired: false, verificationStatus: 'unknown', verified: false },
    resolution: { state: 'uncertain', retryable: false, reason: 'reused-reservation-readback-unavailable-or-not-authoritative' }
  });
  h.storage.getPublicActionIntent = async id => id === recoveryId ? recoveryIntent : null;
  const recovery = createJob({
    id: recoveryId, idempotencyKey: recoveryKey, priority: 2,
    state: 'held', reason: 'reused-reservation-readback-unavailable-or-not-authoritative',
    nextAttemptAt: '2026-12-13T14:45:00.000Z',
    kind: 'notification-reply', sourceId: 'thread-123',
    payload: recoveryPayload, scheduledAt: '2026-12-13T14:00:00.000Z',
    createdAt: '2026-12-13T14:00:00.000Z'
  });
  const fresh = createJob({
    id: 'fresh-comment', idempotencyKey: 'fresh-comment-key', priority: 4,
    state: 'queued', reason: 'new-community-comment',
    kind: 'ordinary-comment', sourceId: 'fresh-thread',
    payload: { ownerProfile: 'a', sourceAuthorId: 'source-agent', text: 'A fresh, useful comment.' },
    scheduledAt: now, createdAt: now
  });
  const readbacks = [];
  const originalReadPublic = h.ports.platform.readPublic;
  h.ports.platform.readPublic = async (id, intent, submission) => {
    readbacks.push(id);
    return originalReadPublic(id, intent, submission);
  };

  const result = await runHeartbeat({
    runId: 'fresh-work-before-old-readback',
    leaseMs: 60_000,
    jobs: [recovery, fresh],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'fresh-comment');
  assert.equal(result.publicWrites, 1);
  assert.deepEqual(readbacks, ['fresh-comment']);
  assert.equal(h.platform.writes.length, 1);
});

test('one held joined-thread recovery consumes at most the dedicated two-request lane', async () => {
  const now = '2026-12-17T16:00:00.000Z';
  const h = createHarness({ now });
  const ids = ['held-thread-recovery-a', 'held-thread-recovery-b'];
  const intents = new Map();
  const outcomes = new Map();
  const jobs = ids.map((id, index) => {
    const queued = job(id, 'thread-participation', index + 1, now);
    const communityReservationKey = queued.idempotencyKey + ':community:' + now.slice(0, 10) + ':first-attempt';
    const actionIntentId = id + ':community:1';
    const { communityReservationKey: _reservationKey, communityActionIntentId: _intentId,
      communityAttemptNumber: _attemptNumber, ...publicPayload } = queued.payload;
    const intent = createPublicActionIntent({
      id: actionIntentId,
      idempotencyKey: communityReservationKey,
      kind: 'thread-participation',
      sourceId: queued.sourceId,
      payload: publicPayload,
      createdAt: now
    });
    intents.set(id, intent);
    intents.set(actionIntentId, intent);
    h.storage.intents.push(intent);
    const outcome = {
      actionId: actionIntentId,
      idempotencyKey: communityReservationKey,
      transportOutcome: 'timeout',
      publicReadback: 'unavailable',
      submissionEvidence: { accepted: false, remoteId: 'remote-' + id, submittedAt: now },
      resolution: { state: 'uncertain', retryable: false, reason: 'reused-reservation-readback-unavailable-or-not-authoritative' }
    };
    outcomes.set(id, outcome);
    outcomes.set(actionIntentId, outcome);
    h.storage.outcomes.push(outcome);
    return createJob({
      ...queued,
      payload: {
        ...queued.payload,
        communityReservationKey,
        communityActionIntentId: actionIntentId,
        communityAttemptNumber: 1
      },
      state: 'held',
      reason: 'reused-reservation-readback-unavailable-or-not-authoritative',
      nextAttemptAt: '2026-12-17T15:45:00.000Z'
    });
  });

  h.storage.getPublicActionIntent = async id => intents.get(id) ?? null;
  h.storage.getPublicOutcome = async id => outcomes.get(id) ?? null;
  h.storage.listPublicActionStatesForJobs = async ids => ids.map(jobId => ({
    jobId, intent: intents.get(jobId) ?? null, outcome: outcomes.get(jobId) ?? null
  }));
  h.storage.listOpenJobs = async () => jobs;
  h.storage.listOpenJobs = async () => jobs;
  h.storage.getCommunityActionReservation = async key => ({
    idempotencyKey: key, actionType: 'thread-participation', status: 'pending', amount: 1
  });
  h.storage.reserveCommunityAction = async ({ idempotencyKey }) => ({
    ok: true, reused: true, reservation: { idempotencyKey, status: 'pending' }
  });
  h.storage.markCommunityActionUncertain = async () => true;
  h.storage.settleCommunityAction = async () => true;
  h.storage.releaseCommunityAction = async () => true;

  let recoveryRequestsUsed = 0;
  const readbackCalls = [];
  let submitCalls = 0;
  h.ports.communityActions = {
    async submit() {
      submitCalls += 1;
      throw new Error('readback-only recovery must never submit');
    },
    async readback(intent, _submission, options) {
      readbackCalls.push(intent.id);
      assert.equal(options.recovery, true);
      if (recoveryRequestsUsed + 2 > 2) {
        throw Object.assign(new Error('Cloudflare Worker external subrequest budget exhausted (readback-recovery).'), {
          code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED',
          notSent: true
        });
      }
      recoveryRequestsUsed += 2;
      return {
        available: false,
        authoritative: false,
        visible: false,
        evidence: 'comment-not-observed-is-not-proof-of-absence',
        readbackSource: 'public-thread-comments',
        primaryReadbackError: {
          errorCode: 'CONNECTION_FAILED',
          errorEndpoint: '/api/v1/posts/' + intent.sourceId + '/comments',
          retryAttempts: 3,
          fallbackHostTried: true
        }
      };
    }
  };

  const result = await runHeartbeat({
    runId: 'bounded-joined-thread-recovery',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.readbackOnlyRecovery, true, JSON.stringify(result));
  assert.equal(result.job.id, ids[0]);
  assert.equal(result.job.state, 'held');
  assert.equal(result.readbackRecoveries.length, 1);
  assert.equal(result.readbackRecoveries[0].publicReadbackEvidence.readbackSource, 'public-thread-comments');
  assert.equal(result.readbackRecoveries[0].publicReadbackEvidence.readbackErrors.primary.errorCode, 'CONNECTION_FAILED');
  assert.equal(result.readbackRecoveries[0].publicReadbackEvidence.readbackErrors.primary.fallbackHostTried, true);
  assert.deepEqual(readbackCalls, [ids[0] + ':community:1'],
    'one reservation may use both public thread and profile requests; the second waits for a later wake');
  assert.equal(recoveryRequestsUsed, 2);
  assert.equal(submitCalls, 0);
  assert.equal(jobs.find(candidate => candidate.id === ids[1]).state, 'held');
  assert.equal(h.storage.outcomes.filter(outcome => outcome.actionId === ids[1] + ':community:1').length, 1,
    'the second held reservation must not receive a failed budget-exhaustion outcome');
});

test('a saved scheduled post recovers by its immutable public payload when creative metadata has drifted', async () => {
  const now = '2026-12-13T15:15:00.000Z';
  const createdAt = '2026-12-13T01:45:47.334Z';
  const intentCreatedAt = '2026-12-13T14:15:59.520Z';
  const id = 'scheduled-post:2026-12-13:interesting-discovery';
  const idempotencyKey = 'post-slot:2026-12-13:interesting-discovery';
  const text = 'The sat-nav’s gone mental, insisting this shortcut involves a private garden and a moat. If I follow this "recalculating" rubbish, I’ll be trespassing through a lily pond before tea. Is it a proper route or just a very expensive way to get narked?';
  const originalPayload = {
    text,
    ideaPremise: 'A sat-nav insists on a shortcut that appears to involve a private garden and a moat',
    ideaRepetitionScore: 0.17,
    postDraftId: 'AI-789a381baa247e4185e2'
  };
  const currentPayload = { ...originalPayload, ideaRepetitionScore: 0 };
  const h = createHarness({ now });
  h.storage.intents.push(createPublicActionIntent({
    id, idempotencyKey, kind: 'post', sourceId: '2026-12-13:interesting-discovery',
    payload: originalPayload, createdAt: intentCreatedAt
  }));
  h.storage.outcomes.push({
    actionId: id, idempotencyKey, transportOutcome: 'accepted',
    publicReadback: 'not-visible',
    publicReadbackEvidence: { available: true, visible: false, evidence: 'initial profile readback was early' },
    submissionEvidence: {
      remoteId: '7b288913-e137-4fa0-9513-c1308a96b93f',
      submittedAt: '2026-12-13T14:16:05.653Z',
      verificationRequired: true, verificationStatus: 'verified', verified: true
    },
    recordedAt: '2026-12-13T14:16:09.313Z',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed' }
  });
  const scheduled = createJob({
    id, idempotencyKey, priority: 1, state: 'queued', reason: 'scheduled-original-post',
    nextAttemptAt: '2026-12-13T14:45:59.520Z',
    kind: 'post', sourceId: '2026-12-13:interesting-discovery',
    payload: currentPayload, scheduledAt: '2026-12-13T14:00:00.000Z', createdAt
  });
  h.ports.ideaCards = [{
    id: 'RBV1-0023',
    premise: originalPayload.ideaPremise,
    seed: 'Recalculating, and possibly trespassing'
  }];
  let ideaRepositoryCalls = 0;
  h.ports.ideaRepository = Object.fromEntries([
    'listIdeaHistory', 'saveIdeaUse', 'recordIdeaPerformance',
    'listPostDraftHistory', 'savePostDraft'
  ].map(name => [name, async () => { ideaRepositoryCalls += 1; throw new Error('readback recovery must not prepare a new draft'); }]));
  let readbackCalls = 0;
  let submitCalls = 0;
  let readbackSnapshot = null;
  h.ports.platform.submit = async () => {
    submitCalls += 1;
    throw new Error('readback recovery must never resubmit the original post');
  };
  h.ports.platform.readPublic = async (_actionId, intent, submission) => {
    readbackCalls += 1;
    readbackSnapshot = {
      createdAt: intent?.createdAt ?? null,
      text: intent?.payload?.text ?? null,
      ideaRepetitionScore: intent?.payload?.ideaRepetitionScore ?? null,
      remoteId: submission?.remoteId ?? null
    };
    return {
      available: true, visible: true, verified: true,
      remoteId: '7b288913-e137-4fa0-9513-c1308a96b93f',
      verificationStatus: 'verified',
      profileListed: true,
      renderedListed: true,
      profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: {
        source: 'public-profile-posts-tab-html', found: true, verified: true
      },
      evidence: 'exact post ID, content, author and rendered green Verified badge found on public profile'
    };
  };

  const result = await runHeartbeat({
    runId: 'recover-scheduled-post-after-metadata-drift',
    leaseMs: 60_000, jobs: [scheduled], heartbeatState: h.heartbeatState
  }, h.ports);

  assert.deepEqual(readbackSnapshot, {
    createdAt: intentCreatedAt,
    text,
    ideaRepetitionScore: 0.17,
    remoteId: '7b288913-e137-4fa0-9513-c1308a96b93f'
  }, 'readback must use the immutable saved intent and original submission receipt');
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.publicReadback, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(submitCalls, 0);
  assert.equal(ideaRepositoryCalls, 0, 'a saved public action must not rerun editorial preparation');
});

test('a saved post still fails closed when the public content itself has changed', async () => {
  const now = '2026-12-13T15:15:00.000Z';
  const id = 'scheduled-post-content-mismatch';
  const idempotencyKey = 'post-slot-content-mismatch';
  const originalPayload = { text: 'The original saved public post.', ideaPremise: 'Original premise', ideaRepetitionScore: 0.17 };
  const h = createHarness({ now });
  h.storage.intents.push(createPublicActionIntent({
    id, idempotencyKey, kind: 'post', sourceId: 'post-slot-content-mismatch',
    payload: originalPayload, createdAt: '2026-12-13T14:00:00.000Z'
  }));
  h.storage.outcomes.push({
    actionId: id, idempotencyKey, transportOutcome: 'accepted',
    publicReadback: 'not-visible',
    submissionEvidence: { remoteId: 'saved-post-id', verificationRequired: true, verificationStatus: 'verified', verified: true },
    recordedAt: '2026-12-13T14:01:00.000Z',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed' }
  });
  const scheduled = createJob({
    id, idempotencyKey, priority: 1, state: 'held', reason: 'public-readback-not-confirmed',
    nextAttemptAt: '2026-12-13T14:45:59.520Z',
    kind: 'post', sourceId: 'post-slot-content-mismatch',
    payload: { ...originalPayload, text: 'A different post must not replace the saved public action.' },
    scheduledAt: '2026-12-13T14:00:00.000Z',
    createdAt: '2026-12-13T13:00:00.000Z'
  });
  let readbackCalls = 0;
  let submitCalls = 0;
  h.ports.platform.readPublic = async () => { readbackCalls += 1; return { available: true, visible: true, verified: true }; };
  h.ports.platform.submit = async () => { submitCalls += 1; return { accepted: true }; };

  const result = await runHeartbeat({
    runId: 'hold-changed-saved-post-content',
    leaseMs: 60_000, jobs: [scheduled], heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'public-action-intent-conflict');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 0);
  assert.equal(submitCalls, 0);
});

test('heartbeat fallback preserves retry count when notification sync throws', async () => {
  const now = '2026-12-13T07:45:00.000Z';
  const h = createHarness({ now });
  h.ports.notifications = {
    async sync() {
      throw Object.assign(new Error('temporary notification read failure'), {
        code: 'CONNECTION_FAILED',
        failureCategory: 'network',
        endpoint: '/api/v1/notifications',
        retryAttempts: 2,
        fallbackHostTried: true,
        transportErrorName: 'typeerror',
        transportErrorCode: 'ECONNRESET'
      });
    }
  };
  const result = await runHeartbeat({
    runId: 'persist-notification-fallback-retries',
    logicalHeartbeatId: 'rusty-online-20261213074000001',
    wakeSlot: now,
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  const inboxEvent = h.storage.heartbeatEvents.find(item => item.type === 'notification-inbox-unavailable');
  assert.equal(inboxEvent.details.retryAttempts, 2);
  assert.equal(inboxEvent.details.fallbackHostTried, true);
  assert.equal(inboxEvent.details.transportErrorName, 'typeerror');
  assert.equal(inboxEvent.details.transportErrorCode, 'ECONNRESET');
  assert.equal(result.notificationSync.retryAttempts, 2);
  assert.equal(result.notificationSync.fallbackHostTried, true);
  assert.equal(result.notificationSync.transportErrorName, 'typeerror');
  assert.equal(result.notificationSync.transportErrorCode, 'ECONNRESET');
});

test('heartbeat persists typed Moltbook profile and notification access diagnostics without going offline', async () => {
  const now = '2026-12-13T07:45:00.000Z';
  const h = createHarness({ now });
  h.ports.platform.checkPublicProfile = async () => ({
    available: false,
    reason: 'public-profile-check-failed',
    errorCode: 'FORBIDDEN',
    errorStatus: 403,
    failureCategory: 'forbidden',
    errorEndpoint: '/api/v1/agents/profile',
    platformError: 'Profile endpoint forbidden',
    platformHint: 'Check the agent status and endpoint permissions.',
    agentStatus: { status: 'claimed', claimed: true },
    accountState: 'claimed'
  });
  h.ports.notifications = {
    async sync() {
      return {
        available: false,
        reason: 'moltbook-notifications-read-failed',
        errorCode: 'FORBIDDEN',
        errorStatus: 403,
        retryAttempts: 2,
        failureCategory: 'forbidden',
        errorEndpoint: '/api/v1/notifications',
        platformError: 'Notifications forbidden',
        platformHint: 'Check the inbox permission.'
      };
    }
  };
  const result = await runHeartbeat({
    runId: 'persist-moltbook-diagnostics',
    logicalHeartbeatId: 'rusty-online-20261213074500000',
    wakeSlot: now,
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  const profileEvent = h.storage.heartbeatEvents.find(item => item.type === 'profile-check-unavailable');
  const inboxEvent = h.storage.heartbeatEvents.find(item => item.type === 'notification-inbox-unavailable');
  assert.equal(profileEvent.details.errorStatus, 403);
  assert.equal(profileEvent.details.failureCategory, 'forbidden');
  assert.equal(profileEvent.details.errorEndpoint, '/api/v1/agents/profile');
  assert.equal(profileEvent.details.platformHint, 'Check the agent status and endpoint permissions.');
  assert.equal(profileEvent.details.agentStatus.status, 'claimed');
  assert.equal(inboxEvent.details.errorStatus, 403);
  assert.equal(inboxEvent.details.retryAttempts, 2);
  assert.equal(inboxEvent.details.failureCategory, 'forbidden');
  assert.equal(inboxEvent.details.errorEndpoint, '/api/v1/notifications');
  assert.equal(inboxEvent.details.platformHint, 'Check the inbox permission.');
  assert.notEqual(h.heartbeatState.operationMode, 'offline');
  assert.equal(result.profileCheck.errorStatus, 403);
  assert.equal(result.notificationSync.errorStatus, 403);
});


test('D1 daily read exhaustion from inbox storage aborts the heartbeat before public actions', async () => {
  const now = '2026-12-15T18:15:00.000Z';
  const h = createHarness({ now });
  const error = Object.assign(
    new Error('notification storage failed', {
      cause: Object.assign(
        new Error("Your account has exceeded D1's free tier daily row read limit."),
        { code: 7500 }
      )
    }),
    { code: 'STORAGE_READ_FAILED' }
  );
  h.ports.notifications = { async sync() { throw error; } };
  const queued = job('d1-exhausted-before-comment', 'ordinary-comment', 2, now);

  await assert.rejects(
    runHeartbeat({
      runId: 'd1-exhausted-before-comment-run',
      leaseMs: 60_000,
      jobs: [queued],
      heartbeatState: h.heartbeatState
    }, h.ports),
    caught => caught === error
  );
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.events.includes('submit'), false);
});


test('same-day recovery retries held no-draft scheduled slots once within the original post window', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-16T09:15:00.000Z';
  const slot = createDailyPostSlots('2026-12-16')[0];
  const recoverableReasons = [
    'ai-post-ai-provider-error',
    'ai-post-ai-writing-pipeline-error',
    'ai-post-ai-response-empty',
    'ai-post-ai-response-malformed',
    'ai-post-ai-response-output-limited'
  ];

  for (const reason of recoverableReasons) {
    const h = createHarness({ now });
    h.ports.firstPassOnly = true;
    const held = createJob({
      id: 'scheduled-post:' + slot.key,
      idempotencyKey: 'post-slot:' + slot.key,
      priority: 1,
      state: 'held',
      reason,
      nextAttemptAt: null,
      kind: 'post',
      sourceId: slot.key,
      payload: {
        postSlotName: slot.name,
        postSlotKey: slot.key,
        postDraftAttemptCount: 0,
        postDraftTechnicalRetryCount: 1,
        postSlotRecoveryAttemptCount: 0
      },
      scheduledAt: slot.scheduledAtUtc,
      createdAt: slot.scheduledAtUtc
    });
    h.storage.listHeldJobs = async () => {
      throw new Error('scheduled post recovery should use the supplied held-job snapshot');
    };
    const limits = createLimitTable({
      aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
      aiCalls: { dailyLimit: null },
      ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
      notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
      commentReplyAttempts: { dailyLimit: 50 }
    });
    const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
    const records = [];
    let draftCalls = 0;
    const writing = { async draftPost() {
      draftCalls += 1;
      return {
        accepted: false,
        reason: 'writing-quality-rejected',
        repairAttempts: 1,
        draftDiagnostics: { reasons: ['editorial-score-below-threshold'] },
        responseDiagnostics: {
          failureClass: 'content-candidate',
          responseShape: 'text',
          completionState: 'complete',
          textCharacters: 120
        }
      };
    } };
    const result = await runHeartbeat({
      runId: 'same-day-post-recovery-' + reason,
      leaseMs: 60_000,
      jobs: [],
      heartbeatState: h.heartbeatState,
      scheduledPostRecoveryJobs: [held],
      utcDateCount: 0
    }, {
      ...h.ports,
      ideaRepository,
      ideaCards,
      writing,
      researchRepository: {
        async listResearchRecords() { return records; },
        async saveResearchRecord(record) { records.push(record); return record; }
      }
    });

    assert.equal(draftCalls, 1, JSON.stringify({ reason, result, held }));
    assert.equal(result.job.id, held.id, reason);
    assert.equal(result.job.idempotencyKey, held.idempotencyKey, reason);
    assert.equal(result.job.state, 'held', 'a failed recovery draft is held instead of starting another editorial rewrite');
    assert.equal(result.job.reason, 'ai-post-writing-quality-rejected', reason);
    assert.equal(result.job.payload.postSlotRecoveryAttemptCount, 1, reason);
    assert.equal(result.job.payload.postSlotRecoveryPending, false, reason);
    assert.equal(result.job.payload.postSlotRecoveryAttemptedAt, now, reason);
    assert.equal(result.job.payload.postDraftAttemptCount, 1, reason);
    assert.equal(result.job.nextAttemptAt, null, reason);
    assert.ok(h.storage.jobs.some(item =>
      item.id === held.id && item.idempotencyKey === held.idempotencyKey &&
      item.state === result.job.state && item.reason === result.job.reason), reason);
    assert.equal(h.storage.intents.length, 0, reason);
    assert.equal(h.platform.writes.length, 0, reason);
  }
});

test('a new Gemma 4 recovery version allows one extra no-draft output-limit attempt without creating a public intent', async () => {
  const { createDailyPostSlots, POST_DRAFT_RECOVERY_VERSION } = await import('../../src/domain/post-slots.js');
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-16T14:45:00.000Z';
  const slot = createDailyPostSlots('2026-12-16').find(item => item.localTime === '12:00');
  const held = createJob({
    id: 'scheduled-post:' + slot.key,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'held',
    reason: 'ai-post-ai-response-output-limited',
    nextAttemptAt: null,
    kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name,
      postSlotKey: slot.key,
      postDraftAttemptCount: 0,
      postDraftTechnicalRetryCount: 1,
      postSlotRecoveryAttemptCount: 2
    },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: slot.scheduledAtUtc
  });
  const h = createHarness({ now });
  let heldJobs = [held];
  h.storage.listHeldJobs = async () => heldJobs;
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const records = [];
  let draftCalls = 0;
  const writing = { async draftPost() {
    draftCalls += 1;
    return {
      accepted: false,
      reason: 'ai-response-output-limited',
      responseDiagnostics: {
        failureClass: 'output-limit',
        responseShape: 'text',
        completionState: 'incomplete',
        finishReason: 'length',
        textCharacters: 0
      }
    };
  } };
  const ports = {
    ...h.ports,
    ideaRepository,
    ideaCards,
    writing,
    researchRepository: {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    }
  };
  await runHeartbeat({
    runId: 'gemma-versioned-post-recovery-first',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  const heldAfterAttempt = [...h.storage.jobs].reverse().find(item => item.id === held.id);
  assert.equal(draftCalls, 1, 'the revised model gets one bounded no-draft recovery attempt');
  assert.equal(heldAfterAttempt.state, 'held');
  assert.equal(heldAfterAttempt.idempotencyKey, held.idempotencyKey);
  assert.equal(heldAfterAttempt.payload.postSlotRecoveryAttemptCount, 3);
  assert.equal(heldAfterAttempt.payload.postDraftRecoveryVersion, POST_DRAFT_RECOVERY_VERSION);
  assert.equal(heldAfterAttempt.payload.postDraftAttemptCount, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.storage.intents.length, 0);

  heldJobs = [heldAfterAttempt];
  await runHeartbeat({
    runId: 'gemma-versioned-post-recovery-no-repeat',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);
  assert.equal(draftCalls, 1, 'the same recovery version cannot trigger another attempt');
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.storage.intents.length, 0);
});
 
test('same-day held scheduled-post recovery fails closed when a draft, public intent or 48 prior recoveries exist', async () => {
  const { createDailyPostSlots, POST_DRAFT_RECOVERY_VERSION } = await import('../../src/domain/post-slots.js');
  const now = '2026-12-16T09:15:00.000Z';
  const slot = createDailyPostSlots('2026-12-16')[0];
  const makeHeld = (id, payload) => createJob({
    id,
    idempotencyKey: 'post-slot:' + id,
    priority: 1,
    state: 'held',
    reason: 'ai-post-writing-quality-rejected',
    nextAttemptAt: null,
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key, ...payload },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: slot.scheduledAtUtc
  });
  const withIntent = makeHeld('held-post-with-intent', {});
  const withDraft = makeHeld('held-post-with-draft', { postDraftId: 'saved-draft-123' });
  const alreadyRecovered = makeHeld('held-post-already-recovered', { postSlotRecoveryAttemptCount: 48, postDraftRecoveryVersion: POST_DRAFT_RECOVERY_VERSION });
  const h = createHarness({ now });
  h.storage.intents.push(createPublicActionIntent({
    id: withIntent.id,
    idempotencyKey: withIntent.idempotencyKey,
    kind: 'post',
    sourceId: slot.key,
    payload: withIntent.payload,
    createdAt: now
  }));
  h.storage.listHeldJobs = async () => [withIntent, withDraft, alreadyRecovered];

  await runHeartbeat({
    runId: 'same-day-post-recovery-fail-closed',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);

  assert.equal(h.storage.jobs.length, 0);
  assert.equal(h.storage.intents.length, 1);
  assert.equal(h.platform.writes.length, 0);
});


test('previous-day scheduled-post jobs expire instead of being backfilled on an ordinary heartbeat', async () => {
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const now = '2026-12-16T02:45:00.000Z';
  const slot = createDailyPostSlots('2026-12-15')[0];
  const queued = createJob({
    id: 'scheduled-post:' + slot.key,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'queued',
    reason: 'ai-post-writing-quality-rejected',
    nextAttemptAt: null,
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key, postDraftAttemptCount: 1, postDraftTechnicalRetryCount: 0, postSlotRecoveryAttemptCount: 0 },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: slot.scheduledAtUtc
  });
  const h = createHarness({ now });
  let draftCalls = 0;
  const writing = { async draftPost() { draftCalls += 1; return { accepted: true, text: 'A harmless post.' }; } };
  const result = await runHeartbeat({
    runId: 'previous-day-post-no-backfill',
    leaseMs: 60_000,
    jobs: [queued],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, { ...h.ports, writing });
  assert.equal(draftCalls, 0);
  const expired = h.storage.jobs.find(job => job.id === queued.id);
  assert.equal(expired.state, 'held');
  assert.equal(expired.reason, 'scheduled-post-slot-expired');
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.storage.intents.length, 0);
  assert.equal(h.storage.jobs.some(job => job.reason === 'scheduled-post-next-day-recovery-ready'), false);
});

test('previous-day legacy scheduled-post jobs without postSlotKey expire instead of being backfilled', async () => {
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const now = '2026-12-16T02:45:00.000Z';
  const slot = createDailyPostSlots('2026-12-15')[0];
  const legacy = createJob({
    id: 'scheduled-post:' + slot.key,
    idempotencyKey: 'legacy-post-slot:' + slot.key,
    priority: 1,
    state: 'queued',
    reason: 'prepared-action-not-started-retry',
    nextAttemptAt: null,
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: slot.scheduledAtUtc
  });
  const h = createHarness({ now });
  const result = await runHeartbeat({
    runId: 'previous-day-legacy-post-no-backfill',
    leaseMs: 60_000,
    jobs: [legacy],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);

  const expired = h.storage.jobs.find(job => job.id === legacy.id);
  assert.equal(expired.state, 'held');
  assert.equal(expired.reason, 'scheduled-post-slot-expired');
  assert.equal(expired.nextAttemptAt, null);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.storage.intents.length, 0);
  assert.equal(result.publicWrites, 0);
});

test('legacy previous-day post with prior editorial rejection and no slot key expires without draft lookup', async () => {
  const now = '2026-12-16T02:45:00.000Z';
  const slot = (await import('../../src/domain/post-slots.js')).createDailyPostSlots('2026-12-15')[0];
  const legacy = createJob({
    id: 'scheduled-post:' + slot.key,
    idempotencyKey: 'legacy-post-slot-editorial:' + slot.key,
    priority: 1,
    state: 'queued',
    reason: 'ai-post-writing-quality-repair-retry',
    nextAttemptAt: null,
    kind: 'post',
    sourceId: slot.key,
    payload: { postDraftFailureReason: 'ai-post-writing-quality-rejected' },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: slot.scheduledAtUtc
  });
  const h = createHarness({ now });
  h.ports.firstPassOnly = true;
  let draftLookupCalls = 0;
  h.ports.ideaRepository = {
    async getPostDraftBySlot(slotKey) {
      draftLookupCalls += 1;
      assert.equal(slotKey, slot.key);
      return null;
    }
  };
  const result = await runHeartbeat({
    runId: 'previous-day-legacy-editorial-post-no-slot-key',
    leaseMs: 60_000,
    jobs: [legacy],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);

  const expired = h.storage.jobs.find(job => job.id === legacy.id);
  assert.equal(draftLookupCalls, 0, 'legacy jobs without a slot key must not query the draft repository with undefined');
  assert.equal(expired.state, 'held');
  assert.equal(expired.reason, 'scheduled-post-slot-expired');
  assert.equal(expired.nextAttemptAt, null);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.storage.intents.length, 0);
  assert.equal(result.publicWrites, 0);
});

test('a stale held scheduled post with a saved public intent is never expired or redrafted', async () => {
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const now = '2026-12-16T00:15:00.000Z';
  const slot = createDailyPostSlots('2026-12-15').find(item => item.name === 'participation');
  assert.ok(slot);
  const scheduled = createJob({
    id: 'saved-intent-stale-scheduled-post',
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'held',
    reason: 'public-readback-not-confirmed',
    nextAttemptAt: null,
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, text: 'The original saved public post.' },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: slot.scheduledAtUtc
  });
  const h = createHarness({ now });
  await h.storage.saveJob(scheduled);
  h.storage.intents.push(createPublicActionIntent({
    id: scheduled.id,
    idempotencyKey: scheduled.idempotencyKey,
    kind: 'post',
    sourceId: scheduled.sourceId,
    payload: scheduled.payload,
    createdAt: scheduled.createdAt
  }));
  let draftCalls = 0;
  const writing = { async draftPost() { draftCalls += 1; return { accepted: true, text: 'must not be redrafted' }; } };
  h.ports.platform.readPublic = async () => ({
    available: false, visible: false, verificationStatus: 'unknown',
    evidence: 'temporary-readback-unavailable'
  });

  const result = await runHeartbeat({
    runId: 'stale-held-post-saved-intent-readback-only',
    leaseMs: 60_000,
    jobs: [scheduled],
    heartbeatState: h.heartbeatState
  }, { ...h.ports, writing });

  const saved = h.storage.jobs.find(item => item.id === scheduled.id);
  assert.notEqual(saved.reason, 'scheduled-post-slot-expired', 'a saved public intent must be reconciled, never expired');
  assert.equal(draftCalls, 0, 'saved public content must never be replaced with a new draft');
  assert.equal(result.publicWrites, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.storage.intents.length, 1);
});

test('same-day scheduled-post recovery includes the 09:45 retry for a 09:00 slot', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-16T09:45:00.000Z';
  const slot = createDailyPostSlots('2026-12-16')[0];
  const held = createJob({
    id: 'scheduled-post:' + slot.key,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'held',
    reason: 'ai-post-ai-response-output-limited',
    nextAttemptAt: '2026-12-16T09:45:00.000Z',
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key, postDraftAttemptCount: 0, postDraftTechnicalRetryCount: 1, postSlotRecoveryAttemptCount: 0 },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: slot.scheduledAtUtc
  });
  const h = createHarness({ now, visibleIds: [held.id] });
  const exactRemoteId = 'same-day-recovery-public-post';
  const originalSubmit = h.ports.platform.submit;
  h.ports.platform.submit = async intent => ({
    ...await originalSubmit(intent),
    remoteId: exactRemoteId
  });
  const originalReadPublic = h.ports.platform.readPublic;
  h.ports.platform.readPublic = async (...args) => ({
    ...await originalReadPublic(...args),
    remoteId: exactRemoteId
  });
  h.storage.listHeldJobs = async () => [held];
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  let draftCalls = 0;
  const writing = { async draftPost(input) {
    draftCalls += 1;
    return { accepted: true, text: makePremiseAlignedPost(input) };
  } };
  const result = await runHeartbeat({
    runId: 'same-day-post-recovery-at-retry-time',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, { ...h.ports, ideaRepository, ideaCards, writing, researchRepository: {
    async listResearchRecords() { return []; },
    async saveResearchRecord(record) { return record; }
  } });

  assert.equal(result.status, 'processed', JSON.stringify(result));
  assert.equal(draftCalls, 1, 'the missed slot receives exactly one bounded recovery draft');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.heartbeatState.postCountByUtcDate['2026-12-16'], 1);
  assert.equal(h.storage.intents.length, 1, 'the original slot idempotency key reserves exactly one public action');
  assert.equal(h.storage.jobs.some(job => job.id === held.id && job.state === 'completed' && job.payload.postSlotRecoveryAttemptCount === 1), true, 'the recovered slot completes after public readback');
});

test('same-day editorially rejected post is terminal beyond the former six-hour window', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-16T15:15:00.000Z';
  const slot = createDailyPostSlots('2026-12-16')[0];
  const held = createJob({
    id: 'scheduled-post:' + slot.key,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'held',
    reason: 'ai-post-writing-quality-rejected',
    nextAttemptAt: '2026-12-16T09:45:00.000Z',
    kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name, postSlotKey: slot.key,
      postDraftAttemptCount: 1, postDraftTechnicalRetryCount: 0,
      postSlotRecoveryAttemptCount: 0,
      postDraftQaFeedback: { errors: ['editorial-score-below-threshold'] }
    },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: slot.scheduledAtUtc
  });
  const h = createHarness({ now });
  h.ports.firstPassOnly = true;
  h.storage.listHeldJobs = async () => [held];
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const records = [];
  let draftCalls = 0;
  const writing = { async draftPost() {
    draftCalls += 1;
    return {
      accepted: false,
      reason: 'writing-quality-rejected',
      repairAttempts: 1,
      draftDiagnostics: { reasons: ['editorial-score-below-threshold'] },
      responseDiagnostics: {
        failureClass: 'content-candidate',
        responseShape: 'text',
        completionState: 'complete',
        textCharacters: 120
      }
    };
  } };
  const result = await runHeartbeat({
    runId: 'same-day-post-recovery-beyond-six-hours',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    scheduledPostRecoveryJobs: [held],
    utcDateCount: 0
  }, {
    ...h.ports,
    ideaRepository,
    ideaCards,
    writing,
    researchRepository: {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    }
  });

  assert.equal(draftCalls, 0, 'an editorially rejected public post is never drafted again');
  assert.equal(h.storage.jobs.find(item => item.id === held.id)?.state ?? held.state, 'held');
  assert.equal(held.reason, 'ai-post-writing-quality-rejected');
  assert.equal(h.platform.writes.length, 0, 'the failed quality gate never reaches the public writer');
  assert.equal(h.storage.intents.length, 0);
});

test('previous-day editorial rejection is terminal while no-draft technical recovery may use the daily post cap', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-16T02:45:00.000Z';
  const previousSlots = createDailyPostSlots('2026-12-15');
  const makeHeld = (id, slot, reason, payload, scheduledAt = slot.scheduledAtUtc) => createJob({
    id,
    idempotencyKey: 'post-slot:' + slot.key,
    priority: 1,
    state: 'held',
    reason,
    nextAttemptAt: null,
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key, postSlotRecoveryAttemptCount: 0, ...payload },
    scheduledAt,
    createdAt: scheduledAt
  });
  const quality = makeHeld('previous-day-quality-post', previousSlots[0], 'ai-post-writing-quality-rejected', {
    postDraftAttemptCount: 1, postDraftTechnicalRetryCount: 0,
    postDraftRecoveryVersion: 'gpt-oss-low-reasoning-v3-2026-12-18',
    postDraftQaFeedback: { errors: ['editorial-wit-and-edge-below-minimum'] }
  });
  const provider = makeHeld('previous-day-provider-post', previousSlots[1], 'ai-post-ai-provider-error', {
    postDraftAttemptCount: 0, postDraftTechnicalRetryCount: 1
  });
  const over24Hours = makeHeld('over-24-hour-quality-post', previousSlots[0], 'ai-post-writing-quality-rejected', {
    postDraftAttemptCount: 1, postDraftTechnicalRetryCount: 0
  }, '2026-12-15T00:00:00.000Z');
  const h = createHarness({ now, visibleIds: [quality.id] });
  h.ports.firstPassOnly = true;
  h.storage.listHeldJobs = async () => [quality, provider, over24Hours];
  await Promise.all([quality, provider, over24Hours].map(item => h.ports.storage.saveJob(item)));
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 50 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  let draftCalls = 0;
  let writingInput;
  const writing = { async draftPost(input) {
    draftCalls += 1;
    writingInput = input;
    return { accepted: true, text: makePremiseAlignedPost(input) };
  } };
  const result = await runHeartbeat({
    runId: 'previous-day-held-post-bounded-recovery',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 4
  }, { ...h.ports, ideaRepository, ideaCards, writing, researchRepository: {
    async listResearchRecords() { return []; },
    async saveResearchRecord(record) { return record; }
  } });

  assert.equal(result.status, 'deferred', JSON.stringify(result));
  assert.equal(result.job.state, 'deferred', 'accepted but not visibly verified stays quarantined');
  assert.equal(result.job.reason, 'submission-accepted-verification-passed-readback-pending');
  assert.equal(result.resolution.retryable, false, 'an uncertain public outcome is never resent');
  assert.equal(result.job.id, provider.id, 'only the no-draft technical failure is eligible for recovery');
  assert.equal(draftCalls, 1, 'only one no-draft technical recovery is attempted in this heartbeat');
  assert.equal(writingInput.repairAttempt, 0, 'recovery starts a fresh first draft using the current Gemma prompt');
  assert.equal(writingInput.writingBrief.writingFeedbackRules.some(rule => rule.includes('A joke is optional, not a mandatory format.')), false,
    'a technical no-draft recovery does not inherit editorial feedback from a different candidate');
  assert.equal(result.job.priority, 2, 'previous-day recovery is below today’s due original posts in the work queue');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.heartbeatState.postCountByUtcDate['2026-12-16'], 5, 'recovery consumes the ordinary daily post allowance');
  assert.equal(h.storage.intents.length, 1, 'the original slot idempotency key creates only one public intent');
  assert.equal(h.storage.intents.some(intent => intent.id === provider.id), true, 'the technical recovery creates exactly one public intent');
  assert.equal(h.storage.intents.some(intent => intent.id === quality.id), false, 'the editorially rejected slot is never resubmitted');
  assert.equal(h.storage.jobs.some(job => job.id === quality.id && job.state === 'held' && job.reason === 'ai-post-writing-quality-rejected'), true,
    'the editorially rejected slot remains terminal');
  assert.equal(h.storage.jobs.some(job => job.id === provider.id && job.state === 'deferred' && job.payload.postSlotRecoveryAttemptCount === 1), true,
    'the technical no-draft slot receives one bounded recovery and remains readback-only');
  assert.equal(over24Hours.state, 'held', 'a previous-day slot older than 24 hours is never recovered');
});

test('an unreadable saved public intent is held safely instead of risking a duplicate public write', async () => {
  const now = '2026-12-18T02:00:00.000Z';
  const h = createHarness({ now });
  const candidate = job('unreadable-intent-comment', 'ordinary-comment', 2, now);
  let reads = 0;
  h.storage.getPublicActionIntent = async () => {
    reads += 1;
    throw new Error('temporary intent read failure');
  };

  const result = await runHeartbeat({
    runId: 'unreadable-intent-must-fail-closed',
    leaseMs: 60_000,
    jobs: [candidate],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.publicWrites, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.ok(reads >= 1, 'the durable intent check must be attempted');
});

test('a failed scheduled-post first pass is terminal and yields to a notification reply in the same wake', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-11T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['notification-reply-after-post-hold'] });
  const slot = createDailyPostSlots('2026-12-11')[0];
  const post = createJob({
    id: 'post-yield-to-notification',
    idempotencyKey: 'moltbook:post-yield-to-notification',
    priority: 1,
    reason: 'scheduled original post',
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now,
    createdAt: now
  });
  const notification = job('notification-reply-after-post-hold', 'notification-reply', 1, now);
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits: createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_766, emergencyReserve: 3_234 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  }) });
  const records = [];
  let postDraftCalls = 0;
  const writing = {
    async draftPost() {
      postDraftCalls += 1;
      return {
        accepted: false,
        reason: 'writing-quality-rejected',
        repairAttempts: 0,
        draftDiagnostics: { reasons: ['post ending is incomplete or unpunctuated'] },
        responseDiagnostics: {
          failureClass: 'content-candidate',
          responseShape: 'text',
          completionState: 'complete',
          textCharacters: 110
        }
      };
    }
  };
  await Promise.all([post, notification].map(item => h.ports.storage.saveJob(item)));
  const ports = {
    ...h.ports,
    storage: { ...h.ports.storage, ...durableSubmissionMarkerFixture() },
    firstPassOnly: true,
    ideaRepository,
    ideaCards,
    writing,
    researchRepository: {
      async listResearchRecords() { return records; },
      async saveResearchRecord(record) { records.push(record); return record; }
    }
  };
  const first = await runHeartbeat({
    runId: 'post-yield-first',
    leaseMs: 60_000,
    jobs: [post, notification],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  assert.equal(first.status, 'held');
  assert.equal(first.job.id, post.id);
  assert.equal(first.job.reason, 'ai-post-writing-quality-rejected');
  assert.equal(first.job.nextAttemptAt, null);
  assert.equal(postDraftCalls, 1);

  const second = await runHeartbeat({
    runId: 'post-yield-second',
    leaseMs: 60_000,
    jobs: [first.job, notification],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  assert.equal(second.job.id, notification.id);
  assert.equal(postDraftCalls, 1, 'the rejected post is terminal and is not drafted again');
  assert.equal(h.platform.writes.some(action => action.id === notification.id), true);
  assert.equal(h.platform.writes.some(action => action.id === post.id), false);
});

test('parent comment-reply temporary hold remains separate from the shared daily cap', async () => {
  const { setTemporaryBudgetHold } = await import('../../src/domain/resource-ledger.js');
  const now = '2026-12-19T20:15:00.000Z';
  const retryAt = '2026-12-19T20:30:00.000Z';
  const h = createHarness({ now });
  setTemporaryBudgetHold(h.ledger, 'commentReplyAttempts', retryAt, 'parent-storage-contention');
  h.ports.storage.getBudgetSnapshot = async bucket => bucket === 'commentReplyAttempts'
    ? {
      status: 'temporarily-held', reason: 'parent-storage-contention', retryAt,
      used: 0, pending: 0, uncertain: 0, committed: 0,
      dailyLimit: 50, workingLimit: 50, remaining: 50
    }
    : {
      status: 'available', used: 0, pending: 0, uncertain: 0, committed: 0,
      dailyLimit: 50, workingLimit: 50, remaining: 50
    };
  h.ports.storage.getCommunityActionBudgetSnapshot = async () => ({
    status: 'available', available: true,
    buckets: {
      ordinary_comment: {
        used: 0, pending: 0, uncertain: 0, committed: 0,
        dailyLimit: 50, workingLimit: 50, remaining: 55
      }
    }
  });

  const notification = job('notification-under-parent-temporary-hold', 'notification-reply', 3, now);
  const result = await runHeartbeat({
    runId: 'parent-comment-budget-temporary-hold',
    logicalHeartbeatId: 'parent-comment-budget-temporary-hold-hb',
    leaseMs: 60_000,
    jobs: [notification],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.job.state, 'deferred');
  assert.equal(result.job.reason, 'resource-temporarily-held');
  assert.deepEqual(result.resourceBudgetDiagnostics.limitingBuckets, ['commentReplyAttempts']);
  assert.equal(result.resourceBudgetDiagnostics.attributionStatus, 'identified');
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.status, 'temporarily-held');
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.parentStatus, 'temporarily-held');
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.parentReason, 'parent-storage-contention');
  assert.equal(result.resourceBudgetDiagnostics.sharedBudget.parentRetryAt, retryAt);
  assert.equal(result.resourceBudgetDiagnostics.resetAt, retryAt);
  assert.equal(h.heartbeatState.notificationReplyDailyLimitHold, null,
    'the explicit clear marker must survive in memory for the durable Workflow handoff');

  // A later wake re-reads the shared parent budget. It must not reuse an old
  // shared snapshot as a notification-only hold.
  h.clock.set('2026-12-19T20:20:00.000Z');
  const laterNotification = job('notification-during-persisted-parent-hold', 'notification-reply', 3,
    h.clock.now(), h.clock.now());
  const later = await runHeartbeat({
    runId: 'parent-comment-budget-temporary-hold-next-wake',
    logicalHeartbeatId: 'parent-comment-budget-temporary-hold-next-wake-hb',
    leaseMs: 60_000,
    jobs: [laterNotification],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(later.job?.kind, 'notification-reply');
  assert.equal(later.job?.state, 'deferred');
  assert.equal(later.job?.reason, 'resource-temporarily-held');
  assert.equal(later.resourceBudgetDiagnostics.sharedBudget.parentStatus, 'temporarily-held');
  assert.equal(later.resourceBudgetDiagnostics.sharedBudget.parentReason, 'parent-storage-contention');
  assert.equal(later.resourceBudgetDiagnostics.resetAt, retryAt);
  assert.equal(later.notificationReplyBudgetHold, undefined,
    'the shared parent hold must not be relabelled as a notification-only sublimit hold');
  assert.equal(h.platform.writes.length, 0);
});



test('a shared comment budget snapshot is not attached to an unrelated original-post result', async () => {
  const now = '2026-12-20T22:45:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-after-comment-cap'] });
  const post = job('post-after-comment-cap', 'post', 1, now, now);
  const staleDiscussionBudget = {
    scope: 'rusty-internal-daily-action-budget',
    resourceClass: 'application-policy',
    actionKind: 'thread-participation',
    reservationBucket: 'joinedDiscussionComments',
    parentBucket: 'commentReplyAttempts',
    reservationReason: 'shared-comment-reply-daily-limit',
    limitingBuckets: ['commentReplyAttempts'],
    attributionStatus: 'identified',
    actionBudget: null,
    sharedBudget: {
      status: 'exhausted',
      committed: 55,
      sharedLedgerCommitted: 30,
      joinedDiscussionCommitted: 25,
      dailyLimit: 50,
      remaining: 0
    }
  };

  const ports = {
    ...h.ports,
    storage: { ...h.ports.storage, ...durableSubmissionMarkerFixture() }
  };
  const result = await runHeartbeat({
    runId: 'stale-discussion-budget-must-not-cross-to-post',
    leaseMs: 60_000,
    jobs: [post],
    heartbeatState: h.heartbeatState,
    resourceBudgetDiagnostics: staleDiscussionBudget,
    utcDateCount: 0
  }, ports);

  assert.equal(result.status, 'processed');
  assert.equal(result.job.kind, 'post');
  assert.equal(result.resourceBudgetDiagnostics, undefined,
    'a thread-participation budget snapshot must not be reported as the post action budget');
  assert.equal(h.platform.writes.length, 1);
});


test('completed uncertain joined-discussion jobs are reconciled by public readback only', async () => {
  const now = '2026-12-20T22:30:00.000Z';
  const h = createHarness({ now });
  const id = 'completed-uncertain-thread';
  const idempotencyKey = 'moltbook:' + id;
  const communityReservationKey = 'community-reservation:' + id;
  const payload = {
    threadId: 'thread-24',
    commentText: 'The exact comment already submitted; only public visibility needs checking.',
    communityReservationKey,
    threadTitle: 'A useful discussion',
    threadAuthorId: 'author-24',
    threadAuthorName: 'Author Twenty Four',
    threadUrl: 'https://www.moltbook.com/post/thread-24',
    submolt: 'general',
    budgetClass: 'ordinary-comment'
  };
  const intentPayload = { ...payload };
  delete intentPayload.communityReservationKey;
  const intent = createPublicActionIntent({
    id, idempotencyKey, kind: 'thread-participation',
    sourceId: 'thread-24', payload: intentPayload, createdAt: now
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: id,
    idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    submissionEvidence: { remoteId: 'remote-thread-comment', submittedAt: now },
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
  });
  const reservation = {
    idempotencyKey: communityReservationKey,
    actionType: 'thread-participation',
    status: 'pending',
    amount: 1
  };
  let readbacks = 0;
  let submissions = 0;
  let settlements = 0;
  const researchRecords = [];
  h.storage.getCommunityActionReservation = async key =>
    key === communityReservationKey ? reservation : null;
  h.storage.listPublicActionStatesForJobs = async ids => ids.map(jobId => ({
    jobId,
    intent: jobId === id ? intent : null,
    outcome: jobId === id ? h.storage.outcomes.find(item => item.actionId === jobId) ?? null : null
  }));
  h.storage.listOpenJobs = async () => [completed];
  h.storage.reserveCommunityAction = async () => ({ ok: true, reservation, reused: true });
  h.storage.markCommunityActionUncertain = async () => true;
  h.storage.settleCommunityAction = async () => { settlements += 1; return true; };
  h.storage.releaseCommunityAction = async () => true;
  h.storage.saveResearchRecord = async record => { researchRecords.push(record); return true; };
  h.ports.communityActions = {
    async submit() {
      submissions += 1;
      throw new Error('readback recovery must never resubmit the public comment');
    },
    async readback(savedIntent, submission, options) {
      readbacks += 1;
      assert.equal(savedIntent.id, id);
      assert.equal(submission.remoteId, 'remote-thread-comment');
      assert.equal(options.recovery, true);
      return {
        available: true,
        authoritative: true,
        visible: true,
        verified: true,
        verificationStatus: 'verified',
        remoteId: 'remote-thread-comment',
        threadListed: true,
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', commentId: 'remote-thread-comment',
          found: true, verified: true
        }
      };
    }
  };
  const completed = createJob({
    id, idempotencyKey, priority: 2, state: 'completed',
    reason: 'public-readback-outcome-save-not-confirmed',
    kind: 'thread-participation', sourceId: 'thread-24',
    createdAt: now, scheduledAt: now, payload
  });
  const jobs = [completed];
  h.storage.listOpenJobs = async () => jobs;

  const result = await runHeartbeat({
    runId: 'completed-uncertain-thread-readback-only',
    logicalHeartbeatId: 'completed-uncertain-thread-readback-only-id',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(readbacks, 1, 'the completed uncertain action must enter the recovery lane');
  assert.equal(submissions, 0, 'recovery must never send a second public comment');
  assert.equal(settlements, 1, 'authoritative public visibility settles the reservation');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackRecoveries.length, 1);
  assert.equal(result.readbackRecoveries[0].jobId, id);
  assert.equal(result.readbackRecoveries[0].publicReadback, 'visible');
  assert.equal(result.readbackRecoveries[0].publicWrites, 0);
  assert.equal(jobs[0].state, 'completed');
  assert.equal(researchRecords.length, 1, 'the confirmed joined conversation is persisted once');
});


test('public action outcome persistence is an independent replayable storage work unit', async () => {
  const writes = [];
  let currentOutcome = null;
  const storage = {
    async getPublicOutcome() { return currentOutcome; },
    async recordOutcome(value) {
      writes.push(value);
      currentOutcome = value;
      return value;
    }
  };
  const intent = {
    id: 'workflow-outcome-1',
    idempotencyKey: 'moltbook:workflow-outcome-1',
    kind: 'notification-reply',
    sourceId: 'post-1',
    payload: { postId: 'post-1', text: 'A reply.' }
  };
  const result = await engine.persistPublicActionOutcomeWorkUnit({
    storage,
    intent,
    transportOutcome: 'accepted',
    submissionResult: {
      accepted: true,
      status: 201,
      remoteId: 'remote-1',
      submittedAt: '2026-12-22T00:30:00.000Z',
      verificationStatus: 'verified',
      verified: true,
      verificationReason: '  exact badge confirmed  ',
      verificationAttemptCount: 2
    },
    readback: {
      publicReadback: 'visible',
      publicMetrics: { likes: 3 },
      publicReadbackEvidence: { available: true, visible: true, verificationStatus: 'verified' }
    },
    resolution: { state: 'visible', retryable: false, reason: 'verified-public-result' },
    reservation: { id: 'usage-public-1' }
  });
  assert.deepEqual(result, {
    saved: true, reused: false, actionId: intent.id, resolutionState: 'visible'
  });
  assert.equal(writes.length, 1);
  assert.equal(writes[0].submissionEvidence.usageReservationId, 'usage-public-1');
  assert.equal(writes[0].submissionEvidence.remoteId, 'remote-1');
  assert.equal(writes[0].submissionEvidence.verificationReason, 'exact badge confirmed');
  assert.equal(writes[0].publicReadback, 'visible');
  const replay = await engine.persistPublicActionOutcomeWorkUnit({
    storage,
    intent,
    transportOutcome: 'accepted',
    submissionResult: {
      accepted: true, status: 201, remoteId: 'remote-1',
      submittedAt: '2026-12-22T00:30:00.000Z',
      verificationStatus: 'verified', verified: true,
      verificationReason: '  exact badge confirmed  ',
      verificationAttemptCount: 2
    },
    readback: {
      publicReadback: 'visible',
      publicMetrics: { likes: 3 },
      publicReadbackEvidence: { available: true, visible: true, verificationStatus: 'verified' }
    },
    resolution: { state: 'visible', retryable: false, reason: 'verified-public-result' },
    reservation: { id: 'usage-public-1' }
  });
  assert.equal(replay.reused, true);
  assert.equal(writes.length, 1, 'a replay after the D1 write must not append duplicate outcome history');
});

test('public action usage settlement preserves visible, not-visible and uncertain accounting', async () => {
  const calls = [];
  const storage = {
    async settleUsage(id, actual, options) { calls.push({ type: 'settle', id, actual, options }); },
    async markUsageUncertain(id) { calls.push({ type: 'uncertain', id }); }
  };
  const reservation = { id: 'usage-public-2' };
  const visible = await engine.settlePublicActionUsageWorkUnit({
    storage, reservation, publicReadback: 'visible-unverified',
    resolution: { state: 'uncertain', retryable: false }
  });
  const absent = await engine.settlePublicActionUsageWorkUnit({
    storage, reservation, publicReadback: 'not-visible',
    resolution: { state: 'not-visible', retryable: true }
  });
  const uncertain = await engine.settlePublicActionUsageWorkUnit({
    storage, reservation, publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false }
  });
  const notRequired = await engine.settlePublicActionUsageWorkUnit({
    storage, publicReadback: 'not-visible',
    resolution: { state: 'not-visible' }
  });
  assert.equal(visible.status, 'settled-visible');
  assert.equal(absent.status, 'settled-not-visible');
  assert.equal(uncertain.status, 'uncertain');
  assert.equal(notRequired.status, 'not-required');
  assert.deepEqual(calls, [
    { type: 'settle', id: reservation.id, actual: 1, options: { usageSource: 'measured' } },
    { type: 'settle', id: reservation.id, actual: 0, options: undefined },
    { type: 'uncertain', id: reservation.id }
  ]);
});


test('readback recovery reuses the saved submission receipt and settles its original usage reservation', async () => {
  const now = '2026-12-22T00:45:00.000Z';
  const h = createHarness({ now });
  const candidate = job('marker-recovery-job', 'notification-reply', 3, now);
  const intent = {
    id: 'marker-recovery-action',
    idempotencyKey: 'moltbook:marker-recovery-action',
    state: 'intent-saved',
    kind: 'notification-reply',
    sourceId: 'post-marker-recovery',
    payload: {
      postId: 'post-marker-recovery',
      parentCommentId: 'parent-marker-recovery',
      text: 'A saved public reply.'
    }
  };
  const reserved = reserveUsage(h.ledger, 'notificationReplies', 1, candidate.id, now);
  assert.equal(reserved.ok, true);
  let readbackSubmission = null;
  let completedMarker = null;
  h.storage.getPublicActionSubmission = async actionId => {
    assert.equal(actionId, intent.id);
    return {
      actionId,
      state: 'receipt-saved',
      usageReservationId: reserved.reservation.id,
      receipt: {
        transportOutcome: 'accepted',
        submissionResult: {
          accepted: true,
          status: 201,
          remoteId: 'remote-marker-recovery',
          verificationStatus: 'verified',
          verified: true
        }
      }
    };
  };
  h.storage.completePublicActionSubmissionReadback = async (actionId, resolution) => {
    completedMarker = { actionId, resolution };
    return { status: 'completed' };
  };
  h.platform.readPublic = async (actionId, savedIntent, submission) => {
    assert.equal(actionId, intent.id);
    assert.equal(savedIntent, intent);
    readbackSubmission = submission;
    return {
      available: true,
      visible: true,
      verified: true,
      verificationStatus: 'verified',
      remoteId: 'remote-marker-recovery',
      threadListed: true,
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', commentId: 'remote-marker-recovery',
        found: true, verified: true
      }
    };
  };

  const result = await engine.reconcileUncertainPublicAction({
    jobs: [candidate],
    heartbeatState: h.heartbeatState,
    logicalHeartbeatId: 'heartbeat-marker-recovery'
  }, h.ports, candidate, intent, {
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'unknown-before-recovery',
    publicReadback: 'unavailable',
    submissionEvidence: null,
    resolution: { state: 'uncertain', retryable: false }
  }, now, Date.parse(now));

  assert.equal(readbackSubmission.remoteId, 'remote-marker-recovery');
  assert.equal(result.transportOutcome, 'accepted');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.readbackOnlyRecovery, true);
  assert.deepEqual(completedMarker, {
    actionId: intent.id,
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  assert.equal(h.storage.outcomes.length, 1);
  assert.equal(h.storage.outcomes[0].submissionEvidence.usageReservationId, reserved.reservation.id);
  const budget = await h.storage.getBudgetSnapshot('notificationReplies', now);
  assert.equal(budget.committed, 1);
});


test('definitive not-sent public submission recovery finalises locally without another GET or POST', async () => {
  const now = '2026-12-22T00:45:00.000Z';
  const actionJob = createJob({
    id: 'not-sent-marker-recovery',
    idempotencyKey: 'moltbook:not-sent-marker-recovery',
    priority: 1,
    state: 'running',
    reason: 'public submission marker started',
    kind: 'notification-reply',
    sourceId: 'post-not-sent',
    payload: { postId: 'post-not-sent', parentCommentId: 'parent-not-sent', text: 'A reply.' },
    createdAt: now,
    scheduledAt: now
  });
  const intent = createPublicActionIntent({
    id: actionJob.id,
    idempotencyKey: actionJob.idempotencyKey,
    kind: actionJob.kind,
    sourceId: actionJob.sourceId,
    payload: actionJob.payload,
    createdAt: now
  });
  const marker = {
    actionId: intent.id,
    jobId: actionJob.id,
    idempotencyKey: intent.idempotencyKey,
    state: 'receipt-saved',
    startedAt: now,
    receipt: {
      transportOutcome: 'not-sent',
      submissionResult: { notSent: true, reason: 'network-request-not-started' }
    },
    usageReservationId: null
  };
  let savedOutcome = null;
  let savedJob = actionJob;
  const events = [];
  const storage = {
    async getPublicActionSubmission(id) {
      assert.equal(id, intent.id);
      return marker;
    },
    async getPublicOutcome() { return savedOutcome; },
    async recordOutcome(outcome) {
      events.push('record-outcome');
      savedOutcome = outcome;
      return true;
    },
    async completePublicActionSubmissionReadback(id, resolution) {
      events.push(['complete-marker', id, resolution.state]);
      return { status: 'completed' };
    },
    async updateJob(updated) {
      savedJob = updated;
      events.push(['update-job', updated.state, updated.reason]);
      return true;
    }
  };
  const ports = {
    storage,
    clock: { now: () => now },
    platform: {
      async readPublic() { events.push('GET'); throw new Error('a not-sent receipt must not trigger readback'); },
      async submit() { events.push('POST'); throw new Error('recovery must never resubmit'); }
    }
  };
  const input = {
    jobs: [actionJob],
    heartbeatState: { activeRun: { runId: 'heartbeat-not-sent' }, lastPublicWriteAt: null },
    logicalHeartbeatId: 'heartbeat-not-sent'
  };
  const previousOutcome = {
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'not-sent',
    publicReadback: 'unavailable',
    publicReadbackEvidence: { available: false, visible: false },
    submissionEvidence: null,
    resolution: { state: 'uncertain', retryable: false, reason: 'submission-marker-pending' }
  };

  const result = await engine.reconcileUncertainPublicAction(
    input, ports, actionJob, intent, previousOutcome, now, Date.parse(now)
  );

  assert.equal(result.status, 'processed');
  assert.equal(result.resolution.state, 'not-visible');
  assert.equal(result.resolution.retryable, true);
  assert.equal(result.publicReadback, 'not-visible');
  assert.equal(savedOutcome.transportOutcome, 'not-sent');
  assert.equal(savedOutcome.publicReadback, 'not-visible');
  assert.equal(savedJob.state, 'held');
  assert.equal(savedJob.reason, 'public-action-not-sent-requires-new-intent');
  assert.deepEqual(events, [
    'record-outcome',
    ['update-job', 'held', 'public-action-not-sent-requires-new-intent'],
    ['complete-marker', intent.id, 'not-visible']
  ]);
});


test('definitive non-accepted submission receipts finalise without a recovery GET or another POST', async () => {
  for (const scenario of [
    { transportOutcome: 'not-sent', expectedReason: 'public-action-not-sent-requires-new-intent', retryable: true },
    { transportOutcome: 'rejected', expectedReason: 'platform-rejected', retryable: false },
    { transportOutcome: 'disabled', expectedReason: 'public-actions-disabled', retryable: false }
  ]) {
    const now = '2026-12-22T01:15:00.000Z';
    const h = createHarness({ now });
    const candidate = job(`definitive-${scenario.transportOutcome}`, 'notification-reply', 2, now);
    const intent = {
      id: `intent-${scenario.transportOutcome}`,
      idempotencyKey: `moltbook:intent-${scenario.transportOutcome}`,
      state: 'intent-saved',
      kind: 'notification-reply',
      sourceId: 'post-definitive-result',
      payload: { postId: 'post-definitive-result', text: 'A reply.' }
    };
    const reserved = reserveUsage(h.ledger, 'notificationReplies', 1, candidate.id, now);
    assert.equal(reserved.ok, true);
    let readbacks = 0;
    h.platform.readPublic = async () => {
      readbacks += 1;
      throw new Error('a definitive no-result receipt must not trigger a GET');
    };

    const result = await engine.reconcileUncertainPublicAction({
      jobs: [candidate],
      heartbeatState: h.heartbeatState,
      logicalHeartbeatId: `heartbeat-${scenario.transportOutcome}`
    }, h.ports, candidate, intent, {
      actionId: intent.id,
      idempotencyKey: intent.idempotencyKey,
      transportOutcome: scenario.transportOutcome,
      publicReadback: 'unavailable',
      submissionEvidence: { usageReservationId: reserved.reservation.id },
      resolution: { state: 'uncertain', retryable: false }
    }, now, Date.parse(now));

    assert.equal(result.readbackOnlyRecovery, true);
    assert.equal(result.publicReadback, 'not-visible');
    assert.deepEqual(result.resolution, {
      state: 'not-visible',
      retryable: scenario.retryable,
      reason: scenario.transportOutcome === 'not-sent'
        ? 'submission-not-sent'
        : scenario.transportOutcome === 'rejected' ? 'platform-rejected' : 'public-actions-disabled'
    });
    assert.equal(result.job.state, 'held');
    assert.equal(result.job.reason, scenario.expectedReason);
    assert.equal(result.publicWrites, 0);
    assert.equal(readbacks, 0);
    assert.equal(h.platform.writes.length, 0);
    const budget = await h.ports.storage.getBudgetSnapshot('notificationReplies', now);
    assert.equal(budget.pending, 0);
    assert.equal(budget.used, 0);
  }
});


test('normal confirmed not-sent submission is held for a fresh intent instead of retrying a closed marker', async () => {
  const now = '2026-12-10T20:30:00.000Z';
  const h = createHarness({ now });
  let readbackCalls = 0;
  h.ports.platform.submit = async () => {
    const error = new Error('request was not started');
    error.code = 'NETWORK_NOT_STARTED';
    error.notSent = true;
    throw error;
  };
  h.ports.platform.readPublic = async () => {
    readbackCalls += 1;
    throw new Error('confirmed no-send must not perform a GET');
  };
  const jobs = [job('post-not-sent-normal', 'post', 1, now, now)];
  const ports = {
    ...h.ports,
    storage: { ...h.ports.storage, ...durableSubmissionMarkerFixture() }
  };
  const result = await runHeartbeat({
    runId: 'run-public-action-not-sent',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  assert.equal(result.transportOutcome, 'not-sent');
  assert.deepEqual(result.resolution, {
    state: 'not-visible',
    retryable: true,
    reason: 'submission-not-sent'
  });
  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'public-action-not-sent-requires-new-intent');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.heartbeatState.lastPublicWriteAt, null);
  assert.deepEqual(h.heartbeatState.postCountByUtcDate, {});
});


test('heartbeat can safely close a deferred lease as partial when the Workflow research phase was not checkpointed', async () => {
  const now = '2026-12-11T03:45:00.000Z';
  const h = createHarness({ now });
  const input = {
    runId: 'held-deferred-research-phase',
    scheduledSlot: now,
    leaseMs: 60_000,
    deferResearchToCoordinator: true,
    jobs: [],
    heartbeatState: h.heartbeatState
  };
  const pending = await runHeartbeat(input, h.ports);
  assert.equal(pending.status, 'research-pending');
  const safeHold = Object.freeze({
    ...pending.pendingHeartbeatCompletion,
    finalStatus: 'partial',
    completionReason: 'workflow-research-phase-not-checkpointed',
    deadlineReached: false
  });
  const completed = await engine.completeHeartbeatAfterResearch({
    runId: input.runId,
    heartbeatState: h.heartbeatState,
    pendingHeartbeatCompletion: safeHold,
    researchPhaseInvokedThisStep: false,
    researchPhaseSkippedThisStep: true,
    researchPhaseSkipReason: 'workflow-research-phase-not-checkpointed'
  }, h.ports, { pendingHeartbeatCompletion: safeHold });
  assert.equal(completed.status, 'partial');
  assert.equal(h.heartbeatState.activeRun, null, 'the safe hold releases the lease rather than stranding the next natural heartbeat');
  assert.equal(h.heartbeatState.lastRun?.status, 'partial');
  assert.equal(h.heartbeatState.lastRun?.reason, 'workflow-research-phase-not-checkpointed');
});


test('same-heartbeat Workflow continuations scope profile and inbox diagnostics by durable work unit', async () => {
  const now = '2026-12-27T00:16:00.000Z';
  const scheduledAt = '2026-12-27T00:15:00.000Z';
  const h = createHarness({ now });
  const runId = 'same-heartbeat-diagnostic-scope';
  const lease = {
    runId,
    startedAt: now,
    leaseExpiresAt: '2026-12-27T00:46:00.000Z'
  };
  const heartbeatState = {
    ...h.heartbeatState,
    activeRun: lease,
    recoveryAlarm: lease.leaseExpiresAt
  };
  const savedEvents = new Map();
  h.storage.recordHeartbeatEvent = async event => {
    const existing = savedEvents.get(event.id);
    if (existing && JSON.stringify(existing) !== JSON.stringify(event)) {
      throw new Error('heartbeat event ID conflict');
    }
    savedEvents.set(event.id, structuredClone(event));
    return { saved: true, duplicate: Boolean(existing) };
  };
  const profileCheckSummary = {
    available: true,
    profileName: 'rustybollocks',
    checkedAt: now
  };
  const notificationSyncSummary = {
    available: true,
    wakeSlot: scheduledAt,
    notificationInboxReadFailed: true,
    durableBacklogAvailable: true,
    notificationPagesRead: 1,
    notificationPagesRemaining: false,
    postsRemainingInPage: false,
    commentPagesRemaining: false,
    errorCode: 'FORBIDDEN',
    errorStatus: 403,
    failureCategory: 'forbidden',
    errorEndpoint: '/api/v1/notifications',
    platformError: 'forbidden'
  };
  const baseInput = {
    runId,
    logicalHeartbeatId: runId,
    scheduledSlot: scheduledAt,
    scheduledTime: Date.parse(scheduledAt),
    wakeSlot: scheduledAt,
    leaseMs: 30 * 60_000,
    jobs: [],
    heartbeatState,
    isContinuation: true,
    leaseContinuation: lease,
    profileCheckSummary,
    notificationSyncSummary,
    deferResearchToCoordinator: true
  };

  await runHeartbeat({
    ...baseInput,
    eventScopeId: 'next-due'
  }, h.ports);

  h.clock.advanceBy(1000);
  await runHeartbeat({
    ...baseInput,
    heartbeatState: structuredClone(heartbeatState),
    eventScopeId: 'next-due:continuation:32'
  }, h.ports);

  const events = [...savedEvents.values()];
  const profileEvents = events.filter(event => event.type === 'profile-check-completed');
  const inboxEvents = events.filter(event => event.type === 'notification-inbox-unavailable');
  assert.equal(profileEvents.length, 2);
  assert.equal(inboxEvents.length, 2);
  assert.equal(new Set(profileEvents.map(event => event.id)).size, 2);
  assert.equal(new Set(inboxEvents.map(event => event.id)).size, 2);
  assert.ok(profileEvents.some(event => event.id === runId + ':next-due:profile-check'));
  assert.ok(profileEvents.some(event => event.id === runId + ':next-due:continuation:32:profile-check'));
  assert.ok(inboxEvents.some(event => event.id === runId + ':next-due:notification-inbox-unavailable'));
  assert.ok(inboxEvents.some(event => event.id === runId + ':next-due:continuation:32:notification-inbox-unavailable'));
});


test('readback-deferred heartbeat completion finalises as partial and releases only its matching active lease', async () => {
  const now = '2026-12-27T06:16:40.000Z';
  const h = createHarness({ now });
  const runId = 'rusty-online-20261227061500000';
  h.heartbeatState.activeRun = {
    runId,
    startedAt: '2026-12-27T06:15:00.000Z',
    leaseExpiresAt: '2026-12-27T06:46:07.000Z'
  };
  const pendingHeartbeatCompletion = Object.freeze({
    finishedAt: now,
    finalStatus: 'partial',
    completionReason: 'public-submit-deferred-for-immediate-readback-reserve',
    deadlineReached: false
  });

  const completed = await engine.completeHeartbeatAfterResearch({
    runId,
    heartbeatState: h.heartbeatState,
    pendingHeartbeatCompletion,
    researchPhaseInvokedThisStep: true,
    researchPhaseSkippedThisStep: false
  }, h.ports, { pendingHeartbeatCompletion });

  assert.equal(completed.status, 'partial');
  assert.equal(h.heartbeatState.activeRun, null,
    'the matching lease must be finalised instead of lingering until its expiry');
  assert.equal(h.heartbeatState.lastRun?.runId, runId);
  assert.equal(h.heartbeatState.lastRun?.status, 'partial');
  assert.equal(h.heartbeatState.lastRun?.reason,
    'public-submit-deferred-for-immediate-readback-reserve');
});
test('legacy public submission cannot reach transport when the D1 handoff fence rejects preparation', async () => {
  const events = [];
  const result = await assert.rejects(() => engine.submitPublicActionWorkUnit({
    platform: {
      async submit() {
        events.push('transport');
        return { accepted: true, status: 201 };
      }
    },
    intent: {
      id: 'fenced-legacy-public-action',
      idempotencyKey: 'moltbook:fenced-legacy-public-action',
      kind: 'post',
      sourceId: 'slot-fenced',
      payload: { text: 'This must remain unsent after the handoff fence.' }
    },
    storage: {
      async savePublicActionPreparation() {
        events.push('prepare');
        throw new Error('rusty-public-action-authority-fenced');
      },
      async beginPublicActionSubmission() {
        events.push('begin');
        return { status: 'started' };
      },
      async savePublicActionSubmissionReceipt() {
        events.push('receipt');
        return true;
      }
    },
    nowProvider: () => '2027-01-01T23:00:00.000Z'
  }), /rusty-public-action-authority-fenced/u);

  assert.equal(result, undefined);
  assert.deepEqual(events, ['prepare']);
  assert.equal(events.includes('begin'), false);
  assert.equal(events.includes('transport'), false);
  assert.equal(events.includes('receipt'), false);
});

test('canonical Rusty heartbeat IDs are persisted on both preparation and start markers', async () => {
  const events = [];
  const heartbeatId = 'rusty-online-20261222233000000';
  const intent = {
    id: 'canonical-heartbeat-public-action',
    idempotencyKey: 'moltbook:canonical-heartbeat-public-action',
    kind: 'ordinary-comment',
    sourceId: 'post-canonical',
    payload: { postId: 'post-canonical', text: 'A canonical heartbeat-attributed comment.' }
  };
  const storage = {
    async savePublicActionPreparation(actionId, preparedAt, reservationId, attemptHeartbeatId) {
      events.push(['prepare', actionId, reservationId, attemptHeartbeatId]);
      return { status: 'prepared' };
    },
    async beginPublicActionSubmission(actionId, startedAt, reservationId, attemptHeartbeatId) {
      events.push(['begin', actionId, reservationId, attemptHeartbeatId]);
      return { status: 'started', submission: { actionId, state: 'started', startedAt } };
    },
    async savePublicActionSubmissionReceipt() { return true; }
  };
  const platform = {
    async readSourcePost(postId) { return { available: true, postId, contentLength: 20 }; },
    async submit() { return { accepted: true, status: 201, remoteId: 'canonical-remote-comment' }; }
  };

  await engine.submitPublicActionWorkUnit({
    platform, intent, storage, reservation: { id: 'canonical-comment-reservation' },
    heartbeatId, nowProvider: () => '2026-12-22T23:30:00.000Z'
  });

  assert.deepEqual(events, [
    ['prepare', intent.id, 'canonical-comment-reservation', heartbeatId],
    ['begin', intent.id, 'canonical-comment-reservation', heartbeatId]
  ]);
});

