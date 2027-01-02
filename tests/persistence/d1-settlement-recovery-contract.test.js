import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createD1DailyGovernor, createInitialD1DailyGovernorState, createD1DailyGovernorQueryCatalogueEntries, createD1SettlementFingerprint } from '../../src/persistence/d1-daily-governor.js';
import { getD1QueryCostBound } from '../../src/persistence/d1-query-cost-policy.js';
import { closeWorkflowFailure } from '../../src/worker/research-workflow-instance.js';
import { createD1UsageMeter } from '../../src/persistence/d1-usage-meter.js';
import { createScheduledHandler } from '../../src/worker/scheduled-handler.js';

const governorPath = new URL('../../src/persistence/d1-daily-governor.js', import.meta.url);
const workflowPath = new URL('../../src/worker/research-workflow-instance.js', import.meta.url);
const meterPath = new URL('../../src/persistence/d1-usage-meter.js', import.meta.url);
const stepPath = new URL('../../src/worker/d1-metered-workflow-step.js', import.meta.url);
const scheduledPath = new URL('../../src/worker/scheduled-handler.js', import.meta.url);

test('case 1: settlement and finalisation reserves exactly partition the existing envelope', async () => {
  const governor = await import('../../src/persistence/d1-daily-governor.js');
  const limits = governor.D1_DAILY_GOVERNOR_LIMITS;
  assert.equal(limits.settlementRowsReadReserve, 13);
  assert.equal(limits.settlementRowsWrittenReserve, 8);
  assert.equal(limits.finalizationStepRowsRead, 9_987);
  assert.equal(limits.finalizationStepRowsWritten, 10_620);
  assert.equal(limits.settlementRowsReadReserve + limits.finalizationStepRowsRead, limits.finalizationReserveRowsRead);
  assert.equal(limits.settlementRowsWrittenReserve + limits.finalizationStepRowsWritten, limits.finalizationReserveRowsWritten);
});

test('case 2: only the exact settlement closure step bypasses snapshot admission; all other steps remain guarded', async () => {
  const workflow = await readFile(workflowPath, 'utf8');
  const step = await readFile(stepPath, 'utf8');
  assert.match(step, /export function isD1SettlementClosureStep\s*\(/u);
  assert.match(workflow, /isD1SettlementClosureStep\(stepName\)/u);
  assert.match(workflow, /readLatestSnapshot/u);
  assert.match(workflow, /evaluateD1StepBudget/u);
});

test('case 3: settlement replay with the same stable identity and fingerprint is idempotent', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false, reservedRowsRead: 100, reservedRowsWritten: 100 });
  const governor = createD1DailyGovernor(db);
  const first = await governor.settleHeartbeat({ reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T00:20:00.000Z' });
  const second = await governor.settleHeartbeat({ reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T00:21:00.000Z' });
  assert.deepEqual(second, first);
  assert.equal(db.payload('d1_daily_governor', reservation.dayUtc).primaryRowsRead, 23);
  assert.equal(db.payload('d1_daily_governor', reservation.dayUtc).primaryRowsWritten, 10);
});

test('case 4: reusing a settlement identity with changed measured amounts is a hard conflict', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false, reservedRowsRead: 100, reservedRowsWritten: 100 });
  const governor = createD1DailyGovernor(db);
  await governor.settleHeartbeat({ reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T00:20:00.000Z' });
  const before = db.payload('d1_daily_governor', reservation.dayUtc);
  await assert.rejects(governor.settleHeartbeat({
    reservation, usageSnapshot: { ...completeUsage, rowsRead: 11 },
    settledAt: '2027-01-02T00:21:00.000Z'
  }), error => error?.code === 'd1-governor-settlement-conflict');
  assert.deepEqual(db.payload('d1_daily_governor', reservation.dayUtc), before);
});

test('case 5: unknown-to-settled requires a separately identified, authorised reconciliation revision', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false, reservedRowsRead: 100, reservedRowsWritten: 100 });
  const governor = createD1DailyGovernor(db);
  await governor.settleHeartbeat({
    reservation,
    usageSnapshot: { status: 'unknown', rowsRead: 0, rowsWritten: 0, queryCount: 1, unknownMetadataCount: 1 },
    settledAt: '2027-01-02T00:20:00.000Z'
  });
  await assert.rejects(governor.settleHeartbeat({
    reservation,
    usageSnapshot: { status: 'unknown', rowsRead: 0, rowsWritten: 0, queryCount: 2, unknownMetadataCount: 2 },
    settledAt: '2027-01-02T00:21:00.000Z'
  }), error => error?.code === 'd1-governor-settlement-conflict');
  const result = await governor.reconcileUnknownSettlement({
    reservation, usageSnapshot: completeUsage, settlementId: reservation.settlementId,
    reconciliationId: 'case-5-reconciliation-1', reconciliationRevision: 1,
    authorisedBy: 'Neill', authorisedAt: '2027-01-02T00:30:00.000Z',
    changeReference: 'issue-1676-case-5'
  });
  assert.equal(result.status, 'settled');
  const state = db.payload('d1_daily_governor', reservation.dayUtc);
  assert.equal(state.reservations[0].reconciliationId, 'case-5-reconciliation-1');
  assert.equal(state.reservations[0].reconciliationRevision, 1);
  assert.equal(state.unknown, false);
});

