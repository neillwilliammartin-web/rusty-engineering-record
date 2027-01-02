import { readFileSync } from 'node:fs';

const DEFAULT_REQUIRED_DATABASE_IDS = Object.freeze([
  // All Rusty-owned D1 databases from the 2026-12-30 account inventory,
  // including non-scheduled isolated/candidate databases and empty scratch DBs.
  'f0761149-f919-4995-9636-4a679c22bcda',
  'beef045c-1d5a-416d-b76b-0468a1065167',
  'a36759d9-e4ec-4fd2-b564-a40ee51e6dcb',
  '7d3e71bd-77c5-4840-9e72-f38686a900b6',
  '01038e90-c6ad-45eb-bc08-f59260d156c4'
]);

// Exact pre-Workflow deferrals independently verified from Cloudflare Workers
// Observability and exact Workflow instance GETs on 2026-12-31. These are not
// general exemptions: each natural Cron invocation succeeded, the D1 guard
// explicitly deferred it before Workflow creation, and each exact instance
// lookup returned 404. Keep every exception tied to its immutable evidence.
export const KNOWN_HISTORICAL_PRE_WORKFLOW_DEFERRED_HEARTBEATS = Object.freeze([
  Object.freeze({
    id: 'rusty-online-20261231051500000',
    scheduledAt: '2026-12-31T05:15:00.000Z',
    workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
    cron: '15,45 * * * *',
    scheduledTime: 1798694146000,
    eventTimestamp: 1798694147939,
    eventId: '01MB58D5V30000000000000007',
    requestId: '316ccda1f459a78f9ed0802de11e7b9f',
    status: 'd1-budget-deferred',
    reason: 'd1-account-usage-snapshot-stale',
    errorCode: 'RST-RES-006',
    preflight: true,
    ran: false,
    stepCount: 0,
    publicWrites: 0,
    workflowInstanceLookup: '404 workflows.api.error.instance.not_found',
    workflowInstanceAbsenceVerifiedAt: '2026-12-31T09:15:00Z'
  }),
  Object.freeze({
    id: 'rusty-online-20261231061500000',
    scheduledAt: '2026-12-31T06:15:00.000Z',
    workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
    cron: '15,45 * * * *',
    scheduledTime: 1798697746000,
    eventTimestamp: 1798697747166,
    eventId: '01MB5BV0PY0000000000000007',
    requestId: '82fe81cee2e2a417a63159e198f2f20b',
    status: 'd1-budget-deferred',
    reason: 'd1-account-usage-snapshot-stale',
    errorCode: 'RST-RES-006',
    preflight: true,
    ran: false,
    stepCount: 0,
    publicWrites: 0,
    workflowInstanceLookup: '404 workflows.api.error.instance.not_found',
    workflowInstanceAbsenceVerifiedAt: '2026-12-31T09:15:00Z'
  }),
  Object.freeze({
    id: 'rusty-online-20261231071500000',
    scheduledAt: '2026-12-31T07:15:00.000Z',
    workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
    cron: '15,45 * * * *',
    scheduledTime: 1798701346000,
    eventTimestamp: 1798701347957,
    eventId: '01MB5F8X3N0000000000000007',
    requestId: '5f5f28421b83fab5c078807666c3c052',
    status: 'd1-budget-deferred',
    reason: 'd1-account-usage-snapshot-stale',
    errorCode: 'RST-RES-006',
    preflight: true,
    ran: false,
    stepCount: 0,
    publicWrites: 0,
    workflowInstanceLookup: '404 workflows.api.error.instance.not_found',
    workflowInstanceAbsenceVerifiedAt: '2026-12-31T09:15:00Z'
  }),
  Object.freeze({
    id: 'rusty-online-20261231074500000',
    scheduledAt: '2026-12-31T07:45:00.000Z',
    workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
    cron: '15,45 * * * *',
    scheduledTime: 1798703146000,
    eventTimestamp: 1798703147204,
    eventId: '01MB5GZT640000000000000007',
    requestId: 'a873a0ebc741cecc5077f83277fc7ab0',
    status: 'd1-budget-deferred',
    reason: 'd1-account-usage-snapshot-stale',
    errorCode: 'RST-RES-006',
    preflight: true,
    ran: false,
    stepCount: 0,
    publicWrites: 0,
    workflowInstanceLookup: '404 workflows.api.error.instance.not_found',
    workflowInstanceAbsenceVerifiedAt: '2026-12-31T09:15:00Z'
  }),
  Object.freeze({
    id: 'rusty-online-20261231084500000',
    scheduledAt: '2026-12-31T08:45:00.000Z',
    workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
    cron: '15,45 * * * *',
    scheduledTime: 1798706746000,
    eventTimestamp: 1798706747919,
    eventId: '01MB5MDPGF0000000000000007',
    requestId: 'b5d1211a96099192fccb686f37f0cb68',
    status: 'd1-budget-deferred',
    reason: 'd1-account-usage-snapshot-stale',
    errorCode: 'RST-RES-006',
    preflight: true,
    ran: false,
    stepCount: 0,
    publicWrites: 0,
    workflowInstanceLookup: '404 workflows.api.error.instance.not_found',
    workflowInstanceAbsenceVerifiedAt: '2026-12-31T09:15:00Z'
  })
]);

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

