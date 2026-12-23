import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker, { createWorker, createReleaseRuntime, readOperationModePreflight } from '../../src/worker/index.js';
import { OFFICIAL_CRON } from '../../src/worker/scheduled-handler.js';

function d1Row(payload) {
  const calls = [];
  return {
    calls,
    DB: {
      prepare(sql) {
        calls.push(sql);
        return { bind(...values) {
          calls.push(values);
          return { async first() { return { payload_json: JSON.stringify(payload) }; } };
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
    env: { DB: { prepare() { return { bind() { return { async first() { return null; } }; } }; } } }
  });
  assert.equal(missing.skip, true);
  assert.equal(missing.result.operationMode, 'online');
});

test('an explicit Cloudflare D1 daily row-read limit puts Rusty OFFLINE until UTC midnight', async () => {
  const env = {
    DB: {
      prepare() {
        return { bind() {
          return { async first() {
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
        return { bind() { return { async first() { throw root; } }; } };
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
          return { async first() { throw new Error('temporary D1 read interruption'); } };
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
          return { async first() {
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
          return { async first() {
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


test('Workflow-required Cron path does not enqueue a second PostHog report', async () => {
  const created = [];
  const pending = [];
  const app = createWorker({
    createRuntime: async () => { throw new Error('Workflow mode must not construct the legacy runtime'); },
    logger: { info() {} }
  });
  const env = {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    POSTHOG_PROJECT_API_KEY: 'test-project-token',
    RUSTY_RESEARCH_WORKFLOW: {
      async create({ id }) { created.push(id); return { id }; },
      async get(id) { return { id, async status() { return { status: 'running' }; } }; }
    }
  };
  const result = await app.scheduled({
    cron: OFFICIAL_CRON,
    scheduledTime: Date.parse('2026-12-23T17:15:00.000Z')
  }, env, { waitUntil(promise) { pending.push(promise); } });

  assert.equal(result.action, 'workflow-started');
  assert.equal(created.length, 1);
  assert.equal(pending.length, 0);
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

test('Worker and Workflow entrypoints do not statically import PostHog telemetry', async () => {
  const workerSource = await readFile(new URL('../../src/worker/index.js', import.meta.url), 'utf8');
  const workflowSource = await readFile(new URL('../../src/worker/research-workflow-entrypoint.js', import.meta.url), 'utf8');
  assert.equal(workerSource.includes("from './posthog-telemetry.js'"), false);
  assert.equal(workflowSource.includes("from './posthog-telemetry.js'"), false);
  assert.equal(workerSource.includes("import('./posthog-telemetry.js')"), true);
  assert.equal(workflowSource.includes("import('./posthog-telemetry.js')"), true);
});