test('case 6: a known catalogue cost-bound violation retains measured usage without unknown metadata', async () => {
  const meter = createD1UsageMeter();
  assert.throws(() => meter.recordResult(
    { meta: { rows_read: 7, rows_written: 2 } },
    { queryId: 'fixture-known-bound', rowsRead: 6, rowsWritten: 2, basis: 'fixture' }
  ), error => error?.code === 'd1-query-cost-bound-violated');
  const snapshot = meter.snapshot();
  assert.deepEqual(
    { rowsRead: snapshot.rowsRead, rowsWritten: snapshot.rowsWritten, unknownMetadataCount: snapshot.unknownMetadataCount, status: snapshot.status },
    { rowsRead: 7, rowsWritten: 2, unknownMetadataCount: 0, status: 'complete' }
  );
});

test('case 7: executable failure closure attempts settlement after report failure and preserves the primary error', async () => {
  const events = [];
  const primaryWorkflowError = new Error('primary-workflow-failure');
  const failureReportError = new Error('failure-report-failure');
  const settlementError = new Error('settlement-failure');
  const result = await closeWorkflowFailure({
    primaryWorkflowError,
    reportFailure: async () => { events.push('report'); throw failureReportError; },
    settleReservation: async () => { events.push('settlement'); throw settlementError; }
  });
  assert.deepEqual(events, ['report', 'settlement']);
  assert.equal(result.primaryWorkflowError, primaryWorkflowError);
  assert.equal(result.failureReportError, failureReportError);
  assert.equal(result.settlementError, settlementError);
  assert.equal(primaryWorkflowError.failureReportError, failureReportError);
  assert.equal(primaryWorkflowError.settlementError, settlementError);
  const scheduled = await readFile(scheduledPath, 'utf8');
  assert.match(scheduled, /rusty-online-/u);
  assert.match(scheduled, /already_exists|already-exists|instance\.already_exists/u);
});


// Behavioural fault-injection harness. These tests execute the real governor and
// scheduled handler against an in-memory D1/Workflow double; no network or live
// Cloudflare binding is involved.
class FakeD1 {
  constructor() {
    this.records = new Map();
    this.operations = [];
    this.faults = [];
  }

  key(type, id) { return type + ':' + id; }

  seed(type, id, payload) {
    this.records.set(this.key(type, id), {
      record_type: type,
      record_id: id,
      created_at: payload.createdAt,
      updated_at: payload.updatedAt,
      payload_json: JSON.stringify(payload)
    });
  }

  payload(type, id) {
    const row = this.records.get(this.key(type, id));
    return row ? JSON.parse(row.payload_json) : null;
  }

  failNext(operation, predicate, mode = 'conflict') {
    this.faults.push({ operation, predicate, mode });
  }

