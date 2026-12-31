import { readFileSync } from 'node:fs';
import { evaluateD1FreeReserve } from './verify-rusty-d1-free-reserve.mjs';
import { aggregateD1AccountUsage } from './reconcile-rusty-d1-account-usage.mjs';

const PRIMARY_DATABASE_ID = '7d3e71bd-77c5-4840-9e72-f38686a900b6';
const MIGRATION_0012 = '0012_research_scan_cursors_and_generations.sql';
const MIGRATION_0013 = '0013_rusty_terminal_job_updated_index.sql';
const WORKING_READ_LIMIT = 3_750_000;
const WORKING_WRITE_LIMIT = 75_000;
const WORKING_DATABASE_LIMIT_BYTES = 375_000_000;
const WORKING_ACCOUNT_LIMIT_BYTES = 3_750_000_000;
const EXPECTED_TERMINAL_INDEX_SQL = "CREATE INDEX idx_rusty_runtime_terminal_jobs_updated ON rusty_runtime_records(updated_at DESC, record_id DESC) WHERE record_type = 'job' AND state IN ('held', 'completed', 'failed')";

function normalizeSql(value) {
  return typeof value === 'string'
    ? value.replace(/\\s+/gu, ' ').trim().toLowerCase()
    : '';
}

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

function safeCount(value, label) {
  requireCondition(Number.isSafeInteger(value) && value >= 0,
    'D1 migration preflight returned an invalid ' + label + '.');
  return value;
}

function validateUsageWindow(payload, since, until, label) {
  requireCondition(payload?.success === true && Array.isArray(payload.result) &&
    payload.result_info?.query_window,
  'Cloudflare ' + label + ' usage response is incomplete.');
  requireCondition(payload.result.length < 1000 &&
    payload.result_info.count === payload.result.length &&
    payload.result_info.query_window.from === since &&
    Date.parse(payload.result_info.query_window.to ?? '') === Date.parse(until),
  'Cloudflare ' + label + ' usage window is truncated or does not match the requested interval.');
  return aggregateD1AccountUsage(payload.result);
}

