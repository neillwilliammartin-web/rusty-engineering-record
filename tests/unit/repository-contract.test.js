import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { assertRepositoryContract } from '../../src/ports/repository.js';
import { createInMemoryRepository } from '../../src/testing/in-memory-repository.js';
import { createJob } from '../../src/domain/jobs.js';
import { createFakeClock } from '../helpers/fakes.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createLimitTable } from '../../src/domain/limits.js';

function fixture(now = '2026-12-07T12:00:00.000Z') {
  const clock = createFakeClock(now);
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
  return { clock, repository: createInMemoryRepository({ clock, limits }) };
}

function job(id, priority, scheduledAt = null, overrides = {}) {
  const now = '2026-12-07T12:00:00.000Z';
  return createJob({
    id,
    idempotencyKey: `job-key-${id}`,
    priority,
    reason: `test job ${id}`,
    kind: 'ordinary-comment',
    sourceId: id,
    payload: { text: `text ${id}` },
    scheduledAt,
    createdAt: now,
    ...overrides
  });
}

test('repository port rejects incomplete adapters and accepts the complete in-memory adapter', () => {
  const { repository } = fixture();
  assert.equal(assertRepositoryContract(repository), repository);
  assert.throws(() => assertRepositoryContract({ saveJob() {} }), /missing repository method/i);
});

test('in-memory community reservation reconciliation is idempotent and visibility-gated', async () => {
  const { repository, clock } = fixture();
  const now = clock.now();
  const keys = ['community-reconcile-visible', 'community-reconcile-uncertain'];
  for (const key of keys) {
    const reserved = await repository.reserveCommunityAction({
      idempotencyKey: key, actionType: 'thread-participation', now
    });
    assert.equal(reserved.ok, true);
  }
  await assert.rejects(
    repository.reconcileCommunityActionReservations({
      uncertainKeys: [], settledKeys: [keys[0]], now, verifiedVisible: false
    }),
    /verified|visible/i
  );
  const first = await repository.reconcileCommunityActionReservations({
    uncertainKeys: [keys[1]], settledKeys: [keys[0]], now, verifiedVisible: true
  });
  assert.equal(first.uncertain[0].status, 'uncertain');
  assert.equal(first.settled[0].status, 'settled');
  const replay = await repository.reconcileCommunityActionReservations({
    uncertainKeys: [keys[1]], settledKeys: [keys[0]], now, verifiedVisible: true
  });
  assert.equal(replay.uncertain[0].status, 'uncertain');
  assert.equal(replay.settled[0].status, 'settled');
});

test('in-memory repository stores one durable AI quota lock per UTC day', async () => {
  const { repository } = fixture();
  const lock = {
    dayUtc: '2026-12-12',
    lockedAt: '2026-12-12T12:00:00.000Z',
    resetAt: '2026-12-13T00:00:00.000Z',
    reason: 'cloudflare-daily-neuron-quota-exhausted',
    model: '@cf/google/gemma-4-26b-a4b-it'
  };
  const first = await repository.saveAiQuotaLock(lock);
  assert.equal(first.saved, true);
  assert.equal(first.duplicate, false);
  assert.deepEqual(await repository.getAiQuotaLock('2026-12-12'), lock);
  const duplicate = await repository.saveAiQuotaLock({ ...lock, model: '@cf/openai/gpt-oss-120b' });
  assert.equal(duplicate.duplicate, true);
  assert.deepEqual(duplicate.lock, lock);
  assert.equal(await repository.getAiQuotaLock('2026-12-13'), null);
});

test('saving a job twice by id or idempotency key creates only one job', async () => {
  const { repository } = fixture();
  const first = job('job-1', 2);
  const saved = await repository.saveJob(first);
  const duplicateById = await repository.saveJob(first);
  const duplicateByKey = await repository.saveJob(createJob({
    ...first,
    id: 'job-1-copy'
  }));
  assert.equal(saved.id, 'job-1');
  assert.equal(duplicateById.id, 'job-1');
  assert.equal(duplicateByKey.id, 'job-1');
  assert.equal(repository.counts().jobs, 1);
});

