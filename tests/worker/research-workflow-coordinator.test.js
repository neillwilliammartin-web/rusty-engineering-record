import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateResearchStepDiagnostics,
  compactResearchStepDiagnostics,
  runResearchWorkflowLoop,
  runResearchWorkflowUnitStep
} from '../../src/worker/research-workflow-coordinator.js';
import { createHeartbeatWorkflowEnvelope } from '../../src/worker/workflow-envelope.js';
import { planDiscussionDiscoverySources } from '../../src/platform/moltbook-research-sources.js';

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

test('refreshes the durable RSS cursor before selecting the next feed after a completed RSS unit', async () => {
  const cursor = {
    id: 'feed-scan-cursor:b',
    kind: 'feed-scan-cursor',
    lane: 'owner_other',
    subjectId: 'b',
    status: 'active',
    nextFeedId: 'openai-news',
    createdAt: '2026-12-21T00:00:00.000Z'
  };
  const repository = {
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; },
    async getResearchRecord(id) {
      return id === cursor.id ? structuredClone(cursor) : null;
    },
    async listResearchRecords() { return []; },
    async listDueJoinedConversations() { return []; }
  };
  let observedWorkUnit = null;
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observedWorkUnit = input.workUnit;
      assert.deepEqual(input.workUnit, { kind: 'rss-feed', recordId: 'b:openai-news' });
      // The completed feed operation has durably advanced the cursor. The
      // coordinator must reload this state rather than reuse its pre-scan snapshot.
      cursor.nextFeedId = 'sec-press-releases';
      return {
        workUnit: { ...input.workUnit, completed: true },
        subrequestBudgetSnapshot: snapshot({
          scopeId: 'heartbeat-scope',
          workProfile: 'b',
          used: { 'research-optional': 1 }
        })
      };
    }
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.deepEqual(observedWorkUnit, { kind: 'rss-feed', recordId: 'b:openai-news' });
  assert.equal(outcome.status, 'completed');
  assert.equal(outcome.envelope.workUnit?.kind, 'rss-feed');
  assert.equal(outcome.envelope.workUnit?.recordId, 'b:sec-press-releases',
    'the next feed must be selected from the refreshed durable cursor');
});

test('coordinator requests one due conversation using completed Workflow IDs', async () => {
  const conversation = {
    id: 'conversation:one', kind: 'joined-conversation',
    status: 'active', nextCheckAt: '2026-12-21T20:30:00.000Z',
    followUpCount: 1
  };
  const calls = [];
  const repository = {
    async getNextJoinedConversationWorkUnit(input) {
      calls.push(input);
      return input.completedWorkUnitKeys.includes('conversation:' + conversation.id)
        ? null : conversation;
    },
    async listDueJoinedConversations() {
      throw new Error('coordinator must not load a conversation inventory');
    },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; }
  };
  const fake = fakeRuntime({
    repository,
    result: async input => ({
      workUnit: { ...input.workUnit, completed: true },
      subrequestBudgetSnapshot: input.subrequestBudgetSnapshot
    })
  });
  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({ completedWorkUnitKeys: ['conversation:already-done'] }),
    env: {}, now, runtimeFactory: fake.factory
  });
  assert.equal(calls.length, 2, 'refresh the one-row selector after completing the conversation');
  assert.deepEqual(calls[0], {
    now, maxFollowUps: 3,
    completedWorkUnitKeys: ['conversation:already-done']
  });
  assert.deepEqual(calls[1], {
    now, maxFollowUps: 3,
    completedWorkUnitKeys: ['conversation:already-done', 'conversation:conversation:one']
  });
  assert.deepEqual(outcome.envelope.completedWorkUnitKeys, [
    'conversation:already-done', 'conversation:conversation:one'
  ]);
});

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

test('Profile B gives fresh discussion candidates first access to protected reads before due conversations', async () => {
  const conversation = {
    id: 'conversation:due',
    status: 'active',
    nextCheckAt: '2026-12-21T20:30:00.000Z'
  };
  const candidate = {
    id: 'discussion-candidate:fresh',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 8,
    submolt: 'technology'
  };
  const candidateQueries = [];
  const conversationQueries = [];
  let historyLoads = 0;
  let observedUnit;
  const afterFreshRead = snapshot({
    scopeId: 'heartbeat-scope',
    used: { 'research-thread-reads': 1 }
  });
  const repository = {
    async getNextJoinedConversationWorkUnit(input) {
      conversationQueries.push(input);
      return input.completedWorkUnitKeys.includes('conversation:' + conversation.id)
        ? null : conversation;
    },
    async getNextDiscussionCandidateWorkUnit(input) {
      candidateQueries.push(input);
      return input.completedWorkUnitKeys.includes('discussion-candidate:' + candidate.id)
        ? null : candidate;
    },
    async listRecentPublicComments(limit) {
      historyLoads += 1;
      assert.equal(limit, 10);
      return [];
    },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; }
  };
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observedUnit = input.workUnit;
      return {
        workUnit: { ...input.workUnit, completed: true },
        subrequestBudgetSnapshot: afterFreshRead
      };
    }
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({
      subrequestBudgetSnapshot: snapshot({
        scopeId: 'heartbeat-scope',
        used: { 'research-thread-reads': 0 }
      })
    }),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.deepEqual(observedUnit, {
    kind: 'discussion-candidate',
    recordId: candidate.id
  });
  assert.equal(candidateQueries.length, 2,
    'load the bounded candidate shortlist before the first read and after completing the candidate');
  assert.equal(conversationQueries.length, 1,
    'the due-conversation scan is deferred until no fresh candidate remains');
  assert.equal(historyLoads, 2,
    'community diversity history is loaded with each candidate shortlist');
  assert.deepEqual(outcome.envelope.completedWorkUnitKeys, [
    'discussion-candidate:' + candidate.id
  ]);
  assert.deepEqual(outcome.nextWorkUnit, {
    kind: 'conversation',
    recordId: conversation.id
  });
});

