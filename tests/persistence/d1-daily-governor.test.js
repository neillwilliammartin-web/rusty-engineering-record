import test from 'node:test';
import assert from 'node:assert/strict';
import {
  D1_DAILY_GOVERNOR_LIMITS,
  D1_DAILY_GOVERNOR_ESTIMATION,
  estimateD1AccountUsageUpperBound,
  calculateD1DailyReservation,
  createInitialD1DailyGovernorState,
  createD1DailyGovernor,
  createD1DailyGovernorQueryCatalogueEntries,
  d1GovernorSlotIndex,
  d1StepClassForName,
  evaluateD1StepBudget,
  validateD1AccountUsageSnapshot
} from '../../src/persistence/d1-daily-governor.js';
import { createD1QueryCatalogue, createD1UsageMeter, createMeteredD1Database } from '../../src/persistence/d1-usage-meter.js';
import { getD1QueryCostBound } from '../../src/persistence/d1-query-cost-policy.js';


test('D1 daily governor catalogue admits only bounded record keys and matching state payloads', () => {
  const catalogue = createD1QueryCatalogue(createD1DailyGovernorQueryCatalogueEntries());
  const day = '2026-12-30';
  const next = '2026-12-31';
  const state = createInitialD1DailyGovernorState(day, '2026-12-30T00:00:00.000Z');
  const payload = JSON.stringify(state);
  assert.equal(catalogue.admit('daily-governor-read-records', [
    'd1_account_usage_snapshot', 'latest', 'd1_daily_governor', day,
    'd1_daily_governor', next
  ]).includes('LIMIT'), false);
  assert.throws(() => catalogue.admit('daily-governor-read-records', [
    'd1_account_usage_snapshot', 'latest', 'd1_daily_governor', day,
    'other_record_type', next
  ]), /d1-query-bindings-not-admitted/u);
  assert.throws(() => catalogue.admit('daily-governor-insert-state', [
    'd1_daily_governor', day, state.createdAt, state.updatedAt,
    JSON.stringify({ ...state, dayUtc: next })
  ]), /d1-query-bindings-not-admitted/u);
  assert.doesNotThrow(() => catalogue.admit('daily-governor-insert-state', [
    'd1_daily_governor', day, state.createdAt, state.updatedAt, payload
  ]));
  assert.throws(() => catalogue.admit('daily-governor-update-state-cas', [
    state.updatedAt, payload, 'd1_daily_governor', day, '{invalid'
  ]), /d1-query-bindings-not-admitted/u);
});

test('protected report-pool daily amount covers claim, upsert and poison worst-case query bounds', () => {
  const readRecords = getD1QueryCostBound('daily-governor-read-records');
  const updateState = getD1QueryCostBound('daily-governor-update-state-cas');
  const reportUpsert = getD1QueryCostBound('heartbeat-report-upsert-returning');
  assert.equal(readRecords.rowsRead, 3);
  assert.equal(readRecords.rowsWritten, 0);
  assert.equal(updateState.rowsRead, 1);
  assert.equal(updateState.rowsWritten, 1);
  assert.equal(reportUpsert.rowsRead, 1);
  assert.equal(reportUpsert.rowsWritten, 5);

  const claimRowsRead = 3 * (readRecords.rowsRead + updateState.rowsRead);
  const claimRowsWritten = 3 * updateState.rowsWritten;
  const poisonRowsRead = 3 * (readRecords.rowsRead + updateState.rowsRead);
  const poisonRowsWritten = 3 * updateState.rowsWritten;
  const perSlotRowsRead = claimRowsRead + reportUpsert.rowsRead + poisonRowsRead;
  const perSlotRowsWritten = claimRowsWritten + reportUpsert.rowsWritten + poisonRowsWritten;

  assert.equal(perSlotRowsRead, 25);
  assert.equal(perSlotRowsWritten, 11);
  const preflightRowsRead = D1_DAILY_GOVERNOR_LIMITS.preflightRowsReadReserve;
  const preflightRowsWritten = D1_DAILY_GOVERNOR_LIMITS.preflightRowsWrittenReserve;
  const totalPerSlotRowsRead = perSlotRowsRead + preflightRowsRead;
  const totalPerSlotRowsWritten = perSlotRowsWritten + preflightRowsWritten;
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportSlotRowsRead, perSlotRowsRead);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportSlotRowsWritten, perSlotRowsWritten);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportPreflightRowsRead, preflightRowsRead);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportPreflightRowsWritten, preflightRowsWritten);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportSlotTotalRowsRead, totalPerSlotRowsRead);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportSlotTotalRowsWritten, totalPerSlotRowsWritten);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportPoolRowsRead,
    totalPerSlotRowsRead * D1_DAILY_GOVERNOR_LIMITS.statusReportSlotsPerDay);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportPoolRowsWritten,
    totalPerSlotRowsWritten * D1_DAILY_GOVERNOR_LIMITS.statusReportSlotsPerDay);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportPoolRowsRead, 10_800);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.statusReportPoolRowsWritten, 1_104);
});

test('D1 daily governor rejects an unadmitted query before provider prepare is called', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not be reached');
    }
  };
  const catalogue = createD1QueryCatalogue(createD1DailyGovernorQueryCatalogueEntries());
  const db = createMeteredD1Database(provider, createD1UsageMeter(), { queryCatalogue: catalogue });
  assert.throws(() => db.prepareAdmitted('not-in-catalogue', 'x'), /d1-query-not-admitted/u);
  assert.throws(() => db.prepareAdmitted('daily-governor-read-latest-snapshot', 'wrong', 'key'),
    /d1-query-bindings-not-admitted/u);
  assert.equal(providerPrepareCalls, 0);
});

function snapshot(overrides = {}) {
  return {
    version: 1,
    status: 'complete',
    completenessStatus: 'verified',
    completenessWatermark: overrides.completenessWatermark ?? overrides.queryWindow?.to ?? '2026-12-30T01:00:00.000Z',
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

test('D1 snapshot freshness covers the 30-minute poller cadence and fails closed beyond 35 minutes', () => {
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.snapshotMaxAgeMs, 35 * 60_000);
  assert.doesNotThrow(() => validateD1AccountUsageSnapshot(snapshot(), {
    dayUtc: '2026-12-30', now: '2026-12-30T01:35:00.000Z'
  }));
  assert.throws(() => validateD1AccountUsageSnapshot(snapshot(), {
    dayUtc: '2026-12-30', now: '2026-12-30T01:35:00.001Z'
  }), error => error.code === 'd1-account-usage-snapshot-stale');
});

test('D1 stale fallback is bounded and extends the estimate across the complete reporting gap', () => {
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.snapshotFallbackMaxAgeMs, 90 * 60_000);
  const stale = snapshot({
    status: 'complete',
    completenessStatus: 'verified',
    completenessWatermark: '2026-12-30T00:55:00.000Z',
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:55:00.000Z' }
  });
  const fresh = validateD1AccountUsageSnapshot(stale, {
    dayUtc: '2026-12-30', now: '2026-12-30T01:00:00.000Z'
  });
  assert.throws(() => validateD1AccountUsageSnapshot(stale, {
    dayUtc: '2026-12-30', now: '2026-12-30T01:51:00.000Z'
  }), error => error.code === 'd1-account-usage-snapshot-stale');
  const fallback = validateD1AccountUsageSnapshot(stale, {
    dayUtc: '2026-12-30', now: '2026-12-30T01:51:00.000Z', allowStaleFallback: true
  });
  assert.equal(fallback.freshnessMode, 'stale-fallback');
  assert.equal(fallback.snapshotAgeMs, 51 * 60_000);
  assert.equal(fallback.snapshotWindowAgeMs, 56 * 60_000);
  assert.equal(fallback.estimate.tailHorizonMs, 61 * 60_000);
  assert.ok(fallback.estimatedAccountWideRowsRead > fresh.estimatedAccountWideRowsRead);
  assert.doesNotThrow(() => validateD1AccountUsageSnapshot(stale, {
    dayUtc: '2026-12-30', now: '2026-12-30T02:30:00.000Z', allowStaleFallback: true
  }));
  assert.throws(() => validateD1AccountUsageSnapshot(stale, {
    dayUtc: '2026-12-30', now: '2026-12-30T02:30:00.001Z', allowStaleFallback: true
  }), error => error.code === 'd1-account-usage-snapshot-stale');
  assert.throws(() => validateD1AccountUsageSnapshot({ ...stale, snapshotRegression: true }, {
    dayUtc: '2026-12-30', now: '2026-12-30T01:51:00.000Z', allowStaleFallback: true
  }), error => error.code === 'd1-account-usage-snapshot-unavailable');
});

