import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduledHandler, classifyScheduledError } from '../../src/worker/scheduled-handler.js';

function tick(scheduledTime = Date.parse('2026-12-09T09:15:00.000Z')) {
  return { cron: '15,45 * * * *', scheduledTime };
}

// The Worker runs at :15/:45; the account-wide usage poller remains a separate :10/:40 schedule.
test('workflow-required Cron wake creates one deterministic durable instance without constructing the legacy runtime', async () => {
  const created = [];
  let runtimeCreated = false;
  const events = [];
  const workflow = {
    async create(options) { created.push(options); return { id: options.id }; },
    async get() { throw new Error('get must not run after a successful create'); }
  };
  const scheduledTime = Date.parse('2026-12-22T04:15:00.000Z');
  const handler = createScheduledHandler({
    createRuntime: async () => { runtimeCreated = true; throw new Error('legacy runtime must not be constructed'); },
    preflight: null,
    logger: { info(entry) { events.push(entry); }, error(entry) { events.push(entry); } }
  });
  const result = await handler(tick(scheduledTime), { RUSTY_WORKFLOW_REQUIRED: 'true', RUSTY_RESEARCH_WORKFLOW: workflow });
  const expectedId = 'rusty-online-20261222041500000';
  assert.equal(runtimeCreated, false);
  assert.equal(created.length, 1);
  assert.deepEqual(created[0], { id: expectedId, params: { heartbeatId: expectedId, scheduledAt: '2026-12-22T04:15:00.000Z', workProfile: 'a', preflightD1Usage: { version: 1, rowsRead: 0, rowsWritten: 0, queryCount: 0, unknownMetadataCount: 0, status: 'complete', queryCosts: [], queryCostCount: 0, queryCostSummaryIncomplete: false } } });
  assert.equal(result.action, 'workflow-started');
  assert.equal(result.heartbeatStatus, 'workflow-started');
  assert.equal(result.logicalHeartbeatId, expectedId);
  assert.equal(result.workflowInstanceId, expectedId);
  assert.equal(result.workflowDuplicate, false);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.stepBatch.stepCount, 0);
  assert.equal(events.length, 1);
  assert.equal(events[0].event, 'rusty-workflow-instance-started');
  assert.equal(events[0].workflowInstanceId, expectedId);
});

test('workflow-required Cron wake normalises second-level delivery delay to the natural :15 and :45 slots', async () => {
  for (const [scheduledTime, expectedAt, expectedId, profile] of [
    [Date.parse('2026-12-22T04:15:46.000Z'), '2026-12-22T04:15:00.000Z', 'rusty-online-20261222041500000', 'a'],
    [Date.parse('2026-12-22T04:45:46.000Z'), '2026-12-22T04:45:00.000Z', 'rusty-online-20261222044500000', 'b']
  ]) {
    let created = null;
    const handler = createScheduledHandler({
      createRuntime: async () => { throw new Error('legacy runtime must not run'); },
      preflight: null,
      logger: null
    });
    const result = await handler(tick(scheduledTime), {
      RUSTY_WORKFLOW_REQUIRED: 'true',
      RUSTY_RESEARCH_WORKFLOW: {
        async create(options) { created = options; return { id: options.id }; },
        async get() { throw new Error('unexpected get'); }
      }
    });
    assert.equal(created.params.scheduledAt, expectedAt);
    assert.equal(created.params.heartbeatId, expectedId);
    assert.equal(created.params.workProfile, profile);
    assert.equal(result.action, 'workflow-started');
  }
});

test('workflow-required Cron wake maps the :45 slot to Profile B', async () => {
  let params;
  const scheduledTime = Date.parse('2026-12-22T04:45:00.000Z');
  const handler = createScheduledHandler({ createRuntime: async () => { throw new Error('legacy runtime must not run'); }, preflight: null, logger: null });
  const result = await handler(tick(scheduledTime), {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_RESEARCH_WORKFLOW: {
      async create(options) { params = options.params; return { id: options.id }; },
      async get() { throw new Error('unexpected get'); }
    }
  });
  assert.equal(params.workProfile, 'b');
  assert.equal(params.heartbeatId, 'rusty-online-20261222044500000');
  assert.equal(result.action, 'workflow-started');
});

test('a replayed workflow-required Cron delivery reuses the existing deterministic instance without creating a second one', async () => {
  let createCalls = 0;
  let getCalls = 0;
  const events = [];
  const scheduledTime = Date.parse('2026-12-22T04:15:00.000Z');
  const id = 'rusty-online-20261222041500000';
  const handler = createScheduledHandler({ createRuntime: async () => { throw new Error('legacy runtime must not run'); }, preflight: null, logger: { info(entry) { events.push(entry); }, error(entry) { events.push(entry); } } });
  const result = await handler(tick(scheduledTime), {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_RESEARCH_WORKFLOW: {
      async create() { createCalls += 1; throw new Error('Cloudflare conflict (instance.already_exists)'); },
      async get(instanceId) { getCalls += 1; assert.equal(instanceId, id); return { id, async status() { return { status: 'running' }; } }; }
    }
  });
  assert.equal(createCalls, 1);
  assert.equal(getCalls, 1);
  assert.equal(result.action, 'workflow-already-exists');
  assert.equal(result.workflowDuplicate, true);
  assert.equal(result.workflowStatus, 'running');
  assert.equal(result.workflowInstanceId, id);
  assert.equal(result.publicWrites, null, 'duplicate Workflow public-write count is unknown until its result is read');
  assert.equal(result.stepBatch.publicWrites, null);
  assert.equal(events.length, 1);
  assert.equal(events[0].duplicate, true);
});

test('workflow-required Cron wake fails closed when its binding is missing and never falls back to the legacy runtime', async () => {
  let runtimeCreated = false;
  const handler = createScheduledHandler({ createRuntime: async () => { runtimeCreated = true; return { async runScheduledStep() { return { ran: true }; } }; }, preflight: null, logger: null });
  const result = await handler(tick(Date.parse('2026-12-22T04:15:00.000Z')), { RUSTY_WORKFLOW_REQUIRED: 'true' });
  assert.equal(runtimeCreated, false);
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.reason, 'workflow-binding-unavailable');
  assert.equal(result.publicWrites, 0);
});

test('workflow-required Cron wake rejects non-natural scheduled minutes without creating an instance', async () => {
  let createCalls = 0;
  const handler = createScheduledHandler({ createRuntime: async () => { throw new Error('legacy runtime must not run'); }, preflight: null, logger: null });
  const result = await handler(tick(Date.parse('2026-12-22T04:30:00.000Z')), {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_RESEARCH_WORKFLOW: { async create() { createCalls += 1; return { id: 'unexpected' }; }, async get() { throw new Error('unexpected get'); } }
  });
  assert.equal(createCalls, 0);
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.reason, 'workflow-schedule-invalid');
});

test('workflow-required Cron preflight holds emit a truthful status-only heartbeat without creating a Workflow', async () => {
  let createCalls = 0;
  const logs = [];
  const handler = createScheduledHandler({
    createRuntime: async () => { throw new Error('legacy runtime must not run'); },
    preflight: async () => ({ skip: true, result: { ran: false, action: 'stay-off', operationMode: 'off', heartbeatStatus: 'stay-off', publicWrites: 0 } }),
    logger: { info(entry) { logs.push(entry); } }
  });
  const result = await handler(tick(Date.parse('2026-12-22T04:15:00.000Z')), {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_RESEARCH_WORKFLOW: { async create() { createCalls += 1; return { id: 'unexpected' }; }, async get() { throw new Error('unexpected get'); } }
  });
  assert.equal(createCalls, 0);
  assert.equal(result.action, 'stay-off');
  assert.equal(result.preflight, true);
  assert.equal(result.statusOnly, true);
  assert.equal(result.workflowStarted, false);
  assert.equal(result.heartbeatId, 'rusty-online-20261222041500000');
  assert.equal(logs.length, 1);
  assert.equal(logs[0].statusOnly, true);
  assert.equal(logs[0].workflowStarted, false);
  assert.equal(logs[0].heartbeatId, 'rusty-online-20261222041500000');
});

