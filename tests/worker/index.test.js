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
          return { action: 'wait-for-normal-slot', ran: false, operationMode: 'online' };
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
    repository: { getOperationModeState: async () => ({ mode: 'online', version: 0 }) },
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
    repository: { getOperationModeState: async () => ({ mode: 'online', observationEndedAt: '2026-12-08T00:00:00.000Z' }) },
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
                    mode: 'offline',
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
  assert.equal(result.operationMode, 'offline');
  assert.equal(result.stepBatch.stepCount, 0);
  assert.equal(result.stepBatch.publicWrites, 0);
  assert.deepEqual(calls, [
    'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?',
    ['operation_mode', 'singleton']
  ]);
});

test('operation-mode preflight fails closed when D1 is unavailable', async () => {
  const result = await readOperationModePreflight({ env: {} });
  assert.equal(result.skip, true);
  assert.equal(result.result.action, 'stay-off');
  assert.equal(result.result.operationMode, 'unknown');
  assert.equal(result.result.publicWrites, 0);
  assert.equal(result.result.reason, 'operation-mode-preflight-database-unavailable');
});

test('operation-mode preflight fails closed when the saved mode row is missing', async () => {
  const result = await readOperationModePreflight({
    env: { DB: { prepare() { return { bind() { return { async first() { return null; } }; } }; } } }
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.reason, 'operation-mode-state-not-found');
});

test('default scheduled Worker never loads the runtime when operation-mode preflight read fails', async () => {
  let runtimeStarted = false;
  const app = createWorker({
    createRuntime: async () => {
      runtimeStarted = true;
      throw new Error('runtime must not start when the safety marker cannot be read');
    },
    logger: { info() {} }
  });
  // Use the default preflight explicitly while retaining a trap runtime.
  const guarded = createWorker({
    createRuntime: async () => {
      runtimeStarted = true;
      throw new Error('runtime must not start when the safety marker cannot be read');
    },
    preflight: readOperationModePreflight,
    logger: { info() {} }
  });
  const result = await guarded.scheduled(
    { cron: '15,45 * * * *', scheduledTime: Date.now() },
    { DB: { prepare() { throw new Error('D1 unavailable'); } } }
  );
  assert.equal(result.preflight, true);
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'unknown');
  assert.equal(result.stepBatch.publicWrites, 0);
  assert.equal(runtimeStarted, false);
  assert.equal(typeof app.scheduled, 'function');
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
                      mode: 'offline',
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

test('paused operation mode reports the live AI Neuron lock until the next UTC reset', async () => {
  const result = await readOperationModePreflight({
    now: Date.parse('2026-12-12T18:40:00.000Z'),
    env: {
      DB: {
        prepare() {
          return {
            bind() {
              return {
                async first() {
                  return {
                    payload_json: JSON.stringify({
                      mode: 'paused',
                      stopReason: 'allowance-exhausted',
                      pausedAt: '2026-12-12T16:29:42.912Z',
                      pauseReason: 'Independent public-comment verification safety hold.'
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

  assert.equal(result.skip, true);
  assert.equal(result.result.action, 'stay-off');
  assert.equal(result.result.operationMode, 'paused');
  assert.equal(result.result.heartbeatStatus, 'allowance-exhausted');
  assert.equal(result.result.offUntil, '2026-12-13T00:00:00.000Z');
  assert.deepEqual(result.result.resourceLock, {
    resource: 'Cloudflare Workers AI daily Neuron allowance',
    resetAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(result.result.additionalSafetyHold, 'Independent public-comment verification safety hold.');
});

test('an allowance lock from yesterday never masks an independent pause after the UTC reset', async () => {
  const result = await readOperationModePreflight({
    now: Date.parse('2026-12-13T00:05:00.000Z'),
    env: {
      DB: {
        prepare() {
          return {
            bind() {
              return {
                async first() {
                  return {
                    payload_json: JSON.stringify({
                      mode: 'paused',
                      stopReason: 'allowance-exhausted',
                      pausedAt: '2026-12-12T16:29:42.912Z',
                      pauseReason: 'Independent public-comment verification safety hold.'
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

  assert.equal(result.skip, true);
  assert.equal(result.result.heartbeatStatus, 'stay-off');
  assert.equal(result.result.resourceLock, undefined);
  assert.equal(result.result.offUntil, null);
  assert.equal(result.result.reason, 'Independent public-comment verification safety hold.');
});

test('a manual pause does not extend the original allowance lock past its UTC reset', async () => {
  const result = await readOperationModePreflight({
    now: Date.parse('2026-12-13T00:05:00.000Z'),
    env: {
      DB: {
        prepare() {
          return {
            bind() {
              return {
                async first() {
                  return {
                    payload_json: JSON.stringify({
                      mode: 'paused',
                      stopReason: 'allowance-exhausted',
                      stoppedAt: '2026-12-12T16:29:42.912Z',
                      pausedAt: '2026-12-13T00:01:00.000Z',
                      pauseReason: 'Independent safety hold'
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

  assert.equal(result.skip, true);
  assert.equal(result.result.heartbeatStatus, 'stay-off');
  assert.equal(result.result.resourceLock, undefined);
  assert.equal(result.result.offUntil, null);
  assert.equal(result.result.reason, 'Independent safety hold');
});

test('stale or missing allowance timestamps never reopen a paused Worker or misreport exhausted quota', async () => {
  for (const pausedAt of [null, '2026-12-11T23:59:59.000Z']) {
    const result = await readOperationModePreflight({
      now: Date.parse('2026-12-13T00:05:00.000Z'),
      env: {
        DB: {
          prepare() {
            return {
              bind() {
                return {
                  async first() {
                    return {
                      payload_json: JSON.stringify({
                        mode: 'paused',
                        stopReason: 'allowance-exhausted',
                        pausedAt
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

    assert.equal(result.skip, true);
    assert.equal(result.result.heartbeatStatus, 'stay-off');
    assert.equal(result.result.resourceLock, undefined);
    assert.equal(result.result.reason, 'operation-mode-paused');
  }
});