test('Profile B candidate cursor pending yields before conversations and RSS', async () => {
  const calls = [];
  const repository = {
    async scanNextDiscussionCandidateWorkUnit(input) {
      calls.push({ type: 'candidate', input });
      return { status: 'pending', candidate: null };
    },
    async scanJoinedConversationWorkUnit() {
      calls.push({ type: 'conversation' });
      return { status: 'complete', conversation: null };
    },
    async getSchedule(key) {
      calls.push({ type: 'schedule', key });
      return key === 'discussions' ? '2026-12-29T21:00:00.000Z' : null;
    },
    async listRecentPublicComments() { return []; },
    async listResearchRecords() { return []; }
  };
  const fake = fakeRuntime({ repository });
  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({ workProfile: 'b' }), env: {}, now, runtimeFactory: fake.factory
  });
  assert.equal(outcome.status, 'complete');
  assert.equal(calls.filter(call => call.type === 'candidate').length, 1);
  assert.equal(calls.some(call => call.type === 'conversation'), false);
  assert.equal(calls.some(call => call.type === 'schedule' && call.key === 'feeds:b'), false);
});

test('coordinator yields while a resumable conversation scan is pending and does not fall through to RSS', async () => {
  const calls = [];
  const repository = {
    async scanJoinedConversationWorkUnit(input) {
      calls.push(input);
      return { status: 'pending', conversation: null };
    },
    async getNextDiscussionCandidateWorkUnit() { return null; },
    async listRecentPublicComments() { return []; },
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; },
    async listResearchRecords() { return []; }
  };
  const fake = fakeRuntime({ repository });
  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({ workProfile: 'all' }), env: {}, now, runtimeFactory: fake.factory
  });
  assert.equal(calls.length, 1);
  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.workUnit, null);
  assert.equal(outcome.envelope.phase, 'complete');
});

test('Profile B does not scan joined conversations while a fresh candidate is available', async () => {
  let scans = 0;
  let candidateCompleted = false;
  let observedUnit = null;
  const candidate = {
    id: 'discussion-candidate:priority', kind: 'discussion-candidate',
    status: 'discovered', score: 10, submolt: 'technology'
  };
  const repository = {
    async scanJoinedConversationWorkUnit() {
      assert.equal(candidateCompleted, true, 'conversation paging must wait until the fresh candidate has been processed');
      scans += 1;
      return { status: 'pending', conversation: null };
    },
    async getNextDiscussionCandidateWorkUnit(input) {
      return input.completedWorkUnitKeys.includes('discussion-candidate:' + candidate.id)
        ? null : candidate;
    },
    async listRecentPublicComments() { return []; },
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; },
    async listResearchRecords() { return []; }
  };
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observedUnit = input.workUnit;
      candidateCompleted = true;
      return { workUnit: { ...input.workUnit, completed: true }, subrequestBudgetSnapshot: input.subrequestBudgetSnapshot };
    }
  });
  await runResearchWorkflowUnitStep({
    envelope: envelope({ workProfile: 'b' }), env: {}, now, runtimeFactory: fake.factory
  });
  assert.deepEqual(observedUnit, { kind: 'discussion-candidate', recordId: candidate.id });
  assert.equal(scans, 1, 'the conversation scan starts only after the protected candidate has completed');
});

test('Profile B refreshes the consumed thread-read budget before selecting a due RSS feed', async () => {
  const candidate = {
    id: 'discussion-candidate:last-protected-read',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 9,
    submolt: 'technology'
  };
  const candidateQueries = [];
  const cursorLookups = [];
  const scheduleLookups = [];
  let historyLoads = 0;
  const afterLastProtectedRead = snapshot({
    scopeId: 'heartbeat-scope',
    used: { 'research-thread-reads': 3 }
  });
  const repository = {
    async getNextJoinedConversationWorkUnit() { return null; },
    async getNextDiscussionCandidateWorkUnit(input) {
      candidateQueries.push(input);
      return input.completedWorkUnitKeys.includes('discussion-candidate:' + candidate.id)
        ? null : candidate;
    },
    async listRecentPublicComments() {
      historyLoads += 1;
      return [];
    },
    async getResearchRecord(id) {
      cursorLookups.push(id);
      return id === 'feed-scan-cursor:b'
        ? { id, status: 'active', nextFeedId: 'bank-of-england-news' }
        : null;
    },
    async listResearchRecords() { return []; },
    async getSchedule(key) {
      scheduleLookups.push(key);
      if (key === 'discussions') return '2026-12-21T21:00:00.000Z';
      if (key === 'feeds:b') return '2026-12-21T20:30:00.000Z';
      return null;
    }
  };
  const fake = fakeRuntime({
    repository,
    result: async input => ({
      workUnit: { ...input.workUnit, completed: true },
      subrequestBudgetSnapshot: afterLastProtectedRead
    })
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({
      subrequestBudgetSnapshot: snapshot({
        scopeId: 'heartbeat-scope',
        used: { 'research-thread-reads': 2 }
      })
    }),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.deepEqual(outcome.workUnit, {
    kind: 'discussion-candidate',
    recordId: candidate.id
  });
  assert.deepEqual(outcome.nextWorkUnit, {
    kind: 'rss-feed',
    recordId: 'b:bank-of-england-news'
  });
  assert.equal(candidateQueries.length, 1,
    'do not load a fourth candidate using the stale pre-step thread-read budget');
  assert.equal(historyLoads, 1);
  assert.deepEqual(cursorLookups, ['feed-scan-cursor:b']);
  assert.ok(scheduleLookups.includes('feeds:b'));
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 3);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-optional'].used, 0,
    'the due RSS feed retains the optional request when the protected thread-read lane is exhausted');
});

