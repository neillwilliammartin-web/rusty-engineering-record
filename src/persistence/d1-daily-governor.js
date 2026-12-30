// Account-wide D1 governor. The Worker-local meter is reconciled with delayed
// account-wide D1 Insights snapshots. The 25% difference between Cloudflare's
// Free allowance and the working ceiling remains unused as a safety reserve.
export const D1_DAILY_GOVERNOR_LIMITS = Object.freeze({
  providerRowsRead: 5_000_000,
  providerRowsWritten: 100_000,
  workingRowsRead: 3_750_000,
  workingRowsWritten: 75_000,
  naturalSlotsPerDay: 48,
  snapshotMaxAgeMs: 25 * 60_000,
  pollerRowsReadReserve: 100,
  pollerRowsWrittenReserve: 5,
  settlementRowsReadReserve: 100,
  settlementRowsWrittenReserve: 5,
  preflightRowsReadReserve: 200,
  minimumWorkRowsRead: 100,
  minimumWorkRowsWritten: 5,
  maxRowsReadPerHeartbeat: 200_000,
  maxRowsWrittenPerHeartbeat: 4_000
});

const RECORD_TYPE = 'd1_daily_governor';
const SNAPSHOT_TYPE = 'd1_account_usage_snapshot';
const SNAPSHOT_ID = 'latest';
const VERSION = 1;
const MAX_CAS_ATTEMPTS = 3;

export class D1DailyGovernorError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'D1DailyGovernorError';
    this.code = code;
  }
}

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function parseJson(value, label) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new TypeError(label + ' must be an object');
    }
    return parsed;
  } catch {
    throw new D1DailyGovernorError('d1-governor-record-invalid', label + ' is malformed.');
  }
}

function iso(value, label) {
  const milliseconds = Date.parse(value ?? '');
  if (!Number.isFinite(milliseconds)) throw new D1DailyGovernorError('d1-governor-time-invalid', label + ' is invalid.');
  return new Date(milliseconds).toISOString();
}

export function d1GovernorSlotIndex(scheduledAt) {
  const value = iso(scheduledAt, 'scheduled heartbeat time');
  const date = new Date(value);
  const minute = date.getUTCMinutes();
  if (date.getUTCSeconds() !== 0 || date.getUTCMilliseconds() !== 0 ||
      ![15, 45].includes(minute)) {
    throw new D1DailyGovernorError('d1-governor-slot-invalid', 'The D1 governor only accepts natural :15/:45 UTC slots.');
  }
  return date.getUTCHours() * 2 + (minute === 45 ? 1 : 0);
}

function nextUtcDay(dayUtc) {
  const date = new Date(dayUtc + 'T00:00:00.000Z');
  if (!Number.isFinite(date.getTime())) throw new D1DailyGovernorError('d1-governor-day-invalid', 'The D1 governor UTC day is invalid.');
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function createInitialD1DailyGovernorState(dayUtc, now = new Date().toISOString()) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(dayUtc)) throw new TypeError('dayUtc must be YYYY-MM-DD');
  return {
    version: VERSION,
    dayUtc,
    status: 'active',
    unknown: false,
    overdrawn: false,
    primaryRowsRead: 0,
    primaryRowsWritten: 0,
    externalOtherRowsRead: 0,
    externalOtherRowsWritten: 0,
    lastSnapshotPrimaryRowsRead: 0,
    lastSnapshotPrimaryRowsWritten: 0,
    lastSnapshotTo: null,
    lastPollerCallsToday: 0,
    preflightRowsReadReserve: D1_DAILY_GOVERNOR_LIMITS.preflightRowsReadReserve,
    reservations: [],
    carryoverReservations: [],
    createdAt: iso(now, 'governor creation time'),
    updatedAt: iso(now, 'governor update time')
  };
}

