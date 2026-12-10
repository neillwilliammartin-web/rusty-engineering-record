import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { createD1HeartbeatRepository, assertD1HeartbeatRepository } from '../../src/persistence/d1-heartbeat-repository.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { createJob } from '../../src/domain/jobs.js';

function sqliteD1() {
  const database = new DatabaseSync(':memory:');
  for (const file of [
    'migrations/0001_research_history.sql',
    'migrations/0002_community_action_budgets.sql',
    'migrations/0003_persistent_heartbeat_runtime.sql',
    'migrations/0004_ai_usage_source.sql'
  ]) database.exec(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
  return {
    database,
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() { return database.prepare(sql).get(...values) ?? null; },
        async all() { return { results: database.prepare(sql).all(...values) }; },
        async run() {
          const result = database.prepare(sql).run(...values);
          return { meta: { changes: Number(result.changes) } };
        }
      };
    }
  };
}
function fixture() {
  const db = sqliteD1();
  let current = '2026-12-07T12:00:00.000Z';
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
  const repository = createD1HeartbeatRepository(db, { limits, clock: () => current });
  return { ...db, repository: assertD1HeartbeatRepository(repository), limits, setNow(value) { current = value; } };
}
function job(id, kind = 'ordinary-comment', priority = 2) {
  return createJob({
    id, idempotencyKey: `key-${id}`, priority, reason: `reason ${id}`, kind,
    sourceId: id, payload: { text: `hello ${id}` },
    createdAt: '2026-12-07T11:00:00.000Z',
    scheduledAt: '2026-12-07T11:00:00.000Z'
  });
}

test('notification scan cursor survives repository recreation and advances atomically', async () => {
  const state = fixture();
  await state.repository.setNotificationScanCursor('post-1');
  const recreated = createD1HeartbeatRepository(state, {
    limits: state.limits,
    clock: () => '2026-12-07T12:05:00.000Z'
  });
  assert.deepEqual(await recreated.getNotificationScanCursor(), {
    postId: 'post-1', updatedAt: '2026-12-07T12:00:00.000Z'
  });
  await recreated.setNotificationScanCursor('post-2');
  assert.deepEqual(await state.repository.getNotificationScanCursor(), {
    postId: 'post-2', updatedAt: '2026-12-07T12:05:00.000Z'
  });
});

test('batched D1 budget snapshots match every individual resource snapshot', async () => {
  const { repository, limits } = fixture();
  const now = '2026-12-07T12:00:00.000Z';
  const ai = await repository.reserveUsage('aiNeurons', 100, 'snapshot-test-ai', now);
  assert.equal(ai.ok, true);
  await repository.settleUsage(ai.reservation.id, 75, { usageSource: 'measured' });
  const replies = await repository.reserveUsage('notificationReplies', 3, 'snapshot-test-replies', now);
  assert.equal(replies.ok, true);

  const batched = await repository.getBudgetSnapshots(now);
  for (const bucket of Object.keys(limits)) {
    assert.deepEqual(batched[bucket], await repository.getBudgetSnapshot(bucket, now), bucket);
  }
  assert.equal(batched.aiNeurons.used, 75);
  assert.equal(batched.notificationReplies.pending, 3);
  assert.equal(batched.commentReplyAttempts.pending, 3);
});

test('D1 batch notification lookup returns matching persisted inbox records', async () => {
  const { repository } = fixture();
  await repository.saveNotification({
    id: 'notification-a', receivedAt: '2026-12-07T12:00:00.000Z',
    source: 'moltbook-post-comment', postId: 'post-1', commentId: 'comment-a',
    authorName: 'OtherAgent', content: 'A comment.'
  });
  await repository.saveNotification({
    id: 'notification-b', receivedAt: '2026-12-07T12:01:00.000Z',
    source: 'moltbook-post-comment', postId: 'post-1', commentId: 'comment-b',
    authorName: 'OtherAgent', content: 'Another comment.'
  });
  const found = await repository.getNotificationsByIds(['notification-b', 'missing', 'notification-a']);
  assert.deepEqual(found.map(item => item.id).sort(), ['notification-a', 'notification-b']);
  assert.deepEqual(await repository.getNotificationsByIds([]), []);
});

