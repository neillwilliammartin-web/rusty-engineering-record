import test from 'node:test';
import assert from 'node:assert/strict';
import { isHeartbeatLeaseContinuationValid } from '../../src/domain/heartbeat.js';

const runId = 'rusty-online-20261224081500000';
const startedAt = '2026-12-24T08:15:00.000Z';
const leaseExpiresAt = '2026-12-24T09:15:00.000Z';
const state = {
  activeRun: { runId, startedAt, leaseExpiresAt }
};
const continuation = { runId, startedAt, leaseExpiresAt };

test('heartbeat lease continuation accepts the exact active lease tuple before expiry', () => {
  assert.equal(
    isHeartbeatLeaseContinuationValid(state, runId, continuation, '2026-12-24T08:45:00.000Z'),
    true
  );
});

test('heartbeat lease continuation rejects a different run ID', () => {
  assert.equal(
    isHeartbeatLeaseContinuationValid(state, 'rusty-online-other-run', continuation, '2026-12-24T08:45:00.000Z'),
    false
  );
});

test('heartbeat lease continuation rejects a changed start or expiry identity', () => {
  assert.equal(
    isHeartbeatLeaseContinuationValid(state, runId, { ...continuation, startedAt: '2026-12-24T08:16:00.000Z' }, '2026-12-24T08:45:00.000Z'),
    false
  );
  assert.equal(
    isHeartbeatLeaseContinuationValid(state, runId, { ...continuation, leaseExpiresAt: '2026-12-24T09:30:00.000Z' }, '2026-12-24T08:45:00.000Z'),
    false
  );
});

test('heartbeat lease continuation rejects an expired lease and a bare same-run ID', () => {
  assert.equal(
    isHeartbeatLeaseContinuationValid(state, runId, continuation, '2026-12-24T09:15:00.000Z'),
    false
  );
  assert.equal(
    isHeartbeatLeaseContinuationValid(state, runId, { runId }, '2026-12-24T08:45:00.000Z'),
    false
  );
});