test('stale D1 preflight creates one deterministic status-only Workflow instead of suppressing the heartbeat', async () => {
  let createCalls = 0;
  let getCalls = 0;
  let workflowParams = null;
  let preflightCalls = 0;
  const logs = [];
  const handler = createScheduledHandler({
    createRuntime: async () => { throw new Error('legacy runtime must not start'); },
    preflight: async () => {
      preflightCalls += 1;
      if (preflightCalls === 1) {
        return {
          skip: true,
          result: {
            ran: false,
            action: 'stay-off',
            operationMode: 'online',
            heartbeatStatus: 'd1-budget-deferred',
            publicWrites: 0,
            reason: 'd1-account-usage-snapshot-stale',
            errorCode: 'RST-RES-006',
            severity: 'warning',
            retryable: true
          }
        };
      }
      return { skip: false, d1Reservation: { version: 1, heartbeatId: 'reserved-on-duplicate' } };
    },
    logger: { info(entry) { logs.push(entry); } }
  });
  const env = {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_RESEARCH_WORKFLOW: {
      async create(args) {
        createCalls += 1;
        if (createCalls > 1) throw new Error('Workflow instance already exists (instance.already_exists)');
        workflowParams = args.params;
        return { id: args.id };
      },
      async get(id) {
        getCalls += 1;
        return { id, async status() { return { status: 'complete' }; } };
      }
    }
  };
  const controller = tick(Date.parse('2026-12-22T04:15:00.000Z'));
  const result = await handler(controller, env);
  const duplicate = await handler(controller, env);

  assert.equal(createCalls, 2);
  assert.equal(getCalls, 1);
  assert.equal(workflowParams.heartbeatId, 'rusty-online-20261222041500000');
  assert.equal(workflowParams.preflightD1Reservation, undefined);
  assert.deepEqual(workflowParams.d1WorkAdmission, {
    status: 'held',
    reason: 'd1-account-usage-snapshot-stale',
    errorCode: 'RST-RES-006',
    resumeCondition: 'fresh-account-wide-d1-snapshot'
  });
  assert.equal(result.statusOnly, true);
  assert.equal(result.workflowStarted, true);
  assert.equal(result.workflowD1WorkStarted, false);
  assert.equal(result.publicActionsStarted, false);
  assert.equal(result.reportDurability, 'cloudflare-worker-observability');
  assert.equal(result.resumeCondition, 'fresh-account-wide-d1-snapshot');
  assert.equal(result.heartbeatStatus, 'workflow-started-with-work-held');
  assert.equal(result.publicWrites, 0);
  assert.equal(duplicate.heartbeatStatus, 'workflow-already-exists');
  assert.equal(duplicate.d1WorkAdmissionStatus, 'existing-instance');
  assert.equal(duplicate.statusOnly, null);
  assert.equal(duplicate.workflowD1WorkStarted, null);
  assert.equal(duplicate.publicActionsStarted, null);
  assert.equal(duplicate.publicWrites, null);
  assert.equal(duplicate.stepBatch.publicWrites, null);
  assert.equal(logs.length, 2);
  assert.equal(logs[0].event, 'rusty-workflow-instance-started');
  assert.equal(logs[0].d1WorkAdmissionStatus, 'held');
  assert.equal(logs[0].resumeCondition, 'fresh-account-wide-d1-snapshot');
  assert.equal(logs[1].d1WorkAdmissionStatus, 'existing-instance');
});

test('non-duplicate Workflow creation errors stop the wake without falling back to legacy work', async () => {
  let runtimeCreated = false;
  let getCalls = 0;
  const handler = createScheduledHandler({ createRuntime: async () => { runtimeCreated = true; return { async runScheduledStep() { return { ran: true }; } }; }, preflight: null, logger: null });
  const result = await handler(tick(Date.parse('2026-12-22T04:15:00.000Z')), {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_RESEARCH_WORKFLOW: { async create() { throw new Error('Cloudflare network unavailable'); }, async get() { getCalls += 1; throw new Error('must not look up'); } }
  });
  assert.equal(runtimeCreated, false);
  assert.equal(getCalls, 0);
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.reason, 'workflow-create-failed');
});

test('one Cron wake can run the bounded saved-step batch with a full 21-second gap after public writes', async () => {
  const calls = [];
  const sleeps = [];
  const results = [
    { ran: true, publicWrites: 1, heartbeatReport: { status: 'in-progress' }, logicalHeartbeatId: 'rusty-normal-1' },
    { ran: true, publicWrites: 1, heartbeatReport: { status: 'in-progress' }, logicalHeartbeatId: 'rusty-normal-1' },
    { ran: true, publicWrites: 1, heartbeatReport: { status: 'in-progress' }, logicalHeartbeatId: 'rusty-normal-1' },
    { ran: true, publicWrites: 0, heartbeatReport: { status: 'completed' }, logicalHeartbeatId: 'rusty-normal-1' }
  ];
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep(input) {
        calls.push(input);
        return results[calls.length - 1];
      }
    }),
    logger: null,
    maxStepsPerCron: 4,
    sleep: async (milliseconds) => { sleeps.push(milliseconds); }
  });
  const result = await handler(tick(), {});
  assert.equal(calls.length, 4);
  assert.deepEqual(calls.map((call) => call.stepIndex), [0, 1, 2, 3]);
  assert.deepEqual(calls.map((call) => call.scheduledTime), Array(4).fill(tick().scheduledTime));
  assert.equal(new Set(calls.map((call) => call.runId)).size, 4);
  assert.deepEqual(sleeps, [21_000, 21_000, 21_000]);
  assert.deepEqual(result.stepBatch, {
    stepCount: 4,
    publicWrites: 3,
    maxStepsPerCron: 4,
    publicWriteGapMs: 21_000,
    finished: true
  });
});

test('replayed Cron deliveries at the same scheduled time get distinct worker run IDs', async () => {
  const runIds = [];
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep({ runId }) {
        runIds.push(runId);
        return { ran: false, action: 'wait-for-normal-slot', publicWrites: 0 };
      }
    }),
    logger: null
  });
  const controller = tick(Date.parse('2026-12-10T10:15:00.000Z'));
  await handler(controller, {});
  await handler(controller, {});
  assert.equal(runIds.length, 2);
  assert.notEqual(runIds[0], runIds[1]);
  assert.match(runIds[0], /^rusty-worker-\d+-[0-9a-f-]{36}-step-1$/);
  assert.match(runIds[1], /^rusty-worker-\d+-[0-9a-f-]{36}-step-1$/);
});

test('the scheduled handler does not run a second step after the saved heartbeat is complete', async () => {
  let calls = 0;
  let waits = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        return { ran: true, publicWrites: 1, heartbeatStatus: 'completed' };
      }
    }),
    logger: null,
    sleep: async () => { waits += 1; }
  });
  const result = await handler(tick(), {});
  assert.equal(calls, 1);
  assert.equal(waits, 0);
  assert.equal(result.stepBatch.finished, true);
});

test('the scheduled handler stops on a failed step and never tries a blind extra action', async () => {
  let calls = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        return { ran: true, publicWrites: 0, heartbeatReport: { status: 'failed' } };
      }
    }),
    logger: null,
    sleep: async () => {}
  });
  await handler(tick(), {});
  assert.equal(calls, 1);
});