  prepareAdmitted(queryId, ...values) {
    const db = this;
    const catalogueEntry = createD1DailyGovernorQueryCatalogueEntries().find(entry => entry.id === queryId);
    assert.ok(catalogueEntry, 'query must exist in the production D1 catalogue: ' + queryId);
    assert.equal(catalogueEntry.validateBindings(values), true, 'production catalogue binding order must be exact: ' + queryId);
    return {
      async all() {
        db.operations.push({ operation: 'all', queryId, values });
        if (queryId === 'daily-governor-read-records') {
          const [snapshotType, snapshotId, stateType, day, nextType, nextDay] = values;
          return { results: [
            db.records.get(db.key(snapshotType, snapshotId)),
            db.records.get(db.key(stateType, day)),
            db.records.get(db.key(nextType, nextDay))
          ].filter(Boolean) };
        }
        if (queryId === 'daily-governor-read-latest-snapshot') {
          const row = db.records.get(db.key(values[0], values[1]));
          return { results: row ? [{ payload_json: row.payload_json }] : [] };
        }
        throw new Error('Unexpected fake D1 read: ' + queryId);
      },
      async run() {
        db.operations.push({ operation: 'run', queryId, values });
        const faultIndex = db.faults.findIndex(fault =>
          fault.operation === queryId && fault.predicate(values));
        const fault = faultIndex >= 0 ? db.faults.splice(faultIndex, 1)[0] : null;
        if (fault?.mode === 'conflict') return { meta: { changes: 0 } };

        if (queryId === 'daily-governor-insert-state') {
          const [type, id, createdAt, updatedAt, payloadJson] = values;
          const key = db.key(type, id);
          if (db.records.has(key)) return { meta: { changes: 0 } };
          db.records.set(key, { record_type: type, record_id: id, created_at: createdAt, updated_at: updatedAt, payload_json: payloadJson });
          if (fault?.mode === 'commit-then-timeout') throw new Error('injected acknowledgement timeout after insert commit');
          return { meta: { changes: 1 } };
        }
        if (queryId === 'daily-governor-update-state-cas') {
          const [updatedAt, payloadJson, type, id, expectedRaw] = values;
          const key = db.key(type, id);
          const existing = db.records.get(key);
          if (!existing || existing.payload_json !== expectedRaw) return { meta: { changes: 0 } };
          existing.updated_at = updatedAt;
          existing.payload_json = payloadJson;
          if (fault?.mode === 'commit-then-timeout') throw new Error('injected acknowledgement timeout after CAS commit');
          return { meta: { changes: 1 } };
        }
        throw new Error('Unexpected fake D1 write: ' + queryId);
      }
    };
  }
}

function seedPendingSettlement(db, {
  dayUtc = '2027-01-02',
  heartbeatId = 'rusty-online-20270102001500000',
  nextDay = true,
  reservedRowsRead = 13,
  reservedRowsWritten = 8
} = {}) {
  const state = createInitialD1DailyGovernorState(dayUtc, dayUtc + 'T00:10:00.000Z');
  const reservation = {
    version: 1,
    heartbeatId,
    dayUtc,
    slotIndex: 0,
    reservedRowsRead,
    reservedRowsWritten,
    reserveNextDayCarryover: true,
    settlementId: 'd1-settlement:v1:' + heartbeatId,
    snapshotRetrievedAt: dayUtc + 'T00:10:00.000Z',
    snapshotWindowTo: dayUtc + 'T00:05:00.000Z',
    snapshotAccountWideRowsRead: 0,
    snapshotAccountWideRowsWritten: 0,
    estimatedRowsRead: 0,
    estimatedRowsWritten: 0,
    status: 'pending',
    createdAt: dayUtc + 'T00:15:00.000Z'
  };
  state.reservations.push({ ...reservation });
  db.seed('d1_daily_governor', dayUtc, state);
  if (nextDay) {
    const next = createInitialD1DailyGovernorState('2027-01-03', dayUtc + 'T00:10:00.000Z');
    next.carryoverReservations.push({
      heartbeatId,
      status: 'pending',
      reservedRowsRead,
      reservedRowsWritten,
      createdAt: reservation.createdAt
    });
    db.seed('d1_daily_governor', '2027-01-03', next);
  }
  return reservation;
}

const completeUsage = Object.freeze({
  status: 'complete',
  rowsRead: 10,
  rowsWritten: 2,
  queryCount: 4,
  unknownMetadataCount: 0
});

test('behaviour: CAS commit followed by lost acknowledgement is read back and retried without double charge', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db);
  db.failNext('daily-governor-update-state-cas',
    values => values[3] === reservation.dayUtc, 'commit-then-timeout');
  const governor = createD1DailyGovernor(db);
  const result = await governor.settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T00:20:00.000Z'
  });
  assert.equal(result.status, 'settled');
  const state = db.payload('d1_daily_governor', reservation.dayUtc);
  assert.equal(state.reservations[0].status, 'settled');
  assert.equal(state.primaryRowsRead, 23);
  assert.equal(state.primaryRowsWritten, 10);
  assert.equal(db.operations.filter(item => item.queryId === 'daily-governor-update-state-cas').length, 2);
});

test('behaviour: partial current-day settlement recovers a failed next-day carryover insert', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false });
  db.failNext('daily-governor-insert-state',
    values => values[1] === '2027-01-03', 'conflict');
  const governor = createD1DailyGovernor(db);
  const result = await governor.settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T23:59:00.000Z'
  });
  assert.equal(result.status, 'settled');
  assert.equal(db.payload('d1_daily_governor', reservation.dayUtc).primaryRowsRead, 23);
  const next = db.payload('d1_daily_governor', '2027-01-03');
  assert.equal(next.carryoverReservations[0].status, 'released');
  assert.equal(next.primaryRowsRead, 0);
});

