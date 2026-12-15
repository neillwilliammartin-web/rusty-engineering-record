import test from 'node:test';
import assert from 'node:assert/strict';
import { getSharedCommentReplyBudget } from '../../src/domain/shared-comment-reply-budget.js';

test('shared daily count adds joined discussions to ordinary comments and notification replies', async () => {
  const storage = {
    async getBudgetSnapshot(bucket, now) {
      assert.equal(bucket, 'commentReplyAttempts');
      assert.equal(now, '2026-12-14T17:15:00.000Z');
      return { committed: 1 };
    },
    async getCommunityActionBudgetSnapshot() {
      return { buckets: { ordinary_comment: { committed: 30 } } };
    }
  };
  const result = await getSharedCommentReplyBudget(storage, '2026-12-14T17:15:00.000Z');
  assert.deepEqual(result, { ok: true, committed: 31, limit: 45, remaining: 14 });
});

test('shared daily count fails closed when either durable allowance cannot be read', async () => {
  const result = await getSharedCommentReplyBudget({
    async getBudgetSnapshot() { return { committed: 1 }; },
    async getCommunityActionBudgetSnapshot() { throw new Error('database unavailable'); }
  }, '2026-12-14T17:15:00.000Z');
  assert.equal(result.ok, false);
});