test('D1 batch heartbeat events save atomically and verify exact readback', async () => {
  const { repository } = fixture();
  const events = [
    { id: 'batch-event-1', heartbeatId: 'batch-heartbeat', at: '2026-12-07T12:00:00.000Z',
      type: 'notification-seen', description: 'First notification.', details: { notificationId: 'n-1' } },
    { id: 'batch-event-2', heartbeatId: 'batch-heartbeat', at: '2026-12-07T12:00:01.000Z',
      type: 'research-warning', description: 'Second event.', details: { warning: true } }
  ];
  const first = await repository.recordHeartbeatEvents(events);
  assert.equal(first.length, 2);
  assert.equal((await repository.listHeartbeatEvents('batch-heartbeat')).length, 2);
  const duplicate = await repository.recordHeartbeatEvents(events);
  assert.equal(duplicate.length, 2);
  await assert.rejects(
    repository.recordHeartbeatEvents([{ ...events[0], description: 'Conflicting payload.' }]),
    /batch save not confirmed/
  );
});

test('D1 heartbeat repository implements the full repository contract', () => {
  const { repository } = fixture();
  assertD1HeartbeatRepository(repository);
});

test('D1 batch job lookup returns only requested existing jobs without duplicates', async () => {
  const { repository } = fixture();
  await repository.saveJob(job('lookup-a'));
  await repository.saveJob(job('lookup-b'));
  const found = await repository.listJobsByIds(['lookup-b', 'missing', 'lookup-a', 'lookup-b']);
  assert.deepEqual(found.map(item => item.id).sort(), ['lookup-a', 'lookup-b']);
  assert.deepEqual(await repository.listJobsByIds([]), []);
});

test('recoverable held-job query excludes unrelated held notifications before parsing', async () => {
  const { repository } = fixture();
  const held = (id, kind, reason) => createJob({
    id, idempotencyKey: `key-${id}`, priority: 2, state: 'held', reason,
    nextAttemptAt: null, kind, sourceId: id, payload: { text: `held ${id}` },
    scheduledAt: '2026-12-07T11:00:00.000Z', createdAt: '2026-12-07T11:00:00.000Z'
  });
  await repository.saveJob(held('recover-follow', 'follow-agent', 'public-action-outcome-uncertain'));
  await repository.saveJob(held('recover-thread', 'thread-participation', 'conversation-record-save-not-confirmed'));
  await repository.saveJob(held('held-notification', 'notification-reply', 'notification-draft-content-rejected'));
  await repository.saveJob(held('held-comment', 'ordinary-comment', 'public-action-outcome-uncertain'));

  assert.deepEqual(
    (await repository.listRecoverableHeldJobs()).map(item => item.id).sort(),
    ['recover-follow', 'recover-thread']
  );
  assert.equal((await repository.listHeldJobs()).length, 4);
});

test('jobs survive repository recreation and due jobs retain priority order', async () => {
  const f = fixture();
  const later = job('job-later', 'ordinary-comment', 3);
  const urgent = job('job-urgent', 'notification-reply', 1);
  await f.repository.saveJob(later);
  await f.repository.saveJob(urgent);
  assert.deepEqual(await f.repository.listDueJobs('2026-12-07T12:00:00.000Z', 10), [urgent, later]);
  const reopened = createD1HeartbeatRepository(f, { limits: f.limits, clock: () => '2026-12-07T12:00:00.000Z' });
  assert.deepEqual(await reopened.getJob('job-urgent'), urgent);
});

test('job idempotency prevents a second conflicting job', async () => {
  const { repository } = fixture();
  const original = job('job-one');
  await repository.saveJob(original);
  await assert.rejects(repository.saveJob({ ...original, id: 'job-two', reason: 'different' }), /idempotency conflict/);
});