test('the scheduled handler rejects the retired fifteen-minute observation schedule', async () => {
  let runtimeCreated = false;
  const handler = createScheduledHandler({
    createRuntime: async () => {
      runtimeCreated = true;
      return { async runScheduledStep() { return { ran: false, status: 'idle' }; } };
    },
    logger: null,
    sleep: async () => {}
  });
  await assert.rejects(handler({
    cron: '*/15 * * * *',
    scheduledTime: Date.parse('2026-12-09T16:30:00.000Z')
  }, {}), /unexpected Cron expression/u);
  assert.equal(runtimeCreated, false);
});

test('the scheduled handler rejects unsafe batch settings', () => {
  assert.throws(() => createScheduledHandler({
    createRuntime: async () => ({}), maxStepsPerCron: 0
  }), /maxStepsPerCron/u);
  assert.throws(() => createScheduledHandler({
    createRuntime: async () => ({}), publicWriteGapMs: 20_999
  }), /at least 21000/u);
});


test('the scheduled handler continues after a safe hold so independent work gets another bounded step', async () => {
  let calls = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        return calls === 1
          ? {
              ran: true,
              status: 'safe-work-pending',
              heartbeatStatus: 'completed-with-holds',
              heartbeatReport: { status: 'completed-with-holds' }
            }
          : {
              ran: true,
              status: 'completed',
              heartbeatStatus: 'completed',
              heartbeatReport: { status: 'completed' }
            };
      }
    }),
    logger: null,
    maxStepsPerCron: 4,
    sleep: async () => {}
  });
  const result = await handler(tick(), {});
  assert.equal(calls, 2);
  assert.equal(result.stepBatch.stepCount, 2);
});

test('a safe preflight can skip runtime creation while the operation mode is off', async () => {
  let runtimeCreations = 0;
  const logs = [];
  const handler = createScheduledHandler({
    createRuntime: async () => {
      runtimeCreations += 1;
      throw new Error('the heavy runtime must not be created while off');
    },
    preflight: async ({ env, controller, maxStepsPerCron }) => {
      assert.equal(env.off, true);
      assert.equal(controller.cron, '15,45 * * * *');
      assert.equal(maxStepsPerCron, 2);
      return {
        skip: true,
        result: {
          ran: false,
          action: 'stay-off',
          operationMode: 'off',
          heartbeatStatus: 'stay-off',
          publicWrites: 0
        }
      };
    },
    logger: { info(entry) { logs.push(entry); } }
  });

  const result = await handler(
    { cron: '15,45 * * * *', scheduledTime: 1_797_000_300_000 },
    { off: true }
  );

  assert.equal(runtimeCreations, 0);
  assert.equal(result.preflight, true);
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'off');
  assert.equal(result.stepBatch.stepCount, 0);
  assert.equal(result.stepBatch.publicWrites, 0);
  assert.equal(result.stepBatch.maxStepsPerCron, 2);
  assert.deepEqual(result.steps, []);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].preflight, true);
  assert.equal(logs[0].action, 'stay-off');
});

test('a failed preflight fails open and still runs the normal runtime', async () => {
  let runtimeCreations = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => {
      runtimeCreations += 1;
      return {
        async runScheduledStep() {
          return { ran: true, action: 'normal-work', heartbeatStatus: 'completed', heartbeatReport: { status: 'completed' }, publicWrites: 0 };
        }
      };
    },
    preflight: async () => {
      throw new Error('temporary D1 read failure');
    },
    logger: null
  });

  const result = await handler(
    { cron: '15,45 * * * *', scheduledTime: 1_797_000_300_000 },
    { DB: {} }
  );

  assert.equal(runtimeCreations, 1);
  assert.equal(result.action, 'normal-work');
  assert.equal(result.heartbeatStatus, 'completed');
  assert.equal(result.stepBatch.stepCount, 1);
});


test('the scheduled handler continues after a held action so unrelated work can run', async () => {
  let calls = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        if (calls === 1) {
          return {
            ran: true,
            status: 'processed',
            publicWrites: 0,
            transportOutcome: 'disabled',
            heartbeatStatus: 'held',
            heartbeatReport: { status: 'held', statusText: 'One reply remains safely held.' }
          };
        }
        return {
          ran: true,
          status: 'processed',
          publicWrites: 0,
          transportOutcome: 'disabled',
          heartbeatStatus: 'completed',
          heartbeatReport: { status: 'completed', statusText: 'Independent research work completed.' }
        };
      }
    }),
    logger: null,
    maxStepsPerCron: 4,
    sleep: async () => {}
  });
  const result = await handler(tick(), {});
  assert.equal(calls, 2);
  assert.equal(result.stepBatch.stepCount, 2);
  assert.equal(result.stepBatch.publicWrites, 0);
  assert.equal(result.heartbeatStatus, 'completed');
});


test('a confirmed D1 daily row-read limit thrown by preflight returns OFFLINE before runtime construction', async () => {
  let runtimeCreations = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => {
      runtimeCreations += 1;
      throw new Error('runtime must not start after D1 exhaustion');
    },
    preflight: async () => {
      throw new Error('scheduled-preflight-wrapper', {
        cause: new Error('repository-adapter-wrapper', {
          cause: Object.assign(
            new Error("D1_ERROR: Your account has Your account has exceeded D1's free tier daily row read limit."),
            { code: 7500 }
          )
        })
      });
    },
    logger: null
  });
  const result = await handler(tick(Date.parse('2026-12-15T16:15:46.000Z')), {});
  assert.equal(runtimeCreations, 0);
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'offline');
  assert.equal(result.heartbeatStatus, 'allowance-exhausted');
  assert.equal(result.offUntil, '2026-12-16T00:00:00.000Z');
  assert.equal(result.stepBatch.stepCount, 0);
  assert.equal(result.stepBatch.publicWrites, 0);
});

test('a confirmed D1 daily row-read limit during a runtime step becomes OFFLINE and stops the Cron batch', async () => {
  let calls = 0;
  const handler = createScheduledHandler({
    preflight: async () => null,
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        throw Object.assign(
          new Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit."),
          { code: 7500 }
        );
      }
    }),
    logger: null,
    maxStepsPerCron: 4,
    sleep: async () => { throw new Error('no further step or wait is allowed'); }
  });
  const result = await handler(tick(Date.parse('2026-12-15T16:15:46.000Z')), {});
  assert.equal(calls, 1);
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'offline');
  assert.equal(result.heartbeatStatus, 'allowance-exhausted');
  assert.equal(result.reason, 'Cloudflare D1 daily row-read allowance exhausted');
  assert.equal(result.offUntil, '2026-12-16T00:00:00.000Z');
  assert.equal(result.stepBatch.stepCount, 1);
  assert.equal(result.stepBatch.publicWrites, 0);
  assert.equal(result.steps[0].ran, false);
});

test('a confirmed D1 daily row-read limit during runtime construction becomes OFFLINE without running a step', async () => {
  let stepCalls = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => {
      throw Object.assign(
        new Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit."),
        { code: 7500 }
      );
    },
    logger: null
  });
  const result = await handler(tick(Date.parse('2026-12-15T16:15:46.000Z')), {});
  assert.equal(stepCalls, 0);
  assert.equal(result.operationMode, 'offline');
  assert.equal(result.heartbeatStatus, 'allowance-exhausted');
  assert.equal(result.offUntil, '2026-12-16T00:00:00.000Z');
  assert.equal(result.stepBatch.stepCount, 0);
});


