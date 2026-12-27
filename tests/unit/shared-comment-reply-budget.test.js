import test from 'node:test';
import assert from 'node:assert/strict';
import { getSharedCommentReplyBudget } from '../../src/domain/shared-comment-reply-budget.js';

test('shared daily count adds joined discussions to ordinary comments and notification replies', async () => {
  const storage = {
    async getBudgetSnapshot(bucket, now) {
      assert.equal(bucket, 'commentReplyAttempts');
      assert.equal(now, '2026-12-14T17:15:00.000Z');
      return { committed: 1, used: 1, pending: 0, uncertain: 0 };
    },
    async getCommunityActionBudgetSnapshot() {
      return { buckets: { ordinary_comment: {
        committed: 30, used: 27, pending: 2, uncertain: 1
      } } };
    }
  };
  const result = await getSharedCommentReplyBudget(storage, '2026-12-14T17:15:00.000Z');
  assert.deepEqual(result, {
    ok: true, committed: 31, sharedCommitted: 1, joinedCommitted: 30,
    sharedUsed: 1, sharedPending: 0, sharedUncertain: 0,
    joinedUsed: 27, joinedPending: 2, joinedUncertain: 1,
    profileACommitted: 31, profileBCommitted: 31, profileUnknownCommitted: 31,
    reserved: 3, limit: 50, remaining: 19, parentStatus: null, parentReason: null, parentRetryAt: null
  });
});

test('combined D1 snapshot subtracts pending and uncertain reservations only once', async () => {
  const result = await getSharedCommentReplyBudget({
    async getSharedCommentReplyBudgetSnapshot() {
      return {
        sharedCommitted: 12,
        joinedCommitted: 3,
        committed: 15,
        sharedUsed: 9,
        sharedPending: 2,
        sharedUncertain: 1,
        joinedUsed: 2,
        joinedPending: 1,
        joinedUncertain: 0,
        profileACommitted: 8,
        profileBCommitted: 7,
        profileUnknownCommitted: 0,
        limit: 50,
        snapshotAt: '2026-12-27T01:42:00.000Z'
      };
    },
    async getBudgetSnapshot() {
      return { status: 'available', committed: 12, pending: 2, uncertain: 1 };
    }
  }, '2026-12-27T01:42:00.000Z');

  assert.equal(result.ok, true);
  assert.equal(result.committed, 15);
  assert.equal(result.reserved, 4);
  assert.equal(result.remaining, 35,
    'pending and uncertain reservations are already included in committed');
});


test('shared daily count fails closed when either durable allowance cannot be read', async () => {
  const result = await getSharedCommentReplyBudget({
    async getBudgetSnapshot() { return { committed: 1 }; },
    async getCommunityActionBudgetSnapshot() { throw new Error('database unavailable'); }
  }, '2026-12-14T17:15:00.000Z');
  assert.equal(result.ok, false);
});


test('confirmed D1 daily row-read exhaustion propagates instead of becoming an ordinary held budget', async () => {
  const error = Object.assign(
    new Error('storage adapter failed', {
      cause: Object.assign(
        new Error("Your account has exceeded D1's free tier daily row read limit."),
        { code: 7500 }
      )
    }),
    { code: 'STORAGE_READ_FAILED' }
  );
  await assert.rejects(
    getSharedCommentReplyBudget({
      async getBudgetSnapshot() { throw error; },
      async getCommunityActionBudgetSnapshot() { return { buckets: { ordinary_comment: { committed: 0 } } }; }
    }, '2026-12-15T18:00:00.000Z'),
    caught => caught === error
  );
});

test('shared daily budget preserves a parent temporary hold from the existing snapshot read', async () => {
  let parentReads = 0;
  let communityReads = 0;
  const retryAt = '2026-12-19T20:30:00.000Z';
  const result = await getSharedCommentReplyBudget({
    async getBudgetSnapshot(bucket, now) {
      parentReads += 1;
      assert.equal(bucket, 'commentReplyAttempts');
      assert.equal(now, '2026-12-19T20:15:00.000Z');
      return {
        status: 'temporarily-held',
        reason: 'storage-write-contention',
        retryAt,
        committed: 12, pending: 0, uncertain: 0
      };
    },
    async getCommunityActionBudgetSnapshot() {
      communityReads += 1;
      return { buckets: { ordinary_comment: { committed: 3, pending: 0, uncertain: 0 } } };
    }
  }, '2026-12-19T20:15:00.000Z');

  assert.equal(result.ok, true);
  assert.equal(result.parentStatus, 'temporarily-held');
  assert.equal(result.parentReason, 'storage-write-contention');
  assert.equal(result.parentRetryAt, retryAt);
  assert.equal(result.committed, 15);
  assert.equal(parentReads, 1, 'parent hold metadata must come from the existing snapshot read');
  assert.equal(communityReads, 1, 'joined-discussion count must be read only once');
});


test('shared remaining capacity fails closed when pending reservation counts are unavailable', async () => {
  const result = await getSharedCommentReplyBudget({
    async getBudgetSnapshot() { return { committed: 10, pending: null, uncertain: 0 }; },
    async getCommunityActionBudgetSnapshot() {
      return { buckets: { ordinary_comment: { committed: 5, pending: 0, uncertain: 0 } } };
    }
  }, '2026-12-20T12:00:00.000Z');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'shared-comment-reply-budget-snapshot-incomplete');
});
