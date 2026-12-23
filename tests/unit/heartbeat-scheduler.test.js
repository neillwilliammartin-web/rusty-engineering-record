import test from 'node:test';
import assert from 'node:assert/strict';
import { runScheduledHeartbeatStep } from '../../src/application/heartbeat-scheduler.js';
import {
  createOperationModeState,
  startOnlineMode,
  resumeOperationMode
} from '../../src/application/operation-mode.js';

function repository(initial = createOperationModeState(), initialReports = []) {
  let state = structuredClone(initial);
  if (!Number.isInteger(state.version)) state.version = 0;
  const reports = new Map(initialReports.map(report => [report.heartbeatId, structuredClone(report)]));
  const events = [];
  return {
    async getOperationModeState() { return structuredClone(state); },
    async saveOperationModeState(next, expectedVersion) {
      if (state.version !== expectedVersion) throw new Error('operation mode version conflict');
      state = { ...structuredClone(next), version: expectedVersion + 1 };
      return { saved: true, state: structuredClone(state) };
    },
    async saveOperationModeStateAfterReadLimit(next, expectedVersion) {
      if (state.version !== expectedVersion) return { saved: false, reason: 'operation mode version conflict' };
      state = { ...structuredClone(next), version: expectedVersion + 1 };
      return { saved: true, state: structuredClone(state), readbackPerformed: false };
    },
    async getHeartbeatReport(id) { return structuredClone(reports.get(id) ?? null); },
    async saveHeartbeatReport(report) { reports.set(report.heartbeatId, structuredClone(report)); return { saved: true, report: structuredClone(report) }; },
    async recordHeartbeatEvent(event) { events.push(structuredClone(event)); return { saved: true, event: structuredClone(event) }; },
    async listHeartbeatEvents(id) { return structuredClone(events.filter(event => event.heartbeatId === id)); },
    get state() { return structuredClone(state); },
    get reports() { return structuredClone([...reports.values()]); },
    get events() { return structuredClone(events); }
  };
}

test('normal timetable starts on :15 and :45 slots and persists a logical heartbeat ID', async () => {
  const store = repository();
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-07T15:15:00.000Z',
    runId: 'worker-15',
    runStep: async (input) => ({
      heartbeatReport: { status: 'completed', outcome: 'PASS', text: 'Result: PASS', finishedAt: '2026-12-07T15:15:10.000Z' },
      received: input
    })
  });
  assert.equal(result.action, 'start-normal-heartbeat');
  assert.equal(result.operationMode, 'online');
  assert.equal(result.heartbeatReport.outcome, 'PASS');
  assert.match(result.heartbeatReport.text, /Result: PASS/);
  assert.equal(result.result.received.logicalHeartbeatId, 'rusty-online-20261207151500000');
  const next = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-07T15:45:00.000Z',
    runId: 'worker-45',
    runStep: async () => ({
      heartbeatReport: { status: 'completed', finishedAt: '2026-12-07T15:45:10.000Z' }
    })
  });
  assert.equal(next.action, 'start-normal-heartbeat');
});

test('recently delayed Cron wake honours its scheduled slot but stale wakes are not replayed', async () => {
  const store = repository();
  let received;
  const delayed = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T03:16:30.000Z',
    wakeAt: '2026-12-11T03:15:00.000Z',
    runId: 'delayed-wake',
    runStep: async input => {
      received = input;
      return { heartbeatReport: { status: 'completed', finishedAt: '2026-12-11T03:16:35.000Z' } };
    }
  });
  assert.equal(delayed.action, 'start-normal-heartbeat');
  assert.equal(received.scheduledSlot, '2026-12-11T03:15:00.000Z');
  assert.equal(received.wakeSlot, '2026-12-11T03:15:00.000Z');
  assert.equal(received.workProfile, 'a');
  assert.equal(received.requireCommentPerHeartbeat, undefined);
  assert.equal(received.commentConfirmedThisWake, undefined);

  const staleStore = repository();
  const stale = await runScheduledHeartbeatStep({
    repository: staleStore,
    at: '2026-12-11T03:21:00.000Z',
    wakeAt: '2026-12-11T03:15:00.000Z',
    runId: 'stale-wake',
    runStep: async () => { throw new Error('a stale scheduled wake must not run'); }
  });
  assert.equal(stale.action, 'wait-for-normal-slot');
  assert.equal(stale.ran, false);
});

test('online heartbeat spans Worker runs and waits for the next official slot after completion', async () => {
  const state = startOnlineMode(createOperationModeState(), '2026-12-07T15:00:00.000Z');
  const store = repository(state);
  const first = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T15:00:00.000Z', runId: 'worker-1',
    runStep: async input => ({
      received: input,
      heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-07T15:00:05.000Z' }
    })
  });
  assert.equal(first.operationMode, 'online');
  assert.equal(first.result.received.logicalHeartbeatId, 'rusty-online-20261207150000000');

  const second = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T15:01:00.000Z', runId: 'worker-2',
    runStep: async input => ({
      received: input,
      heartbeatReport: { status: 'completed', finishedAt: '2026-12-07T15:01:05.000Z' }
    })
  });
  assert.equal(second.action, 'continue-logical-heartbeat');
  assert.equal(second.result.received.logicalHeartbeatId, first.result.received.logicalHeartbeatId);
  assert.equal(second.operationMode, 'online');
  assert.equal(store.state.activeLogicalHeartbeat, null);

  const wait = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T15:05:00.000Z',
    runStep: async () => { throw new Error('must not run'); }
  });
  assert.equal(wait.action, 'wait-for-normal-slot');
  assert.equal(wait.operationMode, 'online');
});

