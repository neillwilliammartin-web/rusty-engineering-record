import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createOperationModeState,
  startObservationMode,
  pauseObservationMode,
  pauseOperationMode,
  resumeObservationMode,
  resumeOperationMode,
  stopObservationMode,
  lockOperationModeUntilMidnight,
  decideWorkerSchedule,
  completeObservationHeartbeat,
  isObservationEvidenceSuccess
} from '../../src/application/operation-mode.js';

test('normal timetable accepts every quarter-hour wake during fifteen-minute monitoring', () => {
  for (const at of [
    '2026-12-09T16:00:00.000Z',
    '2026-12-09T16:15:00.000Z',
    '2026-12-09T16:30:00.000Z',
    '2026-12-09T16:45:00.000Z'
  ]) {
    assert.equal(decideWorkerSchedule(createOperationModeState(), at).action, 'start-normal-heartbeat');
  }
  assert.equal(decideWorkerSchedule(createOperationModeState(), '2026-12-09T16:37:00.000Z').action, 'wait-for-normal-slot');
});

test('observation mode starts immediately and repeats five minutes after completion', () => {
  let state = startObservationMode(createOperationModeState(), '2026-12-07T13:00:00.000Z');
  let decision = decideWorkerSchedule(state, '2026-12-07T13:00:00.000Z');
  assert.equal(decision.action, 'start-observation-heartbeat');
  state = completeObservationHeartbeat(decision.state, '2026-12-07T13:03:00.000Z');
  assert.equal(state.nextObservationAt, '2026-12-07T13:08:00.000Z');
  assert.equal(decideWorkerSchedule(state, '2026-12-07T13:07:59.000Z').action, 'wait-for-observation-slot');
  assert.equal(decideWorkerSchedule(state, '2026-12-07T13:08:00.000Z').action, 'start-observation-heartbeat');
});

test('an unfinished logical heartbeat continues rather than overlapping or creating another', () => {
  const state = startObservationMode(createOperationModeState(), '2026-12-07T13:00:00.000Z');
  const decision = decideWorkerSchedule(state, '2026-12-07T13:04:00.000Z', { logicalHeartbeatActive: true });
  assert.equal(decision.action, 'continue-logical-heartbeat');
});

test('a fault pauses all new heartbeat work until observation is resumed', () => {
  let state = startObservationMode(createOperationModeState(), '2026-12-07T13:00:00.000Z');
  state = pauseObservationMode(state, '2026-12-07T13:01:00.000Z', 'Profile check failed');
  assert.equal(decideWorkerSchedule(state, '2026-12-07T13:02:00.000Z').action, 'stay-off');
  state = resumeObservationMode(state, '2026-12-07T13:10:00.000Z');
  assert.equal(decideWorkerSchedule(state, '2026-12-07T13:10:00.000Z').action, 'start-observation-heartbeat');
});

test('successful observation switches fully off until midnight and first official heartbeat is 00:15', () => {
  let state = startObservationMode(createOperationModeState(), '2026-12-07T18:00:00.000Z');
  assert.throws(() => stopObservationMode(state, '2026-12-07T18:05:00.000Z', 'evidence-success', {
    logicalHeartbeatActive: true
  }), /logical heartbeat is still active/);
  state = stopObservationMode(state, '2026-12-07T18:05:00.000Z', 'evidence-success');
  assert.equal(state.offUntil, '2026-12-08T00:00:00.000Z');
  assert.equal(state.firstOfficialHeartbeatAt, '2026-12-08T00:15:00.000Z');
  assert.equal(decideWorkerSchedule(state, '2026-12-07T23:45:00.000Z').action, 'stay-off');
  const midnight = decideWorkerSchedule(state, '2026-12-08T00:00:00.000Z');
  assert.equal(midnight.action, 'wait-for-normal-slot');
  assert.equal(midnight.state.mode, 'normal');
  assert.equal(decideWorkerSchedule(midnight.state, '2026-12-08T00:14:00.000Z').action, 'wait-for-normal-slot');
  const official = decideWorkerSchedule(midnight.state, '2026-12-08T00:15:00.000Z');
  assert.equal(official.action, 'start-normal-heartbeat');
  assert.equal(official.slot, '2026-12-08T00:15:00.000Z');
  assert.equal(decideWorkerSchedule(official.state, '2026-12-08T00:45:00.000Z').action, 'start-normal-heartbeat');
});