test('unexpected runtime startup failures are returned and logged with a stable plain-English error code', async () => {
  const errors = [];
  const handler = createScheduledHandler({
    createRuntime: async () => { throw new Error('runtime boot exploded'); },
    logger: {
      info() {},
      error(entry) { errors.push(entry); }
    }
  });
  const result = await handler(tick(), {});
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.errorCode, 'RST-UNK-001');
  assert.equal(result.errorDescription, 'Something went wrong, but the cause is not known yet.');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].event, 'rusty-error-detected');
  assert.equal(errors[0].stage, 'runtime-start');
  assert.equal(errors[0].errorCode, 'RST-UNK-001');
  assert.equal(errors[0].affectedTask, 'runtime-start');
  assert.equal(errors[0].nextStep, 'The cause needs checking before Rusty tries this work again.');
  assert.equal(errors[0].resolutionStatus, 'open');
});

test('unexpected heartbeat step failures are logged and stop the current wake safely', async () => {
  const errors = [];
  let calls = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        throw new Error('step crashed');
      }
    }),
    logger: {
      info() {},
      error(entry) { errors.push(entry); }
    },
    sleep: async () => {}
  });
  const result = await handler(tick(), {});
  assert.equal(calls, 1);
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.errorCode, 'RST-UNK-001');
  assert.equal(result.stepBatch.stepCount, 1);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].stage, 'heartbeat-step');
  assert.equal(errors[0].errorDescription, 'Something went wrong, but the cause is not known yet.');
});

test('a confirmed D1 daily read limit is reported as resource exhaustion, not a software fault', async () => {
  const errors = [];
  const handler = createScheduledHandler({
    createRuntime: async () => {
      throw new Error("Your account has exceeded D1's free tier daily row read limit");
    },
    logger: {
      info() {},
      error(entry) { errors.push(entry); }
    }
  });
  const result = await handler(tick(), {});
  assert.equal(result.heartbeatStatus, 'allowance-exhausted');
  assert.equal(result.errorCode, 'RST-RES-001');
  assert.match(result.errorDescription, /free database reads/);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].errorCode, 'RST-RES-001');
  assert.equal(errors[0].errorCategory, 'resource');
});

test('a failed preflight is plainly recorded while normal safety checks continue', async () => {
  const errors = [];
  let steps = 0;
  const handler = createScheduledHandler({
    preflight: async () => { throw new Error('preflight check failed'); },
    createRuntime: async () => ({
      async runScheduledStep() {
        steps += 1;
        return { ran: false, action: 'wait-for-normal-slot', publicWrites: 0 };
      }
    }),
    logger: {
      info() {},
      error(entry) { errors.push(entry); }
    }
  });
  const result = await handler(tick(), {});
  assert.equal(steps, 1);
  assert.equal(result.heartbeatStatus, undefined);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].errorCode, 'RST-RUN-005');
  assert.equal(errors[0].errorDescription, 'Rusty could not check whether it was safe to start this work.');
});


test('a confirmed D1 daily row-write limit stops the current wake but keeps Rusty online', async () => {
  const handler = createScheduledHandler({
    createRuntime: async () => {
      throw new Error("D1_ERROR: Your account has exceeded D1's free tier daily row write limit.");
    },
    logger: null
  });
  const result = await handler(tick(Date.parse('2026-12-15T16:15:46.000Z')), {});
  assert.equal(result.action, 'stop-current-wake');
  assert.equal(result.operationMode, 'online');
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.errorCode, 'RST-RES-004');
  assert.match(result.errorDescription, /free database saves/);
  assert.equal(result.resource, 'Cloudflare D1 daily row-write allowance');
  assert.equal(result.resourceResetAt, '2026-12-16T00:00:00.000Z');
  assert.equal(result.offUntil, undefined);
});

test('generic D1 error 7500 is a database fault, not proof of daily exhaustion', async () => {
  const handler = createScheduledHandler({
    createRuntime: async () => {
      throw Object.assign(new Error('D1_ERROR: Network connection lost.'), { code: 7500 });
    },
    logger: null
  });
  const result = await handler(tick(), {});
  assert.equal(result.operationMode, 'online');
  assert.equal(result.heartbeatStatus, 'failed');
  assert.equal(result.errorCode, 'RST-DB-001');
  assert.notEqual(result.heartbeatStatus, 'allowance-exhausted');
});


test('scheduled handler logs safe discussion drafting outcomes without exposing rejected text', async () => {
  const events = [];
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        return {
          ran: true,
          publicWrites: 0,
          logicalHeartbeatId: 'research-diagnostics-heartbeat',
          heartbeatStatus: 'in-progress',
          heartbeatReport: {
            status: 'in-progress',
            counts: {
              scheduledPostModels: ['@cf/google/gemma-4-26b-a4b-it'],
              scheduledPostQaFailures: { personality: 1 },
              scheduledPostFailedCategories: { personality: 1 },
              scheduledPostEditorialScores: { personality: 1.5, readerValue: 2 }
            }
          },
          result: {
            researchProfileAttempted: 'a',
            researchProfileStatus: 'completed',
            research: {
              discussionsFound: 18,
            initialThreadsChecked: 3,
            initialCommentsQueued: 2,
            initialCommentsSkipped: 1,
            initialCommentsDraftFailures: 1,
            initialCommentsFirstPassAccepted: 0,
            initialCommentsFirstPassFailures: 2,
            initialCommentsRepairedAccepted: 2,
            initialCommentDraftFailureReasons: {
              'writing-quality-rejected': 2,
              'ai-request-failed': 1,
              'raw provider text': 99
            },
            initialCommentDraftQaFailures: {
              'editorial-reader-value-below-minimum': 2
            },
            feedScans: [
              { feedId: 'feed-one', lane: 'owner_factory', itemCount: 2, status: 'checked' },
              { feedId: 'feed-two', lane: 'owner_stocks_shares', itemCount: 0, status: 'deferred', errorCode: 'PROTECTED_SUBREQUEST_LANE_EXHAUSTED', budgetName: 'research-optional', budgetLimit: 4, budgetUsed: 4, requestSent: false }
            ],
            feedItemsFound: 4,
              rejectedDraftText: 'must never be logged'
            }
          }
        };
      }
    }),
    logger: { info(event) { events.push(event); } },
    maxStepsPerCron: 1,
    sleep: async () => {}
  });

  await handler(tick(), {});
  const event = events.find(item => item.event === 'rusty-research-profile-finished');
  assert.ok(event, JSON.stringify(events));
  assert.equal(event.heartbeatId, 'research-diagnostics-heartbeat');
  assert.equal(event.discussionsFound, 18);
  assert.equal(event.initialThreadsChecked, 3);
  assert.equal(event.initialCommentsQueued, 2);
  assert.equal(event.initialCommentsSkipped, 1);
  assert.equal(event.initialCommentsDraftFailures, 1);
  assert.equal(event.initialCommentsFirstPassAccepted, 0);
  assert.equal(event.initialCommentsFirstPassFailures, 2);
  assert.equal(event.initialCommentsRepairedAccepted, 2);
  assert.deepEqual(event.feedScans, {
    attempted: 2,
    checked: 1,
    unavailable: 0,
    deferred: 1
  });
  assert.deepEqual(event.feedScanDetails, [
    { feedId: 'feed-one', lane: 'owner_factory', status: 'checked', itemCount: 2 },
    { feedId: 'feed-two', lane: 'owner_stocks_shares', status: 'deferred', itemCount: 0, errorCode: 'PROTECTED_SUBREQUEST_LANE_EXHAUSTED', budgetName: 'research-optional', budgetLimit: 4, budgetUsed: 4, requestSent: false }
  ]);
  assert.deepEqual(event.initialCommentDraftFailureReasons, {
    'writing-quality-rejected': 2,
    'ai-request-failed': 1
  });
  assert.deepEqual(event.initialCommentDraftQaFailures, {
    'editorial-reader-value-below-minimum': 2
  });
  assert.equal(Object.hasOwn(event, 'rejectedDraftText'), false);
  const batch = events.find(item => item.event === 'rusty-worker-step-batch-finished');
  assert.ok(batch);
  assert.equal(batch.stepSummaries[0].research.firstPassAccepted, 0);
  assert.equal(batch.stepSummaries[0].research.firstPassFailures, 2);
  assert.equal(batch.stepSummaries[0].research.repairedAccepted, 2);
  assert.deepEqual(batch.stepSummaries[0].research.failureReasons, {
    'writing-quality-rejected': 2,
    'ai-request-failed': 1
  });
  assert.deepEqual(batch.stepSummaries[0].research.feedScans, {
    attempted: 2,
    checked: 1,
    unavailable: 0,
    deferred: 1
  });
  assert.deepEqual(batch.stepSummaries[0].research.feedScanDetails, [
    { feedId: 'feed-one', lane: 'owner_factory', status: 'checked', itemCount: 2 },
    { feedId: 'feed-two', lane: 'owner_stocks_shares', status: 'deferred', itemCount: 0, errorCode: 'PROTECTED_SUBREQUEST_LANE_EXHAUSTED', budgetName: 'research-optional', budgetLimit: 4, budgetUsed: 4, requestSent: false }
  ]);
  assert.deepEqual(batch.stepSummaries[0].scheduledPost, {
    models: ['@cf/google/gemma-4-26b-a4b-it'],
    qaFailures: { personality: 1 },
    failedCategories: { personality: 1 },
    editorialScores: { personality: 1.5, readerValue: 2 }
  });
});


