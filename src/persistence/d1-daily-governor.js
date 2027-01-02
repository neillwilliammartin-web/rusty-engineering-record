// Account-wide D1 governor. The Worker-local meter is reconciled with delayed
// account-wide D1 Insights snapshots. The 25% difference between Cloudflare's
// Free allowance and the working ceiling remains unused as a safety reserve.
export const D1_DAILY_GOVERNOR_LIMITS = Object.freeze({
  providerRowsRead: 5_000_000,
  providerRowsWritten: 100_000,
  workingRowsRead: 3_750_000,
  workingRowsWritten: 75_000,
  naturalSlotsPerDay: 48,
  maxRowsReadPerHeartbeat: 200_000,
  maxRowsWrittenPerHeartbeat: 18_440,
  maxHeartbeatExecutionRowsRead: 200_000,
  maxHeartbeatExecutionRowsWritten: 18_440,
  maxSingleStepRowsRead: 150_000,
  maxSingleStepRowsWritten: 7_000,
  maxWorkUnitRowsRead: 15_000,
  maxWorkUnitRowsWritten: 800,
  finalizationReserveRowsRead: 10_000,
  finalizationReserveRowsWritten: 10_628,
  finalizationStepRowsRead: 9_987,
  finalizationStepRowsWritten: 10_620,
  providerGuardRowsReadReserve: 500_000,
  providerGuardRowsWrittenReserve: 10_000,
  preflightRowsReadReserve: 200,
  preflightRowsWrittenReserve: 12,
  minimumWorkRowsRead: 100,
  minimumWorkRowsWritten: 5,
  snapshotMaxAgeMs: 35 * 60_000, // Normal freshness: 30-minute poller cadence plus five-minute Insights window offset.
  snapshotFallbackMaxAgeMs: 90 * 60_000, // Bounded stale fallback; beyond this only a status-only heartbeat is allowed.
  pollerRowsReadReserve: 100,
  pollerRowsWrittenReserve: 5,
  settlementRowsReadReserve: 13,
  settlementRowsWrittenReserve: 8
});

export const D1_DAILY_GOVERNOR_ESTIMATION = Object.freeze({
  version: 1,
  method: 'post-release-observed-window-rate-x2',
  multiplier: 2,
  insightsWindowEndOffsetMs: 5 * 60_000,
  readBaseline: Object.freeze({
    from: '2026-12-30T01:15:00.000Z',
    to: '2026-12-30T01:20:00.000Z',
    rows: 51_347
  }),
  writeBaseline: Object.freeze({
    from: '2026-12-30T00:00:00.000Z',
    to: '2026-12-30T19:51:00.000Z',
    rows: 18_676
  })
});

const RECORD_TYPE = 'd1_daily_governor';
const SNAPSHOT_TYPE = 'd1_account_usage_snapshot';
const SNAPSHOT_ID = 'latest';
const VERSION = 1;
const MAX_CAS_ATTEMPTS = 3;

function isUtcDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
    Number.isFinite(Date.parse(value + 'T00:00:00.000Z')) &&
    new Date(value + 'T00:00:00.000Z').toISOString().slice(0, 10) === value;
}

function isIsoTimestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value;
}

function isGovernorPayload(value, dayUtc, { createdAt = null, updatedAt = null } = {}) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = JSON.parse(value);
    return !!parsed && typeof parsed === 'object' && !Array.isArray(parsed) &&
      parsed.dayUtc === dayUtc &&
      (createdAt === null || parsed.createdAt === createdAt) &&
      (updatedAt === null || parsed.updatedAt === updatedAt);
  } catch {
    return false;
  }
}

export function createD1DailyGovernorQueryCatalogueEntries() {
  return [
    {
      id: 'daily-governor-read-records',
      sql: 'SELECT record_type,record_id,payload_json FROM rusty_runtime_records WHERE (record_type=? AND record_id=?) OR (record_type=? AND record_id=?) OR (record_type=? AND record_id=?)',
      validateBindings: values => values.length === 6 &&
        values[0] === SNAPSHOT_TYPE && values[1] === SNAPSHOT_ID &&
        values[2] === RECORD_TYPE && isUtcDay(values[3]) &&
        values[4] === RECORD_TYPE &&
        (values[5] === nextUtcDay(values[3]) || values[5] === '__no_next_day__')
    },
    {
      id: 'daily-governor-read-latest-snapshot',
      sql: 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1',
      validateBindings: values => values.length === 2 &&
        values[0] === SNAPSHOT_TYPE && values[1] === SNAPSHOT_ID
    },
    {
      id: 'daily-governor-insert-state',
      sql: 'INSERT INTO rusty_runtime_records (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?) ON CONFLICT(record_type,record_id) DO NOTHING',
      validateBindings: values => values.length === 5 &&
        values[0] === RECORD_TYPE && isUtcDay(values[1]) &&
        isIsoTimestamp(values[2]) && isIsoTimestamp(values[3]) &&
        isGovernorPayload(values[4], values[1], { createdAt: values[2], updatedAt: values[3] })
    },
    {
      id: 'daily-governor-update-state-cas',
      sql: 'UPDATE rusty_runtime_records SET updated_at=?,payload_json=? WHERE record_type=? AND record_id=? AND payload_json=?',
      validateBindings: values => values.length === 5 &&
        isIsoTimestamp(values[0]) && values[2] === RECORD_TYPE &&
        isUtcDay(values[3]) && isGovernorPayload(values[1], values[3], { updatedAt: values[0] }) &&
        isGovernorPayload(values[4], values[3])
    }
  ];
}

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