test('success just after midnight stays fully off until the next midnight and restarts at 00:15', () => {
  const state = startObservationMode(createOperationModeState(), '2026-12-08T00:01:00.000Z');
  const stopped = stopObservationMode(state, '2026-12-08T00:05:00.000Z', 'evidence-success');
  assert.equal(stopped.offUntil, '2026-12-09T00:00:00.000Z');
  assert.equal(stopped.firstOfficialHeartbeatAt, '2026-12-09T00:15:00.000Z');
  assert.equal(decideWorkerSchedule(stopped, '2026-12-08T00:15:00.000Z').action, 'stay-off');
  assert.equal(decideWorkerSchedule(stopped, '2026-12-08T23:45:00.000Z').action, 'stay-off');
  assert.equal(decideWorkerSchedule(stopped, '2026-12-09T00:15:00.000Z').action, 'start-normal-heartbeat');
});

test('five-minute release testing automatically ends at midnight and normal schedule starts at 00:15', () => {
  const state = startObservationMode(createOperationModeState(), '2026-12-07T23:50:00.000Z');
  assert.equal(state.observationEndsAt, '2026-12-08T00:00:00.000Z');
  assert.equal(decideWorkerSchedule(state, '2026-12-07T23:59:00.000Z').action, 'start-observation-heartbeat');
  const midnight = decideWorkerSchedule(state, '2026-12-08T00:00:00.000Z');
  assert.equal(midnight.action, 'wait-for-normal-slot');
  assert.equal(midnight.state.mode, 'normal');
  assert.equal(decideWorkerSchedule(midnight.state, '2026-12-08T00:05:00.000Z').action, 'wait-for-normal-slot');
  assert.equal(decideWorkerSchedule(midnight.state, '2026-12-08T00:15:00.000Z').action, 'start-normal-heartbeat');
  assert.equal(decideWorkerSchedule(midnight.state, '2026-12-08T00:45:00.000Z').action, 'start-normal-heartbeat');
});

test('an unfinished observation heartbeat is closed at midnight so the normal timetable can start', () => {
  const state = {
    ...startObservationMode(createOperationModeState(), '2026-12-07T23:50:00.000Z'),
    activeLogicalHeartbeat: { id: 'old-observation', mode: 'observation', scheduledSlot: '2026-12-07T23:50:00.000Z', startedAt: '2026-12-07T23:50:00.000Z' }
  };
  const decision = decideWorkerSchedule(state, '2026-12-08T00:00:00.000Z', { logicalHeartbeatActive: true });
  assert.equal(decision.action, 'wait-for-normal-slot');
  assert.equal(decision.state.mode, 'normal');
  assert.equal(decision.state.activeLogicalHeartbeat, null);
  assert.equal(decision.state.lastLogicalHeartbeat.id, 'old-observation');
  assert.equal(decision.state.lastLogicalHeartbeat.status, 'completed-with-holds');
  assert.equal(decision.state.lastLogicalHeartbeat.reason, 'observation-deadline-reached');
  assert.equal(decision.state.firstOfficialHeartbeatAt, '2026-12-08T00:15:00.000Z');
  assert.deepEqual(decision.state.pendingNormalSlots, []);
  assert.equal(decideWorkerSchedule(decision.state, '2026-12-08T00:15:00.000Z').action, 'start-normal-heartbeat');
});

test('observation interval cannot be shorter than the one-minute Worker wake', () => {
  assert.throws(() => startObservationMode(createOperationModeState(), '2026-12-07T13:00:00.000Z', 30_000), /at least 60 seconds/);
});

