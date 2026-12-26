import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceHeartbeatWorkflowEnvelope,
  createHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepName,
  getHeartbeatWorkflowStepOptions,
  HEARTBEAT_WORKFLOW_LIMITS,
  validateHeartbeatWorkflowEnvelope
} from '../../src/worker/workflow-envelope.js';

const LANE_LIMITS = {
  'core-reads': 5,
  notifications: 10,
  'research-optional': 1,
  'research-discovery': 7,
  'research-thread-reads': 3,
  'public-actions': 8,
  'authoritative-readback': 7,
  'readback-recovery': 8
};

function budgetSnapshot({
  profile = 'b',
  scopeId = 'rusty-online-20261221201500000',
  used = {}
} = {}) {
  const limits = {
    ...LANE_LIMITS,
    'research-optional': profile === 'b' ? 1 : 3,
    'research-discovery': profile === 'b' ? 7 : 4,
    'research-thread-reads': profile === 'b' ? 3 : 4
  };
  return {
    version: 1,
    scopeId,
    workProfile: profile,
    lanes: Object.fromEntries(Object.entries(limits).map(([name, limit]) => {
      const laneUsed = used[name] ?? 0;
      return [name, { name, limit, used: laneUsed, remaining: limit - laneUsed }];
    }))
  };
}

function envelope(overrides = {}) {
  const heartbeatId = 'rusty-online-20261221201500000';
  const scopeId = heartbeatId;
  return createHeartbeatWorkflowEnvelope({
    heartbeatId,
    scopeId,
    scheduledAt: '2026-12-21T20:15:00.000Z',
    workProfile: 'b',
    phase: 'conversation',
    workUnit: { kind: 'conversation', recordId: 'joined:123' },
    cursor: { afterId: 'joined:122', offset: 4 },
    stepCount: 2,
    subrequestBudgetSnapshot: budgetSnapshot({ scopeId }),
    ...overrides
  });
}

test('creates a versioned heartbeat-scoped envelope with a complete protected budget snapshot', () => {
  const state = envelope();
  assert.equal(state.version, 1);
  assert.equal(state.heartbeatId, state.scopeId);
  assert.equal(state.workProfile, 'b');
  assert.equal(state.phase, 'conversation');
  assert.deepEqual(state.workUnit, { kind: 'conversation', recordId: 'joined:123' });
  assert.deepEqual(state.cursor, { afterId: 'joined:122', offset: 4 });
  assert.equal(state.subrequestBudgetSnapshot.lanes['research-discovery'].remaining, 7);
  assert.equal(state.subrequestBudgetSnapshot.lanes['research-thread-reads'].remaining, 3);
  assert.equal(Object.isFrozen(state.cursor), true);
  assert.equal(HEARTBEAT_WORKFLOW_LIMITS.maxStepsPerHeartbeat, 50);
  assert.equal(HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat, 48);
  assert.equal(HEARTBEAT_WORKFLOW_LIMITS.maxCompletedWorkUnitKeys, 50);
  assert.equal(HEARTBEAT_WORKFLOW_LIMITS.maxSubrequestsPerHeartbeat, 50);
  assert.equal(HEARTBEAT_WORKFLOW_LIMITS.reservedTelemetrySubrequests, 1);
  assert.equal(HEARTBEAT_WORKFLOW_LIMITS.protectedSubrequestHeadroom, 0);
  assert.equal(Object.values(state.subrequestBudgetSnapshot.lanes).reduce((sum, lane) => sum + lane.limit, 0), 49);
});

test('validates the heartbeat, scope and profile before resuming', () => {
  const state = envelope();
  assert.equal(validateHeartbeatWorkflowEnvelope(state, {
    heartbeatId: state.heartbeatId,
    scopeId: state.scopeId,
    workProfile: 'b'
  }).stepCount, 2);
  assert.throws(() => validateHeartbeatWorkflowEnvelope(state, { heartbeatId: 'another-heartbeat' }), /different heartbeat/u);
  assert.throws(() => validateHeartbeatWorkflowEnvelope(state, { scopeId: 'another-scope' }), /different budget scope/u);
  assert.throws(() => validateHeartbeatWorkflowEnvelope(state, { workProfile: 'a' }), /different work profile/u);
});