export function estimateD1AccountUsageUpperBound(snapshot, { now = snapshot?.retrievedAt } = {}) {
  const rowsRead = snapshot?.accountWideRowsRead;
  const rowsWritten = snapshot?.accountWideRowsWritten;
  const from = Date.parse(snapshot?.queryWindow?.from ?? '');
  const to = Date.parse(snapshot?.queryWindow?.to ?? '');
  const retrievedAt = snapshot?.retrievedAt;
  const elapsedMs = to - from;
  const nowMs = Date.parse(now ?? '');
  const baseTailHorizonMs = D1_DAILY_GOVERNOR_ESTIMATION.insightsWindowEndOffsetMs +
    D1_DAILY_GOVERNOR_LIMITS.snapshotMaxAgeMs;
  // Extend the allowance to cover the entire reporting gap, not merely the
  // normal 35-minute freshness window. The five-minute offset is retained.
  const tailHorizonMs = Math.max(baseTailHorizonMs,
    Math.max(0, nowMs - to) + D1_DAILY_GOVERNOR_ESTIMATION.insightsWindowEndOffsetMs);
  if (!safeCount(rowsRead) || !safeCount(rowsWritten) ||
      !Number.isFinite(from) || !Number.isFinite(to) || elapsedMs <= 0 ||
      !Number.isFinite(nowMs) ||
      typeof retrievedAt !== 'string' || !Number.isFinite(Date.parse(retrievedAt))) {
    throw new D1DailyGovernorError(
      'd1-account-usage-snapshot-estimate-invalid',
      'The account-wide D1 usage cannot be estimated from incomplete counters or a missing UTC window.'
    );
  }
  const readBaselineWindowMs = Date.parse(D1_DAILY_GOVERNOR_ESTIMATION.readBaseline.to) -
    Date.parse(D1_DAILY_GOVERNOR_ESTIMATION.readBaseline.from);
  const writeBaselineWindowMs = Date.parse(D1_DAILY_GOVERNOR_ESTIMATION.writeBaseline.to) -
    Date.parse(D1_DAILY_GOVERNOR_ESTIMATION.writeBaseline.from);
  const baselineRowsReadPerTailWindow = Math.ceil(
    D1_DAILY_GOVERNOR_ESTIMATION.readBaseline.rows * tailHorizonMs / readBaselineWindowMs
  );
  const baselineRowsWrittenPerTailWindow = Math.ceil(
    D1_DAILY_GOVERNOR_ESTIMATION.writeBaseline.rows * tailHorizonMs / writeBaselineWindowMs
  );
  const currentDayAverageRowsReadPerTailWindow = Math.ceil(rowsRead * tailHorizonMs / elapsedMs);
  const currentDayAverageRowsWrittenPerTailWindow = Math.ceil(rowsWritten * tailHorizonMs / elapsedMs);
  const tailAllowanceRowsRead = Math.ceil(
    Math.max(baselineRowsReadPerTailWindow, currentDayAverageRowsReadPerTailWindow) *
      D1_DAILY_GOVERNOR_ESTIMATION.multiplier
  );
  const tailAllowanceRowsWritten = Math.ceil(
    Math.max(baselineRowsWrittenPerTailWindow, currentDayAverageRowsWrittenPerTailWindow) *
      D1_DAILY_GOVERNOR_ESTIMATION.multiplier
  );
  const estimatedAccountWideRowsRead = rowsRead + tailAllowanceRowsRead;
  const estimatedAccountWideRowsWritten = rowsWritten + tailAllowanceRowsWritten;
  if (![baselineRowsReadPerTailWindow, baselineRowsWrittenPerTailWindow,
    currentDayAverageRowsReadPerTailWindow, currentDayAverageRowsWrittenPerTailWindow,
    tailAllowanceRowsRead, tailAllowanceRowsWritten,
    estimatedAccountWideRowsRead, estimatedAccountWideRowsWritten].every(safeCount)) {
    throw new D1DailyGovernorError(
      'd1-account-usage-snapshot-estimate-invalid',
      'The conservative D1 usage estimate exceeded safe integer bounds.'
    );
  }
  const estimate = Object.freeze({
    version: D1_DAILY_GOVERNOR_ESTIMATION.version,
    method: D1_DAILY_GOVERNOR_ESTIMATION.method,
    calculatedAt: new Date(nowMs).toISOString(),
    tailHorizonMs,
    multiplier: D1_DAILY_GOVERNOR_ESTIMATION.multiplier,
    readBaseline: Object.freeze({
      ...D1_DAILY_GOVERNOR_ESTIMATION.readBaseline,
      windowMs: readBaselineWindowMs,
      rowsPerTailWindow: baselineRowsReadPerTailWindow
    }),
    writeBaseline: Object.freeze({
      ...D1_DAILY_GOVERNOR_ESTIMATION.writeBaseline,
      windowMs: writeBaselineWindowMs,
      rowsPerTailWindow: baselineRowsWrittenPerTailWindow
    }),
    currentDayAverageRowsReadPerTailWindow,
    currentDayAverageRowsWrittenPerTailWindow,
    tailAllowanceRowsRead,
    tailAllowanceRowsWritten,
    estimatedAccountWideRowsRead,
    estimatedAccountWideRowsWritten
  });
  return Object.freeze({
    estimate,
    estimatedAccountWideRowsRead,
    estimatedAccountWideRowsWritten
  });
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

export function classifyWorkflowReservationState(status) {
  if (['complete', 'errored', 'terminated'].includes(status)) return 'terminal';
  if (['running', 'queued', 'waiting', 'paused', 'waitingForPause'].includes(status)) return 'active';
  if (status === 'not-found' || status === 'missing' || status === 'not-created') return 'ambiguous';
  return 'unknown';
}

export function createD1SettlementFingerprint({ reservation, usageSnapshot, terminalEvidence = null, reconciliation = null } = {}) {
  const canonical = {
    version: 1,
    heartbeatId: reservation?.heartbeatId ?? null,
    settlementId: reservation?.settlementId ?? null,
    dayUtc: reservation?.dayUtc ?? null,
    reservedRowsRead: safeCount(reservation?.reservedRowsRead) ? reservation.reservedRowsRead : null,
    reservedRowsWritten: safeCount(reservation?.reservedRowsWritten) ? reservation.reservedRowsWritten : null,
    status: usageSnapshot?.status ?? 'unknown',
    rowsRead: safeCount(usageSnapshot?.rowsRead) ? usageSnapshot.rowsRead : null,
    rowsWritten: safeCount(usageSnapshot?.rowsWritten) ? usageSnapshot.rowsWritten : null,
    queryCount: safeCount(usageSnapshot?.queryCount) ? usageSnapshot.queryCount : null,
    unknownMetadataCount: safeCount(usageSnapshot?.unknownMetadataCount) ? usageSnapshot.unknownMetadataCount : null,
    terminalEvidence,
    reconciliation: reconciliation ? {
      reconciliationId: reconciliation.reconciliationId ?? null,
      reconciliationRevision: reconciliation.reconciliationRevision ?? null,
      authorisedBy: reconciliation.authorisedBy ?? null,
      authorisedAt: reconciliation.authorisedAt ?? null,
      changeReference: reconciliation.changeReference ?? null
    } : null
  };
  return 'd1-settlement-fp:v1:' + encodeURIComponent(JSON.stringify(canonical));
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

export function validateD1AccountUsageSnapshot(snapshot, { dayUtc, now = new Date().toISOString(), allowStaleFallback = false } = {}) {
  const verified = snapshot?.status === 'complete' && snapshot?.completenessStatus === 'verified';
  const legacyUnverified = snapshot?.status === 'unverified' &&
    snapshot?.completenessStatus === 'unverified';
  const explicitlyEstimated = snapshot?.status === 'estimated' &&
    snapshot?.completenessStatus === 'estimated';
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) ||
      snapshot.version !== VERSION || (!verified && !legacyUnverified && !explicitlyEstimated) ||
      snapshot.dayUtc !== dayUtc || snapshot.snapshotRegression === true) {
    throw new D1DailyGovernorError('d1-account-usage-snapshot-unavailable', 'The account-wide D1 usage snapshot is missing, unverified or unsafe.');
  }
  const retrievedAt = Date.parse(snapshot.retrievedAt ?? '');
  const nowMs = Date.parse(iso(now, 'current time'));
  const from = Date.parse(snapshot.queryWindow?.from ?? '');
  const to = Date.parse(snapshot.queryWindow?.to ?? '');
  const completenessWatermark = Date.parse(snapshot.completenessWatermark ?? '');
  const expectedFrom = Date.parse(dayUtc + 'T00:00:00.000Z');
  const snapshotAgeMs = nowMs - retrievedAt;
  const snapshotWindowAgeMs = nowMs - to;
  const normallyFresh = snapshotAgeMs <= D1_DAILY_GOVERNOR_LIMITS.snapshotMaxAgeMs &&
    snapshotWindowAgeMs <= D1_DAILY_GOVERNOR_LIMITS.snapshotMaxAgeMs;
  const fallbackWithinLimit = allowStaleFallback &&
    snapshotAgeMs <= D1_DAILY_GOVERNOR_LIMITS.snapshotFallbackMaxAgeMs &&
    snapshotWindowAgeMs <= D1_DAILY_GOVERNOR_LIMITS.snapshotFallbackMaxAgeMs +
      D1_DAILY_GOVERNOR_ESTIMATION.insightsWindowEndOffsetMs;
  if (![retrievedAt, from, to].every(Number.isFinite) ||
      from !== expectedFrom || to <= from || to > nowMs + 60_000 ||
      (!normallyFresh && !fallbackWithinLimit) ||
      retrievedAt > nowMs + 60_000 || retrievedAt < to) {
    throw new D1DailyGovernorError('d1-account-usage-snapshot-stale', 'The account-wide D1 usage snapshot is too old or has an invalid UTC window.');
  }
  const staleFallback = !normallyFresh;
  if (verified) {
    if (!Number.isFinite(completenessWatermark) || completenessWatermark < to ||
        completenessWatermark > nowMs + 60_000) {
      throw new D1DailyGovernorError('d1-account-usage-snapshot-unavailable', 'The account-wide D1 usage snapshot has no valid completeness watermark covering its full reporting window.');
    }
  } else if (snapshot.completenessWatermark !== null ||
      snapshot.completenessReason !== 'provider-completeness-watermark-missing-or-insufficient') {
    throw new D1DailyGovernorError('d1-account-usage-snapshot-unavailable', 'The account-wide D1 snapshot is not provider-verified and does not carry the recognised estimate-only status.');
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
  let estimate = null;
  let estimatedAccountWideRowsRead = snapshot.accountWideRowsRead;
  let estimatedAccountWideRowsWritten = snapshot.accountWideRowsWritten;
  let completenessStatus = 'verified';
  let status = 'complete';
  if (!verified) {
    // Validate a persisted estimate against the exact retrieval-time calculation
    // before extending its tail for the current stale/fresh evaluation time.
    const persistedExpected = estimateD1AccountUsageUpperBound(snapshot, {
      now: new Date(retrievedAt).toISOString()
    });
    if (explicitlyEstimated &&
        (JSON.stringify(snapshot.estimate) !== JSON.stringify(persistedExpected.estimate) ||
         snapshot.estimatedAccountWideRowsRead !== persistedExpected.estimatedAccountWideRowsRead ||
         snapshot.estimatedAccountWideRowsWritten !== persistedExpected.estimatedAccountWideRowsWritten)) {
      throw new D1DailyGovernorError('d1-account-usage-snapshot-estimate-invalid', 'The persisted D1 estimate does not match the documented retrieval-time calculation.');
    }
    if (legacyUnverified &&
        (snapshot.estimate !== undefined ||
         snapshot.estimatedAccountWideRowsRead !== undefined ||
         snapshot.estimatedAccountWideRowsWritten !== undefined)) {
      throw new D1DailyGovernorError('d1-account-usage-snapshot-estimate-invalid', 'A legacy unverified snapshot contains unvalidated estimate fields.');
    }
    const expected = estimateD1AccountUsageUpperBound(snapshot, { now: new Date(nowMs).toISOString() });
    estimate = expected.estimate;
    estimatedAccountWideRowsRead = expected.estimatedAccountWideRowsRead;
    estimatedAccountWideRowsWritten = expected.estimatedAccountWideRowsWritten;
    completenessStatus = 'estimated';
    status = 'estimated';
  } else if (staleFallback) {
    if ((snapshot.estimatedAccountWideRowsRead !== undefined &&
        snapshot.estimatedAccountWideRowsRead !== snapshot.accountWideRowsRead) ||
        (snapshot.estimatedAccountWideRowsWritten !== undefined &&
        snapshot.estimatedAccountWideRowsWritten !== snapshot.accountWideRowsWritten)) {
      throw new D1DailyGovernorError('d1-account-usage-snapshot-invalid', 'A provider-verified D1 snapshot must not contain an additional estimated usage allowance.');
    }
    const expected = estimateD1AccountUsageUpperBound(snapshot, { now: new Date(nowMs).toISOString() });
    estimate = expected.estimate;
    estimatedAccountWideRowsRead = expected.estimatedAccountWideRowsRead;
    estimatedAccountWideRowsWritten = expected.estimatedAccountWideRowsWritten;
    completenessStatus = 'estimated';
    status = 'estimated';
  } else if (
    (snapshot.estimatedAccountWideRowsRead !== undefined &&
      snapshot.estimatedAccountWideRowsRead !== snapshot.accountWideRowsRead) ||
    (snapshot.estimatedAccountWideRowsWritten !== undefined &&
      snapshot.estimatedAccountWideRowsWritten !== snapshot.accountWideRowsWritten)
  ) {
    throw new D1DailyGovernorError('d1-account-usage-snapshot-invalid', 'A provider-verified D1 snapshot must not contain an additional estimated usage allowance.');
  }
  return Object.freeze({
    ...snapshot,
    status,
    completenessStatus,
    estimate,
    estimatedAccountWideRowsRead,
    estimatedAccountWideRowsWritten,
    freshnessMode: staleFallback ? 'stale-fallback' : 'fresh',
    snapshotAgeMs: Math.max(0, snapshotAgeMs),
    snapshotWindowAgeMs: Math.max(0, snapshotWindowAgeMs),
    retrievedAt: new Date(retrievedAt).toISOString(),
    queryWindow: Object.freeze({
      from: new Date(from).toISOString(),
      to: new Date(to).toISOString()
    })
  });
}

function reservationTotals(state, field) {
  const pending = [...(state.reservations ?? []), ...(state.carryoverReservations ?? [])]
    .filter(item => ['pending', 'unknown'].includes(item.status))
    .reduce((total, item) => total + Number(item[field] ?? 0), 0);
  return Number.isSafeInteger(pending) ? pending : Number.MAX_SAFE_INTEGER;
}

export function calculateD1DailyReservation(state, snapshot, { slotIndex, now = new Date().toISOString(), allowStaleFallback = false } = {}) {
  if (!state || state.version !== VERSION || state.unknown || state.overdrawn || state.status !== 'active') {
    return Object.freeze({ allowed: false, reason: 'governor-state-unknown' });
  }
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= 48) {
    return Object.freeze({ allowed: false, reason: 'natural-slot-invalid' });
  }
  const checkedSnapshot = validateD1AccountUsageSnapshot(snapshot, { dayUtc: state.dayUtc, now, allowStaleFallback });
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
  const snapshotTailRead = checkedSnapshot.estimatedAccountWideRowsRead -
    checkedSnapshot.accountWideRowsRead;
  const snapshotTailWrite = checkedSnapshot.estimatedAccountWideRowsWritten -
    checkedSnapshot.accountWideRowsWritten;
  const estimatedRead = Math.max(
    checkedSnapshot.estimatedAccountWideRowsRead,
    state.primaryRowsRead + pendingRead + checkedSnapshot.otherDbRowsRead +
      unmeteredPrimaryRead + pollerRead + snapshotTailRead
  );
  const estimatedWrite = Math.max(
    checkedSnapshot.estimatedAccountWideRowsWritten,
    state.primaryRowsWritten + pendingWrite + checkedSnapshot.otherDbRowsWritten +
      unmeteredPrimaryWrite + pollerWrite + snapshotTailWrite
  );
  const remainingRead = D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - estimatedRead;
  const remainingWrite = D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten - estimatedWrite;
  const remainingSlots = D1_DAILY_GOVERNOR_LIMITS.naturalSlotsPerDay - slotIndex;
  // Only one heartbeat reservation may be in flight. Reserve a bounded burst
  // for that heartbeat, then replace the reservation with measured usage at
  // settlement before admitting the next natural slot. Dividing by all future
  // slots would reject reviewed worst-case steps even when daily headroom is
  // sufficient; the daily working ceiling and provider reserve remain the hard
  // limits, and unused reservation is released at settlement.
  const reservedRowsRead = Math.min(
    Math.max(0, remainingRead),
    D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat
  );
  const reservedRowsWritten = Math.min(
    Math.max(0, remainingWrite),
    D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat
  );
  const minimumRowsRead = D1_DAILY_GOVERNOR_LIMITS.preflightRowsReadReserve +
    D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve +
    D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsRead;
  const minimumRowsWritten = D1_DAILY_GOVERNOR_LIMITS.preflightRowsWrittenReserve +
    D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve +
    D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsWritten;
  if (reservedRowsRead < minimumRowsRead || reservedRowsWritten < minimumRowsWritten) {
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
      snapshotFreshness: checkedSnapshot.freshnessMode,
      snapshotAgeMs: checkedSnapshot.snapshotAgeMs,
      snapshotWindowAgeMs: checkedSnapshot.snapshotWindowAgeMs,
      snapshotTailHorizonMs: checkedSnapshot.estimate?.tailHorizonMs ?? null,
      snapshotAccountWideRowsRead: checkedSnapshot.accountWideRowsRead,
      snapshotAccountWideRowsWritten: checkedSnapshot.accountWideRowsWritten,
      estimatedRowsRead: Math.max(0, estimatedRead),
      estimatedRowsWritten: Math.max(0, estimatedWrite),
      remainingSlots
    })
  });
}