test('Profile B stops scheduling read-dependent research work after its protected thread-read lane is exhausted', async () => {
  const usedSnapshot = snapshot({
    scopeId: 'heartbeat-scope',
    used: { 'research-thread-reads': 3 }
  });
  const conversationQueries = [];
  const candidateQueries = [];
  let historyLoads = 0;
  let cycleCalls = 0;
  const repository = {
    async getNextJoinedConversationWorkUnit(input) {
      conversationQueries.push(input);
      return { id: 'conversation:due', status: 'active' };
    },
    async getNextDiscussionCandidateWorkUnit(input) {
      candidateQueries.push(input);
      return {
        id: 'discussion-candidate:waiting',
        kind: 'discussion-candidate',
        status: 'discovered',
        score: 9
      };
    },
    async listRecentPublicComments() {
      historyLoads += 1;
      return [];
    },
    async getResearchRecord() { return null; },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-21T21:00:00.000Z'; }
  };
  const fake = fakeRuntime({
    repository,
    initialSnapshot: usedSnapshot,
    result: async () => {
      cycleCalls += 1;
      throw new Error('no read-dependent work unit should run after the protected lane is exhausted');
    }
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({
      completedWorkUnitKeys: [
        'conversation:read-one',
        'conversation:read-two',
        'conversation:read-three'
      ],
      subrequestBudgetSnapshot: usedSnapshot
    }),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.equal(conversationQueries.length, 0);
  assert.equal(candidateQueries.length, 0);
  assert.equal(historyLoads, 0);
  assert.equal(cycleCalls, 0);
  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.workUnit, null);
  assert.equal(outcome.envelope.phase, 'complete');
});

test('selects one saved discussion candidate without repeating discovery', async () => {
  const candidate = {
    id: 'discussion-candidate:one',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 9
  };
  const candidateSelectionCalls = [];
  const feedCursorLookups = [];
  const repository = {
    async listDueJoinedConversations() { return []; },
    async getResearchRecord(id) {
      feedCursorLookups.push(id);
      return null;
    },
    async getNextDiscussionCandidateWorkUnit(input) {
      candidateSelectionCalls.push(input);
      return input.completedWorkUnitKeys.includes('discussion-candidate:' + candidate.id)
        ? null : candidate;
    },
    async listDiscussionCandidateWorkUnits() {
      throw new Error('candidate selection must request one eligible D1 row');
    },
    async listResearchRecords({ kind } = {}) {
      if (kind === 'feed-scan-cursor') return [];
      throw new Error('candidate selection must not load the full record inventory');
    },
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
  assert.equal(candidateSelectionCalls.length, 2, 'select one candidate initially and refresh one row after completing it');
  assert.deepEqual(feedCursorLookups, ['feed-scan-cursor:b'],
    'the next RSS lane should load only its exact cursor record, not scan the research history');
  assert.deepEqual(candidateSelectionCalls[0].completedWorkUnitKeys, []);
  assert.deepEqual(candidateSelectionCalls[1].completedWorkUnitKeys, ['discussion-candidate:' + candidate.id]);
  assert.equal(outcome.status, 'completed');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 0);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
});

test('Profile B discovery wins over due conversations and defers candidate/history reads until selection', async () => {
  const conversation = {
    id: 'conversation:due',
    status: 'active',
    nextCheckAt: '2026-12-21T20:00:00.000Z'
  };
  const candidate = {
    id: 'discussion-candidate:high',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 99,
    submolt: 'general'
  };
  const candidateSelectionCalls = [];
  let historyLoads = 0;
  let conversationLoads = 0;
  let observedUnit;
  const repository = {
    async listDueJoinedConversations() { return [conversation]; },
    async getNextDiscussionCandidateWorkUnit(input) {
      candidateSelectionCalls.push(input);
      return candidate;
    },
    async listDiscussionCandidateWorkUnits() {
      throw new Error('Profile B must use the bounded D1 candidate shortlist');
    },
    async listRecentPublicComments(limit) {
      historyLoads += 1;
      assert.equal(limit, 10);
      return [{ submolt: 'general', publicText: 'Visible public reply' }];
    },
    async listResearchRecords() { return []; },
    async getSchedule() { return null; }
  };
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observedUnit = input.workUnit;
      return {
        workUnit: { ...input.workUnit, completed: true },
        subrequestBudgetSnapshot: snapshot({
          used: { 'research-discovery': 1 }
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
    kind: 'discussion-source',
    recordId: 'rusty-online-20261221204500000:posts:new'
  });
  assert.equal(conversationLoads, 0, 'protected discovery must not spend a due-conversation D1 read');
  assert.equal(candidateSelectionCalls.length, 0, 'protected discovery must not spend a D1 candidate read');
  assert.equal(historyLoads, 0, 'public community history is loaded immediately before candidate selection, not before discovery');
  assert.equal(outcome.status, 'completed');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 1);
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
          used: { 'research-discovery': 1 }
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
    kind: 'discussion-source',
    recordId: 'rusty-online-20261221204500000:posts:new'
  });
  assert.equal(outcome.status, 'completed');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 1);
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

  assert.equal(outcome.workUnit.kind, 'discussion-source');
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