test('rejects unknown versions, malformed cursors, missing lanes and incompatible profile limits', () => {
  const state = envelope();
  assert.throws(() => validateHeartbeatWorkflowEnvelope({ ...state, version: 2 }), /version is unsupported/u);
  assert.throws(() => envelope({ cursor: { notJson: undefined } }), /undefined values/u);
  const tooDeep = {};
  let cursorNode = tooDeep;
  for (let index = 0; index < 14; index += 1) {
    cursorNode.next = {};
    cursorNode = cursorNode.next;
  }
  assert.throws(() => envelope({ cursor: tooDeep }), /nesting depth/u);
  const missingLane = budgetSnapshot({ scopeId: state.scopeId });
  delete missingLane.lanes.notifications;
  assert.throws(() => envelope({ subrequestBudgetSnapshot: missingLane }), /complete protected lane set/u);
  const wrongLimit = budgetSnapshot({ scopeId: state.scopeId });
  wrongLimit.lanes['research-discovery'].limit = 4;
  wrongLimit.lanes['research-discovery'].remaining = 4;
  assert.throws(() => envelope({ subrequestBudgetSnapshot: wrongLimit }), /lane is invalid or incompatible/u);
});

test('advances one durable unit and preserves non-decreasing request allowances', () => {
  const first = envelope();
  const nextBudget = budgetSnapshot({
    scopeId: first.scopeId,
    used: { 'research-thread-reads': 1, 'research-discovery': 7 }
  });
  const next = advanceHeartbeatWorkflowEnvelope(first, {
    phase: 'discussion-candidate',
    workUnit: { kind: 'discussion-candidate', recordId: 'candidate:456' },
    cursor: { candidateOffset: 2 },
    completedWorkUnit: true,
    subrequestBudgetSnapshot: nextBudget
  });
  assert.equal(next.stepCount, first.stepCount + 1);
  assert.equal(next.phase, 'discussion-candidate');
  assert.deepEqual(next.workUnit, { kind: 'discussion-candidate', recordId: 'candidate:456' });
  assert.deepEqual(next.cursor, { candidateOffset: 2 });
  assert.equal(next.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
  assert.equal(next.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);
  assert.equal(first.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 0);
});

test('rejects a continuation that resets any consumed request lane', () => {
  const first = envelope();
  const alreadySpent = budgetSnapshot({
    scopeId: first.scopeId,
    used: { 'research-discovery': 4, notifications: 2 }
  });
  const prior = advanceHeartbeatWorkflowEnvelope(first, {
    subrequestBudgetSnapshot: alreadySpent
  });
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(prior, {
    subrequestBudgetSnapshot: budgetSnapshot({ scopeId: first.scopeId, used: { notifications: 1 } })
  }), /cannot decrease/u);
});

test('refuses to advance after the 50-step ceiling or after completion', () => {
  const atLimit = envelope({ stepCount: 50 });
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(atLimit, {
    subrequestBudgetSnapshot: atLimit.subrequestBudgetSnapshot
  }), /step ceiling reached/u);
  const completed = advanceHeartbeatWorkflowEnvelope(envelope(), {
    phase: 'complete',
    workUnit: null,
    cursor: null,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: budgetSnapshot({ scopeId: envelope().scopeId })
  });
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(completed, {
    subrequestBudgetSnapshot: completed.subrequestBudgetSnapshot
  }), /completed Workflow envelope cannot advance/u);
});

test('bounds the maximum completed work-unit keys to the 50-step envelope', () => {
  const keys = Array.from({ length: 50 }, (_, index) => 'conversation:' + index);
  assert.equal(envelope({ completedWorkUnitKeys: keys }).completedWorkUnitKeys.length, 50);
  assert.throws(() => envelope({ completedWorkUnitKeys: [...keys, 'conversation:50'] }), /at most 50 entries/u);
});

test('keeps the worst-case natural schedule within the Workers Free daily Workflow step allowance', () => {
  const dailyMaximum = (HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat + 1) * 48;
  assert.equal(dailyMaximum, 2_352);
  assert.equal(3_000 - dailyMaximum, 648);
});

test('produces stable deterministic step names from heartbeat, sequence, phase and work-unit identity', () => {
  const state = envelope();
  const first = getHeartbeatWorkflowStepName(state);
  assert.equal(first, getHeartbeatWorkflowStepName(validateHeartbeatWorkflowEnvelope(state)));
  assert.match(first, /rusty-online-20261221201500000:02:conversation:conversation:[0-9a-f]{8}/u);
  assert.notEqual(first, getHeartbeatWorkflowStepName(envelope({ stepCount: 3 })));
  assert.notEqual(first, getHeartbeatWorkflowStepName(envelope({
    workUnit: { kind: 'conversation', recordId: 'joined:other' }
  })));
});