export function formatCloudflareGraphqlTime(value) {
  const timestamp = value instanceof Date
    ? value.getTime()
    : typeof value === 'number'
      ? value
      : Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new TypeError('valid Cloudflare GraphQL Time boundary required');
  return new Date(Math.floor(timestamp / 1_000) * 1_000).toISOString().replace(/\.000Z$/u, 'Z');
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
  const completenessWatermark = Date.parse(usage.result_info.completeness_watermark ?? '');
  requireCondition(Number.isFinite(completenessWatermark) && completenessWatermark >= to,
    'Cloudflare D1 Insights did not provide a completeness watermark covering the requested window; refusing to claim Free-plan headroom.');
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
    completenessWatermark: new Date(completenessWatermark).toISOString(),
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


const CLOUDFLARE_API_BASE = 'https://api.cloudflare.com/client/v4';
const EXPECTED_WORKFLOW_NAME = 'rusty-research-workflow';
const EXPECTED_WORKER_SCRIPT_NAME = 'rusty-moltbook-live';
const EXPECTED_CRON_SCHEDULE = '15,45 * * * *';
const MAX_ADAPTIVE_CRON_RECOVERIES_PER_RELEASE = 1;
const MAX_ERRORED_WORKFLOW_LIST_ATTEMPTS = 2;
const ERRORED_WORKFLOW_LIST_RETRY_DELAY_MS = 1_000;
const MAX_WORKFLOW_SNAPSHOT_RECONCILIATION_ATTEMPTS = 3;
const WORKFLOW_SNAPSHOT_RECONCILIATION_DELAY_MS = 1_000;
export const KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES = Object.freeze([
  Object.freeze({
    id: 'rusty-online-20261223061500000',
    versionId: 'f4995221-5d16-4885-899d-3ade5a728e14',
    scheduledAt: '2026-12-23T06:15:00.000Z',
    errorName: 'TypeError',
    errorMessage: 'notification reply acknowledgement must follow completed post processing',
    stepCount: 35
  }),
  Object.freeze({
    id: 'rusty-online-20261223131500000',
    versionId: 'f4995221-5d16-4885-899d-3ade5a728e14',
    scheduledAt: '2026-12-23T13:15:00.000Z',
    errorName: 'TypeError',
    errorMessage: 'prepared public action did not preserve its exact job, intent and reservation',
    stepCount: 21
  }),
  Object.freeze({
    id: 'rusty-online-20261224004500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-24T00:45:00.000Z',
    startedAt: '2026-12-24T00:45:48.547Z',
    endedAt: '2026-12-24T00:46:29.309Z',
    errorName: 'TypeError',
    errorMessage: 'completed conversation work-unit keys must be an array of at most 45 entries',
    stepCount: 48
  }),
  Object.freeze({
    id: 'rusty-online-20261224064500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-24T06:45:00.000Z',
    startedAt: '2026-12-24T06:45:49.006Z',
    endedAt: '2026-12-24T06:46:43.066Z',
    errorName: 'Error',
    errorMessage: 'Profile B attempted work outside GET-only community-action recovery',
    stepCount: 19,
    resolvedByCommit: '0ef8be4f72d6f13118f55e4ea9de35af7787e2d2',
    resolution: 'Profile B now permits only pending-marker GET-only recovery; fresh due jobs are excluded from its public-action coordinator.'
  }),
  Object.freeze({
    id: 'rusty-online-20261224084500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-24T08:45:00.000Z',
    startedAt: '2026-12-24T08:45:48.270Z',
    endedAt: '2026-12-24T08:46:55.497Z',
    errorName: 'Error',
    errorMessage: 'Profile B attempted work outside GET-only community-action recovery',
    stepCount: 26,
    resolvedByCommit: '0ef8be4f72d6f13118f55e4ea9de35af7787e2d2',
    resolution: 'The same pre-deployment Profile B fresh-action selection defect; fixed in source but not yet deployed.'
  }),
  Object.freeze({
    id: 'rusty-online-20261224134500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-24T13:45:00.000Z',
    startedAt: '2026-12-24T13:45:49.373Z',
    endedAt: '2026-12-24T13:46:23.321Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: 'reservation is not pending',
    stepCount: 20,
    failedStepName: 'rusty-online-20261224134500000:18:public-readback:public-readback:759faffd-1',
    resolvedByCommit: 'c4a04e1efbeac6a8b06f814409edfc3a491c324e',
    resolution: 'Pre-release settled-reservation readback regression; settled usage is now terminal and idempotent, preserving the earlier measured charge.'
  }),
  Object.freeze({
    id: 'rusty-online-20261224224500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-24T22:45:00.000Z',
    startedAt: '2026-12-24T22:45:49.960Z',
    endedAt: '2026-12-24T22:46:26.330Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: 'reservation is not pending',
    stepCount: 20,
    resolvedByCommit: 'c4a04e1efbeac6a8b06f814409edfc3a491c324e',
    failedStepName: 'rusty-online-20261224224500000:18:public-readback:public-readback:fd8d4615-1',
    resolution: 'Settled usage reservations are now terminal and idempotent; a later uncertain readback preserves the earlier measured charge instead of aborting recovery.'
  }),

  // Exact Profile A continuation failures on v399, independently read back from
  // Cloudflare. PR #1346 fixes the duplicate completed-work-unit identity; these
  // six pre-activation records remain allowlisted only by exact metadata match.
  Object.freeze({
    id: 'rusty-online-20261225021500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-25T02:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-25T02:15:48.967Z',
    endedAt: '2026-12-25T02:17:17.019Z',
    errorName: 'TypeError',
    errorMessage: 'active Workflow work unit is already marked complete',
    stepCount: 31,
    resolution: 'Exact pre-activation v399 failure; duplicate continuation identity is fixed in PR #1346.'
  }),
  Object.freeze({
    id: 'rusty-online-20261225031500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-25T03:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-25T03:15:49.073Z',
    endedAt: '2026-12-25T03:17:05.997Z',
    errorName: 'TypeError',
    errorMessage: 'active Workflow work unit is already marked complete',
    stepCount: 31,
    resolution: 'Exact pre-activation v399 failure; duplicate continuation identity is fixed in PR #1346.'
  }),
  Object.freeze({
    id: 'rusty-online-20261225041500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-25T04:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-25T04:15:48.511Z',
    endedAt: '2026-12-25T04:17:15.686Z',
    errorName: 'TypeError',
    errorMessage: 'active Workflow work unit is already marked complete',
    stepCount: 30,
    resolution: 'Exact pre-activation v399 failure; duplicate continuation identity is fixed in PR #1346.'
  }),
  Object.freeze({
    id: 'rusty-online-20261225051500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-25T05:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-25T05:15:49.226Z',
    endedAt: '2026-12-25T05:16:21.160Z',
    errorName: 'TypeError',
    errorMessage: 'active Workflow work unit is already marked complete',
    stepCount: 22,
    resolution: 'Exact pre-activation v399 failure; duplicate continuation identity is fixed in PR #1346.'
  }),
  Object.freeze({
    id: 'rusty-online-20261225061500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-25T06:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-25T06:15:48.431Z',
    endedAt: '2026-12-25T06:17:22.043Z',
    errorName: 'TypeError',
    errorMessage: 'active Workflow work unit is already marked complete',
    stepCount: 30,
    resolution: 'Exact pre-activation v399 failure; duplicate continuation identity is fixed in PR #1346.'
  }),
  Object.freeze({
    id: 'rusty-online-20261225071500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-25T07:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-25T07:15:48.497Z',
    endedAt: '2026-12-25T07:16:38.751Z',
    errorName: 'TypeError',
    errorMessage: 'active Workflow work unit is already marked complete',
    stepCount: 30,
    resolution: 'Exact pre-activation v399 failure; duplicate continuation identity is fixed in PR #1346.'
  }),
  // Exact 00:15 v451 public-action event collision, independently verified from
  // the production Workflow instance. PR #1435 gives each durable job its own
  // event key; the uncertain second action remains GET-only until reconciled.
  Object.freeze({
    id: 'rusty-online-20261227001500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-27T00:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-27T00:15:48.448Z',
    endedAt: '2026-12-27T00:17:08.051Z',
    errorName: 'Error',
    errorMessage: 'heartbeat event ID conflict',
    stepCount: 35,
    failedStepName: 'rusty-online-20261227001500000:32:public-write:public-action:0cd17991-1',
    resolvedByCommit: 'fa7697a5f5540a461b3def16c248accd8a74a72b',
    resolution: 'The second public action collided with the first action event key. PR #1435 appends the durable job ID to each public-action event key; the uncertain second action remains GET-only and is not replayed.'
  }),
  // Exact 01:45 Profile B D1 invocation-limit failure. PR #1453 batches
  // stale-notification expiry and bulk-resolves legacy reply-job IDs; both
  // failed steps are checked by exact name and exact error below.
  Object.freeze({
    id: 'rusty-online-20261228074500000',
    versionId: '0f0cf266-0e28-4640-b348-111078a7427e',
    scheduledAt: '2026-12-28T07:45:00.000Z',
    workProfile: 'b',
    startedAt: '2026-12-28T07:45:48.154Z',
    endedAt: '2026-12-28T07:46:22.419Z',
    errorName: 'Error',
    errorMessage: 'Profile B attempted a public action outside its comment-and-reply permission',
    stepCount: 31,
    failedStepName: 'rusty-online-20261228074500000:28:public-write:public-action:0ccf3afa-1',
    resolvedByCommit: '0cdb27aeab8a79b2a2af3a6b507f9e51bb5a4dd7',
    resolution: 'Profile B fresh posts and follows remain excluded. The heartbeat engine permits GET-only recovery of an existing action of any kind, but the coordinator incorrectly rejected a non-comment readback-only result. PR #1546 permits only explicit zero-write recovery with no prepared action; all new non-comment actions and unexpected writes remain blocked.'
  }),
  Object.freeze({
    id: 'rusty-online-20261227014500000',
    versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
    scheduledAt: '2026-12-27T01:45:00.000Z',
    workProfile: 'b',
    startedAt: '2026-12-27T01:45:49.266Z',
    endedAt: '2026-12-27T01:49:33.916Z',
    errorName: 'Error',
    errorMessage: 'Too many API requests by single Worker invocation. To configure this limit, refer to https://developers.cloudflare.com/workers/wrangler/configuration/#limits',
    stepCount: 24,
    failedStepNames: [
      'rusty-online-20261227014500000:21:public-write:public-action:05cf2ff5-1',
      'rusty-research:rusty-online-20261227014500000:failure-report-1'
    ],
    resolvedByCommit: '3301087f6e33e978420aa1ad979e3556ffef8459',
    resolution: 'Per-record stale-notification expiry exhausted the D1 per-Worker-invocation query budget while processing 149 notifications older than 72 hours. PR #1453 replaces this with bounded atomic D1 batch expiry and bulk legacy reply-job lookup. The uncertain notification/comment actions remain readback-only; no public POST was confirmed in this failed continuation.'
  }),

  // Four exact readback-recovery reserve failures on the pre-release Workflow
  // version. PR #1552 reduces the immediate readback reserve threshold from
  // five to four without changing the lane limit; these records are historical
  // only and are accepted solely when every field below matches Cloudflare.
  Object.freeze({
    id: 'rusty-online-20261228151500000',
    versionId: 'fc029f29-e44c-497c-9581-9b57ac5cab26',
    scheduledAt: '2026-12-28T15:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-28T15:15:48.433Z',
    endedAt: '2026-12-28T15:17:03.941Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 37,
    resolvedByCommit: '33bb66b6c48bf4c0bf2c47469574c6b1d09cbc2e',
    resolution: 'PR #1552 lowers the immediate public-readback reserve threshold from five to four while keeping the lane limit unchanged; this exact failure belongs to the pre-release Workflow version.'
  }),
  Object.freeze({
    id: 'rusty-online-20261228181500000',
    versionId: 'fc029f29-e44c-497c-9581-9b57ac5cab26',
    scheduledAt: '2026-12-28T18:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-28T18:15:48.309Z',
    endedAt: '2026-12-28T18:17:27.807Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 40,
    resolvedByCommit: '33bb66b6c48bf4c0bf2c47469574c6b1d09cbc2e',
    resolution: 'PR #1552 lowers the immediate public-readback reserve threshold from five to four while keeping the lane limit unchanged; this exact failure belongs to the pre-release Workflow version.'
  }),
  Object.freeze({
    id: 'rusty-online-20261228191500000',
    versionId: 'fc029f29-e44c-497c-9581-9b57ac5cab26',
    scheduledAt: '2026-12-28T19:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-28T19:15:48.934Z',
    endedAt: '2026-12-28T19:17:40.047Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 37,
    resolvedByCommit: '33bb66b6c48bf4c0bf2c47469574c6b1d09cbc2e',
    resolution: 'PR #1552 lowers the immediate public-readback reserve threshold from five to four while keeping the lane limit unchanged; this exact failure belongs to the pre-release Workflow version.'
  }),
  Object.freeze({
    id: 'rusty-online-20261228211500000',
    versionId: 'fc029f29-e44c-497c-9581-9b57ac5cab26',
    scheduledAt: '2026-12-28T21:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-28T21:15:49.417Z',
    endedAt: '2026-12-28T21:18:19.700Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 37,
    resolvedByCommit: '33bb66b6c48bf4c0bf2c47469574c6b1d09cbc2e',
    resolution: 'PR #1552 lowers the immediate public-readback reserve threshold from five to four while keeping the lane limit unchanged; this exact failure belongs to the pre-release Workflow version.'
  }),
  // Exact post-release 01:15 failure. PR #1559 corrects the false charge for
  // a protected readback rejected before fetch (notSent: true); the 8-request
  // lane limit is unchanged and this historical instance remains fully charged.
  Object.freeze({
    id: 'rusty-online-20261229011500000',
    versionId: 'b8df2768-33d3-4208-ae8b-3579f28cc53b',
    scheduledAt: '2026-12-29T01:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-29T01:15:49.706Z',
    endedAt: '2026-12-29T01:17:18.897Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 33,
    resolvedByCommit: 'd845f7857515ebb43724c7630492950a0a6f4eda',
    resolution: 'PR #1559 marks a protected readback rejected with notSent: true as not performed, so the Workflow envelope does not charge a request that never reached the network. The recovery lane remains capped at eight; this exact historical instance is still charged at the full 49-step reserve ceiling.'
  }),

  // Five exact post-release accounting failures on Workflow v48986623. PR #1649
  // fixes the swallowed notSent signal; each incident remains errored and fully charged.
  Object.freeze({
    id: 'rusty-online-20261230164500000',
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    scheduledAt: '2026-12-30T16:45:00.000Z',
    workProfile: 'b',
    startedAt: '2026-12-30T16:45:48.638Z',
    endedAt: '2026-12-30T16:47:29.360Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 33,
    failedStepNames: [],
    resolvedByCommit: 'b84acca5e54403cfa4328eaba6f87824f24fee52',
    resolution: 'PR #1649 (merge b84acca5e54403cfa4328eaba6f87824f24fee52) preserves the exact notSent=true budget rejection through nested public readback catches, allowing the heartbeat engine to record that the blocked GET was not performed. The eight-request recovery lane and 49-request Workflow ceiling are unchanged. This exact instance remains errored and is still charged at the full 49-step conservative reserve; post-deployment repair is confirmed only by natural heartbeats.'
  }),
  Object.freeze({
    id: 'rusty-online-20261230184500000',
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    scheduledAt: '2026-12-30T18:45:00.000Z',
    workProfile: 'b',
    startedAt: '2026-12-30T18:45:49.925Z',
    endedAt: '2026-12-30T18:46:37.714Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 20,
    failedStepNames: [],
    resolvedByCommit: 'b84acca5e54403cfa4328eaba6f87824f24fee52',
    resolution: 'PR #1649 (merge b84acca5e54403cfa4328eaba6f87824f24fee52) preserves the exact notSent=true budget rejection through nested public readback catches, allowing the heartbeat engine to record that the blocked GET was not performed. The eight-request recovery lane and 49-request Workflow ceiling are unchanged. This exact instance remains errored and is still charged at the full 49-step conservative reserve; post-deployment repair is confirmed only by natural heartbeats.'
  }),
  Object.freeze({
    id: 'rusty-online-20261230214500000',
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    scheduledAt: '2026-12-30T21:45:00.000Z',
    workProfile: 'b',
    startedAt: '2026-12-30T21:45:49.363Z',
    endedAt: '2026-12-30T21:47:53.998Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 34,
    failedStepNames: [],
    resolvedByCommit: 'b84acca5e54403cfa4328eaba6f87824f24fee52',
    resolution: 'PR #1649 (merge b84acca5e54403cfa4328eaba6f87824f24fee52) preserves the exact notSent=true budget rejection through nested public readback catches, allowing the heartbeat engine to record that the blocked GET was not performed. The eight-request recovery lane and 49-request Workflow ceiling are unchanged. This exact instance remains errored and is still charged at the full 49-step conservative reserve; post-deployment repair is confirmed only by natural heartbeats.'
  }),
  Object.freeze({
    id: 'rusty-online-20261231014500000',
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    scheduledAt: '2026-12-31T01:45:00.000Z',
    workProfile: 'b',
    startedAt: '2026-12-31T01:45:48.389Z',
    endedAt: '2026-12-31T01:47:51.287Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 35,
    failedStepNames: [],
    resolvedByCommit: 'b84acca5e54403cfa4328eaba6f87824f24fee52',
    resolution: 'PR #1649 (merge b84acca5e54403cfa4328eaba6f87824f24fee52) preserves the exact notSent=true budget rejection through nested public readback catches, allowing the heartbeat engine to record that the blocked GET was not performed. The eight-request recovery lane and 49-request Workflow ceiling are unchanged. This exact instance remains errored and is still charged at the full 49-step conservative reserve; post-deployment repair is confirmed only by natural heartbeats.'
  }),
  Object.freeze({
    id: 'rusty-online-20261231041500000',
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    scheduledAt: '2026-12-31T04:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-31T04:15:48.333Z',
    endedAt: '2026-12-31T04:17:20.588Z',
    errorName: 'RangeError',
    errorMessage: 'Workflow request-budget lane is exhausted: readback-recovery',
    stepCount: 37,
    failedStepNames: [],
    resolvedByCommit: 'b84acca5e54403cfa4328eaba6f87824f24fee52',
    resolution: 'PR #1649 (merge b84acca5e54403cfa4328eaba6f87824f24fee52) preserves the exact notSent=true budget rejection through nested public readback catches, allowing the heartbeat engine to record that the blocked GET was not performed. The eight-request recovery lane and 49-request Workflow ceiling are unchanged. This exact instance remains errored and is still charged at the full 49-step conservative reserve; post-deployment repair is confirmed only by natural heartbeats.'
  }),

  // Exact 29 Dec 2026 D1 daily-read-limit incidents below were independently read back from Cloudflare.
  // This evidence file is a guarded-release trigger input; its edits still require all release gates.
  // Keep each record identity-specific; never replace this evidence with a broad error-message exception.
  Object.freeze({
    id: 'rusty-online-20261229044500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T04:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229044500000:failure-report-1',
      'rusty-online-20261229044500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229051500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T05:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229051500000:failure-report-1',
      'rusty-online-20261229051500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229054500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T05:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229054500000:failure-report-1',
      'rusty-online-20261229054500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229061500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T06:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229061500000:failure-report-1',
      'rusty-online-20261229061500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229064500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T06:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229064500000:failure-report-1',
      'rusty-online-20261229064500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229071500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T07:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229071500000:failure-report-1',
      'rusty-online-20261229071500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229074500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T07:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229074500000:failure-report-1',
      'rusty-online-20261229074500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229081500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T08:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229081500000:failure-report-1',
      'rusty-online-20261229081500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229084500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T08:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229084500000:failure-report-1',
      'rusty-online-20261229084500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229091500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T09:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229091500000:failure-report-1',
      'rusty-online-20261229091500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229094500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T09:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229094500000:failure-report-1',
      'rusty-online-20261229094500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229101500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T10:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229101500000:failure-report-1',
      'rusty-online-20261229101500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229104500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T10:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229104500000:failure-report-1',
      'rusty-online-20261229104500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229111500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T11:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229111500000:failure-report-1',
      'rusty-online-20261229111500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229114500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T11:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229114500000:failure-report-1',
      'rusty-online-20261229114500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229121500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T12:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229121500000:failure-report-1',
      'rusty-online-20261229121500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229124500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T12:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229124500000:failure-report-1',
      'rusty-online-20261229124500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229131500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T13:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229131500000:failure-report-1',
      'rusty-online-20261229131500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229134500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T13:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229134500000:failure-report-1',
      'rusty-online-20261229134500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229141500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T14:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229141500000:failure-report-1',
      'rusty-online-20261229141500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229144500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T14:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229144500000:failure-report-1',
      'rusty-online-20261229144500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229151500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T15:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229151500000:failure-report-1',
      'rusty-online-20261229151500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229154500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T15:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229154500000:failure-report-1',
      'rusty-online-20261229154500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229161500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T16:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229161500000:failure-report-1',
      'rusty-online-20261229161500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229164500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T16:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229164500000:failure-report-1',
      'rusty-online-20261229164500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229171500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T17:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229171500000:failure-report-1',
      'rusty-online-20261229171500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229174500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T17:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229174500000:failure-report-1',
      'rusty-online-20261229174500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229181500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T18:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229181500000:failure-report-1',
      'rusty-online-20261229181500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229184500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T18:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229184500000:failure-report-1',
      'rusty-online-20261229184500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229191500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T19:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229191500000:failure-report-1',
      'rusty-online-20261229191500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229194500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T19:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229194500000:failure-report-1',
      'rusty-online-20261229194500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229201500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T20:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229201500000:failure-report-1',
      'rusty-online-20261229201500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229204500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T20:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229204500000:failure-report-1',
      'rusty-online-20261229204500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229211500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T21:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229211500000:failure-report-1',
      'rusty-online-20261229211500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229214500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T21:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229214500000:failure-report-1',
      'rusty-online-20261229214500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229221500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T22:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229221500000:failure-report-1',
      'rusty-online-20261229221500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229224500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T22:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229224500000:failure-report-1',
      'rusty-online-20261229224500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229231500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T23:15:00.000Z',
    workProfile: 'a',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229231500000:failure-report-1',
      'rusty-online-20261229231500000:01:notification-page:notification-page:b38f307b-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),
  Object.freeze({
    id: 'rusty-online-20261229234500000',
    versionId: '33ca2c2e-e20f-4de2-ac64-d3ed6efe4078',
    scheduledAt: '2026-12-29T23:45:00.000Z',
    workProfile: 'b',
    errorName: 'Error',
    errorMessage: "D1_ERROR: Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue. See https://developers.cloudflare.com/d1/platform/limits/ for more details.",
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261229234500000:failure-report-1',
      'rusty-online-20261229234500000:01:preflight:no-unit-1'
    ],
    resolution: 'Exact Cloudflare-read-back D1 daily row-read quota exhaustion on 29 December 2026; this is a historical pre-governor failure, not an application regression. The account-wide governor remains a separate required fix.'
  }),

  // Exact first natural heartbeat failure after the Phase 1 metering release.
  // PR #1594 is merged and included in the 01:00 UTC production release; the 01:15 natural heartbeat confirmed the RPC repair.
  Object.freeze({
    id: 'rusty-online-20261230001500000',
    versionId: '5e7d55d4-aac9-4cc3-be39-485006ffea09',
    scheduledAt: '2026-12-30T00:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-30T00:15:49.275Z',
    endedAt: '2026-12-30T00:15:50.362Z',
    errorName: 'TypeError',
    errorMessage: 'The RPC receiver does not implement the method "bind".',
    stepCount: 1,
    resolution: 'Exact first post-release natural-heartbeat regression on the Phase 1 metering release. Hotfix PR #1594 merged as b2fd1087cf9ea1f39157d5012416898bf839838f and is included in deployed release commit b5e0248095ff46fc4933b48b5b759b023c206d50 (Worker version 8f5275e9-20aa-4721-89b1-2a339e3a837c; Workflow version 48986623-1e17-47c2-87a5-c4cc902e58e3). The next natural heartbeat at 01:15 completed successfully with 36 steps. The exact 00:15 failure remains in the historical allowlist solely to reconcile retained Cloudflare history; the repair is confirmed.'
  }),

  Object.freeze({
    id: 'rusty-online-20261231054500000',
    versionId: 'da65d955-0d89-409b-89d5-fac30d2faa50',
    scheduledAt: '2026-12-31T05:45:00.000Z',
    workProfile: 'b',
    startedAt: '2026-12-31T05:45:50.647Z',
    endedAt: '2026-12-31T05:45:52.654Z',
    errorName: 'Error',
    errorMessage: 'D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.',
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261231054500000:initialize-1'
    ],
    failedStepErrorName: 'D1DailyGovernorError',
    failedStepErrorMessage: 'Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.',
    resolution: 'Exact Cloudflare-read-back Workflow admission failure on Worker version d9035d8e-8cb4-4d2d-844d-a649979ecad5, deployed at 05:02:45Z before PR #1668 merged its exact three-part unsuffixed initialization classifier repair at 08:58:08Z. The application supplies the unsuffixed :initialize name; The Cloudflare persisted -1 suffix is a display/attempt suffix, not the classifier input. PR #1668 contains the runtime repair. This historical instance remains errored and conservatively charged at the 49-step reserve.'
  }),
  Object.freeze({
    id: 'rusty-online-20261231064500000',
    versionId: 'da65d955-0d89-409b-89d5-fac30d2faa50',
    scheduledAt: '2026-12-31T06:45:00.000Z',
    workProfile: 'b',
    startedAt: '2026-12-31T06:45:52.212Z',
    endedAt: '2026-12-31T06:45:55.077Z',
    errorName: 'Error',
    errorMessage: 'D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.',
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261231064500000:initialize-1'
    ],
    failedStepErrorName: 'D1DailyGovernorError',
    failedStepErrorMessage: 'Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.',
    resolution: 'Exact Cloudflare-read-back Workflow admission failure on Worker version d9035d8e-8cb4-4d2d-844d-a649979ecad5, deployed at 05:02:45Z before PR #1668 merged its exact three-part unsuffixed initialization classifier repair at 08:58:08Z. The application supplies the unsuffixed :initialize name; The Cloudflare persisted -1 suffix is a display/attempt suffix, not the classifier input. PR #1668 contains the runtime repair. This historical instance remains errored and conservatively charged at the 49-step reserve.'
  }),
  Object.freeze({
    id: 'rusty-online-20261231081500000',
    versionId: 'da65d955-0d89-409b-89d5-fac30d2faa50',
    scheduledAt: '2026-12-31T08:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-31T08:15:52.129Z',
    endedAt: '2026-12-31T08:15:54.827Z',
    errorName: 'Error',
    errorMessage: 'D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.',
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261231081500000:initialize-1'
    ],
    failedStepErrorName: 'D1DailyGovernorError',
    failedStepErrorMessage: 'Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.',
    resolution: 'Exact Cloudflare-read-back Workflow admission failure on Worker version d9035d8e-8cb4-4d2d-844d-a649979ecad5, deployed at 05:02:45Z before PR #1668 merged its exact three-part unsuffixed initialization classifier repair at 08:58:08Z. The application supplies the unsuffixed :initialize name; The Cloudflare persisted -1 suffix is a display/attempt suffix, not the classifier input. PR #1668 contains the runtime repair. This historical instance remains errored and conservatively charged at the 49-step reserve.'
  }),
  Object.freeze({
    id: 'rusty-online-20261231091500000',
    versionId: 'da65d955-0d89-409b-89d5-fac30d2faa50',
    scheduledAt: '2026-12-31T09:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-31T09:15:50.965Z',
    endedAt: '2026-12-31T09:15:52.712Z',
    errorName: 'Error',
    errorMessage: 'D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.',
    stepCount: 4,
    failedStepNames: [
      'rusty-research:rusty-online-20261231091500000:initialize-1'
    ],
    failedStepErrorName: 'D1DailyGovernorError',
    failedStepErrorMessage: 'Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.',
    resolution: 'Exact Cloudflare-read-back Workflow admission failure on Worker version d9035d8e-8cb4-4d2d-844d-a649979ecad5, deployed at 05:02:45Z before PR #1668 merged its exact three-part unsuffixed initialization classifier repair at 08:58:08Z. The application supplies the unsuffixed :initialize name; The Cloudflare persisted -1 suffix is a display/attempt suffix, not the classifier input. PR #1668 contains the runtime repair. This historical instance remains errored and conservatively charged at the 49-step reserve.'
  }),
  Object.freeze({
    id: 'rusty-online-20261231101500000',
    versionId: '83c16c75-d919-4dc9-861a-8c44584d97cc',
    scheduledAt: '2026-12-31T10:15:00.000Z',
    workProfile: 'a',
    startedAt: '2026-12-31T10:15:50.727Z',
    endedAt: '2026-12-31T10:16:09.797Z',
    errorName: 'Error',
    errorMessage: 'd1-query-cost-bound-violated:query=research-record-upsert,read=2/1,written=4/7',
    stepCount: 28,
    failedSteps: [
      {
        name: 'rusty-online-20261231101500000:24:notification-page:no-unit-1',
        errorName: 'Error',
        errorMessage: 'd1-query-cost-bound-violated:query=research-record-upsert,read=2/1,written=4/7'
      },
      {
        name: 'rusty-research:rusty-online-20261231101500000:failure-report-1',
        errorName: 'D1DailyGovernorError',
        errorMessage: 'Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.'
      },
      {
        name: 'rusty-d1-governor-settle-v1-1',
        errorName: 'D1DailyGovernorError',
        errorMessage: 'Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.'
      }
    ],
    resolution: 'Exact Cloudflare readback identifies the under-reserved research-record-upsert query (2 reads / 7 writes observed against 1 / 7). Candidate head 3f3fe891a240a837c9285558abcf2d5f181c457e corrects the bound to 2 / 7 and has a regression assertion. This source correction is candidate-only and not live-proven. The historical instance remains errored and fully charged at the 49-step conservative reserve.'
  })
]);