test('evidence requires public proof, accounting proof and no unfinished work', () => {
  const evidence = {
    liveMoltbookVerified: true,
    fullCycleVerified: true,
    publicProfileVerified: true,
    postsVerified: true,
    commentsVerified: true,
    notificationsVerified: true,
    resourceAccountingVerified: true,
    noUnresolvedErrors: true
  };
  assert.equal(isObservationEvidenceSuccess(evidence), false);
  assert.equal(isObservationEvidenceSuccess({ ...evidence, noUnfinishedHeartbeat: true }), true);
});



test('a :45 wake continues an active heartbeat without preserving stale missed wake slots', () => {
  let normal = {
    ...createOperationModeState(),
    mode: 'normal',
    lastStartedSlot: '2026-12-07T15:15:00.000Z',
    pendingNormalSlots: ['2026-12-07T15:30:00.000Z']
  };
  let decision = decideWorkerSchedule(normal, '2026-12-07T15:45:00.000Z', {
    logicalHeartbeatActive: true
  });
  assert.equal(decision.action, 'continue-logical-heartbeat');
  assert.deepEqual(decision.state.pendingNormalSlots, []);

  decision = decideWorkerSchedule(decision.state, '2026-12-07T16:15:00.000Z');
  assert.equal(decision.action, 'start-normal-heartbeat');
  assert.equal(decision.slot, '2026-12-07T16:15:00.000Z');
  assert.deepEqual(decision.state.pendingNormalSlots, []);
});

test('a trial stopped just after midnight stays off until the next midnight', () => {
  const state = stopObservationMode(
    startObservationMode(createOperationModeState(), '2026-12-08T00:00:00.000Z'),
    '2026-12-08T00:05:00.000Z',
    'evidence-success'
  );
  assert.equal(state.offUntil, '2026-12-09T00:00:00.000Z');
  assert.equal(state.firstOfficialHeartbeatAt, '2026-12-09T00:15:00.000Z');
  assert.equal(decideWorkerSchedule(state, '2026-12-08T00:15:00.000Z').action, 'stay-off');
  assert.equal(decideWorkerSchedule(state, '2026-12-08T23:45:00.000Z').action, 'stay-off');
  const midnight = decideWorkerSchedule(state, '2026-12-09T00:00:00.000Z');
  assert.equal(midnight.action, 'wait-for-normal-slot');
  assert.equal(midnight.state.mode, 'normal');
  assert.equal(decideWorkerSchedule(midnight.state, '2026-12-09T00:15:00.000Z').action, 'start-normal-heartbeat');
});

test('manual resume clears an allowance lock only when its original stoppedAt is from a prior UTC day', () => {
  const normalWithStaleLock = {
    ...createOperationModeState(),
    stopReason: 'allowance-exhausted',
    stoppedAt: '2026-12-10T03:45:47.314Z'
  };
  const paused = pauseOperationMode(
    normalWithStaleLock,
    '2026-12-12T21:59:29.540Z',
    'Temporary safety hold'
  );
  assert.equal(paused.mode, 'paused');
  assert.equal(paused.stopReason, 'allowance-exhausted');

  const resumed = resumeOperationMode(paused, '2026-12-12T22:15:00.000Z');
  assert.equal(resumed.mode, 'normal');
  assert.equal(resumed.stopReason, null);
  assert.equal(resumed.pauseReason, null);
  assert.equal(decideWorkerSchedule(resumed, '2026-12-12T22:15:00.000Z').action, 'start-normal-heartbeat');
});

test('manual resume cannot bypass a same-day allowance lock hidden beneath a manual pause', () => {
  const normalWithLiveLock = {
    ...createOperationModeState(),
    stopReason: 'allowance-exhausted',
    stoppedAt: '2026-12-12T16:29:42.912Z'
  };
  const paused = pauseOperationMode(
    normalWithLiveLock,
    '2026-12-12T21:59:29.540Z',
    'Temporary safety hold'
  );
  assert.throws(
    () => resumeOperationMode(paused, '2026-12-12T22:15:00.000Z'),
    /daily Workers AI allowance remains locked/
  );
  assert.equal(paused.mode, 'paused');
  assert.equal(paused.stopReason, 'allowance-exhausted');
});