test('a :45 normal slot closes the prior heartbeat and starts its own bounded profile run', async () => {
  const oldHeartbeat = {
    id: 'rusty-online-20261207151500000',
    scheduledSlot: '2026-12-07T15:15:00.000Z',
    startedAt: '2026-12-07T15:15:00.000Z',
    mode: 'online'
  };
  const initial = createOperationModeState();
  initial.activeLogicalHeartbeat = oldHeartbeat;
  initial.pendingNormalSlots = ['2026-12-07T15:30:00.000Z'];
  initial.lastStartedSlot = oldHeartbeat.scheduledSlot;
  const oldReport = {
    heartbeatId: oldHeartbeat.id, status: 'in-progress', startedAt: oldHeartbeat.startedAt,
    updatedAt: oldHeartbeat.startedAt, finishedAt: null, problems: [], whatHappened: 'Work remains queued.'
  };
  const store = repository(initial, [oldReport]);
  await store.recordHeartbeatEvent({
    id: oldHeartbeat.id + ':unverified-reply',
    heartbeatId: oldHeartbeat.id,
    at: '2026-12-07T15:30:00.000Z',
    type: 'public-action-attempted',
    description: 'A notification reply was attempted but public readback was unavailable.',
    details: { attempted: true, actionKind: 'notification-reply', resolution: 'unavailable' }
  });
  await store.recordHeartbeatEvent({
    id: oldHeartbeat.id + ':draft-failure',
    heartbeatId: oldHeartbeat.id,
    at: '2026-12-07T15:30:01.000Z',
    type: 'research-profile-completed',
    description: 'Research completed with one initial draft rejected by the unchanged quality gate.',
    details: { profile: 'a', initialCommentsDraftFailures: 1 }
  });
  let seen;
  const due = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T15:45:00.000Z', runId: 'worker-current',
    runStep: async input => {
      seen = input;
      return { heartbeatReport: { status: 'completed', finishedAt: '2026-12-07T15:49:00.000Z' } };
    }
  });
  assert.equal(due.action, 'start-normal-heartbeat');
  assert.equal(due.logicalHeartbeatClosed, true);
  assert.equal(seen.isContinuation, false);
  assert.equal(seen.workProfile, 'b');
  assert.equal(seen.requireCommentPerHeartbeat, undefined);
  assert.equal(seen.commentConfirmedThisWake, undefined);
  assert.equal(seen.logicalHeartbeatId, 'rusty-online-20261207154500000');
  assert.deepEqual(store.state.pendingNormalSlots, []);
  const closedReport = store.reports.find(report => report.heartbeatId === oldHeartbeat.id);
  assert.equal(closedReport.status, 'completed-with-holds');
  assert.equal(closedReport.outcome, 'FAIL',
    'slot-boundary closure must derive final PASS/FAIL from saved events');
  assert.equal(closedReport.counts.publicActionsAttempted, 1);
  assert.equal(closedReport.counts.publicActionsConfirmed, 0);
  assert.equal(closedReport.counts.initialCommentsDraftFailures, 1);
  assert.deepEqual(closedReport.problems, ['logical-heartbeat-slot-window-ended']);
  assert.equal(closedReport.statusText,
    'This online heartbeat reached the end of its 30-minute :15/:45 slot. Unfinished work remains queued or held for the next heartbeat.');
  assert.match(closedReport.whatHappened, /Unfinished work remains queued or held for the next heartbeat/);
  assert.equal(store.state.activeLogicalHeartbeat, null);
});

test('slot-boundary report closure remains compatible with repositories without event history', async () => {
  const oldHeartbeat = {
    id: 'rusty-online-20261207151500000',
    scheduledSlot: '2026-12-07T15:15:00.000Z',
    startedAt: '2026-12-07T15:15:00.000Z',
    mode: 'online'
  };
  const initial = createOperationModeState();
  initial.activeLogicalHeartbeat = oldHeartbeat;
  initial.lastStartedSlot = oldHeartbeat.scheduledSlot;
  const oldReport = {
    heartbeatId: oldHeartbeat.id,
    status: 'in-progress',
    startedAt: oldHeartbeat.startedAt,
    updatedAt: oldHeartbeat.startedAt,
    finishedAt: null,
    problems: ['earlier-safe-hold'],
    whatHappened: 'Earlier work was safely held.'
  };
  const store = repository(initial, [oldReport]);
  const legacyRepository = {
    getOperationModeState: (...args) => store.getOperationModeState(...args),
    saveOperationModeState: (...args) => store.saveOperationModeState(...args),
    getHeartbeatReport: (...args) => store.getHeartbeatReport(...args),
    saveHeartbeatReport: (...args) => store.saveHeartbeatReport(...args)
  };
  await runScheduledHeartbeatStep({
    repository: legacyRepository,
    at: '2026-12-07T15:45:00.000Z',
    runId: 'legacy-report-store',
    runStep: async () => ({ heartbeatReport: { status: 'completed', finishedAt: '2026-12-07T15:45:10.000Z' } })
  });
  const closed = store.reports.find(report => report.heartbeatId === oldHeartbeat.id);
  assert.equal(closed.status, 'completed-with-holds');
  assert.deepEqual(closed.problems, ['earlier-safe-hold', 'logical-heartbeat-slot-window-ended']);
  assert.match(closed.whatHappened, /Earlier work was safely held/);
  assert.match(closed.whatHappened, /Unfinished work remains queued or held for the next heartbeat/);
});

test('an online Moltbook error is recorded and the heartbeat resumes without going offline', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T16:00:00.000Z'));
  const first = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T16:00:00.000Z',
    runStep: async () => { throw new Error('Profile check failed.'); }
  });
  assert.equal(first.action, 'step-error-kept-online');
  assert.equal(first.operationMode, 'online');
  assert.equal(first.failureStage, 'run-heartbeat-step');
  assert.match(first.sourceErrorFrame, /heartbeat-scheduler\.test\.js:\d+:\d+$/u);
  assert.doesNotMatch(first.sourceErrorFrame, /Profile check failed/u);
  assert.equal(store.state.mode, 'online');
  assert.equal(store.state.activeLogicalHeartbeat.mode, 'online');
  assert.match(store.events.at(-1).details.reason, /Profile check failed/);
  assert.equal(store.events.at(-1).details.failureStage, 'run-heartbeat-step');
  assert.match(store.events.at(-1).details.sourceErrorFrame, /heartbeat-scheduler\.test\.js:\d+:\d+$/u);

  const resumed = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T16:15:00.000Z', runId: 'worker-after-fix',
    runStep: async input => ({
      received: input,
      heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-07T16:15:10.000Z' }
    })
  });
  assert.equal(resumed.operationMode, 'online');
  assert.equal(resumed.result.received.logicalHeartbeatId, first.logicalHeartbeatId);
});

