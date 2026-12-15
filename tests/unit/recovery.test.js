import test from 'node:test';
import assert from 'node:assert/strict';
import * as recovery from '../../src/application/recovery.js';

test('repairs a missing alarm without starting a heartbeat immediately', () => {
  assert.equal(typeof recovery.planRecovery, 'function');
  const state = { activeRun: null, recoveryAlarm: null, nextHeartbeatAt: '2026-12-07T12:15:00.000Z', holds: [] };
  assert.deepEqual(recovery.planRecovery(state, '2026-12-07T12:00:00.000Z'), {
    action: 'repair-missing-alarm',
    wakeAt: '2026-12-07T12:15:00.000Z',
    startNewRun: false,
    safeWorkAllowed: true,
    publicWritesAllowed: true,
    blockedScopes: []
  });
});

test('waits for a live run and inspects a stale run before replacement', () => {
  const state = {
    activeRun: { runId: 'run-1', leaseExpiresAt: '2026-12-07T12:01:30.000Z' },
    recoveryAlarm: '2026-12-07T12:01:30.000Z',
    holds: []
  };
  assert.equal(recovery.planRecovery(state, '2026-12-07T12:00:30.000Z').action, 'wait-for-active-run');
  assert.equal(recovery.planRecovery(state, '2026-12-07T12:02:00.000Z').action, 'inspect-stale-run');
});

test('runs due work or waits for its future scheduled time', () => {
  const state = { activeRun: null, recoveryAlarm: '2026-12-07T12:15:00.000Z', holds: [] };
  assert.equal(recovery.planRecovery(state, '2026-12-07T12:00:00.000Z').action, 'wait-until-scheduled');
  assert.equal(recovery.planRecovery(state, '2026-12-07T12:15:00.000Z').action, 'run-due-work');
});

test('a narrow public-write hold still allows safe reads and research', () => {
  const state = {
    activeRun: null,
    recoveryAlarm: '2026-12-07T12:15:00.000Z',
    holds: [{ scope: 'public-write', reason: 'verification pending' }]
  };
  const plan = recovery.planRecovery(state, '2026-12-07T12:15:00.000Z');
  assert.equal(plan.startNewRun, true);
  assert.equal(plan.safeWorkAllowed, true);
  assert.equal(plan.publicWritesAllowed, false);
  assert.deepEqual(plan.blockedScopes, ['public-write']);
});

test('an unknown recovery hold scope fails closed instead of allowing public writes', () => {
  const state = {
    activeRun: null,
    recoveryAlarm: '2026-12-07T12:15:00.000Z',
    holds: [{ scope: 'unrecognised-safety-hold', reason: 'unknown hold type' }]
  };
  const plan = recovery.planRecovery(state, '2026-12-07T12:15:00.000Z');
  assert.equal(plan.safeWorkAllowed, false);
  assert.equal(plan.publicWritesAllowed, false);
  assert.equal(plan.startNewRun, false);
  assert.deepEqual(plan.blockedScopes, ['unrecognised-safety-hold']);
});