test('public action intents require a saved job and retry only after verified absence', async () => {
  const { repository } = fixture();
  const owner = job('post-job', 'post', 1);
  await repository.saveJob(owner);
  const intent = { id: 'action-1', idempotencyKey: 'action-key-1', actionType: 'post', content: 'hello' };
  await repository.savePublicActionIntent(intent, owner.id, 1);
  await assert.rejects(repository.savePublicActionIntent({ ...intent, id: 'action-2', idempotencyKey: 'action-key-2' }, owner.id, 2), /unresolved/);
  await repository.recordPublicOutcome('action-1', { resolution: { state: 'not-visible', retryable: true } });
  const retry = { ...intent, id: 'action-2', idempotencyKey: 'action-key-2' };
  assert.equal((await repository.savePublicActionIntent(retry, owner.id, 2)).attemptNumber, 2);
  assert.equal((await repository.getPublicOutcomeHistory('action-1')).length, 1);
});

test('public action history keeps the exact public item ID, link, verification and readback evidence', async () => {
  const { repository } = fixture();
  const owner = job('saved-public-post', 'post', 1);
  await repository.saveJob(owner);
  const intent = {
    id: 'public-post-action-1',
    idempotencyKey: 'public-post-idempotency-1',
    kind: 'post',
    sourceId: 'scheduled-slot-0900',
    payload: { text: 'A proper public post.', title: 'A proper title.', postId: 'unused-before-post' },
    createdAt: '2026-12-07T12:00:00.000Z',
    state: 'intent-saved'
  };
  await repository.savePublicActionIntent(intent, owner.id, 1);
  await repository.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true,
      visible: true,
      remoteId: 'moltbook-post-123',
      threadPostId: 'moltbook-post-123',
      publicUrl: 'https://www.moltbook.com/post/moltbook-post-123',
      verificationStatus: 'verified',
      evidence: 'public-post-id-content-author-time-and-verification-confirmed',
      readbackAt: '2026-12-07T12:00:05.000Z'
    },
    submissionEvidence: {
      status: 201,
      remoteId: 'moltbook-post-123',
      verificationRequired: true,
      verificationStatus: 'verified',
      verified: true
    },
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });

  const history = await repository.listPublicActionHistory(10);
  assert.equal(history.length, 1);
  assert.equal(history[0].actionId, intent.id);
  assert.equal(history[0].transportOutcome, 'accepted');
  assert.equal(history[0].resolutionState, 'visible');
  assert.equal(history[0].publicReadback.visible, true);
  assert.equal(history[0].publicReadback.remoteId, 'moltbook-post-123');
  assert.equal(history[0].publicReadback.publicUrl, 'https://www.moltbook.com/post/moltbook-post-123');
  assert.equal(history[0].publicReadback.verificationStatus, 'verified');
  assert.deepEqual(history[0].publicReadback.evidence, ['public-post-id-content-author-time-and-verification-confirmed']);
  assert.equal(history[0].submissionEvidence.status, 201);
  assert.equal(history[0].submissionEvidence.verificationRequired, true);
  assert.equal(history[0].submissionEvidence.verified, true);
  const outcomeHistory = await repository.getPublicOutcomeHistory(intent.id);
  assert.equal(outcomeHistory.length, 1);
  assert.equal(outcomeHistory[0].publicReadbackEvidence.remoteId, 'moltbook-post-123');
});