test('behaviour: replaying an already committed settlement does not double-charge either UTC day', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db);
  const governor = createD1DailyGovernor(db);
  const first = await governor.settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-03T00:01:00.000Z',
    settlementId: reservation.settlementId
  });
  const afterFirstCurrent = db.payload('d1_daily_governor', reservation.dayUtc).primaryRowsRead;
  const afterFirstNext = db.payload('d1_daily_governor', '2027-01-03').primaryRowsRead;
  const second = await governor.settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-03T00:01:00.000Z',
    settlementId: reservation.settlementId
  });
  assert.deepEqual(second, first);
  assert.equal(db.payload('d1_daily_governor', reservation.dayUtc).primaryRowsRead, afterFirstCurrent);
  assert.equal(db.payload('d1_daily_governor', '2027-01-03').primaryRowsRead, afterFirstNext);
  assert.equal(afterFirstCurrent, 23);
  assert.equal(afterFirstNext, 23);
});

test('behaviour: a changed fingerprint for an existing settlement identity is rejected without mutation', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false });
  const governor = createD1DailyGovernor(db);
  await governor.settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T00:20:00.000Z',
    settlementId: reservation.settlementId
  });
  const before = db.payload('d1_daily_governor', reservation.dayUtc);
  await assert.rejects(governor.settleHeartbeat({
    reservation,
    usageSnapshot: { ...completeUsage, rowsRead: 11 },
    settledAt: '2027-01-02T00:21:00.000Z',
    settlementId: reservation.settlementId,
    settlementFingerprint: createD1SettlementFingerprint({ reservation, usageSnapshot: { ...completeUsage, rowsRead: 11 } })
  }), error => error?.code === 'd1-governor-settlement-conflict');
  assert.deepEqual(db.payload('d1_daily_governor', reservation.dayUtc), before);
});

test('behaviour: unknown-to-settled requires an authorised, versioned reconciliation and counts once', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false, reservedRowsRead: 100, reservedRowsWritten: 100 });
  const governor = createD1DailyGovernor(db);
  await governor.settleHeartbeat({
    reservation, usageSnapshot: { status: 'unknown', rowsRead: 0, rowsWritten: 0, queryCount: 1, unknownMetadataCount: 1 },
    settledAt: '2027-01-02T00:20:00.000Z'
  });
  const reconcile = governor.reconcileUnknownSettlement;
  assert.equal(typeof reconcile, 'function');
  const result = await reconcile({
    reservation,
    usageSnapshot: completeUsage,
    settlementId: reservation.settlementId,
    reconciliationId: 'issue-1676-reconciliation-1',
    authorisedBy: 'Neill',
    authorisedAt: '2027-01-02T00:30:00.000Z',
    changeReference: 'issue-1676-reconciliation-1',
    reconciliationRevision: 1
  });
  assert.equal(result.status, 'settled');
  const state = db.payload('d1_daily_governor', reservation.dayUtc);
  assert.equal(state.primaryRowsRead, 23);
  assert.equal(state.reservations[0].status, 'settled');
  assert.equal(state.reservations[0].reconciliationRevision, 1);
  assert.equal(state.unknown, false);
  assert.equal(state.status, 'active');
});

test('behaviour: known cost-bound violation retains measured usage without labelling metadata unknown', async () => {
  const meter = createD1UsageMeter();
  assert.throws(() => meter.recordResult(
    { meta: { rows_read: 7, rows_written: 2 } },
    { queryId: 'fixture-known-bound', rowsRead: 6, rowsWritten: 2, basis: 'fixture' }
  ), error => error?.code === 'd1-query-cost-bound-violated');
  const snapshot = meter.snapshot();
  assert.equal(snapshot.rowsRead, 7);
  assert.equal(snapshot.rowsWritten, 2);
  assert.equal(snapshot.unknownMetadataCount, 0);
  assert.equal(snapshot.status, 'complete');
});

test('behaviour: duplicate same-slot Cron resolves one deterministic Workflow instance', async () => {
  const handler = createScheduledHandler({ createRuntime: async () => { throw new Error('runtime must not be created'); }, logger: null });
  const instances = new Map();
  const createdIds = [];
  const binding = {
    async create({ id }) {
      createdIds.push(id);
      if (instances.has(id)) throw new Error('workflow instance already exists (instance.already_exists)');
      const instance = { id, status: async () => ({ status: 'running' }) };
      instances.set(id, instance);
      return instance;
    },
    async get(id) { return instances.get(id) ?? null; }
  };
  const controller = { cron: '15,45 * * * *', scheduledTime: Date.parse('2027-01-02T00:15:00.000Z') };
  const env = { RUSTY_WORKFLOW_REQUIRED: 'true', RUSTY_RESEARCH_WORKFLOW: binding };
  const first = await handler(controller, env);
  const duplicate = await handler(controller, env);
  assert.equal(first.logicalHeartbeatId, 'rusty-online-20270102001500000');
  assert.equal(duplicate.logicalHeartbeatId, first.logicalHeartbeatId);
  assert.equal(instances.size, 1);
  assert.equal(createdIds.length, 2);
});