test('D1 governor estimates a fresh unverified snapshot without inventing a provider watermark', () => {
  const options = { dayUtc: '2026-12-30', now: '2026-12-30T01:00:00.000Z' };
  const legacy = snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient'
  });
  const validated = validateD1AccountUsageSnapshot(legacy, options);
  assert.equal(validated.status, 'estimated');
  assert.equal(validated.completenessStatus, 'estimated');
  assert.equal(validated.completenessWatermark, null);
  assert.equal(validated.estimate.method, D1_DAILY_GOVERNOR_ESTIMATION.method);
  assert.equal(validated.estimate.tailHorizonMs, 40 * 60_000);
  assert.equal(validated.estimatedAccountWideRowsRead,
    legacy.accountWideRowsRead + validated.estimate.tailAllowanceRowsRead);
  assert.ok(validated.estimate.tailAllowanceRowsRead >= 616_164);
  assert.ok(validated.estimate.tailAllowanceRowsWritten >= 942);

  const persistedEstimate = {
    ...legacy,
    status: 'estimated',
    completenessStatus: 'estimated',
    ...estimateD1AccountUsageUpperBound(legacy)
  };
  assert.doesNotThrow(() => validateD1AccountUsageSnapshot(persistedEstimate, options));
  assert.throws(() => validateD1AccountUsageSnapshot({
    ...persistedEstimate,
    estimatedAccountWideRowsRead: legacy.accountWideRowsRead
  }, options), error => error.code === 'd1-account-usage-snapshot-estimate-invalid');
  assert.throws(() => validateD1AccountUsageSnapshot({
    ...legacy,
    completenessReason: null
  }, options), error => error.code === 'd1-account-usage-snapshot-unavailable');
  assert.doesNotThrow(() => validateD1AccountUsageSnapshot(snapshot(), options));
});

test('D1 stale fallback admits a bounded legacy unverified snapshot with conservative headroom', async () => {
  const legacy = snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient',
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:55:00.000Z' }
  });
  const fallback = validateD1AccountUsageSnapshot(legacy, {
    dayUtc: '2026-12-30',
    now: '2026-12-30T01:51:00.000Z',
    allowStaleFallback: true
  });
  assert.equal(fallback.status, 'estimated');
  assert.equal(fallback.completenessStatus, 'estimated');
  assert.equal(fallback.completenessWatermark, null,
    'the fallback must never invent a provider completeness watermark');
  assert.equal(fallback.freshnessMode, 'stale-fallback');
  assert.equal(fallback.snapshotAgeMs, 51 * 60_000);
  assert.equal(fallback.snapshotWindowAgeMs, 56 * 60_000);
  assert.equal(fallback.estimate.tailHorizonMs, 61 * 60_000);
  assert.ok(fallback.estimatedAccountWideRowsRead > legacy.accountWideRowsRead);
  assert.ok(fallback.estimatedAccountWideRowsWritten > legacy.accountWideRowsWritten);

  const db = createMockD1();
  db.seed('d1_account_usage_snapshot', 'latest', legacy);
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230011500000',
    scheduledAt: '2026-12-30T01:15:00.000Z',
    now: '2026-12-30T01:51:00.000Z'
  });
  assert.equal(reserved.status, 'reserved');
  assert.equal(reserved.reservation.snapshotFreshness, 'stale-fallback');
  assert.ok(reserved.reservation.estimatedRowsRead > legacy.accountWideRowsRead);
  assert.equal(db.get('d1_daily_governor', '2026-12-30').statusReportPool.status, 'active');

  assert.throws(() => validateD1AccountUsageSnapshot(legacy, {
    dayUtc: '2026-12-30',
    now: '2026-12-30T02:31:00.000Z',
    allowStaleFallback: true
  }), error => error.code === 'd1-account-usage-snapshot-stale',
  'legacy unverified estimates remain blocked after the 90-minute fallback window');
});

test('D1 governor admits validated fresh estimates and funds the report pool when headroom remains', async () => {
  const dayUtc = '2026-12-30';
  const now = '2026-12-30T01:00:00.000Z';
  const legacy = snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient'
  });
  const persistedEstimate = {
    ...legacy,
    status: 'estimated',
    completenessStatus: 'estimated',
    ...estimateD1AccountUsageUpperBound(legacy, { now })
  };

  for (const candidate of [legacy, persistedEstimate]) {
    const state = createInitialD1DailyGovernorState(dayUtc, now);
    const decision = calculateD1DailyReservation(state, candidate, { slotIndex: 2, now });
    assert.equal(decision.allowed, true, JSON.stringify(decision));
    assert.equal(decision.reservation.snapshotFreshness, 'fresh');
    assert.ok(decision.reservation.estimatedRowsRead > candidate.accountWideRowsRead);
    assert.ok(decision.reservation.estimatedRowsWritten > candidate.accountWideRowsWritten);

    const db = createMockD1();
    db.seed('d1_account_usage_snapshot', 'latest', candidate);
    const governor = createD1DailyGovernor(db);
    const reserved = await governor.reserveHeartbeat({
      heartbeatId: 'rusty-online-20261230011500000',
      scheduledAt: '2026-12-30T01:15:00.000Z',
      now
    });
    assert.equal(reserved.status, 'reserved');
    const saved = db.get('d1_daily_governor', dayUtc);
    assert.equal(saved.statusReportPool.status, 'active');
    assert.equal(saved.statusReportPool.reservedRowsRead, 10_800);
    assert.equal(saved.statusReportPool.reservedRowsWritten, 1_104);
  }
});

test('D1 governor normalizes a legacy empty report-pool object and funds it safely', async () => {
  const db = createMockD1();
  const dayUtc = '2026-12-30';
  const now = '2026-12-30T01:00:00.000Z';
  const legacyState = createInitialD1DailyGovernorState(dayUtc, now);
  legacyState.statusReportPool = {};
  db.seed('d1_daily_governor', dayUtc, legacyState);
  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient'
  }));

  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230011500000',
    scheduledAt: '2026-12-30T01:15:00.000Z',
    now
  });
  const saved = db.get('d1_daily_governor', dayUtc);

  assert.equal(reserved.status, 'reserved');
  assert.equal(saved.statusReportPool.status, 'active');
  assert.equal(saved.statusReportPool.reservedRowsRead, D1_DAILY_GOVERNOR_LIMITS.statusReportPoolRowsRead);
  assert.equal(saved.statusReportPool.reservedRowsWritten, D1_DAILY_GOVERNOR_LIMITS.statusReportPoolRowsWritten);
  assert.equal(saved.statusReportPool.claims.length, 0);
});

test('D1 governor budgets all databases, local primary usage, poller overhead and 25 percent reserve', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  state.primaryRowsRead = 100000;
  state.primaryRowsWritten = 1000;
  const decision = calculateD1DailyReservation(state, snapshot(), {
    slotIndex: 2, now: '2026-12-30T01:00:00.000Z'
  });
  assert.equal(decision.allowed, true);
  assert.equal(decision.reservation.reservedRowsRead, Math.min(
    D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - decision.reservation.estimatedRowsRead,
    D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat
  ));
  assert.equal(decision.reservation.reservedRowsWritten, Math.min(
    D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten - decision.reservation.estimatedRowsWritten,
    D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat
  ));
});

test('D1 governor refuses a partial reservation that cannot cover a complete heartbeat', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  state.primaryRowsRead = D1_DAILY_GOVERNOR_LIMITS.workingRowsRead -
    D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat / 2;
  state.primaryRowsWritten = D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten -
    D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat / 2;
  const decision = calculateD1DailyReservation(state, snapshot(), {
    slotIndex: 1,
    now: '2026-12-30T01:00:00.000Z'
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'daily-working-budget-exhausted');
  assert.ok(decision.remainingRowsRead >= D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsRead);
  assert.ok(decision.remainingRowsRead < D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat);
  assert.ok(decision.remainingRowsWritten >= D1_DAILY_GOVERNOR_LIMITS.minimumWorkRowsWritten);
  assert.ok(decision.remainingRowsWritten < D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat);
});

test('D1 governor reserves a bounded single-heartbeat burst so worst-case steps can start in the first natural slot', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  const reservation = calculateD1DailyReservation(state, snapshot(), {
    slotIndex: 0,
    now: '2026-12-30T01:00:00.000Z'
  });
  assert.equal(reservation.allowed, true);
  assert.equal(reservation.reservation.remainingSlots, 48);
  assert.equal(reservation.reservation.reservedRowsRead, D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat);
  assert.equal(reservation.reservation.reservedRowsWritten, D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat);

  const preflightUsage = {
    status: 'complete', rowsRead: 50, rowsWritten: 0, queryCount: 1, unknownMetadataCount: 0
  };
  const initialization = evaluateD1StepBudget({
    reservation: reservation.reservation,
    preflightUsage,
    usageSnapshot: preflightUsage,
    stepClass: 'initialization'
  });
  assert.equal(initialization.allowed, true, JSON.stringify(initialization));
});

