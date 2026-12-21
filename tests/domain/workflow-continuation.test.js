import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorkflowContinuationEnvelope,
  advanceWorkflowContinuationEnvelope,
  workflowWorkUnitKey
} from '../../src/domain/workflow-continuation.js';

const laneLimits = profile => ({
  'core-reads': 5, notifications: 10,
  'research-optional': profile === 'b' ? 1 : 4,
  'research-discovery': profile === 'b' ? 7 : 4,
  'research-thread-reads': 3, 'public-actions': 8,
  'authoritative-readback': 7, 'readback-recovery': 8
});
function budgetSnapshot(profile = 'b', used = {}) {
  const lanes = Object.fromEntries(Object.entries(laneLimits(profile)).map(([name, limit]) => {
    const count = used[name] ?? 0;
    return [name, { name, limit, used: count, remaining: limit - count }];
  }));
  return { version: 1, scopeId: 'rusty-online-20261221201500000', workProfile: profile, lanes };
}
function envelope(overrides = {}) {
  return {
    heartbeatId: 'rusty-online-20261221201500000',
    scheduledTime: '2026-12-21T20:15:00.000Z',
    workProfile: 'b', phase: 'research', workUnit: null, cursor: null,
    stepCount: 0, publicWrites: 0, lastPublicWriteAt: null,
    completedWorkUnitKeys: [], sideEffectRetries: 0,
    subrequestBudgetSnapshot: budgetSnapshot('b'), ...overrides
  };
}

test('creates a frozen heartbeat-scoped envelope with all eight protected request lanes', () => {
  const state = createWorkflowContinuationEnvelope(envelope());
  assert.equal(state.version, 1);
  assert.equal(state.heartbeatId, state.subrequestBudgetSnapshot.scopeId);
  assert.equal(state.workProfile, 'b');
  assert.equal(state.subrequestBudgetSnapshot.lanes['research-discovery'].limit, 7);
  assert.equal(state.subrequestBudgetSnapshot.lanes['research-thread-reads'].limit, 3);
  assert.equal(Object.isFrozen(state), true);
  assert.equal(Object.isFrozen(state.subrequestBudgetSnapshot.lanes), true);
});

test('accepts Profile A and Profile B plans within the 50-subrequest ceiling', () => {
  for (const profile of ['a', 'b']) {
    const state = createWorkflowContinuationEnvelope(envelope({
      workProfile: profile, subrequestBudgetSnapshot: budgetSnapshot(profile)
    }));
    assert.equal(Object.values(state.subrequestBudgetSnapshot.lanes)
      .reduce((sum, lane) => sum + lane.limit, 0), 49);
  }
});

test('rejects snapshots from another heartbeat or profile and malformed lane counters', () => {
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    subrequestBudgetSnapshot: { ...budgetSnapshot('b'), scopeId: 'another-heartbeat' }
  })), /heartbeat scope and profile/u);
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    subrequestBudgetSnapshot: budgetSnapshot('a')
  })), /heartbeat scope and profile/u);
  const missing = budgetSnapshot('b'); delete missing.lanes.notifications;
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    subrequestBudgetSnapshot: missing
  })), /exactly the eight protected lanes/u);
  const malformed = budgetSnapshot('b'); malformed.lanes.notifications.remaining -= 1;
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    subrequestBudgetSnapshot: malformed
  })), /lane is invalid/u);
  const tooLarge = budgetSnapshot('b');
  tooLarge.lanes.notifications.limit = 12; tooLarge.lanes.notifications.remaining = 12;
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    subrequestBudgetSnapshot: tooLarge
  })), /50-subrequest/u);
});

test('accepts a bounded discussion-discovery work unit in the durable continuation envelope', () => {
  const unit = { kind: 'discussion-discovery', recordId: 'discussion-discovery:scheduled-scan' };
  const state = createWorkflowContinuationEnvelope(envelope({ workUnit: unit }));
  assert.deepEqual(state.workUnit, unit);
  assert.equal(workflowWorkUnitKey(state.workUnit), 'discussion-discovery:discussion-discovery:scheduled-scan');
});

test('rejects invalid phases, timestamps, work units, public writes and retry policy', () => {
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({ phase: 'unknown' })), /phase is invalid/u);
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    scheduledTime: '2026-12-21T20:15:00+00:00'
  })), /canonical UTC timestamp/u);
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    workUnit: { kind: 'conversation', recordId: ' ' }
  })), /recordId/u);
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    workUnit: { kind: 'conversation', recordId: 'conversation:1' },
    completedWorkUnitKeys: ['conversation:conversation:1']
  })), /already marked complete/u);
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({ publicWrites: 1 })), /last-write timestamp/u);
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({ sideEffectRetries: 1 })), /retries must remain disabled/u);
  assert.throws(() => createWorkflowContinuationEnvelope(envelope({
    phase: 'complete', workUnit: { kind: 'conversation', recordId: 'conversation:1' }
  })), /cannot retain an active work unit/u);
});

