import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { createWorker, createReleaseRuntime, readOperationModePreflight } from '../../src/worker/index.js';
import { OFFICIAL_CRON } from '../../src/worker/scheduled-handler.js';
import { createD1UsageMeter } from '../../src/persistence/d1-usage-meter.js';
import { D1_DAILY_GOVERNOR_LIMITS } from '../../src/persistence/d1-daily-governor.js';

function d1Row(payload) {
  const calls = [];
  return {
    calls,
    DB: {
      prepare(sql) {
        calls.push(sql);
        return { bind(...values) {
          calls.push(values);
          return { async all() { return { results: [{ payload_json: JSON.stringify(payload) }], meta: { rows_read: 1, rows_written: 0 } }; } };
        } };
      }
    }
  };
}

test('Cloudflare module exports a scheduled handler and no public HTTP trigger', () => {
  assert.equal(typeof worker.scheduled, 'function');
  assert.equal('fetch' in worker, false);
});

test('the scheduled entrypoint passes the actual environment to one runtime step', async () => {
  const calls = [];
  const environment = { DB: { binding: 'test' } };
  const app = createWorker({
    createRuntime: async (env, options) => {
      assert.equal(env, environment);
      assert.equal(options.workProfile, 'a');
      calls.push('runtime-created');
      return { async runScheduledStep(input) {
        calls.push(input);
        return { action: 'wait-for-normal-slot', ran: false, operationMode: 'online' };
      } };
    },
    logger: { info() {} }
  });
  const result = await app.scheduled({ cron: OFFICIAL_CRON, scheduledTime: Date.parse('2026-12-15T15:15:00.000Z') }, environment);
  assert.equal(result.action, 'wait-for-normal-slot');
  assert.equal(calls[0], 'runtime-created');
  assert.equal(calls[1].stepIndex, 0);
});

test('the scheduled :45 wake selects Profile B before research budgets are created', async () => {
  const environment = { DB: { binding: 'test' } };
  let selectedProfile = null;
  const app = createWorker({
    createRuntime: async (_env, options) => {
      selectedProfile = options.workProfile;
      return { async runScheduledStep() {
        return { action: 'wait-for-normal-slot', ran: false, operationMode: 'online' };
      } };
    },
    logger: { info() {} }
  });
  await app.scheduled({
    cron: OFFICIAL_CRON,
    scheduledTime: Date.parse('2026-12-15T15:45:00.000Z')
  }, environment);
  assert.equal(selectedProfile, 'b');
});

test('legacy live-test flag cannot create an observation mode', async () => {
  const calls = [];
  const runtime = {
    repository: { getOperationModeState: async () => ({ mode: 'online', version: 0 }) },
    async startObservation(options) { calls.push(options); }
  };
  const result = await createReleaseRuntime({ RUSTY_LIVE_TEST_MODE: 'true' }, {
    runtimeFactory: (_env, options) => {
      assert.equal(options.workProfile, 'b');
      return runtime;
    },
    workProfile: 'b'
  });
  assert.equal(result, runtime);
  assert.deepEqual(calls, []);
});


function d1GovernorPreflightDb({ snapshotPayload = null } = {}) {
  const calls = [];
  const operationMode = { mode: 'online', version: 1 };
  const snapshotRow = snapshotPayload ? {
    record_type: 'd1_account_usage_snapshot',
    record_id: 'latest',
    payload_json: JSON.stringify(snapshotPayload)
  } : null;
  return {
    calls,
    DB: {
      prepare(sql) {
        return {
          bind(...values) {
            calls.push({ sql, values });
            return {
              async all() {
                if (values[0] === 'd1_account_usage_snapshot') {
                  return { results: snapshotRow ? [snapshotRow] : [], meta: { rows_read: 1, rows_written: 0 } };
                }
                if (values[0] === 'operation_mode') {
                  return {
                    results: [{
                      record_type: 'operation_mode',
                      record_id: 'current',
                      payload_json: JSON.stringify(operationMode)
                    }],
                    meta: { rows_read: 1, rows_written: 0 }
                  };
                }
                return { results: [], meta: { rows_read: 0, rows_written: 0 } };
              },
              async run() {
                return { meta: { rows_read: 0, rows_written: 1, changes: 1 } };
              }
            };
          }
        };
      }
    }
  };
}