test('rejects a reused job ID or idempotency key when the details conflict', async () => {
  const { repository } = fixture();
  await repository.saveJob(job('job-1', 2));
  await assert.rejects(() => repository.saveJob(job('job-1', 3)), /conflict/i);
  const sameKeyDifferentId = job('job-2', 2, null, { idempotencyKey: 'job-key-job-1' });
  await assert.rejects(() => repository.saveJob(sameKeyDifferentId), /conflict/i);
});

test('lists only due queued work in priority order and respects the requested limit', async () => {
  const { repository } = fixture();
  await repository.saveJob(job('comment-1', 2));
  await repository.saveJob(job('post-1', 1, '2026-12-07T12:00:00.000Z', { kind: 'post' }));
  await repository.saveJob(job('reply-1', 3));
  await repository.saveJob(job('future-post', 1, '2026-12-07T12:01:00.000Z', { kind: 'post' }));
  await repository.saveJob(createJob({
    ...job('already-done', 1),
    state: 'completed'
  }));
  const due = await repository.listDueJobs('2026-12-07T12:00:00.000Z', 2);
  assert.deepEqual(due.map((item) => item.id), ['post-1', 'comment-1']);
  assert.equal(due.length, 2);
});

test('running public jobs with an intent but no submission marker re-enter due selection for GET-only recovery', async () => {
  const { repository } = fixture();
  const orphaned = { ...job('orphaned-public-action', 2), state: 'running' };
  const noIntent = { ...job('running-without-intent', 2), state: 'running' };
  await repository.saveJob(orphaned);
  await repository.saveJob(noIntent);
  await repository.savePublicActionIntent({
    id: orphaned.id,
    idempotencyKey: orphaned.idempotencyKey,
    kind: orphaned.kind,
    sourceId: orphaned.sourceId,
    payload: orphaned.payload,
    createdAt: orphaned.createdAt,
    state: 'intent-saved'
  }, orphaned.id, 1);

  const due = await repository.listDueJobs('2026-12-07T12:00:00.000Z', 20);
  assert.deepEqual(due.map(item => item.id), [orphaned.id]);
});

test('in-memory repository checkpoints preparation then claims exactly one public submitter', async () => {
  const { repository } = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const owner = { ...job('prepared-marker-owner', 2, null, { kind: 'notification-reply' }), state: 'running' };
  await repository.saveJob(owner);
  const intent = {
    id: owner.id,
    idempotencyKey: owner.idempotencyKey,
    kind: 'notification-reply',
    sourceId: owner.sourceId,
    payload: owner.payload,
    createdAt: owner.createdAt,
    state: 'intent-saved'
  };
  await repository.savePublicActionIntent(intent, owner.id, 1);
  const reservation = await repository.reserveUsage('notificationReplies', 1, owner.id, at);
  assert.equal(reservation.ok, true);
  const prepared = await repository.savePublicActionPreparation(owner.id, at, reservation.reservation.id);
  assert.equal(prepared.status, 'prepared');
  assert.equal((await repository.listPendingPublicActionSubmissions(5, at))[0].submission.state, 'prepared');

  const [first, replay] = await Promise.all([
    repository.beginPublicActionSubmission(owner.id, at, reservation.reservation.id),
    repository.beginPublicActionSubmission(owner.id, at, reservation.reservation.id)
  ]);
  assert.deepEqual([first.status, replay.status].sort(), ['already-started', 'started']);
  const saved = await repository.getPublicActionSubmission(owner.id);
  assert.equal(saved.state, 'started');
  assert.equal(saved.usageReservationId, reservation.reservation.id);
});

