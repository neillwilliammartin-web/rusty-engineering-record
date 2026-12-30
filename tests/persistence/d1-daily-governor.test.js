import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateD1DailyReservation,
  createD1DailyGovernor,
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
  assert.equal(decision.reservation.reservedRowsRead, Math.floor((3750000 - 100000 - 1000 - 400 - 200) / 46));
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


function fakeD1Database() {
  const rows = new Map();
  const key = (type, id) => type + ':' + id;
  return {
    rows,
    seed(type, id, payload) {
      rows.set(key(type, id), {
        record_type: type, record_id: id, payload_json: JSON.stringify(payload),
        created_at: '2026-12-30T00:00:00.000Z', updated_at: '2026-12-30T00:00:00.000Z'
      });
    },
    prepare(sql) {
      let params = [];
      return {
        bind(...values) { params = values; return this; },
        async all() {
          const found = [];
          for (let i = 0; i < params.length; i += 2) {
            const row = rows.get(key(params[i], params[i + 1]));
            if (row) found.push({ ...row });
          }
          return { results: found, meta: { rows_read: found.length, rows_written: 0 } };
        },
        async run() {
          if (sql.startsWith('INSERT INTO rusty_runtime_records')) {
            const [type, id, createdAt, updatedAt, payload] = params;
            const recordKey = key(type, id);
            if (rows.has(recordKey)) return { meta: { changes: 0, rows_read: 0, rows_written: 0 } };
            rows.set(recordKey, {
              record_type: type, record_id: id, created_at: createdAt,
              updated_at: updatedAt, payload_json: payload
            });
            return { meta: { changes: 1, rows_read: 0, rows_written: 1 } };
          }
          if (sql.startsWith('UPDATE rusty_runtime_records')) {
            const [updatedAt, payload, type, id, previousPayload] = params;
            const recordKey = key(type, id);
            const current = rows.get(recordKey);
            if (!current || current.payload_json !== previousPayload) {
              return { meta: { changes: 0, rows_read: current ? 1 : 0, rows_written: 0 } };
            }
            rows.set(recordKey, { ...current, updated_at: updatedAt, payload_json: payload });
            return { meta: { changes: 1, rows_read: 1, rows_written: 1 } };
          }
          throw new Error('Unexpected fake D1 statement: ' + sql);
        }
      };
    }
  };
}

function accountSnapshot(dayUtc, at, overrides = {}) {
  return {
    version: 1,
    status: 'complete',
    dayUtc,
    retrievedAt: at,
    queryWindow: {
      from: dayUtc + 'T00:00:00.000Z',
      to: at
    },
    accountWideRowsRead: 1000,
    accountWideRowsWritten: 100,
    primaryRowsRead: 900,
    primaryRowsWritten: 90,
    otherDbRowsRead: 100,
    otherDbRowsWritten: 10,
    databaseCountWithUsage: 2,
    pollerCallsToday: 1,
    snapshotRegression: false,
    ...overrides
  };
}

function heartbeatId(scheduledAt) {
  return 'rusty-online-' + scheduledAt.replace(/[-:.TZ]/gu, '');
}

test('D1 daily governor atomically reserves and settles one natural heartbeat exactly once', async () => {
  const db = fakeD1Database();
  const scheduledAt = '2026-12-30T00:15:00.000Z';
  db.seed('d1_account_usage_snapshot', 'latest', accountSnapshot('2026-12-30', '2026-12-30T00:10:00.000Z'));
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: heartbeatId(scheduledAt), scheduledAt, now: '2026-12-30T00:15:10.000Z'
  });
  assert.equal(reserved.status, 'reserved');
  assert.equal(reserved.reservation.status, 'pending');
  assert.equal(reserved.reservation.slotIndex, 0);

  const usageSnapshot = { version: 1, status: 'complete', rowsRead: 1000, rowsWritten: 20, queryCount: 12, unknownMetadataCount: 0 };
  const first = await governor.settleHeartbeat({
    reservation: reserved.reservation, usageSnapshot, settledAt: '2026-12-30T00:20:00.000Z'
  });
  const second = await governor.settleHeartbeat({
    reservation: reserved.reservation, usageSnapshot, settledAt: '2026-12-30T00:21:00.000Z'
  });
  assert.equal(first.status, 'settled');
  assert.equal(first.actualRowsRead, 1100);
  assert.equal(first.actualRowsWritten, 25);
  assert.deepEqual(second, first);
  const state = JSON.parse(db.rows.get('d1_daily_governor:2026-12-30').payload_json);
  assert.equal(state.primaryRowsRead, 1100);
  assert.equal(state.primaryRowsWritten, 25);
  assert.equal(state.reservations[0].status, 'settled');
  const nextDay = JSON.parse(db.rows.get('d1_daily_governor:2026-12-31').payload_json);
  assert.equal(nextDay.carryoverReservations[0].status, 'released');
});

