import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTerminalIndexMigrationPreflight } from '../../scripts/verify-rusty-d1-terminal-index-migration-preflight.mjs';

const primaryId = '7d3e71bd-77c5-4840-9e72-f38686a900b6';
const secondaryId = 'beef045c-1d5a-416d-b76b-0468a1065167';
const migration0012 = '0012_research_scan_cursors_and_generations.sql';
const migration0013 = '0013_rusty_terminal_job_updated_index.sql';
const since = '2026-12-31T00:00:00.000Z';
const until = '2026-12-31T03:00:00.000Z';
const recentSince = '2026-12-31T02:45:00.000Z';
const recentUntil = until;

function fixtures() {
  return {
    databaseList: {
      success: true,
      result_info: { total_count: 2 },
      result: [
        { uuid: primaryId, file_size: 158_162_944 },
        { uuid: secondaryId, file_size: 10_000_000 }
      ]
    },
    dailyUsage: {
      success: true,
      result_info: {
        count: 2,
        query_window: { from: since, to: until }
      },
      result: [
        { database_id: primaryId, rows_read: 10_000, rows_written: 1_000 },
        { database_id: secondaryId, rows_read: 0, rows_written: 0 }
      ]
    },
    recentUsage: {
      success: true,
      result_info: {
        count: 1,
        query_window: { from: recentSince, to: recentUntil }
      },
      result: [
        { database_id: primaryId, rows_read: 300, rows_written: 30 }
      ]
    },
    d1Preflight: {
      success: true,
      result: [{
        success: true,
        results: [
          { kind: 'migration', value: migration0012 },
          { kind: 'counts', value: JSON.stringify({ totalRuntimeRows: 1_000, terminalJobs: 100, maxTerminalRecordIdBytes: 40 }) }
        ],
        meta: { rows_read: 1_000, rows_written: 0 }
      }]
    },
    since, until, recentSince, recentUntil
  };
}

function evaluate(overrides = {}) {
  return evaluateTerminalIndexMigrationPreflight({ ...fixtures(), ...overrides });
}

test('migration preflight includes account-wide reserve, reporting tail and index-build estimates', () => {
  const result = evaluate();
  assert.equal(result.migration0012Applied, true);
  assert.equal(result.migration0013NotApplied, true);
  assert.equal(result.totalRuntimeRows, 1_000);
  assert.equal(result.terminalJobs, 100);
  assert.equal(result.estimatedIndexBuildReads, 1_000);
  assert.equal(result.estimatedIndexBuildWrites, 200);
  assert.equal(result.maxTerminalRecordIdBytes, 40);
  assert.equal(result.estimatedIndexBytesPerEntry, 256);
  assert.equal(result.estimatedIndexBytes, 25_600);
  assert.equal(result.completenessStatus, 'unverified-estimate');
  assert.ok(result.projectedRowsRead < result.protectedRowsReadLimit);
  assert.ok(result.projectedRowsWritten < result.protectedRowsWrittenLimit);
});

test('migration preflight refuses to run before migration 0012', () => {
  const data = fixtures();
  data.d1Preflight.result[0].results = data.d1Preflight.result[0].results
    .filter(row => row.kind !== 'migration');
  assert.throws(() => evaluate(data), /migration 0012 must be applied/u);
});

test('migration preflight refuses an already-recorded 0013 migration', () => {
  const data = fixtures();
  data.d1Preflight.result[0].results.push({ kind: 'migration', value: migration0013 });
  assert.throws(() => evaluate(data), /already recorded/u);
});

test('migration preflight refuses incomplete or truncated account usage', () => {
  const data = fixtures();
  data.dailyUsage.result_info.count = 1;
  assert.throws(() => evaluate(data), /incomplete D1 usage result count/u);
});

test('migration preflight reserves the account-wide five-minute usage tail', () => {
  const data = fixtures();
  data.dailyUsage.result[0].rows_read = 3_749_000;
  data.recentUsage.result[0].rows_read = 10_000;
  assert.throws(() => evaluate(data), /projected D1 migration read cost/u);
});

test('migration preflight reserves twice the terminal index entries for writes', () => {
  const data = fixtures();
  data.d1Preflight.result[0].results.find(row => row.kind === 'counts').value =
    JSON.stringify({ totalRuntimeRows: 70_000, terminalJobs: 40_000, maxTerminalRecordIdBytes: 40 });
  assert.throws(() => evaluate(data), /projected D1 migration write cost/u);
});

test('migration preflight rejects a D1 preflight that wrote rows', () => {
  const data = fixtures();
  data.d1Preflight.result[0].meta.rows_written = 1;
  assert.throws(() => evaluate(data), /unexpectedly wrote rows/u);
});


test('migration preflight estimates index bytes from the actual maximum terminal ID length', () => {
  const data = fixtures();
  data.d1Preflight.result[0].results.find(row => row.kind === 'counts').value =
    JSON.stringify({ totalRuntimeRows: 1_000, terminalJobs: 100, maxTerminalRecordIdBytes: 300 });
  const result = evaluate(data);
  assert.equal(result.estimatedIndexBytesPerEntry, 396);
  assert.equal(result.estimatedIndexBytes, 39_600);
});

test('migration preflight refuses an index whose conservative size breaches the database reserve', () => {
  const data = fixtures();
  data.databaseList.result[0].file_size = 374_990_000;
  data.d1Preflight.result[0].results.find(row => row.kind === 'counts').value =
    JSON.stringify({ totalRuntimeRows: 1_000, terminalJobs: 100, maxTerminalRecordIdBytes: 300 });
  assert.throws(() => evaluate(data), /per-database storage reserve/u);
});

test('migration preflight fails closed when the maximum terminal ID length is missing', () => {
  const data = fixtures();
  data.d1Preflight.result[0].results.find(row => row.kind === 'counts').value =
    JSON.stringify({ totalRuntimeRows: 1_000, terminalJobs: 100 });
  assert.throws(() => evaluate(data), /invalid maximum terminal-job record ID byte length/u);
});

test('migration preflight requires a zero maximum ID length when no terminal jobs exist', () => {
  const data = fixtures();
  data.d1Preflight.result[0].results.find(row => row.kind === 'counts').value =
    JSON.stringify({ totalRuntimeRows: 1_000, terminalJobs: 0, maxTerminalRecordIdBytes: 1 });
  assert.throws(() => evaluate(data), /inconsistent with its terminal-job count/u);
});


test('migration preflight refuses a pre-existing terminal index with a different definition', () => {
  const data = fixtures();
  data.d1Preflight.result[0].results.push({
    kind: 'index',
    value: "CREATE INDEX idx_rusty_runtime_terminal_jobs_updated ON rusty_runtime_records(record_id) WHERE record_type = 'job'"
  });
  assert.throws(() => evaluate(data), /unexpected definition/u);
});

test('migration preflight accepts only the exact existing terminal index definition', () => {
  const data = fixtures();
  data.d1Preflight.result[0].results.push({
    kind: 'index',
    value: "CREATE INDEX idx_rusty_runtime_terminal_jobs_updated ON rusty_runtime_records(updated_at DESC, record_id DESC) WHERE record_type = 'job' AND state IN ('held', 'completed', 'failed')"
  });
  assert.doesNotThrow(() => evaluate(data));
});