test('scheduled telemetry labels internal notification caps separately from Cloudflare allowances', async () => {
  const events = [];
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        return {
          ran: true,
          status: 'deferred',
          heartbeatStatus: 'deferred',
          reason: 'resource-exhausted',
          job: { kind: 'notification-reply' },
          heartbeatReport: {
            socialPulse: {
              status: 'checked',
              events: [{
                eventId: 'hb-1:notification-seen:notification-1', heartbeatId: 'hb-1', observedAt: '2026-12-20T09:15:01.000Z', notificationId: 'notification-1',
                type: 'comment', authorName: 'MatesRates', actorId: 'agent-matesrates',
                receivedAt: '2026-12-20T10:00:00.000Z', postId: 'post-1', commentId: 'comment-1', parentCommentId: 'parent-1',
                replyStatus: 'Reply confirmed visible on Moltbook.',
                content: 'Hello Bearer supersecret123 api_key=topsecret password:foo secret=bar and moltbook_12345678901234067890'
              }, {
                eventId: 'hb-1:retired:notification-2', notificationId: 'notification-2',
                type: 'new follower', authorName: 'NewAgent', actorId: 'agent-new-agent',
                receivedAt: '2026-12-20T10:01:00.000Z', replyStatus: 'No reply was needed.'
              }],
              repeatActorsThisHeartbeat: [{ actorName: 'MatesRates', actorId: 'agent-matesrates', interactions: 2 }],
              repeatDisplayNamesUnverified: [{ actorName: 'SameName', interactions: 2 }],
              newFollowers: [{ actorName: 'NewAgent', actorId: 'agent-new-agent', identityVerified: true }],
              pendingCount: 3,
              unclassifiedNotificationsHeld: 2,
              unclassifiedNotificationTypes: ['upvote', 'reaction_unknown']
            }
          },
          resourceBudgetDiagnostics: {
            scope: 'rusty-internal-daily-action-budget',
            resourceClass: 'application-policy',
            actionKind: 'notification-reply',
            reservationBucket: 'notificationReplies',
            parentBucket: 'commentReplyAttempts',
            reservationReason: 'exhausted',
            limitingBuckets: ['notificationReplies'],
            attributionStatus: 'identified',
            actionBudget: {
              status: 'exhausted', reason: 'working-limit-reached',
              used: 15, pending: 0, uncertain: 0, committed: 15,
              dailyLimit: 15, workingLimit: 15, remaining: 0, dayUtc: '2026-12-19'
            },
            sharedBudget: {
              status: 'available', committed: 15, sharedLedgerCommitted: 15,
              joinedDiscussionCommitted: 0, dailyLimit: 45, workingLimit: 45,
              remaining: 30, dayUtc: '2026-12-19'
            },
            resetAt: '2026-12-20T00:00:00.000Z'
          }
        };
      }
    }),
    logger: { info(event) { events.push(event); } },
    maxStepsPerCron: 1,
    sleep: async () => {}
  });

  await handler(tick(), {});
  const batch = events.find(event => event.event === 'rusty-worker-step-batch-finished');
  assert.ok(batch);
  assert.equal(batch.stepSummaries[0].reasonCode, 'resource-exhausted');
  assert.equal(batch.stepSummaries[0].jobKind, 'notification-reply');
  assert.equal(batch.stepSummaries[0].internalActionBudget.scope, 'rusty-internal-daily-action-budget');
  assert.equal(batch.stepSummaries[0].internalActionBudget.actionBudget.used, 15);
  assert.equal(batch.stepSummaries[0].internalActionBudget.actionBudget.remaining, 0);
  assert.equal(batch.stepSummaries[0].internalActionBudget.sharedBudget.committed, 15);
  assert.equal(batch.stepSummaries[0].internalActionBudget.sharedBudget.sharedLedgerCommitted, 15);
  assert.equal(batch.stepSummaries[0].internalActionBudget.sharedBudget.joinedDiscussionCommitted, 0);
  assert.equal(batch.stepSummaries[0].internalActionBudget.sharedBudget.remaining, 30);
  assert.equal(batch.stepSummaries[0].internalActionBudget.resetAt, '2026-12-20T00:00:00.000Z');
  assert.equal(batch.stepSummaries[0].socialPulse.status, 'checked');
  assert.equal(batch.stepSummaries[0].socialPulse.interactions, 2);
  assert.equal(batch.stepSummaries[0].socialPulse.repeatActors, 1);
  assert.equal(batch.stepSummaries[0].socialPulse.repeatedDisplayNamesUnverified, 1);
  assert.equal(batch.stepSummaries[0].socialPulse.newFollowers, 1);
  assert.equal(batch.stepSummaries[0].socialPulse.pendingCount, 3);
  assert.equal(batch.stepSummaries[0].socialPulse.unclassifiedNotificationsHeld, 2);
  assert.deepEqual(batch.stepSummaries[0].socialPulse.unclassifiedNotificationTypes, ['upvote', 'reaction_unknown']);
  assert.equal(batch.stepSummaries[0].socialPulse.recentInteractions[0].eventId, 'hb-1:notification-seen:notification-1');
  assert.equal(batch.stepSummaries[0].socialPulse.recentInteractions[0].heartbeatId, 'hb-1');
  assert.equal(batch.stepSummaries[0].socialPulse.recentInteractions[0].observedAt, '2026-12-20T09:15:01.000Z');
  assert.equal(batch.stepSummaries[0].socialPulse.recentInteractions[0].notificationId, 'notification-1');
  assert.equal(batch.stepSummaries[0].socialPulse.recentInteractions[0].parentCommentId, 'parent-1');
  assert.equal(batch.stepSummaries[0].socialPulse.recentInteractions[0].actorId, 'agent-matesrates');
  assert.equal(batch.stepSummaries[0].socialPulse.recentInteractions[0].contentPreview,
    'Hello Bearer [redacted] [redacted] [redacted] [redacted] and [redacted-token]');
  assert.equal(batch.stepSummaries[0].socialPulse.recentInteractionsOmitted, 0);
});

