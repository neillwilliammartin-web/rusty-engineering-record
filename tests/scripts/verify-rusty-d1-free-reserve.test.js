import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateD1FreeReserve,
  KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES,
  verifyHistoricalWorkflowInstance
} from '../../scripts/verify-rusty-d1-free-reserve.mjs';

const requiredDatabaseIds = ['rusty-live-db', 'rusty-support-db'];
const since = '2026-12-19T00:00:00.000Z';
const until = '2026-12-20T00:00:00.000Z';

function databaseList(ids = [...requiredDatabaseIds, 'another-account-db']) {
  return {
    success: true,
    result: ids.map((uuid, index) => ({ uuid, file_size: (index + 1) * 1_000 })),
    result_info: { total_count: ids.length }
  };
}

function usage(rows = [
  { database_id: 'rusty-live-db', rows_read: 100, rows_written: 2 },
  { database_id: 'another-account-db', rows_read: 400, rows_written: 8 }
]) {
  return {
    success: true,
    result: rows,
    result_info: {
      query_window: { from: since, to: until },
      count: rows.length
    }
  };
}

function evaluate(overrides = {}) {
  return evaluateD1FreeReserve({
    databaseList: databaseList(),
    usage: usage(),
    since,
    until,
    requiredDatabaseIds,
    ...overrides
  });
}

test('sums every account database and treats an omitted but confirmed Rusty database as zero usage', () => {
  const result = evaluate();
  assert.deepEqual(result.accountWideTotals, { rows_read: 500, rows_written: 10 });
  assert.equal(result.accountDatabaseCount, 3);
  assert.equal(result.accountDatabaseCountReserve, 7);
  assert.equal(result.accountStorageBytes, 6_000);
  assert.equal(result.protectedAccountStorageReserveBytes, 4_999_994_000);
  assert.equal(result.largestDatabaseBytes, 3_000);
  assert.equal(result.protectedDatabaseStorageReserveBytes, 499_997_000);
  assert.equal(result.databasesWithUsage, 2);
  assert.deepEqual(result.requiredDatabaseUsage, [
    { databaseId: 'rusty-live-db', rowsRead: 100, rowsWritten: 2, omittedByInsights: false },
    { databaseId: 'rusty-support-db', rowsRead: 0, rowsWritten: 0, omittedByInsights: true }
  ]);
  assert.equal(result.protectedReadReserve, 1_250_000);
  assert.equal(result.protectedWriteReserve, 25_000);
});

test('refuses an unsuccessful or incomplete account database list', () => {
  assert.throws(() => evaluate({
    databaseList: { ...databaseList(), success: false }
  }), /complete D1 database list/);
  assert.throws(() => evaluate({
    databaseList: {
      ...databaseList(),
      result_info: { total_count: 4 }
    }
  }), /database list is incomplete/);
});

test('does not treat a required Rusty database as zero when the account list cannot find it', () => {
  assert.throws(() => evaluate({
    databaseList: databaseList(['rusty-live-db', 'another-account-db'])
  }), /does not contain required Rusty database rusty-support-db/);
});

test('refuses unsuccessful usage data, a mismatched time window or an incomplete result count', () => {
  assert.throws(() => evaluate({
    usage: { ...usage(), success: false }
  }), /complete account-wide D1 usage data/);
  assert.throws(() => evaluate({
    usage: {
      ...usage(),
      result_info: { query_window: { from: '2026-12-18T00:00:00.000Z', to: until }, count: 2 }
    }
  }), /does not match today’s allowance check/);
  assert.throws(() => evaluate({
    usage: {
      ...usage(),
      result_info: { query_window: { from: since, to: until }, count: 3 }
    }
  }), /incomplete D1 usage result count/);
});

test('refuses usage results that may have been truncated at the API result ceiling', () => {
  const rows = Array.from({ length: 1_000 }, (_, index) => ({
    database_id: 'account-db-' + index,
    rows_read: 1,
    rows_written: 1
  }));
  assert.throws(() => evaluate({ usage: usage(rows) }), /may have been truncated/);
});

