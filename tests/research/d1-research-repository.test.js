import { MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS } from '../../src/domain/research-work-unit-limits.js';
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


test('D1 research selectors accept the shared Workflow key ceiling and reject overflow', async () => {
  const db = {
    prepare() {
      return {
        bind() {
          return {
            async first() { return null; },
            async all() { return { results: [] }; }
          };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db);
  const now = '2026-12-21T22:00:00.000Z';
  const conversationKeys = Array.from(
    { length: MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS },
    (_, index) => 'conversation:' + index
  );
  const candidateKeys = Array.from(
    { length: MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS },
    (_, index) => 'discussion-candidate:' + index
  );

  assert.equal(await repository.getNextJoinedConversationWorkUnit({
    now, completedWorkUnitKeys: conversationKeys
  }), null);
  await assert.rejects(repository.getNextJoinedConversationWorkUnit({
    now, completedWorkUnitKeys: [...conversationKeys, 'conversation:overflow']
  }), /at most 50 entries/u);

  assert.equal(await repository.getNextDiscussionCandidateWorkUnit({
    now, completedWorkUnitKeys: candidateKeys
  }), null);
  await assert.rejects(repository.getNextDiscussionCandidateWorkUnit({
    now, completedWorkUnitKeys: [...candidateKeys, 'discussion-candidate:overflow']
  }), /bounded arrays/u);
});


test('D1 discussion candidate selector filters source age before its ranked LIMIT', async () => {
  const queryCalls = [];
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          queryCalls.push({ sql, values });
          return {
            async all() {
              return { results: [{
                id: 'discussion-candidate:fresh',
                score: 9,
                submolt: 'technology',
                first_discovered_at: '2026-12-21T21:30:00.000Z',
                source_created_at: '2026-12-21T21:30:00.000Z',
                status: 'discovered',
                created_at: '2026-12-21T21:30:00.000Z'
              }] };
            }
          };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db);
  const selected = await repository.getNextDiscussionCandidateWorkUnit({
    now: '2026-12-21T22:00:00.000Z',
    maxAgeHours: 72
  });
  assert.equal(selected.id, 'discussion-candidate:fresh');
  assert.equal(selected.sourceCreatedAt, '2026-12-21T21:30:00.000Z');
  assert.match(queryCalls[0].sql, /sourceCreatedAt/u);
  assert.match(queryCalls[0].sql, /julianday\(created_at\)/u);
  assert.match(queryCalls[0].sql, />= julianday\(\?\) - \(\? \/ 24\.0\)/u);
  assert.deepEqual(queryCalls[0].values, [
    'rusty-final-v5-edge-aligned-first-pass-2026-12-19',
    '2026-12-21T22:00:00.000Z',
    '2026-12-21T22:00:00.000Z',
    72,
    '2026-12-21T22:00:00.000Z',
    '2026-12-21T22:00:00.000Z',
    '2026-12-21T22:00:00.000Z',
    '[]',
    1
  ]);
  await assert.rejects(repository.getNextDiscussionCandidateWorkUnit({
    now: '2026-12-21T22:00:00.000Z',
    maxAgeHours: 0
  }), /maximum age/u);
});
