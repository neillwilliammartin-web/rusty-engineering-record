import test from 'node:test';
import assert from 'node:assert/strict';
import { createInMemoryRepository } from '../../src/testing/in-memory-repository.js';
import { createFakeClock } from '../helpers/fakes.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { assertRepositoryContract } from '../../src/ports/repository.js';

const limits = createLimitTable({
  aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
  aiCalls: { dailyLimit: null },
  ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
  notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
  commentReplyAttempts: { dailyLimit: 50 }
});
function fixture(now = '2026-12-07T23:59:00.000Z') {
  const clock = createFakeClock(now);
  return { clock, repository: createInMemoryRepository({ clock, limits }) };
}

test('repository contract includes durable community action budget operations', () => {
  const { repository } = fixture();
  assert.equal(assertRepositoryContract(repository), repository);
});

test('follow reservations are atomic, idempotent and capped at three per UTC day', async () => {
  const { repository } = fixture();
  const attempts = await Promise.all(Array.from({ length: 5 }, (_, i) => repository.reserveCommunityAction({
    idempotencyKey: `follow-${i}`, actionType: 'follow-agent', now: '2026-12-07T23:59:00Z'
  })));
  assert.equal(attempts.filter(item => item.ok).length, 3);
  assert.equal(attempts.filter(item => !item.ok && item.reason === 'daily-limit-reached').length, 2);
  const again = await repository.reserveCommunityAction({ idempotencyKey: 'follow-0', actionType: 'follow-agent', now: '2026-12-07T23:59:30Z' });
  assert.equal(again.reused, true);
  assert.equal(again.reservation.status, 'pending');
  const snapshot = await repository.getCommunityActionBudgetSnapshot('2026-12-07T23:59:59Z');
  assert.equal(snapshot.buckets.follow.committed, 3);
  assert.equal(snapshot.buckets.follow.remaining, 0);
});

