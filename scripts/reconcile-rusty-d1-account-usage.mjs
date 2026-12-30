import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { estimateD1AccountUsageUpperBound } from '../src/persistence/d1-daily-governor.js';

export const RUSTY_PRIMARY_D1_DATABASE_ID = '7d3e71bd-77c5-4840-9e72-f38686a900b6';
export const D1_SNAPSHOT_RECORD_TYPE = 'd1_account_usage_snapshot';
export const D1_SNAPSHOT_RECORD_ID = 'latest';
export const D1_POLLER_ROWS_READ_RESERVE = 100;
export const D1_POLLER_ROWS_WRITTEN_RESERVE = 5;
export const D1_INSIGHTS_WINDOW_END_OFFSET_MS = 5 * 60_000; // Window offset only; not a provider completeness guarantee.

function count(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid D1 usage ' + label + '.');
  return value;
}

export function aggregateD1AccountUsage(rows, primaryDatabaseId = RUSTY_PRIMARY_D1_DATABASE_ID) {
  if (!Array.isArray(rows) || rows.length >= 1000) {
    throw new Error('D1 account usage response is missing or may be truncated.');
  }
  let accountWideRowsRead = 0;
  let accountWideRowsWritten = 0;
  let primaryRowsRead = 0;
  let primaryRowsWritten = 0;
  for (const row of rows) {
    if (!row || typeof row.database_id !== 'string' || !row.database_id) {
      throw new Error('D1 account usage contains an unidentified database.');
    }
    const rowsRead = count(row.rows_read, 'rows_read');
    const rowsWritten = count(row.rows_written, 'rows_written');
    accountWideRowsRead += rowsRead;
    accountWideRowsWritten += rowsWritten;
    if (!Number.isSafeInteger(accountWideRowsRead) || !Number.isSafeInteger(accountWideRowsWritten)) {
      throw new Error('D1 account usage total exceeded safe integer bounds.');
    }
    if (row.database_id === primaryDatabaseId) {
      primaryRowsRead += rowsRead;
      primaryRowsWritten += rowsWritten;
    }
  }
  return Object.freeze({
    accountWideRowsRead,
    accountWideRowsWritten,
    primaryRowsRead,
    primaryRowsWritten,
    otherDbRowsRead: accountWideRowsRead - primaryRowsRead,
    otherDbRowsWritten: accountWideRowsWritten - primaryRowsWritten,
    databaseCountWithUsage: rows.length
  });
}

