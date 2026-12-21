import test from 'node:test';
import assert from 'node:assert/strict';
import { selectNextResearchWorkUnit } from '../../src/research/research-work-unit-selector.js';

const now = '2026-12-21T22:00:00.000Z';
const heartbeatId = 'rusty-online-20261221214500000';

test('selects one due joined conversation before candidates or discovery', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    conversations: [
      { id: 'conversation:later', status: 'active', nextCheckAt: '2026-12-21T21:30:00.000Z', lastCheckedAt: '2026-12-21T21:00:00.000Z' },
      { id: 'conversation:earlier', status: 'active', nextCheckAt: '2026-12-21T20:30:00.000Z', lastCheckedAt: '2026-12-21T20:00:00.000Z' }
    ],
    candidates: [{ id: 'discussion-candidate:best', kind: 'discussion-candidate', status: 'discovered', score: 99 }],
    discoveryDue: true
  });
  assert.deepEqual(selected, { kind: 'conversation', recordId: 'conversation:earlier' });
});

test('skips closed, muted, not-yet-due and already-completed conversations', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    conversations: [
      { id: 'conversation:closed', status: 'closed' },
      { id: 'conversation:muted', status: 'muted' },
      { id: 'conversation:future', status: 'active', nextCheckAt: '2026-12-21T22:30:00.000Z' },
      { id: 'conversation:done', status: 'active' },
      { id: 'conversation:ready', status: 'watching-no-more-replies' }
    ],
    completedWorkUnitKeys: ['conversation:conversation:done']
  });
  assert.deepEqual(selected, { kind: 'conversation', recordId: 'conversation:ready' });
});

test('selects the highest-scoring eligible saved discussion candidate after conversations', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    candidates: [
      { id: 'discussion-candidate:low', kind: 'discussion-candidate', status: 'discovered', score: 4 },
      { id: 'discussion-candidate:high', kind: 'discussion-candidate', status: 'discovered', score: 12 },
      { id: 'discussion-candidate:queued', kind: 'discussion-candidate', status: 'join-queued', score: 100 },
      { id: 'discussion-candidate:terminal', kind: 'discussion-candidate', status: 'discovered', terminalSkip: true, score: 90 },
      { id: 'discussion-candidate:future', kind: 'discussion-candidate', status: 'discovered', nextAttemptAt: '2026-12-21T22:30:00.000Z', score: 80 }
    ]
  });
  assert.deepEqual(selected, { kind: 'discussion-candidate', recordId: 'discussion-candidate:high' });
});

test('does not reselect completed candidates and falls back to a due discovery unit', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    candidates: [
      { id: 'discussion-candidate:done', kind: 'discussion-candidate', status: 'discovered', score: 10 }
    ],
    completedWorkUnitKeys: ['discussion-candidate:discussion-candidate:done'],
    discoveryDue: true
  });
  assert.deepEqual(selected, {
    kind: 'discussion-discovery',
    recordId: 'discussion-discovery:' + heartbeatId
  });
});

test('Profile A skips joined conversations and selects candidates or discovery instead', () => {
  const conversation = { id: 'conversation:due', status: 'active', nextCheckAt: '2026-12-21T20:00:00.000Z' };
  const candidate = { id: 'discussion-candidate:ready', kind: 'discussion-candidate', status: 'discovered', score: 8 };
  assert.deepEqual(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'a',
    conversations: [conversation],
    candidates: [candidate],
    discoveryDue: true
  }), { kind: 'discussion-candidate', recordId: candidate.id });
  assert.deepEqual(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'a',
    conversations: [conversation],
    discoveryDue: true
  }), { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId });
});

test('returns null when there is no eligible work and discovery is not due', () => {
  assert.equal(selectNextResearchWorkUnit({ now, heartbeatId }), null);
});

test('uses a stable discovery identity and honours its completion key', () => {
  const unit = { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId };
  assert.equal(selectNextResearchWorkUnit({ now, heartbeatId, discoveryDue: true }).recordId, unit.recordId);
  assert.equal(selectNextResearchWorkUnit({
    now, heartbeatId, discoveryDue: true,
    completedWorkUnitKeys: [unit.kind + ':' + unit.recordId]
  }), null);
});

test('rejects invalid time, heartbeat identity and inventory shapes', () => {
  assert.throws(() => selectNextResearchWorkUnit({ now: 'not-a-date', heartbeatId }), /valid timestamp/u);
  assert.throws(() => selectNextResearchWorkUnit({ now, heartbeatId: 'bad id' }), /stable safe identifier/u);
  assert.throws(() => selectNextResearchWorkUnit({ now, heartbeatId, workProfile: 'unknown' }), /workProfile must be a, b or all/u);
  assert.throws(() => selectNextResearchWorkUnit({ now, heartbeatId, conversations: {} }), /must be arrays/u);
});
