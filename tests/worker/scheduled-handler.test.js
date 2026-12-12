import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduledHandler } from '../../src/worker/scheduled-handler.js';

function tick(scheduledTime = Date.parse('2026-12-09T09:15:00.000Z')) {
  return { cron: '*/15 * * * *', scheduledTime };
}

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

test('the scheduled handler accepts the approved fifteen-minute observation schedule', async () => {
  let runtimeCreated = false;
  const handler = createScheduledHandler({
    createRuntime: async () => {
      runtimeCreated = true;
      return {
        async runScheduledStep() {
          return { ran: false, status: 'idle' };
        }
      };
    },
    logger: null,
    sleep: async () => {}
  });
  await handler({
    cron: '*/15 * * * *',
    scheduledTime: Date.parse('2026-12-09T16:30:00.000Z')
  }, {});
  assert.equal(runtimeCreated, true);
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
    { cron: '15,45 * * * *', scheduledTime: 1_797_000_000_000 },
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
    { cron: '15,45 * * * *', scheduledTime: 1_797_000_000_000 },
    { DB: {} }
  );

  assert.equal(runtimeCreations, 1);
  assert.equal(result.action, 'normal-work');
  assert.equal(result.heartbeatStatus, 'completed');
  assert.equal(result.stepBatch.stepCount, 1);
});


test('the scheduled handler stops after a held action with no public write', async () => {
  let calls = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        return {
          ran: true,
          status: 'processed',
          publicWrites: 0,
          transportOutcome: 'disabled',
          heartbeatStatus: 'processed',
          heartbeatReport: { status: 'held' }
        };
      }
    }),
    logger: null,
    maxStepsPerCron: 4,
    sleep: async () => {}
  });
  const result = await handler(tick(), {});
  assert.equal(calls, 1);
  assert.equal(result.stepBatch.stepCount, 1);
  assert.equal(result.stepBatch.publicWrites, 0);
});

test('the scheduled handler logs a safe failure category before propagating a fatal step error', async () => {
  const events = [];
  const failure = Object.assign(new Error('too many SQL variables'), {
    name: 'SqliteError',
    code: 'SQLITE_ERROR'
  });
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() { throw failure; }
    }),
    logger: { info(event) { events.push(event); } }
  });

  await assert.rejects(handler(tick(), {}), error => error === failure);
  assert.equal(events.length, 1);
  assert.equal(events[0].event, 'rusty-worker-step-error');
  assert.equal(events[0].action, 'paused-after-error');
  assert.equal(events[0].reason, 'SQLITE_ERROR');
  assert.equal(events[0].errorName, 'SqliteError');
  assert.equal(Object.hasOwn(events[0], 'errorMessage'), false);
});