test('in-memory repository recovers one pending usage reservation by exact job and bucket', async () => {
  const { repository } = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const reserved = await repository.reserveUsage('notificationReplies', 1, 'orphaned-reply-job', at);
  assert.equal(reserved.ok, true);
  const recovered = await repository.getPendingUsageReservationForJob(
    'orphaned-reply-job', 'notificationReplies', at
  );
  assert.equal(recovered.status, 'found');
  assert.equal(recovered.reservation.id, reserved.reservation.id);
});

test('outstanding job listing includes held and running work but excludes terminal jobs', async () => {
  const { repository } = fixture();
  for (const [id, state] of [
    ['queued', 'queued'], ['deferred', 'deferred'], ['running', 'running'],
    ['held', 'held'], ['completed', 'completed'], ['failed', 'failed']
  ]) {
    await repository.saveJob({ ...job('outstanding-' + id, 2), state });
  }
  const listed = await repository.listOutstandingJobs(20);
  assert.deepEqual(
    listed.map(item => item.state).sort(),
    ['deferred', 'held', 'queued', 'running'].sort()
  );
});

test('saves one immutable action intent per idempotency key and records its outcome', async () => {
  const { repository } = fixture();
  const work = job('post-1', 1, null, { kind: 'post' });
  await repository.saveJob(work);
  const intent = {
    id: 'post-1',
    idempotencyKey: work.idempotencyKey,
    kind: 'post',
    sourceId: 'slot-1',
    payload: { text: 'A fresh post' },
    createdAt: '2026-12-07T12:00:00.000Z',
    state: 'intent-saved'
  };
  const first = await repository.savePublicActionIntent(intent, work.id, 1);
  const duplicate = await repository.savePublicActionIntent(intent, work.id, 1);
  assert.deepEqual(duplicate, first);
  await repository.recordPublicOutcome('post-1', {
    state: 'visible',
    retryable: false,
    reason: 'public-readback-confirmed'
  });
  assert.equal(repository.getPublicOutcome('post-1').state, 'visible');
  await assert.rejects(() => repository.savePublicActionIntent({
    ...intent,
    payload: { text: 'Changed content' }
  }, work.id, 1), /conflict/i);
});

test('cannot record a public outcome before its intent exists', async () => {
  const { repository } = fixture();
  await assert.rejects(() => repository.recordPublicOutcome('missing-action', {
    state: 'visible'
  }), /intent/i);
});

test('post slots upsert by stable key without duplicating the daily schedule', async () => {
  const { repository } = fixture();
  const slots = createDailyPostSlots('2026-12-07');
  for (const slot of slots) await repository.upsertPostSlot(slot);
  await repository.upsertPostSlot(slots[0]);
  assert.equal(repository.counts().postSlots, 5);
  assert.equal((await repository.listPostSlots('2026-12-07')).length, 5);
});

test('notifications are idempotent, ordered by arrival and bounded by the requested limit', async () => {
  const { repository } = fixture();
  await repository.saveNotification({
    id: 'notification-2',
    receivedAt: '2026-12-07T12:02:00.000Z',
    payload: { text: 'second' }
  });
  await repository.saveNotification({
    id: 'notification-1',
    receivedAt: '2026-12-07T12:01:00.000Z',
    payload: { text: 'first' }
  });
  await repository.saveNotification({
    id: 'notification-1',
    receivedAt: '2026-12-07T12:01:00.000Z',
    payload: { text: 'first' }
  });
  const pending = await repository.listPendingNotifications(1);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].id, 'notification-1');
  assert.equal(repository.counts().notifications, 2);
});

test('notification acknowledgement is idempotent and cannot be reassigned', async () => {
  const { repository } = fixture();
  await repository.saveNotification({
    id: 'notification-1',
    receivedAt: '2026-12-07T12:01:00.000Z',
    payload: { text: 'mention' }
  });
  await assert.rejects(() => repository.acknowledgeNotification(
    'notification-1', 'reply-job-1', '2026-12-07T12:03:00.000Z'
  ), /reply job/i);
  await repository.saveJob(job('reply-job-1', 3, null, { kind: 'notification-reply' }));
  const first = await repository.acknowledgeNotification(
    'notification-1', 'reply-job-1', '2026-12-07T12:03:00.000Z'
  );
  const duplicate = await repository.acknowledgeNotification(
    'notification-1', 'reply-job-1', '2026-12-07T12:04:00.000Z'
  );
  assert.deepEqual(duplicate, first);
  await assert.rejects(() => repository.acknowledgeNotification(
    'notification-1', 'reply-job-2', '2026-12-07T12:05:00.000Z'
  ), /already acknowledged/i);
  assert.equal((await repository.listPendingNotifications(10)).length, 0);
});