test('captures a safe application frame beyond shallow async stack wrappers', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T16:00:00.000Z'));
  const error = new Error('private provider failure text');
  error.stack = [
    'Error: private provider failure text',
    ...Array.from({ length: 12 }, (_, index) =>
      `    at async wrapper${index} (node:internal/process/task_queues:${index + 1}:1)`),
    '    at async runHeartbeat (src/application/heartbeat-engine.mjs:123:45)',
    '    at async scheduled (src/worker/scheduled-handler.js:67:89)'
  ].join('\n');
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-07T16:00:00.000Z',
    runStep: async () => { throw error; }
  });
  assert.equal(result.sourceErrorFrame, 'heartbeat-engine.mjs:123:45');
  assert.equal(store.events.at(-1).details.sourceErrorFrame, 'heartbeat-engine.mjs:123:45');
  assert.doesNotMatch(result.sourceErrorFrame, /private provider failure text/u);
});
test('captures a safe application frame from a nested cause beyond deep async wrappers', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T16:00:00.000Z'));
  const cause = new Error('private nested provider failure');
  cause.stack = [
    'Error: private nested provider failure',
    ...Array.from({ length: 40 }, (_, index) =>
      `    at async nestedWrapper${index} (node:internal/process/task_queues:${index + 1}:1)`),
    '    at async verifyEvidence (src/platform/moltbook-verification.js:222:33)'
  ].join('\n');
  const error = new Error('private outer wrapper failure');
  error.stack = [
    'Error: private outer wrapper failure',
    '    at async scheduled (node:internal/process/task_queues:1:1)'
  ].join('\n');
  error.cause = cause;

  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-07T16:00:00.000Z',
    runStep: async () => { throw error; }
  });
  assert.equal(result.sourceErrorFrame, 'moltbook-verification.js:222:33');
  assert.equal(store.events.at(-1).details.sourceErrorFrame, 'moltbook-verification.js:222:33');
  assert.doesNotMatch(result.sourceErrorFrame, /private (?:nested|outer) provider failure|wrapper failure/u);
});

test('an uncertain public action is held while Rusty remains online for the next slot', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T16:00:00.000Z'));
  const first = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T16:00:00.000Z', runId: 'worker-uncertain-action',
    runStep: async () => ({
      transportOutcome: 'timeout',
      resolution: { state: 'uncertain', retryable: false, reason: 'public-result-not-confirmed' },
      heartbeatReport: { status: 'held', outcome: 'PASS', finishedAt: '2026-12-07T16:00:20.000Z', statusText: 'One notification reply is held for public verification.' }
    })
  });
  assert.equal(first.operationMode, 'online');
  assert.equal(store.state.mode, 'online');
  assert.equal(first.heartbeatReport.outcome, 'PASS');
  assert.equal(first.heartbeatReport.status, 'held');
  assert.equal(store.state.activeLogicalHeartbeat.id, first.logicalHeartbeatId);
  assert.equal(store.state.lastLogicalHeartbeat, null);

  const next = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T16:15:00.000Z', runId: 'worker-after-uncertain-action',
    runStep: async input => ({ received: input, heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-07T16:15:10.000Z' } })
  });
  assert.equal(next.operationMode, 'online');
  assert.equal(next.logicalHeartbeatId, first.logicalHeartbeatId);
});

test('a definitive Moltbook rejection holds that action but leaves Rusty online', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T16:00:00.000Z'));
  const first = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T16:00:00.000Z', runId: 'worker-definitive-rejection',
    runStep: async () => ({
      transportOutcome: 'rejected',
      resolution: { state: 'not-visible', retryable: false, reason: 'platform-rejected' },
      profileCheck: { available: true },
      heartbeatReport: { status: 'held', outcome: 'FAIL', finishedAt: '2026-12-07T16:00:20.000Z', statusText: 'Moltbook rejected one post; this action is held.' }
    })
  });
  assert.equal(first.operationMode, 'online');
  assert.equal(store.state.mode, 'online');
  assert.equal(first.heartbeatReport.outcome, 'FAIL');
  assert.equal(first.heartbeatReport.status, 'held');
  assert.equal(store.state.activeLogicalHeartbeat.id, first.logicalHeartbeatId);
  assert.equal(store.state.lastLogicalHeartbeat, null);
});

test('live evidence never takes Rusty offline; only resource exhaustion can', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T17:00:00.000Z'));
  const first = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T17:15:00.000Z',
    runStep: async () => ({ heartbeatReport: { status: 'completed', finishedAt: '2026-12-07T17:15:10.000Z' } }),
    observationEvidence: {
      liveMoltbookVerified: true, fullCycleVerified: true,
      publicProfileVerified: true, postsVerified: true, commentsVerified: true,
      notificationsVerified: true, resourceAccountingVerified: true,
      noUnresolvedErrors: true, noUnfinishedHeartbeat: true
    }
  });
  assert.equal(first.operationMode, 'online');
  assert.equal(store.state.mode, 'online');
});

test('a generic AI/lane allowance hold does not take the whole Worker offline', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T18:00:00.000Z'));
  const result = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T18:15:00.000Z',
    runStep: async () => ({ heartbeatReport: { status: 'allowance-exhausted', finishedAt: '2026-12-07T18:15:20.000Z' } })
  });
  assert.equal(result.operationMode, 'online');
  assert.equal(store.state.mode, 'online');
  assert.equal(store.state.lastLogicalHeartbeat.status, 'completed-with-holds');
  assert.equal(store.state.lastLogicalHeartbeat.reason, 'resource-lane-allowance-exhausted');
});

test('confirmed D1 daily row-read exhaustion takes Rusty offline without another D1 read', async () => {
  const base = repository(startOnlineMode(createOperationModeState(), '2026-12-07T18:00:00.000Z'));
  let modeReads = 0;
  const store = {
    ...base,
    get state() { return base.state; },
    async getOperationModeState() {
      modeReads += 1;
      if (modeReads > 1) {
        throw Object.assign(new Error("Your account has exceeded D1's free tier daily row read limit."), { code: 7500 });
      }
      return base.getOperationModeState();
    }
  };
  const result = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T18:15:00.000Z', runId: 'worker-d1-row-read-limit',
    runStep: async () => {
      throw Object.assign(new Error("Your account has exceeded D1's free tier daily row read limit."), { code: 7500 });
    }
  });
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'offline');
  assert.equal(result.reason, 'daily-resource-allowance-exhausted');
  assert.equal(result.retryAt, '2026-12-08T00:00:00.000Z');
  assert.equal(store.state.mode, 'offline');
  assert.equal(store.state.stopReason, 'allowance-exhausted');
  assert.equal(store.state.activeLogicalHeartbeat, null);
  assert.equal(modeReads, 1, 'the exhaustion path must not issue a second D1 read');
});

