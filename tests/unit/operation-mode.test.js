import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createOperationModeState,
  normalizeOperationModeState,
  startOnlineMode,
  startObservationMode,
  pauseOperationMode,
  pauseObservationMode,
  resumeOperationMode,
  stopObservationMode,
  lockOperationModeUntilMidnight,
  decideWorkerSchedule
} from '../../src/application/operation-mode.js';

test('the only default operation mode is online', () => {
  const state = createOperationModeState();
  assert.equal(state.mode, 'online');
  assert.equal(decideWorkerSchedule(state, '2026-12-13T02:15:00.000Z').action, 'start-normal-heartbeat');
  assert.equal(decideWorkerSchedule(state, '2026-12-13T02:17:00.000Z').action, 'wait-for-normal-slot');
});

test('legacy observation, normal and non-resource pause states migrate to online', () => {
  for (const mode of ['observation', 'normal', 'paused', 'off']) {
    const state = normalizeOperationModeState({ mode, observationEndsAt: '2026-12-13T03:00:00.000Z' });
    assert.equal(state.mode, 'online');
    assert.equal(state.observationEndsAt, null);
    assert.equal(state.pauseReason, null);
  }
  // Legacy generic allowance locks cannot identify the exhausted account-wide resource.
  assert.equal(normalizeOperationModeState({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    stoppedAt: '2026-12-13T02:00:00.000Z'
  }, '2026-12-13T02:30:00.000Z').mode, 'online');

  // An explicitly identified D1 lock remains OFFLINE even when its reset
  // timestamp is missing; its reset is bounded to the next UTC midnight.
  const missingTimestampLock = normalizeOperationModeState(
    {
      mode: 'paused',
      stopReason: 'allowance-exhausted',
      resource: 'Cloudflare D1 daily row-read allowance'
    },
    '2026-12-13T00:05:00.000Z'
  );
  assert.equal(missingTimestampLock.mode, 'offline');
  assert.equal(missingTimestampLock.offUntil, '2026-12-14T00:00:00.000Z');
  assert.equal(normalizeOperationModeState(missingTimestampLock, '2026-12-14T00:00:00.000Z').mode, 'online');
});

test('observation and pause compatibility APIs cannot create a third mode or stop online work', () => {
  const started = startObservationMode(createOperationModeState(), '2026-12-13T02:15:00.000Z');
  assert.equal(started.mode, 'online');
  const paused = pauseObservationMode(started, '2026-12-13T02:16:00.000Z', 'temporary check');
  assert.equal(paused.mode, 'online');
  assert.equal(decideWorkerSchedule(paused, '2026-12-13T02:30:00.000Z').action, 'start-normal-heartbeat');
  assert.equal(pauseOperationMode(started).mode, 'online');
  assert.equal(resumeOperationMode(started, '2026-12-13T02:17:00.000Z').mode, 'online');
  assert.equal(startOnlineMode(createOperationModeState(), '2026-12-13T02:15:00.000Z').mode, 'online');
});

test('only explicit daily resource exhaustion changes operation mode to offline', () => {
  const offline = lockOperationModeUntilMidnight(
    createOperationModeState(), '2026-12-13T02:20:00.000Z', 'allowance-exhausted',
    'Cloudflare D1 daily row-read allowance'
  );
  assert.equal(offline.mode, 'offline');
  assert.equal(offline.stopReason, 'allowance-exhausted');
  assert.equal(offline.resource, 'Cloudflare D1 daily row-read allowance');
  assert.equal(offline.offUntil, '2026-12-14T00:00:00.000Z');
  assert.equal(decideWorkerSchedule(offline, '2026-12-13T23:45:00.000Z').action, 'stay-off');
  const restarted = decideWorkerSchedule(offline, '2026-12-14T00:00:00.000Z');
  assert.equal(restarted.state.mode, 'online');
  assert.equal(restarted.action, 'wait-for-normal-slot');
  assert.equal(restarted.state.firstOfficialHeartbeatAt, '2026-12-14T00:15:00.000Z');
  assert.equal(decideWorkerSchedule(restarted.state, '2026-12-14T00:15:00.000Z').action, 'start-normal-heartbeat');
});


test('D1 daily row-write exhaustion cannot lock the whole Worker offline', () => {
  const legacyWriteLock = normalizeOperationModeState({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-write allowance',
    stoppedAt: '2026-12-13T18:20:00.000Z',
    offUntil: '2026-12-14T00:00:00.000Z',
    firstOfficialHeartbeatAt: '2026-12-14T00:15:00.000Z'
  }, '2026-12-13T18:30:00.000Z');
  assert.equal(legacyWriteLock.mode, 'online');
  assert.equal(legacyWriteLock.stopReason, null);
  assert.equal(legacyWriteLock.resource, null);
  assert.equal(legacyWriteLock.offUntil, null);
  assert.equal(legacyWriteLock.firstOfficialHeartbeatAt, null);
  assert.equal(decideWorkerSchedule(legacyWriteLock, '2026-12-13T18:45:00.000Z').action, 'start-normal-heartbeat');
  const stopped = stopObservationMode(createOperationModeState(), '2026-12-13T18:20:00.000Z', 'allowance-exhausted', 'Cloudflare D1 daily row-write allowance');
  assert.equal(stopped.mode, 'online');
  assert.equal(stopped.offUntil, null);
  assert.throws(() => lockOperationModeUntilMidnight(
    createOperationModeState(), '2026-12-13T18:20:00.000Z', 'allowance-exhausted',
    'Cloudflare D1 daily row-write allowance'
  ), /only the account-wide D1 daily row-read allowance may put Rusty OFFLINE/u);
});