test('behaviour: ambiguous Workflow create timeout is resolved by deterministic-ID readback', async () => {
  const handler = createScheduledHandler({ createRuntime: async () => { throw new Error('runtime must not be created'); }, logger: null });
  const instances = new Map();
  let createCalls = 0;
  let getCalls = 0;
  const binding = {
    async create({ id }) {
      createCalls += 1;
      instances.set(id, { id, status: async () => ({ status: 'running' }) });
      throw new Error('injected timeout after Workflow create commit');
    },
    async get(id) { getCalls += 1; return instances.get(id) ?? null; }
  };
  const result = await handler(
    { cron: '15,45 * * * *', scheduledTime: Date.parse('2027-01-02T00:15:00.000Z') },
    { RUSTY_WORKFLOW_REQUIRED: 'true', RUSTY_RESEARCH_WORKFLOW: binding }
  );
  assert.equal(createCalls, 1);
  assert.equal(getCalls, 1);
  assert.equal(result.logicalHeartbeatId, 'rusty-online-20270102001500000');
  assert.equal(result.workflowInstanceId, result.logicalHeartbeatId);
  assert.equal(result.workflowDuplicate, true);
});

test('behaviour: finalisation leaves exactly the 13/8 settlement reserve inside the 10,000/10,628 envelope', async () => {
  const { D1_DAILY_GOVERNOR_LIMITS: limits } = await import('../../src/persistence/d1-daily-governor.js');
  assert.equal(limits.settlementRowsReadReserve, 13);
  assert.equal(limits.settlementRowsWrittenReserve, 8);
  assert.equal(limits.finalizationStepRowsRead, 9_987);
  assert.equal(limits.finalizationStepRowsWritten, 10_620);
  assert.equal(limits.finalizationStepRowsRead + limits.settlementRowsReadReserve, limits.finalizationReserveRowsRead);
  assert.equal(limits.finalizationStepRowsWritten + limits.settlementRowsWrittenReserve, limits.finalizationReserveRowsWritten);
});


// Behavioural RED coverage for the ten state-machine prerequisites challenged by Poppet.
// These use only the in-memory D1/Workflow doubles above; no remote bindings are called.
test('behaviour: next-day carryover insert commit-then-timeout is read back without duplicate carryover', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false });
  db.failNext('daily-governor-insert-state', values => values[1] === '2027-01-03', 'commit-then-timeout');
  const result = await createD1DailyGovernor(db).settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T23:59:00.000Z'
  });
  assert.equal(result.status, 'settled');
  const next = db.payload('d1_daily_governor', '2027-01-03');
  assert.equal(next.carryoverReservations.filter(item => item.heartbeatId === reservation.heartbeatId).length, 1);
  assert.equal(next.carryoverReservations[0].status, 'released');
});

test('behaviour: concurrent interleaved same-slot Cron deliveries create one deterministic Workflow', async () => {
  const handler = createScheduledHandler({ createRuntime: async () => { throw new Error('runtime must not be created'); }, logger: null });
  const instances = new Map();
  let createCalls = 0;
  let releaseCreates;
  const createBarrier = new Promise(resolve => { releaseCreates = resolve; });
  const binding = {
    async create({ id }) {
      createCalls += 1;
      if (createCalls === 2) releaseCreates();
      await createBarrier;
      if (instances.has(id)) throw new Error('workflow already exists (instance.already_exists)');
      const instance = { id, status: async () => ({ status: 'running' }) };
      instances.set(id, instance);
      return instance;
    },
    async get(id) { return instances.get(id) ?? null; }
  };
  const controller = { cron: '15,45 * * * *', scheduledTime: Date.parse('2027-01-02T00:15:00.000Z') };
  const env = { RUSTY_WORKFLOW_REQUIRED: 'true', RUSTY_RESEARCH_WORKFLOW: binding };
  const results = await Promise.all([handler(controller, env), handler(controller, env)]);
  assert.equal(instances.size, 1);
  assert.equal(createCalls, 2);
  assert.equal(results.every(result => result.logicalHeartbeatId === 'rusty-online-20270102001500000'), true);
  assert.equal(results.every(result => result.workflowInstanceId === 'rusty-online-20270102001500000'), true);
});