test('advances one conversation to a candidate without losing request usage or repeating completed work', () => {
  const first = createWorkflowContinuationEnvelope(envelope());
  const conversation = { kind: 'conversation', recordId: 'conversation:one' };
  const started = advanceWorkflowContinuationEnvelope(first, {
    workUnit: conversation, subrequestBudgetSnapshot: budgetSnapshot('b', { 'core-reads': 1 })
  });
  assert.equal(started.stepCount, 1);
  assert.equal(workflowWorkUnitKey(started.workUnit), 'conversation:conversation:one');
  const resumed = advanceWorkflowContinuationEnvelope(started, {
    cursor: 'comments-page:2',
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'core-reads': 1, 'research-thread-reads': 1 })
  });
  assert.equal(resumed.stepCount, 2);
  assert.equal(resumed.cursor, 'comments-page:2');
  const candidate = { kind: 'discussion-candidate', recordId: 'discussion-candidate:two' };
  const next = advanceWorkflowContinuationEnvelope(resumed, {
    workUnit: candidate, cursor: null,
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'core-reads': 1, 'research-thread-reads': 2 })
  }, { completedWorkUnit: true });
  assert.equal(next.stepCount, 3);
  assert.deepEqual(next.completedWorkUnitKeys, ['conversation:conversation:one']);
  assert.equal(workflowWorkUnitKey(next.workUnit), 'discussion-candidate:discussion-candidate:two');
  assert.equal(next.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 2);
  assert.equal(next.sideEffectRetries, 0);
});

test('rejects budget resets, lane-limit changes, unfinished-unit replacement and backward phases', () => {
  const active = advanceWorkflowContinuationEnvelope(createWorkflowContinuationEnvelope(envelope()), {
    workUnit: { kind: 'conversation', recordId: 'conversation:one' },
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'research-thread-reads': 2 })
  });
  assert.throws(() => advanceWorkflowContinuationEnvelope(active, {
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'research-thread-reads': 1 })
  }), /cannot reset or change limits/u);
  const changed = budgetSnapshot('b', { 'research-thread-reads': 2 });
  changed.lanes['research-thread-reads'].limit = 4; changed.lanes['research-thread-reads'].remaining = 2;
  assert.throws(() => advanceWorkflowContinuationEnvelope(active, {
    subrequestBudgetSnapshot: changed
  }), /cannot reset or change limits/u);
  assert.throws(() => advanceWorkflowContinuationEnvelope(active, {
    workUnit: { kind: 'discussion-candidate', recordId: 'discussion-candidate:two' }
  }), /cannot replace an unfinished work unit/u);
  assert.throws(() => advanceWorkflowContinuationEnvelope(active, { phase: 'notifications' }), /unfinished work/u);
  const next = advanceWorkflowContinuationEnvelope(active, {
    phase: 'notifications', workUnit: null,
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'research-thread-reads': 2 })
  }, { completedWorkUnit: true });
  assert.equal(next.phase, 'notifications');
  assert.throws(() => advanceWorkflowContinuationEnvelope(next, {
    phase: 'research', subrequestBudgetSnapshot: budgetSnapshot('b', { 'research-thread-reads': 2 })
  }), /cannot move backwards/u);
});

test('enforces the 45-step and three-public-write heartbeat ceilings', () => {
  const atLimit = createWorkflowContinuationEnvelope(envelope({ stepCount: 45 }));
  assert.throws(() => advanceWorkflowContinuationEnvelope(atLimit, {
    subrequestBudgetSnapshot: budgetSnapshot('b')
  }), /between zero and 45/u);
  const wrote = advanceWorkflowContinuationEnvelope(createWorkflowContinuationEnvelope(envelope()), {
    publicWrites: 1, lastPublicWriteAt: '2026-12-21T20:16:00.000Z',
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'public-actions': 1 })
  });
  assert.equal(wrote.publicWrites, 1);
  assert.throws(() => advanceWorkflowContinuationEnvelope(wrote, {
    publicWrites: 0, lastPublicWriteAt: null,
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'public-actions': 1 })
  }), /cannot decrease/u);
  assert.throws(() => advanceWorkflowContinuationEnvelope(wrote, {
    publicWrites: 4, lastPublicWriteAt: '2026-12-21T20:17:00.000Z',
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'public-actions': 4 })
  }), /between zero and three/u);
  assert.throws(() => advanceWorkflowContinuationEnvelope(createWorkflowContinuationEnvelope(envelope()), {
    publicWrites: 2, lastPublicWriteAt: '2026-12-21T20:17:00.000Z',
    subrequestBudgetSnapshot: budgetSnapshot('b', { 'public-actions': 2 })
  }), /at most one public write/u);
});