test('D1 daily row-write exhaustion while reading the initial state does not take the Worker offline', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T18:00:00.000Z'));
  const exhaustedRepository = { ...store, async getOperationModeState() {
    throw new Error("Your account has exceeded D1's free tier daily row write limit.");
  }};
  let runCalls = 0;
  const result = await runScheduledHeartbeatStep({
    repository: exhaustedRepository, at: '2026-12-07T18:15:00.000Z',
    runStep: async () => { runCalls += 1; return {}; }
  });
  assert.equal(runCalls, 0);
  assert.equal(result.action, 'stop-current-wake');
  assert.equal(result.operationMode, 'online');
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.errorCode, 'RST-RES-004');
  assert.equal(result.retryAt, undefined);
});

test('nested D1 daily row-read errors are recognised through multiple causes', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T18:00:00.000Z'));
  const root = new Error('heartbeat-step-failed', {
    cause: new Error('repository-read-failed', {
      cause: Object.assign(
        new Error("Your account has exceeded D1's free tier daily row read limit."),
        { code: 7500 }
      )
    })
  });
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-07T18:15:00.000Z',
    runStep: async () => { throw root; }
  });
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'offline');
  assert.equal(result.retryAt, '2026-12-08T00:00:00.000Z');
  assert.equal(store.state.mode, 'offline');
});

test('D1 daily row-read exhaustion on the initial state read prevents the heartbeat from starting', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T18:00:00.000Z'));
  let runCalls = 0;
  const exhaustedRepository = {
    ...store,
    async getOperationModeState() {
      throw Object.assign(new Error("Your account has exceeded D1's free tier daily row read limit."), { code: 7500 });
    }
  };
  const result = await runScheduledHeartbeatStep({
    repository: exhaustedRepository, at: '2026-12-07T18:15:00.000Z',
    runStep: async () => { runCalls += 1; return {}; }
  });
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'offline');
  assert.equal(result.retryAt, '2026-12-08T00:00:00.000Z');
  assert.equal(runCalls, 0, 'no public work may begin when the durable safety state cannot be read');
});

test('an unexpected online exception is recorded without pausing or taking Rusty offline', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T15:15:00.000Z'));
  const result = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T15:15:00.000Z',
    runStep: async () => { throw new Error('Moltbook public profile could not be checked'); }
  });
  assert.equal(result.action, 'step-error-kept-online');
  assert.equal(result.reason, 'Moltbook public profile could not be checked');
  assert.equal(store.state.mode, 'online');
  assert.equal(store.state.activeLogicalHeartbeat.mode, 'online');
  const failure = store.events.find(event => event.type === 'worker-step-failed');
  assert.equal(failure.details.reason, 'Moltbook public profile could not be checked');
  assert.equal(failure.details.operationMode, 'online');
});

test('midnight does not stop an online heartbeat; the normal :15 timetable continues', async () => {
  const online = startOnlineMode(createOperationModeState(), '2026-12-07T23:30:00.000Z');
  const store = repository({
    ...online,
    activeLogicalHeartbeat: {
      id: 'rusty-online-20261207234500000',
      scheduledSlot: '2026-12-07T23:45:00.000Z',
      startedAt: '2026-12-07T23:45:00.000Z',
      mode: 'online'
    },
    lastStartedSlot: '2026-12-07T23:45:00.000Z'
  }, [{ heartbeatId: 'rusty-online-20261207234500000', status: 'in-progress', startedAt: '2026-12-07T23:45:00.000Z', updatedAt: '2026-12-07T23:59:00.000Z', whatHappened: 'Online heartbeat is still running.' }]);
  const handover = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-08T00:00:00.000Z',
    runId: 'worker-midnight-handover',
    runStep: async input => ({
      received: input,
      heartbeatReport: { status: 'completed', finishedAt: '2026-12-08T00:00:10.000Z' }
    })
  });
  assert.equal(handover.action, 'continue-logical-heartbeat');
  assert.equal(handover.operationMode, 'online');
  assert.equal(store.state.mode, 'online');
  assert.equal(store.state.activeLogicalHeartbeat, null);
  assert.equal(store.reports[0].status, 'in-progress');

  const firstOfficial = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-08T00:15:00.000Z',
    runId: 'worker-first-official',
    runStep: async input => ({
      received: input,
      heartbeatReport: { status: 'completed', finishedAt: '2026-12-08T00:15:10.000Z' }
    })
  });
  assert.equal(firstOfficial.action, 'start-normal-heartbeat');
  assert.equal(firstOfficial.operationMode, 'online');
  assert.equal(firstOfficial.result.received.scheduledSlot, '2026-12-08T00:15:00.000Z');
});

test('a stale online heartbeat closes at its 30-minute deadline and starts the current slot', async () => {
  const oldHeartbeat = { id: 'rusty-online-20261208224500000', mode: 'online', scheduledSlot: '2026-12-08T22:45:00.000Z', startedAt: '2026-12-08T22:47:10.346Z' };
  const initial = {
    ...startOnlineMode(createOperationModeState(), '2026-12-08T22:45:00.000Z'),
    activeLogicalHeartbeat: oldHeartbeat,
    pendingNormalSlots: ['2026-12-09T01:15:00.000Z']
  };
  const oldReport = { heartbeatId: oldHeartbeat.id, status: 'in-progress', startedAt: oldHeartbeat.startedAt, updatedAt: '2026-12-09T00:46:57.000Z', finishedAt: null, whatHappened: 'Online heartbeat was waiting for safe work.' };
  const store = repository(initial, [oldReport]);
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-09T01:15:00.000Z',
    runStep: async input => {
      assert.equal(input.operationMode, 'online');
      assert.equal(input.scheduledSlot, '2026-12-09T01:15:00.000Z');
      return { heartbeatReport: { status: 'in-progress' } };
    }
  });
  assert.equal(result.action, 'start-normal-heartbeat');
  assert.equal(result.logicalHeartbeatClosed, true);
  assert.equal(result.logicalHeartbeatId, 'rusty-online-20261209011500000');
  assert.equal(store.state.activeLogicalHeartbeat.mode, 'online');
  assert.equal(store.state.lastLogicalHeartbeat.id, oldHeartbeat.id);
  assert.equal(store.state.lastLogicalHeartbeat.status, 'completed-with-holds');
  assert.deepEqual(store.state.pendingNormalSlots, []);
  assert.equal(store.reports[0].status, 'completed-with-holds');
  assert.equal(store.reports[0].finishedAt, '2026-12-09T01:15:00.000Z');
});