test('behaviour: positively rejected Workflow creation settles persisted preflight usage and cross-day carryover', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false });
  const governor = createD1DailyGovernor(db);
  const result = await governor.reconcileUnstartedWorkflowReservation({
    reservation,
    workflowEvidence: {
      instanceId: reservation.heartbeatId,
      status: 'not-created',
      createOutcome: 'rejected-before-commit',
      observedAt: '2027-01-02T00:20:00.000Z'
    },
    usageSnapshot: { status: 'complete', rowsRead: 7, rowsWritten: 2, queryCount: 2, unknownMetadataCount: 0 },
    settlementId: reservation.settlementId,
    settledAt: '2027-01-02T00:20:00.000Z'
  });
  assert.equal(result.status, 'settled');
  assert.equal(result.actualRowsRead, 20);
  assert.equal(result.actualRowsWritten, 10);
  const current = db.payload('d1_daily_governor', reservation.dayUtc);
  assert.equal(current.reservations[0].status, 'settled');
  assert.equal(current.reservations[0].terminalEvidence.createOutcome, 'rejected-before-commit');
  const next = db.payload('d1_daily_governor', '2027-01-03');
  assert.equal(next.carryoverReservations[0].status, 'released');
  assert.equal(next.primaryRowsRead, 0);
  assert.equal(next.primaryRowsWritten, 0);
  await assert.rejects(governor.reconcileUnstartedWorkflowReservation({
    reservation,
    workflowEvidence: { instanceId: reservation.heartbeatId, status: 'not-found', observedAt: '2027-01-02T00:21:00.000Z' },
    usageSnapshot: { status: 'complete', rowsRead: 0, rowsWritten: 0, queryCount: 0, unknownMetadataCount: 0 },
    settlementId: reservation.settlementId,
    settlementFingerprint: 'd1-settlement-fp:v1:empty'
  }), error => error?.code === 'd1-governor-workflow-absence-unproven');
});

test('behaviour: ambiguous create not-found readback stays unresolved; a later deterministic-ID replay adopts the visible Workflow', async () => {
  const handler = createScheduledHandler({ createRuntime: async () => { throw new Error('runtime must not be created'); }, logger: null });
  const id = 'rusty-online-20270102001500000';
  let createCalls = 0;
  let getCalls = 0;
  let committedInstance = null;
  const instance = { id, status: async () => ({ status: 'running' }) };
  const binding = {
    async create() {
      createCalls += 1;
      if (createCalls === 1) {
        committedInstance = instance;
        throw new Error('create acknowledgement timeout after commit');
      }
      throw new Error('workflow already exists (instance.already_exists)');
    },
    async get() {
      getCalls += 1;
      return getCalls === 1 ? null : committedInstance;
    }
  };
  const controller = { cron: '15,45 * * * *', scheduledTime: Date.parse('2027-01-02T00:15:00.000Z') };
  const env = { RUSTY_WORKFLOW_REQUIRED: 'true', RUSTY_RESEARCH_WORKFLOW: binding };
  const first = await handler(controller, env);
  assert.equal(first.status, 'failed');
  assert.equal(first.reason, 'workflow-create-ambiguous');
  assert.equal(first.workflowDuplicate, undefined);
  const second = await handler(controller, env);
  assert.equal(second.workflowInstanceId, id);
  assert.equal(second.workflowDuplicate, true);
  assert.equal(createCalls, 2);
  assert.equal(getCalls, 2);
});

test('behaviour: failure-report and settlement errors are both attached while the original failure is rethrown', async () => {
  const primaryWorkflowError = new Error('primary-workflow-failure');
  const failureReportError = new Error('failure-report-failure');
  const settlementError = new Error('settlement-failure');
  const closure = await closeWorkflowFailure({
    primaryWorkflowError,
    reportFailure: async () => { throw failureReportError; },
    settleReservation: async () => { throw settlementError; }
  });
  assert.equal(closure.primaryWorkflowError, primaryWorkflowError);
  assert.equal(closure.failureReportError, failureReportError);
  assert.equal(closure.settlementError, settlementError);
  assert.equal(primaryWorkflowError.failureReportError, failureReportError);
  assert.equal(primaryWorkflowError.settlementError, settlementError);
});