function safeWorkflowDiagnosticText(value, maxLength = 320) {
  if (typeof value !== 'string') return null;
  return value
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/giu, 'Bearer [REDACTED]')
    .replace(/\b((?:api[_-]?key|token|secret|password))\s*[:=]\s*["']?[^,\s"' }]+/giu, '$1=[REDACTED]')
    .slice(0, maxLength);
}

export function summarizeErroredWorkflowInstance(instance, listEntry = null) {
  const failedSteps = Array.isArray(instance?.steps)
    ? instance.steps.filter(step => step?.success === false).slice(0, 5).map(step => ({
      name: safeWorkflowDiagnosticText(step?.name, 180),
      errors: Array.isArray(step?.attempts)
        ? step.attempts.filter(attempt => attempt?.success === false).slice(0, 3).map(attempt => ({
          name: safeWorkflowDiagnosticText(attempt?.error?.name, 100),
          message: safeWorkflowDiagnosticText(attempt?.error?.message, 320)
        }))
        : []
    }))
    : [];
  return {
    id: safeWorkflowDiagnosticText(instance?.params?.heartbeatId, 100) ??
      safeWorkflowDiagnosticText(listEntry?.id, 100),
    listStatus: safeWorkflowDiagnosticText(listEntry?.status, 40),
    createdOn: safeWorkflowDiagnosticText(listEntry?.created_on, 50),
    detailStatus: safeWorkflowDiagnosticText(instance?.status, 40),
    versionId: safeWorkflowDiagnosticText(instance?.versionId, 80),
    scheduledAt: safeWorkflowDiagnosticText(instance?.params?.scheduledAt, 50),
    workProfile: safeWorkflowDiagnosticText(instance?.params?.workProfile, 20),
    triggerSource: safeWorkflowDiagnosticText(instance?.trigger?.source, 40),
    startedAt: safeWorkflowDiagnosticText(instance?.start, 50),
    endedAt: safeWorkflowDiagnosticText(instance?.end, 50),
    error: {
      name: safeWorkflowDiagnosticText(instance?.error?.name, 100),
      message: safeWorkflowDiagnosticText(instance?.error?.message, 320)
    },
    stepCount: Number.isSafeInteger(instance?.step_count) ? instance.step_count : null,
    failedSteps
  };
}

export function verifyHistoricalWorkflowInstance(instance, expected, until) {
  const endedAt = Date.parse(instance?.end ?? '');
  const untilAt = Date.parse(until ?? '');
  const expectedFailedSteps = Array.isArray(expected.failedSteps) ? expected.failedSteps : null;
  const expectedFailedStepNames = Array.isArray(expected.failedStepNames)
    ? expected.failedStepNames
    : expected.failedStepName ? [expected.failedStepName] : [];
  const hasFailedStepConstraint = expectedFailedSteps !== null ||
    Array.isArray(expected.failedStepNames) || Boolean(expected.failedStepName);
  const failedStepsMatch = expectedFailedSteps !== null
    ? (
      Array.isArray(instance?.steps) &&
      instance.steps.filter(step => step?.success === false).length === expectedFailedSteps.length &&
      new Set(expectedFailedSteps.map(step => step.name)).size === expectedFailedSteps.length &&
      expectedFailedSteps.every(expectedStep => instance.steps.some(step =>
        step?.name === expectedStep.name &&
        step?.success === false &&
        Array.isArray(step?.attempts) &&
        step.attempts.some(attempt =>
          attempt?.success === false &&
          attempt?.error?.name === expectedStep.errorName &&
          attempt?.error?.message === expectedStep.errorMessage
        )
      ))
    )
    : !hasFailedStepConstraint || (
      Array.isArray(instance?.steps) &&
      instance.steps.filter(step => step?.success === false).length === expectedFailedStepNames.length &&
      expectedFailedStepNames.every(expectedStepName => instance.steps.some(step =>
        step?.name === expectedStepName &&
        step?.success === false &&
        Array.isArray(step?.attempts) &&
        step.attempts.some(attempt =>
          attempt?.success === false &&
          attempt?.error?.name === (expected.failedStepErrorName ?? expected.errorName) &&
          attempt?.error?.message === (expected.failedStepErrorMessage ?? expected.errorMessage)
        )
      ))
    );
  requireCondition(
    instance?.params?.heartbeatId === expected.id &&
    instance?.params?.scheduledAt === expected.scheduledAt &&
    (!expected.workProfile || instance?.params?.workProfile === expected.workProfile) &&
    instance?.trigger?.source === 'binding' &&
    instance?.versionId === expected.versionId &&
    instance?.status === 'errored' &&
    instance?.success === false &&
    instance?.error?.name === expected.errorName &&
    instance?.error?.message === expected.errorMessage &&
    instance?.step_count === expected.stepCount &&
    (!expected.startedAt || instance?.start === expected.startedAt) &&
    (!expected.endedAt || instance?.end === expected.endedAt) &&
    failedStepsMatch &&
    Number.isFinite(endedAt) &&
    Number.isFinite(untilAt) &&
    endedAt <= untilAt,
    'Cloudflare historical Workflow failure does not match an exact approved historical incident.'
  );
  return expected.id;
}

export const FREE_PLAN_LIMITS = Object.freeze({
  workersAiNeuronsPerDay: 10_000,
  workersAiWorkingLimit: 6_821,
  workersRequestsPerDay: 100_000,
  workersRequestsWorkingLimit: 75_000,
  // Keep Cloudflare's configured Free-plan CPU override at 10 ms.
  workerCpuLimitMs: 10,
  // Owner-approved measured CPU acceptance is strictly below 10 ms.
  workerCpuAcceptanceLimitMs: 10,
  workerCronCpuP95WorkingLimitMs: 10,
  workerCronCpuLookbackHours: 48,
  workerCronCpuIngestionDelayMinutes: 10,
  workflowCpuLookbackHours: 6,
  workflowStepsPerDay: 3_000,
  workflowStepsWorkingLimit: 2_400,
  // The 48-step envelope is followed by one durable PostHog summary step.
  workflowStepsPerHeartbeat: 49,
  heartbeatsPerDay: 48,
  workflowSubrequestsPerInstance: 50,
  workflowSubrequestsWorkingLimit: 49,
  workflowTelemetrySubrequestsPerInstance: 1
});

const ACCOUNT_ANALYTICS_QUERY = `
query($accountTag: String!, $start: Time!, $end: Time!, $cpuUntil: Time!, $workflowCpuStart: Time!) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      aiInferenceAdaptiveGroups(
        limit: 100,
        filter: { datetime_geq: $start, datetime_lt: $end }
      ) { sum { totalNeurons } }
      workersInvocationsAdaptive(
        limit: 1000,
        filter: { datetime_geq: $start, datetime_lt: $end }
      ) { sum { requests } }
      rustyWorkerInvocationsAdaptive: workersInvocationsAdaptive(
        limit: 1000,
        filter: {
          scriptName: "rusty-moltbook-live",
          datetime_geq: $workflowCpuStart,
          datetime_lt: $cpuUntil
        }
      ) {
        sum { requests errors }
        quantiles { cpuTimeP95 cpuTimeP999 }
        dimensions { datetime scriptName status eventType }
      }
      rustyWorkflowEvents: workflowsAdaptive(
        limit: 1000,
        filter: {
          workflowName: "rusty-research-workflow",
          datetime_geq: $workflowCpuStart,
          datetime_lt: $cpuUntil
        }
      ) {
        cpuTime
        datetime
        eventType
        instanceId
        stepCount
        sampleInterval
        workflowName
      }
    }
  }
}`;

// Filter by the actual scheduled Cron timestamp, not the analytics ingestion timestamp.
// This preserves the exact scheduled minute when Cloudflare records a delayed invocation.
export const SCHEDULED_CPU_ANALYTICS_QUERY = `
query($accountTag: String!, $cpuStart: Time!, $cpuUntil: Time!) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      workersInvocationsScheduled(
        limit: 1000,
        filter: {
          scriptName: "rusty-moltbook-live",
          scheduledDatetime_geq: $cpuStart,
          scheduledDatetime_lt: $cpuUntil
        },
        orderBy: [datetime_ASC]
      ) {
        cpuTimeUs
        datetime
        scheduledDatetime
        scriptName
        status
        cron
      }
    }
  }
}`;

export const ADAPTIVE_CRON_CPU_ANALYTICS_QUERY = `
query($accountTag: String!, $cpuStart: Time!, $cpuUntil: Time!) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      rustyAdaptiveCronRecovery: workersInvocationsAdaptive(
        limit: 10,
        filter: {
          scriptName: "rusty-moltbook-live",
          datetime_geq: $cpuStart,
          datetime_lt: $cpuUntil
        }
      ) {
        sum { requests errors }
        quantiles { cpuTimeP95 cpuTimeP999 }
        dimensions { datetime scriptName status eventType }
      }
    }
  }
}`;

function safeAnalyticsNumber(value, field) {
  requireCondition(typeof value === 'number' && Number.isFinite(value) && value >= 0,
    `Cloudflare returned a missing or invalid ${field} value.`);
  return value;
}

function safeAnalyticsInteger(value, field) {
  requireCondition(Number.isSafeInteger(value) && value >= 0,
    `Cloudflare returned a missing or invalid ${field} count.`);
  return value;
}

async function fetchCompleteCurrentErroredWorkflowInstances(fetchImpl, accountId, headers, sleep) {
  let lastDiagnostics = null;
  for (let attempt = 1; attempt <= MAX_ERRORED_WORKFLOW_LIST_ATTEMPTS; attempt += 1) {
    const response = await requestCloudflareJson(fetchImpl,
      CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) +
        '/workflows/' + encodeURIComponent(EXPECTED_WORKFLOW_NAME) +
        '/instances?per_page=100&status=errored',
      { method: 'GET', headers },
      'current errored Workflow instances');
    const instances = response?.result;
    const reportedCount = Number.isSafeInteger(response?.result_info?.count) &&
      response.result_info.count >= 0
      ? response.result_info.count
      : null;
    const returnedCount = Array.isArray(instances) ? instances.length : null;
    const hasCursor = Boolean(response?.result_info?.cursor);
    const complete = response?.success === true &&
      Array.isArray(instances) &&
      reportedCount === returnedCount &&
      !hasCursor &&
      instances.every(instance => typeof instance?.id === 'string' &&
        /^rusty-online-[0-9]{17}$/u.test(instance.id) &&
        instance.status === 'errored' &&
        instance.trigger_source === 'binding') &&
      new Set(instances.map(instance => instance.id)).size === instances.length;
    if (complete) return instances;
    lastDiagnostics = {
      success: response?.success === true,
      reportedCount,
      returnedCount,
      hasCursor
    };
    if (attempt < MAX_ERRORED_WORKFLOW_LIST_ATTEMPTS) {
      await sleep(ERRORED_WORKFLOW_LIST_RETRY_DELAY_MS);
    }
  }
  throw new Error(
    'Cloudflare did not return a complete current errored Workflow instance list after ' +
    MAX_ERRORED_WORKFLOW_LIST_ATTEMPTS + ' bounded attempts (reported ' +
    (lastDiagnostics.reportedCount ?? 'invalid-or-missing') + ', returned ' +
    (lastDiagnostics.returnedCount ?? 'invalid-or-missing') + ', cursor=' +
    lastDiagnostics.hasCursor + ', success=' + lastDiagnostics.success +
    '); release reserve check fails closed.'
  );
}

async function fetchCompleteCurrentActiveWorkflowInstances(fetchImpl, accountId, headers, status) {
  const response = await requestCloudflareJson(fetchImpl,
    CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) +
      '/workflows/' + encodeURIComponent(EXPECTED_WORKFLOW_NAME) +
      '/instances?per_page=100&status=' + encodeURIComponent(status),
    { method: 'GET', headers },
    'current ' + status + ' Workflow instances');
  const instances = response?.result;
  const count = Number.isSafeInteger(response?.result_info?.count)
    ? response.result_info.count : null;
  const totalCount = Number.isSafeInteger(response?.result_info?.total_count)
    ? response.result_info.total_count : null;
  requireCondition(response?.success === true && Array.isArray(instances) &&
    count === instances.length && totalCount === instances.length &&
    !response?.result_info?.cursor,
  'Cloudflare current ' + status + ' Workflow instance list is incomplete; release reserve check fails closed.');
  const seen = new Set();
  for (const instance of instances) {
    const created = Date.parse(instance?.created_on ?? '');
    requireCondition(typeof instance?.id === 'string' &&
      /^rusty-online-[0-9]{17}$/u.test(instance.id) &&
      instance.status === status &&
      instance.trigger_source === 'binding' &&
      Number.isFinite(created) &&
      [15, 16, 45, 46].includes(new Date(created).getUTCMinutes()) &&
      !seen.has(instance.id),
    'Cloudflare current ' + status + ' Workflow instance list contains an invalid or non-natural instance; release reserve check fails closed.');
    seen.add(instance.id);
  }
  return instances;
}

export async function requestCloudflareJson(fetchImpl, url, options, label) {
  const isGraphqlPost = url.endsWith('/graphql') &&
    String(options?.method ?? 'GET').toUpperCase() === 'POST';
  const requestOptions = isGraphqlPost
    ? {
      ...options,
      cache: 'no-store',
      headers: {
        ...options.headers,
        'Cache-Control': 'no-cache, no-store, max-age=0',
        Pragma: 'no-cache'
      }
    }
    : options;
  const response = await fetchImpl(url, requestOptions);
  requireCondition(response && response.ok === true,
    `Cloudflare ${label} request failed (HTTP ${response?.status ?? 'unknown'}); Free-reserve check fails closed.`);
  if (isGraphqlPost && label.includes('scheduled Worker CPU')) {
    const cacheStatus = response.headers?.get?.('cf-cache-status') ?? 'not-reported';
    const cacheAge = response.headers?.get?.('age') ?? 'not-reported';
    console.error(`[rusty-release] ${label} response cache status: ${cacheStatus}; age: ${cacheAge}.`);
  }
  return response.json();
}

function summarizeTargetedScheduledSlots(groups) {
  const slots = [...new Set(groups.flatMap(group => {
    const timestamp = Date.parse(group?.scheduledDatetime ?? '');
    return Number.isFinite(timestamp) ? [Math.floor(timestamp / 60_000) * 60_000] : [];
  }))].sort((left, right) => left - right);
  if (slots.length === 0) return 'none';
  const shown = slots.slice(0, 4).map(slot => new Date(slot).toISOString()).join(', ');
  return slots.length > 4 ? `${shown}, +${slots.length - 4} more` : shown;
}