test('heartbeat lease allows one owner and only that owner can release it', async () => {
  const { repository } = fixture();
  const first = await repository.acquireHeartbeatLease(
    'run-1', '2026-12-07T12:00:00.000Z', 60_000
  );
  const second = await repository.acquireHeartbeatLease(
    'run-2', '2026-12-07T12:00:00.000Z', 60_000
  );
  assert.equal(first.acquired, true);
  assert.equal(second.acquired, false);
  await assert.rejects(() => repository.completeHeartbeat(
    'run-2', '2026-12-07T12:00:01.000Z', { status: 'completed' }, null
  ), /matching active run/i);
  await repository.completeHeartbeat(
    'run-1', '2026-12-07T12:00:02.000Z', { status: 'completed' },
    '2026-12-07T12:15:02.000Z'
  );
  const next = await repository.acquireHeartbeatLease(
    'run-2', '2026-12-07T12:00:03.000Z', 60_000
  );
  assert.equal(next.acquired, true);
});

test('resource reservations preserve separate limits and return a budget snapshot', async () => {
  const { repository } = fixture();
  const first = await repository.reserveUsage(
    'ordinaryComments', 30, 'ordinary-batch', '2026-12-07T12:00:00.000Z'
  );
  assert.equal(first.ok, true);
  const overflow = await repository.reserveUsage(
    'ordinaryComments', 1, 'ordinary-overflow', '2026-12-07T12:00:00.000Z'
  );
  assert.equal(overflow.ok, false);
  const notification = await repository.reserveUsage(
    'notificationReplies', 15, 'notification-batch', '2026-12-07T12:00:00.000Z'
  );
  assert.equal(notification.ok, true);
  const snapshot = await repository.getBudgetSnapshot(
    'commentReplyAttempts', '2026-12-07T12:00:00.000Z'
  );
  assert.equal(snapshot.pending, 45);
  await repository.settleUsage(first.reservation.id, 30);
  assert.equal((await repository.getBudgetSnapshot(
    'ordinaryComments', '2026-12-07T12:00:00.000Z'
  )).used, 30);
});

test('a second action attempt is blocked after an uncertain first outcome', async () => {
  const { repository } = fixture();
  const work = job('uncertain-post', 1, null, { kind: 'post' });
  await repository.saveJob(work);
  const firstIntent = {
    id: 'uncertain-post-attempt-1',
    idempotencyKey: 'uncertain-post-key-1',
    kind: 'post',
    sourceId: 'slot-uncertain',
    payload: { text: 'same intended post' },
    createdAt: '2026-12-07T12:00:00.000Z',
    state: 'intent-saved'
  };
  await repository.savePublicActionIntent(firstIntent, work.id, 1);
  await repository.recordPublicOutcome(firstIntent.id, {
    resolution: { state: 'uncertain', retryable: false }
  });
  await assert.rejects(() => repository.savePublicActionIntent({
    ...firstIntent,
    id: 'uncertain-post-attempt-2',
    idempotencyKey: 'uncertain-post-key-2'
  }, work.id, 2), /unresolved or not retryable/i);
});