async function cloudflareJson(url, token, options = {}, fetchImpl = fetch) {
  const response = await fetchImpl(url, {
    ...options,
    headers: {
      authorization: 'Bearer ' + token,
      ...(options.body ? { 'content-type': 'application/json' } : {}),
      ...(options.headers ?? {})
    }
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    const status = response.status;
    throw new Error('Cloudflare D1 account reconciliation request failed (' + status + ').');
  }
  return payload;
}

function queryResult(payload, label) {
  const item = payload?.result?.[0];
  if (!item || item.success !== true || !Array.isArray(item.results)) {
    throw new Error('Cloudflare D1 ' + label + ' response is incomplete.');
  }
  return item;
}

export async function reconcileD1AccountUsage(env = process.env, now = new Date(), fetchImpl = fetch) {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const d1Token = env.CLOUDFLARE_API_TOKEN;
  const analyticsToken = env.CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN;
  if (![accountId, d1Token, analyticsToken].every(value => typeof value === 'string' && value.trim())) {
    throw new Error('Required Cloudflare account reconciliation credentials are unavailable.');
  }
  const dayUtc = now.toISOString().slice(0, 10);
  const since = dayUtc + 'T00:00:00.000Z';
  // Insights data trails completed batches. Exclude the most recent five
  // minutes rather than treating the requested end time as a live counter.
  const until = new Date(now.getTime() - D1_INSIGHTS_WINDOW_END_OFFSET_MS).toISOString();
  if (Date.parse(until) <= Date.parse(since)) {
    throw new Error('The first account-wide D1 snapshot must run after the five-minute reporting lag has elapsed.');
  }
  const root = 'https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(accountId);
  const usageUrl = root + '/d1/insights/databases?' + new URLSearchParams({
    order_by: 'rows_read', since, until, limit: '1000'
  }).toString();
  const usage = await cloudflareJson(usageUrl, analyticsToken, {}, fetchImpl);
  const rows = usage.result;
  if (!Array.isArray(rows) || usage.result_info?.count !== rows.length ||
      usage.result_info?.query_window?.from !== since ||
      Date.parse(usage.result_info?.query_window?.to ?? '') !== Date.parse(until)) {
    throw new Error('Cloudflare D1 Insights did not return the exact requested account-wide window.');
  }
  const aggregate = aggregateD1AccountUsage(rows);
  const databaseId = RUSTY_PRIMARY_D1_DATABASE_ID;
  const queryUrl = root + '/d1/database/' + encodeURIComponent(databaseId) + '/query';
  const readPayload = await cloudflareJson(queryUrl, d1Token, {
    method: 'POST',
    body: JSON.stringify({
      sql: 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?',
      params: [D1_SNAPSHOT_RECORD_TYPE, D1_SNAPSHOT_RECORD_ID]
    })
  }, fetchImpl);
  const readResult = queryResult(readPayload, 'snapshot read');
  const readMeta = readResult.meta ?? {};
  if (!Number.isSafeInteger(readMeta.rows_read) || readMeta.rows_read > D1_POLLER_ROWS_READ_RESERVE ||
      !Number.isSafeInteger(readMeta.rows_written) || readMeta.rows_written > D1_POLLER_ROWS_WRITTEN_RESERVE) {
    throw new Error('D1 snapshot read exceeded its reserved resource budget.');
  }
  const previousRow = readResult.results[0] ?? null;
  let previous = null;
  if (previousRow?.payload_json) {
    try { previous = JSON.parse(previousRow.payload_json); } catch { throw new Error('The previous D1 account snapshot is malformed.'); }
  }
  const sameDay = previous?.dayUtc === dayUtc;
  const pollerCallsToday = sameDay && Number.isSafeInteger(previous.pollerCallsToday)
    ? previous.pollerCallsToday + 1 : 1;
  const previousOtherRead = sameDay && Number.isSafeInteger(previous.otherDbRowsRead) ? previous.otherDbRowsRead : 0;
  const previousOtherWrite = sameDay && Number.isSafeInteger(previous.otherDbRowsWritten) ? previous.otherDbRowsWritten : 0;
  const previousPrimaryRead = sameDay && Number.isSafeInteger(previous.primaryRowsRead) ? previous.primaryRowsRead : 0;
  const previousPrimaryWrite = sameDay && Number.isSafeInteger(previous.primaryRowsWritten) ? previous.primaryRowsWritten : 0;
  const previousTo = sameDay ? Date.parse(previous.queryWindow?.to ?? '') : Number.NaN;
  const snapshotRegression = sameDay && (
    aggregate.otherDbRowsRead < previousOtherRead ||
    aggregate.otherDbRowsWritten < previousOtherWrite ||
    aggregate.primaryRowsRead < previousPrimaryRead ||
    aggregate.primaryRowsWritten < previousPrimaryWrite ||
    (Number.isFinite(previousTo) && Date.parse(until) < previousTo)
  );
  // Cloudflare's documented response has no completeness watermark or maximum delay.
  // Persist a clearly labelled historical estimate rather than inventing verification.
  const completenessWatermark = null;
  const retrievedAt = now.toISOString();
  const queryWindow = { from: since, to: until };
  const estimate = estimateD1AccountUsageUpperBound({
    ...aggregate,
    retrievedAt,
    queryWindow
  });
  const snapshot = {
    version: 1,
    status: 'estimated',
    completenessStatus: 'estimated',
    completenessWatermark,
    completenessReason: 'provider-completeness-watermark-missing-or-insufficient',
    dayUtc,
    retrievedAt,
    queryWindow,
    ...aggregate,
    ...estimate,
    pollerCallsToday,
    snapshotRegression
  };
  const createdAt = sameDay && typeof previous.createdAt === 'string' ? previous.createdAt : now.toISOString();
  const writePayload = await cloudflareJson(queryUrl, d1Token, {
    method: 'POST',
    body: JSON.stringify({
      sql: 'INSERT INTO rusty_runtime_records (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?) ' +
        'ON CONFLICT(record_type,record_id) DO UPDATE SET updated_at=excluded.updated_at,payload_json=excluded.payload_json',
      params: [D1_SNAPSHOT_RECORD_TYPE, D1_SNAPSHOT_RECORD_ID, createdAt, now.toISOString(), JSON.stringify(snapshot)]
    })
  }, fetchImpl);
  const writeResult = queryResult(writePayload, 'snapshot write');
  const meta = writeResult.meta ?? {};
  if (!Number.isSafeInteger(meta.rows_read) || meta.rows_read > D1_POLLER_ROWS_READ_RESERVE ||
      !Number.isSafeInteger(meta.rows_written) || meta.rows_written > D1_POLLER_ROWS_WRITTEN_RESERVE) {
    throw new Error('D1 snapshot write exceeded its reserved resource budget.');
  }
  return Object.freeze({
    dayUtc,
    retrievedAt: snapshot.retrievedAt,
    snapshotStatus: snapshot.status,
    completenessStatus: snapshot.completenessStatus,
    completenessWatermark: snapshot.completenessWatermark,
    accountWideRowsRead: aggregate.accountWideRowsRead,
    accountWideRowsWritten: aggregate.accountWideRowsWritten,
    estimatedAccountWideRowsRead: estimate.estimatedAccountWideRowsRead,
    estimatedAccountWideRowsWritten: estimate.estimatedAccountWideRowsWritten,
    tailAllowanceRowsRead: estimate.estimate.tailAllowanceRowsRead,
    tailAllowanceRowsWritten: estimate.estimate.tailAllowanceRowsWritten,
    estimateMethod: estimate.estimate.method,
    otherDbRowsRead: aggregate.otherDbRowsRead,
    otherDbRowsWritten: aggregate.otherDbRowsWritten,
    databaseCountWithUsage: aggregate.databaseCountWithUsage,
    pollerCallsToday,
    snapshotRegression
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  reconcileD1AccountUsage().then(result => {
    process.stdout.write(JSON.stringify({ event: 'rusty-d1-account-usage-reconciled', ...result }) + '\n');
  }).catch(error => {
    process.stderr.write(JSON.stringify({
      event: 'rusty-d1-account-usage-reconciliation-failed',
      error: String(error?.message ?? 'unknown').slice(0, 240)
    }) + '\n');
    process.exitCode = 1;
  });
}
