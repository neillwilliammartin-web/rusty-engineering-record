import test from 'node:test';
import assert from 'node:assert/strict';
import * as heartbeat from '../../src/domain/heartbeat.js';

function fresh() {
  return {
    activeRun: null,
    recoveryAlarm: '2026-12-07T12:15:00.000Z',
    nextHeartbeatAt: '2026-12-07T12:15:00.000Z',
    lastRun: null
  };
}

test('only one heartbeat can hold a valid lease', () => {
  assert.equal(typeof heartbeat.acquireHeartbeatLease, 'function');
  const state = fresh();
  assert.deepEqual(heartbeat.acquireHeartbeatLease(state, 'run-1', '2026-12-07T12:00:00.000Z', 90_000), {
    acquired: true, runId: 'run-1', leaseExpiresAt: '2026-12-07T12:01:30.000Z'
  });
  assert.deepEqual(heartbeat.acquireHeartbeatLease(state, 'run-2', '2026-12-07T12:00:10.000Z', 90_000), {
    acquired: false, reason: 'heartbeat-already-running', retryAt: '2026-12-07T12:01:30.000Z'
  });
  assert.equal(state.activeRun.runId, 'run-1');
});

test('only the matching heartbeat can release its lease', () => {
  assert.equal(typeof heartbeat.completeHeartbeat, 'function');
  const state = fresh();
  heartbeat.acquireHeartbeatLease(state, 'run-1', '2026-12-07T12:00:00.000Z', 90_000);
  assert.throws(() => heartbeat.completeHeartbeat(state, 'run-2', { status: 'completed' }, '2026-12-07T12:00:30.000Z'), /matching/i);
  const done = heartbeat.completeHeartbeat(state, 'run-1', { status: 'completed', reason: 'checked' }, '2026-12-07T12:00:30.000Z');
  assert.equal(done.status, 'completed');
  assert.equal(state.activeRun, null);
  assert.equal(state.recoveryAlarm, '2026-12-07T12:15:00.000Z');
});

test('identifies healthy, stale, idle and missing-alarm states', () => {
  assert.equal(typeof heartbeat.inspectHeartbeat, 'function');
  const state = fresh();
  heartbeat.acquireHeartbeatLease(state, 'run-1', '2026-12-07T12:00:00.000Z', 90_000);
  assert.equal(heartbeat.inspectHeartbeat(state, '2026-12-07T12:00:30.000Z').status, 'healthy');
  assert.equal(heartbeat.inspectHeartbeat(state, '2026-12-07T12:02:00.000Z').status, 'stale');
  state.activeRun = null;
  assert.equal(heartbeat.inspectHeartbeat(state, '2026-12-07T12:00:00.000Z').status, 'idle');
  state.recoveryAlarm = null;
  assert.equal(heartbeat.inspectHeartbeat(state, '2026-12-07T12:00:00.000Z').status, 'missing-recovery-alarm');
});
