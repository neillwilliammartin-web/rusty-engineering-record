import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateD1FreeReserve } from '../../scripts/verify-rusty-d1-free-reserve.mjs';

const since = '2026-12-18T00:00:00Z';
const until = '2026-12-18T00:10:00Z';
const required = [
  'f0761149-f919-4995-9636-4a679c22bcda',
  'beef045c-1d5a-416d-b76b-0468a1065167',
  'a36759d9-e4ec-4fd2-b564-a40ee51e6dcb',
  '7d3e71bd-77c5-4840-9e72-f38686a900b6',
  '01038e90-c6ad-45eb-bc08-f59260d156c4'
];
const databaseList = {
  success: true,
  result: [
    { uuid: required[0], name: 'rusty-release-restore-scratch-20261210', file_size: 100 },
    { uuid: required[1], name: 'rusty-isolated-clean-test-20261210', file_size: 100 },
    { uuid: required[2], name: 'rustybollocks-live-candidate-test', file_size: 100 },
    { uuid: required[3], name: 'rusty-balls-v1-live', file_size: 100 },
    { uuid: required[4], name: 'rusty-balls-v1-final-test', file_size: 100 },
    { uuid: 'another-db', name: 'other', file_size: 100 }
  ],
  result_info: { total_count: 6 }
};
const usage = rows => ({
  success: true,
  result: rows,
  result_info: {
    count: rows.length,
    query_window: { from: since, to: until },
    completeness_watermark: until
  }
});

test('an omitted required database means zero only after the account list proves it exists', () => {
  const result = evaluateD1FreeReserve({
    databaseList,
    usage: usage([{ database_id: 'another-db', rows_read: 12, rows_written: 3, queries: 2 }]),
    since,
    until
  });
  assert.deepEqual(result.accountWideTotals, { rows_read: 12, rows_written: 3 });
  assert.equal(result.requiredDatabaseUsage[0].omittedByInsights, true);
  assert.equal(result.requiredDatabaseUsage[0].rowsRead, 0);
  assert.equal(result.requiredDatabaseUsage[1].rowsWritten, 0);
});

test('all returned usage rows are counted, including deleted or no-longer-listed databases', () => {
  const result = evaluateD1FreeReserve({
    databaseList,
    usage: usage([{ database_id: 'deleted-db', rows_read: 50, rows_written: 4, queries: 8 }]),
    since,
    until
  });
  assert.deepEqual(result.accountWideTotals, { rows_read: 50, rows_written: 4 });
});

test('a required Rusty database absent from the complete account database list fails closed', () => {
  const completeButMissingRustyDatabase = {
    ...databaseList,
    result: [
      { uuid: 'replacement-db', name: 'replacement', file_size: 100 },
      ...databaseList.result.slice(1)
    ]
  };
  assert.equal(completeButMissingRustyDatabase.result.length, databaseList.result_info.total_count);
  assert.throws(() => evaluateD1FreeReserve({
    databaseList: completeButMissingRustyDatabase,
    usage: usage([]), since, until
  }), /does not contain required Rusty database/);
});

test('an incomplete database list fails closed', () => {
  assert.throws(() => evaluateD1FreeReserve({
    databaseList: { ...databaseList, result_info: { total_count: 99 } },
    usage: usage([]), since, until
  }), /database list is incomplete/);
});

test('a mismatched usage window fails closed', () => {
  const bad = usage([]);
  bad.result_info.query_window.from = '2026-12-17T00:00:00Z';
  assert.throws(() => evaluateD1FreeReserve({ databaseList, usage: bad, since, until }), /does not match/);
});

test('a possibly truncated D1 Insights result fails closed', () => {
  const rows = Array.from({ length: 1000 }, (_, i) => ({
    database_id: `db-${i}`, rows_read: 0, rows_written: 0, queries: 0
  }));
  assert.throws(() => evaluateD1FreeReserve({
    databaseList, usage: usage(rows), since, until
  }), /may have been truncated/);
});

test('crossing the protected daily row-read reserve fails closed', () => {
  assert.throws(() => evaluateD1FreeReserve({
    databaseList,
    usage: usage([{ database_id: required[0], rows_read: 3_750_000, rows_written: 1 }]),
    since,
    until
  }), /reserve would be breached/);
});

test('crossing the protected daily row-write reserve fails closed', () => {
  assert.throws(() => evaluateD1FreeReserve({
    databaseList,
    usage: usage([{ database_id: required[0], rows_read: 1, rows_written: 75_000 }]),
    since,
    until
  }), /reserve would be breached/);
});

test('invalid usage counters fail closed rather than being treated as zero', () => {
  assert.throws(() => evaluateD1FreeReserve({
    databaseList,
    usage: usage([{ database_id: required[0], rows_read: 'unknown', rows_written: 0 }]),
    since,
    until
  }), /invalid rows read/);
});