test('D1 preflight reserves the complete three-attempt governor carryover retry cost', () => {
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.preflightRowsWrittenReserve, 12);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat, 18_440);
  assert.equal(D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsWritten, 18_440);

  const insert = getD1QueryCostBound('daily-governor-insert-state');
  const update = getD1QueryCostBound('daily-governor-update-state-cas');
  assert.equal(insert.rowsWritten, 5);
  assert.equal(update.rowsWritten, 1);

  // Attempt 1: current-day insert succeeds; next-day insert loses a race.
  // Attempt 2: the existing-reservation path retries only the next-day CAS.
  // Attempt 3: the existing-reservation path retries only the next-day CAS.
  const retryCosts = [insert, insert, update, update];
  const undersized = createD1UsageMeter({ maxRowsRead: 200, maxRowsWritten: 11 });
  assert.throws(() => {
    for (const cost of retryCosts) undersized.reserveCost(cost);
  }, error => error.code === 'd1-query-cost-budget-exhausted');

  const admitted = createD1UsageMeter({ maxRowsRead: 200, maxRowsWritten: 12 });
  for (const cost of retryCosts) admitted.reserveCost(cost);
  assert.deepEqual(admitted.reservedCostSnapshot(), { rowsRead: 4, rowsWritten: 12 });
});

test('D1 governor admits the complete worst-case initialization, work, finalization and settlement sequence', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  const decision = calculateD1DailyReservation(state, snapshot(), {
    slotIndex: 0,
    now: '2026-12-30T01:00:00.000Z'
  });
  assert.equal(decision.allowed, true);
  const preflightUsage = {
    status: 'complete', rowsRead: 200, rowsWritten: 12, queryCount: 3, unknownMetadataCount: 0
  };
  const steps = [
    { stepClass: 'initialization', rowsRead: 200, rowsWritten: 12 },
    { stepClass: 'work-unit', rowsRead: 150_200, rowsWritten: 7_012 },
    { stepClass: 'finalization', rowsRead: 165_200, rowsWritten: 7_812 },
    { stepClass: 'settlement', rowsRead: 175_100, rowsWritten: 18_435 }
  ];
  for (const step of steps) {
    const checked = evaluateD1StepBudget({
      reservation: decision.reservation,
      preflightUsage,
      usageSnapshot: {
        status: 'complete',
        rowsRead: step.rowsRead,
        rowsWritten: step.rowsWritten,
        queryCount: 1,
        unknownMetadataCount: 0
      },
      stepClass: step.stepClass
    });
    assert.equal(checked.allowed, true, step.stepClass + ': ' + JSON.stringify(checked));
  }
});

test('D1 governor uses estimated account-wide totals in reservation arithmetic', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  const legacy = snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient'
  });
  const validated = validateD1AccountUsageSnapshot(legacy, {
    dayUtc: '2026-12-30', now: '2026-12-30T01:00:00.000Z'
  });
  const decision = calculateD1DailyReservation(state, legacy, {
    slotIndex: 2, now: '2026-12-30T01:00:00.000Z'
  });
  assert.equal(validated.status, 'estimated');
  assert.equal(validated.completenessStatus, 'estimated');
  assert.ok(validated.estimatedAccountWideRowsRead > legacy.accountWideRowsRead);
  assert.equal(decision.allowed, true);
  assert.ok(decision.reservation.estimatedRowsRead >= validated.estimatedAccountWideRowsRead);
  assert.ok(decision.reservation.estimatedRowsWritten >= validated.estimatedAccountWideRowsWritten);
});

test('D1 stale estimated snapshot is denied when its extended reporting tail crosses the working ceiling', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  const legacy = snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient',
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:55:00.000Z' },
    accountWideRowsRead: 2_900_000,
    primaryRowsRead: 100_000,
    otherDbRowsRead: 2_800_000
  });
  const stale = {
    ...legacy,
    status: 'estimated',
    completenessStatus: 'estimated',
    ...estimateD1AccountUsageUpperBound(legacy, { now: legacy.retrievedAt })
  };
  const decision = calculateD1DailyReservation(state, stale, {
    slotIndex: 3,
    now: '2026-12-30T01:51:00.000Z',
    allowStaleFallback: true
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'daily-working-budget-exhausted');
  assert.ok(decision.estimatedRowsRead > D1_DAILY_GOVERNOR_LIMITS.workingRowsRead);
});

test('D1 governor admits a bounded stale estimated snapshot through the natural reservation and step refresh', async () => {
  const db = createMockD1();
  const legacy = snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient',
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:55:00.000Z' }
  });
  const staleEstimate = {
    ...legacy,
    status: 'estimated',
    completenessStatus: 'estimated',
    ...estimateD1AccountUsageUpperBound(legacy, { now: legacy.retrievedAt })
  };
  db.seed('d1_account_usage_snapshot', 'latest', staleEstimate);
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230021500000',
    scheduledAt: '2026-12-30T02:15:00.000Z',
    now: '2026-12-30T02:30:00.000Z'
  });
  assert.equal(reserved.status, 'reserved');
  assert.equal(reserved.reservation.snapshotFreshness, 'stale-fallback');
  assert.equal(reserved.reservation.snapshotAgeMs, 90 * 60_000);
  assert.equal(reserved.reservation.snapshotWindowAgeMs, 95 * 60_000);
  assert.ok(reserved.reservation.snapshotTailHorizonMs >= 100 * 60_000);

  const refreshed = await governor.readLatestSnapshot({
    reservation: reserved.reservation,
    now: '2026-12-30T02:30:00.000Z'
  });
  assert.equal(refreshed.status, 'estimated');
  assert.equal(refreshed.completenessStatus, 'estimated');
  assert.equal(refreshed.freshnessMode, 'stale-fallback');
  assert.equal(refreshed.completenessWatermark, null);
});

test('D1 governor denies a fresh estimate when its projected total crosses the working ceiling', () => {
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T01:00:00.000Z');
  const legacy = snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient',
    accountWideRowsRead: 3_200_000,
    primaryRowsRead: 3_199_000,
    otherDbRowsRead: 1_000
  });
  const validated = validateD1AccountUsageSnapshot(legacy, {
    dayUtc: '2026-12-30', now: '2026-12-30T01:00:00.000Z'
  });
  const decision = calculateD1DailyReservation(state, legacy, {
    slotIndex: 2, now: '2026-12-30T01:00:00.000Z'
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'daily-working-budget-exhausted');
  assert.ok(validated.estimatedAccountWideRowsRead > D1_DAILY_GOVERNOR_LIMITS.workingRowsRead);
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


function createMockD1() {
  const records = new Map();
  let failNextUpdateId = null;
  const key = (type, id) => type + ':' + id;
  return {
    seed(recordType, recordId, payload) {
      records.set(key(recordType, recordId), {
        record_type: recordType,
        record_id: recordId,
        payload_json: JSON.stringify(payload),
        created_at: payload.createdAt ?? '2026-12-30T00:00:00.000Z',
        updated_at: payload.updatedAt ?? '2026-12-30T00:00:00.000Z'
      });
    },
    get(recordType, recordId) {
      const row = records.get(key(recordType, recordId));
      return row ? JSON.parse(row.payload_json) : null;
    },
    failNextUpdate(recordId) {
      failNextUpdateId = recordId;
    },
    prepare(sql) {
      let values = [];
      return {
        bind(...args) {
          values = args;
          return this;
        },
        async all() {
          if (!sql.startsWith('SELECT')) throw new Error('Unexpected mock D1 all() SQL');
          if (!sql.includes(' OR ')) {
            const row = records.get(key(values[0], values[1]));
            return { results: row ? [{ payload_json: row.payload_json }] : [] };
          }
          const ids = [
            key(values[0], values[1]),
            key(values[2], values[3]),
            key(values[4], values[5])
          ];
          return { results: ids.map(id => records.get(id)).filter(Boolean) };
        },
        async run() {
          if (sql.startsWith('INSERT')) {
            const recordKey = key(values[0], values[1]);
            if (records.has(recordKey)) return { meta: { changes: 0 } };
            records.set(recordKey, {
              record_type: values[0],
              record_id: values[1],
              created_at: values[2],
              updated_at: values[3],
              payload_json: values[4]
            });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith('UPDATE')) {
            const recordType = values[2];
            const recordId = values[3];
            const recordKey = key(recordType, recordId);
            if (failNextUpdateId === recordId) {
              failNextUpdateId = null;
              return { meta: { changes: 0 } };
            }
            const existing = records.get(recordKey);
            if (!existing || existing.payload_json !== values[4]) {
              return { meta: { changes: 0 } };
            }
            records.set(recordKey, {
              ...existing,
              updated_at: values[0],
              payload_json: values[1]
            });
            return { meta: { changes: 1 } };
          }
          throw new Error('Unexpected mock D1 run() SQL');
        }
      };
    }
  };
}

test('D1 reservation rejects a stale snapshot before creating any reservation', async () => {
  const db = createMockD1();
  const stale = snapshot({
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient',
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:55:00.000Z' }
  });
  db.seed('d1_account_usage_snapshot', 'latest', stale);
  const governor = createD1DailyGovernor(db);
  await assert.rejects(governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230011500000',
    scheduledAt: '2026-12-30T01:15:00.000Z',
    now: '2026-12-30T02:31:00.000Z'
  }), error => error.code === 'd1-account-usage-snapshot-stale');
  assert.equal(db.get('d1_daily_governor', '2026-12-30'), null,
    'a stale snapshot must not create or fund a D1 reservation');
  await assert.rejects(governor.readLatestSnapshot({
    reservation: {
      dayUtc: '2026-12-30',
      snapshotAccountWideRowsRead: stale.accountWideRowsRead,
      snapshotAccountWideRowsWritten: stale.accountWideRowsWritten,
      snapshotWindowTo: stale.queryWindow.to
    },
    now: '2026-12-30T02:32:00.000Z'
  }), error => error.code === 'd1-account-usage-snapshot-stale',
  'a stale snapshot must not authorize another metered Workflow step either');
});