test('legacy Workers AI allowance locks do not skip the whole Worker preflight', async () => {
  const env = d1Row({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    resource: 'Cloudflare Workers AI daily Neuron allowance',
    reason: 'ai-daily-neuron-quota-exhausted',
    stoppedAt: '2026-12-15T15:50:00.000Z',
    offUntil: '2026-12-16T00:00:00.000Z'
  });
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T16:00:00.000Z')
  });
  assert.equal(result, null);
});

test('preflight reports the actual resource stored in a daily OFFLINE lock', async () => {
  const env = d1Row({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-read allowance',
    stoppedAt: '2026-12-15T15:50:00.000Z'
  });
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T16:00:00.000Z')
  });
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.resourceLock.resource, 'Cloudflare D1 daily row-read allowance');
  assert.equal(result.result.reason, 'Cloudflare D1 daily row-read allowance exhausted');
});

test('unreadable or missing operation-mode state holds the invocation without declaring OFFLINE', async () => {
  const unavailable = await readOperationModePreflight({ env: {} });
  assert.equal(unavailable.skip, true);
  assert.equal(unavailable.result.action, 'wait-for-operation-mode');
  assert.equal(unavailable.result.operationMode, 'online');
  const missing = await readOperationModePreflight({
    env: { DB: { prepare() { return { bind() { return { async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; } }; } }; } } }
  });
  assert.equal(missing.skip, true);
  assert.equal(missing.result.operationMode, 'online');
});

test('an explicit Cloudflare D1 daily row-read limit puts Rusty OFFLINE until UTC midnight', async () => {
  const env = {
    DB: {
      prepare() {
        return { bind() {
          return { async all() {
            throw Object.assign(
              new Error("Your account has exceeded D1's free tier daily row read limit."),
              { code: 7500 }
            );
          } };
        } };
      }
    }
  };
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T15:50:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.action, 'stay-off');
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.heartbeatStatus, 'allowance-exhausted');
  assert.equal(result.result.reason, 'Cloudflare D1 daily row-read allowance exhausted');
  assert.equal(result.result.offUntil, '2026-12-16T00:00:00.000Z');
  assert.equal(result.result.resourceLock.resource, 'Cloudflare D1 daily row-read allowance');
});