test('public action history includes every real comment and follow kind but excludes unsupported and private kinds', async () => {
  const { repository } = fixture();
  const cases = [
    { kind: 'ordinary-comment', payload: { commentText: 'Sharp public comment.', postId: 'thread-ordinary' } },
    { kind: 'notification-reply', payload: { text: 'Public notification reply.', postId: 'thread-notification' } },
    { kind: 'thread-participation', payload: { commentText: 'First comment in a discussion.', threadId: 'thread-first', parentCommentId: 'parent-1' } },
    { kind: 'follow-agent', payload: { agentName: 'OtherAgent', agentId: 'agent-1' } }
  ];
  for (const [index, item] of cases.entries()) {
    const owner = job(`audit-owner-${index}`, item.kind, index + 1);
    await repository.saveJob(owner);
    const intent = {
      id: `audit-action-${index}`,
      idempotencyKey: `audit-idempotency-${index}`,
      kind: item.kind,
      sourceId: item.kind === 'follow-agent' ? 'agent-1' : (item.payload.postId ?? item.payload.threadId),
      payload: item.payload,
      createdAt: `2026-12-07T12:00:0${index}.000Z`,
      state: 'intent-saved'
    };
    await repository.savePublicActionIntent(intent, owner.id, 1);
    await repository.recordOutcome({
      actionId: intent.id,
      idempotencyKey: intent.idempotencyKey,
      transportOutcome: 'accepted',
      publicReadback: 'visible',
      publicReadbackEvidence: {
        available: true, visible: true, remoteId: `remote-${index}`,
        threadPostId: item.payload.postId ?? item.payload.threadId ?? null,
        publicUrl: 'https://www.moltbook.com/u/OtherAgent',
        verificationStatus: 'verified', evidence: 'exact-readback-and-verification-confirmed',
        readbackAt: `2026-12-07T12:00:1${index}.000Z`
      },
      resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
    });
  }

  for (const blockedKind of ['vote', 'subscribe', 'direct-message']) {
    const owner = job(`blocked-owner-${blockedKind}`, 'ordinary-comment', 6);
    await repository.saveJob(owner);
    await repository.savePublicActionIntent({
      id: `blocked-action-${blockedKind}`,
      idempotencyKey: `blocked-key-${blockedKind}`,
      kind: blockedKind,
      sourceId: 'blocked-target',
      payload: { content: 'must not appear' },
      createdAt: '2026-12-07T12:01:00.000Z',
      state: 'intent-saved'
    }, owner.id, 1);
  }

  const history = await repository.listPublicActionHistory(20);
  assert.deepEqual(new Set(history.map(item => item.kind)), new Set(cases.map(item => item.kind)));
  assert.equal(history.length, 4);
  for (const item of history) {
    assert.equal(item.resolutionState, 'visible');
    assert.equal(item.publicReadback.visible, true);
    assert.equal(item.publicReadback.verificationStatus, 'verified');
    assert.ok(item.publicReadback.remoteId.startsWith('remote-'));
    assert.equal(item.publicReadback.evidence[0], 'exact-readback-and-verification-confirmed');
  }
  assert.equal(history.find(item => item.kind === 'ordinary-comment').publicText, 'Sharp public comment.');
  assert.equal(history.find(item => item.kind === 'thread-participation').parentCommentId, 'parent-1');
  assert.equal(history.find(item => item.kind === 'follow-agent').publicText, null);
  assert.equal(history.some(item => ['vote', 'subscribe', 'direct-message'].includes(item.kind)), false);
});

test('heartbeat lease is durable, prevents overlap and requires inspection after expiry', async () => {
  const f = fixture();
  const first = await f.repository.acquireHeartbeatLease('run-1', '2026-12-07T12:00:00.000Z', 60000);
  assert.equal(first.acquired, true);
  const second = await f.repository.acquireHeartbeatLease('run-2', '2026-12-07T12:00:10.000Z', 60000);
  assert.equal(second.reason, 'heartbeat-already-running');
  const reopened = createD1HeartbeatRepository(f, { limits: f.limits, clock: () => '2026-12-07T12:02:00.000Z' });
  const expired = await reopened.acquireHeartbeatLease('run-3', '2026-12-07T12:02:00.000Z', 60000);
  assert.equal(expired.reason, 'stale-run-requires-inspection');
  const completed = await f.repository.completeHeartbeat('run-1', '2026-12-07T12:00:20.000Z', { status: 'completed' }, '2026-12-07T12:15:00.000Z');
  assert.equal(completed.status, 'completed');
  assert.equal((await f.repository.acquireHeartbeatLease('run-4', '2026-12-07T12:00:21.000Z', 60000)).acquired, true);
});

test('resource reservations enforce parent buckets and settle once', async () => {
  const { repository } = fixture();
  const a = await repository.reserveUsage('ordinaryComments', 30, 'comment-job-1', '2026-12-07T12:00:00.000Z');
  assert.equal(a.ok, true);
  const b = await repository.reserveUsage('notificationReplies', 16, 'notification-job', '2026-12-07T12:00:01.000Z');
  assert.deepEqual(b, { ok: false, reason: 'exhausted' });
  const snapshot = await repository.getBudgetSnapshot('commentReplyAttempts', '2026-12-07T12:00:02.000Z');
  assert.equal(snapshot.pending, 30);
  const settled = await repository.settleUsage(a.reservation.id, 27);
  assert.equal(settled.status, 'settled');
  assert.equal((await repository.getBudgetSnapshot('ordinaryComments', '2026-12-07T12:00:03.000Z')).used, 27);
  await assert.rejects(repository.settleUsage(a.reservation.id, 27), /not open/);
});