test('verified stale snapshot fallback is wired into natural heartbeat reservation with conservative headroom', async () => {
  const db = createMockD1();
  const staleVerified = snapshot({
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:55:00.000Z' },
    completenessWatermark: '2026-12-30T00:55:00.000Z'
  });
  db.seed('d1_account_usage_snapshot', 'latest', staleVerified);
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230021500000',
    scheduledAt: '2026-12-30T02:15:00.000Z',
    now: '2026-12-30T02:30:00.000Z'
  });
  assert.equal(reserved.reservation.snapshotFreshness, 'stale-fallback');
  assert.equal(reserved.reservation.snapshotAgeMs, 90 * 60_000);
  assert.equal(reserved.reservation.snapshotWindowAgeMs, 95 * 60_000);
  assert.ok(reserved.reservation.estimatedRowsRead > staleVerified.accountWideRowsRead);
  assert.ok(reserved.reservation.estimatedRowsWritten > staleVerified.accountWideRowsWritten);
  assert.equal(reserved.reservation.reservedRowsRead, D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat);
  assert.equal(reserved.reservation.reservedRowsWritten, D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat);

  const blockedDb = createMockD1();
  const nearCeiling = snapshot({
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:55:00.000Z' },
    completenessWatermark: '2026-12-30T00:55:00.000Z',
    accountWideRowsRead: D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - 10_000,
    primaryRowsRead: D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - 11_000,
    otherDbRowsRead: 1_000
  });
  blockedDb.seed('d1_account_usage_snapshot', 'latest', nearCeiling);
  const blockedGovernor = createD1DailyGovernor(blockedDb);
  await assert.rejects(() => blockedGovernor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230021500000',
    scheduledAt: '2026-12-30T02:15:00.000Z',
    now: '2026-12-30T02:30:00.000Z'
  }), error => error.code === 'daily-working-budget-exhausted');
  assert.equal(blockedDb.get('d1_daily_governor', '2026-12-30'), null,
    'the fallback estimate must not create a reservation when the full envelope cannot fit');
});

test('fresh verified snapshot funds the full daily status-report pool before heartbeat capacity is calculated', async () => {
  const db = createMockD1();
  const fresh = snapshot({
    retrievedAt: '2026-12-30T01:15:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T01:15:00.000Z' }
  });
  db.seed('d1_account_usage_snapshot', 'latest', fresh);
  const governor = createD1DailyGovernor(db);
  const reserved = await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230011500000',
    scheduledAt: '2026-12-30T01:15:00.000Z',
    now: '2026-12-30T01:16:00.000Z'
  });
  const state = db.get('d1_daily_governor', '2026-12-30');

  assert.equal(state.statusReportPool.status, 'active');
  assert.equal(state.statusReportPool.reservedRowsRead, 10_800);
  assert.equal(state.statusReportPool.reservedRowsWritten, 1_104);
  assert.equal(state.statusReportPool.claims.length, 0);
  assert.equal(reserved.reservation.reservedRowsRead, D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat);
  assert.equal(reserved.reservation.reservedRowsWritten, D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat);

  const withoutHeartbeatReservation = { ...state, reservations: [] };
  const withPool = calculateD1DailyReservation(withoutHeartbeatReservation, fresh, {
    slotIndex: 3, now: '2026-12-30T01:16:00.000Z'
  });
  const withoutPool = calculateD1DailyReservation({
    ...withoutHeartbeatReservation,
    statusReportPool: {
      ...state.statusReportPool,
      status: 'unfunded',
      reservedRowsRead: 0,
      reservedRowsWritten: 0,
      claims: []
    }
  }, fresh, {
    slotIndex: 3, now: '2026-12-30T01:16:00.000Z'
  });
  assert.equal(withoutPool.remainingRowsRead - withPool.remainingRowsRead, 10_800);
  assert.equal(withoutPool.remainingRowsWritten - withPool.remainingRowsWritten, 1_104);
});

test('fresh snapshot can fund status reports even when the full heartbeat reservation is held', async () => {
  const db = createMockD1();
  const accountWideRowsRead = D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - 100_000;
  const accountWideRowsWritten = D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten - 2_000;
  const fresh = snapshot({
    retrievedAt: '2026-12-30T01:15:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T01:15:00.000Z' },
    accountWideRowsRead,
    accountWideRowsWritten,
    primaryRowsRead: accountWideRowsRead - 100,
    otherDbRowsRead: 100,
    primaryRowsWritten: accountWideRowsWritten - 50,
    otherDbRowsWritten: 50
  });
  db.seed('d1_account_usage_snapshot', 'latest', fresh);
  const governor = createD1DailyGovernor(db);

  await assert.rejects(
    () => governor.reserveHeartbeat({
      heartbeatId: 'rusty-online-20261230011500000',
      scheduledAt: '2026-12-30T01:15:00.000Z',
      now: '2026-12-30T01:16:00.000Z'
    }),
    error => error.d1ReportPoolAdmission?.status === 'available' &&
      error.d1ReportPoolAdmission.reservedRowsRead === 225 &&
      error.d1ReportPoolAdmission.reservedRowsWritten === 23
  );
  const state = db.get('d1_daily_governor', '2026-12-30');
  assert.equal(state.statusReportPool.status, 'active');
  assert.equal(state.statusReportPool.reservedRowsRead, 10_800);
  assert.equal(state.statusReportPool.reservedRowsWritten, 1_104);
  assert.equal(state.reservations.length, 0);
});

test('status-report pool remains unfunded when either preflight-inclusive allowance is short', async t => {
  const cases = [
    {
      name: 'read headroom is below the full daily pool',
      accountWideRowsRead: D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - 100,
      accountWideRowsWritten: D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten - 2_000
    },
    {
      name: 'write headroom is below the full daily pool',
      accountWideRowsRead: D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - 100_000,
      accountWideRowsWritten: D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten - 100
    }
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async () => {
      const db = createMockD1();
      const fresh = snapshot({
        retrievedAt: '2026-12-30T01:15:00.000Z',
        queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T01:15:00.000Z' },
        accountWideRowsRead: scenario.accountWideRowsRead,
        accountWideRowsWritten: scenario.accountWideRowsWritten,
        primaryRowsRead: scenario.accountWideRowsRead - 100,
        otherDbRowsRead: 100,
        primaryRowsWritten: scenario.accountWideRowsWritten - 50,
        otherDbRowsWritten: 50
      });
      db.seed('d1_account_usage_snapshot', 'latest', fresh);
      const governor = createD1DailyGovernor(db);

      await assert.rejects(
        () => governor.reserveHeartbeat({
          heartbeatId: 'rusty-online-20261230011500000',
          scheduledAt: '2026-12-30T01:15:00.000Z',
          now: '2026-12-30T01:16:00.000Z'
        }),
        error => error.d1ReportPoolAdmission?.status === 'unavailable' &&
          error.d1ReportPoolAdmission.reason === 'report-pool-not-funded'
      );

      const state = db.get('d1_daily_governor', '2026-12-30');
      assert.equal(state?.statusReportPool?.status ?? 'unfunded', 'unfunded');
      assert.equal(state?.statusReportPool?.reservedRowsRead ?? 0, 0);
      assert.equal(state?.statusReportPool?.reservedRowsWritten ?? 0, 0);
      assert.equal(state?.reservations?.length ?? 0, 0);
    });
  }
});

