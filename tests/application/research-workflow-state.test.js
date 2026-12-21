import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceResearchWorkflowState,
  createResearchWorkflowState,
  RESEARCH_WORKFLOW_BUDGET_LANES,
  runResearchWorkflowStep
} from '../../src/application/research-workflow-state.js';

function budgetSnapshot({ scopeId = 'heartbeat-1', workProfile = 'b', used = {}, limits = {} } = {}) {
  const configured = {
    'core-reads': 5,
    notifications: 10,
    'research-optional': workProfile === 'b' ? 1 : 4,
    'research-discovery': workProfile === 'b' ? 7 : 4,
    'research-thread-reads': 3,
    'public-actions': 8,
    'authoritative-readback': 7,
    'readback-recovery': 8
  };
  const lanes = Object.fromEntries(RESEARCH_WORKFLOW_BUDGET_LANES.map(name => {
    const limit = limits[name] ?? configured[name];
    const count = used[name] ?? 0;
    return [name, { name, limit, used: count, remaining: limit - count }];
  }));
  return { version: 1, scopeId, workProfile, lanes };
}

test('research Workflow restores all consumed request lanes before the next unit runtime is created', async () => {
  const discovery = { kind: 'discussion-discovery', recordId: 'discovery:scheduled' };
  const candidate = { kind: 'discussion-candidate', recordId: 'candidate:one' };
  let runtimeCalls = 0;
  const runtimeInputs = [];
  const state = createResearchWorkflowState({
    heartbeatId: 'heartbeat-1',
    workProfile: 'b',
    workUnits: [discovery, candidate]
  });

  const first = await runResearchWorkflowStep({
    state,
    now: '2026-12-21T21:15:00.000Z',
    async createRuntime(input) {
      runtimeInputs.push(input);
      runtimeCalls += 1;
      return {
        ports: {
          research: {
            async runCycle(options) {
              assert.deepEqual(options.workUnit, discovery);
              return {
                workUnit: { ...discovery, completed: true },
                subrequestBudgetSnapshot: budgetSnapshot({
                  used: { 'research-discovery': 7, 'research-optional': 1 }
                })
              };
            }
          }
        }
      };
    }
  });

  assert.equal(first.done, false);
  assert.equal(first.state.stepCount, 1);
  assert.deepEqual(first.state.pendingWorkUnits, [candidate]);
  assert.deepEqual(first.state.completedWorkUnits, [discovery]);
  assert.equal(first.state.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);

  const second = await runResearchWorkflowStep({
    state: first.state,
    now: '2026-12-21T21:15:01.000Z',
    async createRuntime(input) {
      runtimeInputs.push(input);
      runtimeCalls += 1;
      assert.equal(input.budgetScopeId, 'heartbeat-1');
      assert.equal(input.workProfile, 'b');
      assert.equal(input.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7,
        'the next runtime must inherit all seven discovery requests already consumed');
      assert.equal(input.subrequestBudgetSnapshot.lanes['research-optional'].used, 1,
        'optional usage must not be reset when the runtime is recreated');
      return {
        ports: {
          research: {
            async runCycle(options) {
              assert.deepEqual(options.workUnit, candidate);
              return {
                workUnit: { ...candidate, completed: true },
                subrequestBudgetSnapshot: budgetSnapshot({
                  used: {
                    'research-discovery': 7,
                    'research-optional': 1,
                    'research-thread-reads': 1
                  }
                })
              };
            }
          }
        }
      };
    }
  });

  assert.equal(runtimeCalls, 2);
  assert.equal(runtimeInputs[0].subrequestBudgetSnapshot, null);
  assert.equal(second.done, true);
  assert.equal(second.state.status, 'completed');
  assert.equal(second.state.stepCount, 2);
  assert.deepEqual(second.state.pendingWorkUnits, []);
  assert.deepEqual(second.state.completedWorkUnits, [discovery, candidate]);
  assert.equal(second.state.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
});

test('an incomplete research unit stays at the queue head but its consumed budget is still checkpointed', async () => {
  const candidate = { kind: 'discussion-candidate', recordId: 'candidate:deferred' };
  const state = createResearchWorkflowState({
    heartbeatId: 'heartbeat-2',
    workProfile: 'a',
    workUnits: [candidate]
  });
  const result = await runResearchWorkflowStep({
    state,
    now: '2026-12-21T21:30:00.000Z',
    async createRuntime() {
      return {
        ports: {
          research: {
            async runCycle() {
              return {
                workUnit: { ...candidate, completed: false },
                subrequestBudgetSnapshot: budgetSnapshot({
                  scopeId: 'heartbeat-2',
                  workProfile: 'a',
                  used: { 'research-thread-reads': 1 }
                })
              };
            }
          }
        }
      };
    }
  });

  assert.equal(result.done, false);
  assert.equal(result.state.stepCount, 1);
  assert.deepEqual(result.state.pendingWorkUnits, [candidate]);
  assert.deepEqual(result.state.completedWorkUnits, []);
  assert.equal(result.state.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
});

test('research Workflow rejects a reset allowance, changed lane limit, wrong scope and malformed snapshot', () => {
  const unit = { kind: 'conversation', recordId: 'conversation:one' };
  const state = createResearchWorkflowState({
    heartbeatId: 'heartbeat-3',
    workProfile: 'b',
    workUnits: [unit]
  });
  const result = { workUnit: { ...unit, completed: true } };
  const initial = budgetSnapshot({
    scopeId: 'heartbeat-3',
    workProfile: 'b',
    used: { 'research-discovery': 7 }
  });
  const checkpointed = advanceResearchWorkflowState(state, {
    workUnit: unit, result, budgetSnapshot: initial
  });
  const next = { workUnit: { ...unit, completed: true } };

  assert.throws(() => advanceResearchWorkflowState({
    ...state,
    pendingWorkUnits: [unit],
    stepCount: 1,
    subrequestBudgetSnapshot: initial
  }, {
    workUnit: unit,
    result: next,
    budgetSnapshot: budgetSnapshot({ scopeId: 'heartbeat-3', workProfile: 'b' })
  }), /budget lane reset or changed limit/u);

  assert.throws(() => advanceResearchWorkflowState(state, {
    workUnit: unit, result,
    budgetSnapshot: budgetSnapshot({ scopeId: 'another-heartbeat', workProfile: 'b' })
  }), /wrong heartbeat scope/u);

  assert.throws(() => advanceResearchWorkflowState(state, {
    workUnit: unit, result,
    budgetSnapshot: budgetSnapshot({ scopeId: 'heartbeat-3', workProfile: 'a' })
  }), /wrong heartbeat scope/u);

  const malformed = budgetSnapshot({ scopeId: 'heartbeat-3', workProfile: 'b' });
  malformed.lanes.notifications.remaining -= 1;
  assert.throws(() => advanceResearchWorkflowState(state, {
    workUnit: unit, result, budgetSnapshot: malformed
  }), /budget lane is malformed: notifications/u);

  assert.equal(checkpointed.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);
});

test('research Workflow rejects profile-incompatible lane limits and plans over the 49-request reserve', () => {
  const unit = { kind: 'conversation', recordId: 'conversation:limits' };
  const state = createResearchWorkflowState({
    heartbeatId: 'heartbeat-limits',
    workProfile: 'b',
    workUnits: [unit]
  });
  const result = { workUnit: { ...unit, completed: true } };
  const wrongProfile = budgetSnapshot({
    scopeId: 'heartbeat-limits',
    workProfile: 'b',
    limits: { 'research-discovery': 4 }
  });
  assert.throws(() => advanceResearchWorkflowState(state, {
    workUnit: unit, result, budgetSnapshot: wrongProfile
  }), /malformed or incompatible: research-discovery/u);
  const overLimit = budgetSnapshot({
    scopeId: 'heartbeat-limits',
    workProfile: 'b',
    limits: { notifications: 11 }
  });
  assert.throws(() => advanceResearchWorkflowState(state, {
    workUnit: unit, result, budgetSnapshot: overLimit
  }), /malformed or incompatible: notifications/u);
});

test('research Workflow refuses work beyond the 45-step allowance and duplicate queue entries', () => {
  const unit = { kind: 'conversation', recordId: 'conversation:one' };
  assert.throws(() => createResearchWorkflowState({
    heartbeatId: 'heartbeat-4',
    workProfile: 'b',
    workUnits: [unit, unit]
  }), /must be unique/u);
  assert.throws(() => createResearchWorkflowState({
    heartbeatId: 'heartbeat-4',
    workProfile: 'b',
    maxSteps: 46,
    workUnits: [unit]
  }), /between 1 and 45/u);

  const state = createResearchWorkflowState({
    heartbeatId: 'heartbeat-4',
    workProfile: 'b',
    maxSteps: 1,
    workUnits: [unit]
  });
  const one = advanceResearchWorkflowState(state, {
    workUnit: unit,
    result: { workUnit: { ...unit, completed: false } },
    budgetSnapshot: budgetSnapshot({ scopeId: 'heartbeat-4', workProfile: 'b' })
  });
  assert.equal(one.status, 'step-limit-reached');
  assert.equal(one.pendingWorkUnits.length, 1);
  assert.equal(one.stepCount, 1);
});
