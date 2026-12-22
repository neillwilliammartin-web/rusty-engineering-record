import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1ResearchRepository } from '../../src/research/d1-research-repository.js';

test('D1 next-conversation selector returns capped records for closure regardless of nextCheckAt', async () => {
  const queryCalls = [];
  const selectedRow = {
    id: 'conversation:at-follow-up-cap',
    status: 'active',
    follow_up_count: 3,
    next_check_at: '2026-12-22T23:00:00.000Z',
    last_checked_at: '2026-12-21T20:00:00.000Z',
    joined_at: '2026-12-01T09:00:00.000Z',
    created_at: '2026-12-01T09:00:00.000Z'
  };
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          queryCalls.push({ sql, values });
          return { async first() { return selectedRow; } };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db);
  const selected = await repository.getNextJoinedConversationWorkUnit({
    now: '2026-12-21T22:00:00.000Z',
    maxFollowUps: 3,
    completedWorkUnitKeys: []
  });
  assert.deepEqual(selected, {
    id: 'conversation:at-follow-up-cap',
    kind: 'joined-conversation',
    status: 'active',
    followUpCount: 3,
    nextCheckAt: '2026-12-22T23:00:00.000Z',
    lastCheckedAt: '2026-12-21T20:00:00.000Z',
    joinedAt: '2026-12-01T09:00:00.000Z',
    createdAt: '2026-12-01T09:00:00.000Z'
  });
  assert.equal(queryCalls.length, 1);
  assert.match(queryCalls[0].sql, /WHERE \(\s*follow_up_count >= \?\s+OR \(\s*follow_up_count < \?/u);
  assert.deepEqual(queryCalls[0].values, [
    3, 3, '2026-12-21T22:00:00.000Z', '[]'
  ]);
});