test('three-comment cap closes the logical heartbeat so deferred comments can run on the next Cron wake', async () => {
  const store = repository();
  const first = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-09T16:15:00.000Z',
    runId: 'worker-comment-cap-first',
    runStep: async (input) => ({
      ...input,
      result: { reason: 'three-comment-per-heartbeat-limit-reached' },
      heartbeatReport: { status: 'completed', finishedAt: '2026-12-09T16:15:10.000Z' }
    })
  });
  assert.equal(first.action, 'start-normal-heartbeat');
  assert.equal(first.ran, true);
  assert.equal(store.state.activeLogicalHeartbeat, null);
  assert.equal(store.state.lastLogicalHeartbeat.status, 'completed-with-holds');
  assert.equal(store.state.lastLogicalHeartbeat.reason, 'three-comment-per-heartbeat-limit-reached');

  const second = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-09T16:45:00.000Z',
    runId: 'worker-comment-cap-second',
    runStep: async (input) => ({
      ...input,
      heartbeatReport: { status: 'completed', finishedAt: '2026-12-09T16:45:10.000Z' }
    })
  });
  assert.equal(second.action, 'start-normal-heartbeat');
  assert.equal(second.ran, true);
  assert.notEqual(second.logicalHeartbeatId, first.logicalHeartbeatId);
  assert.equal(second.result.isContinuation, false);
});



test('normal heartbeat receives a 30-minute slot deadline and closes without consuming the next profile slot', async () => {
  const store = repository();
  let received = null;
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T03:15:00.000Z',
    wakeAt: '2026-12-11T03:15:00.000Z',
    runId: 'worker-reaches-logical-heartbeat-deadline',
    runStep: async input => {
      received = input;
      return {
        logicalHeartbeatDeadlineReached: true,
        heartbeatFinishedAt: '2026-12-11T03:45:01.000Z',
        heartbeatReport: {
          status: 'completed-with-holds',
          finishedAt: '2026-12-11T03:45:01.000Z'
        }
      };
    }
  });

  assert.equal(received.deadlineAt, '2026-12-11T03:45:00.000Z');
  assert.equal(received.deadlineReason, 'logical-heartbeat-slot-window-ended');
  assert.equal(result.action, 'logical-heartbeat-slot-window-ended');
  assert.equal(result.logicalHeartbeatClosed, true);
  assert.equal(result.finishedAt, '2026-12-11T03:45:01.000Z');
  assert.equal(store.state.activeLogicalHeartbeat, null);
  assert.equal(store.state.lastLogicalHeartbeat.reason, 'logical-heartbeat-slot-window-ended');
  assert.equal(store.state.lastLogicalHeartbeat.status, 'completed-with-holds');
});

test('a normal heartbeat reaching its 30-minute slot boundary closes with holds and starts the next slot fresh', async () => {
  const oldHeartbeat = {
    id: 'rusty-online-20261209134500000',
    scheduledSlot: '2026-12-09T13:45:00.000Z',
    startedAt: '2026-12-09T13:45:00.000Z',
    mode: 'online'
  };
  const initial = createOperationModeState();
  initial.activeLogicalHeartbeat = oldHeartbeat;
  initial.lastStartedSlot = oldHeartbeat.scheduledSlot;
  const oldReport = {
    heartbeatId: oldHeartbeat.id,
    status: 'in-progress',
    startedAt: oldHeartbeat.startedAt,
    updatedAt: '2026-12-09T14:00:00.000Z',
    finishedAt: null,
    problems: [],
    stillWaiting: ['notification-reply (job saved-reply) is still waiting to be processed.'],
    whatHappened: 'Some work was waiting safely.'
  };
  const store = repository(initial, [oldReport]);
  await store.recordHeartbeatEvent({
    id: oldHeartbeat.id + ':unverified-reply',
    heartbeatId: oldHeartbeat.id,
    at: '2026-12-09T14:00:00.000Z',
    type: 'public-action-attempted',
    description: 'A notification reply was attempted but public readback was unavailable.',
    details: { attempted: true, actionKind: 'notification-reply', resolution: 'unavailable' }
  });
  await store.recordHeartbeatEvent({
    id: oldHeartbeat.id + ':draft-failure',
    heartbeatId: oldHeartbeat.id,
    at: '2026-12-09T14:00:01.000Z',
    type: 'research-profile-completed',
    description: 'Research completed with one initial draft rejected by the unchanged quality gate.',
    details: { profile: 'a', initialCommentsDraftFailures: 1 }
  });
  let received;

  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-09T14:15:00.000Z',
    runId: 'worker-after-heartbeat-slot-window',
    runStep: async input => {
      received = input;
      return { heartbeatReport: { status: 'completed', finishedAt: '2026-12-09T14:15:10.000Z' } };
    }
  });

  assert.equal(result.action, 'start-normal-heartbeat');
  assert.equal(result.ran, true);
  assert.equal(result.logicalHeartbeatClosed, true);
  assert.equal(result.logicalHeartbeatCloseReason, 'logical-heartbeat-slot-window-ended');
  assert.equal(result.closedLogicalHeartbeatId, oldHeartbeat.id);
  assert.equal(received.isContinuation, false);
  assert.notEqual(received.logicalHeartbeatId, oldHeartbeat.id);
  assert.equal(store.reports.find(report => report.heartbeatId === oldHeartbeat.id).status, 'completed-with-holds');
  assert.deepEqual(store.reports.find(report => report.heartbeatId === oldHeartbeat.id).stillWaiting,
    ['notification-reply (job saved-reply) is still waiting to be processed.']);
  assert.deepEqual(store.reports.find(report => report.heartbeatId === oldHeartbeat.id).problems,
    ['logical-heartbeat-slot-window-ended']);
  assert.equal(store.events.some(event => event.type === 'logical-heartbeat-slot-window-ended'), true, JSON.stringify(store.events));
  assert.equal(store.state.activeLogicalHeartbeat, null);
});

test('scheduled wrapper exposes public writes and conservative gaps to the Cron safety timer', async () => {
  const store = repository();
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-09T17:15:00.000Z',
    runId: 'worker-write-gap-forwarding',
    runStep: async () => ({
      publicWrites: 1,
      conservativeWriteGapStartedAt: '2026-12-09T17:15:05.000Z',
      heartbeatReport: { status: 'completed', finishedAt: '2026-12-09T17:15:05.000Z' }
    })
  });
  assert.equal(result.publicWrites, 1);
  assert.equal(result.conservativeWriteGapStartedAt, '2026-12-09T17:15:05.000Z');
});