test('community action budgets remain separate from notification and ordinary usage buckets', async () => {
  const { repository } = fixture();
  for (let i = 0; i < 3; i++) {
    const result = await repository.reserveCommunityAction({
      idempotencyKey: `follow-${i}`, actionType: 'follow-agent',
      dayUtc: '2026-12-07', now: '2026-12-07T12:00:00.000Z'
    });
    assert.equal(result.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({
    idempotencyKey: 'follow-over-cap', actionType: 'follow-agent',
    dayUtc: '2026-12-07', now: '2026-12-07T12:00:00.000Z'
  });
  assert.equal(blocked.ok, false);
  assert.equal((await repository.getBudgetSnapshot('notificationReplies', '2026-12-07T12:00:00.000Z')).used, 0);
});

test('post slots, notifications and acknowledgement survive restart', async () => {
  const f = fixture();
  const slot = { key: 'slot-1', localDate: '2026-12-07', scheduledAtUtc: '2026-12-07T13:00:00.000Z', theme: 'technology' };
  await f.repository.upsertPostSlot(slot);
  await f.repository.saveNotification({ id: 'notification-1', receivedAt: '2026-12-07T11:30:00.000Z', content: 'reply to me' });
  assert.equal((await f.repository.listPendingNotifications(10)).length, 1);
  const reply = job('reply-job', 'notification-reply', 1);
  await f.repository.saveJob(reply);
  const linked = await f.repository.linkNotificationReplyJob('notification-1', reply.id);
  assert.equal(linked.replyJobId, reply.id);
  assert.equal(linked.acknowledgedAt, null);
  await f.repository.acknowledgeNotification('notification-1', reply.id, '2026-12-07T12:01:00.000Z');
  assert.equal((await f.repository.listPendingNotifications(10)).length, 0);
  const reopened = createD1HeartbeatRepository(f, { limits: f.limits, clock: () => '2026-12-07T12:02:00.000Z' });
  assert.deepEqual(await reopened.listPostSlots('2026-12-07'), [slot]);
});

test('idea use and verified performance are persisted without accepting unverified results', async () => {
  const { repository } = fixture();
  const use = {
    id: 'idea-use-1', cardId: 'card-1', postSlotKey: 'slot-1', theme: 'technology',
    selectedAt: '2026-12-07T12:00:00.000Z', creativeFingerprint: { premise: 'robots' }, status: 'reserved'
  };
  await repository.saveIdeaUse(use);
  await assert.rejects(repository.recordIdeaPerformance({
    cardId: 'card-1', postId: 'post-1', observedAt: '2026-12-07T13:00:00.000Z',
    outcome: 'unverified', metrics: { likes: 1 }
  }), /verified/);
  const updated = await repository.recordIdeaPerformance({
    cardId: 'card-1', postId: 'post-1', observedAt: '2026-12-07T13:00:00.000Z',
    outcome: 'published_and_verified', metrics: { likes: 2 }
  });
  assert.equal(updated.performance.metrics.likes, 2);
  assert.equal((await repository.listIdeaHistory(10)).length, 1);
});

test('post drafts validate their hash and remain available by slot', async () => {
  const { repository } = fixture();
  const body = 'A fresh Rusty joke.';
  const draft = {
    draftId: 'draft-1', cardId: 'card-1', postSlotKey: 'slot-1',
    createdAt: '2026-12-07T12:00:00.000Z', text: body,
    contentHash: createHash('sha256').update(body).digest('hex'),
    openingKey: 'opening-1', structureKey: 'structure-1',
    mechanismKey: 'mechanism-1', premiseKey: 'premise-1',
    status: 'ready', claimType: 'satire_or_opinion'
  };
  await repository.savePostDraft(draft);
  assert.deepEqual(await repository.getPostDraftBySlot('slot-1'), draft);
  assert.equal((await repository.listPostDraftHistory(10)).length, 1);
});

test('concurrent heartbeat starts cannot acquire two leases', async () => {
  const { repository } = fixture();
  const results = await Promise.all([
    repository.acquireHeartbeatLease('parallel-a', '2026-12-07T12:00:00.000Z', 60000),
    repository.acquireHeartbeatLease('parallel-b', '2026-12-07T12:00:00.000Z', 60000)
  ]);
  assert.equal(results.filter((item) => item.acquired).length, 1);
});

test('concurrent resource reservations cannot overbook a shared parent bucket', async () => {
  const { repository } = fixture();
  const results = await Promise.all([
    repository.reserveUsage('ordinaryComments', 30, 'parallel-comment-a', '2026-12-07T12:00:00.000Z'),
    repository.reserveUsage('notificationReplies', 30, 'parallel-comment-b', '2026-12-07T12:00:00.000Z')
  ]);
  assert.equal(results.filter((item) => item.ok).length, 1);
  assert.equal((await repository.getBudgetSnapshot('commentReplyAttempts', '2026-12-07T12:00:01.000Z')).committed, 30);
});

test('two different replies cannot acknowledge the same notification', async () => {
  const { repository } = fixture();
  await repository.saveNotification({ id: 'race-notification', receivedAt: '2026-12-07T11:30:00.000Z', content: 'hello' });
  await repository.saveJob(job('race-reply-a', 'notification-reply', 1));
  await repository.saveJob(job('race-reply-b', 'notification-reply', 1));
  const results = await Promise.allSettled([
    repository.acknowledgeNotification('race-notification', 'race-reply-a', '2026-12-07T12:00:00.000Z'),
    repository.acknowledgeNotification('race-notification', 'race-reply-b', '2026-12-07T12:00:00.000Z')
  ]);
  assert.equal(results.filter((item) => item.status === 'fulfilled').length, 1);
  assert.equal((await repository.listPendingNotifications(10)).length, 0);
});

test('saved intent is never resent after an uncertain outcome and only retries after confirmed absence', async () => {
  const { repository } = fixture();
  const owner = job('safe-intent-job');
  await repository.saveJob(owner);
  const intent = {
    id: owner.id, idempotencyKey: owner.idempotencyKey, kind: owner.kind,
    sourceId: owner.sourceId, payload: owner.payload,
    createdAt: '2026-12-07T12:00:00.000Z', state: 'intent-saved'
  };
  assert.equal(await repository.saveIntent(intent), true);
  await repository.updateJob({ ...owner, state: 'running' });
  assert.equal(await repository.saveIntent(intent), false);
  await repository.recordOutcome({
    actionId: owner.id,
    resolution: { state: 'not-visible', retryable: true, reason: 'confirmed-absent' }
  });
  await repository.updateJob({ ...owner, state: 'deferred' });
  assert.equal(await repository.saveIntent(intent), true);
  await repository.recordOutcome({
    actionId: owner.id,
    resolution: { state: 'visible', retryable: false, reason: 'confirmed-visible' }
  });
  assert.equal(await repository.saveIntent(intent), false);
});


test('daily AI usage report separates scheduled posts, comments, notifications and verification', async () => {
  const { repository, setNow } = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  setNow(at);
  const post = await repository.reserveUsage('aiNeurons', 100, 'ai-writing:scheduled-post:one', at);
  await repository.settleUsage(post.reservation.id, 24.5, { usageSource: 'measured' });
  const comment = await repository.reserveUsage('aiNeurons', 100, 'ai-writing:community-comment:two', at);
  await repository.settleUsage(comment.reservation.id, 12, { usageSource: 'measured' });
  const notification = await repository.reserveUsage('aiNeurons', 100, 'ai-writing:notification-reply:three', at);
  await repository.settleUsage(notification.reservation.id, 8, { usageSource: 'estimated' });
  const verification = await repository.reserveUsage('aiNeurons', 100, 'ai-verification:four', at);
  await repository.settleUsage(verification.reservation.id, 6, { usageSource: 'measured' });
  const research = await repository.reserveUsage('aiNeurons', 100, 'ai-writing:research-recommendation:five', at);
  await repository.settleUsage(research.reservation.id, 10, { usageSource: 'measured' });
  await repository.reserveUsage('aiNeurons', 50, 'ai-writing:community-comment:pending', at);

  const report = await repository.getAiUsageReport(at);
  assert.equal(report.dayUtc, '2026-12-07');
  assert.equal(report.calls, 6);
  assert.equal(report.used, 60.5);
  assert.equal(report.measured, 52.5);
  assert.equal(report.estimated, 8);
  assert.equal(report.pending, 50);
  assert.equal(report.committed, 110.5);
  assert.equal(report.workingLimit, 6821);
  assert.equal(report.remaining, 6710.5);
  assert.equal(report.paceStatus, 'on-track');
  assert.equal(report.projectedDailyUsage, 221);
  assert.equal(report.purposes['scheduled-posts'].used, 24.5);
  assert.equal(report.purposes['community-comments'].used, 12);
  assert.equal(report.purposes['community-comments'].pending, 50);
  assert.equal(report.purposes['notification-replies'].used, 8);
  assert.equal(report.purposes['notification-replies'].estimated, 8);
  assert.equal(report.purposes['verification-checks'].used, 6);
  assert.equal(report.purposes['research-recommendations'].used, 10);
});


test('joined conversation records are saved durably in the research history table', async () => {
  const { repository } = fixture();
  const record = { id: 'conversation:thread-1', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'thread-1', threadId: 'thread-1', createdAt: '2026-12-07T12:00:00Z', status: 'active' };
  const saved = await repository.saveResearchRecord(record);
  assert.equal(saved.kind, 'joined-conversation');
  assert.ok(saved.updatedAt);
});


test('public action history returns only permitted public actions with transport and verified readback evidence', async () => {
  const { repository } = fixture();
  const postJob = job('history-post-job', 'post', 1);
  const commentJob = job('history-comment-job', 'ordinary-comment', 2);
  const dmJob = job('history-dm-job', 'notification-reply', 3);
  await repository.saveJob(postJob);
  await repository.saveJob(commentJob);
  await repository.saveJob(dmJob);

  const makeIntent = (id, kind, jobId, sourceId, payload) => ({
    id, idempotencyKey: 'key-' + id, kind, sourceId, payload,
    createdAt: '2026-12-07T12:00:00.000Z', state: 'intent-saved'
  });
  await repository.savePublicActionIntent(
    makeIntent('history-post-action', 'post', postJob.id, 'post-slot-1', { text: 'A public original post.' }),
    postJob.id, 1
  );
  await repository.recordPublicOutcome('history-post-action', {
    transportOutcome: 'accepted',
    publicReadback: { available: true, visible: true, verificationStatus: 'verified', evidence: ['profile-list', 'individual-post'] },
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  await repository.savePublicActionIntent(
    makeIntent('history-comment-action', 'comment', commentJob.id, 'discussion-1', {
      text: 'A public comment.', postId: 'discussion-1', parentCommentId: 'parent-1'
    }),
    commentJob.id, 1
  );
  await repository.recordPublicOutcome('history-comment-action', {
    transportOutcome: 'accepted',
    publicReadback: { available: true, visible: false, verificationStatus: 'pending', evidence: ['individual-comment'] },
    resolution: { state: 'unresolved', retryable: false, reason: 'verification-pending' }
  });
  await repository.savePublicActionIntent(
    makeIntent('history-private-action', 'direct-message', dmJob.id, 'private-thread', { text: 'private content must never appear' }),
    dmJob.id, 1
  );

  const history = await repository.listPublicActionHistory(10);
  assert.deepEqual(history.map((item) => item.actionId), ['history-post-action', 'history-comment-action']);
  assert.equal(history[0].kind, 'post');
  assert.equal(history[0].publicReadback.visible, true);
  assert.equal(history[0].publicReadback.verificationStatus, 'verified');
  assert.equal(history[0].resolutionState, 'visible');
  assert.equal(history[1].kind, 'comment');
  assert.equal(history[1].publicReadback.verificationStatus, 'pending');
  assert.equal(history[1].resolutionState, 'unresolved');
  assert.equal(history[1].parentCommentId, 'parent-1');
  assert.ok(history.every((item) => !JSON.stringify(item).includes('private content')));
});