test('a completed discovery unit selects one saved candidate after all source units are complete', async () => {
  const heartbeatId = 'rusty-online-20261221204500000';
  const sourcePlan = planDiscussionDiscoverySources({ now, workProfile: 'b', hasSearch: true });
  const completedSourceKeys = sourcePlan.map(source =>
    'discussion-source:' + heartbeatId + ':' + source.sourceId);
  const finalizationKey = 'discussion-discovery:discussion-discovery:' + heartbeatId;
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
    envelope: envelope({ completedWorkUnitKeys: completedSourceKeys }),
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
    ...completedSourceKeys,
    finalizationKey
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
    ...completedSourceKeys,
    finalizationKey,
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


test('durable Workflow loop replays one source checkpoint without repeating its read and restores budgets after restart', async () => {
  const heartbeatId = 'rusty-online-20261221204500000';
  const sourcePlan = planDiscussionDiscoverySources({ now, workProfile: 'b', hasSearch: true });
  const candidate = {
    id: 'discussion-candidate:loop-resume',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 9
  };
  const sourceRecords = new Map();
  let candidates = [];
  let schedule = null;
  let runtimeCreations = 0;
  let sourceRuns = 0;
  let discoveryRuns = 0;
  let candidateRuns = 0;
  let publicWriteCalls = 0;
  const repository = {
    async listDueJoinedConversations() { return []; },
    async listResearchRecords() { return candidates; },
    async getSchedule() { return schedule; },
    async setSchedule(_name, value) { schedule = value; },
    async getResearchRecord(id) { return sourceRecords.get(id) ?? null; },
    async saveResearchRecord(record) {
      sourceRecords.set(record.id, record);
      return record;
    }
  };
  const stepResults = new Map();
  const stepNames = [];
  const stepOptions = [];
  const step = {
    async do(name, options, callback) {
      stepNames.push(name);
      stepOptions.push(options);
      if (stepResults.has(name)) return structuredClone(stepResults.get(name));
      const result = await callback();
      stepResults.set(name, structuredClone(result));
      return result;
    }
  };
  const runtimeFactory = (_env, options) => {
    runtimeCreations += 1;
    let currentSnapshot = options.subrequestBudgetSnapshot;
    if (runtimeCreations === 2) {
      assert.equal(currentSnapshot.lanes['research-discovery'].used, 1);
      assert.equal(currentSnapshot.lanes['research-thread-reads'].used, 0);
    }
    return {
      researchRepository: repository,
      getSubrequestBudgetSnapshot() { return currentSnapshot; },
      ports: {
        research: {
          async runCycle({ workUnit }) {
            if (workUnit.kind === 'discussion-source') {
              sourceRuns += 1;
              const scanId = workUnit.recordId.slice(0, workUnit.recordId.indexOf(':'));
              const sourceId = workUnit.recordId.slice(workUnit.recordId.indexOf(':') + 1);
              const expectedScanId = 'scan-' + Date.parse(now) + '-b';
              assert.equal(scanId, expectedScanId, 'source unit retains the schedule-anchored scan identity');
              const source = sourcePlan.find(item => item.sourceId === sourceId);
              assert.ok(source, 'Workflow resumes the exact planned source descriptor');
              const used = currentSnapshot.lanes['research-discovery'].used + 1;
              currentSnapshot = snapshot({
                scopeId: 'heartbeat-scope',
                used: { 'research-discovery': used }
              });
              const record = {
                id: 'discussion-source:' + scanId + ':' + sourceId,
                kind: 'discussion-discovery-source',
                heartbeatId,
                workProfile: 'b',
                sourceId,
                type: source.type,
                broadDiscovery: source.broadDiscovery === true,
                status: 'available',
                posts: [],
                diagnostic: { source: sourceId, status: 'available', itemCount: 0 },
                subrequestBudgetSnapshot: currentSnapshot
              };
              sourceRecords.set(record.id, record);
            } else if (workUnit.kind === 'discussion-discovery') {
              discoveryRuns += 1;
              assert.equal([...sourceRecords.values()].filter(record => record.kind === 'discussion-discovery-source').length, 7, 'all seven Profile B source checkpoints exist before aggregation');
              candidates = [candidate];
              schedule = '2026-12-21T21:00:00.000Z';
            } else if (workUnit.kind === 'discussion-candidate') {
              candidateRuns += 1;
              currentSnapshot = snapshot({
                scopeId: 'heartbeat-scope',
                used: { 'research-discovery': 7, 'research-thread-reads': 1 }
              });
            } else {
              throw new Error('unexpected research unit kind: ' + workUnit.kind);
            }
            return {
              workUnit: { ...workUnit, completed: true },
              subrequestBudgetSnapshot: currentSnapshot
            };
          }
        }
      },
      async performPublicWrite() {
        publicWriteCalls += 1;
        throw new Error('research Workflow loop must not perform public writes');
      }
    };
  };

  const initial = envelope();
  const first = await runResearchWorkflowLoop({
    step,
    envelope: initial,
    env: {},
    now,
    runtimeFactory,
    maxSteps: 1
  });
  assert.equal(first.status, 'step-limit');
  assert.equal(first.executedSteps, 1);
  assert.equal(first.envelope.stepCount, 1);
  assert.deepEqual(first.envelope.workUnit, {
    kind: 'discussion-source',
    recordId: 'scan-' + Date.parse(now) + '-b:posts:hot'
  });
  assert.equal(first.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 1);

  const replay = await runResearchWorkflowLoop({
    step,
    envelope: initial,
    env: {},
    now,
    runtimeFactory() {
      throw new Error('a persisted source step must replay without recreating the runtime');
    },
    maxSteps: 1
  });
  assert.equal(replay.status, 'step-limit');
  assert.deepEqual(replay.envelope, first.envelope);
  assert.equal(runtimeCreations, 1);
  assert.equal(sourceRuns, 1);

  const resumed = await runResearchWorkflowLoop({
    step,
    envelope: first.envelope,
    env: {},
    now,
    runtimeFactory,
    maxSteps: 8
  });
  assert.equal(resumed.status, 'complete');
  assert.equal(resumed.executedSteps, 8);
  assert.equal(resumed.envelope.phase, 'complete');
  assert.equal(resumed.envelope.stepCount, 9);
  assert.equal(resumed.envelope.workUnit, null);
  assert.equal(resumed.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);
  assert.equal(resumed.envelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
  assert.deepEqual(resumed.envelope.completedWorkUnitKeys, [
    ...sourcePlan.map(source => 'discussion-source:scan-' + Date.parse(now) + '-b:' + source.sourceId),
    'discussion-discovery:discussion-discovery:scan-' + Date.parse(now) + '-b',
    'discussion-candidate:' + candidate.id
  ]);
  assert.equal(sourceRuns, 7);
  assert.equal(discoveryRuns, 1);
  assert.equal(candidateRuns, 1);
  assert.equal(runtimeCreations, 9);
  assert.equal(publicWriteCalls, 0);
  assert.equal(stepNames.length, 10, 'the replay reuses the first source step without rerunning its callback');
  assert.equal(new Set(stepNames).size, 9);
  assert.ok(stepOptions.every(options => options.retries?.limit === 0));
});

test('durable Workflow loop stops after one incomplete unit instead of retrying it in the same heartbeat', async () => {
  const activeUnit = { kind: 'discussion-candidate', recordId: 'discussion-candidate:defer' };
  const initial = envelope({ phase: 'discussion-candidate', workUnit: activeUnit });
  const afterRead = snapshot({
    scopeId: 'heartbeat-scope',
    used: { 'research-discovery': 7, 'research-thread-reads': 1 }
  });
  let runtimeCreations = 0;
  let researchCalls = 0;
  const stepNames = [];
  const step = {
    async do(name, options, callback) {
      stepNames.push(name);
      assert.equal(options.retries?.limit, 0);
      return callback();
    }
  };

  const outcome = await runResearchWorkflowLoop({
    step,
    envelope: initial,
    env: {},
    now,
    maxSteps: 5,
    runtimeFactory(_env, options) {
      runtimeCreations += 1;
      assert.equal(options.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 0);
      return {
        getSubrequestBudgetSnapshot() { return afterRead; },
        ports: {
          research: {
            async runCycle() {
              researchCalls += 1;
              return {
                workUnit: { ...activeUnit, completed: false },
                subrequestBudgetSnapshot: afterRead
              };
            }
          }
        }
      };
    }
  });

  assert.equal(outcome.status, 'incomplete');
  assert.equal(outcome.executedSteps, 1);
  assert.deepEqual(outcome.envelope.workUnit, activeUnit);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 1);
  assert.equal(runtimeCreations, 1);
  assert.equal(researchCalls, 1);
  assert.equal(stepNames.length, 1);
});

test('durable Workflow loop respects the 48-work-step ceiling before creating a step or runtime', async () => {
  const current = envelope({ phase: 'conversation', workUnit: { kind: 'conversation', recordId: 'conversation:ceiling' }, stepCount: 48 });
  let stepCalls = 0;
  let runtimeCalls = 0;
  const outcome = await runResearchWorkflowLoop({
    step: { async do() { stepCalls += 1; throw new Error('step must not run'); } },
    envelope: current,
    env: {},
    now,
    runtimeFactory() { runtimeCalls += 1; throw new Error('runtime must not be created'); }
  });
  assert.equal(outcome.status, 'step-ceiling');
  assert.deepEqual(outcome.envelope, current);
  assert.equal(outcome.executedSteps, 0);
  assert.equal(stepCalls, 0);
  assert.equal(runtimeCalls, 0);
});

test('the 48-work-step ceiling preserves an active unit without creating a fresh runtime', async () => {
  const activeUnit = { kind: 'conversation', recordId: 'conversation:keep-for-next-slot' };
  const current = envelope({
    phase: 'conversation',
    workUnit: activeUnit,
    stepCount: 48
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

test('completed discovery source step advances to the next planned source with the same budget snapshot', async () => {
  const heartbeatId = 'rusty-online-20261221204500000';
  const currentSnapshot = snapshot({
    scopeId: heartbeatId,
    workProfile: 'a',
    used: { 'research-discovery': 1 }
  });
  const current = envelope({
    heartbeatId,
    scopeId: heartbeatId,
    workProfile: 'a',
    phase: 'discussion-discovery',
    workUnit: { kind: 'discussion-source', recordId: heartbeatId + ':posts:new' },
    subrequestBudgetSnapshot: currentSnapshot
  });
  const repository = {
    async listResearchRecords() { return []; },
    async getSchedule() { return null; }
  };
  let runInput = null;
  const runtime = {
    researchRepository: repository,
    getSubrequestBudgetSnapshot() { return currentSnapshot; },
    ports: {
      research: {
        async runCycle(input) {
          runInput = input;
          return {
            workUnit: { completed: true },
            subrequestBudgetSnapshot: currentSnapshot
          };
        }
      }
    }
  };
  const outcome = await runResearchWorkflowUnitStep({
    envelope: current,
    env: {},
    now,
    runtimeFactory(_env, options) {
      assert.deepEqual(options.subrequestBudgetSnapshot, currentSnapshot);
      return runtime;
    }
  });
  assert.equal(typeof runInput.getSubrequestBudgetSnapshot, 'function');
  assert.deepEqual(outcome.nextWorkUnit, {
    kind: 'discussion-source',
    recordId: heartbeatId + ':posts:hot'
  });
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 1);
  assert.equal(outcome.status, 'completed');
});


test('a budget-held Profile B search ends research for this wake without finalising its scan', async () => {
  const scanId = 'scan-1797885900000-b';
  const current = envelope({
    heartbeatId: 'heartbeat-profile-b-deferred-search',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':search:broad' }
  });
  const fake = fakeRuntime({
    repository: {},
    result: async input => ({
      workUnit: { completed: true, deferredDiscoveryScanId: scanId },
      subrequestBudgetSnapshot: input.subrequestBudgetSnapshot
    })
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: current, env: {}, now, runtimeFactory: fake.factory
  });

  assert.equal(outcome.status, 'deferred',
    'a budget-held discovery scan must stop the whole same-wake research continuation');
  assert.equal(outcome.nextWorkUnit, null,
    'no further discovery or candidate work is started in the same heartbeat');
  assert.equal(outcome.envelope.phase, 'complete',
    'unrelated heartbeat phases can proceed after research is safely deferred');
  assert.ok(outcome.envelope.completedWorkUnitKeys.includes(
    'discussion-source:' + scanId + ':search:broad'
  ));
  assert.ok(!outcome.envelope.completedWorkUnitKeys.includes(
    'discussion-discovery:discussion-discovery:' + scanId
  ), 'the discovery scan is not finalised and remains due for the next heartbeat');
});

test('discovery source selection reuses one schedule-anchored scan ID across heartbeat IDs', async () => {
  const records = new Map();
  const schedules = new Map();
  const repository = {
    async getSchedule(name) { return schedules.get(name) ?? null; },
    async setSchedule(name, value) { schedules.set(name, new Date(value).toISOString()); return schedules.get(name); },
    async getResearchRecord(id) { return records.get(id) ?? null; },
    async saveResearchRecord(record) {
      const saved = { ...record };
      records.set(record.id, saved);
      return saved;
    },
    async createResearchRecordIfAbsent(record) {
      if (records.has(record.id)) return { created: false, record: records.get(record.id) };
      const saved = { ...record };
      records.set(record.id, saved);
      return { created: true, record: saved };
    },
    async listResearchRecords({ kind } = {}) {
      return [...records.values()].filter(item => !kind || item.kind === kind);
    },
    async listDueJoinedConversations() { return []; }
  };
  const observed = [];
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observed.push({ heartbeatId: input.heartbeatId, workUnit: input.workUnit });
      return {
        workUnit: { ...input.workUnit, completed: false },
        subrequestBudgetSnapshot: input.subrequestBudgetSnapshot
      };
    }
  });
  const first = await runResearchWorkflowUnitStep({
    envelope: envelope({ heartbeatId: 'heartbeat-first' }),
    env: {}, now, runtimeFactory: fake.factory
  });
  const second = await runResearchWorkflowUnitStep({
    envelope: envelope({ heartbeatId: 'heartbeat-second' }),
    env: {}, now: '2026-12-21T21:15:00.000Z', runtimeFactory: fake.factory
  });

  assert.equal(first.status, 'incomplete');
  assert.equal(second.status, 'incomplete');
  assert.equal(observed.length, 2);
  assert.equal(observed[0].heartbeatId, 'heartbeat-first');
  assert.equal(observed[1].heartbeatId, 'heartbeat-second');
  assert.equal(observed[0].workUnit.kind, 'discussion-source');
  assert.equal(observed[0].workUnit.recordId, observed[1].workUnit.recordId);
  assert.match(observed[0].workUnit.recordId, /^scan-\d+-b:posts:new$/u);
  assert.equal(records.size, 1, 'the same persisted plan is reused rather than creating a new heartbeat-scoped plan');
});


test('Profile B creates its own seven-source plan beside a saved Profile A plan at the same schedule anchor', async () => {
  const legacyScanId = 'scan-1797885000000';
  const legacyProfileAPlan = {
    id: 'discussion-source-plan:' + legacyScanId,
    kind: 'discussion-discovery-plan',
    scanId: legacyScanId,
    heartbeatId: legacyScanId,
    workProfile: 'a',
    sources: planDiscussionDiscoverySources({
      now: '2026-12-21T20:30:00.000Z', workProfile: 'a', hasSearch: true
    })
  };
  let profileBPlan = null;
  const repository = {
    async getSchedule() { return '2026-12-21T20:30:00.000Z'; },
    async getResearchRecord(id) {
      if (id === legacyProfileAPlan.id) return legacyProfileAPlan;
      if (id === profileBPlan?.id) return profileBPlan;
      return null;
    },
    async saveResearchRecord(record) {
      profileBPlan = record;
      return record;
    },
    async listResearchRecords() { return []; },
    async listDueJoinedConversations() { return []; }
  };
  let observedUnit;
  const fake = fakeRuntime({
    repository,
    result: async input => {
      observedUnit = input.workUnit;
      return {
        workUnit: { ...input.workUnit, completed: false },
        subrequestBudgetSnapshot: input.subrequestBudgetSnapshot
      };
    }
  });
  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({ heartbeatId: 'heartbeat-profile-b', workProfile: 'b' }),
    env: {}, now: '2026-12-21T21:15:00.000Z', runtimeFactory: fake.factory
  });

  const profileBScanId = legacyScanId + '-b';
  assert.equal(outcome.status, 'incomplete');
  assert.equal(profileBPlan.id, 'discussion-source-plan:' + profileBScanId);
  assert.equal(profileBPlan.scanId, profileBScanId);
  assert.equal(profileBPlan.workProfile, 'b');
  assert.equal(profileBPlan.sources.length, 7);
  assert.deepEqual(profileBPlan.sources.slice(0, 5).map(source => source.sourceId), [
    'posts:new', 'posts:hot', 'posts:rising', 'submolt:agents', 'submolt:consciousness'
  ]);
  assert.equal(profileBPlan.sources.slice(5).every(source => source.type === 'search'), true);
  assert.deepEqual(observedUnit, {
    kind: 'discussion-source',
    recordId: profileBScanId + ':posts:new'
  });
  assert.equal((await repository.getResearchRecord(legacyProfileAPlan.id)).workProfile, 'a');
});