test('each :15 and :45 logical heartbeat performs a fresh inbox check while preserving the durable cursor', async () => {
  const store = repository();
  const first = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-09T18:15:00.000Z',
    runId: 'worker-notification-check-first',
    runStep: async input => {
      assert.equal(input.isContinuation, false);
      assert.equal(input.notificationSyncSummary, null);
      return {
        notificationSync: { available: true, notificationsSeen: 4 },
        heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-09T18:15:05.000Z' }
      };
    }
  });
  assert.equal(first.operationMode, 'online');
  assert.equal(store.state.activeLogicalHeartbeat.notificationSyncSummary.available, true);
  const firstHeartbeatId = first.logicalHeartbeatId;

  let secondInput = null;
  const second = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-09T18:45:00.000Z',
    runId: 'worker-notification-check-second',
    runStep: async input => {
      secondInput = input;
      assert.equal(input.isContinuation, false);
      assert.equal(input.notificationSyncSummary, null);
      return {
        notificationSync: { available: true, notificationsSeen: 2 },
        heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-09T18:45:05.000Z' }
      };
    }
  });
  assert.equal(second.ran, true);
  assert.notEqual(second.logicalHeartbeatId, firstHeartbeatId);
  assert.equal(secondInput.wakeSlot, '2026-12-09T18:45:00.000Z');
  assert.equal(store.state.activeLogicalHeartbeat.notificationSyncSummary.wakeSlot, '2026-12-09T18:45:00.000Z');
});


test('safe-work-pending keeps the logical heartbeat open so another bounded step can run', async () => {
  const store = repository();
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-09T17:15:00.000Z',
    runId: 'worker-safe-work-pending',
    runStep: async () => ({
      status: 'safe-work-pending',
      reason: 'notification-reply-needs-a-safe-draft',
      researchProfileCompleted: 'a',
      heartbeatReport: {
        status: 'completed-with-holds',
        finishedAt: '2026-12-09T17:15:08.000Z'
      }
    })
  });

  assert.equal(result.ran, true);
  assert.equal(store.state.activeLogicalHeartbeat.id, 'rusty-online-20261209171500000');
  assert.equal(store.state.lastLogicalHeartbeat, null);
  assert.deepEqual(store.state.activeLogicalHeartbeat.completedResearchProfiles, ['a']);
});

test('normalizes second-level scheduled timestamps to one minute-stable inbox wake key', async () => {
  const store = repository();
  const first = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T04:45:50.000Z',
    wakeAt: '2026-12-11T04:45:46.000Z',
    runId: 'wake-minute-first',
    runStep: async input => {
      assert.equal(input.workProfile, 'b');
      assert.equal(input.wakeSlot, '2026-12-11T04:45:00.000Z');
      return {
        notificationSync: { available: true, wakeSlot: input.wakeSlot },
        heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-11T04:45:52.000Z' }
      };
    }
  });
  assert.equal(first.ran, true);
  assert.equal(store.state.activeLogicalHeartbeat.notificationSyncSummary.wakeSlot, '2026-12-11T04:45:00.000Z');

  let secondInput = null;
  const second = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T04:45:58.000Z',
    wakeAt: '2026-12-11T04:45:54.000Z',
    runId: 'wake-minute-continuation',
    runStep: async input => {
      secondInput = input;
      return { heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-11T04:46:00.000Z' } };
    }
  });
  assert.equal(second.action, 'continue-logical-heartbeat');
  assert.equal(secondInput.isContinuation, true);
  assert.equal(secondInput.wakeSlot, '2026-12-11T04:45:00.000Z');
  assert.equal(secondInput.notificationSyncSummary.wakeSlot, '2026-12-11T04:45:00.000Z');
});

test('A and B research profiles run in separate logical heartbeats on :15 and :45 slots', async () => {
  const store = repository();
  const first = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T03:15:05.000Z',
    wakeAt: '2026-12-11T03:15:00.000Z',
    runId: 'wake-a',
    runStep: async input => {
      assert.equal(input.workProfile, 'a');
      assert.equal(input.isContinuation, false);
      assert.deepEqual(input.researchProfilesCompleted, []);
      return {
        researchProfileCompleted: 'a',
        notificationSync: { available: true, wakeSlot: input.wakeSlot },
        heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-11T03:15:10.000Z' }
      };
    }
  });
  assert.equal(first.action, 'start-normal-heartbeat');
  const firstHeartbeatId = first.logicalHeartbeatId;
  assert.deepEqual(store.state.activeLogicalHeartbeat.completedResearchProfiles, ['a']);
  assert.equal(store.state.activeLogicalHeartbeat.notificationSyncSummary.wakeSlot, '2026-12-11T03:15:00.000Z');

  const second = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T03:45:05.000Z',
    wakeAt: '2026-12-11T03:45:00.000Z',
    runId: 'wake-b',
    runStep: async input => {
      assert.equal(input.isContinuation, false);
      assert.equal(input.workProfile, 'b');
      assert.deepEqual(input.researchProfilesCompleted, []);
      assert.equal(input.notificationSyncSummary, null);
      return {
        researchProfileCompleted: 'b',
        notificationSync: { available: true, wakeSlot: input.wakeSlot },
        heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-11T03:45:10.000Z' }
      };
    }
  });
  assert.equal(second.action, 'start-normal-heartbeat');
  assert.equal(second.logicalHeartbeatClosed, true);
  assert.notEqual(second.logicalHeartbeatId, firstHeartbeatId);
  assert.deepEqual(store.state.activeLogicalHeartbeat.completedResearchProfiles, ['b']);
  assert.equal(store.state.activeLogicalHeartbeat.notificationSyncSummary.wakeSlot, '2026-12-11T03:45:00.000Z');

  const sameWake = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T03:45:25.000Z',
    wakeAt: '2026-12-11T03:45:00.000Z',
    runId: 'wake-b-step-2',
    runStep: async input => {
      assert.deepEqual(input.researchProfilesCompleted, ['b']);
      assert.equal(input.workProfile, 'b');
      return { heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-11T03:45:30.000Z' } };
    }
  });
  assert.equal(sameWake.action, 'continue-logical-heartbeat');
});