test('stale snapshot can use only a previously funded status-report pool admission', async () => {
  const db = createMockD1();
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T00:00:00.000Z');
  state.statusReportPool = {
    version: 1,
    dayUtc: '2026-12-30',
    status: 'active',
    reservedRowsRead: 10_800,
    reservedRowsWritten: 1_104,
    claims: [],
    createdAt: '2026-12-30T00:00:00.000Z',
    expiresAt: '2026-12-31T00:00:00.000Z'
  };
  db.seed('d1_daily_governor', '2026-12-30', state);
  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    retrievedAt: '2026-12-30T00:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:00:00.000Z' }
  }));
  const governor = createD1DailyGovernor(db);

  await assert.rejects(
    () => governor.reserveHeartbeat({
      heartbeatId: 'rusty-online-20261230011500000',
      scheduledAt: '2026-12-30T01:15:00.000Z',
      now: '2026-12-30T01:00:00.000Z'
    }),
    error => error.code === 'd1-account-usage-snapshot-stale' &&
      error.d1ReportPoolAdmission?.status === 'available'
  );
  assert.equal(db.get('d1_daily_governor', '2026-12-30').reservations.length, 0);
});

test('status-report slot claims are idempotent and poison the pool after uncertain reporting', async () => {
  const db = createMockD1();
  const state = createInitialD1DailyGovernorState('2026-12-30', '2026-12-30T00:00:00.000Z');
  state.statusReportPool = {
    version: 1,
    dayUtc: '2026-12-30',
    status: 'active',
    reservedRowsRead: 10_800,
    reservedRowsWritten: 1_104,
    claims: [],
    createdAt: '2026-12-30T00:00:00.000Z',
    expiresAt: '2026-12-31T00:00:00.000Z'
  };
  db.seed('d1_daily_governor', '2026-12-30', state);
  const governor = createD1DailyGovernor(db);
  db.failNextUpdate('2026-12-30');

  const claim = await governor.claimStatusReportSlot({
    heartbeatId: 'rusty-online-20261230011500000',
    scheduledAt: '2026-12-30T01:15:00.000Z',
    now: '2026-12-30T01:16:00.000Z'
  });
  assert.equal(claim.status, 'claimed');
  assert.equal(claim.reservedRowsRead, 225);
  assert.equal(claim.reservedRowsWritten, 23);
  assert.equal(db.get('d1_daily_governor', '2026-12-30').statusReportPool.claims.length, 1);

  const duplicate = await governor.claimStatusReportSlot({
    heartbeatId: 'rusty-online-20261230011500000',
    scheduledAt: '2026-12-30T01:15:00.000Z',
    now: '2026-12-30T01:17:00.000Z'
  });
  assert.equal(duplicate.status, 'consumed');
  assert.equal(db.get('d1_daily_governor', '2026-12-30').statusReportPool.claims.length, 1);

  const poisoned = await governor.poisonStatusReportPool({
    heartbeatId: 'rusty-online-20261230011500000',
    scheduledAt: '2026-12-30T01:15:00.000Z',
    reason: 'status-report-upsert-unknown',
    now: '2026-12-30T01:18:00.000Z'
  });
  assert.equal(poisoned.status, 'poisoned');
  const afterPoison = db.get('d1_daily_governor', '2026-12-30');
  assert.equal(afterPoison.statusReportPool.status, 'unknown');
  assert.equal(afterPoison.statusReportPool.unknownReason, 'status-report-upsert-unknown');
  assert.equal(calculateD1DailyReservation(afterPoison, snapshot(), {
    slotIndex: 3, now: '2026-12-30T01:19:00.000Z'
  }).reason, 'governor-state-unknown');
});

function lateDaySnapshot() {
  return snapshot({
    retrievedAt: '2026-12-30T23:40:00.000Z',
    queryWindow: {
      from: '2026-12-30T00:00:00.000Z',
      to: '2026-12-30T23:40:00.000Z'
    },
    accountWideRowsRead: 1000,
    accountWideRowsWritten: 50,
    primaryRowsRead: 900,
    primaryRowsWritten: 40,
    otherDbRowsRead: 100,
    otherDbRowsWritten: 10,
    pollerCallsToday: 95
  });
}

test('D1 governor repairs next-day carryover after current-day settlement succeeds but next-day CAS conflicts', async () => {
  const db = createMockD1();
  db.seed('d1_account_usage_snapshot', 'latest', lateDaySnapshot());
  const governor = createD1DailyGovernor(db);
  const reservation = (await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230234500000',
    scheduledAt: '2026-12-30T23:45:00.000Z',
    now: '2026-12-30T23:46:00.000Z'
  })).reservation;

  db.failNextUpdate('2026-12-31');
  const usage = {
    status: 'complete',
    rowsRead: 1000,
    rowsWritten: 10,
    queryCount: 10,
    unknownMetadataCount: 0
  };
  const settled = await governor.settleHeartbeat({
    reservation,
    usageSnapshot: usage,
    settledAt: '2026-12-31T00:05:00.000Z'
  });
  assert.equal(settled.status, 'settled');

  const nextDay = db.get('d1_daily_governor', '2026-12-31');
  const carryover = nextDay.carryoverReservations.find(item => item.heartbeatId === reservation.heartbeatId);
  assert.equal(carryover.status, 'settled');
  assert.equal(carryover.actualRowsRead, 1100);
  assert.equal(nextDay.primaryRowsRead, 1100);

  await governor.settleHeartbeat({
    reservation,
    usageSnapshot: usage,
    settledAt: '2026-12-31T00:06:00.000Z'
  });
  assert.equal(db.get('d1_daily_governor', '2026-12-31').primaryRowsRead, 1100);
});

test('D1 governor releases a 23:15 carryover when that heartbeat settles before midnight', async () => {
  const db = createMockD1();
  db.seed('d1_account_usage_snapshot', 'latest', lateDaySnapshot());
  const governor = createD1DailyGovernor(db);
  const reservation = (await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230231500000',
    scheduledAt: '2026-12-30T23:15:00.000Z',
    now: '2026-12-30T23:46:00.000Z'
  })).reservation;

  await governor.settleHeartbeat({
    reservation,
    usageSnapshot: {
      status: 'complete',
      rowsRead: 1000,
      rowsWritten: 10,
      queryCount: 10,
      unknownMetadataCount: 0
    },
    settledAt: '2026-12-30T23:55:00.000Z'
  });
  const nextDay = db.get('d1_daily_governor', '2026-12-31');
  const carryover = nextDay.carryoverReservations.find(item => item.heartbeatId === reservation.heartbeatId);
  assert.equal(carryover.status, 'released');
  assert.equal(carryover.actualRowsRead, 0);
  assert.equal(nextDay.primaryRowsRead, 0);
});


test('D1 governor CAS reservations serialize two worst-case natural slots without double-spending', async () => {
  const db = createMockD1();
  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    retrievedAt: '2026-12-30T00:40:00.000Z',
    queryWindow: {
      from: '2026-12-30T00:00:00.000Z',
      to: '2026-12-30T00:40:00.000Z'
    },
    accountWideRowsRead: 1000,
    accountWideRowsWritten: 100,
    primaryRowsRead: 900,
    primaryRowsWritten: 90,
    otherDbRowsRead: 100,
    otherDbRowsWritten: 10,
    pollerCallsToday: 2
  }));
  const governor = createD1DailyGovernor(db);
  const requests = [
    {
      heartbeatId: 'rusty-online-20261230001500000',
      scheduledAt: '2026-12-30T00:15:00.000Z',
      now: '2026-12-30T00:45:00.000Z'
    },
    {
      heartbeatId: 'rusty-online-20261230004500000',
      scheduledAt: '2026-12-30T00:45:00.000Z',
      now: '2026-12-30T00:45:00.000Z'
    }
  ];
  const outcomes = await Promise.allSettled(requests.map(request => governor.reserveHeartbeat(request)));
  const admitted = outcomes.filter(outcome => outcome.status === 'fulfilled');
  const denied = outcomes.filter(outcome => outcome.status === 'rejected');
  assert.equal(admitted.length, 1);
  assert.equal(denied.length, 1);
  assert.equal(denied[0].reason.code, 'd1-governor-heartbeat-in-flight');

  const state = db.get('d1_daily_governor', '2026-12-30');
  assert.equal(state.reservations.length, 1);
  assert.equal(state.reservations[0].reserveNextDayCarryover, true);
  const nextDay = db.get('d1_daily_governor', '2026-12-31');
  assert.equal(nextDay.carryoverReservations[0].heartbeatId, state.reservations[0].heartbeatId);
  assert.equal(nextDay.carryoverReservations[0].status, 'pending');
  assert.equal(state.reservations[0].reservedRowsRead, Math.min(
    D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat,
    D1_DAILY_GOVERNOR_LIMITS.workingRowsRead - state.reservations[0].estimatedRowsRead
  ));
  assert.equal(state.reservations[0].reservedRowsWritten, Math.min(
    D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat,
    D1_DAILY_GOVERNOR_LIMITS.workingRowsWritten - state.reservations[0].estimatedRowsWritten
  ));

  const request = requests.find(item => item.heartbeatId === state.reservations[0].heartbeatId);
  const duplicate = await governor.reserveHeartbeat({
    ...request,
    now: '2026-12-30T01:16:00.000Z'
  });
  assert.equal(duplicate.reservation.reservedRowsRead, state.reservations[0].reservedRowsRead);
  assert.equal(db.get('d1_daily_governor', '2026-12-30').reservations.length, 1);
});