export function validateD1AccountUsageSnapshot(snapshot, { dayUtc, now = new Date().toISOString() } = {}) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) ||
      snapshot.version !== VERSION || snapshot.status !== 'complete' ||
      snapshot.dayUtc !== dayUtc || snapshot.snapshotRegression === true) {
    throw new D1DailyGovernorError('d1-account-usage-snapshot-unavailable', 'The account-wide D1 usage snapshot is missing or unsafe.');
  }
  const retrievedAt = Date.parse(snapshot.retrievedAt ?? '');
  const nowMs = Date.parse(iso(now, 'current time'));
  const from = Date.parse(snapshot.queryWindow?.from ?? '');
  const to = Date.parse(snapshot.queryWindow?.to ?? '');
  const expectedFrom = Date.parse(dayUtc + 'T00:00:00.000Z');
  if (![retrievedAt, from, to].every(Number.isFinite) ||
      from !== expectedFrom || to <= from || to > nowMs + 60_000 ||
      nowMs - retrievedAt > D1_DAILY_GOVERNOR_LIMITS.snapshotMaxAgeMs ||
      nowMs - to > D1_DAILY_GOVERNOR_LIMITS.snapshotMaxAgeMs ||
      retrievedAt > nowMs + 60_000) {
    throw new D1DailyGovernorError('d1-account-usage-snapshot-stale', 'The account-wide D1 usage snapshot is too old or has an invalid UTC window.');
  }
  const counters = [
    snapshot.accountWideRowsRead, snapshot.accountWideRowsWritten,
    snapshot.primaryRowsRead, snapshot.primaryRowsWritten,
    snapshot.otherDbRowsRead, snapshot.otherDbRowsWritten,
    snapshot.pollerCallsToday, snapshot.databaseCountWithUsage
  ];
  if (!counters.every(safeCount) || snapshot.pollerCallsToday < 1 ||
      snapshot.accountWideRowsRead < snapshot.primaryRowsRead ||
      snapshot.accountWideRowsWritten < snapshot.primaryRowsWritten ||
      snapshot.otherDbRowsRead !== snapshot.accountWideRowsRead - snapshot.primaryRowsRead ||
      snapshot.otherDbRowsWritten !== snapshot.accountWideRowsWritten - snapshot.primaryRowsWritten) {
    throw new D1DailyGovernorError('d1-account-usage-snapshot-invalid', 'The account-wide D1 usage counters do not reconcile.');
  }
  return Object.freeze({
    ...snapshot,
    retrievedAt: new Date(retrievedAt).toISOString(),
    queryWindow: Object.freeze({
      from: new Date(from).toISOString(),
      to: new Date(to).toISOString()
    })
  });
}

function validateD1GovernorState(state, dayUtc = state?.dayUtc) {
  const counters = [
    state?.primaryRowsRead, state?.primaryRowsWritten,
    state?.externalOtherRowsRead, state?.externalOtherRowsWritten,
    state?.lastSnapshotPrimaryRowsRead, state?.lastSnapshotPrimaryRowsWritten,
    state?.lastPollerCallsToday, state?.preflightRowsReadReserve
  ];
  const validStatus = ['active', 'unknown', 'overdrawn'].includes(state?.status);
  if (!state || state.version !== VERSION || state.dayUtc !== dayUtc ||
      !validStatus || typeof state.unknown !== 'boolean' ||
      typeof state.overdrawn !== 'boolean' || !counters.every(safeCount) ||
      (state.status === 'active' && (state.unknown || state.overdrawn)) ||
      (state.status === 'unknown' && !state.unknown) ||
      (state.status === 'overdrawn' && !state.overdrawn) ||
      !(state.lastSnapshotTo === null ||
        (typeof state.lastSnapshotTo === 'string' && Number.isFinite(Date.parse(state.lastSnapshotTo)))) ||
      !Array.isArray(state.reservations) || !Array.isArray(state.carryoverReservations)) {
    throw new D1DailyGovernorError('d1-governor-state-invalid', 'The saved D1 daily governor state is incomplete or inconsistent.');
  }
  for (const entries of [state.reservations, state.carryoverReservations]) {
    const seen = new Set();
    for (const item of entries) {
      if (!item || typeof item.heartbeatId !== 'string' || !item.heartbeatId ||
          (entries === state.reservations && item.reserveNextDayCarryover !== true) ||
          seen.has(item.heartbeatId) ||
          !['pending', 'settled', 'released', 'unknown'].includes(item.status) ||
          !safeCount(item.reservedRowsRead) || item.reservedRowsRead < D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve + D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsRead ||
          item.reservedRowsRead > D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat ||
          !safeCount(item.reservedRowsWritten) || item.reservedRowsWritten < D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve + D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsWritten ||
          item.reservedRowsWritten > D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat) {
        throw new D1DailyGovernorError('d1-governor-state-invalid', 'A saved D1 reservation is incomplete or inconsistent.');
      }
      seen.add(item.heartbeatId);
      if (['settled', 'released'].includes(item.status) &&
          (!safeCount(item.actualRowsRead) || !safeCount(item.actualRowsWritten))) {
        throw new D1DailyGovernorError('d1-governor-state-invalid', 'A settled D1 reservation has invalid usage totals.');
      }
    }
  }
  return state;
}

