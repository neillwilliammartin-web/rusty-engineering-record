import test from 'node:test';
import assert from 'node:assert/strict';
import isolatedWorker from '../../src/worker/isolated-test-entry.js';
import { createD1 } from '../helpers/d1.js';

test('isolated network proof endpoint exercises profile, notification and research readers without reaching fetch', async () => {
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true'
  };
  const url = 'https://isolated.test/network-self-test';
  const methodRejected = await isolatedWorker.fetch(new Request(url, { method: 'POST' }), env);
  assert.equal(methodRejected.status, 405);
  const response = await isolatedWorker.fetch(new Request(url), env);
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.ok, true);
  assert.equal(result.mode, 'isolated-outbound-network-proof');
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.communityActionsDisabled, true);
  assert.equal(result.profileAvailable, false);
  assert.equal(result.inboxAvailable, false);
  assert.equal(result.networkGuardEnabled, true);
  assert.ok(result.blockedOutboundAttempts > 0);
  assert.equal(result.injectedFetchCalls, 0);
  assert.deepEqual(result.errors, []);
  const rateLimited = await isolatedWorker.fetch(new Request(url), env);
  assert.equal(rateLimited.status, 429);
});


test('isolated scheduled runtime uses an empty offline inbox and never reaches external fetch', async () => {
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_TEST_NOW: '2026-12-10T19:15:00.000Z'
  };
  await isolatedWorker.scheduled({
    cron: '15,45 * * * *',
    scheduledTime: Date.parse(env.RUSTY_TEST_NOW)
  }, env);

  const state = await env.DB.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='operation_mode' AND record_id='singleton'"
  ).first();
  const heartbeat = await env.DB.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='heartbeat_state' AND record_id='singleton'"
  ).first();
  const operation = JSON.parse(state.payload_json);
  const heartbeatState = JSON.parse(heartbeat.payload_json);

  assert.equal(operation.mode, 'normal');
  assert.equal(operation.lastLogicalHeartbeat.status, 'completed');
  assert.equal(operation.lastLogicalHeartbeat.reason, null);
  assert.equal(heartbeatState.lastRun.status, 'completed');
  assert.doesNotMatch(JSON.stringify(heartbeatState), /notification-inbox-unavailable/u);
});


test('on-demand isolated scheduled endpoint executes the real bounded scheduled handler without public writes', async () => {
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_TEST_NOW: '2026-12-10T19:15:00.000Z'
  };
  const url = 'https://isolated.test/run-scheduled-now';
  const getRejected = await isolatedWorker.fetch(new Request(url), env);
  assert.equal(getRejected.status, 405);
  const response = await isolatedWorker.fetch(new Request(url, { method: 'POST' }), env);
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.ok, true);
  assert.equal(result.mode, 'on-demand-isolated-scheduled-handler');
  assert.equal(result.eventType, 'fetch-triggered-scheduled-handler');
  assert.equal(result.scheduledHandlerExecuted, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.outboundNetwork, 'blocked');
  assert.equal(result.result.operationMode, 'normal');
  assert.equal(result.result.publicWrites, 0);
  assert.equal(result.result.ran, true);
  assert.equal(result.result.stepBatch.stepCount, 1);
  assert.equal(result.logs.length, 1);
  assert.equal(result.logs[0].event, 'rusty-worker-step-batch-finished');
  assert.ok(result.logs[0].phaseTimings.some(item => item.phase === 'scheduled-step-0'));
  const rateLimited = await isolatedWorker.fetch(new Request(url, { method: 'POST' }), env);
  assert.equal(rateLimited.status, 429);
});