test('D1 governor settles known actual usage after a per-query cost-bound violation', async () => {
  const db = createMockD1();
  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    dayUtc: '2026-12-31',
    retrievedAt: '2026-12-31T10:00:00.000Z',
    completenessWatermark: '2026-12-31T10:00:00.000Z',
    queryWindow: {
      from: '2026-12-31T00:00:00.000Z',
      to: '2026-12-31T10:00:00.000Z'
    },
    accountWideRowsRead: 500_000,
    accountWideRowsWritten: 16_000,
    primaryRowsRead: 400_000,
    primaryRowsWritten: 12_000,
    otherDbRowsRead: 100_000,
    otherDbRowsWritten: 4_000,
    pollerCallsToday: 10
  }));
  const governor = createD1DailyGovernor(db);
  const reservation = (await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261231101500000',
    scheduledAt: '2026-12-31T10:15:00.000Z',
    now: '2026-12-31T10:15:50.000Z'
  })).reservation;

  const settled = await governor.settleHeartbeat({
    reservation,
    usageSnapshot: {
      status: 'complete',
      rowsRead: 3_609,
      rowsWritten: 81,
      queryCount: 126,
      unknownMetadataCount: 0,
      overBoundCount: 1
    },
    settledAt: '2026-12-31T10:16:10.000Z'
  });

  assert.equal(settled.status, 'settled');
  assert.equal(settled.actualRowsRead, 3_709);
  assert.equal(settled.actualRowsWritten, 86);
  const state = db.get('d1_daily_governor', '2026-12-31');
  const current = state.reservations.find(item => item.heartbeatId === reservation.heartbeatId);
  assert.equal(current.status, 'settled');
  assert.equal(current.actualRowsRead, 3_709);
  assert.equal(current.actualRowsWritten, 86);
});

test('D1 governor reconciles a terminal pre-midnight reservation after midnight without charging the new day', async () => {
  const db = createMockD1();
  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    dayUtc: '2026-12-31',
    retrievedAt: '2026-12-31T10:00:00.000Z',
    completenessWatermark: '2026-12-31T10:00:00.000Z',
    queryWindow: {
      from: '2026-12-31T00:00:00.000Z',
      to: '2026-12-31T10:00:00.000Z'
    },
    accountWideRowsRead: 500_000,
    accountWideRowsWritten: 16_000,
    primaryRowsRead: 400_000,
    primaryRowsWritten: 12_000,
    otherDbRowsRead: 100_000,
    otherDbRowsWritten: 4_000,
    pollerCallsToday: 10
  }));
  const governor = createD1DailyGovernor(db);
  const reservation = (await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261231101500000',
    scheduledAt: '2026-12-31T10:15:00.000Z',
    now: '2026-12-31T10:15:50.000Z'
  })).reservation;

  const settled = await governor.settleHeartbeat({
    reservation,
    usageSnapshot: {
      status: 'complete',
      rowsRead: 3_609,
      rowsWritten: 81,
      queryCount: 126,
      unknownMetadataCount: 0,
      overBoundCount: 1
    },
    settledAt: '2026-12-31T10:16:10.000Z',
    reconciledAt: '2027-01-01T15:50:00.000Z'
  });

  assert.equal(settled.status, 'settled');
  assert.equal(settled.actualRowsRead, 3_709);
  assert.equal(settled.actualRowsWritten, 86);
  assert.equal(settled.reconciledAt, '2027-01-01T15:50:00.000Z');

  const previousDay = db.get('d1_daily_governor', '2026-12-31');
  const priorReservation = previousDay.reservations.find(item =>
    item.heartbeatId === reservation.heartbeatId
  );
  assert.equal(priorReservation.status, 'settled');
  assert.equal(priorReservation.settledAt, '2026-12-31T10:16:10.000Z');
  assert.equal(priorReservation.reconciledAt, '2027-01-01T15:50:00.000Z');
  assert.equal(previousDay.updatedAt, '2027-01-01T15:50:00.000Z');
  assert.equal(previousDay.primaryRowsRead, 3_709);
  assert.equal(previousDay.primaryRowsWritten, 86);

  const nextDay = db.get('d1_daily_governor', '2027-01-01');
  const carryover = nextDay.carryoverReservations.find(item =>
    item.heartbeatId === reservation.heartbeatId
  );
  assert.equal(carryover.status, 'released');
  assert.equal(carryover.actualRowsRead, 0);
  assert.equal(carryover.actualRowsWritten, 0);
  assert.equal(carryover.settledAt, '2026-12-31T10:16:10.000Z');
  assert.equal(carryover.reconciledAt, '2027-01-01T15:50:00.000Z');
  assert.equal(nextDay.updatedAt, '2027-01-01T15:50:00.000Z');
  assert.equal(nextDay.primaryRowsRead, 0);
  assert.equal(nextDay.primaryRowsWritten, 0);
  assert.equal(nextDay.status, 'active');
  assert.equal(nextDay.unknown, false);
});

test('D1 governor recovers the observed pending carryover and admits the next natural slot from a bounded estimate', async () => {
  const db = createMockD1();
  const heartbeatId = 'rusty-online-20261231101500000';
  const previousDay = createInitialD1DailyGovernorState(
    '2026-12-31', '2026-12-31T00:00:00.000Z'
  );
  previousDay.primaryRowsRead = 476;
  previousDay.primaryRowsWritten = 36;
  previousDay.statusReportPool = {};
  previousDay.reservations.push({
    version: 1,
    heartbeatId,
    dayUtc: '2026-12-31',
    slotIndex: 20,
    status: 'pending',
    reservedRowsRead: 200_000,
    reservedRowsWritten: 18_440,
    reserveNextDayCarryover: true,
    createdAt: '2026-12-31T10:15:50.000Z'
  });
  const nextDay = createInitialD1DailyGovernorState(
    '2027-01-01', '2027-01-01T00:00:00.000Z'
  );
  nextDay.statusReportPool = {};
  nextDay.carryoverReservations.push({
    heartbeatId,
    status: 'pending',
    reservedRowsRead: 200_000,
    reservedRowsWritten: 18_440,
    createdAt: '2026-12-31T10:15:50.000Z'
  });
  nextDay.externalOtherRowsRead = 6_432;
  nextDay.externalOtherRowsWritten = 43;
  nextDay.lastSnapshotPrimaryRowsRead = 123;
  nextDay.lastSnapshotPrimaryRowsWritten = 15;
  nextDay.lastPollerCallsToday = 16;
  db.seed('d1_daily_governor', '2026-12-31', previousDay);
  db.seed('d1_daily_governor', '2027-01-01', nextDay);
  const legacySnapshot = snapshot({
    dayUtc: '2027-01-01',
    status: 'unverified',
    completenessStatus: 'unverified',
    completenessWatermark: null,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient',
    retrievedAt: '2027-01-01T15:25:53.000Z',
    queryWindow: {
      from: '2027-01-01T00:00:00.000Z',
      to: '2027-01-01T15:20:53.000Z'
    },
    accountWideRowsRead: 6_555,
    accountWideRowsWritten: 58,
    primaryRowsRead: 123,
    primaryRowsWritten: 15,
    otherDbRowsRead: 6_432,
    otherDbRowsWritten: 43,
    databaseCountWithUsage: 4,
    pollerCallsToday: 16
  });
  const staleEstimate = {
    ...legacySnapshot,
    status: 'estimated',
    completenessStatus: 'estimated',
    ...estimateD1AccountUsageUpperBound(legacySnapshot, { now: legacySnapshot.retrievedAt })
  };
  db.seed('d1_account_usage_snapshot', 'latest', staleEstimate);

  const governor = createD1DailyGovernor(db);
  const settled = await governor.settleHeartbeat({
    reservation: {
      version: 1,
      heartbeatId,
      dayUtc: '2026-12-31',
      reservedRowsRead: 200_000,
      reservedRowsWritten: 18_440,
      reserveNextDayCarryover: true
    },
    usageSnapshot: {
      status: 'complete',
      rowsRead: 3_609,
      rowsWritten: 81,
      queryCount: 126,
      unknownMetadataCount: 0,
      overBoundCount: 1
    },
    settledAt: '2026-12-31T10:16:10.000Z',
    reconciledAt: '2027-01-01T15:50:00.000Z'
  });
  assert.equal(settled.status, 'settled');
  assert.equal(db.get('d1_daily_governor', '2027-01-01').carryoverReservations[0].status, 'released');

  const next = await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20270101161500000',
    scheduledAt: '2027-01-01T16:15:00.000Z',
    now: '2027-01-01T16:15:00.000Z'
  });
  assert.equal(next.status, 'reserved');
  assert.equal(next.reservation.snapshotFreshness, 'stale-fallback');
  assert.equal(next.reservation.reservedRowsRead, D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat);
  assert.equal(next.reservation.reservedRowsWritten, D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat);
  const saved = db.get('d1_daily_governor', '2027-01-01');
  assert.equal(saved.statusReportPool.status, 'active');
  assert.equal(saved.statusReportPool.reservedRowsRead, D1_DAILY_GOVERNOR_LIMITS.statusReportPoolRowsRead);
  assert.equal(saved.statusReportPool.reservedRowsWritten, D1_DAILY_GOVERNOR_LIMITS.statusReportPoolRowsWritten);
});

