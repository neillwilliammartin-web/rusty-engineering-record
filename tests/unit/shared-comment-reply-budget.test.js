import test from 'node:test';
import assert from 'node:assert/strict';
import { getSharedCommentReplyBudget } from '../../src/domain/shared-comment-reply-budget.js';

const now = '2026-12-14T17:15:00.000Z';
const dayUtc = '2026-12-14';

test('shared daily budget adds joined discussion reservations to ordinary and notification activity', async () => {
  const storage = {
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      assert.equal(at, now);
      return { dayUtc, committed: 1, status: 'available' };
    },
    async getCommunityActionBudgetSnapshot(at) {
      assert.equal(at, now);
      return { dayUtc, buckets: { ordinary_comment: { dayUtc, committed: 30 } } };
    }
  };
  assert.deepEqual(await getSharedCommentReplyBudget(storage, now), {
    ok: true, committed: 31, limit: 45, remaining: 14
  });
});

test('shared daily budget fails closed when either durable snapshot is missing, stale or unreadable', async () => {
  const base = {
    async getBudgetSnapshot() { return { dayUtc, committed: 1 }; },
    async getCommunityActionBudgetSnapshot() {
      return { dayUtc, buckets: { ordinary_comment: { dayUtc, committed: 30 } } };
    }
  };
  assert.equal((await getSharedCommentReplyBudget(base, now)).ok, true);
  assert.equal((await getSharedCommentReplyBudget({
    ...base, async getCommunityActionBudgetSnapshot() {
      return { dayUtc: '2026-12-13', buckets: { ordinary_comment: { dayUtc: '2026-12-13', committed: 30 } } };
    }
  }, now)).ok, false);
  assert.equal((await getSharedCommentReplyBudget({
    ...base, async getBudgetSnapshot() { return { dayUtc: '2026-12-13', committed: 1 }; }
  }, now)).ok, false);
  assert.equal((await getSharedCommentReplyBudget({
    ...base, async getCommunityActionBudgetSnapshot() { throw new Error('D1 unavailable'); }
  }, now)).ok, false);
});