const D1_HEARTBEAT_WORKFLOW_PHASES = new Set([
  'preflight', 'profile', 'research-discovery', 'discussion-discovery',
  'conversation', 'discussion-candidate', 'feed', 'agent-discovery',
  'follow-planning', 'recommendation', 'notification-home', 'notification-page',
  'notification-item', 'notification-comment', 'notification-reply',
  'notification-cursor-commit', 'writing', 'challenge', 'public-write',
  'public-submit', 'public-readback', 'posthog-summary'
]);

export function d1StepClassForName(stepName) {
  if (stepName === 'rusty-heartbeat-initialize-v1') return 'initialization';
  if (stepName === 'rusty-heartbeat-finalize-v1' ||
      stepName === 'rusty-d1-governor-settle-v1' ||
      (typeof stepName === 'string' && stepName.startsWith('rusty-research:') &&
       stepName.endsWith(':failure-report'))) {
    return stepName === 'rusty-d1-governor-settle-v1' ? 'settlement' : 'finalization';
  }
  if (typeof stepName !== 'string') return null;
  const parts = stepName.split(':');
  // The initial durable research step is exactly three parts; its ID is the
  // natural UTC slot identity (rusty-online-YYYYMMDDHHMMSSmmm).
  if (parts.length === 3 && parts[0] === 'rusty-research' &&
      /^rusty-online-[0-9]{17}$/.test(parts[1]) && parts[2] === 'initialize') {
    return 'initialization';
  }
  if (parts.length < 4) return null;
  let phase;
  try {
    phase = decodeURIComponent(parts[2]);
  } catch {
    return null;
  }
  if (phase === 'report' || phase === 'complete') return 'finalization';
  return D1_HEARTBEAT_WORKFLOW_PHASES.has(phase) ? 'work-unit' : null;
}

