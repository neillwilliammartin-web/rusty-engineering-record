import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { createWorker, readOperationModePreflight } from '../../src/worker/index.js';

test('Cloudflare module exports a scheduled handler and no public HTTP trigger', () => {
  assert.equal(typeof worker.scheduled, 'function');
  assert.equal('fetch' in worker, false);
});

test('the scheduled entrypoint passes the actual environment to one runtime step', async () => {
  const calls = [];
  const environment = { DB: { binding: 'offline-only' } };
  const app = createWorker({
    createRuntime: async (env) => {
      assert.equal(env, environment);
      calls.push('runtime-created');
      return {
        async runScheduledStep(input) {
          calls.push(input);
          return { action: 'wait-for-normal-slot', ran: false, operationMode: 'normal' };
        }
      };
    },
    logger: { info() {} }
  });

  const result = await app.scheduled({ cron: '* * * * *', scheduledTime: 1_797_000_000_000 }, environment);

  assert.equal(result.action, 'wait-for-normal-slot');
  assert.equal(calls[0], 'runtime-created');
  assert.equal(calls[1].stepIndex, 0);
  assert.match(calls[1].runId, /^rusty-worker-1797000000000-[0-9a-f-]{36}-step-1$/);
});

test('release runtime starts five-minute observation once when the live test flag is on', async () => {
  const { createReleaseRuntime } = await import('../../src/worker/index.js');
  const calls = [];
  const runtime = {
    repository: { getOperationModeState: async () => ({ mode: 'normal', version: 0 }) },
    async startObservation(options) { calls.push(options); }
  };
  const result = await createReleaseRuntime({ RUSTY_LIVE_TEST_MODE: 'true' }, {
    runtimeFactory: () => runtime
  });
  assert.equal(result, runtime);
  assert.deepEqual(calls, [{ intervalMs: 300_000 }]);
});

test('release runtime does not restart testing after the saved midnight end marker', async () => {
  const { createReleaseRuntime } = await import('../../src/worker/index.js');
  let starts = 0;
  const runtime = {
    repository: { getOperationModeState: async () => ({ mode: 'normal', observationEndedAt: '2026-12-08T00:00:00.000Z' }) },
    async startObservation() { starts += 1; }
  };
  await createReleaseRuntime({ RUSTY_LIVE_TEST_MODE: 'true' }, { runtimeFactory: () => runtime });
  assert.equal(starts, 0);
});

test('the archived shared Durable Object remains exported but its old work stays retired', async () => {
  const { RustyCoordination } = await import('../../src/worker/index.js');
  const object = new RustyCoordination({}, {});
  const response = await object.fetch();
  assert.equal(response.status, 410);
  assert.match(await response.text(), /OLD LIVE RUSTY RETIRED/);
  assert.equal(await object.alarm(), undefined);
});


test('default Worker checks the D1 off marker before loading the full runtime', async () => {
  const calls = [];
  const environment = {
    DB: {
      prepare(sql) {
        calls.push(sql);
        return {
          bind(...values) {
            calls.push(values);
            return {
              async first() {
                return {
                  payload_json: JSON.stringify({
                    mode: 'off',
                    offUntil: '2099-01-01T00:00:00.000Z',
                    stopReason: 'allowance-exhausted'
                  })
                };
              }
            };
          }
        };
      }
    }
  };

  const defaultApp = createWorker({ logger: { info() {} } });
  const result = await defaultApp.scheduled(
    { cron: '15,45 * * * *', scheduledTime: Date.now() },
    environment
  );

  assert.equal(result.preflight, true);
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'off');
  assert.equal(result.stepBatch.stepCount, 0);
  assert.equal(result.stepBatch.publicWrites, 0);
  assert.deepEqual(calls, [
    'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?',
    ['operation_mode', 'singleton']
  ]);
});

test('operation-mode preflight fails open when the off marker has expired', async () => {
  const result = await readOperationModePreflight({
    env: {
      DB: {
        prepare() {
          return {
            bind() {
              return {
                async first() {
                  return {
                    payload_json: JSON.stringify({
                      mode: 'off',
                      offUntil: '2000-01-01T00:00:00.000Z'
                    })
                  };
                }
              };
            }
          };
        }
      }
    }
  });
  assert.equal(result, null);
});


function preflightEnv(state) {
  return {
    DB: {
      prepare() {
        return {
          bind() {
            return {
              async first() {
                return { payload_json: JSON.stringify(state) };
              }
            };
          }
        };
      }
    }
  };
}

test('paused preflight allows an expired logical heartbeat to reach scheduler housekeeping', async () => {
  const result = await readOperationModePreflight({
    env: preflightEnv({
      mode: 'paused',
      pauseReason: 'manual-maintenance',
      activeLogicalHeartbeat: {
        id: 'rusty-normal-20261211084500000',
        scheduledSlot: '2026-12-11T08:45:00.000Z',
        startedAt: '2026-12-11T08:45:50.000Z'
      }
    }),
    now: Date.parse('2026-12-11T09:45:01.000Z')
  });

  assert.equal(result, null, 'expired heartbeat housekeeping must reach the scheduler');
});

test('paused preflight still skips normal work while the active heartbeat is within its safety window', async () => {
  const result = await readOperationModePreflight({
    env: preflightEnv({
      mode: 'paused',
      pauseReason: 'manual-maintenance',
      activeLogicalHeartbeat: {
        id: 'rusty-normal-20261211091500000',
        scheduledSlot: '2026-12-11T09:15:00.000Z',
        startedAt: '2026-12-11T09:15:50.000Z'
      }
    }),
    now: Date.parse('2026-12-11T09:45:01.000Z')
  });

  assert.equal(result.skip, true);
  assert.equal(result.result.action, 'stay-off');
  assert.equal(result.result.publicWrites, 0);
});