test('manual resume clears stale allowance metadata for paused observation mode', () => {
  let state = startObservationMode(createOperationModeState(), '2026-12-12T20:00:00.000Z');
  state.stopReason = 'allowance-exhausted';
  state.stoppedAt = '2026-12-10T03:45:47.314Z';
  state = pauseObservationMode(state, '2026-12-12T20:01:00.000Z', 'Temporary safety hold');

  const resumed = resumeOperationMode(state, '2026-12-12T21:55:00.000Z');
  assert.equal(resumed.mode, 'observation');
  assert.equal(resumed.stopReason, null);
  assert.equal(resumed.pauseReason, null);
  assert.equal(resumed.nextObservationAt, '2026-12-12T21:55:00.000Z');
  assert.equal(decideWorkerSchedule(resumed, '2026-12-12T21:55:00.000Z').action, 'start-observation-heartbeat');
});

test('manual resume cannot bypass the automatic midnight allowance lock', () => {
  const locked = lockOperationModeUntilMidnight(
    createOperationModeState(),
    '2026-12-12T20:00:00.000Z'
  );
  assert.equal(locked.mode, 'off');
  assert.throws(() => resumeOperationMode(locked, '2026-12-12T21:55:00.000Z'), /not paused/);
  assert.equal(decideWorkerSchedule(locked, '2026-12-12T21:55:00.000Z').action, 'stay-off');
  assert.equal(locked.stopReason, 'allowance-exhausted');
});

test('the paused mode remembers whether it was normal or observation before the fix', () => {
  let state = startObservationMode(createOperationModeState(), '2026-12-07T13:00:00.000Z');
  state = pauseObservationMode(state, '2026-12-07T13:01:00.000Z', 'Real Moltbook check failed.');
  state = resumeOperationMode(state, '2026-12-07T13:10:00.000Z');
  assert.equal(state.mode, 'observation');
  assert.equal(decideWorkerSchedule(state, '2026-12-07T13:10:00.000Z').action, 'start-observation-heartbeat');
});



test('automatic midnight restart clears yesterday allowance-stop metadata', () => {
  const locked = lockOperationModeUntilMidnight(
    createOperationModeState(),
    '2026-12-10T03:45:47.314Z'
  );
  const restarted = decideWorkerSchedule(locked, '2026-12-11T00:00:00.000Z');
  assert.equal(restarted.action, 'wait-for-normal-slot');
  assert.equal(restarted.state.mode, 'normal');
  assert.equal(restarted.state.stopReason, null);
  assert.equal(restarted.state.stoppedAt, null);
  assert.equal(restarted.state.offUntil, null);
  assert.equal(restarted.state.firstOfficialHeartbeatAt, '2026-12-11T00:15:00.000Z');
});

test('daily allowance exhaustion locks operation until 00:00 and official restart is 00:15', () => {
  const locked = lockOperationModeUntilMidnight(
    startObservationMode(createOperationModeState(), '2026-12-07T17:00:00.000Z'),
    '2026-12-07T19:22:00.000Z'
  );
  assert.equal(locked.mode, 'off');
  assert.equal(locked.offUntil, '2026-12-08T00:00:00.000Z');
  assert.equal(locked.firstOfficialHeartbeatAt, '2026-12-08T00:15:00.000Z');
  assert.equal(decideWorkerSchedule(locked, '2026-12-07T23:45:00.000Z').action, 'stay-off');
  const midnight = decideWorkerSchedule(locked, '2026-12-08T00:00:00.000Z');
  assert.equal(midnight.action, 'wait-for-normal-slot');
  assert.equal(midnight.state.mode, 'normal');
  assert.equal(decideWorkerSchedule(midnight.state, '2026-12-08T00:15:00.000Z').action, 'start-normal-heartbeat');
});