test('selects one due RSS feed after protected discussion discovery is complete', async () => {
  const repository = {
    async listResearchRecords({ kind }) { return kind === 'feed-scan-cursor' ? [] : []; },
    async getSchedule(key) {
      if (key === 'discussions') return '2026-12-21T21:00:00.000Z';
      if (key === 'feeds:b') return null;
      return null;
    },
    async setSchedule() { return '2026-12-21T19:00:00.000Z'; },
    async getResearchRecord() { return null; },
    async saveResearchRecord() { throw new Error('no new discovery plan expected'); }
  };
  let selected;
  const fake = fakeRuntime({
    repository,
    result: async input => {
      selected = input.workUnit;
      return { workUnit: { ...input.workUnit, completed: false },
        subrequestBudgetSnapshot: input.subrequestBudgetSnapshot };
    }
  });
  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({ workProfile: 'b' }), env: {}, now, runtimeFactory: fake.factory
  });
  assert.equal(outcome.status, 'incomplete');
  assert.deepEqual(selected, { kind: 'rss-feed', recordId: 'b:openai-news' });
});


test('a budget-deferred RSS feed checkpoints this wake and retries from the same cursor next heartbeat', async () => {
  const current = envelope({
    heartbeatId: 'heartbeat-profile-b-rss-deferred',
    workProfile: 'b',
    workUnit: { kind: 'rss-feed', recordId: 'b:openai-news' }
  });
  const fake = fakeRuntime({
    repository: {},
    result: async input => ({
      workUnit: { ...input.workUnit, completed: true, deferredRssFeedId: 'openai-news' },
      subrequestBudgetSnapshot: input.subrequestBudgetSnapshot
    })
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: current, env: {}, now, runtimeFactory: fake.factory
  });

  assert.equal(outcome.status, 'deferred');
  assert.equal(outcome.nextWorkUnit, null);
  assert.equal(outcome.envelope.phase, 'complete');
  assert.ok(outcome.envelope.completedWorkUnitKeys.includes('rss-feed:b:openai-news'),
    'the durable checkpoint step is complete for this heartbeat, but the feed remains due in the saved cursor');
});
test('active RSS cursor resumes despite the ordinary schedule retry window', async () => {
  const repository = {
    async listResearchRecords({ kind }) {
      return kind === 'feed-scan-cursor' ? [{
        id: 'feed-scan-cursor:a', kind: 'feed-scan-cursor',
        status: 'active', nextFeedId: 'huggingface-blog'
      }] : [];
    },
    async getSchedule(key) {
      if (key === 'discussions') return '2026-12-21T21:00:00.000Z';
      if (key === 'feeds:a') return '2026-12-21T21:00:00.000Z';
      return null;
    },
    async setSchedule() { return '2026-12-21T19:00:00.000Z'; },
    async getResearchRecord(id) {
      return id === 'feed-scan-cursor:a' ? {
        id, kind: 'feed-scan-cursor', status: 'active', nextFeedId: 'huggingface-blog'
      } : null;
    },
    async saveResearchRecord() { throw new Error('no new discovery plan expected'); }
  };
  let selected;
  const fake = fakeRuntime({
    repository,
    result: async input => {
      selected = input.workUnit;
      return { workUnit: { ...input.workUnit, completed: false },
        subrequestBudgetSnapshot: input.subrequestBudgetSnapshot };
    }
  });
  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({ workProfile: 'a' }), env: {}, now, runtimeFactory: fake.factory
  });
  assert.equal(outcome.status, 'incomplete');
  assert.deepEqual(selected, { kind: 'rss-feed', recordId: 'a:huggingface-blog' });
});

