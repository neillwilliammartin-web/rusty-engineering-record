import test from 'node:test';
import assert from 'node:assert/strict';
import { getSharedCommentReplyBudget } from '../../src/domain/shared-comment-reply-budget.js';

const now = '2026-12-14T17:15:00.000Z';
const dayUtc = '2026-12-14';

test('shared daily budget uses the repository combined total including joined discussions', async () => {
  const storage = {
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      assert.equal(at, now);
      // D1's commentReplyAttempts snapshot already includes joined-discussion reservations.
      return { dayUtc, committed: 31, status: 'available' };
    }
  };
  assert.deepEqual(await getSharedCommentReplyBudget(storage, now), {
    ok: true, committed: 31, limit: 45, remaining: 14
  });
});

test('shared daily budget fails closed when the combined snapshot is missing, stale or unreadable', async () => {
  const base = {
    async getBudgetSnapshot() { return { dayUtc, committed: 31, status: 'available' }; }
  };
  assert.equal((await getSharedCommentReplyBudget(base, now)).ok, true);
  assert.equal((await getSharedCommentReplyBudget({
    async getBudgetSnapshot() { return { dayUtc: '2026-12-13', committed: 31, status: 'available' }; }
  }, now)).ok, false);
  assert.equal((await getSharedCommentReplyBudget({
    async getBudgetSnapshot() { return { dayUtc, committed: 31, status: 'unknown' }; }
  }, now)).ok, false);
  assert.equal((await getSharedCommentReplyBudget({
    async getBudgetSnapshot() { return { dayUtc, committed: Number.NaN, status: 'available' }; }
  }, now)).ok, false);
  assert.equal((await getSharedCommentReplyBudget({
    async getBudgetSnapshot() { throw new Error('D1 unavailable'); }
  }, now)).ok, false);
});

test('shared daily budget preserves a one-action warning balance from the combined snapshot', async () => {
  const storage = {
    async getBudgetSnapshot() {
      return { dayUtc, committed: 44, remaining: 1, status: 'warning' };
    }
  };
  assert.deepEqual(await getSharedCommentReplyBudget(storage, now), {
    ok: true, committed: 44, limit: 45, remaining: 1
  });
});