async function recoverMissingScheduledCpuSlots(fetchImpl, url, analyticsHeaders, restHeaders, accountId, window, windowNumber, response, {
  sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)),
  maxTargetedAttempts = 3,
  targetedRetryDelayMs = 20_000,
  adaptiveRecoveryBudget = { remaining: MAX_ADAPTIVE_CRON_RECOVERIES_PER_RELEASE },
  enforceCpuAcceptance = true
} = {}) {
  const errors = response?.errors;
  requireCondition(errors == null || (Array.isArray(errors) && errors.length === 0),
    'Cloudflare scheduled CPU analytics window ' + windowNumber + ' returned GraphQL errors; Free-reserve check fails closed.');
  const accounts = response?.data?.viewer?.accounts;
  requireCondition(Array.isArray(accounts) && accounts.length === 1,
    'Cloudflare scheduled CPU analytics window ' + windowNumber + ' did not return exactly one account.');
  const groups = accounts[0]?.workersInvocationsScheduled;
  requireCondition(Array.isArray(groups),
    'Cloudflare scheduled CPU analytics window ' + windowNumber + ' omitted the Cron history.');
  requireCondition(typeof sleep === 'function', 'targeted CPU lookup sleep must be a function.');
  requireCondition(Number.isSafeInteger(maxTargetedAttempts) && maxTargetedAttempts > 0,
    'targeted CPU lookup attempts must be a positive integer.');
  requireCondition(Number.isSafeInteger(targetedRetryDelayMs) && targetedRetryDelayMs >= 0,
    'targeted CPU lookup retry delay must be a non-negative integer.');
  const expectedSlots = expectedNaturalCronSlots(window.from, window.to);
  if (groups.length >= expectedSlots.size) return response;

  const receivedSlots = new Set(groups.flatMap(group => {
    const scheduledTimestamp = Date.parse(group?.scheduledDatetime ?? '');
    return Number.isFinite(scheduledTimestamp) ? [Math.floor(scheduledTimestamp / 60_000)] : [];
  }));
  const missingSlots = [...expectedSlots].filter(slot => !receivedSlots.has(slot));
  requireCondition(missingSlots.length === expectedSlots.size - groups.length && missingSlots.length === 1,
    'Cloudflare scheduled CPU window ' + windowNumber + ' returned ' + groups.length + '/' +
    expectedSlots.size + ' rows with ' + missingSlots.length +
    ' missing slots; exactly one uniquely recoverable slot is permitted.');
  console.error('[rusty-release] scheduled CPU window ' + windowNumber + ': received ' +
    groups.length + '/' + expectedSlots.size + '; exact-minute targeted lookup required for ' +
    new Date(missingSlots[0] * 60_000).toISOString() + '.');

  const recoveredGroups = [...groups];
  for (const slot of missingSlots) {
    const scheduledAt = slot * 60_000;
    const exactLookupStart = formatCloudflareGraphqlTime(scheduledAt);
    const exactLookupUntil = formatCloudflareGraphqlTime(scheduledAt + 60_000);
    let recovered = null;
    for (let attempt = 1; attempt <= maxTargetedAttempts; attempt += 1) {
      const lookupResponse = await requestCloudflareJson(fetchImpl, url, {
        method: 'POST',
        headers: analyticsHeaders,
        body: JSON.stringify({
          query: SCHEDULED_CPU_ANALYTICS_QUERY,
          variables: {
            accountTag: accountId.trim(),
            cpuStart: exactLookupStart,
            cpuUntil: exactLookupUntil
          }
        })
      }, 'targeted scheduled Worker CPU lookup');
      const lookupErrors = lookupResponse?.errors;
      requireCondition(lookupErrors == null || (Array.isArray(lookupErrors) && lookupErrors.length === 0),
        'Targeted Cloudflare CPU lookup for ' + new Date(scheduledAt).toISOString() +
        ' returned GraphQL errors; Free-reserve check fails closed.');
      const lookupAccounts = lookupResponse?.data?.viewer?.accounts;
      requireCondition(Array.isArray(lookupAccounts) && lookupAccounts.length === 1,
        'Targeted Cloudflare CPU lookup for ' + new Date(scheduledAt).toISOString() +
        ' did not return exactly one account.');
      const lookupGroups = lookupAccounts[0]?.workersInvocationsScheduled;
      requireCondition(Array.isArray(lookupGroups),
        'Targeted Cloudflare CPU lookup for ' + new Date(scheduledAt).toISOString() +
        ' omitted scheduled records.');
      requireCondition(lookupGroups.length < 1000,
        'Targeted exact-minute Cloudflare CPU lookup for ' + new Date(scheduledAt).toISOString() +
        ' reached the 1,000-row cap; completeness cannot be verified.');
      const workerGroups = lookupGroups.filter(group => group?.scriptName === EXPECTED_WORKER_SCRIPT_NAME);
      const validTimestampCount = workerGroups.filter(group =>
        Number.isFinite(Date.parse(group?.scheduledDatetime ?? ''))
      ).length;
      const matches = workerGroups.filter(group => {
        const timestamp = Date.parse(group?.scheduledDatetime ?? '');
        return Number.isFinite(timestamp) && Math.floor(timestamp / 60_000) === slot;
      });
      console.error('[rusty-release] exact-minute scheduled CPU lookup for ' +
        new Date(scheduledAt).toISOString() + ' attempt ' + attempt + '/' + maxTargetedAttempts +
        ': ' + matches.length + '/1 exact Rusty matches (' + workerGroups.length +
        ' Rusty rows; ' + validTimestampCount + ' valid timestamps; slots [' +
        summarizeTargetedScheduledSlots(workerGroups) + ']; query window [' +
        exactLookupStart + ', ' + exactLookupUntil + ')).');
      requireCondition(matches.length <= 1,
        'Targeted Cloudflare CPU lookup for missing slot ' + new Date(scheduledAt).toISOString() +
        ' returned ' + matches.length + ' matching actual records; exactly one is required.');
      if (matches.length === 1) {
        recovered = matches[0];
        break;
      }
      if (attempt === maxTargetedAttempts) {
        console.error('[rusty-release] three exact-minute scheduled reads exhausted for ' +
          new Date(scheduledAt).toISOString() + '; checking exact Workflow plus adaptive Cron evidence.');
        requireCondition(adaptiveRecoveryBudget &&
          Number.isSafeInteger(adaptiveRecoveryBudget.remaining) &&
          adaptiveRecoveryBudget.remaining > 0,
        'Adaptive Cron recovery budget exhausted; only one exact-minute adaptive lookup is permitted per release.');
        adaptiveRecoveryBudget.remaining -= 1;
        recovered = await recoverScheduledCpuSlotFromAdaptiveCron(
          fetchImpl, url, analyticsHeaders, restHeaders, accountId, scheduledAt,
          { enforceCpuAcceptance }
        );
        break;
      }
      await sleep(targetedRetryDelayMs);
    }
    requireCondition(recovered !== null,
      'Exact-minute scheduled and adaptive Cron evidence did not recover the missing slot ' +
      new Date(scheduledAt).toISOString() + '.');
    recoveredGroups.push(recovered);
    console.error('[rusty-release] exact slot ' + new Date(scheduledAt).toISOString() +
      ' recovered from ' + (recovered.evidenceSource ?? 'scheduled analytics') + '.');
  }
  requireCondition(recoveredGroups.length === expectedSlots.size,
    'Targeted Cloudflare CPU lookup did not restore the complete ' + expectedSlots.size + '-slot window.');
  return {
    ...response,
    data: {
      ...response.data,
      viewer: {
        ...response.data.viewer,
        accounts: accounts.map(account => ({
          ...account,
          workersInvocationsScheduled: recoveredGroups
        }))
      }
    }
  };
}

function expectedRustyHeartbeatId(scheduledAt) {
  const compact = new Date(scheduledAt).toISOString()
    .replace(/[-:T]/gu, '')
    .replace(/\.\d{3}Z$/u, '000');
  return 'rusty-online-' + compact;
}

async function recoverScheduledCpuSlotFromAdaptiveCron(fetchImpl, url, analyticsHeaders, restHeaders, accountId, scheduledAt, {
  enforceCpuAcceptance = true
} = {}) {
  const expectedSlot = Math.floor(scheduledAt / 60_000);
  const heartbeatId = expectedRustyHeartbeatId(scheduledAt);
  const workflowInstanceUrl = CLOUDFLARE_API_BASE + '/accounts/' +
    encodeURIComponent(accountId.trim()) + '/workflows/' + encodeURIComponent(EXPECTED_WORKFLOW_NAME) +
    '/instances/' + encodeURIComponent(heartbeatId) + '?simple=true';
  let workflowInstance;
  try {
    workflowInstance = await requestCloudflareJson(fetchImpl, workflowInstanceUrl, {
      method: 'GET',
      headers: restHeaders
    }, 'exact Workflow instance lookup');
  } catch (error) {
    throw new Error('Cloudflare exact Workflow instance lookup for ' + heartbeatId +
      ' failed; Workflows Read permission is required. ' + error.message);
  }
  const workflow = workflowInstance?.result;
  const workflowInstanceStartMs = Date.parse(workflow?.start ?? '');
  const workflowInstanceEndMs = Date.parse(workflow?.end ?? '');
  const workflowInstanceScheduledAt = Date.parse(workflow?.params?.scheduledAt ?? '');
  requireCondition(
    workflowInstance?.success === true &&
    workflow?.status === 'complete' &&
    workflow?.params?.heartbeatId === heartbeatId &&
    ['a', 'b'].includes(workflow?.params?.workProfile) &&
    workflowInstanceScheduledAt === scheduledAt &&
    Number.isFinite(workflowInstanceStartMs) &&
    workflowInstanceStartMs >= scheduledAt &&
    workflowInstanceStartMs < scheduledAt + 60_000 &&
    Number.isFinite(workflowInstanceEndMs) &&
    workflowInstanceEndMs >= workflowInstanceStartMs,
    'Cloudflare Workflow instance did not confirm one completed, successful natural Rusty heartbeat ' +
    heartbeatId + ' at its exact scheduled minute.'
  );

  const lookupStart = formatCloudflareGraphqlTime(scheduledAt);
  const lookupUntil = formatCloudflareGraphqlTime(scheduledAt + 60_000);
  const adaptiveResponse = await requestCloudflareJson(fetchImpl, url, {
    method: 'POST',
    headers: analyticsHeaders,
    body: JSON.stringify({
      query: ADAPTIVE_CRON_CPU_ANALYTICS_QUERY,
      variables: {
        accountTag: accountId.trim(),
        cpuStart: lookupStart,
        cpuUntil: lookupUntil
      }
    })
  }, 'targeted adaptive Cron CPU lookup');
  const adaptiveErrors = adaptiveResponse?.errors;
  requireCondition(adaptiveErrors == null ||
    (Array.isArray(adaptiveErrors) && adaptiveErrors.length === 0),
  'Targeted adaptive Cron CPU lookup for ' + heartbeatId +
    ' returned GraphQL errors; Free-reserve check fails closed.');
  const adaptiveAccounts = adaptiveResponse?.data?.viewer?.accounts;
  requireCondition(Array.isArray(adaptiveAccounts) && adaptiveAccounts.length === 1,
    'Targeted adaptive Cron CPU lookup for ' + heartbeatId +
    ' did not return exactly one account.');
  const adaptiveGroups = adaptiveAccounts[0]?.rustyAdaptiveCronRecovery;
  requireCondition(Array.isArray(adaptiveGroups),
    'Targeted adaptive Cron CPU lookup for ' + heartbeatId + ' omitted invocation groups.');
  requireCondition(adaptiveGroups.length < 10,
    'Targeted adaptive Cron CPU lookup for ' + heartbeatId +
    ' reached the 10-group cap; completeness cannot be verified.');
  requireCondition(adaptiveGroups.every(group =>
    group?.dimensions?.scriptName === EXPECTED_WORKER_SCRIPT_NAME
  ), 'Targeted adaptive Cron CPU lookup returned an unexpected Worker group.');

  const cronGroups = adaptiveGroups.filter(group =>
    group?.dimensions?.eventType === 'cron'
  );
  requireCondition(cronGroups.length === 1,
    'Targeted adaptive Cron CPU lookup for ' + heartbeatId + ' returned ' +
    cronGroups.length + ' Cron groups; exactly one is required.');
  const cronGroup = cronGroups[0];
  const invocationTimestamp = Date.parse(cronGroup?.dimensions?.datetime ?? '');
  requireCondition(
    cronGroup?.dimensions?.status === 'success' &&
    Number.isFinite(invocationTimestamp) &&
    Math.floor(invocationTimestamp / 60_000) === expectedSlot,
    'Adaptive Cron group did not match the exact successful scheduled minute for ' + heartbeatId + '.'
  );
  const requests = safeAnalyticsInteger(cronGroup?.sum?.requests, 'adaptive Cron request');
  const errors = safeAnalyticsInteger(cronGroup?.sum?.errors, 'adaptive Cron error');
  const cpuP95Us = safeAnalyticsInteger(cronGroup?.quantiles?.cpuTimeP95, 'adaptive Cron CPU p95');
  const cpuP999Us = safeAnalyticsInteger(cronGroup?.quantiles?.cpuTimeP999, 'adaptive Cron CPU p99.9');
  requireCondition(requests === 1 && errors === 0,
    'Adaptive Cron group for ' + heartbeatId + ' must contain exactly one request and zero errors.');
  requireCondition(cpuP95Us === cpuP999Us && (!enforceCpuAcceptance || cpuP95Us < 10_000),
    'Adaptive Cron group for ' + heartbeatId +
    (enforceCpuAcceptance
      ? ' must have matching p95/p99.9 CPU below 10 ms.'
      : ' must have matching p95/p99.9 CPU values; strict CPU acceptance is deferred until post-deployment evidence.'));
  console.error('[rusty-release] exact Workflow + adaptive Cron evidence recovered ' + heartbeatId +
    ': 1 request, 0 errors, CPU ' + cpuP95Us + 'µs (' +
    (cpuP95Us / 1_000).toFixed(3) + ' ms), event timestamp ' +
    new Date(invocationTimestamp).toISOString() + ', Workflow start ' +
    new Date(workflowInstanceStartMs).toISOString() + '.');

  return {
    cpuTimeUs: cpuP95Us,
    datetime: new Date(invocationTimestamp).toISOString(),
    scheduledDatetime: new Date(scheduledAt).toISOString(),
    scriptName: EXPECTED_WORKER_SCRIPT_NAME,
    status: 'success',
    cron: EXPECTED_CRON_SCHEDULE,
    evidenceSource: 'workers-invocations-adaptive',
    heartbeatId
  };
}

function mergeScheduledCpuAnalytics(accountAnalyticsResponse, scheduledCpuResponses, scheduledCpuWindows) {
  const accountErrors = accountAnalyticsResponse?.errors;
  requireCondition(accountErrors == null || (Array.isArray(accountErrors) && accountErrors.length === 0),
    'Cloudflare account analytics returned GraphQL errors; Free-reserve check fails closed.');
  const accounts = accountAnalyticsResponse?.data?.viewer?.accounts;
  requireCondition(Array.isArray(accounts) && accounts.length === 1 &&
    Array.isArray(scheduledCpuResponses) && scheduledCpuResponses.length === 2 &&
    Array.isArray(scheduledCpuWindows) && scheduledCpuWindows.length === 2,
  'Cloudflare scheduled CPU analytics did not return the two expected query windows; Free-reserve check fails closed.');
  const scheduledCpuGroups = scheduledCpuResponses.flatMap((response, index) => {
    const errors = response?.errors;
    requireCondition(errors == null || (Array.isArray(errors) && errors.length === 0),
      'Cloudflare scheduled CPU analytics returned GraphQL errors; Free-reserve check fails closed.');
    const scheduledAccounts = response?.data?.viewer?.accounts;
    requireCondition(Array.isArray(scheduledAccounts) && scheduledAccounts.length === 1,
      'Cloudflare scheduled CPU analytics did not return exactly one account; Free-reserve check fails closed.');
    const groups = scheduledAccounts[0]?.workersInvocationsScheduled;
    requireCondition(Array.isArray(groups),
      'Cloudflare scheduled CPU analytics omitted the Cron history; Free-reserve check fails closed.');
    const expectedCount = expectedNaturalCronSlots(
      scheduledCpuWindows[index].from,
      scheduledCpuWindows[index].to
    ).size;
    requireCondition(groups.length === expectedCount,
      `Cloudflare scheduled CPU analytics window ${index + 1} returned ${groups.length} of ${expectedCount} expected natural Cron rows; Free CPU compliance cannot be verified.`);
    return groups;
  });
  return {
    ...accountAnalyticsResponse,
    data: {
      ...accountAnalyticsResponse.data,
      viewer: {
        ...accountAnalyticsResponse.data.viewer,
        accounts: accounts.map(account => ({
          ...account,
          workersInvocationsScheduled: scheduledCpuGroups
        }))
      }
    }
  };
}

function percentile(values, percentileValue) {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.max(0, Math.ceil(percentileValue * sorted.length) - 1)];
}

export function minuteAlignedCpuWindow(now, {
  ingestionDelayMinutes = FREE_PLAN_LIMITS.workerCronCpuIngestionDelayMinutes,
  lookbackHours = FREE_PLAN_LIMITS.workerCronCpuLookbackHours
} = {}) {
  const timestamp = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(timestamp)) throw new TypeError('valid CPU history window timestamp required');
  if (!Number.isSafeInteger(ingestionDelayMinutes) || ingestionDelayMinutes < 0 || !Number.isSafeInteger(lookbackHours) || lookbackHours <= 0)
    throw new TypeError('valid CPU history window limits required');
  const cpuUntilMs = Math.floor((timestamp - ingestionDelayMinutes * 60_000) / 60_000) * 60_000;
  const cpuStartMs = cpuUntilMs - lookbackHours * 60 * 60_000;
  return { cpuStart: formatCloudflareGraphqlTime(cpuStartMs), cpuUntil: formatCloudflareGraphqlTime(cpuUntilMs) };
}

export function expectedNaturalCronSlots(from, until) {
  const fromMs = Date.parse(from);
  const untilMs = Date.parse(until);
  requireCondition(Number.isFinite(fromMs) && Number.isFinite(untilMs) && fromMs < untilMs,
    'Cloudflare scheduled CPU lookback window is invalid.');
  let cursor = Math.floor(fromMs / 60_000) * 60_000;
  while (cursor < fromMs || ![15, 45].includes(new Date(cursor).getUTCMinutes())) {
    cursor += 60_000;
  }
  const slots = new Set();
  while (cursor < untilMs) {
    slots.add(Math.floor(cursor / 60_000));
    cursor += 30 * 60_000;
  }
  return slots;
}