test('durable Workflow checkpoints expose bounded conversation diagnostics without raw identifiers or error text', async () => {
  const activeUnit = { kind: 'conversation', recordId: 'conversation:diagnostic' };
  const initial = envelope({ phase: 'conversation', workUnit: activeUnit });
  const persistedSteps = [];
  const step = {
    async do(_name, _options, callback) {
      const persisted = await callback();
      persistedSteps.push(persisted);
      return persisted;
    }
  };
  const runtime = fakeRuntime({
    result: async () => ({
      workUnit: { ...activeUnit, completed: false },
      conversationsChecked: 0,
      conversationsDeferred: 1,
      jobIds: ['thread:one', 'thread:two', 'thread:one', '', null, '  notification-reply:one  ', 'Bearer private-token-must-not-be-copied'],
      warnings: [
        'conversation-check-unavailable:thread-readback-shape-unavailable',
        'conversation-check-error:worker_subrequest_budget_exhausted',
        'conversation-check:private-thread-id:Bearer private-detail'
      ],
      subrequestBudgetSnapshot: initial.subrequestBudgetSnapshot
    })
  });
  const outcome = await runResearchWorkflowLoop({
    step,
    envelope: initial,
    env: {},
    now,
    runtimeFactory: runtime.factory,
    maxSteps: 1
  });
  const expected = {
    warnings: [
      'conversation-check-unavailable:thread-readback-shape-unavailable',
      'conversation-check-error:worker_subrequest_budget_exhausted',
      'conversation-check-error'
    ],
    conversationsChecked: 0,
    conversationsDeferred: 1,
    jobIds: ['thread:one', 'thread:two', 'notification-reply:one']
  };
  assert.deepEqual(persistedSteps[0].diagnostics, expected);
  assert.deepEqual(outcome.outcomes[0].diagnostics, expected);
  assert.doesNotMatch(JSON.stringify(persistedSteps[0].diagnostics), /private-thread-id|Bearer private-detail|private-token/u);
  assert.equal(outcome.status, 'step-limit');
});


