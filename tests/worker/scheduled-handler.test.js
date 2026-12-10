import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduledHandler } from '../../src/worker/scheduled-handler.js';

function tick(scheduledTime = Date.parse('2026-12-09T09:15:00.000Z')) {
  return { cron: '15,45 * * * *', scheduledTime };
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

test('the scheduled handler does not run a second step after the saved heartbeat is complete', async () => {
  let calls = 0;
  let waits = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        return { ran: true, publicWrites: 1, heartbeatReport: { status: 'completed' } };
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

test('the scheduled handler accepts the approved 15-and-45-minute production schedule', async () => {
  let runtimeCreated = false;
  const handler = createScheduledHandler({
    createRuntime: async () => {
      runtimeCreated = true;
      return { async runScheduledStep() { return { ran: false, status: 'idle' }; } };
    },
    logger: null,
    sleep: async () => {}
  });
  await handler({
    cron: '15,45 * * * *',
    scheduledTime: Date.parse('2026-12-10T09:45:00.000Z')
  }, {});
  assert.equal(runtimeCreated, true);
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


test('the scheduled handler stops after a safe-work-pending heartbeat is closed with holds', async () => {
  let calls = 0;
  const handler = createScheduledHandler({
    createRuntime: async () => ({
      async runScheduledStep() {
        calls += 1;
        return {
          ran: true,
          status: 'safe-work-pending',
          heartbeatStatus: 'completed-with-holds',
          heartbeatReport: { status: 'completed-with-holds' }
        };
      }
    }),
    logger: null,
    maxStepsPerCron: 4,
    sleep: async () => {}
  });
  await handler(tick(), {});
  assert.equal(calls, 1);
});