export function readWorkflowStepCpu(groups, {
  workflowCpuStart, cpuUntil, activationTimestamp, expectedCronSlots,
  verifiedHistoricalErroredWorkflowInstanceIds = [],
  verifiedPreWorkflowDeferredInstanceIds = [],
  enforceCpuAcceptance = true
}) {
  requireCondition(Array.isArray(groups) && groups.length > 0 && groups.length < 1000,
    'Cloudflare Workflows analytics does not include Workflow execution events; Workflow acceptance cannot be verified.');
  requireCondition(expectedCronSlots instanceof Set,
    'Cloudflare Workflow CPU expected natural-slot set is invalid.');
  const noNaturalSlotsSinceActivation = expectedCronSlots.size === 0;
  const expectedInstanceIds = new Set([...expectedCronSlots].map(slot => {
    const scheduledAt = new Date(slot * 60_000).toISOString();
    return 'rusty-online-' + scheduledAt.replace(/[-:.TZ]/gu, '');
  }));
  // The caller has independently verified each ID against the exact
  // Cloudflare Workflow instance, version, timestamps, error and failed step.
  // Exclude only those exact historical failures from successful-instance CPU
  // statistics; they remain visible in the reserve report and daily step count.
  const verifiedHistoricalIds = new Set(verifiedHistoricalErroredWorkflowInstanceIds);
  const verifiedPreWorkflowDeferredIds = new Set(verifiedPreWorkflowDeferredInstanceIds);
  requireCondition(verifiedPreWorkflowDeferredIds.size === verifiedPreWorkflowDeferredInstanceIds.length,
    'The exact pre-Workflow deferral allowlist contains duplicate instance IDs.');
  requireCondition([...verifiedPreWorkflowDeferredIds].every(id =>
    typeof id === 'string' && expectedInstanceIds.has(id)),
  'A verified pre-Workflow deferral does not match an expected natural Cron slot.');
  requireCondition([...verifiedPreWorkflowDeferredIds].every(id => !verifiedHistoricalIds.has(id)),
    'A natural Cron slot cannot be both a pre-Workflow deferral and an errored Workflow instance.');
  const historicalExpectedInstanceIds = new Set([...expectedInstanceIds]
    .filter(id => verifiedHistoricalIds.has(id)));
  const preWorkflowDeferredExpectedInstanceIds = new Set([...expectedInstanceIds]
    .filter(id => verifiedPreWorkflowDeferredIds.has(id)));
  const accountedForInstanceIds = new Set([
    ...historicalExpectedInstanceIds,
    ...preWorkflowDeferredExpectedInstanceIds
  ]);
  const measuredInstanceIds = new Set([...expectedInstanceIds]
    .filter(id => !accountedForInstanceIds.has(id)));
  // A natural Cron invocation may be absent from Workflow analytics only when
  // the exact pre-Workflow deferral is independently evidenced and allowlisted.
  // This never turns missing CPU into a pass; it records CPU as unavailable.
  // Every other missing/failed instance remains a hard release blocker.
  const allExpectedInstancesAreVerifiedNonStartsOrFailures =
    expectedInstanceIds.size > 0 &&
    measuredInstanceIds.size === 0 &&
    accountedForInstanceIds.size === expectedInstanceIds.size;
  requireCondition(noNaturalSlotsSinceActivation || measuredInstanceIds.size > 0 ||
    allExpectedInstancesAreVerifiedNonStartsOrFailures,
    'No successful natural Workflow instances remain and the missing samples are not fully explained by exact verified historical failures or pre-Workflow deferrals; CPU acceptance fails closed.');
  const instances = new Map();
  const failedEventTypes = new Set([
    'WORKFLOW_FAILURE', 'WORKFLOW_TERMINATED', 'ROLLBACK_START', 'ROLLBACK_FAILED',
    'STEP_FAILURE', 'ATTEMPT_FAILURE', 'ROLLBACK_STEP_START', 'ROLLBACK_STEP_FAILURE',
    'ROLLBACK_ATTEMPT_START', 'ROLLBACK_ATTEMPT_FAILURE'
  ]);
  const knownEventTypes = new Set([
    'WORKFLOW_QUEUED', 'WORKFLOW_START', 'WORKFLOW_RUNNING', 'WORKFLOW_SUCCESS',
    'STEP_START', 'STEP_SUCCESS', 'SLEEP_START', 'SLEEP_COMPLETE',
    'ATTEMPT_START', 'ATTEMPT_SUCCESS',
    'ROLLBACK_COMPLETE', 'ROLLBACK_STEP_SUCCESS', 'ROLLBACK_ATTEMPT_SUCCESS'
  ]);

  for (const [index, event] of groups.entries()) {
    requireCondition(event?.workflowName === EXPECTED_WORKFLOW_NAME,
      `Cloudflare Workflow CPU event ${index} belongs to an unexpected Workflow.`);
    const timestamp = Date.parse(event?.datetime ?? '');
    requireCondition(Number.isFinite(timestamp) && timestamp >= Date.parse(workflowCpuStart) &&
      timestamp < Date.parse(cpuUntil),
    `Cloudflare Workflow CPU event ${index} falls outside the requested lookback window.`);
    if (timestamp < activationTimestamp) continue;
    requireCondition(typeof event?.instanceId === 'string' &&
      expectedInstanceIds.has(event.instanceId),
    `Cloudflare Workflow CPU event ${index} does not belong to an expected natural Rusty heartbeat instance.`);
    // A verified historical failure is not a successful CPU sample. Ignore
    // every analytics row for that exact ID, but keep all other failures fatal.
    if (verifiedHistoricalIds.has(event.instanceId)) continue;
    requireCondition(!verifiedPreWorkflowDeferredIds.has(event.instanceId),
      `Cloudflare Workflow analytics unexpectedly contains pre-Workflow-deferred instance ${event.instanceId}.`);

    const instance = instances.get(event.instanceId) ?? {
      workflowSucceeded: false,
      stepStartIntervals: new Map(),
      stepSuccessIntervals: new Map(),
      stepStartCountsExact: true,
      stepSuccessCountsExact: true,
      expectedStepCount: null,
      completedStepCount: null,
      cpuMs: 0,
      cpuSampleCount: 0,
      cpuSamplesExact: true,
      cpuSampleIntervalMax: 1,
      perStepCpuSamples: [],
      perStepEvidenceComplete: true
    };
    if (failedEventTypes.has(event.eventType)) {
      throw new Error(`Cloudflare recorded failed Workflow event ${event.eventType} for natural instance ${event.instanceId}; Free CPU acceptance fails closed.`);
    }
    if (!knownEventTypes.has(event.eventType)) {
      throw new Error(`Cloudflare returned an unrecognized Workflow event type ${String(event.eventType)}; CPU acceptance fails closed.`);
    }

    const sampleInterval = safeAnalyticsInteger(event.sampleInterval, 'Workflow CPU sample interval');
    instance.cpuSampleIntervalMax = Math.max(instance.cpuSampleIntervalMax, sampleInterval);

    if (event.eventType === 'WORKFLOW_SUCCESS') {
      requireCondition(instance.workflowSucceeded !== true,
        `Cloudflare returned duplicate Workflow success events for natural instance ${event.instanceId}.`);
      instance.workflowSucceeded = true;
      // Raw stepCount is interval-local, not an instance total. The completion
      // interval may contain only the final step (or none); do not use this
      // row to infer how many steps the whole Workflow executed. Workflow
      // completion is independently checked against the natural instance list.
    } else if (event.eventType === 'WORKFLOW_RUNNING') {
      // The live account's raw workflowsAdaptive data reports CPU on
      // WORKFLOW_RUNNING rows. stepCount is interval-level work, not a
      // per-step CPU attribution; never turn these totals into per-step claims.
      const cpuMs = safeAnalyticsNumber(event.cpuTime, 'Workflow aggregate CPU milliseconds');
      instance.cpuMs += cpuMs;
      instance.cpuSampleCount += 1;
      if (sampleInterval !== 1) instance.cpuSamplesExact = false;
    } else if (event.eventType === 'STEP_START') {
      // The raw stepCount field is interval-local. Use STEP_START intervals
      // as the expected operation total and compare them with STEP_SUCCESS
      // intervals; WORKFLOW_SUCCESS.stepCount covers only its own interval.
      const operationsInSample = safeAnalyticsInteger(event.stepCount, 'Workflow started step operation count');
      requireCondition(operationsInSample > 0,
        `Cloudflare STEP_START event for ${event.instanceId} reported no step.do operations.`);
      const intervalKey = event.datetime;
      if (sampleInterval !== 1) {
        instance.stepStartCountsExact = false;
        instance.perStepEvidenceComplete = false;
      } else if (instance.stepStartIntervals.has(intervalKey)) {
        const previous = instance.stepStartIntervals.get(intervalKey);
        requireCondition(previous.stepCount === operationsInSample,
          `Cloudflare returned inconsistent started step.do counts for one timestamp interval in ${event.instanceId}.`);
        previous.duplicate = true;
        instance.perStepEvidenceComplete = false;
      } else {
        instance.stepStartIntervals.set(intervalKey, {
          stepCount: operationsInSample,
          duplicate: false
        });
      }
    } else if (event.eventType === 'STEP_SUCCESS') {
      // Each STEP_SUCCESS timestamp interval reports its own step.do count.
      // Repeated rows for an interval are deduplicated for counts but cannot
      // provide independent per-step CPU attribution.
      const operationsInSample = safeAnalyticsInteger(event.stepCount, 'Workflow step operation count');
      requireCondition(operationsInSample > 0,
        `Cloudflare STEP_SUCCESS event for ${event.instanceId} reported no step.do operations.`);
      const intervalKey = event.datetime;
      const cpuMs = safeAnalyticsNumber(event.cpuTime, 'Workflow step CPU milliseconds');
      if (sampleInterval !== 1) {
        instance.stepSuccessCountsExact = false;
        instance.perStepEvidenceComplete = false;
      } else if (instance.stepSuccessIntervals.has(intervalKey)) {
        const previous = instance.stepSuccessIntervals.get(intervalKey);
        requireCondition(previous.stepCount === operationsInSample,
          `Cloudflare returned inconsistent successful step.do counts for one timestamp interval in ${event.instanceId}.`);
        previous.duplicate = true;
        instance.perStepEvidenceComplete = false;
      } else {
        instance.stepSuccessIntervals.set(intervalKey, {
          stepCount: operationsInSample,
          cpuMs,
          duplicate: false
        });
        if (operationsInSample !== 1) instance.perStepEvidenceComplete = false;
      }
    }
    instances.set(event.instanceId, instance);
  }

  const allPerStepSamples = [];
  let totalCpuMs = 0;
  let totalStepCount = 0;
  let aggregateCpuExact = measuredInstanceIds.size > 0;
  let aggregateCpuSampleCount = 0;
  let aggregateCpuSampleIntervalMax = 1;
  let totalStepCountExact = true;
  for (const instanceId of measuredInstanceIds) {
    const instance = instances.get(instanceId);
    requireCondition(instance?.workflowSucceeded === true,
      `Cloudflare Workflows analytics is missing the successful Workflow event for natural instance ${instanceId}.`);
    const startedIntervals = [...instance.stepStartIntervals.values()];
    const successfulIntervals = [...instance.stepSuccessIntervals.values()];
    instance.expectedStepCount = instance.stepStartCountsExact && startedIntervals.length > 0
      ? startedIntervals.reduce((total, interval) => total + interval.stepCount, 0)
      : null;
    instance.completedStepCount = instance.stepSuccessCountsExact && successfulIntervals.length > 0
      ? successfulIntervals.reduce((total, interval) => total + interval.stepCount, 0)
      : null;
    if (instance.expectedStepCount === null || instance.expectedStepCount < 1) {
      totalStepCountExact = false;
      instance.perStepEvidenceComplete = false;
    } else {
      totalStepCount += instance.expectedStepCount;
    }
    if (instance.completedStepCount !== instance.expectedStepCount) {
      instance.perStepEvidenceComplete = false;
    }
    instance.perStepCpuSamples = successfulIntervals
      .filter(interval => interval.stepCount === 1 && !interval.duplicate)
      .map(interval => interval.cpuMs);
    totalCpuMs += instance.cpuMs;
    aggregateCpuSampleCount += instance.cpuSampleCount;
    aggregateCpuSampleIntervalMax = Math.max(aggregateCpuSampleIntervalMax, instance.cpuSampleIntervalMax);
    if (!instance.cpuSamplesExact || instance.cpuSampleCount === 0) aggregateCpuExact = false;
    if (instance.perStepEvidenceComplete &&
        instance.perStepCpuSamples.length === instance.expectedStepCount) {
      allPerStepSamples.push(...instance.perStepCpuSamples);
    } else {
      aggregateCpuExact = aggregateCpuExact && instance.cpuSamplesExact;
    }
  }

  const hasCompletePerStepEvidence = measuredInstanceIds.size > 0 && totalStepCountExact &&
    [...measuredInstanceIds].every(instanceId => {
    const instance = instances.get(instanceId);
    return instance.workflowSucceeded === true &&
      instance.perStepEvidenceComplete &&
      instance.perStepCpuSamples.length === instance.expectedStepCount;
  });
  let perStepCpuP95Ms = null;
  let perStepCpuMaxMs = null;
  let perStepCpuTargetMet = null;
  const hasAnyPerStepEvidence = [...measuredInstanceIds].some(instanceId => {
    const instance = instances.get(instanceId);
    return instance.stepStartIntervals.size > 0 ||
      instance.stepSuccessIntervals.size > 0;
  });
  let perStepCpuEvidenceStatus = noNaturalSlotsSinceActivation
    ? 'pending-no-natural-slots-since-active-deployment'
    : hasAnyPerStepEvidence
      ? 'partial-or-sampled-step-cpu-evidence' : 'not-exposed-by-cloudflare-workflows-analytics';
  if (hasCompletePerStepEvidence) {
    perStepCpuP95Ms = percentile(allPerStepSamples, 0.95);
    perStepCpuMaxMs = Math.max(...allPerStepSamples);
    perStepCpuTargetMet =
      perStepCpuP95Ms < FREE_PLAN_LIMITS.workerCronCpuP95WorkingLimitMs &&
      perStepCpuMaxMs < FREE_PLAN_LIMITS.workerCpuAcceptanceLimitMs;
    if (enforceCpuAcceptance) {
      requireCondition(perStepCpuTargetMet,
        `Cloudflare per-step CPU p95 ${perStepCpuP95Ms} ms or max ${perStepCpuMaxMs} ms breaches the agreed strictly-below-10-ms p95 / max acceptance ceiling.`);
    }
    perStepCpuEvidenceStatus = 'complete-unsampled-step-success';
  }

  return {
    sampleCount: aggregateCpuSampleCount,
    instanceCount: measuredInstanceIds.size,
    historicalErroredInstanceCount: historicalExpectedInstanceIds.size,
    preWorkflowDeferredInstanceCount: preWorkflowDeferredExpectedInstanceIds.size,
    workflowCpuTotalMs: aggregateCpuExact ? totalCpuMs : null,
    workflowStepCountTotal: noNaturalSlotsSinceActivation ? null : totalStepCountExact ? totalStepCount : null,
    workflowCpuAverageMsPerStep: aggregateCpuExact && totalStepCountExact && totalStepCount > 0
      ? totalCpuMs / totalStepCount : null,
    workflowCpuAggregateExact: aggregateCpuExact,
    workflowCpuSampleIntervalMax: noNaturalSlotsSinceActivation ? null : aggregateCpuSampleIntervalMax,
    perStepCpuSampleCount: hasCompletePerStepEvidence ? allPerStepSamples.length : 0,
    perStepCpuP95Ms,
    perStepCpuMaxMs,
    perStepCpuTargetMet,
    perStepCpuEvidenceStatus: noNaturalSlotsSinceActivation
      ? 'pending-no-natural-slots-since-active-deployment'
      : allExpectedInstancesAreVerifiedNonStartsOrFailures
        ? 'unavailable-all-natural-instances-exact-verified-nonstarts-or-failures'
        : perStepCpuEvidenceStatus,
    workflowCpuEvidenceUnavailableDueToVerifiedFailures:
      !noNaturalSlotsSinceActivation && allExpectedInstancesAreVerifiedNonStartsOrFailures &&
      preWorkflowDeferredExpectedInstanceIds.size === 0,
    workflowCpuEvidenceUnavailableDueToVerifiedDeferrals:
      !noNaturalSlotsSinceActivation && allExpectedInstancesAreVerifiedNonStartsOrFailures &&
      preWorkflowDeferredExpectedInstanceIds.size > 0
  };
}