export function evaluateD1StepBudget({
  reservation,
  usageSnapshot,
  preflightUsage,
  stepClass = 'work-unit',
  latestAccountWideRowsRead,
  latestAccountWideRowsWritten
} = {}) {
  if (!reservation || reservation.version !== VERSION ||
      !safeCount(reservation.estimatedRowsRead) ||
      !safeCount(reservation.estimatedRowsWritten) ||
      !safeCount(reservation.reservedRowsRead) ||
      !safeCount(reservation.reservedRowsWritten)) {
    return Object.freeze({ allowed: false, reason: 'd1-governor-reservation-invalid' });
  }
  if (usageSnapshot?.status !== 'complete' ||
      !safeCount(usageSnapshot.rowsRead) || !safeCount(usageSnapshot.rowsWritten) ||
      usageSnapshot.unknownMetadataCount !== 0 ||
      preflightUsage?.status !== 'complete' ||
      !safeCount(preflightUsage.rowsRead) || !safeCount(preflightUsage.rowsWritten) ||
      preflightUsage.unknownMetadataCount !== 0 ||
      usageSnapshot.rowsRead < preflightUsage.rowsRead ||
      usageSnapshot.rowsWritten < preflightUsage.rowsWritten) {
    return Object.freeze({ allowed: false, reason: 'd1-governor-usage-unknown' });
  }

  const bounds = {
    initialization: {
      rowsRead: D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsRead,
      rowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsWritten
    },
    'work-unit': {
      rowsRead: D1_DAILY_GOVERNOR_LIMITS.maxWorkUnitRowsRead,
      rowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxWorkUnitRowsWritten
    },
    finalization: {
      rowsRead: D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsRead -
        D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve,
      rowsWritten: D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsWritten -
        D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve
    },
    settlement: {
      rowsRead: D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve,
      rowsWritten: D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve
    }
  };
  const bound = bounds[stepClass];
  if (!bound) return Object.freeze({ allowed: false, reason: 'd1-governor-step-class-unknown' });

  const currentHeartbeatRead = usageSnapshot.rowsRead;
  const currentHeartbeatWrite = usageSnapshot.rowsWritten;
  const finalizationTailRead = stepClass === 'initialization'
    ? D1_DAILY_GOVERNOR_LIMITS.maxWorkUnitRowsRead + D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsRead
    : stepClass === 'work-unit' ? D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsRead
      : stepClass === 'finalization' ? D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve : 0;
  const finalizationTailWrite = stepClass === 'initialization'
    ? D1_DAILY_GOVERNOR_LIMITS.maxWorkUnitRowsWritten + D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsWritten
    : stepClass === 'work-unit' ? D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsWritten
      : stepClass === 'finalization' ? D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve : 0;
  const projectedHeartbeatRowsRead = currentHeartbeatRead + bound.rowsRead + finalizationTailRead;
  const projectedHeartbeatRowsWritten = currentHeartbeatWrite + bound.rowsWritten + finalizationTailWrite;
  if (latestAccountWideRowsRead !== undefined && !safeCount(latestAccountWideRowsRead)) {
    return Object.freeze({ allowed: false, reason: 'd1-governor-usage-unknown' });
  }
  if (latestAccountWideRowsWritten !== undefined && !safeCount(latestAccountWideRowsWritten)) {
    return Object.freeze({ allowed: false, reason: 'd1-governor-usage-unknown' });
  }
  const projectedRowsRead = Math.max(
    reservation.estimatedRowsRead + currentHeartbeatRead,
    latestAccountWideRowsRead ?? 0
  ) + bound.rowsRead + finalizationTailRead;
  const projectedRowsWritten = Math.max(
    reservation.estimatedRowsWritten + currentHeartbeatWrite,
    latestAccountWideRowsWritten ?? 0
  ) + bound.rowsWritten + finalizationTailWrite;
  const safeRowsRead = Math.min(
    D1_DAILY_GOVERNOR_LIMITS.workingRowsRead,
    D1_DAILY_GOVERNOR_LIMITS.providerRowsRead - D1_DAILY_GOVERNOR_LIMITS.providerGuardRowsReadReserve
  );
  const safeRowsWritten = Math.min(
    D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten,
    D1_DAILY_GOVERNOR_LIMITS.providerRowsWritten - D1_DAILY_GOVERNOR_LIMITS.providerGuardRowsWrittenReserve
  );

  if (projectedHeartbeatRowsRead > reservation.reservedRowsRead ||
      projectedHeartbeatRowsRead > D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsRead) {
    return Object.freeze({
      allowed: false,
      reason: 'd1-governor-heartbeat-read-budget-exhausted',
      projectedHeartbeatRowsRead,
      maxHeartbeatExecutionRowsRead: D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsRead,
      stepClass
    });
  }
  if (projectedHeartbeatRowsWritten > reservation.reservedRowsWritten ||
      projectedHeartbeatRowsWritten > D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsWritten) {
    return Object.freeze({
      allowed: false,
      reason: 'd1-governor-heartbeat-write-budget-exhausted',
      projectedHeartbeatRowsWritten,
      maxHeartbeatExecutionRowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsWritten,
      stepClass
    });
  }
  if (projectedRowsRead > safeRowsRead) {
    return Object.freeze({
      allowed: false,
      reason: 'd1-governor-step-read-budget-exhausted',
      projectedRowsRead,
      safeRowsRead,
      stepClass
    });
  }
  if (projectedRowsWritten > safeRowsWritten) {
    return Object.freeze({
      allowed: false,
      reason: 'd1-governor-step-write-budget-exhausted',
      projectedRowsWritten,
      safeRowsWritten,
      stepClass
    });
  }
  return Object.freeze({
    allowed: true,
    stepClass,
    projectedRowsRead,
    projectedRowsWritten,
    safeRowsRead,
    safeRowsWritten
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

function clearResolvedSettlementUnknown(state) {
  const unresolved = [...(state.reservations ?? []), ...(state.carryoverReservations ?? [])]
    .some(item => item.status === 'unknown');
  if (!unresolved && ['settlement-usage-unknown', 'legacy-settlement-identity-missing'].includes(state.unknownReason)) {
    state.unknown = false;
    delete state.unknownReason;
    if (!state.overdrawn) state.status = 'active';
  }
}

function resultChanges(result) {
  const value = result?.meta?.changes ?? result?.changes;
  return Number.isSafeInteger(value) ? value : 0;
}

export function createD1DailyGovernor(db, { queryCatalogue = null } = {}) {
  if (!db || (typeof db.prepare !== 'function' && typeof db.prepareAdmitted !== 'function')) {
    throw new TypeError('D1 database binding is required');
  }
  const catalogue = queryCatalogue ?? {
    admit(id, values) {
      const entry = createD1DailyGovernorQueryCatalogueEntries().find(item => item.id === id);
      if (!entry) throw new Error('d1-query-not-admitted:' + String(id));
      if (!Array.isArray(values) || entry.validateBindings(values) !== true) {
        throw new Error('d1-query-bindings-not-admitted:' + id);
      }
      return entry.sql;
    }
  };
  function prepareAdmitted(queryId, ...values) {
    if (typeof db.prepareAdmitted === 'function') return db.prepareAdmitted(queryId, ...values);
    const sql = catalogue.admit(queryId, values);
    return db.prepare(sql).bind(...values);
  }

  async function readRecords(dayUtc, nextDayUtc = null) {
    const result = await prepareAdmitted(
      'daily-governor-read-records',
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

  async function readLatestSnapshot({ reservation, now = new Date().toISOString() } = {}) {
    if (!reservation || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(reservation.dayUtc) ||
        !safeCount(reservation.snapshotAccountWideRowsRead) ||
        !safeCount(reservation.snapshotAccountWideRowsWritten) ||
        typeof reservation.snapshotWindowTo !== 'string') {
      throw new D1DailyGovernorError('d1-governor-reservation-invalid', 'The D1 reservation is missing its account snapshot baseline.');
    }
    let result;
    try {
      result = await prepareAdmitted(
        'daily-governor-read-latest-snapshot', SNAPSHOT_TYPE, SNAPSHOT_ID
      ).all();
    } catch {
      throw new D1DailyGovernorError('d1-account-usage-snapshot-unavailable', 'The latest account-wide D1 usage snapshot could not be read safely.');
    }
    const raw = result?.results?.[0]?.payload_json;
    if (typeof raw !== 'string') {
      throw new D1DailyGovernorError('d1-account-usage-snapshot-unavailable', 'The latest account-wide D1 usage snapshot is missing.');
    }
    const snapshot = validateD1AccountUsageSnapshot(
      parseJson(raw, 'latest account-wide D1 usage snapshot'),
      { dayUtc: reservation.dayUtc, now, allowStaleFallback: true }
    );
    if (Date.parse(snapshot.queryWindow.to) < Date.parse(reservation.snapshotWindowTo) ||
        snapshot.accountWideRowsRead < reservation.snapshotAccountWideRowsRead ||
        snapshot.accountWideRowsWritten < reservation.snapshotAccountWideRowsWritten) {
      throw new D1DailyGovernorError('account-snapshot-regressed', 'The latest account-wide D1 snapshot is older or lower than the reservation baseline.');
    }
    return snapshot;
  }

  async function saveState(dayUtc, previousRaw, state, now) {
    state.updatedAt = iso(now, 'governor update time');
    const payload = JSON.stringify(state);
    if (previousRaw === null) {
      const result = await prepareAdmitted(
        'daily-governor-insert-state',
        RECORD_TYPE, dayUtc, state.createdAt, state.updatedAt, payload
      ).run();
      return resultChanges(result) === 1;
    }
    const result = await prepareAdmitted(
      'daily-governor-update-state-cas',
      state.updatedAt, payload, RECORD_TYPE, dayUtc, previousRaw
    ).run();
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
        ? parseJson(rows.currentRaw, 'D1 daily governor state')
        : createInitialD1DailyGovernorState(dayUtc, now);
      const existing = recordArray(currentState, 'reservations')
        .find(item => item.heartbeatId === heartbeatId);
      if (existing) {
        if (existing.status === 'unknown') throw new D1DailyGovernorError('d1-governor-reservation-unknown', 'This heartbeat has an unresolved D1 usage reservation.');
        if (nextDayUtc && existing.status === 'pending') {
          const nextState = rows.nextRaw
            ? parseJson(rows.nextRaw, 'D1 next-day governor state')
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
      const currentInFlight = [
        ...recordArray(currentState, 'reservations'),
        ...recordArray(currentState, 'carryoverReservations')
      ].find(item => item.heartbeatId !== heartbeatId && ['pending', 'unknown'].includes(item.status));
      if (currentInFlight) {
        throw new D1DailyGovernorError('d1-governor-heartbeat-in-flight', 'A previous natural heartbeat still has an unsettled D1 reservation.');
      }
      if (nextDayUtc && rows.nextRaw) {
        const nextState = parseJson(rows.nextRaw, 'D1 next-day governor state');
        const nextInFlight = recordArray(nextState, 'carryoverReservations')
          .find(item => item.heartbeatId !== heartbeatId && ['pending', 'unknown'].includes(item.status));
        if (nextInFlight) {
          throw new D1DailyGovernorError('d1-governor-heartbeat-in-flight', 'A cross-midnight heartbeat still has an unsettled D1 reservation.');
        }
      }
      const snapshotPayload = parseJson(rows.snapshotRaw, 'D1 account usage snapshot');
      const snapshot = validateD1AccountUsageSnapshot(snapshotPayload, {
        dayUtc, now, allowStaleFallback: true
      });
      const decision = calculateD1DailyReservation(currentState, snapshotPayload, {
        slotIndex, now, allowStaleFallback: true
      });
      if (!decision.allowed) {
        throw new D1DailyGovernorError(decision.reason, 'Rusty is protecting the daily D1 working allowance.');
      }

      updateSnapshotPosition(currentState, snapshot);
      const reservation = {
        ...decision.reservation,
        heartbeatId,
        settlementId: 'd1-settlement:v1:' + heartbeatId,
        status: 'pending',
        createdAt: iso(now, 'reservation creation time')
      };
      recordArray(currentState, 'reservations').push(reservation);
      if (!await saveState(dayUtc, rows.currentRaw, currentState, now)) continue;

      if (nextDayUtc) {
        const nextState = rows.nextRaw
          ? parseJson(rows.nextRaw, 'D1 next-day governor state')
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

  async function settleHeartbeat({
    reservation,
    usageSnapshot,
    settledAt = new Date().toISOString(),
    executionTerminalAt = settledAt,
    settlementId = reservation?.settlementId,
    settlementFingerprint = null,
    terminalEvidence = null,
    reconciliation = null
  } = {}) {
    if (!reservation || reservation.version !== VERSION ||
        typeof reservation.heartbeatId !== 'string' ||
        !isUtcDay(reservation.dayUtc) ||
        !safeCount(reservation.reservedRowsRead) || !safeCount(reservation.reservedRowsWritten) ||
        reservation.reserveNextDayCarryover !== true) {
      throw new D1DailyGovernorError('d1-governor-reservation-invalid', 'The D1 settlement reservation is invalid.');
    }
    const at = iso(settledAt, 'D1 settlement commit time');
    const terminalAt = iso(executionTerminalAt, 'D1 execution terminal time');
    const dayUtc = reservation.dayUtc;
    const nextDayUtc = reservation.reserveNextDayCarryover === true ? nextUtcDay(dayUtc) : null;
    const midnightMs = nextDayUtc ? Date.parse(nextDayUtc + 'T00:00:00.000Z') : Number.POSITIVE_INFINITY;
    const complete = usageSnapshot?.status === 'complete' &&
      safeCount(usageSnapshot.rowsRead) && safeCount(usageSnapshot.rowsWritten) &&
      safeCount(usageSnapshot.queryCount) && usageSnapshot.unknownMetadataCount === 0;
    const fingerprint = createD1SettlementFingerprint({ reservation, usageSnapshot, terminalEvidence, reconciliation });
    if (settlementFingerprint !== null && settlementFingerprint !== fingerprint) {
      throw new D1DailyGovernorError('d1-governor-settlement-fingerprint-invalid',
        'The supplied settlement fingerprint does not match the immutable usage and terminal evidence.');
    }
    if (typeof settlementId !== 'string' || !settlementId.trim() ||
        typeof fingerprint !== 'string' || !fingerprint.trim()) {
      throw new D1DailyGovernorError('d1-governor-settlement-identity-invalid', 'A stable settlement identity and fingerprint are required.');
    }
    if (reconciliation && (
      typeof reconciliation.reconciliationId !== 'string' || !reconciliation.reconciliationId.trim() ||
      !Number.isSafeInteger(reconciliation.reconciliationRevision) || reconciliation.reconciliationRevision < 1 ||
      typeof reconciliation.authorisedBy !== 'string' || !reconciliation.authorisedBy.trim() ||
      !isIsoTimestamp(reconciliation.authorisedAt) ||
      typeof reconciliation.changeReference !== 'string' || !reconciliation.changeReference.trim()
    )) {
      throw new D1DailyGovernorError('d1-governor-reconciliation-evidence-invalid', 'Unknown settlement reconciliation requires a separately identified, authorised revision and change reference.');
    }

    let lastWriteError = null;
    for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt += 1) {
      const rows = await readRecords(dayUtc, nextDayUtc);
      if (!rows.currentRaw) throw new D1DailyGovernorError('d1-governor-reservation-missing', 'The D1 daily reservation could not be found.');
      const currentState = parseJson(rows.currentRaw, 'D1 daily governor state');
      const currentReservation = recordArray(currentState, 'reservations')
        .find(item => item.heartbeatId === reservation.heartbeatId);
      if (!currentReservation) throw new D1DailyGovernorError('d1-governor-reservation-missing', 'The D1 daily reservation could not be found.');

      let currentChanged = false;
      if (!currentReservation.settlementId) {
        if (!reconciliation?.allowLegacyIdentityMigration) {
          currentReservation.status = 'unknown';
          currentReservation.unknownAt = currentReservation.unknownAt ?? at;
          currentReservation.unknownReason = 'legacy-settlement-identity-missing';
          currentState.unknown = true;
          currentState.unknownReason = 'legacy-settlement-identity-missing';
          currentState.status = 'unknown';
          currentChanged = true;
        } else {
          currentReservation.settlementId = settlementId;
          currentReservation.legacyIdentityMigration = {
            reconciliationId: reconciliation.reconciliationId,
            reconciliationRevision: reconciliation.reconciliationRevision,
            authorisedBy: reconciliation.authorisedBy,
            authorisedAt: reconciliation.authorisedAt,
            changeReference: reconciliation.changeReference
          };
          currentChanged = true;
        }
      }
      if (currentReservation.settlementId && currentReservation.settlementId !== settlementId) {
        throw new D1DailyGovernorError('d1-governor-settlement-conflict', 'The heartbeat settlement ID does not match its persisted reservation.');
      }

      if (currentReservation.status === 'settled') {
        if (currentReservation.settlementFingerprint !== fingerprint) {
          throw new D1DailyGovernorError('d1-governor-settlement-conflict', 'The settlement identity was replayed with a different usage fingerprint.');
        }
      } else if (currentReservation.status === 'unknown' && !reconciliation) {
        // Legacy reservations and incomplete measurements stay quarantined until
        // an explicit, separately identified operator reconciliation is supplied.
        if (currentReservation.settlementFingerprint &&
            currentReservation.settlementFingerprint !== fingerprint) {
          throw new D1DailyGovernorError('d1-governor-settlement-conflict',
            'An unresolved settlement was replayed with changed usage evidence.');
        }
      } else if (currentReservation.status === 'unknown' && reconciliation) {
        if (currentReservation.settlementId !== settlementId ||
            reconciliation.reconciliationRevision <= Number(currentReservation.reconciliationRevision ?? 0)) {
          throw new D1DailyGovernorError('d1-governor-settlement-conflict', 'The reconciliation identity or revision is stale or conflicting.');
        }
        if (!complete) {
          throw new D1DailyGovernorError('d1-governor-usage-unknown', 'Reconciliation cannot settle incomplete usage metadata.');
        }
        currentReservation.status = 'settled';
        currentReservation.previousSettlementFingerprint = currentReservation.settlementFingerprint ?? null;
        currentReservation.actualRowsRead = usageSnapshot.rowsRead + D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve;
        currentReservation.actualRowsWritten = usageSnapshot.rowsWritten + D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve;
        currentReservation.settlementFingerprint = fingerprint;
        currentReservation.settlementCommittedAt = at;
        currentReservation.executionTerminalAt = terminalAt;
        currentReservation.reconciliationId = reconciliation.reconciliationId;
        currentReservation.reconciliationRevision = reconciliation.reconciliationRevision;
        currentReservation.reconciledAt = at;
        currentReservation.reconciliationEvidence = {
          authorisedBy: reconciliation.authorisedBy,
          authorisedAt: reconciliation.authorisedAt,
          changeReference: reconciliation.changeReference
        };
        if (terminalEvidence) currentReservation.terminalEvidence = terminalEvidence;
        currentState.primaryRowsRead += currentReservation.actualRowsRead;
        currentState.primaryRowsWritten += currentReservation.actualRowsWritten;
        if (currentReservation.actualRowsRead > currentReservation.reservedRowsRead ||
            currentReservation.actualRowsWritten > currentReservation.reservedRowsWritten) {
          currentState.overdrawn = true;
          currentState.status = 'overdrawn';
        }
        clearResolvedSettlementUnknown(currentState);
        currentChanged = true;
      } else if (currentReservation.status === 'pending') {
        currentReservation.settlementFingerprint = fingerprint;
        if (terminalEvidence) currentReservation.terminalEvidence = terminalEvidence;
        if (!complete) {
          currentReservation.status = 'unknown';
          currentReservation.unknownAt = at;
          currentReservation.unknownReason = 'usage-metadata-incomplete';
          currentState.unknown = true;
          currentState.unknownReason = 'settlement-usage-unknown';
          currentState.status = 'unknown';
        } else {
          currentReservation.status = 'settled';
          currentReservation.actualRowsRead = usageSnapshot.rowsRead + D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve;
          currentReservation.actualRowsWritten = usageSnapshot.rowsWritten + D1_DAILY_GOVERNOR_LIMITS.settlementRowsWrittenReserve;
          currentReservation.settlementCommittedAt = at;
          currentReservation.executionTerminalAt = terminalAt;
          currentState.primaryRowsRead += currentReservation.actualRowsRead;
          currentState.primaryRowsWritten += currentReservation.actualRowsWritten;
          if (currentReservation.actualRowsRead > currentReservation.reservedRowsRead ||
              currentReservation.actualRowsWritten > currentReservation.reservedRowsWritten) {
            currentState.overdrawn = true;
            currentState.status = 'overdrawn';
          }
        }
        currentChanged = true;
      } else if (!['settled', 'released', 'unknown'].includes(currentReservation.status)) {
        throw new D1DailyGovernorError('d1-governor-reservation-state-invalid', 'The D1 reservation has an unsupported state.');
      }

      if (currentChanged) {
        try {
          if (!await saveState(dayUtc, rows.currentRaw, currentState, at)) continue;
        } catch (error) {
          // The provider may have committed the CAS and lost its acknowledgement.
          // Read back the durable state on the next bounded attempt before deciding.
          lastWriteError = error;
          continue;
        }
      }

      if (currentReservation.status === 'unknown') {
        if (nextDayUtc) {
          const nextState = rows.nextRaw
            ? parseJson(rows.nextRaw, 'D1 next-day governor state')
            : createInitialD1DailyGovernorState(nextDayUtc, at);
          const carryovers = recordArray(nextState, 'carryoverReservations');
          let carryover = carryovers.find(item => item.heartbeatId === reservation.heartbeatId);
          if (!carryover) {
            carryover = {
              heartbeatId: reservation.heartbeatId,
              status: 'unknown',
              reservedRowsRead: currentReservation.reservedRowsRead,
              reservedRowsWritten: currentReservation.reservedRowsWritten,
              createdAt: currentReservation.createdAt,
              settlementId: currentReservation.settlementId ?? null
            };
            carryovers.push(carryover);
          }
          carryover.status = 'unknown';
          carryover.unknownAt = currentReservation.unknownAt ?? at;
          nextState.unknown = true;
          nextState.unknownReason = currentReservation.unknownReason ?? 'settlement-usage-unknown';
          nextState.status = 'unknown';
          try {
            if (!await saveState(nextDayUtc, rows.nextRaw, nextState, at)) continue;
          } catch (error) {
            lastWriteError = error;
            continue;
          }
        }
        return Object.freeze({ status: 'unknown', actualRowsRead: null, actualRowsWritten: null,
          settlementId: currentReservation.settlementId ?? null });
      }

      // Carryover is reconciled independently. A lost insert/CAS acknowledgement
      // is resolved by rereading both days on the next bounded attempt.
      if (nextDayUtc) {
        const nextState = rows.nextRaw
          ? parseJson(rows.nextRaw, 'D1 next-day governor state')
          : createInitialD1DailyGovernorState(nextDayUtc, at);
        const carryovers = recordArray(nextState, 'carryoverReservations');
        let carryover = carryovers.find(item => item.heartbeatId === reservation.heartbeatId);
        if (!carryover) {
          carryover = {
            heartbeatId: reservation.heartbeatId,
            status: 'pending',
            reservedRowsRead: currentReservation.reservedRowsRead,
            reservedRowsWritten: currentReservation.reservedRowsWritten,
            createdAt: currentReservation.createdAt,
            settlementId: currentReservation.settlementId
          };
          carryovers.push(carryover);
        }
        const executionTerminalMs = Date.parse(currentReservation.executionTerminalAt ?? terminalAt);
        const desiredStatus = currentReservation.status === 'settled' &&
          executionTerminalMs < midnightMs ? 'released' : currentReservation.status;
        const desiredRowsRead = desiredStatus === 'released' ? 0 : currentReservation.actualRowsRead ?? null;
        const desiredRowsWritten = desiredStatus === 'released' ? 0 : currentReservation.actualRowsWritten ?? null;
        const wasCounted = carryover.status === 'settled' &&
          Date.parse(carryover.executionTerminalAt ?? carryover.settlementCommittedAt ?? '') >= midnightMs;
        const willBeCounted = desiredStatus === 'settled' && executionTerminalMs >= midnightMs;
        if (wasCounted && !willBeCounted) {
          nextState.primaryRowsRead = Math.max(0, nextState.primaryRowsRead - Number(carryover.actualRowsRead ?? 0));
          nextState.primaryRowsWritten = Math.max(0, nextState.primaryRowsWritten - Number(carryover.actualRowsWritten ?? 0));
        }
        if (!wasCounted && willBeCounted) {
          nextState.primaryRowsRead += Number(desiredRowsRead ?? 0);
          nextState.primaryRowsWritten += Number(desiredRowsWritten ?? 0);
        }
        carryover.status = desiredStatus;
        if (desiredRowsRead !== null) carryover.actualRowsRead = desiredRowsRead;
        if (desiredRowsWritten !== null) carryover.actualRowsWritten = desiredRowsWritten;
        carryover.settlementId = currentReservation.settlementId;
        carryover.settlementFingerprint = currentReservation.settlementFingerprint;
        carryover.settlementCommittedAt = currentReservation.settlementCommittedAt;
        carryover.executionTerminalAt = currentReservation.executionTerminalAt;
        if (currentReservation.unknownAt) carryover.unknownAt = currentReservation.unknownAt;
        if (currentReservation.reconciliationId) {
          carryover.reconciliationId = currentReservation.reconciliationId;
          carryover.reconciliationRevision = currentReservation.reconciliationRevision;
        }
        clearResolvedSettlementUnknown(nextState);
        try {
          if (!await saveState(nextDayUtc, rows.nextRaw, nextState, at)) continue;
        } catch (error) {
          lastWriteError = error;
          continue;
        }
      }

      return Object.freeze({
        status: currentReservation.status,
        actualRowsRead: currentReservation.actualRowsRead ?? null,
        actualRowsWritten: currentReservation.actualRowsWritten ?? null,
        settlementId: currentReservation.settlementId ?? null,
        settlementFingerprint: currentReservation.settlementFingerprint ?? null,
        settlementCommittedAt: currentReservation.settlementCommittedAt ?? null,
        executionTerminalAt: currentReservation.executionTerminalAt ?? null
      });
    }
    if (lastWriteError) throw lastWriteError;
    throw new D1DailyGovernorError('d1-governor-settlement-conflict', 'The D1 usage settlement could not be confirmed after concurrent updates.');
  }

  async function reconcileUnknownSettlement({
    reservation, usageSnapshot, settlementId, settlementFingerprint,
    reconciliationId, reconciliationRevision, authorisedBy, authorisedAt,
    changeReference, allowLegacyIdentityMigration = false,
    settledAt = new Date().toISOString(), executionTerminalAt = settledAt
  } = {}) {
    return settleHeartbeat({
      reservation, usageSnapshot, settlementId, settlementFingerprint, settledAt, executionTerminalAt,
      reconciliation: { reconciliationId, reconciliationRevision, authorisedBy, authorisedAt, changeReference, allowLegacyIdentityMigration }
    });
  }

  async function reconcileUnstartedWorkflowReservation({
    reservation, workflowEvidence, usageSnapshot, settlementId, settlementFingerprint,
    settledAt = new Date().toISOString()
  } = {}) {
    if (!reservation || workflowEvidence?.instanceId !== reservation.heartbeatId ||
        workflowEvidence?.status !== 'not-created' ||
        workflowEvidence?.createOutcome !== 'rejected-before-commit' ||
        !isIsoTimestamp(workflowEvidence?.observedAt)) {
      throw new D1DailyGovernorError('d1-governor-workflow-absence-unproven',
        'A missing Workflow lookup is ambiguous; only a positively rejected pre-commit create proves that no instance was started.');
    }
    return settleHeartbeat({
      reservation, usageSnapshot, settlementId, settlementFingerprint, settledAt,
      executionTerminalAt: workflowEvidence.observedAt, terminalEvidence: workflowEvidence
    });
  }

  async function settleTerminalWorkflowReservation({
    reservation, workflowEvidence, usageSnapshot, settlementId, settlementFingerprint,
    settledAt = new Date().toISOString()
  } = {}) {
    if (!reservation || workflowEvidence?.instanceId !== reservation.heartbeatId ||
        classifyWorkflowReservationState(workflowEvidence?.status) !== 'terminal' ||
        !isIsoTimestamp(workflowEvidence?.observedAt)) {
      throw new D1DailyGovernorError('d1-governor-workflow-not-terminal',
        'Only a positively identified terminal Workflow instance can close its reservation.');
    }
    return settleHeartbeat({
      reservation, usageSnapshot, settlementId, settlementFingerprint, settledAt,
      executionTerminalAt: workflowEvidence.observedAt, terminalEvidence: workflowEvidence
    });
  }
  return Object.freeze({ readLatestSnapshot, reserveHeartbeat, settleHeartbeat, reconcileUnknownSettlement, reconcileUnstartedWorkflowReservation, settleTerminalWorkflowReservation, classifyWorkflowReservationState });
}