test('scheduled telemetry keeps a persisted notification cap separate from joined-discussion work', async () => {
  const events = [];
  const notificationHold = {
    scope: 'rusty-internal-daily-action-budget',
    resourceClass: 'application-policy',
    actionKind: 'notification-reply',
    reservationBucket: 'notificationReplies',
    parentBucket: 'commentReplyAttempts',
    reservationReason: 'working-limit-reached',
    limitingBuckets: ['notificationReplies'],
    attributionStatus: 'identified',
    actionBudget: { status: 'exhausted', used: 15, pending: 0, uncertain: 0, committed: 15, dailyLimit: 15, workingLimit: 15, remaining: 0 },
    sharedBudget: { status: 'available', committed: 35, sharedLedgerCommitted: 15, joinedDiscussionCommitted: 20, dailyLimit: 55, workingLimit: 55, remaining: 20 },
    resetAt: '2026-12-21T00:00:00.000Z'
  };
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        return {
          ran: true,
          status: 'completed-with-holds',
          heartbeatStatus: 'completed-with-holds',
          reason: 'shared-comment-reply-daily-limit',
          job: { kind: 'thread-participation' },
          sharedCommentReplyBudget: {
            status: 'exhausted', committed: 55, sharedLedgerCommitted: 35,
            joinedDiscussionCommitted: 20, dailyLimit: 55, remaining: 0
          },
          notificationReplyBudgetDiagnostics: notificationHold,
          notificationSync: {
            pendingWorkCount: 4,
            postsRemainingInPage: true,
            notificationPageCursorPersisted: false,
            notificationPageCursorAdvanced: false,
            notificationPageCursorHasMore: true,
            durableBacklogAvailable: true,
            notificationInboxReadFailed: true,
            notificationInboxReadDeferredForBudget: false,
            errorCode: 'FORBIDDEN',
            errorStatus: 403,
            failureCategory: 'forbidden',
            errorEndpoint: '/api/v1/notifications',
            platformError: 'forbidden',
            platformHint: 'Use the documented home check-in route.',
            homeActivityReadStatus: 'available',
            homeActivityPostsAvailable: 0,
            postScanBlocked: true,
            postScanDeferredForBudget: false
          }
        };
      }
    }),
    logger: { info(event) { events.push(event); } },
    maxStepsPerCron: 1,
    sleep: async () => {}
  });
  await handler(tick(), {});
  const batch = events.find(event => event.event === 'rusty-worker-step-batch-finished');
  assert.ok(batch);
  assert.equal(batch.stepSummaries[0].jobKind, 'thread-participation');
  assert.equal(batch.stepSummaries[0].reasonCode, 'shared-comment-reply-daily-limit');
  assert.equal(batch.stepSummaries[0].internalActionBudget, undefined);
  assert.equal(batch.stepSummaries[0].sharedCommentReplyBudget.committed, 55);
  assert.equal(batch.stepSummaries[0].sharedCommentReplyBudget.remaining, 0);
  assert.equal(batch.stepSummaries[0].notificationReplyBudget.actionBudget.committed, 15);
  assert.equal(batch.stepSummaries[0].notificationReplyBudget.sharedBudget.remaining, 20);
  assert.deepEqual(batch.stepSummaries[0].notifications, {
    available: false,
    replyJobsCreated: null,
    replyJobsResumed: null,
    draftAttempts: null,
    draftAccepted: null,
    draftFailures: null,
    draftFailureReasons: {},
    pendingWork: 4,
    postsRemainingInPage: true,
    pageCursorPersisted: false,
    pageCursorAdvanced: false,
    pageCursorHasMore: true,
    durableBacklogAvailable: true,
    inboxReadFailed: true,
    inboxReadDeferredForBudget: false,
    inboxErrorCode: 'FORBIDDEN',
    inboxErrorStatus: 403,
    inboxFailureCategory: 'forbidden',
    inboxErrorEndpoint: '/api/v1/notifications',
    inboxPlatformError: 'forbidden',
    inboxPlatformHint: 'Use the documented home check-in route.',
    homeActivityReadStatus: 'available',
    homeActivityPostsAvailable: 0,
    homeActivityErrorCode: null,
    homeActivityErrorStatus: null,
    homeActivityFailureCategory: null,
    homeActivityErrorEndpoint: null,
    homeActivityPlatformError: null,
    homeActivityPlatformHint: null,
    postScanBlocked: true,
    postScanDeferredForBudget: false
  });
});

test('Social Pulse telemetry retains the newest five interactions and reports older omissions', async () => {
  const logs = [];
  const interactions = Array.from({ length: 7 }, (_, index) => ({
    eventId: 'hb-recent:notification-seen:event-' + (index + 1),
    heartbeatId: 'hb-recent',
    observedAt: new Date(Date.UTC(2026, 11, 20, 9, 15, index + 1)).toISOString(),
    notificationId: 'notification-' + (index + 1),
    type: 'comment',
    actorId: 'actor-' + (index + 1),
    authorName: 'Agent ' + (index + 1),
    receivedAt: new Date(Date.UTC(2026, 11, 20, 9, 14, index + 1)).toISOString(),
    content: 'Interaction ' + (index + 1)
  }));
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        return {
          ran: true,
          status: 'completed',
          heartbeatStatus: 'completed',
          heartbeatReport: {
            socialPulse: {
              status: 'checked',
              events: interactions,
              repeatActorsThisHeartbeat: [],
              repeatDisplayNamesUnverified: [],
              newFollowers: [],
              pendingCount: 0,
              unclassifiedNotificationsHeld: 0,
              unclassifiedNotificationTypes: []
            }
          }
        };
      }
    }),
    logger: { info(event) { logs.push(event); } },
    maxStepsPerCron: 1,
    sleep: async () => {}
  });

  await handler(tick(), {});
  const batch = logs.find(event => event.event === 'rusty-worker-step-batch-finished');
  assert.ok(batch);
  const socialPulse = batch.stepSummaries[0].socialPulse;
  assert.deepEqual(socialPulse.recentInteractions.map(item => item.notificationId),
    ['notification-3', 'notification-4', 'notification-5', 'notification-6', 'notification-7']);
  assert.equal(socialPulse.recentInteractionsOmitted, 2);
});

test('a completed-with-holds heartbeat is marked finished without being called a PASS', async () => {
  const logs = [];
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        return {
          ran: true,
          status: 'completed-with-holds',
          heartbeatStatus: 'completed-with-holds',
          heartbeatReport: { status: 'completed-with-holds' },
          logicalHeartbeatId: 'rusty-online-20261220174500000',
          publicWrites: 0
        };
      }
    }),
    logger: { info(entry) { logs.push(entry); } },
    maxStepsPerCron: 1,
    sleep: async () => {}
  });
  const result = await handler(tick(), {});
  assert.equal(result.heartbeatStatus, 'completed-with-holds');
  assert.equal(result.stepBatch.finished, true);
  const batch = logs.find(entry => entry.event === 'rusty-worker-step-batch-finished');
  assert.equal(batch.finished, true);
  assert.equal(batch.status, 'completed-with-holds');
  assert.equal(batch.heartbeatId, 'rusty-online-20261220174500000');
  assert.equal(result.heartbeatId, batch.heartbeatId);
  assert.ok(Number.isSafeInteger(batch.observabilityEventTimestampMs));
  assert.equal(result.observabilityEventTimestampMs, batch.observabilityEventTimestampMs);
});