function readAccountAnalytics(response, {
  cpuStart, cpuUntil, workflowCpuStart, allowLegacyCpuOverTarget = false,
  workflowActivatedOn = null, verifiedHistoricalErroredWorkflowInstanceIds = [],
  enforceCpuAcceptance = true
}) {
  const errors = response?.errors;
  requireCondition(errors == null || (Array.isArray(errors) && errors.length === 0),
    'Cloudflare GraphQL returned errors; account-wide usage cannot be verified.');
  const accounts = response?.data?.viewer?.accounts;
  requireCondition(Array.isArray(accounts) && accounts.length === 1,
    'Cloudflare GraphQL did not return exactly one account for the reserve check.');
  const aiGroups = accounts[0]?.aiInferenceAdaptiveGroups;
  const requestGroups = accounts[0]?.workersInvocationsAdaptive;
  const rustyInvocationGroups = accounts[0]?.rustyWorkerInvocationsAdaptive;
  const workflowStepGroups = accounts[0]?.rustyWorkflowEvents;
  requireCondition(Array.isArray(workflowStepGroups) && workflowStepGroups.length < 1000,
    'Cloudflare Workflows analytics data is missing or may be truncated.');
  // A registered Workflow resource is not proof that the Worker has been
  // promoted with its binding. Before the exact promotion timestamp is
  // supplied, this remains a legacy CPU baseline. After promotion,
  // readWorkflowStepCpu enforces the existing per-step thresholds whenever
  // exact unsampled STEP_SUCCESS samples are exposed. Missing or partial
  // per-step telemetry remains NOT AVAILABLE and cannot alone trigger rollback.
  const cpuGroups = accounts[0]?.workersInvocationsScheduled;
  requireCondition(Array.isArray(aiGroups) && aiGroups.length < 100,
    'Cloudflare Workers AI usage data is missing or may be truncated.');
  requireCondition(Array.isArray(requestGroups) && requestGroups.length < 1000,
    'Cloudflare Worker request usage data is missing or may be truncated.');
  requireCondition(Array.isArray(rustyInvocationGroups) &&
    rustyInvocationGroups.length > 0 && rustyInvocationGroups.length < 1000,
    'Cloudflare Rusty Worker invocation CPU data is missing or may be truncated.');
  const expectedCronSlots = expectedNaturalCronSlots(cpuStart, cpuUntil);
  const activationTimestamp = allowLegacyCpuOverTarget ? null : Date.parse(workflowActivatedOn ?? '');
  if (!allowLegacyCpuOverTarget) {
    requireCondition(Number.isFinite(activationTimestamp),
      'The active Rusty Workflow has no trustworthy activation timestamp.');
  }
  const workflowCpuMeasurementStartMs = allowLegacyCpuOverTarget
    ? Date.parse(workflowCpuStart)
    : Math.max(Date.parse(workflowCpuStart), activationTimestamp);
  const expectedWorkflowCpuCronSlots = workflowCpuMeasurementStartMs < Date.parse(cpuUntil)
    ? expectedNaturalCronSlots(new Date(workflowCpuMeasurementStartMs).toISOString(), cpuUntil)
    : new Set();
  const verifiedPreWorkflowDeferredInstanceIds = KNOWN_HISTORICAL_PRE_WORKFLOW_DEFERRED_HEARTBEATS
    .filter(item => expectedWorkflowCpuCronSlots.has(Math.floor(Date.parse(item.scheduledAt) / 60_000)))
    .map(item => item.id);
  const workflowStepCpu = allowLegacyCpuOverTarget ? null : readWorkflowStepCpu(workflowStepGroups, {
    workflowCpuStart,
    cpuUntil,
    activationTimestamp,
    expectedCronSlots: expectedWorkflowCpuCronSlots,
    verifiedHistoricalErroredWorkflowInstanceIds,
    verifiedPreWorkflowDeferredInstanceIds,
    enforceCpuAcceptance
  });
  // Cloudflare may expose only Workflow-level analytics for this account.
  // Missing or sampled per-step CPU telemetry is NOT AVAILABLE, not a measured
  // CPU regression. Keep Cron CPU p95/max, Workflow failure outcomes and
  // account-wide Free reserve checks mandatory. When complete unsampled
  // STEP_SUCCESS samples exist, readWorkflowStepCpu still enforces the
  // existing per-step p95 and max thresholds.
  requireCondition(Array.isArray(cpuGroups) && cpuGroups.length === expectedCronSlots.size,
    `Cloudflare Rusty Worker CPU history returned ${Array.isArray(cpuGroups) ? cpuGroups.length : 'no array'} of ${expectedCronSlots.size} expected natural Cron invocations; Free CPU compliance cannot be verified.`);
  const aiNeurons = aiGroups.reduce((total, group) =>
    total + safeAnalyticsNumber(group?.sum?.totalNeurons, 'account-wide Workers AI neurons'), 0);
  const workerRequests = requestGroups.reduce((total, group) =>
    total + safeAnalyticsInteger(group?.sum?.requests, 'account-wide Workers requests'), 0);
  const seenCronSlots = new Set();
  const cpuValues = cpuGroups.map((group, index) => {
    requireCondition(group?.scriptName === 'rusty-moltbook-live' &&
      group?.status === 'success' && group?.cron === '15,45 * * * *',
    'A Rusty Worker scheduled invocation did not complete successfully on the approved Cron.');
    const timestamp = Date.parse(group?.datetime);
    const scheduledTimestamp = Date.parse(group?.scheduledDatetime);
    requireCondition(Number.isFinite(timestamp) && Number.isFinite(scheduledTimestamp) &&
      timestamp >= Date.parse(cpuStart) && timestamp < Date.parse(cpuUntil) &&
      scheduledTimestamp >= Date.parse(cpuStart) && scheduledTimestamp < Date.parse(cpuUntil),
    `Rusty scheduled CPU sample ${index} falls outside the requested lookback window.`);
    const minute = new Date(scheduledTimestamp).getUTCMinutes();
    requireCondition(minute === 15 || minute === 45,
      'Rusty Worker CPU history contains an invocation outside the approved natural Cron minutes.');
    const cronSlotMinute = Math.floor(scheduledTimestamp / 60_000);
    requireCondition(expectedCronSlots.has(cronSlotMinute),
      'Rusty Worker CPU history contains an invocation outside the expected natural Cron slots.');
    requireCondition(!seenCronSlots.has(cronSlotMinute),
      'Rusty Worker CPU history contains a duplicate natural Cron slot.');
    seenCronSlots.add(cronSlotMinute);
    return safeAnalyticsNumber(group?.cpuTimeUs, 'Rusty scheduled Worker CPU microseconds');
  });
  requireCondition(seenCronSlots.size === expectedCronSlots.size &&
    [...expectedCronSlots].every(slot => seenCronSlots.has(slot)),
    'Rusty Worker CPU history is missing one or more expected natural Cron slots.');
  // Keep the full 48-hour Cron history as the auditable baseline, but once the
  // Workflow resource exists, enforce launcher CPU only on invocations scheduled
  // at or after resource creation. Legacy monolithic samples must not block the
  // post-activation acceptance check.
  const scheduledSamples = cpuGroups.map((group, index) => ({
    slot: Math.floor(Date.parse(group.scheduledDatetime) / 60_000),
    scheduledTimestamp: Date.parse(group.scheduledDatetime),
    cpuUs: cpuValues[index]
  }));
  const postActivationSamples = allowLegacyCpuOverTarget
    ? []
    : scheduledSamples.filter(sample => sample.scheduledTimestamp >= activationTimestamp);
  const baselineSamples = allowLegacyCpuOverTarget
    ? scheduledSamples
    : scheduledSamples.filter(sample => sample.scheduledTimestamp < activationTimestamp);
  const postActivationStartMs = allowLegacyCpuOverTarget
    ? null : Math.max(Date.parse(cpuStart), activationTimestamp);
  const expectedPostActivationSlots = allowLegacyCpuOverTarget ||
      postActivationStartMs >= Date.parse(cpuUntil)
    ? new Set()
    : expectedNaturalCronSlots(new Date(postActivationStartMs).toISOString(), cpuUntil);
  if (!allowLegacyCpuOverTarget) {
    const seenPostActivationSlots = new Set(postActivationSamples.map(sample => sample.slot));
    requireCondition(postActivationSamples.length === expectedPostActivationSlots.size &&
      [...expectedPostActivationSlots].every(slot => seenPostActivationSlots.has(slot)),
    'Post-activation Rusty Cron CPU history is missing one or more expected natural slots.');
  }
  const measuredScheduledSamples = allowLegacyCpuOverTarget ? scheduledSamples : postActivationSamples;
  const hasMeasuredScheduledSamples = measuredScheduledSamples.length > 0;
  const measuredCpuValues = measuredScheduledSamples.map(sample => sample.cpuUs);
  const medianUs = hasMeasuredScheduledSamples ? percentile(measuredCpuValues, 0.5) : null;
  const p95Us = hasMeasuredScheduledSamples ? percentile(measuredCpuValues, 0.95) : null;
  const maxUs = hasMeasuredScheduledSamples ? Math.max(...measuredCpuValues) : null;
  const medianMs = medianUs === null ? null : medianUs / 1000;
  const p95Ms = p95Us === null ? null : p95Us / 1000;
  const maxMs = maxUs === null ? null : maxUs / 1000;
  const scheduledCpuEvidenceStatus = allowLegacyCpuOverTarget
    ? 'legacy-baseline-only'
    : hasMeasuredScheduledSamples ? 'measured' : 'pending-no-natural-slots-since-active-deployment';
  const scheduledCpuTargetMet = hasMeasuredScheduledSamples
    ? p95Ms < FREE_PLAN_LIMITS.workerCronCpuP95WorkingLimitMs &&
      maxMs < FREE_PLAN_LIMITS.workerCpuAcceptanceLimitMs
    : null;

  // Keep Workers invocation CPU quantiles as supplementary diagnostics.
  // Direct Workflow-step acceptance is measured separately from workflowsAdaptive.
  let workerInvocationRequestCount = 0;
  let workerInvocationWorkflowRequestCount = 0;
  let workerInvocationCpuErrorCount = 0;
  const workerInvocationEventTypes = new Set();
  const allInvocationCpuP95Us = [];
  const allInvocationCpuP999Us = [];
  const workflowInvocationCpuP95Us = [];
  const workflowInvocationCpuP999Us = [];
  for (const [index, group] of rustyInvocationGroups.entries()) {
    requireCondition(group?.dimensions?.scriptName === 'rusty-moltbook-live' &&
      group?.dimensions?.status === 'success' &&
      typeof group?.dimensions?.eventType === 'string' && group.dimensions.eventType.length > 0,
    'A Rusty Worker invocation CPU group did not complete successfully or identify its event type.');
    const timestamp = Date.parse(group?.dimensions?.datetime);
    requireCondition(Number.isFinite(timestamp) &&
      timestamp >= Date.parse(workflowCpuStart) && timestamp < Date.parse(cpuUntil),
    `Rusty Worker invocation CPU group ${index} falls outside the requested lookback window.`);
    const requests = safeAnalyticsInteger(group?.sum?.requests, 'Rusty Worker invocation requests');
    requireCondition(requests > 0, 'Cloudflare returned an empty Rusty Worker invocation CPU group.');
    workerInvocationRequestCount += requests;
    const groupErrors = safeAnalyticsInteger(group?.sum?.errors, 'Rusty Worker invocation errors');
    const p95 = safeAnalyticsNumber(group?.quantiles?.cpuTimeP95, 'Rusty Worker invocation CPU p95 microseconds');
    const p999 = safeAnalyticsNumber(group?.quantiles?.cpuTimeP999, 'Rusty Worker invocation CPU p99.9 microseconds');
    requireCondition(p999 >= p95, 'Cloudflare returned invalid Rusty Worker invocation CPU quantiles.');
    workerInvocationEventTypes.add(group.dimensions.eventType);
    allInvocationCpuP95Us.push(p95);
    allInvocationCpuP999Us.push(p999);
    if (['worker_rpc', 'rpc', 'jsrpc', 'workflow'].includes(group.dimensions.eventType)) {
      workerInvocationWorkflowRequestCount += requests;
      workerInvocationCpuErrorCount += groupErrors;
      workflowInvocationCpuP95Us.push(p95);
      workflowInvocationCpuP999Us.push(p999);
    }
  }
  const workerInvocationCpuP95Ms = percentile(allInvocationCpuP95Us, 0.95) / 1000;
  const workerInvocationCpuP999MaxMs = Math.max(...allInvocationCpuP999Us) / 1000;
  if (enforceCpuAcceptance && !allowLegacyCpuOverTarget && hasMeasuredScheduledSamples) {
    requireCondition(p95Ms < FREE_PLAN_LIMITS.workerCronCpuP95WorkingLimitMs,
      `Rusty Cron CPU p95 ${p95Ms} ms is not below the owner-approved ${FREE_PLAN_LIMITS.workerCronCpuP95WorkingLimitMs} ms acceptance target.`);
    requireCondition(maxMs < FREE_PLAN_LIMITS.workerCpuAcceptanceLimitMs,
      `Rusty Cron CPU max ${maxMs} ms reaches or exceeds the owner-approved ${FREE_PLAN_LIMITS.workerCpuAcceptanceLimitMs} ms acceptance ceiling.`);
  }
  return {
    aiNeurons,
    workerRequests,
    scheduledCpuSampleCount: cpuGroups.length,
    scheduledCpuBaselineSampleCount: baselineSamples.length,
    scheduledCpuPostActivationSampleCount: postActivationSamples.length,
    scheduledCpuActivationTime: allowLegacyCpuOverTarget ? null : new Date(activationTimestamp).toISOString(),
    scheduledCpuWindow: { from: cpuStart, to: cpuUntil },
    scheduledCpuMedianMs: medianMs,
    scheduledCpuP95Ms: p95Ms,
    scheduledCpuMaxMs: maxMs,
    scheduledCpuTargetMet,
    scheduledCpuEvidenceStatus,
    scheduledCpuBaselineOnly: allowLegacyCpuOverTarget,
    workflowCpuWindow: { from: workflowCpuStart, to: cpuUntil },
    workerInvocationCpuGroupCount: rustyInvocationGroups.length,
    workerInvocationCpuRequestCount: workerInvocationRequestCount,
    workerInvocationCpuErrorCount,
    workerInvocationCpuP95Ms,
    workerInvocationCpuP999MaxMs,
    workerInvocationCpuWorkflowRequestCount: workerInvocationWorkflowRequestCount,
    workerInvocationCpuEventTypes: [...workerInvocationEventTypes].sort(),
    workerInvocationCpuBaselineOnly: allowLegacyCpuOverTarget,
    workflowCpuAggregateSampleCount: workflowStepCpu?.sampleCount ?? 0,
    workflowCpuInstanceCount: workflowStepCpu?.instanceCount ?? 0,
    workflowStepHistoricalErroredInstanceCount: workflowStepCpu?.historicalErroredInstanceCount ?? 0,
    workflowStepPreWorkflowDeferredInstanceCount: workflowStepCpu?.preWorkflowDeferredInstanceCount ?? 0,
    workflowCpuEvidenceUnavailableDueToVerifiedDeferrals: workflowStepCpu?.workflowCpuEvidenceUnavailableDueToVerifiedDeferrals ?? false,
    workflowCpuAggregateTotalMs: workflowStepCpu?.workflowCpuTotalMs ?? null,
    workflowStepCountTotal: workflowStepCpu?.workflowStepCountTotal ?? null,
    workflowCpuAverageMsPerStep: workflowStepCpu?.workflowCpuAverageMsPerStep ?? null,
    workflowCpuAggregateExact: workflowStepCpu?.workflowCpuAggregateExact ?? false,
    workflowCpuSampleIntervalMax: workflowStepCpu?.workflowCpuSampleIntervalMax ?? null,
    workflowStepCpuSampleCount: workflowStepCpu?.perStepCpuSampleCount ?? 0,
    workflowStepCpuP95Ms: workflowStepCpu?.perStepCpuP95Ms ?? null,
    workflowStepCpuMaxMs: workflowStepCpu?.perStepCpuMaxMs ?? null,
    workflowStepCpuTargetMet: workflowStepCpu?.perStepCpuTargetMet ?? null,
    workflowStepCpuEvidenceStatus: workflowStepCpu?.perStepCpuEvidenceStatus ?? 'not-activated'
  };
}

function readWorkflowInventory(response, { allowExpectedRustyActiveInstances = false, verifiedHistoricalErroredWorkflowInstanceIds = [], allowExpiredHistoricalErroredInstances = false } = {}) {
  requireCondition(response?.success === true && Array.isArray(response.result) && response.result_info,
    'Cloudflare did not return a complete account Workflow list.');
  const total = safeAnalyticsInteger(response.result_info.total_count, 'Workflow resource');
  requireCondition(total === response.result.length,
    'Cloudflare Workflow list is incomplete; refusing to guess account step usage.');
  const active = response.result.filter(workflow => workflow?.script_deleted !== true);
  requireCondition(active.every(workflow => workflow?.name === EXPECTED_WORKFLOW_NAME),
    'Another active Cloudflare Workflow exists; account-wide step usage requires review before release.');
  const expectedWorkflow = active.find(workflow => workflow?.name === EXPECTED_WORKFLOW_NAME) ?? null;
  let expectedWorkflowCreatedOn = null;
  if (expectedWorkflow) {
    const createdTimestamp = Date.parse(expectedWorkflow.created_on ?? '');
    requireCondition(Number.isFinite(createdTimestamp),
      'The active Rusty Workflow has no valid creation timestamp for CPU baseline separation.');
    expectedWorkflowCreatedOn = new Date(createdTimestamp).toISOString();
    requireCondition(expectedWorkflow.script_name === 'rusty-moltbook-live' &&
      expectedWorkflow.class_name === 'RustyResearchWorkflow',
    'The active Rusty Workflow is attached to an unexpected Worker script or class.');
    requireCondition(!Array.isArray(expectedWorkflow.schedules) || expectedWorkflow.schedules.length === 0,
      'Rusty must use the existing Worker Cron as its only schedule; native Workflow schedules would duplicate heartbeats.');
  }
  // Deleted resources can still have instances finishing from earlier triggers.
  // Pre-release checks require every Workflow to be idle. After the exact Rusty
  // Workflow activation, its next naturally scheduled instance may still be
  // running while analytics ingest the completed prior slots. Permit only
  // queued/running/waiting instances of this exact resource in that mode; the
  // current-day instance list independently verifies their identity.
  let expectedWorkflowActiveInstanceCount = 0;
  for (const workflow of response.result) {
    const instances = workflow.instances;
    requireCondition(instances && typeof instances === 'object',
      'Cloudflare omitted Workflow instance counts; reserve check fails closed.');
    const expectedRustyWorkflow = workflow === expectedWorkflow;
    const normalActiveCount = ['queued', 'running', 'waiting'].reduce((sum, key) =>
      sum + safeAnalyticsInteger(instances[key], `Workflow ${key} instance`), 0);
    const unsafeActiveCount = ['paused', 'waitingForPause', 'rollingBack', 'unknown'].reduce((sum, key) => {
      if (!Object.hasOwn(instances, key)) return sum;
      return sum + safeAnalyticsInteger(instances[key], `Workflow ${key} instance`);
    }, 0);
    const errored = safeAnalyticsInteger(instances.errored, 'Workflow errored instance');
    const verifiedHistoricalIds = new Set(verifiedHistoricalErroredWorkflowInstanceIds);
    const knownHistoricalIds = new Set(KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.map(item => item.id));
    requireCondition(
      verifiedHistoricalErroredWorkflowInstanceIds.length === verifiedHistoricalIds.size &&
      verifiedHistoricalErroredWorkflowInstanceIds.every(id => knownHistoricalIds.has(id)),
      'The historical errored Workflow allowlist contains a duplicate or unrecognised instance.'
    );
    const allowedHistoricalErrorCount = expectedRustyWorkflow ? verifiedHistoricalIds.size : 0;
    const expiredHistoricalErroredWorkflowInstanceCount = expectedRustyWorkflow && allowExpiredHistoricalErroredInstances
      ? errored - allowedHistoricalErrorCount
      : 0;
    const erroredInventoryMatches = allowExpiredHistoricalErroredInstances && expectedRustyWorkflow
      ? expiredHistoricalErroredWorkflowInstanceCount >= 0
      : errored === allowedHistoricalErrorCount;
    const mayBeNaturallyInFlight = expectedRustyWorkflow && allowExpectedRustyActiveInstances;
    requireCondition(
      erroredInventoryMatches &&
      (mayBeNaturallyInFlight
        ? unsafeActiveCount === 0
        : normalActiveCount + unsafeActiveCount === 0),
      'A Cloudflare Workflow has active or errored instances; wait for clean completion or reconcile the exact historical failure before release.'
    );
    if (mayBeNaturallyInFlight) expectedWorkflowActiveInstanceCount = normalActiveCount;
    if (workflow.script_deleted === true) {
      const completedInstances = safeAnalyticsInteger(instances.complete, 'deleted Workflow completed instance');
      const terminatedInstances = safeAnalyticsInteger(instances.terminated, 'deleted Workflow terminated instance');
      requireCondition(completedInstances === 0 && terminatedInstances === 0,
        'A deleted Cloudflare Workflow still has completed or terminated instances; account-wide step usage cannot be verified.');
    }
  }
  const plannedStepsPerDay = FREE_PLAN_LIMITS.workflowStepsPerHeartbeat * FREE_PLAN_LIMITS.heartbeatsPerDay;
  requireCondition(plannedStepsPerDay <= FREE_PLAN_LIMITS.workflowStepsWorkingLimit &&
    plannedStepsPerDay <= FREE_PLAN_LIMITS.workflowStepsPerDay,
    'Planned Rusty Workflow steps exceed the protected Free-plan working reserve.');
  const plannedSubrequestsPerInstance = FREE_PLAN_LIMITS.workflowSubrequestsWorkingLimit;
  const plannedTelemetrySubrequestsPerInstance = FREE_PLAN_LIMITS.workflowTelemetrySubrequestsPerInstance;
  const totalPlannedSubrequestsPerInstance = plannedSubrequestsPerInstance + plannedTelemetrySubrequestsPerInstance;
  requireCondition(totalPlannedSubrequestsPerInstance <= FREE_PLAN_LIMITS.workflowSubrequestsPerInstance,
    'Planned Workflow work plus the single no-retry PostHog summary request exceeds the Free-plan per-instance subrequest limit.');
  return {
    activeWorkflowCount: active.length,
    expectedWorkflowPresent: expectedWorkflow !== null,
    expectedWorkflowCreatedOn,
    expectedWorkflowActiveInstanceCount,
    verifiedHistoricalErroredWorkflowInstanceIds: [...verifiedHistoricalErroredWorkflowInstanceIds],
    expiredHistoricalErroredWorkflowInstanceCount: expectedWorkflow
      ? Math.max(0, safeAnalyticsInteger(expectedWorkflow.instances.errored, 'Workflow errored instance') - verifiedHistoricalErroredWorkflowInstanceIds.length)
      : 0,
    plannedStepsPerHeartbeat: FREE_PLAN_LIMITS.workflowStepsPerHeartbeat,
    plannedStepsPerDay,
    freeWorkflowStepsPerDay: FREE_PLAN_LIMITS.workflowStepsPerDay,
    workflowStepHeadroomPerDay: FREE_PLAN_LIMITS.workflowStepsPerDay - plannedStepsPerDay,
    workflowWorkingHeadroomPerDay: FREE_PLAN_LIMITS.workflowStepsWorkingLimit - plannedStepsPerDay,
    plannedSubrequestsPerInstance,
    plannedTelemetrySubrequestsPerInstance,
    totalPlannedSubrequestsPerInstance,
    freeSubrequestsPerInstance: FREE_PLAN_LIMITS.workflowSubrequestsPerInstance,
    subrequestHeadroomPerInstance: FREE_PLAN_LIMITS.workflowSubrequestsPerInstance - totalPlannedSubrequestsPerInstance
  };
}