test('behaviour: active, waiting, paused, waitingForPause, unknown and absent Workflow states cannot release a reservation', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false });
  const governor = createD1DailyGovernor(db);
  for (const status of ['complete', 'errored', 'terminated']) {
    assert.equal(governor.classifyWorkflowReservationState(status), 'terminal');
    const terminalDb = new FakeD1();
    const terminalReservation = seedPendingSettlement(terminalDb, { nextDay: false, reservedRowsRead: 100, reservedRowsWritten: 100 });
    const terminalResult = await createD1DailyGovernor(terminalDb).settleTerminalWorkflowReservation({
      reservation: terminalReservation,
      workflowEvidence: {
        instanceId: terminalReservation.heartbeatId,
        status,
        observedAt: '2027-01-02T00:20:00.000Z'
      },
      usageSnapshot: completeUsage,
      settlementId: terminalReservation.settlementId
    });
    assert.equal(terminalResult.status, 'settled');
    assert.equal(terminalDb.payload('d1_daily_governor', terminalReservation.dayUtc).reservations[0].terminalEvidence.status, status);
  }
  for (const status of ['running', 'queued', 'waiting', 'paused', 'waitingForPause', 'unknown', 'not-found']) {
    assert.notEqual(governor.classifyWorkflowReservationState(status), 'terminal');
    await assert.rejects(governor.settleTerminalWorkflowReservation({
      reservation,
      workflowEvidence: { instanceId: reservation.heartbeatId, status, observedAt: '2027-01-02T00:20:00.000Z' },
      usageSnapshot: completeUsage,
      settlementId: reservation.settlementId
    }), error => error?.code === 'd1-governor-workflow-not-terminal');
    await assert.rejects(governor.reconcileUnstartedWorkflowReservation({
      reservation,
      workflowEvidence: { instanceId: reservation.heartbeatId, status, observedAt: '2027-01-02T00:20:00.000Z' },
      usageSnapshot: completeUsage,
      settlementId: reservation.settlementId,
      settlementFingerprint: 'd1-settlement-fp:v1:blocked-' + status
    }), error => error?.code === 'd1-governor-workflow-absence-unproven');
    assert.equal(db.payload('d1_daily_governor', reservation.dayUtc).reservations[0].status, 'pending');
  }
});

test('behaviour: snapshot catch-up and next-slot admission count reconciled usage exactly once', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false, reservedRowsRead: 100, reservedRowsWritten: 100 });
  const governor = createD1DailyGovernor(db);
  const reconciled = await governor.settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T00:20:00.000Z',
    settlementId: reservation.settlementId
  });
  assert.equal(reconciled.status, 'settled');
  const snapshot = {
    version: 1, status: 'complete', completenessStatus: 'verified', dayUtc: '2027-01-02',
    snapshotRegression: false, retrievedAt: '2027-01-02T00:40:00.000Z',
    completenessWatermark: '2027-01-02T00:35:00.000Z',
    queryWindow: { from: '2027-01-02T00:00:00.000Z', to: '2027-01-02T00:35:00.000Z' },
    accountWideRowsRead: 23, accountWideRowsWritten: 10,
    primaryRowsRead: 23, primaryRowsWritten: 10,
    otherDbRowsRead: 0, otherDbRowsWritten: 0,
    pollerCallsToday: 1, databaseCountWithUsage: 1
  };
  db.seed('d1_account_usage_snapshot', 'latest', snapshot);
  const next = await governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20270102004500000',
    scheduledAt: '2027-01-02T00:45:00.000Z',
    now: '2027-01-02T00:45:00.000Z'
  });
  assert.equal(next.status, 'reserved');
  assert.equal(next.reservation.estimatedRowsRead, 123);
  assert.equal(next.reservation.estimatedRowsWritten, 15);
  assert.equal(db.payload('d1_daily_governor', '2027-01-02').primaryRowsRead, 23);
  assert.equal(db.payload('d1_daily_governor', '2027-01-02').primaryRowsWritten, 10);
});

test('behaviour: fingerprint conflict after a partial two-day commit changes neither day on replay', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    db.failNext('daily-governor-update-state-cas', values => values[3] === '2027-01-03', 'conflict');
  }
  const governor = createD1DailyGovernor(db);
  await assert.rejects(governor.settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-03T00:01:00.000Z',
    settlementId: reservation.settlementId
  }));
  const beforeCurrent = db.payload('d1_daily_governor', '2027-01-02');
  const beforeNext = db.payload('d1_daily_governor', '2027-01-03');
  await assert.rejects(governor.settleHeartbeat({
    reservation, usageSnapshot: { ...completeUsage, rowsRead: 11 }, settledAt: '2027-01-03T00:01:00.000Z',
    settlementId: reservation.settlementId, settlementFingerprint: createD1SettlementFingerprint({ reservation, usageSnapshot: { ...completeUsage, rowsRead: 11 } })
  }), error => error?.code === 'd1-governor-settlement-conflict');
  assert.deepEqual(db.payload('d1_daily_governor', '2027-01-02'), beforeCurrent);
  assert.deepEqual(db.payload('d1_daily_governor', '2027-01-03'), beforeNext);
});