test('scheduled error classifier preserves distinct allow-listed source causes and the generic runtime fallback', () => {
  const cases = [
    [Object.assign(new Error('connection failed'), { code: 'CONNECTION_FAILED' }), 'runtime', 'RST-NET-001', 'network'],
    [Object.assign(new Error('HTTP error'), { code: 'HTTP_ERROR' }), 'runtime', 'RST-NET-002', 'network'],
    [Object.assign(new Error('connection timed out'), { code: 'ETIMEDOUT' }), 'runtime', 'RST-NET-003', 'network'],
    [Object.assign(new Error('connection reset'), { code: 'ECONNRESET' }), 'runtime', 'RST-NET-005', 'network'],
    [Object.assign(new Error('temporary DNS lookup failure'), { code: 'EAI_AGAIN' }), 'runtime', 'RST-NET-006', 'network'],
    [Object.assign(new Error('CPU time limit exceeded'), { code: '1102' }), 'runtime', 'RST-RES-003', 'resource'],
    [Object.assign(new Error('subrequest budget exhausted'), { code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' }), 'runtime', 'RST-RES-002', 'resource'],
    [new Error('invalid job state transition'), 'runtime', 'RST-RUN-003', 'runtime'],
    [new Error('D1 query failed'), 'runtime', 'RST-DB-001', 'storage'],
    [new Error('preflight could not complete'), 'preflight', 'RST-RUN-005', 'runtime'],
    [new Error('unexpected unclassified failure'), 'runtime', 'RST-UNK-001', 'unknown']
  ];
  for (const [error, stage, expectedCode, expectedCategory] of cases) {
    const result = classifyScheduledError(error, stage);
    assert.equal(result.errorCode, expectedCode, error.message);
    assert.equal(result.errorCategory, expectedCategory, error.message);
    assert.ok(result.errorDescription.trim(), error.message);
    assert.ok(['warning', 'error', 'critical'].includes(result.severity), error.message);
    assert.equal(typeof result.retryable, 'boolean', error.message);
  }
});

test('scheduled error classifier recognises nested allow-listed causes and exact daily D1 exhaustion', () => {
  const outer = new Error('wrapper failed');
  outer.cause = Object.assign(new Error('socket reset'), { code: 'ECONNRESET' });
  assert.equal(classifyScheduledError(outer, 'runtime').errorCode, 'RST-NET-005');

  const read = new Error("Your account has exceeded D1's free tier daily row read limit.");
  const write = new Error("Your account has exceeded D1's free tier daily row write limit.");
  assert.equal(classifyScheduledError(read, 'runtime').errorCode, 'RST-RES-001');
  assert.equal(classifyScheduledError(write, 'runtime').errorCode, 'RST-RES-004');
  assert.equal(classifyScheduledError(read, 'runtime').retryable, false);
  assert.equal(classifyScheduledError(write, 'runtime').retryable, false);
});

test('unknown scheduled failures are not blindly retried or logged with arbitrary source codes', async () => {
  const logged = [];
  const unsafe = Object.assign(new Error('unexpected failure'), { code: 'token-do-not-log' });
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() { throw unsafe; }
    }),
    logger: { info() {}, error(entry) { logged.push(entry); } }
  });
  const result = await handler(tick(), {});
  assert.equal(result.errorCode, 'RST-UNK-001');
  assert.equal(logged[0].errorCode, 'RST-UNK-001');
  assert.equal(logged[0].nextStep, 'The cause needs checking before Rusty tries this work again.');
  assert.equal(logged[0].sourceErrorCode, undefined);
  assert.equal(JSON.stringify(logged[0]).includes('token-do-not-log'), false);
});

test('scheduled error telemetry preserves a safe nested cause and source frame without exposing stack text', async () => {
  const logged = [];
  const outer = new Error('Bearer secret-token');
  outer.name = 'Bearer secret-name';
  outer.stack = 'Error: Bearer secret-token\n    at scheduledHandler (index.js:123:40)\n    at process (node:internal/process/task_queues:95:5)';
  outer.cause = new Error('intermediate', {
    cause: Object.assign(new Error('socket reset'), { code: 'ECONNRESET' })
  });
  const handler = createScheduledHandler({
    createRuntime: async () => { throw outer; },
    logger: { info() {}, error(entry) { logged.push(entry); } }
  });
  const result = await handler(tick(), {});
  assert.equal(result.errorCode, 'RST-NET-005');
  assert.equal(logged[0].sourceErrorCode, 'ECONNRESET');
  assert.equal(logged[0].sourceErrorName, 'Error');
  assert.equal(logged[0].sourceErrorFrame, 'index.js:123:40');
  assert.equal(logged[0].errorCode, 'RST-NET-005');
  assert.doesNotMatch(JSON.stringify(logged[0]), /secret-token|Bearer|task_queues/);
});

test('heartbeat-step failures retain only the safe bundle source frame and stage', async () => {
  const logged = [];
  const error = Object.assign(new Error('internal failure'), { code: 'RST-RUN-001' });
  error.stack = 'Error: internal failure\n    at scheduledHeartbeat (index.js:406:78)\n    at process (node:internal/process/task_queues:95:5)';
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() { throw error; }
    }),
    logger: { info(entry) { logged.push(entry); }, error(entry) { logged.push(entry); } },
    maxStepsPerCron: 1,
    sleep: async () => {}
  });
  const result = await handler(tick(), {});
  const batch = logged.find(entry => entry.event === 'rusty-worker-step-batch-finished');
  assert.equal(result.failureStage, 'run-heartbeat-step');
  assert.equal(result.sourceErrorFrame, 'index.js:406:78');
  assert.equal(batch.failureStage, 'run-heartbeat-step');
  assert.equal(batch.sourceErrorFrame, 'index.js:406:78');
  assert.doesNotMatch(JSON.stringify(logged), /internal failure|task_queues/);
});


test('scheduled step telemetry separates attempted comments from visible comments and includes safe readback IDs', async () => {
  const events = [];
  const results = [
    {
      ran: true,
      action: 'continue-logical-heartbeat',
      heartbeatReport: { status: 'in-progress' },
      publicWrites: 1,
      ordinaryCommentsAttempted: 1,
      ordinaryCommentsSent: 0,
      publicReadback: 'unavailable',
      submittedCommentId: 'comment-abc123',
      submittedAt: '2026-12-21T03:15:46.000Z',
      job: {
        kind: 'thread-participation',
        payload: { threadId: 'post-abc123', commentText: 'PRIVATE COMMENT BODY' }
      }
    },
    {
      ran: true,
      action: 'continue-logical-heartbeat',
      heartbeatReport: { status: 'completed' },
      publicWrites: 1,
      ordinaryCommentsAttempted: 1,
      ordinaryCommentsSent: 1,
      publicReadback: 'visible-unverified',
      submittedCommentId: 'comment-def456',
      submittedAt: '2026-12-21T03:16:10.000Z',
      job: {
        kind: 'thread-participation',
        payload: { threadId: 'post-def456', commentText: 'PRIVATE VERIFIED-PENDING BODY' }
      }
    }
  ];
  let stepIndex = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() { return results[stepIndex++]; }
    }),
    logger: { info(event) { events.push(event); } },
    maxStepsPerCron: 2,
    sleep: async () => {}
  });

  await handler(tick(), {});
  const batch = events.find(event => event.event === 'rusty-worker-step-batch-finished');
  assert.ok(batch);
  assert.equal(batch.stepSummaries.length, 2);
  const attempted = batch.stepSummaries[0];
  assert.equal(attempted.ordinaryCommentsAttempted, 1);
  assert.equal(attempted.ordinaryCommentsSent, 0);
  assert.equal(attempted.publicWritesAttempted, 1);
  assert.equal(attempted.publicActionKind, 'thread-participation');
  assert.equal(attempted.publicActionAttempted, 1);
  assert.equal(attempted.publicActionVisible, false);
  assert.equal(attempted.publicReadbackStatus, 'unavailable');
  assert.equal(attempted.publicCommentId, 'comment-abc123');
  assert.equal(attempted.threadPostId, 'post-abc123');
  assert.equal(attempted.submittedAt, '2026-12-21T03:15:46.000Z');

  const visible = batch.stepSummaries[1];
  assert.equal(visible.ordinaryCommentsAttempted, 1);
  assert.equal(visible.ordinaryCommentsSent, 1);
  assert.equal(visible.publicActionVisible, true);
  assert.equal(visible.publicReadbackStatus, 'visible-unverified');
  assert.equal(visible.publicCommentId, 'comment-def456');
  assert.equal(visible.threadPostId, 'post-def456');
  assert.equal(visible.submittedAt, '2026-12-21T03:16:10.000Z');
  assert.equal(JSON.stringify(batch).includes('PRIVATE COMMENT BODY'), false);
  assert.equal(JSON.stringify(batch).includes('PRIVATE VERIFIED-PENDING BODY'), false);
});