function reservationTotals(state, field) {
  const pending = [...(state.reservations ?? []), ...(state.carryoverReservations ?? [])]
    .filter(item => ['pending', 'unknown'].includes(item.status))
    .reduce((total, item) => total + Number(item[field] ?? 0), 0);
  return Number.isSafeInteger(pending) ? pending : Number.MAX_SAFE_INTEGER;
}

export function calculateD1DailyReservation(state, snapshot, { slotIndex, now = new Date().toISOString() } = {}) {
  try { validateD1GovernorState(state); } catch {
    return Object.freeze({ allowed: false, reason: 'governor-state-invalid' });
  }
  if (state.unknown || state.overdrawn || state.status !== 'active') {
    return Object.freeze({ allowed: false, reason: 'governor-state-unknown' });
  }
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= 48) {
    return Object.freeze({ allowed: false, reason: 'natural-slot-invalid' });
  }
  const checkedSnapshot = validateD1AccountUsageSnapshot(snapshot, { dayUtc: state.dayUtc, now });
  if (state.lastSnapshotTo && Date.parse(checkedSnapshot.queryWindow.to) < Date.parse(state.lastSnapshotTo)) {
    return Object.freeze({ allowed: false, reason: 'account-snapshot-regressed' });
  }
  if (checkedSnapshot.otherDbRowsRead < state.externalOtherRowsRead ||
      checkedSnapshot.otherDbRowsWritten < state.externalOtherRowsWritten ||
      checkedSnapshot.primaryRowsRead < state.lastSnapshotPrimaryRowsRead ||
      checkedSnapshot.primaryRowsWritten < state.lastSnapshotPrimaryRowsWritten ||
      checkedSnapshot.pollerCallsToday < state.lastPollerCallsToday) {
    return Object.freeze({ allowed: false, reason: 'account-snapshot-regressed' });
  }

  const pollerRead = checkedSnapshot.pollerCallsToday * D1_DAILY_GOVERNOR_LIMITS.pollerRowsReadReserve;
  const pollerWrite = checkedSnapshot.pollerCallsToday * D1_DAILY_GOVERNOR_LIMITS.pollerRowsWrittenReserve;
  const unmeteredPrimaryRead = Math.max(0,
    checkedSnapshot.primaryRowsRead - state.primaryRowsRead - pollerRead);
  const unmeteredPrimaryWrite = Math.max(0,
    checkedSnapshot.primaryRowsWritten - state.primaryRowsWritten - pollerWrite);
  const pendingRead = reservationTotals(state, 'reservedRowsRead');
  const pendingWrite = reservationTotals(state, 'reservedRowsWritten');

  // Use the larger of local metering and the delayed account-wide observation.
  // This avoids double-counting a lagging feed while never trusting it to be
  // more complete than the Worker-local ledger.
  const estimatedRead = Math.max(
    checkedSnapshot.accountWideRowsRead,
    state.primaryRowsRead + pendingRead + checkedSnapshot.otherDbRowsRead +
      unmeteredPrimaryRead + pollerRead
  ) + state.preflightRowsReadReserve;
  const estimatedWrite = Math.max(
    checkedSnapshot.accountWideRowsWritten,
    state.primaryRowsWritten + pendingWrite + checkedSnapshot.otherDbRowsWritten +
      unmeteredPrimaryWrite + pollerWrite
  );
  const remainingRead = D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - estimatedRead;
  const remainingWrite = D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten - estimatedWrite;
  const remainingSlots = D1_DAILY_GOVERNOR_LIMITS.naturalSlotsPerDay - slotIndex;
  const reservedRowsRead = Math.min(
    Math.floor(remainingRead / remainingSlots),
    D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat
  );
  const reservedRowsWritten = Math.min(
    Math.floor(remainingWrite / remainingSlots),
    D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat
  );
  if (remainingRead <= 0 || remainingWrite <= 0 ||
      reservedRowsRead < D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve + D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsRead ||
      reservedRowsWritten < D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve + D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsWritten) {
    return Object.freeze({
      allowed: false,
      reason: 'daily-working-budget-exhausted',
      estimatedRowsRead: Math.max(0, estimatedRead),
      estimatedRowsWritten: Math.max(0, estimatedWrite),
      remainingRowsRead: Math.max(0, remainingRead),
      remainingRowsWritten: Math.max(0, remainingWrite)
    });
  }
  return Object.freeze({
    allowed: true,
    reservation: Object.freeze({
      version: VERSION,
      heartbeatId: null,
      dayUtc: state.dayUtc,
      slotIndex,
      reservedRowsRead,
      reservedRowsWritten,
      reserveNextDayCarryover: true,
      snapshotRetrievedAt: checkedSnapshot.retrievedAt,
      snapshotWindowTo: checkedSnapshot.queryWindow.to,
      estimatedRowsRead: Math.max(0, estimatedRead),
      estimatedRowsWritten: Math.max(0, estimatedWrite),
      remainingSlots
    })
  });
}