test('tracks completed work units and refuses to skip an unfinished unit', () => {
  const first = envelope();
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(first, {
    phase: 'discussion-candidate',
    workUnit: { kind: 'discussion-candidate', recordId: 'candidate:456' },
    cursor: { candidateOffset: 2 },
    subrequestBudgetSnapshot: budgetSnapshot({ scopeId: first.scopeId })
  }), /cannot replace an unfinished work unit/u);
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(first, {
    phase: 'discussion-candidate',
    subrequestBudgetSnapshot: budgetSnapshot({ scopeId: first.scopeId })
  }), /unfinished work/u);

  const next = advanceHeartbeatWorkflowEnvelope(first, {
    phase: 'discussion-candidate',
    workUnit: { kind: 'discussion-candidate', recordId: 'candidate:456' },
    cursor: { candidateOffset: 2 },
    completedWorkUnit: true,
    subrequestBudgetSnapshot: budgetSnapshot({ scopeId: first.scopeId })
  });
  assert.deepEqual(next.completedWorkUnitKeys, ['conversation:joined:123']);
  assert.equal(next.workUnit.kind, 'discussion-candidate');
  const candidateCompleted = advanceHeartbeatWorkflowEnvelope(next, {
    workUnit: null,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: next.subrequestBudgetSnapshot
  });
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(candidateCompleted, {
    workUnit: { kind: 'conversation', recordId: 'joined:123' },
    subrequestBudgetSnapshot: candidateCompleted.subrequestBudgetSnapshot
  }), /already completed work unit/u);
});

test('enforces no more than one public write per step and three per heartbeat', () => {
  const first = createHeartbeatWorkflowEnvelope({
    ...envelope(),
    workUnit: { kind: 'public-action', recordId: 'action:one' }
  });
  const wroteOnce = advanceHeartbeatWorkflowEnvelope(first, {
    publicWrites: 1,
    lastPublicWriteAt: '2026-12-21T20:16:00.000Z',
    subrequestBudgetSnapshot: budgetSnapshot({
      scopeId: first.scopeId,
      used: { 'public-actions': 1 }
    })
  });
  assert.equal(wroteOnce.publicWrites, 1);
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(first, {
    publicWrites: 2,
    lastPublicWriteAt: '2026-12-21T20:17:00.000Z',
    subrequestBudgetSnapshot: budgetSnapshot({
      scopeId: first.scopeId,
      used: { 'public-actions': 2 }
    })
  }), /at most one public write/u);
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(wroteOnce, {
    publicWrites: 2,
    lastPublicWriteAt: '2026-12-21T20:16:20.999Z',
    subrequestBudgetSnapshot: budgetSnapshot({
      scopeId: first.scopeId,
      used: { 'public-actions': 2 }
    })
  }), /at least 21 seconds/u);
  const two = advanceHeartbeatWorkflowEnvelope(wroteOnce, {
    publicWrites: 2,
    lastPublicWriteAt: '2026-12-21T20:16:21.000Z',
    subrequestBudgetSnapshot: budgetSnapshot({
      scopeId: first.scopeId,
      used: { 'public-actions': 2 }
    })
  });
  const three = advanceHeartbeatWorkflowEnvelope(two, {
    publicWrites: 3,
    lastPublicWriteAt: '2026-12-21T20:16:42.000Z',
    subrequestBudgetSnapshot: budgetSnapshot({
      scopeId: first.scopeId,
      used: { 'public-actions': 3 }
    })
  });
  assert.equal(three.publicWrites, 3);
  assert.throws(() => advanceHeartbeatWorkflowEnvelope(three, {
    publicWrites: 4,
    lastPublicWriteAt: '2026-12-21T20:19:00.000Z',
    subrequestBudgetSnapshot: budgetSnapshot({
      scopeId: first.scopeId,
      used: { 'public-actions': 4 }
    })
  }), /public-write ceiling of three/u);
});

test('all Workflow step callbacks explicitly disable automatic retries', () => {
  assert.deepEqual(getHeartbeatWorkflowStepOptions(), {
    retries: { limit: 0, delay: 0, backoff: 'constant' }
  });
  assert.equal(getHeartbeatWorkflowStepOptions().retries.limit, 0);
});

test('Profile A and Profile B envelopes retain their distinct research lane ceilings', () => {
  const profileA = envelope({
    workProfile: 'a',
    subrequestBudgetSnapshot: budgetSnapshot({ profile: 'a', scopeId: 'rusty-online-20261221201500000' })
  });
  const profileB = envelope();
  assert.equal(profileA.subrequestBudgetSnapshot.lanes['research-discovery'].limit, 4);
  assert.equal(profileA.subrequestBudgetSnapshot.lanes['research-optional'].limit, 3);
  assert.equal(profileA.subrequestBudgetSnapshot.lanes['research-thread-reads'].limit, 4);
  assert.equal(profileB.subrequestBudgetSnapshot.lanes['research-discovery'].limit, 7);
  assert.equal(profileB.subrequestBudgetSnapshot.lanes['research-optional'].limit, 1);
  assert.equal(profileB.subrequestBudgetSnapshot.lanes['research-thread-reads'].limit, 3);
});