test('held notification completion preserves the profile outcome and refreshes its stored report', async () => {
  const heartbeatId = 'rusty-online-20261211041500000';
  const store = repository(createOperationModeState(), [{
    heartbeatId, startedAt: '2026-12-11T04:15:00.000Z',
    updatedAt: '2026-12-11T04:15:10.000Z',
    finishedAt: '2026-12-11T04:15:12.000Z',
    scheduledSlot: '2026-12-11T04:15:00.000Z',
    status: 'completed-with-holds', pendingWork: [], problems: [],
    resourceUsage: {}, profileCheck: null, evidence: {}
  }]);
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T04:15:05.000Z',
    wakeAt: '2026-12-11T04:15:00.000Z',
    runId: 'profile-a-held-notification',
    runStep: async input => ({
      researchProfileAttempted: 'a',
      researchProfileCompleted: 'a',
      researchProfileStatus: 'completed-with-warnings',
      research: { initialCommentsQueued: 3, initialCommentsDraftFailures: 0, initialCommentsFirstPassAccepted: 2, initialCommentsFirstPassFailures: 1, initialCommentsRepairedAccepted: 1, feedItemsFound: 12, feedScans: [{ feedId: 'self' }], followJobsQueued: 1, followCandidatesEligible: 2, followPlanning: { status: 'checked', candidatesSeen: 7, candidatesEligible: 2, jobsQueued: 1, skipped: { alreadyFollowed: 3, insufficientEvidence: 2 } }, warnings: ['one feed unavailable'] },
      heartbeatStatus: 'safe-work-pending',
      reason: 'notification-reply-needs-a-safe-draft',
      heartbeatReport: { status: 'completed-with-holds', finishedAt: '2026-12-11T04:15:12.000Z' }
    })
  });
  assert.equal(result.ran, true);
  assert.equal(store.state.activeLogicalHeartbeat.id, 'rusty-online-20261211041500000',
    'a held notification must not close the logical heartbeat before the next profile wake');
  assert.deepEqual(store.state.activeLogicalHeartbeat.completedResearchProfiles, ['a']);
  assert.equal(store.state.activeLogicalHeartbeat.researchProfileRuns[0].status, 'completed-with-warnings');
  assert.equal(store.state.activeLogicalHeartbeat.researchProfileRuns[0].summary.feedItemsFound, 12);
  assert.equal(store.state.activeLogicalHeartbeat.researchProfileRuns[0].summary.initialCommentsFirstPassAccepted, 2);
  assert.equal(store.state.activeLogicalHeartbeat.researchProfileRuns[0].summary.initialCommentsFirstPassFailures, 1);
  assert.equal(store.state.activeLogicalHeartbeat.researchProfileRuns[0].summary.initialCommentsRepairedAccepted, 1);
  assert.equal(store.state.activeLogicalHeartbeat.researchProfileRuns[0].summary.followPlanning.jobsQueued, 1);
  const profileEvent = store.events.find(event => event.type === 'research-profile-completed' && event.details.profile === 'a');
  assert.equal(profileEvent.details.summary.initialCommentsFirstPassAccepted, 2);
  assert.equal(profileEvent.details.summary.initialCommentsFirstPassFailures, 1);
  assert.equal(profileEvent.details.summary.initialCommentsRepairedAccepted, 1);
  const storedReport = store.reports.find(report => report.heartbeatId === heartbeatId);
  assert.equal(storedReport.counts.researchProfilesAttempted, 1);
  assert.equal(storedReport.counts.researchProfilesCompleted, 1);
  assert.equal(storedReport.counts.initialCommentsFirstPassAccepted, 2);
  assert.equal(storedReport.counts.initialCommentsFirstPassFailures, 1);
  assert.equal(storedReport.counts.initialCommentsRepairedAccepted, 1);
  assert.equal(storedReport.counts.initialCommentsFirstPassAcceptancePercent, 66.7);
  assert.equal(storedReport.proof.researchProfiles[0].profile, 'a');
  assert.equal(storedReport.proof.researchProfiles[0].feedItemsFound, 12);
});

test('persists unfinished inbox pagination flags for the next bounded worker step', async () => {
  const store = repository();
  const firstSlot = '2026-12-12T09:15:00.000Z';
  await runScheduledHeartbeatStep({
    repository: store,
    at: firstSlot,
    runId: 'inbox-page-first-step',
    runStep: async input => ({
      notificationSync: {
        available: true,
        wakeSlot: input.wakeSlot,
        postsRemainingInPage: true,
        commentPagesRemaining: true,
        notificationPagesRemaining: true,
        paginationCursorUnavailable: false
      },
      heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-12T09:15:05.000Z' }
    })
  });

  const saved = store.state.activeLogicalHeartbeat.notificationSyncSummary;
  assert.equal(saved.postsRemainingInPage, true);
  assert.equal(saved.commentPagesRemaining, true);
  assert.equal(saved.notificationPagesRemaining, true);
  assert.equal(saved.paginationCursorUnavailable, false);

  let continuation = null;
  await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-12T09:15:10.000Z',
    runId: 'inbox-page-second-step',
    runStep: async input => {
      continuation = input.notificationSyncSummary;
      return { heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-12T09:15:15.000Z' } };
    }
  });
  assert.equal(continuation.postsRemainingInPage, true);
  assert.equal(continuation.commentPagesRemaining, true);
  assert.equal(continuation.notificationPagesRemaining, true);
});

test('confirmed comment is evidence but not a mandatory per-wake target', async () => {
  const store = repository();
  const slot = '2026-12-11T03:15:00.000Z';
  let firstInput;
  const first = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T03:15:10.000Z',
    wakeAt: slot,
    runId: 'comment-required-first-step',
    runStep: async input => {
      firstInput = input;
      return {
        job: { kind: 'thread-participation', id: 'visible-comment-1' },
        resolution: { state: 'visible' },
        publicWrites: 1,
        heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-11T03:15:20.000Z' }
      };
    }
  });
  assert.equal(firstInput.workProfile, 'a');
  assert.equal(firstInput.requireCommentPerHeartbeat, undefined);
  assert.equal(firstInput.commentConfirmedThisWake, undefined);
  assert.equal(first.operationMode, 'online');
  assert.equal(store.state.activeLogicalHeartbeat.commentConfirmedWakeSlots, undefined);

  let secondInput;
  await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T03:16:00.000Z',
    wakeAt: slot,
    runId: 'comment-required-second-step',
    runStep: async input => {
      secondInput = input;
      return { heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-11T03:16:05.000Z' } };
    }
  });
  assert.equal(secondInput.isContinuation, true);
  assert.equal(secondInput.requireCommentPerHeartbeat, undefined);
  assert.equal(secondInput.commentConfirmedThisWake, undefined);
});

