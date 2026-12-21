import test from 'node:test';
import assert from 'node:assert/strict';
import { runResearchWorkflowUnitStep } from '../../src/worker/research-workflow-coordinator.js';
import { createHeartbeatWorkflowEnvelope } from '../../src/worker/workflow-envelope.js';

const now = '2026-12-21T20:45:00.000Z';

function snapshot({
  scopeId = 'heartbeat-scope',
  workProfile = 'b',
  used = {}
} = {}) {
  const profileLimits = {
    a: { 'research-optional': 4, 'research-discovery': 4 },
    b: { 'research-optional': 1, 'research-discovery': 7 },
    all: { 'research-optional': 4, 'research-discovery': 4 }
  }[workProfile];
  const limits = {
    'core-reads': 5,
    notifications: 10,
    'research-optional': profileLimits['research-optional'],
    'research-discovery': profileLimits['research-discovery'],
    'research-thread-reads': 3,
    'public-actions': 8,
    'authoritative-readback': 7,
    'readback-recovery': 8
  };
  const lanes = Object.fromEntries(Object.entries(limits).map(([name, limit]) => {
    const consumed = used[name] ?? 0;
    return [name, { name, limit, used: consumed, remaining: limit - consumed }];
  }));
  return { version: 1, scopeId, workProfile, lanes };
}

function envelope({
  heartbeatId = 'rusty-online-20261221204500000',
  scopeId = 'heartbeat-scope',
  workProfile = 'b',
  phase = 'research-discovery',
  workUnit = null,
  stepCount = 0,
  completedWorkUnitKeys = [],
  subrequestBudgetSnapshot = snapshot({ scopeId, workProfile })
} = {}) {
  return createHeartbeatWorkflowEnvelope({
    heartbeatId,
    scopeId,
    scheduledAt: now,
    workProfile,
    phase,
    workUnit,
    stepCount,
    completedWorkUnitKeys,
    subrequestBudgetSnapshot
  });
}

function fakeRuntime({
  repository = {},
  initialSnapshot = snapshot(),
  result = { workUnit: { kind: 'discussion-discovery', recordId: 'unit:one', completed: true } },
  onCreate = null
} = {}) {
  let currentSnapshot = initialSnapshot;
  const runtime = {
    researchRepository: repository,
    getSubrequestBudgetSnapshot() {
      return currentSnapshot;
    },
    ports: {
      research: {
        async runCycle(input) {
          const next = await result(input);
          currentSnapshot = next.subrequestBudgetSnapshot ?? currentSnapshot;
          return next;
        }
      }
    }
  };
  return {
    factory(_env, options) {
      onCreate?.(options);
      currentSnapshot = options.subrequestBudgetSnapshot;
      return runtime;
    },
    runtime
  };
}

test('selects and completes one due conversation as a durable bounded unit', async () => {
  const conversation = {
    id: 'conversation:one',
    status: 'active',
    nextCheckAt: '2026-12-21T20:30:00.000Z'
  };
  const repository = {
    async listDueJoinedConversations() { return [conversation]; },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; }
  };
  let observedUnit;
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observedUnit = input.workUnit;
      return {
        workUnit: { ...input.workUnit, completed: true },
        subrequestBudgetSnapshot: snapshot({ scopeId: 'heartbeat-scope', used: { 'research-optional': 1 } })
      };
    }
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope(),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.deepEqual(observedUnit, { kind: 'conversation', recordId: conversation.id });
  assert.equal(outcome.status, 'completed');
  assert.equal(outcome.envelope.stepCount, 1);
  assert.equal(outcome.envelope.workUnit, null);
  assert.deepEqual(outcome.envelope.completedWorkUnitKeys, ['conversation:conversation:one']);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-optional'].used, 1);
});