test('a new action attempt is allowed only after a confirmed retryable no-send', async () => {
  const { repository } = fixture();
  const work = job('safe-retry', 1, null, { kind: 'post' });
  await repository.saveJob(work);
  const firstIntent = {
    id: 'safe-retry-attempt-1',
    idempotencyKey: 'safe-retry-key-1',
    kind: 'post',
    sourceId: 'slot-retry',
    payload: { text: 'same intended post' },
    createdAt: '2026-12-07T12:00:00.000Z',
    state: 'intent-saved'
  };
  await repository.savePublicActionIntent(firstIntent, work.id, 1);
  await repository.recordPublicOutcome(firstIntent.id, {
    resolution: { state: 'not-visible', retryable: true }
  });
  const second = await repository.savePublicActionIntent({
    ...firstIntent,
    id: 'safe-retry-attempt-2',
    idempotencyKey: 'safe-retry-key-2'
  }, work.id, 2);
  assert.equal(second.attemptNumber, 2);
});


test('an uncertain action can be reconciled by public readback without creating a retry', async () => {
  const { repository } = fixture();
  const work = job('reconcile-post', 1, null, { kind: 'post' });
  await repository.saveJob(work);
  const intent = {
    id: 'reconcile-post-attempt-1',
    idempotencyKey: 'reconcile-post-key-1',
    kind: 'post',
    sourceId: 'slot-reconcile',
    payload: { text: 'one intended post' },
    createdAt: '2026-12-07T12:00:00.000Z',
    state: 'intent-saved'
  };
  await repository.savePublicActionIntent(intent, work.id, 1);
  await repository.recordPublicOutcome(intent.id, {
    resolution: { state: 'uncertain', retryable: false }
  });
  const resolved = await repository.recordPublicOutcome(intent.id, {
    resolution: { state: 'visible', retryable: false }
  });
  assert.equal(resolved.resolution.state, 'visible');
  assert.equal(repository.getPublicOutcomeHistory(intent.id).length, 2);
  await assert.rejects(() => repository.savePublicActionIntent({
    ...intent,
    id: 'reconcile-post-attempt-2',
    idempotencyKey: 'reconcile-post-key-2'
  }, work.id, 2), /unresolved or not retryable/i);
});

test('idea use reservations are idempotent and prevent reusing a card or post slot', async () => {
  const { repository } = fixture();
  const use = {
    id: 'idea-use-1', cardId: 'RBV1-0001', postSlotKey: '2026-12-07:09:00',
    theme: 'participation', selectedAt: '2026-12-07T09:00:00.000Z',
    creativeFingerprint: { premise: 'A new original premise', structure: 'story then twist' }, status: 'reserved',
  };
  assert.deepEqual(await repository.saveIdeaUse(use), use);
  assert.deepEqual(await repository.saveIdeaUse(use), use);
  await assert.rejects(repository.saveIdeaUse({ ...use, id: 'idea-use-2', postSlotKey: '2026-12-07:12:00' }), /card already used/i);
  await assert.rejects(repository.saveIdeaUse({ ...use, id: 'idea-use-3', cardId: 'RBV1-0002' }), /slot already reserved/i);
  assert.equal((await repository.listIdeaHistory(10)).length, 1);
});

test('idea history is newest first and respects a bounded read limit', async () => {
  const { repository } = fixture();
  for (let index = 1; index <= 3; index += 1) {
    await repository.saveIdeaUse({
      id: `idea-use-${index}`, cardId: `RBV1-${index}`, postSlotKey: `slot-${index}`,
      theme: 'interesting-discovery', selectedAt: `2026-12-07T0${index}:00:00.000Z`,
      creativeFingerprint: { premise: `premise ${index}` }, status: 'reserved',
    });
  }
  const recent = await repository.listIdeaHistory(2);
  assert.deepEqual(recent.map((item) => item.cardId), ['RBV1-3', 'RBV1-2']);
  await assert.rejects(repository.listIdeaHistory(0), /integer/i);
});