function updateSnapshotPosition(state, snapshot) {
  state.externalOtherRowsRead = snapshot.otherDbRowsRead;
  state.externalOtherRowsWritten = snapshot.otherDbRowsWritten;
  state.lastSnapshotPrimaryRowsRead = snapshot.primaryRowsRead;
  state.lastSnapshotPrimaryRowsWritten = snapshot.primaryRowsWritten;
  state.lastSnapshotTo = snapshot.queryWindow.to;
  state.lastPollerCallsToday = snapshot.pollerCallsToday;
}

function recordArray(state, key) {
  if (!Array.isArray(state[key])) state[key] = [];
  return state[key];
}

function resultChanges(result) {
  const value = result?.meta?.changes ?? result?.changes;
  return Number.isSafeInteger(value) ? value : 0;
}

export function createD1DailyGovernor(db) {
  if (!db || typeof db.prepare !== 'function') throw new TypeError('D1 database binding is required');

  async function readRecords(dayUtc, nextDayUtc = null) {
    const result = await db.prepare(
      'SELECT record_type,record_id,payload_json FROM rusty_runtime_records WHERE ' +
      '(record_type=? AND record_id=?) OR (record_type=? AND record_id=?) OR (record_type=? AND record_id=?)'
    ).bind(
      SNAPSHOT_TYPE, SNAPSHOT_ID,
      RECORD_TYPE, dayUtc,
      RECORD_TYPE, nextDayUtc ?? '__no_next_day__'
    ).all();
    const rows = result?.results ?? [];
    const found = new Map(rows.map(row => [row.record_type + ':' + row.record_id, row.payload_json]));
    return {
      snapshotRaw: found.get(SNAPSHOT_TYPE + ':' + SNAPSHOT_ID) ?? null,
      currentRaw: found.get(RECORD_TYPE + ':' + dayUtc) ?? null,
      nextRaw: nextDayUtc ? found.get(RECORD_TYPE + ':' + nextDayUtc) ?? null : null
    };
  }

  async function saveState(dayUtc, previousRaw, state, now) {
    state.updatedAt = iso(now, 'governor update time');
    const payload = JSON.stringify(state);
    if (previousRaw === null) {
      const result = await db.prepare(
        'INSERT INTO rusty_runtime_records (record_type,record_id,created_at,updated_at,payload_json) ' +
        'VALUES (?,?,?,?,?) ON CONFLICT(record_type,record_id) DO NOTHING'
      ).bind(RECORD_TYPE, dayUtc, state.createdAt, state.updatedAt, payload).run();
      return resultChanges(result) === 1;
    }
    const result = await db.prepare(
      'UPDATE rusty_runtime_records SET updated_at=?,payload_json=? ' +
      'WHERE record_type=? AND record_id=? AND payload_json=?'
    ).bind(state.updatedAt, payload, RECORD_TYPE, dayUtc, previousRaw).run();
    return resultChanges(result) === 1;
  }

  async function reserveHeartbeat({ heartbeatId, scheduledAt, now = new Date().toISOString() } = {}) {
    const at = iso(scheduledAt, 'scheduled heartbeat time');
    const dayUtc = at.slice(0, 10);
    const slotIndex = d1GovernorSlotIndex(at);
    const expectedId = 'rusty-online-' + at.replace(/[-:.TZ]/gu, '');
    if (heartbeatId !== expectedId) throw new D1DailyGovernorError('heartbeat-id-mismatch', 'The D1 reservation does not match the natural heartbeat ID.');
    const nextDayUtc = nextUtcDay(dayUtc);

    for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt += 1) {
      const rows = await readRecords(dayUtc, nextDayUtc);
      const currentState = rows.currentRaw
        ? validateD1GovernorState(parseJson(rows.currentRaw, 'D1 daily governor state'), dayUtc)
        : createInitialD1DailyGovernorState(dayUtc, now);
      const existing = recordArray(currentState, 'reservations')
        .find(item => item.heartbeatId === heartbeatId);
      if (existing) {
        if (existing.status === 'unknown') throw new D1DailyGovernorError('d1-governor-reservation-unknown', 'This heartbeat has an unresolved D1 usage reservation.');
        if (nextDayUtc && existing.status === 'pending') {
          const nextState = rows.nextRaw
            ? validateD1GovernorState(parseJson(rows.nextRaw, 'D1 next-day governor state'), nextDayUtc)
            : createInitialD1DailyGovernorState(nextDayUtc, now);
          const carryovers = recordArray(nextState, 'carryoverReservations');
          const existingCarryover = carryovers.find(item => item.heartbeatId === heartbeatId);
          if (!existingCarryover) {
            carryovers.push({
              heartbeatId,
              status: 'pending',
              reservedRowsRead: existing.reservedRowsRead,
              reservedRowsWritten: existing.reservedRowsWritten,
              createdAt: existing.createdAt
            });
            if (!await saveState(nextDayUtc, rows.nextRaw, nextState, now)) continue;
          } else if (existingCarryover.status !== 'pending') {
            throw new D1DailyGovernorError('d1-governor-carryover-conflict', 'The next-day reservation does not match the pending heartbeat.');
          }
        }
        return Object.freeze({ status: 'reserved', reservation: Object.freeze({ ...existing }) });
      }

      if (currentState.unknown || currentState.overdrawn || currentState.status !== 'active') {
        throw new D1DailyGovernorError('d1-governor-state-unknown', 'The daily D1 governor is not in a safe state.');
      }
      const snapshot = validateD1AccountUsageSnapshot(
        parseJson(rows.snapshotRaw, 'D1 account usage snapshot'),
        { dayUtc, now }
      );
      const decision = calculateD1DailyReservation(currentState, snapshot, { slotIndex, now });
      if (!decision.allowed) {
        throw new D1DailyGovernorError(decision.reason, 'Rusty is protecting the daily D1 working allowance.');
      }

      updateSnapshotPosition(currentState, snapshot);
      const reservation = {
        ...decision.reservation,
        heartbeatId,
        status: 'pending',
        createdAt: iso(now, 'reservation creation time')
      };
      recordArray(currentState, 'reservations').push(reservation);
      if (!await saveState(dayUtc, rows.currentRaw, currentState, now)) continue;

      if (nextDayUtc) {
        const nextState = rows.nextRaw
          ? validateD1GovernorState(parseJson(rows.nextRaw, 'D1 next-day governor state'), nextDayUtc)
          : createInitialD1DailyGovernorState(nextDayUtc, now);
        const carryovers = recordArray(nextState, 'carryoverReservations');
        const existingCarryover = carryovers.find(item => item.heartbeatId === heartbeatId);
        if (!existingCarryover) {
          carryovers.push({
            heartbeatId,
            status: 'pending',
            reservedRowsRead: reservation.reservedRowsRead,
            reservedRowsWritten: reservation.reservedRowsWritten,
            createdAt: reservation.createdAt
          });
          if (!await saveState(nextDayUtc, rows.nextRaw, nextState, now)) continue;
        } else if (existingCarryover.status !== 'pending') {
          throw new D1DailyGovernorError('d1-governor-carryover-conflict', 'The next-day reservation does not match the new heartbeat.');
        }
      }
      return Object.freeze({ status: 'reserved', reservation: Object.freeze({ ...reservation }) });
    }
    throw new D1DailyGovernorError('d1-governor-concurrent-update', 'The D1 daily reservation could not be confirmed after concurrent updates.');
  }

  async function settleHeartbeat({ reservation, usageSnapshot, settledAt = new Date().toISOString() } = {}) {
    if (!reservation || reservation.version !== VERSION ||
        typeof reservation.heartbeatId !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/u.test(reservation.dayUtc) ||
        !safeCount(reservation.reservedRowsRead) ||
        reservation.reservedRowsRead < D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve + D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsRead ||
        reservation.reservedRowsRead > D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat ||
        !safeCount(reservation.reservedRowsWritten) ||
        reservation.reservedRowsWritten < D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve + D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsWritten ||
        reservation.reservedRowsWritten > D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat ||
        reservation.reserveNextDayCarryover !== true) {
      throw new D1DailyGovernorError('d1-governor-reservation-invalid', 'The D1 settlement reservation is invalid.');
    }
    const at = iso(settledAt, 'D1 settlement time');
    const dayUtc = reservation.dayUtc;
    const nextDayUtc = reservation.reserveNextDayCarryover === true ? nextUtcDay(dayUtc) : null;
    const midnightMs = nextDayUtc ? Date.parse(nextDayUtc + 'T00:00:00.000Z') : Number.POSITIVE_INFINITY;
    const complete = usageSnapshot?.status === 'complete' &&
      safeCount(usageSnapshot.rowsRead) && safeCount(usageSnapshot.rowsWritten) &&
      safeCount(usageSnapshot.queryCount) && usageSnapshot.unknownMetadataCount === 0;
    const actualRowsRead = complete
      ? usageSnapshot.rowsRead + D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve : null;
    const actualRowsWritten = complete
      ? usageSnapshot.rowsWritten + D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve : null;

    for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt += 1) {
      const rows = await readRecords(dayUtc, nextDayUtc);
      if (!rows.currentRaw) throw new D1DailyGovernorError('d1-governor-reservation-missing', 'The D1 daily reservation could not be found.');
      const currentState = validateD1GovernorState(parseJson(rows.currentRaw, 'D1 daily governor state'), dayUtc);
      const currentReservation = recordArray(currentState, 'reservations')
        .find(item => item.heartbeatId === reservation.heartbeatId);
      if (!currentReservation) throw new D1DailyGovernorError('d1-governor-reservation-missing', 'The D1 daily reservation could not be found.');

      let currentChanged = false;
      if (currentReservation.status === 'pending') {
        if (!complete) {
          currentReservation.status = 'unknown';
          currentReservation.unknownAt = at;
          currentState.unknown = true;
          currentState.status = 'unknown';
        } else {
          currentReservation.status = 'settled';
          currentReservation.actualRowsRead = actualRowsRead;
          currentReservation.actualRowsWritten = actualRowsWritten;
          currentReservation.settledAt = at;
          currentState.primaryRowsRead += actualRowsRead;
          currentState.primaryRowsWritten += actualRowsWritten;
          if (actualRowsRead > currentReservation.reservedRowsRead ||
              actualRowsWritten > currentReservation.reservedRowsWritten) {
            currentState.overdrawn = true;
            currentState.status = 'overdrawn';
          }
        }
        currentChanged = true;
      } else if (!['settled', 'released', 'unknown'].includes(currentReservation.status)) {
        throw new D1DailyGovernorError('d1-governor-reservation-state-invalid', 'The D1 reservation has an unknown state.');
      }

      if (currentReservation.status === 'unknown') {
        currentState.unknown = true;
        currentState.status = 'unknown';
        currentChanged = true;
      }
      if (currentChanged && !await saveState(dayUtc, rows.currentRaw, currentState, at)) continue;

      if (nextDayUtc) {
        const nextState = rows.nextRaw
          ? validateD1GovernorState(parseJson(rows.nextRaw, 'D1 next-day governor state'), nextDayUtc)
          : createInitialD1DailyGovernorState(nextDayUtc, at);
        const carryovers = recordArray(nextState, 'carryoverReservations');
        let carryover = carryovers.find(item => item.heartbeatId === reservation.heartbeatId);
        let nextChanged = false;
        if (!carryover) {
          carryover = {
            heartbeatId: reservation.heartbeatId,
            status: 'pending',
            reservedRowsRead: currentReservation.reservedRowsRead,
            reservedRowsWritten: currentReservation.reservedRowsWritten,
            createdAt: currentReservation.createdAt ?? at
          };
          carryovers.push(carryover);
          nextChanged = true;
        }

        if (currentReservation.status === 'unknown') {
          if (carryover.status !== 'unknown') {
            carryover.status = 'unknown';
            carryover.unknownAt = currentReservation.unknownAt ?? at;
            nextChanged = true;
          }
          nextState.unknown = true;
          nextState.status = 'unknown';
          nextChanged = true;
        } else if (currentReservation.status === 'settled') {
          const settledAtMs = Date.parse(currentReservation.settledAt ?? at);
          if (settledAtMs < midnightMs) {
            if (carryover.status === 'pending') {
              carryover.status = 'released';
              carryover.actualRowsRead = 0;
              carryover.actualRowsWritten = 0;
              carryover.settledAt = currentReservation.settledAt ?? at;
              nextChanged = true;
            } else if (carryover.status === 'settled') {
              throw new D1DailyGovernorError('d1-governor-carryover-conflict', 'The next-day D1 reservation conflicts with a pre-midnight settlement.');
            }
          } else if (carryover.status === 'pending') {
            carryover.status = 'settled';
            carryover.actualRowsRead = currentReservation.actualRowsRead;
            carryover.actualRowsWritten = currentReservation.actualRowsWritten;
            carryover.settledAt = currentReservation.settledAt ?? at;
            nextState.primaryRowsRead += currentReservation.actualRowsRead;
            nextState.primaryRowsWritten += currentReservation.actualRowsWritten;
            if (currentReservation.actualRowsRead > carryover.reservedRowsRead ||
                currentReservation.actualRowsWritten > carryover.reservedRowsWritten) {
              nextState.overdrawn = true;
              nextState.status = 'overdrawn';
            }
            nextChanged = true;
          } else if (carryover.status === 'settled' &&
              (carryover.actualRowsRead !== currentReservation.actualRowsRead ||
               carryover.actualRowsWritten !== currentReservation.actualRowsWritten)) {
            throw new D1DailyGovernorError('d1-governor-carryover-conflict', 'The next-day D1 settlement does not match the original heartbeat.');
          } else if (carryover.status === 'released') {
            throw new D1DailyGovernorError('d1-governor-carryover-conflict', 'A released next-day D1 reservation cannot become a cross-midnight settlement.');
          }
        }
        if (nextChanged && !await saveState(nextDayUtc, rows.nextRaw, nextState, at)) continue;
      }

      return Object.freeze({
        status: currentReservation.status,
        actualRowsRead: currentReservation.actualRowsRead ?? null,
        actualRowsWritten: currentReservation.actualRowsWritten ?? null
      });
    }
    throw new D1DailyGovernorError('d1-governor-settlement-conflict', 'The D1 usage settlement could not be confirmed after concurrent updates.');
  }

  return Object.freeze({ reserveHeartbeat, settleHeartbeat });
}