test('selects one saved discussion candidate without repeating discovery', async () => {
  const candidate = {
    id: 'discussion-candidate:one',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 9
  };
  const repository = {
    async listDueJoinedConversations() { return []; },
    async listResearchRecords() { return [candidate]; },
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; }
  };
  let observedUnit;
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observedUnit = input.workUnit;
      return {
        workUnit: { ...input.workUnit, completed: true },
        subrequestBudgetSnapshot: snapshot({
          scopeId: 'heartbeat-scope',
          used: { 'research-thread-reads': 1 }
        })
      };
    }
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope(),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.deepEqual(observedUnit, { kind: 'discussion-candidate', recordId: candidate.id });
  assert.equal(outcome.status, 'completed');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 0);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
});

test('selects a due discovery unit only after no conversation or saved candidate is eligible', async () => {
  const repository = {
    async listDueJoinedConversations() { return []; },
    async listResearchRecords() { return []; },
    async getSchedule() { return null; }
  };
  let observedUnit;
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observedUnit = input.workUnit;
      return {
        workUnit: { ...input.workUnit, completed: true },
        subrequestBudgetSnapshot: snapshot({
          scopeId: 'heartbeat-scope',
          used: { 'research-discovery': 7 }
        })
      };
    }
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope(),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.deepEqual(observedUnit, {
    kind: 'discussion-discovery',
    recordId: 'discussion-discovery:rusty-online-20261221204500000'
  });
  assert.equal(outcome.status, 'completed');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);
});