test('idea performance is stored only for a reserved idea and a verified public post', async () => {
  const { repository } = fixture();
  const use = {
    id: 'idea-use-verified', cardId: 'RBV1-0008', postSlotKey: 'slot-verified',
    theme: 'mischief-humour', selectedAt: '2026-12-07T21:00:00.000Z',
    creativeFingerprint: { premise: 'verified premise' }, status: 'reserved',
  };
  await repository.saveIdeaUse(use);
  const result = await repository.recordIdeaPerformance({
    cardId: use.cardId, postId: 'public-post-8', observedAt: '2026-12-07T21:10:00.000Z',
    outcome: 'published_and_verified', metrics: { impressions: 100, likes: 9, comments: 4, replies: 2 },
  });
  assert.equal(result.status, 'published_and_verified');
  assert.equal(result.performance.metrics.likes, 9);
  assert.deepEqual(await repository.recordIdeaPerformance({
    cardId: use.cardId, postId: 'public-post-8', observedAt: '2026-12-07T21:10:00.000Z',
    outcome: 'published_and_verified', metrics: { impressions: 100, likes: 9, comments: 4, replies: 2 },
  }), result);
  const updatedPerformance = await repository.recordIdeaPerformance({
    cardId: use.cardId, postId: 'public-post-8', observedAt: '2026-12-07T21:20:00.000Z',
    outcome: 'published_and_verified', metrics: { likes: 12, comments: 5 },
  });
  assert.equal(updatedPerformance.performance.metrics.impressions, 100);
  assert.equal(updatedPerformance.performance.metrics.likes, 12);
  await assert.rejects(repository.recordIdeaPerformance({
    cardId: 'RBV1-missing', postId: 'public-post-missing', observedAt: '2026-12-07T21:11:00.000Z', outcome: 'published_and_verified', metrics: {},
  }), /reserved idea/i);
  await assert.rejects(repository.recordIdeaPerformance({
    cardId: 'RBV1-0009', postId: 'public-post-9', observedAt: '2026-12-07T21:11:00.000Z', outcome: 'sent_not_checked', metrics: {},
  }), /verified/i);
  await assert.rejects(repository.recordIdeaPerformance({
    cardId: use.cardId, postId: 'public-post-duplicate', observedAt: '2026-12-07T21:12:00.000Z', outcome: 'published_and_verified', metrics: {},
  }), /already.*recorded/i);
  await repository.saveIdeaUse({
    id: 'idea-use-other', cardId: 'RBV1-0009', postSlotKey: 'slot-other',
    theme: 'interesting-discovery', selectedAt: '2026-12-07T22:00:00.000Z',
    creativeFingerprint: { premise: 'other premise' }, status: 'reserved',
  });
  await assert.rejects(repository.recordIdeaPerformance({
    cardId: 'RBV1-0009', postId: 'public-post-8', observedAt: '2026-12-07T22:10:00.000Z',
    outcome: 'published_and_verified', metrics: {},
  }), /public post ID already recorded/i);
});


test('post drafts are saved once per slot and remain unchanged on a retry', async () => {
  const { repository } = fixture();
  const draft = {
    draftId: 'draft-stable-1', cardId: 'RBV1-0001', postSlotKey: 'post-slot-2026-12-07-09',
    createdAt: '2026-12-07T09:00:00.000Z', text: 'A finished short satirical post for the scheduled slot.',
    contentHash: createHash('sha256').update('A finished short satirical post for the scheduled slot.').digest('hex'),
    openingKey: 'opening-1', structureKey: 'structure-2', mechanismKey: 'mechanism-3',
    premiseKey: 'premise-fingerprint-1', claimType: 'satire_or_opinion', status: 'ready',
  };
  const saved = await repository.savePostDraft(draft);
  const retry = await repository.savePostDraft(draft);
  assert.deepEqual(retry, saved);
  assert.deepEqual(await repository.getPostDraftBySlot(draft.postSlotKey), saved);
  assert.deepEqual(await repository.listPostDraftHistory(10), [saved]);
  const changedText = 'A different draft for the same slot.';
  await assert.rejects(repository.savePostDraft({ ...draft, text: changedText, contentHash: createHash('sha256').update(changedText).digest('hex') }), /different saved draft/);
});
