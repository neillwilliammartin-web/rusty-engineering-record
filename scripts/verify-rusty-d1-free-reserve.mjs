import { readFileSync } from 'node:fs';

const DEFAULT_REQUIRED_DATABASE_IDS = Object.freeze([
  '7d3e71bd-77c5-4840-9e72-f38686a900b6',
  'beef045c-1d5a-416d-b76b-0468a1065167'
]);

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

function count(value, field, source) {
  // D1 Insights marks usage counters as optional. Missing values are not zero:
  // they mean the account-wide usage response is incomplete and must fail closed.
  requireCondition(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0,
    `Cloudflare returned a missing or invalid ${field} value for ${source}.`);
  return value;
}

export function evaluateD1FreeReserve({
  databaseList,
  usage,
  since,
  until,
  requiredDatabaseIds = DEFAULT_REQUIRED_DATABASE_IDS,
  readLimit = 3_750_000,
  writeLimit = 75_000,
  databaseCountLimit = 10,
  freeAccountStorageLimitBytes = 5_000_000_000,
  accountStorageWorkingLimitBytes = 3_750_000_000,
  freeDatabaseSizeLimitBytes = 500_000_000,
  databaseSizeWorkingLimitBytes = 375_000_000
}) {
  requireCondition(databaseList?.success === true && Array.isArray(databaseList.result) && databaseList.result_info,
    'Cloudflare did not return a complete D1 database list.');
  const totalDatabases = count(databaseList.result_info.total_count, 'database count', 'the account database list');
  requireCondition(totalDatabases === databaseList.result.length,
    'The account D1 database list is incomplete; refusing to guess the resource allowance.');
  requireCondition(totalDatabases <= databaseCountLimit,
    'The account D1 database count exceeds the Free-plan allowance.');
  const databaseSizes = databaseList.result.map(database =>
    count(database?.file_size, 'database file size', database?.uuid ?? 'an unknown database')
  );
  const accountStorageBytes = databaseSizes.reduce((total, size) => total + size, 0);
  const largestDatabaseBytes = databaseSizes.length ? Math.max(...databaseSizes) : 0;
  requireCondition(accountStorageBytes < accountStorageWorkingLimitBytes,
    'Account-wide D1 storage exceeds the protected Free-plan working reserve.');
  requireCondition(largestDatabaseBytes < databaseSizeWorkingLimitBytes,
    'A D1 database exceeds the protected per-database working reserve.');
  const knownIds = new Set(databaseList.result.map(database => database?.uuid).filter(Boolean));
  for (const id of requiredDatabaseIds) {
    requireCondition(knownIds.has(id),
      `The account D1 database list does not contain required Rusty database ${id}.`);
  }

  requireCondition(usage?.success === true && Array.isArray(usage.result) && usage.result_info?.query_window,
    'Cloudflare did not return complete account-wide D1 usage data.');
  const from = Date.parse(usage.result_info.query_window.from);
  const to = Date.parse(usage.result_info.query_window.to);
  requireCondition(Number.isFinite(from) && Number.isFinite(to) &&
    from === Date.parse(since) && to === Date.parse(until) && to > from,
    'Cloudflare returned a D1 usage window that does not match today’s allowance check.');
  requireCondition(count(usage.result_info.count, 'usage result count', 'D1 Insights') === usage.result.length,
    'Cloudflare returned an incomplete D1 usage result count.');
  requireCondition(usage.result.length < 1000,
    'The D1 usage list may have been truncated; refusing to release with incomplete totals.');

  const totals = usage.result.reduce((sum, row) => ({
    rows_read: sum.rows_read + count(row?.rows_read, 'rows read', row?.database_id ?? 'an unknown database'),
    rows_written: sum.rows_written + count(row?.rows_written, 'rows written', row?.database_id ?? 'an unknown database')
  }), { rows_read: 0, rows_written: 0 });

  // Cloudflare documents that D1 Insights omits databases with no usage in the
  // requested window. An omitted required database therefore contributes zero,
  // but only after the separate account database list proves that it exists.
  const requiredUsage = requiredDatabaseIds.map(id => {
    const row = usage.result.find(item => item?.database_id === id);
    return {
      databaseId: id,
      rowsRead: row ? count(row.rows_read, 'rows read', id) : 0,
      rowsWritten: row ? count(row.rows_written, 'rows written', id) : 0,
      omittedByInsights: !row
    };
  });

  requireCondition(totals.rows_read < readLimit && totals.rows_written < writeLimit,
    `Protected Free D1 reserve would be breached: ${JSON.stringify(totals)}.`);

  return {
    queryWindow: usage.result_info.query_window,
    accountDatabaseCount: totalDatabases,
    accountDatabaseCountReserve: databaseCountLimit - totalDatabases,
    accountStorageBytes,
    protectedAccountStorageReserveBytes: freeAccountStorageLimitBytes - accountStorageBytes,
    largestDatabaseBytes,
    protectedDatabaseStorageReserveBytes: freeDatabaseSizeLimitBytes - largestDatabaseBytes,
    databasesWithUsage: usage.result.length,
    accountWideTotals: totals,
    requiredDatabaseUsage: requiredUsage,
    protectedReadReserve: 5_000_000 - readLimit,
    protectedWriteReserve: 100_000 - writeLimit
  };
}

if (process.argv[1]?.endsWith('verify-rusty-d1-free-reserve.mjs')) {
  const [databaseListPath, usagePath, since, until] = process.argv.slice(2);
  if (!databaseListPath || !usagePath || !since || !until) {
    throw new Error('Usage: node verify-rusty-d1-free-reserve.mjs <database-list.json> <usage.json> <since> <until>');
  }
  const databaseList = JSON.parse(readFileSync(databaseListPath, 'utf8'));
  const usage = JSON.parse(readFileSync(usagePath, 'utf8'));
  const result = evaluateD1FreeReserve({ databaseList, usage, since, until });
  process.stdout.write(JSON.stringify(result) + '\\n');
}