test('readback of an older visible comment does not create a new public-write event', async () => {
  const store = repository();
  const slot = '2026-12-11T03:45:00.000Z';
  let continuation;
  await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-11T03:45:10.000Z',
    wakeAt: slot,
    runId: 'older-comment-readback',
    runStep: async input => {
      continuation = input;
      return {
        job: { kind: 'thread-participation', id: 'comment-from-previous-wake', createdAt: '2026-12-11T03:15:20.000Z' },
        resolution: { state: 'visible' },
        publicWrites: 0,
        reconciledExistingReservation: true,
        heartbeatReport: { status: 'in-progress', finishedAt: '2026-12-11T03:45:20.000Z' }
      };
    }
  });
  assert.equal(continuation.commentConfirmedThisWake, undefined);
  assert.equal(store.state.activeLogicalHeartbeat.commentConfirmedWakeSlots, undefined);
});

test('both official research slots run without a mandatory-comment gate', async () => {
  for (const [slot, profile] of [
    ['2026-12-11T03:15:00.000Z', 'a'],
    ['2026-12-11T03:45:00.000Z', 'b']
  ]) {
    const store = repository();
    let seen;
    await runScheduledHeartbeatStep({
      repository: store,
      at: new Date(Date.parse(slot) + 5_000).toISOString(),
      wakeAt: slot,
      runId: 'comment-policy-' + profile,
      runStep: async input => {
        seen = input;
        return { heartbeatReport: { status: 'in-progress', finishedAt: new Date(Date.parse(slot) + 10_000).toISOString() } };
      }
    });
    assert.equal(seen.workProfile, profile);
    assert.equal(seen.requireCommentPerHeartbeat, undefined);
    assert.equal(seen.commentConfirmedThisWake, undefined);
  }
});

test('D1 daily row-write exhaustion stops the current step and keeps the Worker online', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T18:00:00.000Z'));
  const result = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T18:15:00.000Z',
    runStep: async () => { throw new Error("Your account has exceeded D1's free tier daily row write limit."); }
  });
  assert.equal(result.action, 'step-error-kept-online');
  assert.equal(result.operationMode, 'online');
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.errorCode, 'RST-RES-004');
  assert.match(result.errorDescription, /free database saves/);
  assert.equal(store.state.mode, 'online');
  assert.equal(store.state.activeLogicalHeartbeat.id, result.logicalHeartbeatId);
  assert.equal(store.state.stopReason, null);
});

test('generic D1 error 7500 is recorded as a database fault and does not take Rusty offline', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T18:00:00.000Z'));
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-07T18:15:00.000Z',
    runStep: async () => {
      throw Object.assign(new Error('D1_ERROR: Network connection lost.'), { code: 7500 });
    }
  });
  assert.equal(result.action, 'step-error-kept-online');
  assert.equal(result.operationMode, 'online');
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.errorCode, 'RST-DB-001');
  assert.equal(store.state.mode, 'online');
  assert.equal(store.events.at(-1).type, 'worker-step-failed');
  assert.equal(store.events.at(-1).details.errorCode, 'RST-DB-001');
});

test('unexpected nested errors are classified safely without persisting exception secrets', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T16:00:00.000Z'));
  const nested = Object.assign(new Error('Bearer live-secret-token'), {
    code: 'Bearer live-secret-token',
    cause: Object.assign(new Error('socket reset'), { code: 'ECONNRESET' })
  });
  const result = await runScheduledHeartbeatStep({
    repository: store,
    at: '2026-12-07T16:00:00.000Z',
    runStep: async () => { throw nested; }
  });
  assert.equal(result.action, 'step-error-kept-online');
  const failure = store.events.find(event => event.type === 'worker-step-failed');
  assert.equal(failure.details.reason, 'unclassified-runtime-error');
  assert.equal(failure.details.sourceErrorCode, 'ECONNRESET');
  assert.equal(failure.details.errorCode, 'RST-NET-005');
  assert.doesNotMatch(JSON.stringify(failure), /live-secret-token|Bearer/);
});

test('nested known transport causes are classified without persisting raw exception text', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T15:15:00.000Z'));
  const deepest = Object.assign(new Error('socket reset details must not be saved'), { code: 'ECONNRESET' });
  const middle = new Error('nested provider output must not be saved', { cause: deepest });
  const outer = Object.assign(new Error('Bearer secret-token raw provider output'), {
    code: 'untrusted-provider-code',
    cause: middle
  });
  const result = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T15:15:00.000Z',
    runStep: async () => { throw outer; }
  });
  assert.equal(result.action, 'step-error-kept-online');
  const failure = store.events.find(event => event.type === 'worker-step-failed');
  assert.equal(failure.details.errorCode, 'RST-NET-005');
  assert.equal(failure.details.sourceErrorCode, 'ECONNRESET');
  assert.equal(failure.details.reason, 'unclassified-runtime-error');
  const saved = JSON.stringify(failure);
  assert.doesNotMatch(saved, /secret-token|raw provider output|socket reset details|nested provider output|untrusted-provider-code/u);
});

test('unknown worker-step causes use RST-UNK-001 and reject forged canonical source codes', async () => {
  const store = repository(startOnlineMode(createOperationModeState(), '2026-12-07T15:15:00.000Z'));
  const outer = Object.assign(new Error('private provider response must not be saved'), {
    code: 'RST-FAKE-999'
  });
  const result = await runScheduledHeartbeatStep({
    repository: store, at: '2026-12-07T15:15:00.000Z',
    runStep: async () => { throw outer; }
  });
  assert.equal(result.action, 'step-error-kept-online');
  const failure = store.events.find(event => event.type === 'worker-step-failed');
  assert.equal(failure.details.errorCode, 'RST-RUN-001');
  assert.equal(failure.details.errorCategory, 'runtime');
  assert.equal(failure.details.sourceErrorCode, null);
  assert.equal(failure.details.reason, 'unclassified-runtime-error');
  assert.doesNotMatch(JSON.stringify(failure), /private provider response|RST-FAKE-999/u);
});