export function evaluateTerminalIndexMigrationPreflight({
  databaseList, dailyUsage, recentUsage, d1Preflight,
  since, until, recentSince, recentUntil
}) {
  const reserve = evaluateD1FreeReserve({ databaseList, usage: dailyUsage, since, until });
  const daily = validateUsageWindow(dailyUsage, since, until, 'daily');
  const recent = validateUsageWindow(recentUsage, recentSince, recentUntil, 'recent');

  const queryResult = d1Preflight?.result?.[0];
  requireCondition(d1Preflight?.success === true && queryResult?.success === true &&
    Array.isArray(queryResult.results),
  'The target D1 preflight query did not complete successfully.');
  const meta = queryResult.meta ?? {};
  const preflightRowsRead = safeCount(meta.rows_read, 'preflight rows_read');
  const preflightRowsWritten = safeCount(meta.rows_written, 'preflight rows_written');
  requireCondition(preflightRowsWritten === 0,
    'The target D1 preflight unexpectedly wrote rows.');

  const migrationRows = queryResult.results
    .filter(row => row?.kind === 'migration')
    .map(row => row.value);
  requireCondition(migrationRows.includes(MIGRATION_0012),
    'Production D1 migration 0012 must be applied before migration 0013.');
  requireCondition(!migrationRows.includes(MIGRATION_0013),
    'Production D1 migration 0013 is already recorded; refusing to apply it again.');

  const existingIndexRows = queryResult.results.filter(row => row?.kind === 'index');
  requireCondition(existingIndexRows.length <= 1,
    'The target D1 preflight returned duplicate terminal-job index definitions.');
  if (existingIndexRows.length === 1) {
    requireCondition(
      normalizeSql(existingIndexRows[0].value) === normalizeSql(EXPECTED_TERMINAL_INDEX_SQL),
      'The existing terminal-job index name has an unexpected definition; refusing to reuse it.'
    );
  }

  const countsRow = queryResult.results.find(row => row?.kind === 'counts');
  requireCondition(typeof countsRow?.value === 'string',
    'The target D1 preflight did not return runtime row counts.');
  let counts;
  try { counts = JSON.parse(countsRow.value); } catch {
    throw new Error('The target D1 runtime row counts are malformed.');
  }
  const totalRuntimeRows = safeCount(counts?.totalRuntimeRows, 'runtime row count');
  const terminalJobs = safeCount(counts?.terminalJobs, 'terminal job count');
  const maxTerminalRecordIdBytes = safeCount(
    counts?.maxTerminalRecordIdBytes, 'maximum terminal-job record ID byte length'
  );
  requireCondition(terminalJobs <= totalRuntimeRows,
    'The target D1 terminal-job count exceeds its runtime row count.');
  requireCondition(terminalJobs === 0
    ? maxTerminalRecordIdBytes === 0
    : maxTerminalRecordIdBytes > 0,
  'The target D1 maximum terminal-job record ID length is inconsistent with its terminal-job count.');

  const targetDatabase = databaseList.result.find(row => row?.uuid === PRIMARY_DATABASE_ID);
  requireCondition(targetDatabase, 'The Rusty production D1 database is missing from the complete account inventory.');
  const targetDatabaseBytes = safeCount(targetDatabase.file_size, 'Rusty database size');

  // Insights has no guaranteed maximum reporting delay. Use the greater of
  // the latest 15-minute rate and today's average to estimate the excluded
  // five-minute tail, and retain the existing 25% Free-plan working reserve.
  const elapsedMinutes = (Date.parse(until) - Date.parse(since)) / 60_000;
  requireCondition(Number.isFinite(elapsedMinutes) && elapsedMinutes >= 20,
    'The account-wide D1 preflight window is too short to estimate the reporting tail.');
  const tailRowsRead = Math.ceil(Math.max(
    recent.accountWideRowsRead / 15,
    daily.accountWideRowsRead / elapsedMinutes
  ) * 5);
  const tailRowsWritten = Math.ceil(Math.max(
    recent.accountWideRowsWritten / 15,
    daily.accountWideRowsWritten / elapsedMinutes
  ) * 5);

  // A partial-index build may scan the runtime table to evaluate its predicate.
  // Reserve a full-table read and two writes per terminal entry as a conservative
  // index-build estimate; the exact cost is not claimed until the provider reports it.
  const estimatedIndexBuildReads = totalRuntimeRows;
  const estimatedIndexBuildWrites = terminalJobs * 2;
  const projectedRowsRead = daily.accountWideRowsRead + tailRowsRead +
    preflightRowsRead + estimatedIndexBuildReads;
  const projectedRowsWritten = daily.accountWideRowsWritten + tailRowsWritten +
    preflightRowsWritten + estimatedIndexBuildWrites;
  requireCondition(projectedRowsRead < WORKING_READ_LIMIT,
    'The projected D1 migration read cost would breach the protected 25% Free-plan reserve.');
  requireCondition(projectedRowsWritten < WORKING_WRITE_LIMIT,
    'The projected D1 migration write cost would breach the protected 25% Free-plan reserve.');

  // The index stores updated_at, record_id and the row locator. Use the
  // actual maximum record_id byte length, plus 96 bytes of conservative
  // timestamp/row-header/page overhead, with a 256-byte minimum per entry.
  const estimatedIndexBytesPerEntry = Math.max(256, maxTerminalRecordIdBytes + 96);
  const estimatedIndexBytes = terminalJobs * estimatedIndexBytesPerEntry;
  requireCondition(Number.isSafeInteger(estimatedIndexBytes),
    'The estimated terminal-job index size exceeds the safe integer range.');
  requireCondition(targetDatabaseBytes + estimatedIndexBytes < WORKING_DATABASE_LIMIT_BYTES,
    'The estimated terminal-job index would breach the protected per-database storage reserve.');
  requireCondition(reserve.accountStorageBytes + estimatedIndexBytes < WORKING_ACCOUNT_LIMIT_BYTES,
    'The estimated terminal-job index would breach the protected account-wide storage reserve.');

  const watermark = Date.parse(dailyUsage.result_info?.completeness_watermark ?? '');
  const completenessStatus = Number.isFinite(watermark) && watermark >= Date.parse(until) &&
    watermark <= Date.parse(until) + 6 * 60_000
    ? 'verified' : 'unverified-estimate';

  return Object.freeze({
    databaseId: PRIMARY_DATABASE_ID,
    migration0012Applied: true,
    migration0013NotApplied: true,
    totalRuntimeRows,
    terminalJobs,
    maxTerminalRecordIdBytes,
    estimatedIndexBytesPerEntry,
    preflightRowsRead,
    estimatedIndexBuildReads,
    estimatedIndexBuildWrites,
    estimatedIndexBytes,
    accountWideRowsRead: daily.accountWideRowsRead,
    accountWideRowsWritten: daily.accountWideRowsWritten,
    estimatedFiveMinuteTailRowsRead: tailRowsRead,
    estimatedFiveMinuteTailRowsWritten: tailRowsWritten,
    projectedRowsRead,
    projectedRowsWritten,
    protectedRowsReadLimit: WORKING_READ_LIMIT,
    protectedRowsWrittenLimit: WORKING_WRITE_LIMIT,
    completenessStatus,
    usageWindow: { from: since, to: until },
    reserveCheck: {
      accountDatabaseCount: reserve.accountDatabaseCount,
      accountStorageBytes: reserve.accountStorageBytes,
      targetDatabaseBytes
    }
  });
}

if (process.argv[1]?.endsWith('verify-rusty-d1-terminal-index-migration-preflight.mjs')) {
  const [databaseListPath, dailyUsagePath, recentUsagePath, d1PreflightPath,
    since, until, recentSince, recentUntil] = process.argv.slice(2);
  if (![databaseListPath, dailyUsagePath, recentUsagePath, d1PreflightPath,
    since, until, recentSince, recentUntil].every(Boolean)) {
    throw new Error('Usage: node verify-rusty-d1-terminal-index-migration-preflight.mjs <database-list.json> <daily-usage.json> <recent-usage.json> <d1-preflight.json> <since> <until> <recent-since> <recent-until>');
  }
  const result = evaluateTerminalIndexMigrationPreflight({
    databaseList: JSON.parse(readFileSync(databaseListPath, 'utf8')),
    dailyUsage: JSON.parse(readFileSync(dailyUsagePath, 'utf8')),
    recentUsage: JSON.parse(readFileSync(recentUsagePath, 'utf8')),
    d1Preflight: JSON.parse(readFileSync(d1PreflightPath, 'utf8')),
    since, until, recentSince, recentUntil
  });
  process.stdout.write(JSON.stringify({ event: 'rusty-d1-terminal-index-migration-preflight', ...result }) + '\n');
}
