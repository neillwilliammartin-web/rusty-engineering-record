import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateD1AccountUsage } from '../../scripts/reconcile-rusty-d1-account-usage.mjs';

test('account usage aggregation includes every database and separates only the Rusty live database', () => {
  const result = aggregateD1AccountUsage([
    { database_id: '7d3e71bd-77c5-4840-9e72-f38686a900b6', rows_read: 1000, rows_written: 50 },
    { database_id: 'barry-db', rows_read: 7, rows_written: 2 },
    { database_id: 'ai-factory-db', rows_read: 3, rows_written: 1 }
  ]);
  assert.deepEqual(result, {
    accountWideRowsRead: 1010,
    accountWideRowsWritten: 53,
    primaryRowsRead: 1000,
    primaryRowsWritten: 50,
    otherDbRowsRead: 10,
    otherDbRowsWritten: 3,
    databaseCountWithUsage: 3
  });
});

test('account usage aggregation rejects missing IDs, malformed counters and potentially truncated results', () => {
  assert.throws(() => aggregateD1AccountUsage([{ rows_read: 1, rows_written: 1 }]));
  assert.throws(() => aggregateD1AccountUsage([{ database_id: 'db', rows_read: -1, rows_written: 0 }]));
  assert.throws(() => aggregateD1AccountUsage(Array.from({ length: 1000 }, (_, i) => ({
    database_id: 'db-' + i, rows_read: 0, rows_written: 0
  }))));
});
