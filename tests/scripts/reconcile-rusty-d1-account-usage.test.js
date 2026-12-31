import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregateD1AccountUsage, reconcileD1AccountUsage } from '../../scripts/reconcile-rusty-d1-account-usage.mjs';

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


function fakeCloudflareFetch({ previous = null, rows = null, count = null, completenessWatermark = null, readMeta = { rows_read: 1, rows_written: 0 }, writeMeta = { rows_read: 1, rows_written: 1 } } = {}) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (options.method !== 'POST') {
      const parsed = new URL(String(url));
      const since = parsed.searchParams.get('since');
      const until = parsed.searchParams.get('until');
      const resultRows = rows ?? [
        { database_id: '7d3e71bd-77c5-4840-9e72-f38686a900b6', rows_read: 1000, rows_written: 50 },
        { database_id: 'other-db', rows_read: 7, rows_written: 2 }
      ];
      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          result: resultRows,
          result_info: {
            count: count ?? resultRows.length,
            query_window: { from: since, to: until },
            ...(completenessWatermark ? { completeness_watermark: completenessWatermark } : {})
          }
        })
      };
    }
    const body = JSON.parse(options.body);
    if (body.sql.startsWith('SELECT')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          result: [{
            success: true,
            results: previous ? [{ payload_json: JSON.stringify(previous) }] : [],
            meta: readMeta
          }]
        })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        result: [{ success: true, results: [], meta: writeMeta }]
      })
    };
  };
  return { calls, fetchImpl };
}

test('D1 reconciler uses the analytics token for Insights and the D1 token only for the snapshot record', async () => {
  const previous = {
    dayUtc: '2026-12-30',
    createdAt: '2026-12-30T00:00:00.000Z',
    pollerCallsToday: 4,
    primaryRowsRead: 900,
    primaryRowsWritten: 40,
    otherDbRowsRead: 5,
    otherDbRowsWritten: 1,
    queryWindow: { to: '2026-12-30T00:45:00.000Z' }
  };
  const { calls, fetchImpl } = fakeCloudflareFetch({ previous });
  const result = await reconcileD1AccountUsage({
    CLOUDFLARE_ACCOUNT_ID: 'account-test',
    CLOUDFLARE_API_TOKEN: 'd1-write-token',
    CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: 'analytics-read-token'
  }, new Date('2026-12-30T01:00:00.000Z'), fetchImpl);

  assert.equal(calls.length, 3);
  assert.equal(calls[0].options.headers.authorization, 'Bearer analytics-read-token');
  assert.equal(calls[1].options.headers.authorization, 'Bearer d1-write-token');
  assert.equal(calls[2].options.headers.authorization, 'Bearer d1-write-token');
  assert.equal(result.accountWideRowsRead, 1007);
  assert.equal(result.otherDbRowsRead, 7);
  assert.equal(result.pollerCallsToday, 5);
  assert.equal(result.snapshotRegression, false);

  const written = JSON.parse(calls[2].options.body);
  assert.match(written.sql, /^INSERT INTO rusty_runtime_records/u);
  const saved = JSON.parse(written.params[4]);
  assert.equal(saved.dayUtc, '2026-12-30');
  assert.equal(saved.accountWideRowsRead, 1007);
  assert.equal(saved.primaryRowsRead, 1000);
  assert.equal(saved.otherDbRowsRead, 7);
  assert.equal(saved.pollerCallsToday, 5);
  assert.equal(saved.snapshotRegression, false);
  assert.equal(saved.status, 'estimated');
  assert.equal(saved.completenessStatus, 'estimated');
  assert.equal(saved.completenessWatermark, null);
  assert.equal(result.snapshotStatus, 'estimated');
});

test('D1 reconciler marks a regressed account snapshot unsafe and rejects a truncated Insights response', async () => {
  const previous = {
    dayUtc: '2026-12-30',
    createdAt: '2026-12-30T00:00:00.000Z',
    pollerCallsToday: 4,
    primaryRowsRead: 2000,
    primaryRowsWritten: 40,
    otherDbRowsRead: 5,
    otherDbRowsWritten: 1,
    queryWindow: { to: '2026-12-30T00:45:00.000Z' }
  };
  const { calls, fetchImpl } = fakeCloudflareFetch({ previous });
  const result = await reconcileD1AccountUsage({
    CLOUDFLARE_ACCOUNT_ID: 'account-test',
    CLOUDFLARE_API_TOKEN: 'd1-write-token',
    CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: 'analytics-read-token'
  }, new Date('2026-12-30T01:00:00.000Z'), fetchImpl);
  assert.equal(result.snapshotRegression, true);
  assert.equal(JSON.parse(calls[2].options.body).params[4] !== undefined, true);

  const truncated = fakeCloudflareFetch({ count: 1000, rows: [] });
  await assert.rejects(
    () => reconcileD1AccountUsage({
      CLOUDFLARE_ACCOUNT_ID: 'account-test',
      CLOUDFLARE_API_TOKEN: 'd1-write-token',
      CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: 'analytics-read-token'
    }, new Date('2026-12-30T01:00:00.000Z'), truncated.fetchImpl),
    /exact requested account-wide window/u
  );
  assert.equal(truncated.calls.length, 1);
});