test('Profile A does not query or select joined conversations', async () => {
  const repository = {
    async listDueJoinedConversations() {
      throw new Error('Profile A must not read joined conversations');
    },
    async listResearchRecords() { return []; },
    async getSchedule() { return null; }
  };
  const fake = fakeRuntime({
    repository,
    initialSnapshot: snapshot({ scopeId: 'heartbeat-scope', workProfile: 'a' }),
    result: async input => ({
      workUnit: { ...input.workUnit, completed: true },
      subrequestBudgetSnapshot: snapshot({ scopeId: 'heartbeat-scope', workProfile: 'a' })
    })
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({ workProfile: 'a' }),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.equal(outcome.workUnit.kind, 'discussion-discovery');
  assert.equal(outcome.status, 'completed');
});

test('an incomplete unit remains active and carries consumed budgets into the next runtime', async () => {
  const activeUnit = { kind: 'discussion-candidate', recordId: 'discussion-candidate:resume' };
  const initial = envelope({
    phase: 'discussion-candidate',
    workUnit: activeUnit
  });
  const afterRead = snapshot({
    scopeId: 'heartbeat-scope',
    used: { 'research-discovery': 7, 'research-thread-reads': 1 }
  });
  let createCount = 0;
  let observedRestore;
  const fake = fakeRuntime({
    initialSnapshot: initial.subrequestBudgetSnapshot,
    result: async () => ({
      workUnit: { ...activeUnit, completed: false },
      subrequestBudgetSnapshot: afterRead
    }),
    onCreate(options) {
      createCount += 1;
      observedRestore = options.subrequestBudgetSnapshot;
    }
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: initial,
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.equal(outcome.status, 'incomplete');
  assert.deepEqual(outcome.envelope.workUnit, activeUnit);
  assert.deepEqual(outcome.envelope.completedWorkUnitKeys, []);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
  assert.equal(createCount, 1);
  assert.deepEqual(observedRestore, initial.subrequestBudgetSnapshot);

  const second = fakeRuntime({
    repository: {
      async listDueJoinedConversations() { return []; },
      async listResearchRecords() { return []; },
      async getSchedule() { return '2026-12-21T21:00:00.000Z'; }
    },
    initialSnapshot: afterRead,
    result: async () => ({
      workUnit: { ...activeUnit, completed: true },
      subrequestBudgetSnapshot: afterRead
    }),
    onCreate(options) {
      assert.equal(options.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);
      assert.equal(options.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
    }
  });
  const resumed = await runResearchWorkflowUnitStep({
    envelope: outcome.envelope,
    env: {},
    now,
    runtimeFactory: second.factory
  });
  assert.equal(resumed.status, 'completed');
  assert.equal(resumed.envelope.workUnit, null);
  assert.deepEqual(resumed.envelope.completedWorkUnitKeys, [
    'discussion-candidate:discussion-candidate:resume'
  ]);
});

test('a completed discovery unit selects one saved candidate for the next durable step', async () => {
  const candidate = {
    id: 'discussion-candidate:created-by-discovery',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 9
  };
  let savedCandidates = [];
  const repository = {
    async listDueJoinedConversations() { return []; },
    async listResearchRecords() { return savedCandidates; },
    async getSchedule() { return null; }
  };
  const fake = fakeRuntime({
    repository,
    result: async input => {
      if (input.workUnit.kind === 'discussion-discovery') savedCandidates = [candidate];
      return {
        workUnit: { ...input.workUnit, completed: true },
        subrequestBudgetSnapshot: snapshot({
          scopeId: 'heartbeat-scope',
          used: input.workUnit.kind === 'discussion-discovery'
            ? { 'research-discovery': 7 }
            : { 'research-discovery': 7, 'research-thread-reads': 1 }
        })
      };
    }
  });

  const first = await runResearchWorkflowUnitStep({
    envelope: envelope(),
    env: {},
    now,
    runtimeFactory: fake.factory
  });
  assert.equal(first.workUnit.kind, 'discussion-discovery');
  assert.deepEqual(first.envelope.workUnit, {
    kind: 'discussion-candidate',
    recordId: candidate.id
  });
  assert.equal(first.envelope.phase, 'discussion-candidate');
  assert.deepEqual(first.envelope.completedWorkUnitKeys, [
    'discussion-discovery:discussion-discovery:rusty-online-20261221204500000'
  ]);

  const second = await runResearchWorkflowUnitStep({
    envelope: first.envelope,
    env: {},
    now,
    runtimeFactory: fake.factory
  });
  assert.equal(second.workUnit.kind, 'discussion-candidate');
  assert.equal(second.envelope.phase, 'complete');
  assert.equal(second.envelope.workUnit, null);
  assert.deepEqual(second.envelope.completedWorkUnitKeys, [
    'discussion-discovery:discussion-discovery:rusty-online-20261221204500000',
    'discussion-candidate:' + candidate.id
  ]);
  assert.equal(second.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);
  assert.equal(second.envelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
});

test('an envelope with no remaining research work completes without invoking the research port', async () => {
  const repository = {
    async listDueJoinedConversations() { return []; },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; }
  };
  const fake = fakeRuntime({
    repository,
    result: async () => {
      throw new Error('research port must not run when no unit is selected');
    }
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope(),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.envelope.phase, 'complete');
  assert.equal(outcome.envelope.stepCount, 1);
  assert.equal(outcome.envelope.workUnit, null);
});

test('the 45-step ceiling preserves an active unit without creating a fresh runtime', async () => {
  const activeUnit = { kind: 'conversation', recordId: 'conversation:keep-for-next-slot' };
  const current = envelope({
    phase: 'conversation',
    workUnit: activeUnit,
    stepCount: 45
  });
  let runtimeCreated = false;

  const outcome = await runResearchWorkflowUnitStep({
    envelope: current,
    env: {},
    now,
    runtimeFactory() {
      runtimeCreated = true;
      throw new Error('runtime must not be created after the step ceiling');
    }
  });

  assert.equal(outcome.status, 'step-ceiling');
  assert.deepEqual(outcome.envelope, current);
  assert.deepEqual(outcome.workUnit, activeUnit);
  assert.equal(runtimeCreated, false);
});

test('rejects a missing heartbeat-scoped runtime before attempting research', async () => {
  let runtimeCreated = false;
  await assert.rejects(
    runResearchWorkflowUnitStep({
      envelope: envelope(),
      env: {},
      now,
      runtimeFactory() {
        runtimeCreated = true;
        return {};
      }
    }),
    /missing its budget snapshot or research port/u
  );
  assert.equal(runtimeCreated, true);
});