test('D1 governor keeps an unknown settlement fail-closed for later natural slots', async () => {
  const db = createMockD1();
  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    retrievedAt: '2026-12-30T00:40:00.000Z',
    queryWindow: {
      from: '2026-12-30T00:00:00.000Z',
      to: '2026-12-30T00:40:00.000Z'
    },
    pollerCallsToday: 2
  }));
  const governor = createD1DailyGovernor(db);
  const reservation = (await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230001500000',
    scheduledAt: '2026-12-30T00:15:00.000Z',
    now: '2026-12-30T00:45:00.000Z'
  })).reservation;

  const settled = await governor.settleHeartbeat({
    reservation,
    usageSnapshot: {
      status: 'unknown',
      rowsRead: 0,
      rowsWritten: 0,
      queryCount: 1,
      unknownMetadataCount: 1
    },
    settledAt: '2026-12-30T00:46:00.000Z'
  });
  assert.equal(settled.status, 'unknown');
  assert.equal(db.get('d1_daily_governor', '2026-12-30').unknown, true);

  await assert.rejects(
    () => governor.reserveHeartbeat({
      heartbeatId: 'rusty-online-20261230004500000',
      scheduledAt: '2026-12-30T00:45:00.000Z',
      now: '2026-12-30T00:46:00.000Z'
    }),
    error => error.code === 'd1-governor-state-unknown'
  );
});


test('D1 governor allows a bounded initialization step while preserving the account guard reserve', () => {
  const decision = evaluateD1StepBudget({
    reservation: {
      version: 1,
      estimatedRowsRead: 1_750_000,
      estimatedRowsWritten: 10_000,
      reservedRowsRead: 200_000,
      reservedRowsWritten: 18_440
    },
    preflightUsage: {
      status: 'complete',
      rowsRead: 50,
      rowsWritten: 0,
      unknownMetadataCount: 0
    },
    usageSnapshot: {
      status: 'complete',
      rowsRead: 1_400,
      rowsWritten: 0,
      unknownMetadataCount: 0
    },
    stepClass: 'initialization'
  });
  assert.equal(decision.allowed, true);
  assert.ok(decision.projectedRowsRead <= decision.safeRowsRead);
  assert.ok(decision.projectedRowsWritten <= decision.safeRowsWritten);
});

test('D1 governor gives public-action preparation its larger reviewed query-path envelope', () => {
  const reservation = {
    version: 1,
    estimatedRowsRead: 1_000_000,
    estimatedRowsWritten: 0,
    reservedRowsRead: D1_DAILY_GOVERNOR_LIMITS.maxRowsReadPerHeartbeat,
    reservedRowsWritten: D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat
  };
  const usage = {
    status: 'complete',
    rowsRead: 100,
    rowsWritten: 1,
    unknownMetadataCount: 0
  };
  const decision = evaluateD1StepBudget({
    reservation,
    preflightUsage: usage,
    usageSnapshot: usage,
    stepClass: 'public-action-preparation'
  });
  assert.equal(decision.allowed, true, JSON.stringify(decision));
  assert.ok(decision.projectedRowsRead <= decision.safeRowsRead);
  assert.ok(decision.projectedRowsWritten <= decision.safeRowsWritten);
  assert.ok(
    usage.rowsRead + D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsRead +
      D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsRead <=
      D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsRead
  );
  assert.ok(
    usage.rowsWritten + D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsWritten +
      D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsWritten <=
      D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsWritten
  );
});

test('D1 governor blocks a work unit before it can cross the protected account ceiling', () => {
  const decision = evaluateD1StepBudget({
    reservation: {
      version: 1,
      estimatedRowsRead: 4_300_000,
      estimatedRowsWritten: 80_000,
      reservedRowsRead: 80_000,
      reservedRowsWritten: 18_440
    },
    preflightUsage: {
      status: 'complete',
      rowsRead: 100,
      rowsWritten: 1,
      unknownMetadataCount: 0
    },
    usageSnapshot: {
      status: 'complete',
      rowsRead: 100,
      rowsWritten: 1,
      unknownMetadataCount: 0
    },
    stepClass: 'work-unit'
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'd1-governor-step-read-budget-exhausted');
});

test('D1 governor fails closed for unknown step classes or incomplete usage metadata', () => {
  const base = {
    reservation: {
      version: 1,
      estimatedRowsRead: 1000,
      estimatedRowsWritten: 100,
      reservedRowsRead: 80_000,
      reservedRowsWritten: 18_440
    },
    preflightUsage: {
      status: 'complete',
      rowsRead: 1,
      rowsWritten: 1,
      unknownMetadataCount: 0
    },
    usageSnapshot: {
      status: 'complete',
      rowsRead: 10,
      rowsWritten: 2,
      unknownMetadataCount: 0
    }
  };
  assert.equal(evaluateD1StepBudget({ ...base, stepClass: 'unreviewed' }).reason,
    'd1-governor-step-class-unknown');
  assert.equal(evaluateD1StepBudget({
    ...base,
    usageSnapshot: { ...base.usageSnapshot, status: 'unknown', unknownMetadataCount: 1 }
  }).reason, 'd1-governor-usage-unknown');
});


test('D1 governor classifies known durable Workflow step names and rejects unknown names', () => {
  assert.equal(d1StepClassForName('rusty-heartbeat-initialize-v1'), 'initialization');
  assert.equal(d1StepClassForName('rusty-online-20261230011500000:03:research-discovery:discussion-discovery:1a2b3c4d'), 'work-unit');
  assert.equal(d1StepClassForName('rusty-online-20261230011500000:49:report:no-unit'), 'finalization');
  assert.equal(d1StepClassForName('rusty-research:rusty-online-20261230011500000:failure-report'), 'finalization');
  assert.equal(d1StepClassForName('rusty-research:rusty-online-20261230011500000:budget-hold-report'), 'finalization');
  assert.equal(d1StepClassForName('rusty-d1-governor-settle-v1'), 'settlement');
  assert.equal(d1StepClassForName('rusty-d1-governor-settle-v1-1'), 'settlement');
  assert.equal(d1StepClassForName('rusty-d1-governor-settle-v1-2'), 'settlement');
  assert.equal(d1StepClassForName('rusty-d1-governor-settle-v1-foo'), null);
  assert.equal(d1StepClassForName('rusty-heartbeat-initialize-v1-1'), 'initialization');
  assert.equal(d1StepClassForName('rusty-heartbeat-finalize-v1-1'), 'finalization');
  assert.equal(d1StepClassForName('unreviewed-step-name'), null);
  assert.equal(d1StepClassForName('rusty-research:rusty-online-20261231054500000:initialize'), 'initialization');
  assert.equal(d1StepClassForName('rusty-research:rusty-online-20261231081500000:initialize'), 'initialization');
  assert.equal(d1StepClassForName('rusty-research:rusty-online-2026123105450000:initialize'), null);
  assert.equal(d1StepClassForName('rusty-research:rusty-online-202612310545000000:initialize'), null);
  assert.equal(d1StepClassForName('rusty-research:rusty-online-2026123105450000x:initialize'), null);
  assert.equal(d1StepClassForName('rusty-research:unknown:initialize'), null);
  assert.equal(d1StepClassForName('rusty-research:rusty-online-20261231054500000:other'), null);
});


test('D1 governor enforces a total per-heartbeat execution ceiling across repeated work units', () => {
  const decision = evaluateD1StepBudget({
    reservation: {
      version: 1,
      estimatedRowsRead: 100_000,
      estimatedRowsWritten: 100,
      reservedRowsRead: 200_000,
      reservedRowsWritten: 18_440
    },
    preflightUsage: {
      status: 'complete',
      rowsRead: 1,
      rowsWritten: 1,
      unknownMetadataCount: 0
    },
    usageSnapshot: {
      status: 'complete',
      rowsRead: 2_200_001,
      rowsWritten: 100,
      unknownMetadataCount: 0
    },
    stepClass: 'work-unit'
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'd1-governor-heartbeat-read-budget-exhausted');
  assert.ok(decision.projectedHeartbeatRowsRead > D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsRead);
});


test('D1 governor refreshes the account snapshot before a step and rejects a lower or older snapshot', async () => {
  const db = createMockD1();
  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    retrievedAt: '2026-12-30T01:00:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T01:00:00.000Z' },
    accountWideRowsRead: 40000,
    accountWideRowsWritten: 500
  }));
  const governor = createD1DailyGovernor(db);
  const reservation = (await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20261230011500000',
    scheduledAt: '2026-12-30T01:15:00.000Z',
    now: '2026-12-30T01:15:00.000Z'
  })).reservation;

  assert.equal(reservation.snapshotAccountWideRowsRead, 40000);
  assert.equal(reservation.snapshotAccountWideRowsWritten, 500);
  assert.equal(reservation.snapshotWindowTo, '2026-12-30T01:00:00.000Z');

  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    retrievedAt: '2026-12-30T01:10:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T01:10:00.000Z' },
    accountWideRowsRead: 45000,
    accountWideRowsWritten: 520,
    primaryRowsRead: 44000,
    primaryRowsWritten: 470
  }));
  const latest = await governor.readLatestSnapshot({
    reservation,
    now: '2026-12-30T01:20:00.000Z'
  });
  assert.equal(latest.accountWideRowsRead, 45000);

  db.seed('d1_account_usage_snapshot', 'latest', snapshot({
    retrievedAt: '2026-12-30T00:55:00.000Z',
    queryWindow: { from: '2026-12-30T00:00:00.000Z', to: '2026-12-30T00:55:00.000Z' },
    accountWideRowsRead: 39000,
    accountWideRowsWritten: 460,
    primaryRowsRead: 38000,
    primaryRowsWritten: 410
  }));
  await assert.rejects(
    () => governor.readLatestSnapshot({ reservation, now: '2026-12-30T01:20:00.000Z' }),
    error => error.code === 'account-snapshot-regressed'
  );
});

