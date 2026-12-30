import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateD1DailyReservation,
  createInitialD1DailyGovernorState,
  d1GovernorSlotIndex,
  validateD1AccountUsageSnapshot
} from '../../src/persistence/d1-daily-governor.js';

function snapshot(overrides = {}) {
  return {
    version: 1,
    status: 'complete',
    dayUtc: '2026-12-30',
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T01:00:00.000Z' },
    accountWideRowsRead: 40000,
    accountWideRowsWritten: 500,
    primaryRowsRead: 39000,
    primaryRowsWritten: 450,
    otherDbRowsRead: 1000,
    otherDbRowsWritten: 50,
    databaseCountWithUsage: 3,
    pollerCallsToday: 4,
    snapshotRegression: false,
    ...overrides
  };
}

test('D1 governor maps the 48 natural UTC slots deterministically', () => {
  assert.equal(d1GovernorSlotIndex('2026-12-30T00:15:00.000Z'), 0);
  assert.equal(d1GovernorSlotIndex('2026-12-30T00:45:00.000Z'), 1);
  assert.equal(d1GovernorSlotIndex('2026-12-30T23:45:00.000Z'), 47);
  assert.throws(() => d1GovernorSlotIndex('2026-12-30T23:30:00.000Z'));
});

test('D1 governor rejects missing, stale, regressed or incomplete account snapshots', () => {
  assert.throws(() => validateD1AccountUsageSnapshot(null, { dayUtc: '2026-12-30', now: '2026-12-30T01:00:00.000Z' }));
  assert.throws(() => validateD1AccountUsageSnapshot(snapshot({ retrievedAt: '2026-12-30T00:00:00.000Z' }), {
    dayUtc: '2026-12-30', now: '2026-12-30T01:00:00.000Z'
  }));
  assert.throws(() => validateD1AccountUsageSnapshot(snapshot({ snapshotRegression: true }), {
    dayUtc: '2026-12-30', now: '2026-12-30T01:00:00.000Z'
  }));
  assert.throws(() => validateD1AccountUsageSnapshot(snapshot({ otherDbRowsRead: 2 }), {
    dayUtc: '2026-12-30', now: '2026-12-30T01:00:00.000Z'
  }));
});

test('D1 governor budgets all databases, local primary usage, poller overhead and 25 percent reserve', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  state.primaryRowsRead = 100000;
  state.primaryRowsWritten = 1000;
  const decision = calculateD1DailyReservation(state, snapshot(), {
    slotIndex: 2, now: '2026-12-30T01:00:00.000Z'
  });
  assert.equal(decision.allowed, true);
  assert.equal(decision.reservation.reservedRowsRead, Math.floor((3750000 - 100000 - 1000 - 400 - 100) / 46));
  assert.equal(decision.reservation.reservedRowsWritten, Math.floor((75000 - 1000 - 20 - 50) / 46));
});

test('D1 governor fails closed when daily account-wide working allowance is spent', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  state.primaryRowsRead = 3_749_900;
  const decision = calculateD1DailyReservation(state, snapshot({
    accountWideRowsRead: 3_749_950,
    primaryRowsRead: 3_749_950,
    otherDbRowsRead: 0
  }), { slotIndex: 47, now: '2026-12-30T01:00:00.000Z' });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'daily-working-budget-exhausted');
});