test('preflight recognises a D1 daily read limit nested inside multiple error causes', async () => {
  const root = new Error('worker-preflight-failed', {
    cause: new Error('storage-adapter-failed', {
      cause: Object.assign(
        new Error("Your account has exceeded D1's free tier daily row read limit."),
        { code: 7500 }
      )
    })
  });
  const env = {
    DB: {
      prepare() {
        return { bind() { return { async all() { throw root; } }; } };
      }
    }
  };
  const result = await readOperationModePreflight({
    env,
    now: Date.parse('2026-12-15T15:50:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.offUntil, '2026-12-16T00:00:00.000Z');
});

test('a transient D1 read error still holds preflight without declaring OFFLINE', async () => {
  const env = {
    DB: {
      prepare() {
        return { bind() {
          return { async all() { throw new Error('temporary D1 read interruption'); } };
        } };
      }
    }
  };
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T15:50:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.action, 'wait-for-operation-mode');
  assert.equal(result.result.operationMode, 'online');
  assert.equal(result.result.heartbeatStatus, 'preflight-unavailable');
});

test('legacy observation and non-resource paused states are not OFFLINE', async () => {
  for (const payload of [
    { mode: 'observation' },
    { mode: 'normal' },
    { mode: 'paused', pauseReason: 'temporary verification hold' }
  ]) {
    const result = await readOperationModePreflight({ env: d1Row(payload), now: Date.parse('2026-12-13T02:30:00.000Z') });
    assert.equal(result, null);
  }
});

test('an expired daily resource lock no longer prevents ONLINE operation', async () => {
  const env = d1Row({ mode: 'offline', stopReason: 'allowance-exhausted', resource: 'Cloudflare D1 daily row-read allowance', stoppedAt: '2026-12-12T16:29:42.912Z' });
  const result = await readOperationModePreflight({ env, now: Date.parse('2026-12-13T00:05:00.000Z') });
  assert.equal(result, null);
});

test('preflight does not unlock a current resource lock from a stale reset timestamp', async () => {
  const env = d1Row({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-read allowance',
    stoppedAt: '2026-12-13T02:00:00.000Z',
    offUntil: '2026-12-13T00:00:00.000Z'
  });
  const result = await readOperationModePreflight({ env, now: Date.parse('2026-12-13T02:30:00.000Z') });
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.offUntil, '2026-12-14T00:00:00.000Z');
});

test('identified D1 locks with missing timestamps reach the scheduler for bounded normalization', async () => {
  const env = d1Row({ mode: 'offline', stopReason: 'allowance-exhausted', resource: 'Cloudflare D1 daily row-read allowance' });
  assert.equal(await readOperationModePreflight({ env, now: Date.parse('2026-12-13T02:30:00.000Z') }), null);
});

test('the archived shared Durable Object remains exported but its old work stays retired', async () => {
  const { RustyCoordination } = await import('../../src/worker/index.js');
  const object = new RustyCoordination({}, {});
  const response = await object.fetch();
  assert.equal(response.status, 410);
  assert.match(await response.text(), /OLD LIVE RUSTY RETIRED/);
  assert.equal(await object.alarm(), undefined);
});


test('an explicit D1 daily row-write limit stops this wake and keeps Rusty ONLINE', async () => {
  const env = {
    DB: {
      prepare() {
        return { bind() {
          return { async all() {
            throw new Error("Your account has exceeded D1's free tier daily row write limit.");
          } };
        } };
      }
    }
  };
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T15:50:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.action, 'stop-current-wake');
  assert.equal(result.result.operationMode, 'online');
  assert.equal(result.result.heartbeatStatus, 'failed');
  assert.equal(result.result.errorCode, 'RST-RES-004');
  assert.match(result.result.errorDescription, /free database saves/);
  assert.equal(result.result.offUntil, undefined);
  assert.equal(result.result.resourceLock, undefined);
});

test('generic D1 error 7500 does not create a false resource lock', async () => {
  const env = {
    DB: {
      prepare() {
        return { bind() {
          return { async all() {
            throw Object.assign(new Error('D1_ERROR: Network connection lost.'), { code: 7500 });
          } };
        } };
      }
    }
  };
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T15:50:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.operationMode, 'online');
  assert.equal(result.result.heartbeatStatus, 'preflight-unavailable');
  assert.equal(result.result.errorCode, 'RST-DB-002');
  assert.notEqual(result.result.heartbeatStatus, 'allowance-exhausted');
});