test('D1 step guard uses the latest account-wide total and preserves the daily working reserve', () => {
  const decision = evaluateD1StepBudget({
    reservation: {
      version: 1,
      estimatedRowsRead: 1_000_000,
      estimatedRowsWritten: 10_000,
      reservedRowsRead: 80_000,
      reservedRowsWritten: 18_440
    },
    preflightUsage: {
      status: 'complete',
      rowsRead: 50,
      rowsWritten: 2,
      unknownMetadataCount: 0
    },
    usageSnapshot: {
      status: 'complete',
      rowsRead: 60,
      rowsWritten: 10,
      unknownMetadataCount: 0
    },
    latestAccountWideRowsRead: 3_740_000,
    latestAccountWideRowsWritten: 70_000,
    stepClass: 'work-unit'
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'd1-governor-step-read-budget-exhausted');
  assert.ok(decision.projectedRowsRead > D1_DAILY_GOVERNOR_LIMITS.workingRowsRead);
});


test('metered Workflow governor wrapper requires exact daily-governor SQL admission', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 1, rows_written: 0 } }; }
      };
    }
  };
  const entries = createD1DailyGovernorQueryCatalogueEntries();
  const catalogue = createD1QueryCatalogue(entries);
  const sql = entries.find(entry => entry.id === 'daily-governor-read-latest-snapshot').sql;
  const metered = createMeteredD1Database(provider, createD1UsageMeter(), {
    queryCatalogue: catalogue
  });

  assert.throws(
    () => metered.prepare(sql).bind('wrong', 'key'),
    /d1-sql-bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepare(sql + ' ').bind('d1_account_usage_snapshot', 'latest'),
    /d1-sql-not-admitted/u
  );
  assert.equal(providerPrepareCalls, 0,
    'invalid governor SQL and bindings must be rejected before provider prepare');

  await metered.prepare(sql).bind('d1_account_usage_snapshot', 'latest').all();
  assert.equal(providerPrepareCalls, 1,
    'the exact fixed governor query should prepare once after admission');
});

test('D1 workflow phase envelopes cover bounded startup, public-action and finalization paths', () => {
  const cost = id => getD1QueryCostBound(id);
  const startupRead = cost('heartbeat-recoverable-held-jobs-read').rowsRead +
    cost('heartbeat-post-slots-by-day-read').rowsRead +
    cost('heartbeat-jobs-by-ids-read').rowsRead +
    50 * cost('heartbeat-runtime-record-by-type-idempotency-read').rowsRead +
    cost('heartbeat-post-slots-by-day-read').rowsRead;
  // Five daily slots, five associated jobs, and at most one recovered held post (job + slot).
  // Five slots may each require a slot insert plus job/slot reconciliation; one held post can add one more job write.
  const startupWrite = 16 * cost('heartbeat-runtime-record-insert').rowsWritten;
  const dueSelectionRead = cost('heartbeat-job-candidate-window-read').rowsRead +
    cost('heartbeat-due-jobs-fresh-read').rowsRead +
    cost('heartbeat-due-jobs-recovery-read').rowsRead +
    cost('heartbeat-pending-public-action-submissions-read').rowsRead +
    cost('heartbeat-submitted-post-attempt-count-read').rowsRead +
    cost('heartbeat-shared-comment-reply-budget-snapshot-read').rowsRead +
    cost('community-reservation-insert').rowsRead +
    cost('community-reservation-window-read').rowsRead +
    cost('daily-usage-reservation-window-read').rowsRead +
    cost('heartbeat-public-action-states-for-jobs-read').rowsRead +
    cost('heartbeat-jobs-by-ids-read').rowsRead +
    cost('heartbeat-public-action-history-read').rowsRead +
    cost('heartbeat-recent-public-comments-read').rowsRead +
    cost('heartbeat-open-jobs-read').rowsRead +
    cost('heartbeat-budget-snapshots-read').rowsRead +
    cost('heartbeat-ai-usage-report-read').rowsRead +
    cost('community-shared-usage-aggregate-read').rowsRead;
  const staleRecoveryRead = cost('heartbeat-stale-running-jobs-read').rowsRead +
    cost('heartbeat-stale-usage-reservation-candidates-read').rowsRead +
    cost('heartbeat-stale-community-reservation-candidates-read').rowsRead +
    cost('heartbeat-stale-action-intent-owners-read').rowsRead +
    cost('heartbeat-jobs-by-ids-read').rowsRead +
    cost('community-reconciliation-read').rowsRead +
    2 * (
      cost('heartbeat-runtime-record-by-type-idempotency-read').rowsRead +
      cost('heartbeat-runtime-record-by-type-id-read').rowsRead
    );
  const staleRecoveryWrite = cost('community-reconciliation-update').rowsWritten +
    2 * (
      4 * cost('heartbeat-runtime-record-replace').rowsWritten +
      cost('heartbeat-event-insert-returning').rowsWritten +
      cost('heartbeat-research-record-save').rowsWritten +
      cost('community-settle').rowsWritten
    ) +
    2 * cost('heartbeat-runtime-record-replace').rowsWritten +
    100 * cost('heartbeat-usage-reservation-settle-write').rowsWritten;
  const finalizationCleanup = cost('research-finalization-source-cleanup');

  assert.ok(startupRead <= D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsRead);
  assert.ok(startupWrite <= D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsWritten);
  assert.ok(dueSelectionRead <= D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsRead);
  assert.ok(staleRecoveryRead <= D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsRead);
  assert.ok(staleRecoveryWrite <= D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsWritten);
  assert.ok(finalizationCleanup.rowsWritten + 3 <= D1_DAILY_GOVERNOR_LIMITS.finalizationStepRowsWritten);

  assert.equal(d1StepClassForName(
    'rusty-online-20261230011500000:03:public-write:public-action:next-due'
  ), 'public-action-preparation');
  assert.equal(d1StepClassForName(
    'rusty-online-20261230011500000:04:research-discovery:discussion-discovery:1a2b3c4d'
  ), 'work-unit');

  assert.equal(
    D1_DAILY_GOVERNOR_LIMITS.preflightRowsWrittenReserve +
      D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsWritten +
      D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsWritten +
      D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsWritten,
    D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsWritten
  );
  assert.equal(
    D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsWritten,
    D1_DAILY_GOVERNOR_LIMITS.maxRowsWrittenPerHeartbeat
  );
  assert.ok(
    D1_DAILY_GOVERNOR_LIMITS.preflightRowsReadReserve +
      D1_DAILY_GOVERNOR_LIMITS.maxSingleStepRowsRead +
      D1_DAILY_GOVERNOR_LIMITS.maxPublicActionPreparationRowsRead +
      D1_DAILY_GOVERNOR_LIMITS.finalizationReserveRowsRead +
      D1_DAILY_GOVERNOR_LIMITS.settlementRowsReadReserve <=
      D1_DAILY_GOVERNOR_LIMITS.maxHeartbeatExecutionRowsRead
  );
});