test('durable Workflow diagnostics preserve bounded opaque job IDs for heartbeat reporting', () => {
  const diagnostics = compactResearchStepDiagnostics({
    jobIds: [
      'thread:discussion-one',
      'thread:discussion-two',
      'thread:discussion-one',
      '',
      null,
      '  notification-reply:one  ',
      'Bearer private-token-must-not-be-copied'
    ]
  });
  assert.deepEqual(diagnostics.jobIds, [
    'thread:discussion-one',
    'thread:discussion-two',
    'notification-reply:one'
  ]);
  assert.doesNotMatch(JSON.stringify(diagnostics), /private-token|Bearer/u);
});


test('research workflow preserves and aggregates bounded per-source discovery outcomes', () => {
  const first = compactResearchStepDiagnostics({
    discussionSourceDiagnostics: [
      { source: 'posts:new', status: 'available', itemCount: 40, platformError: 'PRIVATE_UPSTREAM_BODY' },
      { source: 'search:broad', status: 'deferred', itemCount: 0, reason: 'discovery-request-budget-exhausted' },
      { source: 'submolt:technology', status: 'unavailable', itemCount: 0, errorCode: 'HTTP_ERROR', errorStatus: 503, platformHint: 'PRIVATE_HINT' },
      { source: 'Bearer-private-token', status: 'available', itemCount: 1 }
    ]
  });
  const second = compactResearchStepDiagnostics({
    discussionSourceDiagnostics: [
      { source: 'posts:new', status: 'unavailable', itemCount: 0, errorCode: 'HTTP_ERROR' },
      { source: 'submolt:agents', status: 'available', itemCount: 12 }
    ]
  });
  const aggregate = aggregateResearchStepDiagnostics([{ diagnostics: first }, { diagnostics: second }]);
  assert.deepEqual(aggregate.discussionSourceDiagnostics, [
    { source: 'posts:new', status: 'unavailable', itemCount: 0, errorCode: 'HTTP_ERROR' },
    { source: 'search:broad', status: 'deferred', itemCount: 0, reason: 'discovery-request-budget-exhausted' },
    { source: 'submolt:technology', status: 'unavailable', itemCount: 0, errorCode: 'HTTP_ERROR', errorStatus: 503 },
    { source: 'submolt:agents', status: 'available', itemCount: 12 }
  ]);
  assert.doesNotMatch(JSON.stringify(aggregate), /PRIVATE_UPSTREAM_BODY|PRIVATE_HINT|Bearer|private-token/u);
});