test('D1 daily governor shares concurrent profile reservations through compare-and-swap state', async () => {
  const db = fakeD1Database();
  db.seed('d1_account_usage_snapshot', 'latest', accountSnapshot('2026-12-30', '2026-12-30T00:45:00.000Z'));
  const governor = createD1DailyGovernor(db);
  const [a, b] = await Promise.all([
    governor.reserveHeartbeat({
      heartbeatId: heartbeatId('2026-12-30T00:15:00.000Z'),
      scheduledAt: '2026-12-30T00:15:00.000Z',
      now: '2026-12-30T00:45:10.000Z'
    }),
    governor.reserveHeartbeat({
      heartbeatId: heartbeatId('2026-12-30T00:45:00.000Z'),
      scheduledAt: '2026-12-30T00:45:00.000Z',
      now: '2026-12-30T00:45:10.000Z'
    })
  ]);
  assert.equal(a.status, 'reserved');
  assert.equal(b.status, 'reserved');
  const state = JSON.parse(db.rows.get('d1_daily_governor:2026-12-30').payload_json);
  assert.equal(state.reservations.length, 2);
  assert.equal(new Set(state.reservations.map(item => item.heartbeatId)).size, 2);
});

test('D1 daily governor charges a cross-midnight final slot to both days when it finishes after midnight', async () => {
  const db = fakeD1Database();
  const scheduledAt = '2026-12-30T23:45:00.000Z';
  db.seed('d1_account_usage_snapshot', 'latest', accountSnapshot('2026-12-30', '2026-12-30T23:40:00.000Z'));
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: heartbeatId(scheduledAt), scheduledAt, now: '2026-12-30T23:45:10.000Z'
  });
  assert.equal(reserved.reservation.reserveNextDayCarryover, true);
  assert.ok(db.rows.has('d1_daily_governor:2026-12-31'));

  const settled = await governor.settleHeartbeat({
    reservation: reserved.reservation,
    usageSnapshot: { version: 1, status: 'complete', rowsRead: 1000, rowsWritten: 20, queryCount: 12, unknownMetadataCount: 0 },
    settledAt: '2026-12-31T00:02:00.000Z'
  });
  assert.equal(settled.status, 'settled');
  const nextDay = JSON.parse(db.rows.get('d1_daily_governor:2026-12-31').payload_json);
  assert.equal(nextDay.primaryRowsRead, 1100);
  assert.equal(nextDay.primaryRowsWritten, 25);
  assert.equal(nextDay.carryoverReservations[0].status, 'settled');
});

test('D1 daily governor releases a cross-midnight reservation when the final slot finishes before midnight', async () => {
  const db = fakeD1Database();
  const scheduledAt = '2026-12-30T23:45:00.000Z';
  db.seed('d1_account_usage_snapshot', 'latest', accountSnapshot('2026-12-30', '2026-12-30T23:40:00.000Z'));
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: heartbeatId(scheduledAt), scheduledAt, now: '2026-12-30T23:45:10.000Z'
  });
  await governor.settleHeartbeat({
    reservation: reserved.reservation,
    usageSnapshot: { version: 1, status: 'complete', rowsRead: 1000, rowsWritten: 20, queryCount: 12, unknownMetadataCount: 0 },
    settledAt: '2026-12-30T23:59:00.000Z'
  });
  const nextDay = JSON.parse(db.rows.get('d1_daily_governor:2026-12-31').payload_json);
  assert.equal(nextDay.primaryRowsRead, 0);
  assert.equal(nextDay.carryoverReservations[0].status, 'released');
});