function readWorkflowInstances(response, since, until, {
  allowInProgressNaturalInstances = false, expectedActiveCount = 0,
  verifiedHistoricalErroredWorkflowInstanceIds = []
} = {}) {
  requireCondition(response?.success === true && Array.isArray(response.result) && response.result_info,
    'Cloudflare did not return a complete current-day Workflow instance list.');
  const count = safeAnalyticsInteger(response.result_info.count, 'Workflow instance');
  requireCondition(count === response.result.length,
    'Cloudflare current-day Workflow instance list is incomplete.');
  requireCondition(!response.result_info.cursor,
    'Cloudflare current-day Workflow instance list is paginated; reserve check fails closed.');
  requireCondition(response.result.length <= FREE_PLAN_LIMITS.heartbeatsPerDay,
    'Rusty has more Workflow instances today than its natural Cron schedule permits.');
  const from = Date.parse(since);
  const to = Date.parse(until);
  let activeCount = 0;
  for (const instance of response.result) {
    requireCondition(typeof instance?.id === 'string' && /^rusty-online-[0-9]{17}$/u.test(instance.id),
      'Cloudflare returned a Workflow instance without the natural Rusty heartbeat ID format.');
    requireCondition(instance.trigger_source === 'binding',
      'A Rusty Workflow instance was not created through the scheduled Worker binding.');
    const created = Date.parse(instance.created_on);
    requireCondition(Number.isFinite(created) && created >= from && created <= to,
      'Cloudflare returned a Workflow instance outside the current UTC-day query window.');
    const createdMinute = new Date(created).getUTCMinutes();
    requireCondition([15, 16, 45, 46].includes(createdMinute),
      'A Rusty Workflow instance was not created on the natural :15/:45 UTC Cron schedule.');
    if (instance.status === 'errored') {
      requireCondition(verifiedHistoricalErroredWorkflowInstanceIds.includes(instance.id),
        'A current-day Workflow instance is failed, paused, terminated or otherwise unsafe; release reserve check fails closed.');
      // The exact historical ID is independently checked against Cloudflare's
      // full instance details before this function runs. It may have started
      // after the currently active production deployment but before the new
      // candidate is promoted; that is the incident this candidate repairs.
      continue;
    }
    if (verifiedHistoricalErroredWorkflowInstanceIds.includes(instance.id)) {
      requireCondition(instance.status === 'errored',
        'Cloudflare Workflow instance status disagrees with its verified historical failure record.');
    }
    if (instance.status !== 'complete') {
      requireCondition(allowInProgressNaturalInstances &&
        ['queued', 'running', 'waiting'].includes(instance.status),
      'A current-day Workflow instance is failed, paused, terminated or otherwise unsafe; release reserve check fails closed.');
      activeCount += 1;
    }
  }
  requireCondition(activeCount === expectedActiveCount,
    'Cloudflare active Rusty Workflow inventory counts do not match the verified natural instance list.');
  // Count every instance at its full 49-step ceiling, including an instance
  // still in progress, to keep the daily Free-plan projection conservative.
  return response.result.length * FREE_PLAN_LIMITS.workflowStepsPerHeartbeat;
}

function countRemainingScheduledHeartbeats(until) {
  const now = new Date(until);
  const nowMs = now.getTime();
  let remaining = 0;
  for (let hour = now.getUTCHours(); hour < 24; hour += 1) {
    for (const minute of [15, 45]) {
      const scheduledAt = Date.UTC(
        now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour, minute
      );
      if (scheduledAt >= nowMs) remaining += 1;
    }
  }
  return remaining;
}

function readRustyWorkerUsageModel(response) {
  requireCondition(response?.success === true && response?.result &&
    typeof response.result.usage_model === 'string',
  'Cloudflare did not return the Rusty Worker usage model; £0 plan compatibility cannot be verified.');
  const usageModel = response.result.usage_model;
  // The owner confirmed Cloudflare's "standard" label is a mislabel for this
  // account's Free plan. Accept it as Free; retain "bundled" for legacy responses.
  // This does not waive any Free quota, CPU or release-reserve check.
  requireCondition(['bundled', 'standard'].includes(usageModel),
    `Rusty Worker usage model "${usageModel}" is not accepted for the Cloudflare Free-only / £0 operating constraint.`);
  const cpuLimitMs = response.result.user_limits?.cpu_ms ?? null;
  if (cpuLimitMs !== null) {
    requireCondition(Number.isSafeInteger(cpuLimitMs) && cpuLimitMs > 0,
      'Cloudflare returned an invalid Rusty Worker CPU limit.');
    requireCondition(cpuLimitMs <= FREE_PLAN_LIMITS.workerCpuLimitMs,
      `Rusty Worker CPU override ${cpuLimitMs} ms exceeds the Cloudflare Free-plan 10 ms allowance.`);
  }
  return {
    workerUsageModel: usageModel,
    workerConfiguredCpuLimitMs: cpuLimitMs,
    freeWorkerCpuLimitMs: FREE_PLAN_LIMITS.workerCpuLimitMs
  };
}

export function evaluateCloudflareFreeReserve({
  graphqlResponse, workflowResponse, workflowInstancesResponse = null,
  workerSettingsResponse, since, until, cpuStart, cpuUntil, workflowCpuStart,
  workflowActivatedOn = null,
  verifiedHistoricalErroredWorkflowInstanceIds = [],
  allowExpiredHistoricalErroredInstances = false,
  enforceCpuAcceptance = true
}) {
  const from = Date.parse(since);
  const to = Date.parse(until);
  requireCondition(Number.isFinite(from) && Number.isFinite(to) && to > from,
    'Cloudflare account Free-reserve query window is invalid.');
  const cpuFrom = Date.parse(cpuStart);
  const cpuTo = Date.parse(cpuUntil);
  requireCondition(Number.isFinite(cpuFrom) && Number.isFinite(cpuTo) &&
    cpuFrom < cpuTo && cpuTo <= to,
    'Cloudflare scheduled CPU lookback window is invalid.');
  const workflowCpuFrom = Date.parse(workflowCpuStart);
  requireCondition(Number.isFinite(workflowCpuFrom) &&
    workflowCpuFrom >= cpuFrom && workflowCpuFrom < cpuTo,
    'Cloudflare Workflow invocation CPU lookback window is invalid.');
  const workerUsage = readRustyWorkerUsageModel(workerSettingsResponse);
  const workflow = readWorkflowInventory(workflowResponse, {
    allowExpectedRustyActiveInstances: workflowActivatedOn !== null,
    verifiedHistoricalErroredWorkflowInstanceIds,
    allowExpiredHistoricalErroredInstances
  });
  if (workflowActivatedOn !== null) {
    requireCondition(workflow.expectedWorkflowPresent,
      'A Workflow activation timestamp was supplied without an active Rusty Workflow resource.');
    requireCondition(typeof workflowActivatedOn === 'string',
      'The supplied Rusty Workflow activation timestamp is invalid.');
    const activationTimestamp = Date.parse(workflowActivatedOn);
    const resourceCreatedTimestamp = Date.parse(workflow.expectedWorkflowCreatedOn ?? '');
    requireCondition(Number.isFinite(activationTimestamp) &&
      Number.isFinite(resourceCreatedTimestamp) &&
      activationTimestamp >= resourceCreatedTimestamp &&
      activationTimestamp <= to,
    'The supplied Workflow activation timestamp must be after resource creation and no later than the reserve check.');
  }
  // Resource creation is a preflight prerequisite, not activation. Only the
  // exact promotion timestamp captured by the release workflow starts the
  // post-activation CPU acceptance window.
  const workflowIsActivated = workflowActivatedOn !== null;
  const workflowActivationCutover = workflowIsActivated ? workflowActivatedOn : null;
  const {
    aiNeurons, workerRequests, scheduledCpuSampleCount,
    scheduledCpuWindow, scheduledCpuMedianMs, scheduledCpuP95Ms, scheduledCpuMaxMs,
    scheduledCpuBaselineSampleCount, scheduledCpuPostActivationSampleCount, scheduledCpuActivationTime,
    scheduledCpuTargetMet, scheduledCpuEvidenceStatus, scheduledCpuBaselineOnly, workflowCpuWindow,
    workerInvocationCpuGroupCount, workerInvocationCpuRequestCount,
    workerInvocationCpuErrorCount, workerInvocationCpuP95Ms,
    workerInvocationCpuP999MaxMs, workerInvocationCpuWorkflowRequestCount,
    workerInvocationCpuEventTypes,
    workerInvocationCpuBaselineOnly, workflowCpuAggregateSampleCount,
    workflowCpuInstanceCount, workflowStepHistoricalErroredInstanceCount,
    workflowStepPreWorkflowDeferredInstanceCount, workflowCpuEvidenceUnavailableDueToVerifiedDeferrals,
    workflowCpuAggregateTotalMs, workflowStepCountTotal,
    workflowCpuAverageMsPerStep, workflowCpuAggregateExact, workflowCpuSampleIntervalMax,
    workflowStepCpuSampleCount, workflowStepCpuP95Ms, workflowStepCpuMaxMs,
    workflowStepCpuTargetMet, workflowStepCpuEvidenceStatus
  } = readAccountAnalytics(graphqlResponse, {
    cpuStart,
    cpuUntil,
    workflowCpuStart,
    allowLegacyCpuOverTarget: !workflowIsActivated,
    workflowActivatedOn: workflowActivationCutover,
    verifiedHistoricalErroredWorkflowInstanceIds,
    enforceCpuAcceptance
  });
  requireCondition(aiNeurons < FREE_PLAN_LIMITS.workersAiWorkingLimit,
    `Account-wide Workers AI usage ${aiNeurons} exceeds the protected working limit ${FREE_PLAN_LIMITS.workersAiWorkingLimit} neurons/day.`);
  requireCondition(workerRequests < FREE_PLAN_LIMITS.workersRequestsWorkingLimit,
    `Account-wide Workers request usage ${workerRequests} exceeds the protected working limit ${FREE_PLAN_LIMITS.workersRequestsWorkingLimit} requests/day.`);
  if (workflowIsActivated) {
    requireCondition(workflow.expectedWorkflowPresent,
      'A Workflow activation timestamp was supplied without the expected Rusty Workflow resource.');
    requireCondition(workflowInstancesResponse !== null,
      'Cloudflare omitted current-day Rusty Workflow instances; reserve check fails closed.');
  } else if (!workflow.expectedWorkflowPresent) {
    requireCondition(workflowInstancesResponse === null,
      'Workflow instance data was supplied without the expected Rusty Workflow resource.');
  }
  const workflowSteps = workflow.expectedWorkflowPresent
    ? readWorkflowInstances(workflowInstancesResponse, since, until, {
      allowInProgressNaturalInstances: workflowActivatedOn !== null,
      expectedActiveCount: workflow.expectedWorkflowActiveInstanceCount,
      verifiedHistoricalErroredWorkflowInstanceIds
    }) : 0;
  const remainingHeartbeatsToday = countRemainingScheduledHeartbeats(until);
  const plannedRemainingStepsToday = remainingHeartbeatsToday * workflow.plannedStepsPerHeartbeat;
  const projectedWorkflowStepsToday = workflowSteps + plannedRemainingStepsToday;
  requireCondition(projectedWorkflowStepsToday < FREE_PLAN_LIMITS.workflowStepsWorkingLimit &&
    projectedWorkflowStepsToday < FREE_PLAN_LIMITS.workflowStepsPerDay,
    `Account-wide Workflow steps estimated today (${workflowSteps}) plus remaining scheduled Rusty steps (${plannedRemainingStepsToday}) reach or exceed the protected Free-plan working limit.`);
  return {
    queryWindow: { from: since, to: until },
    analyticsSource: 'Cloudflare GraphQL Analytics estimate plus worst-case Workflow instance estimate; not a billing meter',
    accountWideWorkersAiNeurons: aiNeurons,
    freeWorkersAiNeuronsPerDay: FREE_PLAN_LIMITS.workersAiNeuronsPerDay,
    protectedWorkersAiNeuronReserve: FREE_PLAN_LIMITS.workersAiNeuronsPerDay - FREE_PLAN_LIMITS.workersAiWorkingLimit,
    estimatedWorkersAiNeuronsRemaining: Math.max(0, FREE_PLAN_LIMITS.workersAiNeuronsPerDay - aiNeurons),
    accountWideWorkersRequests: workerRequests,
    freeWorkersRequestsPerDay: FREE_PLAN_LIMITS.workersRequestsPerDay,
    scheduledCpuSampleCount,
    scheduledCpuWindow,
    scheduledCpuMedianMs,
    scheduledCpuP95Ms,
    scheduledCpuMaxMs,
    scheduledCpuBaselineSampleCount,
    scheduledCpuPostActivationSampleCount,
    scheduledCpuActivationTime,
    scheduledCpuTargetMet,
    scheduledCpuEvidenceStatus,
    scheduledCpuBaselineOnly,
    workflowCpuWindow,
    workerInvocationCpuGroupCount,
    workerInvocationCpuRequestCount,
    workerInvocationCpuErrorCount,
    workerInvocationCpuP95Ms,
    workerInvocationCpuP999MaxMs,
    workerInvocationCpuWorkflowRequestCount,
    workerInvocationCpuEventTypes,
    workerInvocationCpuBaselineOnly,
    workflowCpuAggregateSampleCount,
    workflowCpuInstanceCount,
    workflowStepHistoricalErroredInstanceCount,
    workflowStepPreWorkflowDeferredInstanceCount,
    workflowCpuEvidenceUnavailableDueToVerifiedDeferrals,
    workflowCpuAggregateTotalMs,
    workflowStepCountTotal,
    workflowCpuAverageMsPerStep,
    workflowCpuAggregateExact,
    workflowCpuSampleIntervalMax,
    workflowStepCpuSampleCount,
    workflowStepCpuP95Ms,
    workflowStepCpuMaxMs,
    workflowStepCpuTargetMet,
    workflowStepCpuEvidenceStatus,
    freeCronCpuLimitMs: FREE_PLAN_LIMITS.workerCpuAcceptanceLimitMs,
    protectedCronCpuP95TargetMs: FREE_PLAN_LIMITS.workerCronCpuP95WorkingLimitMs,
    protectedWorkersRequestReserve: FREE_PLAN_LIMITS.workersRequestsPerDay - FREE_PLAN_LIMITS.workersRequestsWorkingLimit,
    estimatedWorkersRequestsRemaining: Math.max(0, FREE_PLAN_LIMITS.workersRequestsPerDay - workerRequests),
    accountWideWorkflowInstancesToday: workflow.expectedWorkflowPresent ? workflowSteps / FREE_PLAN_LIMITS.workflowStepsPerHeartbeat : 0,
    accountWideWorkflowStepsUsedTodayEstimated: workflowSteps,
    remainingHeartbeatsToday,
    plannedRemainingStepsToday,
    projectedWorkflowStepsToday,
    projectedWorkflowStepHeadroom: FREE_PLAN_LIMITS.workflowStepsWorkingLimit - projectedWorkflowStepsToday,
    ...workflow,
    ...workerUsage
  };
}