test('an offline lock preserves the exact exhausted resource through normalization', () => {
  const offline = lockOperationModeUntilMidnight(
    createOperationModeState(),
    '2026-12-15T15:50:00.000Z',
    'allowance-exhausted',
    'Cloudflare D1 daily row-read allowance'
  );
  const normalized = normalizeOperationModeState(offline, '2026-12-15T16:00:00.000Z');
  assert.equal(normalized.mode, 'offline');
  assert.equal(normalized.resource, 'Cloudflare D1 daily row-read allowance');
  const online = normalizeOperationModeState(normalized, '2026-12-16T00:00:00.000Z');
  assert.equal(online.mode, 'online');
  assert.equal(online.resource, null);
});

test('a non-resource stop reason cannot take Rusty offline', () => {
  const state = stopObservationMode(createOperationModeState(), '2026-12-13T02:20:00.000Z', 'evidence-success');
  assert.equal(state.mode, 'online');
  assert.equal(state.offUntil, null);
});

test('legacy observation stop cannot take Rusty OFFLINE without explicit D1 row-read limit evidence', () => {
  const state = stopObservationMode(
    createOperationModeState(),
    '2026-12-15T15:50:00.000Z',
    'allowance-exhausted'
  );
  assert.equal(state.mode, 'online');
  assert.equal(state.offUntil, null);
  assert.throws(() => lockOperationModeUntilMidnight(
    createOperationModeState(),
    '2026-12-15T15:50:00.000Z',
    'allowance-exhausted'
  ), /only the account-wide D1 daily row-read allowance may put Rusty OFFLINE/u);
});

test('legacy or Workers AI allowance locks cannot take the whole Worker offline', () => {
  const legacyAiLock = normalizeOperationModeState({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    reason: 'ai-daily-neuron-quota-exhausted',
    stoppedAt: '2026-12-15T15:50:00.000Z',
    offUntil: '2026-12-16T00:00:00.000Z',
    firstOfficialHeartbeatAt: '2026-12-16T00:15:00.000Z'
  }, '2026-12-15T16:00:00.000Z');
  assert.equal(legacyAiLock.mode, 'online');
  assert.equal(legacyAiLock.resource, null);
  assert.equal(legacyAiLock.offUntil, null);
  assert.equal(legacyAiLock.firstOfficialHeartbeatAt, null);
  assert.equal(decideWorkerSchedule(legacyAiLock, '2026-12-15T16:15:00.000Z').action, 'start-normal-heartbeat');

  assert.throws(() => lockOperationModeUntilMidnight(
    createOperationModeState(),
    '2026-12-15T15:50:00.000Z',
    'allowance-exhausted',
    'Cloudflare Workers AI daily Neuron allowance'
  ), /only the account-wide D1 daily row-read allowance may put Rusty OFFLINE/u);
});

test('resource exhaustion cannot be unlocked by a stale or malformed stored reset', () => {
  const currentDayLock = normalizeOperationModeState({
    mode: 'offline', stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-read allowance',
    stoppedAt: '2026-12-13T02:00:00.000Z',
    offUntil: '2026-12-13T00:00:00.000Z'
  }, '2026-12-13T02:30:00.000Z');
  assert.equal(currentDayLock.mode, 'offline');
  assert.equal(currentDayLock.offUntil, '2026-12-14T00:00:00.000Z');

  const malformedReset = normalizeOperationModeState({
    mode: 'offline', stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-read allowance',
    offUntil: 'not-a-date'
  }, '2026-12-13T02:30:00.000Z');
  assert.equal(malformedReset.mode, 'offline');
  assert.equal(malformedReset.offUntil, '2026-12-14T00:00:00.000Z');

  const expiredLock = normalizeOperationModeState({
    mode: 'offline', stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-read allowance',
    stoppedAt: '2026-12-12T16:29:42.912Z',
    offUntil: '2026-12-13T00:00:00.000Z'
  }, '2026-12-13T00:05:00.000Z');
  assert.equal(expiredLock.mode, 'online');
});

test('an active logical heartbeat continues rather than overlapping', () => {
  const state = startOnlineMode(createOperationModeState(), '2026-12-13T02:15:00.000Z');
  const decision = decideWorkerSchedule(state, '2026-12-13T02:16:00.000Z', { logicalHeartbeatActive: true });
  assert.equal(decision.action, 'continue-logical-heartbeat');
});