test('D1 reconciler rejects a snapshot write that exceeds its reserved row budget', async () => {
  const { fetchImpl } = fakeCloudflareFetch({ writeMeta: { rows_read: 101, rows_written: 6 } });
  await assert.rejects(
    () => reconcileD1AccountUsage({
      CLOUDFLARE_ACCOUNT_ID: 'account-test',
      CLOUDFLARE_API_TOKEN: 'd1-write-token',
      CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: 'analytics-read-token'
    }, new Date('2026-12-30T01:00:00.000Z'), fetchImpl),
    /exceeded its reserved resource budget/u
  );
});


test('D1 reconciler rejects a snapshot read that exceeds its reserved row budget', async () => {
  const { fetchImpl, calls } = fakeCloudflareFetch({ readMeta: { rows_read: 101, rows_written: 0 } });
  await assert.rejects(
    () => reconcileD1AccountUsage({
      CLOUDFLARE_ACCOUNT_ID: 'account-test',
      CLOUDFLARE_API_TOKEN: 'd1-write-token',
      CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: 'analytics-read-token'
    }, new Date('2026-12-30T01:00:00.000Z'), fetchImpl),
    /snapshot read exceeded its reserved resource budget/u
  );
  assert.equal(calls.length, 2, 'the reconciler stops before writing an unsafe snapshot');
});

test('scheduled D1 reconciliation has the non-secret account ID configured directly', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/rusty-d1-account-usage-reconciliation.yml', import.meta.url), 'utf8');
  assert.match(workflow, /CLOUDFLARE_ACCOUNT_ID:\s*'48715944d273f5e3af3b714c0004de1f'/u);
  assert.doesNotMatch(workflow, /CLOUDFLARE_ACCOUNT_ID:\s*\$\{\{\s*secrets\.CLOUDFLARE_ACCOUNT_ID\s*\}\}/u);
});


test('D1 reconciler ignores an undocumented completeness watermark and persists an explicit estimate', async () => {
  const undocumentedWatermark = '2026-12-30T01:00:00.000Z';
  const { calls, fetchImpl } = fakeCloudflareFetch({ completenessWatermark: undocumentedWatermark });
  const result = await reconcileD1AccountUsage({
    CLOUDFLARE_ACCOUNT_ID: 'account-test',
    CLOUDFLARE_API_TOKEN: 'd1-write-token',
    CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: 'analytics-read-token'
  }, new Date('2026-12-30T01:00:00.000Z'), fetchImpl);
  const saved = JSON.parse(JSON.parse(calls[2].options.body).params[4]);
  assert.equal(saved.status, 'estimated');
  assert.equal(saved.completenessStatus, 'estimated');
  assert.equal(saved.completenessWatermark, null);
  assert.equal(saved.estimate.method, 'post-release-observed-window-rate-x2');
  assert.ok(saved.estimatedAccountWideRowsRead > saved.accountWideRowsRead);
  assert.ok(saved.estimatedAccountWideRowsWritten > saved.accountWideRowsWritten);
  assert.equal(result.snapshotStatus, 'estimated');
  assert.equal(result.completenessStatus, 'estimated');
});

test('an echoed query window without a provider watermark remains explicitly estimated', async () => {
  const { calls, fetchImpl } = fakeCloudflareFetch();
  await reconcileD1AccountUsage({
    CLOUDFLARE_ACCOUNT_ID: 'account-test',
    CLOUDFLARE_API_TOKEN: 'd1-write-token',
    CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: 'analytics-read-token'
  }, new Date('2026-12-30T01:00:00.000Z'), fetchImpl);
  const saved = JSON.parse(JSON.parse(calls[2].options.body).params[4]);
  assert.deepEqual(saved.queryWindow, {
    from: '2026-12-30T00:00:00.000Z',
    to: '2026-12-30T00:55:00.000Z'
  });
  assert.equal(saved.status, 'estimated');
  assert.equal(saved.completenessStatus, 'estimated');
  assert.equal(saved.completenessWatermark, null);
  assert.equal(saved.estimate.method, 'post-release-observed-window-rate-x2');
  assert.ok(saved.estimatedAccountWideRowsRead > saved.accountWideRowsRead);
});
