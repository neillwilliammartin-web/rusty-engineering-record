import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { createWorker, createReleaseRuntime, readOperationModePreflight } from '../../src/worker/index.js';
import { OFFICIAL_CRON } from '../../src/worker/scheduled-handler.js';

function d1Row(payload, aiQuotaLock = null) {
  const calls = [];
  return {
    calls,
    DB: {
      prepare(sql) {
        calls.push(sql);
        return { bind(...values) {
          calls.push(values);
          return { async first() {
            return {
              payload_json: JSON.stringify(payload),
              ai_quota_lock_payload_json: aiQuotaLock ? JSON.stringify(aiQuotaLock) : null
            };
          } };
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
    createRuntime: async env => {
      assert.equal(env, environment);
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

test('legacy live-test flag cannot create an observation mode', async () => {
  const calls = [];
  const runtime = {
    repository: { getOperationModeState: async () => ({ mode: 'online', version: 0 }) },
    async startObservation(options) { calls.push(options); }
  };
  const result = await createReleaseRuntime({ RUSTY_LIVE_TEST_MODE: 'true' }, { runtimeFactory: () => runtime });
  assert.equal(result, runtime);
  assert.deepEqual(calls, []);
});

test('confirmed daily allowance exhaustion is the only OFFLINE preflight', async () => {
  const env = d1Row({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    stoppedAt: '2026-12-13T02:00:00.000Z'
  });
  const result = await readOperationModePreflight({ env, now: Date.parse('2026-12-13T02:30:00.000Z') });
  assert.equal(result.skip, true);
  assert.equal(result.result.action, 'stay-off');
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.offUntil, '2026-12-14T00:00:00.000Z');
  assert.equal(result.result.resourceLock.resource, 'Cloudflare Free daily resource allowance',
    'legacy resource locks must not be guessed to be Workers AI exhaustion');
});

test('a persisted D1 row-read exhaustion lock remains labelled as D1 on later wakes', async () => {
  const env = d1Row({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    stoppedAt: '2026-12-15T15:50:00.000Z',
    offUntil: '2026-12-16T00:00:00.000Z',
    lastLogicalHeartbeat: {
      status: 'allowance-exhausted',
      reason: 'd1-daily-row-read-limit'
    }
  });
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T17:30:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.reason, 'Cloudflare D1 daily row-read allowance exhausted');
  assert.equal(result.result.resourceLock.resource, 'Cloudflare D1 daily row-read allowance');
  assert.equal(result.result.offUntil, '2026-12-16T00:00:00.000Z');
});

test('a persisted Workers AI Neuron exhaustion lock puts Rusty OFFLINE until UTC midnight', async () => {
  const env = d1Row(
    { mode: 'online', version: 7 },
    {
      dayUtc: '2026-12-15',
      lockedAt: '2026-12-15T16:20:00.000Z',
      resetAt: '2026-12-16T00:00:00.000Z',
      reason: 'cloudflare-daily-neuron-quota-exhausted',
      model: '@cf/google/gemma-4-26b-a4b-it'
    }
  );
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T17:30:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.reason, 'Cloudflare Workers AI daily Neuron allowance exhausted');
  assert.equal(result.result.resourceLock.resource, 'Cloudflare Workers AI daily Neuron allowance');
  assert.equal(result.result.offUntil, '2026-12-16T00:00:00.000Z');
  assert.equal(env.calls.length, 2, 'the operation-mode and AI lock are read in one D1 query');
  assert.match(env.calls[0], /LEFT JOIN rusty_runtime_records AS ai_quota_lock/u);
});

test('a current AI lock remains active when the prior D1 lock has expired', async () => {
  const env = d1Row(
    {
      mode: 'offline',
      stopReason: 'allowance-exhausted',
      stoppedAt: '2026-12-14T16:20:00.000Z',
      offUntil: '2026-12-15T00:00:00.000Z',
      lastLogicalHeartbeat: {
        status: 'allowance-exhausted',
        reason: 'd1-daily-row-read-limit'
      }
    },
    {
      dayUtc: '2026-12-15',
      lockedAt: '2026-12-15T16:20:00.000Z',
      resetAt: '2026-12-16T00:00:00.000Z',
      reason: 'cloudflare-daily-neuron-quota-exhausted',
      model: '@cf/google/gemma-4-26b-a4b-it'
    }
  );
  const result = await readOperationModePreflight({
    env, now: Date.parse('2026-12-15T17:30:00.000Z')
  });
  assert.equal(result.skip, true);
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.reason, 'Cloudflare Workers AI daily Neuron allowance exhausted');
  assert.equal(result.result.offUntil, '2026-12-16T00:00:00.000Z');
});

test('an expired or malformed Workers AI lock does not keep Rusty OFFLINE', async () => {
  for (const lock of [
    {
      dayUtc: '2026-12-14',
      lockedAt: '2026-12-14T16:20:00.000Z',
      resetAt: '2026-12-15T00:00:00.000Z',
      reason: 'cloudflare-daily-neuron-quota-exhausted'
    },
    {
      dayUtc: '2026-12-15',
      lockedAt: '2026-12-15T16:20:00.000Z',
      resetAt: '2026-12-15T23:00:00.000Z',
      reason: 'cloudflare-daily-neuron-quota-exhausted'
    }
  ]) {
    const result = await readOperationModePreflight({
      env: d1Row({ mode: 'online', version: 7 }, lock),
      now: Date.parse('2026-12-15T17:30:00.000Z')
    });
    assert.equal(result, null);
  }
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
  const env = d1Row({ mode: 'offline', stopReason: 'allowance-exhausted', stoppedAt: '2026-12-12T16:29:42.912Z' });
  const result = await readOperationModePreflight({ env, now: Date.parse('2026-12-13T00:05:00.000Z') });
  assert.equal(result, null);
});

test('preflight does not unlock a current resource lock from a stale reset timestamp', async () => {
  const env = d1Row({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    stoppedAt: '2026-12-13T02:00:00.000Z',
    offUntil: '2026-12-13T00:00:00.000Z'
  });
  const result = await readOperationModePreflight({ env, now: Date.parse('2026-12-13T02:30:00.000Z') });
  assert.equal(result.result.operationMode, 'offline');
  assert.equal(result.result.offUntil, '2026-12-14T00:00:00.000Z');
});

test('missing resource-lock timestamps reach the scheduler for bounded normalization', async () => {
  const env = d1Row({ mode: 'offline', stopReason: 'allowance-exhausted' });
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