test('research workflow aggregates partial initial-comment diagnostics across bounded work units', () => {
  const first = compactResearchStepDiagnostics({
    initialCommentsDraftFailures: 1,
    initialCommentsFirstPassAccepted: 0,
    initialCommentsFirstPassFailures: 1,
    initialCommentsRepairedAccepted: 0,
    initialCommentDraftFailureReasons: { 'editorial-question-alignment-below-minimum': 1 },
    initialCommentDraftQaFailures: { 'question-alignment': 1 }
  });
  const second = compactResearchStepDiagnostics({
    initialCommentsDraftFailures: 2,
    initialCommentsFirstPassAccepted: 1,
    initialCommentsFirstPassFailures: 2,
    initialCommentsRepairedAccepted: 0,
    initialCommentDraftFailureReasons: { 'editorial-question-alignment-below-minimum': 2 },
    initialCommentDraftQaFailures: { 'question-alignment': 1, 'comment-missing-detail': 1 }
  });
  const aggregate = aggregateResearchStepDiagnostics([{ diagnostics: first }, { diagnostics: second }]);
  assert.deepEqual(aggregate, {
    initialCommentsDraftFailures: 3,
    initialCommentsFirstPassAccepted: 1,
    initialCommentsFirstPassFailures: 3,
    initialCommentsRepairedAccepted: 0,
    initialCommentDraftFailureReasons: { 'editorial-question-alignment-below-minimum': 3 },
    initialCommentDraftQaFailures: { 'question-alignment': 2, 'comment-missing-detail': 1 }
  });
});


test('research Workflow aggregates bounded candidate deferral diagnostics', () => {
  const first = compactResearchStepDiagnostics({
    discussionCandidatesDeferred: 1,
    discussionCandidateDeferredReason: 'thread-read-unavailable'
  });
  const second = compactResearchStepDiagnostics({
    discussionCandidatesDeferred: 2,
    discussionCandidateDeferredReason: 'draft-capacity-unavailable'
  });
  const aggregate = aggregateResearchStepDiagnostics([
    { diagnostics: first },
    { diagnostics: second }
  ]);
  assert.deepEqual(aggregate, {
    discussionCandidatesDeferred: 3,
    discussionCandidateDeferredReasons: {
      'thread-read-unavailable': 1,
      'draft-capacity-unavailable': 1
    }
  });
});

test('a durably deferred discussion candidate ends research for this wake', async () => {
  const candidate = {
    kind: 'discussion-candidate',
    recordId: 'discussion-candidate:deferred'
  };
  const initial = envelope({
    workProfile: 'a',
    phase: 'discussion-candidate',
    workUnit: candidate
  });
  const fake = fakeRuntime({
    repository: {},
    initialSnapshot: snapshot({ workProfile: 'a' }),
    result: async input => ({
      workUnit: {
        ...candidate,
        completed: true,
        deferred: true,
        deferredReason: 'thread-read-unavailable'
      },
      subrequestBudgetSnapshot: input.subrequestBudgetSnapshot
    })
  });

  const outcome = await runResearchWorkflowUnitStep({
    envelope: initial,
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.equal(outcome.status, 'deferred');
  assert.equal(outcome.envelope.phase, 'complete');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.nextWorkUnit, null);
  assert.ok(outcome.envelope.completedWorkUnitKeys.includes(
    'discussion-candidate:discussion-candidate:deferred'
  ));
});


test('Profile B resumes a persisted seven-source plan with protected community feeds before searches', async () => {
  const scanId = 'scan-' + Date.parse(now) + '-b';
  const planned = planDiscussionDiscoverySources({ now, workProfile: 'b', hasSearch: true });
  const legacyOrder = [
    ...planned.filter(source => source.type === 'posts'),
    ...planned.filter(source => source.type === 'search'),
    ...planned.filter(source => source.type === 'submolt')
  ];
  const completedPosts = legacyOrder
    .filter(source => source.type === 'posts')
    .map(source => 'discussion-source:' + scanId + ':' + source.sourceId);
  const plan = {
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    subjectId: scanId,
    createdAt: now,
    scanId,
    heartbeatId: scanId,
    workProfile: 'b',
    status: 'in-progress',
    sources: legacyOrder
  };
  const repository = {
    async getSchedule() { return now; },
    async getResearchRecord(id) { return id === plan.id ? structuredClone(plan) : null; },
    async saveResearchRecord(record) { return record; },
    async getNextJoinedConversationWorkUnit() { return null; },
    async getNextDiscussionCandidateWorkUnit() { return null; },
    async listRecentPublicComments() { return []; },
    async listResearchRecords() { return []; }
  };
  const observed = [];
  const fake = fakeRuntime({
    repository,
    initialSnapshot: snapshot({
      scopeId: 'heartbeat-scope',
      workProfile: 'b',
      used: { 'research-discovery': 3 }
    }),
    result: async input => {
      observed.push(input.workUnit);
      return {
        workUnit: { ...input.workUnit, completed: true },
        subrequestBudgetSnapshot: input.subrequestBudgetSnapshot
      };
    }
  });
  const outcome = await runResearchWorkflowUnitStep({
    envelope: envelope({
      workProfile: 'b',
      completedWorkUnitKeys: completedPosts,
      subrequestBudgetSnapshot: snapshot({
        scopeId: 'heartbeat-scope',
        workProfile: 'b',
        used: { 'research-discovery': 3 }
      })
    }),
    env: {},
    now,
    runtimeFactory: fake.factory
  });

  assert.equal(observed.length, 1);
  assert.match(observed[0].recordId, /submolt:/u,
    'the first pending source after global feeds must be a protected community feed');
  assert.match(outcome.envelope.workUnit?.recordId ?? '', /submolt:/u,
    'the second protected community feed must remain ahead of supplementary searches');
});