test('D1 daily governor keeps the full reservation when usage metadata is unknown', async () => {
  const db = fakeD1Database();
  const scheduledAt = '2026-12-30T00:15:00.000Z';
  db.seed('d1_account_usage_snapshot', 'latest', accountSnapshot('2026-12-30', '2026-12-30T00:10:00.000Z'));
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: heartbeatId(scheduledAt), scheduledAt, now: '2026-12-30T00:15:10.000Z'
  });
  const result = await governor.settleHeartbeat({
    reservation: reserved.reservation,
    usageSnapshot: { version: 1, status: 'unknown', rowsRead: 0, rowsWritten: 0, queryCount: 1, unknownMetadataCount: 1 },
    settledAt: '2026-12-30T00:20:00.000Z'
  });
  assert.equal(result.status, 'unknown');
  const state = JSON.parse(db.rows.get('d1_daily_governor:2026-12-30').payload_json);
  assert.equal(state.unknown, true);
  assert.equal(state.reservations[0].status, 'unknown');
  assert.equal(state.reservations[0].reservedRowsRead, reserved.reservation.reservedRowsRead);
  const nextDay = JSON.parse(db.rows.get('d1_daily_governor:2026-12-31').payload_json);
  assert.equal(nextDay.unknown, true);
  assert.equal(nextDay.carryoverReservations[0].status, 'unknown');
});

test('D1 governor fails closed when a saved ledger is malformed', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  state.primaryRowsRead = 'not-a-number';
  const decision = calculateD1DailyReservation(state, snapshot(), {
    slotIndex: 2, now: '2026-12-30T01:00:00.000Z'
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'governor-state-invalid');
});

test('D1 governor caps one heartbeat reservation so a late slot cannot take the whole day budget', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T23:45:00.000Z');
  const decision = calculateD1DailyReservation(state, snapshot({
    retrievedAt: '2026-12-30T23:45:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T23:45:00.000Z' },
    accountWideRowsRead: 1000,
    accountWideRowsWritten: 100,
    primaryRowsRead: 900,
    primaryRowsWritten: 90,
    otherDbRowsRead: 100,
    otherDbRowsWritten: 10,
    pollerCallsToday: 48
  }), { slotIndex: 47, now: '2026-12-30T23:45:00.000Z' });
  assert.equal(decision.allowed, true);
  assert.equal(decision.reservation.reservedRowsRead, 200_000);
  assert.equal(decision.reservation.reservedRowsWritten, 4_000);
});


test('D1 governor carries every in-flight heartbeat into the next UTC day until it settles', async () => {
  const db = fakeD1Database();
  const scheduledAt = '2026-12-30T00:15:00.000Z';
  db.seed('d1_account_usage_snapshot', 'latest', accountSnapshot('2026-12-30', '2026-12-30T00:10:00.000Z'));
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: heartbeatId(scheduledAt), scheduledAt, now: '2026-12-30T00:15:10.000Z'
  });
  assert.equal(reserved.reservation.reserveNextDayCarryover, true);
  const nextDayBefore = JSON.parse(db.rows.get('d1_daily_governor:2026-12-31').payload_json);
  assert.equal(nextDayBefore.carryoverReservations[0].status, 'pending');

  await governor.settleHeartbeat({
    reservation: reserved.reservation,
    usageSnapshot: { version: 1, status: 'complete', rowsRead: 500, rowsWritten: 10, queryCount: 6, unknownMetadataCount: 0 },
    settledAt: '2026-12-30T00:20:00.000Z'
  });
  const nextDayAfter = JSON.parse(db.rows.get('d1_daily_governor:2026-12-31').payload_json);
  assert.equal(nextDayAfter.primaryRowsRead, 0);
  assert.equal(nextDayAfter.carryoverReservations[0].status, 'released');
});