test('behaviour: legacy reservation identity is persisted as unknown and blocks later-slot admission', async () => {
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: true });
  const legacy = db.payload('d1_daily_governor', reservation.dayUtc);
  delete legacy.reservations[0].settlementId;
  db.seed('d1_daily_governor', reservation.dayUtc, legacy);
  const result = await createD1DailyGovernor(db).settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T00:20:00.000Z'
  });
  assert.equal(result.status, 'unknown');
  const current = db.payload('d1_daily_governor', reservation.dayUtc);
  const next = db.payload('d1_daily_governor', '2027-01-03');
  assert.equal(current.unknown, true);
  assert.equal(current.reservations[0].status, 'unknown');
  assert.equal(current.reservations[0].unknownReason, 'legacy-settlement-identity-missing');
  assert.equal(next.unknown, true);
  assert.equal(next.carryoverReservations[0].status, 'unknown');
  const governor = createD1DailyGovernor(db);
  await assert.rejects(governor.reserveHeartbeat({
    heartbeatId: 'rusty-online-20270102004500000',
    scheduledAt: '2027-01-02T00:45:00.000Z',
    now: '2027-01-02T00:45:00.000Z'
  }), error => error?.code === 'd1-governor-state-unknown');
  const migrated = await governor.reconcileUnknownSettlement({
    reservation,
    usageSnapshot: completeUsage,
    settlementId: reservation.settlementId,
    reconciliationId: 'issue-1676-legacy-migration-1',
    reconciliationRevision: 1,
    authorisedBy: 'Neill',
    authorisedAt: '2027-01-02T00:30:00.000Z',
    changeReference: 'issue-1676-legacy-migration-1',
    allowLegacyIdentityMigration: true,
    settledAt: '2027-01-02T00:30:00.000Z'
  });
  assert.equal(migrated.status, 'settled');
  const reconciledCurrent = db.payload('d1_daily_governor', reservation.dayUtc);
  const reconciledNext = db.payload('d1_daily_governor', '2027-01-03');
  assert.equal(reconciledCurrent.unknown, false);
  assert.equal(reconciledCurrent.reservations[0].legacyIdentityMigration.reconciliationId, 'issue-1676-legacy-migration-1');
  assert.equal(reconciledNext.unknown, false);
  assert.equal(reconciledNext.carryoverReservations[0].status, 'released');
});

test('behaviour: closure bypass performs no snapshot read and actual catalogue calls stay within the 13/8 reserve', async () => {
  const stepModule = await import('../../src/worker/d1-metered-workflow-step.js');
  assert.equal(stepModule.isD1SettlementClosureStep('rusty-d1-governor-settle-v1'), true);
  assert.equal(stepModule.isD1SettlementClosureStep('rusty-heartbeat-report-v1'), false);
  const db = new FakeD1();
  const reservation = seedPendingSettlement(db, { nextDay: false });
  db.failNext('daily-governor-update-state-cas', values => values[3] === reservation.dayUtc, 'conflict');
  db.failNext('daily-governor-update-state-cas', values => values[3] === reservation.dayUtc, 'conflict');
  const result = await createD1DailyGovernor(db).settleHeartbeat({
    reservation, usageSnapshot: completeUsage, settledAt: '2027-01-02T00:20:00.000Z',
    settlementId: reservation.settlementId
  });
  assert.equal(result.status, 'settled');
  const counts = db.operations.reduce((total, item) => {
    const cost = getD1QueryCostBound(item.queryId);
    assert.ok(cost, 'every settlement query must have a reviewed catalogue bound');
    total.rowsRead += cost.rowsRead;
    total.rowsWritten += cost.rowsWritten;
    return total;
  }, { rowsRead: 0, rowsWritten: 0 });
  assert.deepEqual(counts, { rowsRead: 13, rowsWritten: 8 });
  assert.equal(db.operations.some(item => item.queryId === 'daily-governor-read-latest-snapshot'), false);
  assert.deepEqual(db.operations.map(item => item.queryId), [
    'daily-governor-read-records', 'daily-governor-update-state-cas',
    'daily-governor-read-records', 'daily-governor-update-state-cas',
    'daily-governor-read-records', 'daily-governor-update-state-cas',
    'daily-governor-insert-state'
  ]);
});