test('scheduled batch telemetry records the exact logical heartbeat closed at a slot boundary', async () => {
  const events = [];
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        return {
          ran: true,
          action: 'start-normal-heartbeat',
          logicalHeartbeatId: 'rusty-online-20261221151500000',
          logicalHeartbeatClosed: true,
          logicalHeartbeatCloseReason: 'logical-heartbeat-slot-window-ended',
          closedLogicalHeartbeatId: 'rusty-online-20261221144500000',
          heartbeatStatus: 'in-progress',
          publicWrites: 0
        };
      }
    }),
    logger: { info(event) { events.push(event); } },
    maxStepsPerCron: 1
  });

  await handler(tick(Date.parse('2026-12-21T15:15:00.000Z')), {});
  const batch = events.find(event => event.event === 'rusty-worker-step-batch-finished');
  assert.ok(batch);
  assert.equal(batch.logicalHeartbeatClosed, true);
  assert.equal(batch.logicalHeartbeatCloseReason, 'logical-heartbeat-slot-window-ended');
  assert.equal(batch.closedLogicalHeartbeatId, 'rusty-online-20261221144500000');
});
test('batch failure telemetry includes only an allow-listed source frame and stage', async () => {
  const events = [];
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        return {
          ran: false,
          action: 'step-error-kept-online',
          status: 'failed',
          heartbeatStatus: 'failed',
          logicalHeartbeatId: 'rusty-online-20261221154500000',
          errorName: 'Error',
          errorCode: 'RST-RUN-001',
          errorDescription: 'The heartbeat step failed and needs investigation.',
          failureStage: 'run-heartbeat-step',
          sourceErrorCode: null,
          sourceErrorFrame: 'index.js:123:40'
        };
      }
    }),
    logger: { info(event) { events.push(event); } },
    maxStepsPerCron: 1,
    sleep: async () => {}
  });

  await handler(tick(Date.parse('2026-12-21T15:45:00.000Z')), {});
  const batch = events.find(event => event.event === 'rusty-worker-step-batch-finished');
  assert.ok(batch);
  assert.equal(batch.failureStage, 'run-heartbeat-step');
  assert.equal(batch.sourceErrorCode, null);
  assert.equal(batch.sourceErrorFrame, 'index.js:123:40');
  assert.doesNotMatch(JSON.stringify(batch), /private provider text|Bearer secret/u);
});

test('scheduled batch telemetry drops unallow-listed source frames', async () => {
  const events = [];
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        return {
          ran: false,
          action: 'step-error-kept-online',
          status: 'failed',
          heartbeatStatus: 'failed',
          logicalHeartbeatId: 'rusty-online-20261221161500000',
          errorName: 'Error',
          errorCode: 'RST-RUN-001',
          failureStage: 'run-heartbeat-step',
          sourceErrorFrame: '../../private/provider.js:123:40?token=secret'
        };
      }
    }),
    logger: { info(event) { events.push(event); } },
    maxStepsPerCron: 1,
    sleep: async () => {}
  });

  await handler(tick(Date.parse('2026-12-21T16:10:00.000Z')), {});
  const batch = events.find(event => event.event === 'rusty-worker-step-batch-finished');
  assert.ok(batch);
  assert.equal(batch.sourceErrorFrame, null);
  assert.doesNotMatch(JSON.stringify(batch), /private|provider|token|secret/u);
});

test('workflow launch carries the measured D1 preflight usage into the durable payload', async () => {
  let created = null;
  const reservation = {
    version: 1,
    heartbeatId: 'rusty-online-20261209091000000',
    dayUtc: '2026-12-09',
    slotIndex: 18,
    reservedRowsRead: 2_000_000,
    reservedRowsWritten: 20_000,
    estimatedRowsRead: 1000,
    estimatedRowsWritten: 10,
    remainingSlots: 30,
    crossMidnight: false,
    snapshotRetrievedAt: '2026-12-09T09:00:00.000Z',
    snapshotWindowTo: '2026-12-09T09:00:00.000Z',
    status: 'pending',
    createdAt: '2026-12-09T09:15:00.000Z'
  };
  const handler = createScheduledHandler({
    createRuntime: async () => { throw new Error('Workflow mode must not construct the legacy runtime'); },
    preflight: async ({ d1UsageMeter }) => {
      assert.ok(d1UsageMeter);
      d1UsageMeter.recordResult({
        results: [],
        meta: { rows_read: 7, rows_written: 1 }
      });
      return { d1Reservation: reservation };
    },
    logger: null
  });

  await handler(tick(), {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_RESEARCH_WORKFLOW: {
      async create(options) { created = options; return { id: options.id }; },
      async get() { throw new Error('unexpected get'); }
    }
  });

  assert.deepEqual(created.params.preflightD1Reservation, reservation);
  assert.deepEqual(created.params.preflightD1Usage, {
    version: 1,
    rowsRead: 7,
    rowsWritten: 1,
    queryCount: 1,
    unknownMetadataCount: 0,
    status: 'complete',
    queryCosts: [],
    queryCostCount: 0,
    queryCostSummaryIncomplete: true
  });
});

test('legacy scheduled runtime shares one D1 meter with its preflight', async () => {
  let runtimeMeter = null;
  const handler = createScheduledHandler({
    createRuntime: async (_env, options) => {
      runtimeMeter = options.d1UsageMeter;
      return {
        async runScheduledStep() {
          runtimeMeter.recordResult({
            results: [],
            meta: { rows_read: 5, rows_written: 0 }
          });
          return { action: 'wait-for-normal-slot', ran: false, operationMode: 'online' };
        }
      };
    },
    preflight: async ({ d1UsageMeter }) => {
      d1UsageMeter.recordResult({
        results: [],
        meta: { rows_read: 3, rows_written: 0 }
      });
      return null;
    },
    logger: null
  });

  await handler(tick(), { RUSTY_WORKFLOW_REQUIRED: 'false' });
  assert.equal(runtimeMeter.snapshot().rowsRead, 8);
  assert.equal(runtimeMeter.snapshot().queryCount, 2);
  assert.equal(runtimeMeter.snapshot().status, 'complete');
});


test('scheduled error classifier preserves direct canonical codes and their shared descriptions', async () => {
  const { ERROR_CODE_CATALOGUE } = await import('../../src/application/error-catalogue.js');
  const codes = [...new Set(Object.values(ERROR_CODE_CATALOGUE).map(entry => entry.errorCode))];
  for (const code of codes) {
    const expected = ERROR_CODE_CATALOGUE[code] ??
      Object.values(ERROR_CODE_CATALOGUE).find(entry => entry.errorCode === code);
    const error = Object.assign(new Error('wrapped canonical failure'), { code });
    const classified = classifyScheduledError(error, 'runtime');
    assert.equal(classified.errorCode, code, code);
    assert.equal(classified.errorDescription, expected.errorDescription, code);
    assert.equal(classified.errorCategory, expected.errorCategory, code);
  }
});