test('legacy scheduled path lazily sends exactly one best-effort PostHog summary', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return { ok: true };
  };
  try {
    const app = createWorker({
      createRuntime: async () => ({
        async runScheduledStep() {
          return { action: 'wait-for-normal-slot', ran: false, operationMode: 'online', heartbeatStatus: 'completed', publicWrites: 0 };
        }
      }),
      logger: { info() {} }
    });
    const pending = [];
    await app.scheduled({
      cron: OFFICIAL_CRON,
      scheduledTime: Date.parse('2026-12-23T17:15:00.000Z')
    }, { POSTHOG_PROJECT_API_KEY: 'test-project-token' }, {
      waitUntil(promise) { pending.push(promise); }
    });
    await Promise.all(pending);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'https://eu.i.posthog.com/capture/');
    assert.equal(JSON.parse(requests[0].options.body).event, 'rusty_heartbeat_summary');
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test('operation-mode preflight records its D1 read in the shared usage meter', async () => {
  const usageMeter = createD1UsageMeter();
  const result = await readOperationModePreflight({
    env: d1Row({ mode: 'online', version: 1 }),
    now: Date.parse('2026-12-29T20:15:00.000Z'),
    d1UsageMeter: usageMeter
  });

  assert.equal(result, null);
  assert.deepEqual(usageMeter.snapshot(), {
    version: 1,
    rowsRead: 1,
    rowsWritten: 0,
    queryCount: 1,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});


test('required D1 governor reserves account-wide capacity before launching a natural Workflow', async () => {
  const env = d1GovernorPreflightDb({
    snapshotPayload: {
      version: 1,
      status: 'complete',
      completenessStatus: 'verified',
      completenessWatermark: '2026-12-30T00:40:00.000Z',
      dayUtc: '2026-12-30',
      retrievedAt: '2026-12-30T00:40:00.000Z',
      queryWindow: {
        from: '2026-12-30T00:00:00.000Z',
        to: '2026-12-30T00:40:00.000Z'
      },
      databaseCountWithUsage: 2,
      accountWideRowsRead: 1000,
      accountWideRowsWritten: 100,
      primaryRowsRead: 900,
      primaryRowsWritten: 90,
      otherDbRowsRead: 100,
      otherDbRowsWritten: 10,
      pollerCallsToday: 2,
      snapshotRegression: false
    }
  });
  const usageMeter = createD1UsageMeter();
  const result = await readOperationModePreflight({
    env: { ...env, RUSTY_D1_DAILY_GOVERNOR_REQUIRED: 'true' },
    now: Date.parse('2026-12-30T00:45:00.000Z'),
    scheduledTime: Date.parse('2026-12-30T00:45:00.000Z'),
    d1UsageMeter: usageMeter
  });

  assert.equal(result.skip, undefined);
  assert.equal(result.d1Reservation.heartbeatId, 'rusty-online-20261230004500000');
  assert.equal(result.d1Reservation.status, 'pending');
  assert.equal(result.d1Reservation.reservedRowsRead, Math.min(
    D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat,
    D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - result.d1Reservation.estimatedRowsRead
  ));
  assert.equal(result.d1Reservation.reservedRowsWritten, Math.min(
    D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat,
    D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten - result.d1Reservation.estimatedRowsWritten
  ));
  assert.equal(usageMeter.snapshot().status, 'complete');
  assert.equal(usageMeter.snapshot().rowsRead, 2);
  // The preflight stores both today's reservation and its next-day carryover.
  assert.equal(usageMeter.snapshot().rowsWritten, 2);
});

test('required D1 governor holds preflight when the account-wide snapshot is missing', async () => {
  const env = d1GovernorPreflightDb();
  const result = await readOperationModePreflight({
    env: { ...env, RUSTY_D1_DAILY_GOVERNOR_REQUIRED: 'true' },
    now: Date.parse('2026-12-30T00:45:00.000Z'),
    scheduledTime: Date.parse('2026-12-30T00:45:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.heartbeatStatus, 'd1-budget-deferred');
  assert.equal(result.result.errorCode, 'RST-RES-006');
  assert.equal(result.result.reason, 'd1-account-usage-snapshot-unavailable');
});


test('D1 governor does not reserve capacity when the required Workflow binding is unavailable', async () => {
  const env = d1GovernorPreflightDb({
    snapshotPayload: {
      version: 1,
      status: 'complete',
      completenessStatus: 'verified',
      completenessWatermark: '2026-12-30T00:40:00.000Z',
      dayUtc: '2026-12-30',
      retrievedAt: '2026-12-30T00:40:00.000Z',
      queryWindow: {
        from: '2026-12-30T00:00:00.000Z',
        to: '2026-12-30T00:40:00.000Z'
      },
      databaseCountWithUsage: 2,
      accountWideRowsRead: 1000,
      accountWideRowsWritten: 100,
      primaryRowsRead: 900,
      primaryRowsWritten: 90,
      otherDbRowsRead: 100,
      otherDbRowsWritten: 10,
      pollerCallsToday: 2,
      snapshotRegression: false
    }
  });
  const result = await readOperationModePreflight({
    env: {
      ...env,
      RUSTY_WORKFLOW_REQUIRED: 'true',
      RUSTY_D1_DAILY_GOVERNOR_REQUIRED: 'true'
    },
    now: Date.parse('2026-12-30T00:45:00.000Z'),
    scheduledTime: Date.parse('2026-12-30T00:45:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.reason, 'workflow-binding-unavailable');
  assert.equal(env.calls.some(call => call.values[0] === 'd1_account_usage_snapshot'), false);
});