test('fails closed when account-wide reads reach the protected working limit', () => {
  assert.throws(() => evaluate({
    usage: usage([{ database_id: 'rusty-live-db', rows_read: 3_750_000, rows_written: 0 }])
  }), /Protected Free D1 reserve would be breached/);
});

test('fails closed when account-wide writes reach the protected working limit', () => {
  assert.throws(() => evaluate({
    usage: usage([{ database_id: 'rusty-live-db', rows_read: 0, rows_written: 75_000 }])
  }), /Protected Free D1 reserve would be breached/);
});

test('rejects negative or unsafe usage counters rather than silently accepting them', () => {
  assert.throws(() => evaluate({
    usage: usage([{ database_id: 'rusty-live-db', rows_read: -1, rows_written: 0 }])
  }), /invalid rows read value/);
  assert.throws(() => evaluate({
    usage: usage([{ database_id: 'rusty-live-db', rows_read: Number.MAX_SAFE_INTEGER + 1, rows_written: 0 }])
  }), /invalid rows read value/);
});


test('refuses missing or null row counters instead of silently treating them as zero', () => {
  assert.throws(() => evaluate({
    usage: usage([{ database_id: 'rusty-live-db', rows_written: 0 }])
  }), /missing or invalid rows read value/);
  assert.throws(() => evaluate({
    usage: usage([{ database_id: 'rusty-live-db', rows_read: 0 }])
  }), /missing or invalid rows written value/);
  assert.throws(() => evaluate({
    usage: usage([{ database_id: 'rusty-live-db', rows_read: null, rows_written: 0 }])
  }), /missing or invalid rows read value/);
});

test('fails closed when the account database count exceeds the Free-plan cap', () => {
  const ids = [...requiredDatabaseIds, ...Array.from({ length: 9 }, (_, index) => 'other-db-' + index)];
  assert.throws(() => evaluate({ databaseList: databaseList(ids) }), /database count exceeds the Free-plan allowance/);
});

test('fails closed when account-wide D1 storage reaches its protected working limit', () => {
  assert.throws(() => evaluate({
    databaseList: {
      success: true,
      result: [{ uuid: 'rusty-live-db', file_size: 3_750_000_000 }],
      result_info: { total_count: 1 }
    }
  }), /Account-wide D1 storage exceeds the protected Free-plan working reserve/);
});

test('fails closed when an individual database reaches its protected size limit', () => {
  assert.throws(() => evaluate({
    databaseList: {
      success: true,
      result: [{ uuid: 'rusty-live-db', file_size: 375_000_000 }],
      result_info: { total_count: 1 }
    }
  }), /per-database working reserve/);
});

test('fails closed when Cloudflare omits a database file size', () => {
  assert.throws(() => evaluate({
    databaseList: {
      success: true,
      result: [{ uuid: 'rusty-live-db' }],
      result_info: { total_count: 1 }
    }
  }), /invalid database file size/);
});


test('recognises only the two exact 24 December settled-reservation Workflow failures', () => {
  const expectedIds = [
    'rusty-online-20261224134500000',
    'rusty-online-20261224224500000'
  ];
  assert.deepEqual(
    KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES
      .filter(item => expectedIds.includes(item.id))
      .map(item => item.id),
    expectedIds
  );
  assert.equal(KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.length, 7);

  for (const expected of KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.filter(item => expectedIds.includes(item.id))) {
    const instance = {
      params: { heartbeatId: expected.id, scheduledAt: expected.scheduledAt },
      trigger: { source: 'binding' },
      versionId: expected.versionId,
      status: 'errored',
      success: false,
      error: { name: expected.errorName, message: expected.errorMessage },
      step_count: expected.stepCount,
      start: expected.startedAt,
      end: expected.endedAt
    };
    assert.equal(
      verifyHistoricalWorkflowInstance(instance, expected, '2026-12-24T23:35:00.000Z'),
      expected.id
    );
    assert.throws(
      () => verifyHistoricalWorkflowInstance({
        ...instance,
        error: { name: 'Error', message: 'different failure' }
      }, expected, '2026-12-24T23:35:00.000Z'),
      /does not match an exact approved historical incident/
    );
  }
});