test('joined discussion reservations can borrow the full shared 50-action ceiling', async () => {
  const { repository } = fixture();
  for (let i = 0; i < 50; i++) {
    const result = await repository.reserveCommunityAction({ idempotencyKey: `comment-${i}`, actionType: 'thread-participation', now: '2026-12-07T12:00:00Z' });
    assert.equal(result.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({ idempotencyKey: 'comment-overflow', actionType: 'thread-participation', now: '2026-12-07T12:00:00Z' });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.limit, 50);
  const snapshot = await repository.getCommunityActionBudgetSnapshot('2026-12-07T12:00:00Z');
  assert.equal(snapshot.buckets.ordinary_comment.committed, 50);
  assert.equal(snapshot.buckets.follow.committed, 0);
});


test('25 notification replies plus 25 joined comments exactly fill the shared 50-action ceiling', async () => {
  const { repository } = fixture();
  for (let i = 0; i < 25; i++) {
    const reserved = await repository.reserveUsage('notificationReplies', 1, 'notification-' + i, '2026-12-07T12:00:00Z');
    assert.equal(reserved.ok, true);
    await repository.settleUsage(reserved.reservation.id, 1);
  }
  for (let i = 0; i < 25; i++) {
    const reserved = await repository.reserveCommunityAction({ idempotencyKey: 'joined-' + i, actionType: 'thread-participation', now: '2026-12-07T12:00:00Z' });
    assert.equal(reserved.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({ idempotencyKey: 'joined-overflow', actionType: 'thread-participation', now: '2026-12-07T12:00:00Z' });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.limit, 50);
  assert.equal(blocked.committed, 50);
  assert.equal(blocked.remaining, 0);
});


test('pending and uncertain reservations consume capacity; only verified not-visible readback releases it', async () => {
  const { repository } = fixture();
  await repository.reserveCommunityAction({ idempotencyKey: 'f1', actionType: 'follow-agent', now: '2026-12-07T10:00:00Z' });
  await repository.markCommunityActionUncertain('f1', '2026-12-07T10:00:10Z');
  await assert.rejects(() => repository.releaseCommunityAction('f1', { now: '2026-12-07T10:00:11Z', verifiedNotVisible: false }), /public readback/u);
  const uncertainSnapshot = await repository.getCommunityActionBudgetSnapshot('2026-12-07T10:00:20Z');
  assert.equal(uncertainSnapshot.buckets.follow.uncertain, 1);
  await repository.releaseCommunityAction('f1', { now: '2026-12-07T10:00:30Z', verifiedNotVisible: true });
  await assert.rejects(() => repository.reserveCommunityAction({ idempotencyKey: 'f1', actionType: 'follow-agent', now: '2026-12-07T10:00:35Z' }), /new attempt idempotency key/u);
  const releasedSnapshot = await repository.getCommunityActionBudgetSnapshot('2026-12-07T10:00:40Z');
  assert.equal(releasedSnapshot.buckets.follow.committed, 0);
  await repository.reserveCommunityAction({ idempotencyKey: 'f2', actionType: 'follow-agent', now: '2026-12-07T10:01:00Z' });
  await repository.settleCommunityAction('f2', { now: '2026-12-07T10:01:10Z', verifiedVisible: true });
  const settledSnapshot = await repository.getCommunityActionBudgetSnapshot('2026-12-07T10:01:20Z');
  assert.equal(settledSnapshot.buckets.follow.used, 1);
});

test('uncertain actions stay charged until verified visible or verified not visible', async () => {
  const { repository } = fixture();
  await repository.reserveCommunityAction({ idempotencyKey: 'f-uncertain', actionType: 'follow-agent', now: '2026-12-07T10:00:00Z' });
  await repository.markCommunityActionUncertain('f-uncertain', '2026-12-07T10:00:10Z');
  await assert.rejects(() => repository.settleCommunityAction('f-uncertain', { now: '2026-12-07T10:00:20Z', verifiedVisible: false }), /public readback/u);
  const reused = await repository.reserveCommunityAction({ idempotencyKey: 'f-uncertain', actionType: 'follow-agent', now: '2026-12-07T10:00:30Z' });
  assert.equal(reused.reused, true);
  assert.equal(reused.reservation.status, 'uncertain');
  await repository.settleCommunityAction('f-uncertain', { now: '2026-12-07T10:00:40Z', verifiedVisible: true });
  const snapshot = await repository.getCommunityActionBudgetSnapshot('2026-12-07T10:00:50Z');
  assert.equal(snapshot.buckets.follow.used, 1);
  const settledReuse = await repository.reserveCommunityAction({ idempotencyKey: 'f-uncertain', actionType: 'follow-agent', now: '2026-12-07T10:00:55Z' });
  assert.equal(settledReuse.reused, true);
  assert.equal(settledReuse.reservation.status, 'settled');
});

test('UTC midnight resets the next day without deleting yesterday records', async () => {
  const { repository } = fixture();
  await repository.reserveCommunityAction({ idempotencyKey: 'f-yesterday', actionType: 'follow-agent', now: '2026-12-07T23:59:59.999Z' });
  const nextDay = await repository.getCommunityActionBudgetSnapshot('2026-12-08T00:00:00.000Z');
  assert.equal(nextDay.dayUtc, '2026-12-08');
  assert.equal(nextDay.buckets.follow.committed, 0);
  const oldDay = await repository.getCommunityActionBudgetSnapshot('2026-12-07T23:59:59.999Z');
  assert.equal(oldDay.buckets.follow.pending, 1);
});

test('same idempotency key cannot be reused for another action or UTC day', async () => {
  const { repository } = fixture();
  await repository.reserveCommunityAction({ idempotencyKey: 'same', actionType: 'follow-agent', now: '2026-12-07T12:00:00Z' });
  await assert.rejects(() => repository.reserveCommunityAction({ idempotencyKey: 'same', actionType: 'thread-participation', now: '2026-12-07T12:00:00Z' }), /idempotency conflict/u);
  await assert.rejects(() => repository.reserveCommunityAction({ idempotencyKey: 'same', actionType: 'follow-agent', now: '2026-12-08T12:00:00Z' }), /idempotency conflict/u);
});