// This verifier is part of production release acceptance. Changes to its safety decision
// must retrigger the controlled release so the same approved candidate is rechecked.
export async function runCloudflareFreeReserveCheck({
  token,
  analyticsToken = token,
  accountId,
  fetchImpl = fetch,
  now = new Date(),
  workflowActivatedOn = null,
  enforceCpuAcceptance = true,
  sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
} = {}) {
  requireCondition(typeof token === 'string' && token.trim(), 'CLOUDFLARE_API_TOKEN is required.');
  requireCondition(typeof analyticsToken === 'string' && analyticsToken.trim(), 'CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN is required.');
  requireCondition(typeof accountId === 'string' && accountId.trim(), 'CLOUDFLARE_ACCOUNT_ID is required.');
  requireCondition(typeof fetchImpl === 'function', 'fetch implementation is required.');
  const date = new Date(now);
  requireCondition(Number.isFinite(date.getTime()), 'Free-reserve check requires a valid current timestamp.');
  const since = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())).toISOString();
  const until = date.toISOString();
  const graphqlSince = formatCloudflareGraphqlTime(since);
  const graphqlUntil = formatCloudflareGraphqlTime(until);
  // Cloudflare's scheduled-invocation analytics can lag the most recent Cron.
  // End the 48-hour CPU window ten minutes behind wall-clock time so the
  // newest scheduled slot has time to appear; daily account totals still use
  // the current 'until' timestamp above.
  const { cpuStart, cpuUntil } = minuteAlignedCpuWindow(date);
  const workflowCpuStart = formatCloudflareGraphqlTime(Date.parse(cpuUntil) -
    FREE_PLAN_LIMITS.workflowCpuLookbackHours * 60 * 60 * 1000);
  const headers = {
    Authorization: 'Bearer ' + token.trim(),
    'Content-Type': 'application/json'
  };
  const analyticsHeaders = {
    Authorization: 'Bearer ' + analyticsToken.trim(),
    'Content-Type': 'application/json'
  };
  const accountAnalyticsResponse = await requestCloudflareJson(fetchImpl, CLOUDFLARE_API_BASE + '/graphql', {
    method: 'POST',
    headers: analyticsHeaders,
    body: JSON.stringify({
      query: ACCOUNT_ANALYTICS_QUERY,
      variables: { accountTag: accountId.trim(), start: graphqlSince, end: graphqlUntil, cpuUntil, workflowCpuStart }
    })
  }, 'account analytics');
  // Cloudflare can return a partial scheduled-invocation field when it is
  // combined with other analytics datasets. Fetch the 96-slot Cron history
  // separately, then merge only that field; the evaluator still verifies
  // every expected slot and fails closed on any incomplete response.
  const cpuMidpoint = formatCloudflareGraphqlTime(Date.parse(cpuStart) + 24 * 60 * 60 * 1000);
  const scheduledCpuWindows = [
    { from: cpuStart, to: cpuMidpoint },
    { from: cpuMidpoint, to: cpuUntil }
  ];
  const scheduledCpuResponses = [];
  const adaptiveRecoveryBudget = { remaining: MAX_ADAPTIVE_CRON_RECOVERIES_PER_RELEASE };
  for (const [index, window] of scheduledCpuWindows.entries()) {
    const response = await requestCloudflareJson(fetchImpl, CLOUDFLARE_API_BASE + '/graphql', {
      method: 'POST',
      headers: analyticsHeaders,
      body: JSON.stringify({
        query: SCHEDULED_CPU_ANALYTICS_QUERY,
        variables: { accountTag: accountId.trim(), cpuStart: window.from, cpuUntil: window.to }
      })
    }, 'scheduled Worker CPU analytics');
    scheduledCpuResponses.push(await recoverMissingScheduledCpuSlots(
      fetchImpl,
      CLOUDFLARE_API_BASE + '/graphql',
      analyticsHeaders,
      headers,
      accountId,
      window,
      index + 1,
      response,
      { sleep, adaptiveRecoveryBudget, enforceCpuAcceptance }
    ));
  }
  const graphqlResponse = mergeScheduledCpuAnalytics(
    accountAnalyticsResponse,
    scheduledCpuResponses,
    scheduledCpuWindows
  );
  const workerSettingsResponse = await requestCloudflareJson(fetchImpl,
    CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) +
      '/workers/scripts/rusty-moltbook-live/settings',
    { method: 'GET', headers },
    'Rusty Worker usage model');
  const workflowResponse = await requestCloudflareJson(fetchImpl,
    CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) + '/workflows?per_page=100',
    { method: 'GET', headers },
    'Workflow inventory');
  // Workflow creation is not activation. Only the exact Worker promotion
  // timestamp supplied by the guarded release enables post-activation CPU gates.
  const expectedWorkflowPresent = workflowResponse?.result?.some(workflow =>
    workflow?.name === EXPECTED_WORKFLOW_NAME && workflow?.script_deleted !== true
  ) === true;
  const workflowInstancesResponse = expectedWorkflowPresent
    ? await requestCloudflareJson(fetchImpl,
      CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) +
        '/workflows/' + encodeURIComponent(EXPECTED_WORKFLOW_NAME) + '/instances?per_page=100' +
        '&date_start=' + encodeURIComponent(since) + '&date_end=' + encodeURIComponent(until),
      { method: 'GET', headers },
      'current-day Workflow instances')
    : null;
  const expectedWorkflow = workflowResponse?.result?.find(workflow =>
    workflow?.name === EXPECTED_WORKFLOW_NAME && workflow?.script_deleted !== true
  ) ?? null;
  const erroredCount = expectedWorkflow
    ? safeAnalyticsInteger(expectedWorkflow.instances?.errored, 'Workflow errored instance')
    : 0;
  const verifiedHistoricalErroredWorkflowInstanceIds = [];
  if (erroredCount > 0) {
    // The account inventory counts only instances Cloudflare still retains.
    // A known historical ID may age out of the instance API; that is not a
    // new failure. Enumerate the actual errored set, then verify every current
    // member against the exact allowlist. Unknown errors still fail closed.
    const erroredInstances = await fetchCompleteCurrentErroredWorkflowInstances(
      fetchImpl, accountId, headers, sleep
    );
    requireCondition(erroredCount >= erroredInstances.length,
      'Cloudflare Workflow aggregate errored count is lower than its complete retained errored list; release reserve check fails closed.');
    const expiredHistoricalErroredWorkflowInstanceCount = erroredCount - erroredInstances.length;
    console.error('[rusty-release] verified ' + erroredInstances.length +
      ' retained errored Workflow instances; aggregate-only historical count=' +
      expiredHistoricalErroredWorkflowInstanceCount + ' (Free-plan retention).');
    const knownHistoricalErrors = new Map(
      KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.map(item => [item.id, item])
    );
    const seenErroredIds = new Set();
    const unverifiedErroredDiagnostics = [];
    for (let index = 0; index < erroredInstances.length; index += 1) {
      const listEntry = erroredInstances[index];
      const id = listEntry?.id;
      const duplicateId = typeof id === 'string' && seenErroredIds.has(id);
      if (typeof id === 'string') seenErroredIds.add(id);
      const expected = typeof id === 'string' ? knownHistoricalErrors.get(id) : null;
      let detail = null;
      let detailFetchError = null;
      if (typeof id === 'string' && /^rusty-online-[0-9]{17}$/u.test(id)) {
        try {
          detail = await requestCloudflareJson(fetchImpl,
            CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) +
              '/workflows/' + encodeURIComponent(EXPECTED_WORKFLOW_NAME) + '/instances/' +
              encodeURIComponent(id),
            { method: 'GET', headers },
            expected ? 'known historical errored Rusty Workflow instance' : 'unrecognised errored Rusty Workflow instance');
        } catch (error) {
          detailFetchError = safeWorkflowDiagnosticText(error instanceof Error ? error.message : String(error), 320);
        }
      }
      const summary = summarizeErroredWorkflowInstance(detail?.result, listEntry);
      let verificationError = null;
      if (expected && listEntry?.status === 'errored' && !duplicateId && detail?.result) {
        try {
          verifyHistoricalWorkflowInstance(detail.result, expected, until);
        } catch (error) {
          verificationError = safeWorkflowDiagnosticText(error instanceof Error ? error.message : String(error), 320);
        }
      }
      if (!expected || listEntry?.status !== 'errored' || duplicateId || !detail?.result || verificationError) {
        unverifiedErroredDiagnostics.push({
          ...summary,
          allowlistMatch: Boolean(expected),
          duplicateId,
          detailFetchError,
          verificationError
        });
        continue;
      }
      verifiedHistoricalErroredWorkflowInstanceIds.push(id);
    }
    if (unverifiedErroredDiagnostics.length > 0) {
      console.error('[rusty-release] Unverified errored Workflow instance diagnostics: ' +
        JSON.stringify(unverifiedErroredDiagnostics));
      const diagnosticIds = unverifiedErroredDiagnostics
        .map(item => item.id || '[invalid-id]')
        .join(', ');
      throw new Error(
        'Cloudflare reports ' + unverifiedErroredDiagnostics.length +
        ' unexplained errored Workflow instance(s) [' + diagnosticIds +
        ']; release reserve check fails closed.'
      );
    }
  }
  const evaluateSnapshot = (snapshotWorkflowResponse, snapshotInstancesResponse, workflowActiveCountReconciliation = null) => {
    const result = evaluateCloudflareFreeReserve({
      graphqlResponse,
      workflowResponse: snapshotWorkflowResponse,
      workflowInstancesResponse: snapshotInstancesResponse,
      workerSettingsResponse, since, until, cpuStart, cpuUntil, workflowCpuStart,
      workflowActivatedOn, verifiedHistoricalErroredWorkflowInstanceIds,
      allowExpiredHistoricalErroredInstances: true,
      enforceCpuAcceptance
    });
    return workflowActiveCountReconciliation
      ? { ...result, workflowActiveCountReconciliation }
      : result;
  };

  let currentWorkflowResponse = workflowResponse;
  let currentWorkflowInstancesResponse = workflowInstancesResponse;
  for (let attempt = 1; attempt <= MAX_WORKFLOW_SNAPSHOT_RECONCILIATION_ATTEMPTS; attempt += 1) {
    try {
      return evaluateSnapshot(currentWorkflowResponse, currentWorkflowInstancesResponse);
    } catch (error) {
      const isActiveCountSnapshotMismatch = error instanceof Error &&
        error.message.includes('active Rusty Workflow inventory counts do not match the verified natural instance list');
      if (!isActiveCountSnapshotMismatch || !workflowActivatedOn) {
        throw error;
      }

      if (attempt === MAX_WORKFLOW_SNAPSHOT_RECONCILIATION_ATTEMPTS) {
        // The aggregate Workflow resource can retain a stale running count
        // after the detailed instance has already completed or errored.
        // Reconcile only against complete status-filtered lists, then require
        // every active ID/status to match the current-day natural instance list.
        const activeByStatus = {};
        for (const status of ['queued', 'running', 'waiting']) {
          activeByStatus[status] = await fetchCompleteCurrentActiveWorkflowInstances(
            fetchImpl, accountId, headers, status
          );
        }
        const verifiedActiveInstances = Object.values(activeByStatus).flat();
        // The initial current-day list was fetched before the status-filtered
        // lists. A natural Cron can start or finish between those separate GETs.
        // Take a fresh current-day snapshot after the status lists so the
        // identity comparison is made against the latest available view.
        const reconciledCurrentDayInstancesResponse = await requestCloudflareJson(fetchImpl,
          CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) +
            '/workflows/' + encodeURIComponent(EXPECTED_WORKFLOW_NAME) + '/instances?per_page=100' +
            '&date_start=' + encodeURIComponent(since) + '&date_end=' + encodeURIComponent(until),
          { method: 'GET', headers },
          'reconciled current-day Workflow instances after active-status lists');
        const currentDayActiveInstances = (reconciledCurrentDayInstancesResponse?.result ?? [])
          .filter(instance => ['queued', 'running', 'waiting'].includes(instance?.status));
        const sameInstances = verifiedActiveInstances.length === currentDayActiveInstances.length &&
          verifiedActiveInstances.every(instance => currentDayActiveInstances.some(current =>
            current?.id === instance.id && current?.status === instance.status
          ));
        requireCondition(sameInstances,
          'Cloudflare status-filtered active Workflow instances do not match the current-day natural instance list; release reserve check fails closed.');
        const verifiedCounts = Object.fromEntries(
          Object.entries(activeByStatus).map(([status, instances]) => [status, instances.length])
        );
        const aggregateWorkflow = currentWorkflowResponse?.result?.find(workflow =>
          workflow?.name === EXPECTED_WORKFLOW_NAME && workflow?.script_deleted !== true
        );
        requireCondition(aggregateWorkflow && aggregateWorkflow.instances &&
          currentWorkflowResponse?.result?.length === currentWorkflowResponse?.result_info?.total_count,
        'Cloudflare Workflow aggregate inventory is incomplete during active-status reconciliation; release reserve check fails closed.');
        const reportedCounts = Object.fromEntries(
          ['queued', 'running', 'waiting'].map(status => [
            status, safeAnalyticsInteger(aggregateWorkflow.instances[status], 'Workflow ' + status + ' instance')
          ])
        );
        const reconciledWorkflowResponse = {
          ...currentWorkflowResponse,
          result: currentWorkflowResponse.result.map(workflow =>
            workflow === aggregateWorkflow
              ? { ...workflow, instances: { ...workflow.instances, ...verifiedCounts } }
              : workflow
          )
        };
        return evaluateSnapshot(reconciledWorkflowResponse, reconciledCurrentDayInstancesResponse, {
          source: 'complete-status-filtered-instance-lists-after-current-day-refresh',
          aggregateReportedCounts: reportedCounts,
          verifiedCounts
        });
      }

      // Cloudflare's aggregate Workflow inventory and detailed instance list
      // are separate GET snapshots. Re-read the pair for this exact race;
      // all other failures remain immediately fail-closed. No Workflow or
      // Worker mutation is performed.
      console.error('[rusty-release] aggregate Workflow inventory and detailed natural-instance snapshots disagreed; performing bounded read-only reconciliation attempt ' + (attempt + 1) + '/' + MAX_WORKFLOW_SNAPSHOT_RECONCILIATION_ATTEMPTS + '.');
      await sleep(WORKFLOW_SNAPSHOT_RECONCILIATION_DELAY_MS);
      currentWorkflowResponse = await requestCloudflareJson(fetchImpl,
        CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) + '/workflows?per_page=100',
        { method: 'GET', headers },
        'reconciled Workflow inventory');
      const currentExpectedWorkflow = currentWorkflowResponse?.result?.find(workflow =>
        workflow?.name === EXPECTED_WORKFLOW_NAME && workflow?.script_deleted !== true
      ) ?? null;
      const currentErroredCount = currentExpectedWorkflow
        ? safeAnalyticsInteger(currentExpectedWorkflow.instances?.errored, 'Workflow errored instance')
        : 0;
      const currentErroredInstances = currentErroredCount > 0
        ? await fetchCompleteCurrentErroredWorkflowInstances(
          fetchImpl, accountId, headers, sleep
        )
        : [];
      const currentErroredIds = currentErroredInstances.map(instance => instance?.id);
      requireCondition(
        currentErroredIds.length === verifiedHistoricalErroredWorkflowInstanceIds.length &&
        new Set(currentErroredIds).size === currentErroredIds.length &&
        currentErroredIds.every((id, index) =>
          typeof id === 'string' &&
          currentErroredInstances[index]?.status === 'errored' &&
          verifiedHistoricalErroredWorkflowInstanceIds.includes(id)
        ),
        'Cloudflare errored Workflow inventory changed during bounded snapshot reconciliation; release reserve check fails closed.'
      );
      const currentExpectedWorkflowPresent = currentExpectedWorkflow !== null;
      currentWorkflowInstancesResponse = currentExpectedWorkflowPresent
        ? await requestCloudflareJson(fetchImpl,
          CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) +
            '/workflows/' + encodeURIComponent(EXPECTED_WORKFLOW_NAME) + '/instances?per_page=100' +
            '&date_start=' + encodeURIComponent(since) + '&date_end=' + encodeURIComponent(until),
          { method: 'GET', headers },
          'reconciled current-day Workflow instances')
        : null;
    }
  }
  throw new Error('Workflow inventory snapshot reconciliation ended without a verified result.');
}

if (process.argv[1]?.endsWith('verify-rusty-d1-free-reserve.mjs')) {
  const [databaseListPath, usagePath, since, until] = process.argv.slice(2);
  if (!databaseListPath || !usagePath || !since || !until) {
    throw new Error('Usage: node verify-rusty-d1-free-reserve.mjs <database-list.json> <usage.json> <since> <until>');
  }
  const databaseList = JSON.parse(readFileSync(databaseListPath, 'utf8'));
  const usage = JSON.parse(readFileSync(usagePath, 'utf8'));
  const d1 = evaluateD1FreeReserve({ databaseList, usage, since, until });
  process.stdout.write(JSON.stringify({ d1 }) + '\\n');
}
