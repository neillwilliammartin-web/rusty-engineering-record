import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
  aggregateObservabilitySocialPulse,
  normalizeObservabilitySocialPulseRows
} from './rusty-observability-social-pulse.mjs';

export const OBSERVABILITY_ENDPOINT = 'https://api.cloudflare.com/client/v4/accounts/{account_id}/workers/observability/telemetry/query';
export const OBSERVABILITY_DATASET = 'cloudflare-workers';
// Observability's service filter and the deployed Worker script identity are
// separate fields. Both are confirmed against the live deployment inventory.
export const RUSTY_OBSERVABILITY_SERVICE = 'rusty-moltbook-live';
export const RUSTY_WORKER_SCRIPT_NAME = 'rusty-moltbook-live';
export const RUSTY_OBSERVABILITY_SERVICE = 'rusty-moltbook-live';
export const RUSTY_HEARTBEAT_EVENT = 'rusty-worker-step-batch-finished';
export const MAX_QUERY_EVENTS = 2_000;
export const MAX_QUERY_PAGES = 3;
export const MAX_QUERY_ROWS_READ = 800_000;
export const MAX_QUERY_BYTES_READ = 35_000_000;
export const MAX_HISTORY_HEARTBEATS = 2_000;
export const HISTORY_RETENTION_MS = 30 * 24 * 60 * 60 * 1_000;
export const INGESTION_LAG_MS = 90 * 1_000;
export const QUERY_OVERLAP_MS = 2 * 60 * 1_000;
export const DEFAULT_INTERVAL_MS = 30 * 60 * 1_000;
export const MAX_QUERY_WINDOW_MS = DEFAULT_INTERVAL_MS + QUERY_OVERLAP_MS;

export const WATCHDOG_ERRORS = Object.freeze({
  CONFIGURATION: {
    code: 'RST-OBS-001',
    description: 'The Cloudflare Observability read-only token or account ID is missing or invalid.'
  },
  QUERY_UNAVAILABLE: {
    code: 'RST-OBS-002',
    description: 'Cloudflare Observability could not return Rusty heartbeat events.'
  },
  RESPONSE_INVALID: {
    code: 'RST-OBS-003',
    description: 'Cloudflare returned an unexpected Observability response.'
  },
  SCAN_BUDGET_LOCKOUT: {
    code: 'RST-OBS-004',
    description: 'A previous Observability query exceeded the scan budget. No repeat query was attempted.'
  }
});

function validDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function iso(ms) {
  return new Date(ms).toISOString();
}

function parseIso(value) {
  const parsed = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function safeError(error) {
  const status = Number(error?.status);
  if (status === 429) return {
    ...WATCHDOG_ERRORS.QUERY_UNAVAILABLE,
    detail: 'Cloudflare rate-limited the read-only Observability query. No retry was attempted.',
    retryable: true
  };
  return {
    ...WATCHDOG_ERRORS.QUERY_UNAVAILABLE,
    detail: 'The read-only Observability request failed. Response details were not copied into logs.',
    retryable: true
  };
}

function queryBody(accountId, from, to, offset = null) {
  return {
    queryId: 'rusty-social-pulse-cross-heartbeat',
    timeframe: { from, to },
    view: 'events',
    limit: MAX_QUERY_EVENTS,
    dry: true,
    ...(offset ? { offset, offsetDirection: 'next' } : {}),
    parameters: {
      datasets: [OBSERVABILITY_DATASET],
      filterCombination: 'and',
      filters: [
        { key: '$metadata.service', operation: 'eq', type: 'string', value: RUSTY_OBSERVABILITY_SERVICE },
        { key: 'event', operation: 'eq', type: 'string', value: RUSTY_HEARTBEAT_EVENT }
      ]
    }
  };
}

async function queryPage({ fetchImpl, accountId, token, from, to, offset }) {
  const url = OBSERVABILITY_ENDPOINT.replace('{account_id}', accountId);
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + token,
      'content-type': 'application/json',
      accept: 'application/json'
    },
    body: JSON.stringify(queryBody(accountId, from, to, offset))
  });
  if (!response?.ok) {
    const error = new Error('Cloudflare Observability query failed');
    error.status = response?.status;
    throw error;
  }
  let payload;
  try { payload = await response.json(); }
  catch { throw new TypeError('Cloudflare Observability response was not valid JSON'); }
  if (payload?.success !== true || !payload?.result?.events ||
      !Array.isArray(payload.result.events.events)) {
    throw new TypeError('Cloudflare Observability response did not contain event rows');
  }
  return payload;
}

function mergeHeartbeats(previous, current, nowMs) {
  const byKey = new Map();
  for (const item of [...previous, ...current]) {
    if (!item || typeof item !== 'object') continue;
    const observedMs = parseIso(item.observedAt);
    if (observedMs === null || observedMs < nowMs - HISTORY_RETENTION_MS) continue;
    const key = typeof item.eventId === 'string' && item.eventId
      ? 'event:' + item.eventId
      : typeof item.heartbeatId === 'string' && item.heartbeatId && item.observedAt
        ? 'heartbeat-observation:' + item.heartbeatId + ':' + item.observedAt
        : 'observation:' + item.observedAt;
    const existing = byKey.get(key);
    if (!existing || (item.recentInteractions?.length ?? 0) > (existing.recentInteractions?.length ?? 0)) {
      byKey.set(key, item);
    }
  }
  const merged = [...byKey.values()].sort((a, b) =>
    (parseIso(a.observedAt) ?? 0) - (parseIso(b.observedAt) ?? 0));
  const trimmed = merged.length > MAX_HISTORY_HEARTBEATS;
  return {
    heartbeats: trimmed ? merged.slice(-MAX_HISTORY_HEARTBEATS) : merged,
    trimmed
  };
}

export function formatSocialPulseSummary(result) {
  const aggregate = result.aggregate;
  const lines = [
    'RUSTY SOCIAL PULSE — CROSS-HEARTBEAT REPORT',
    'Status: ' + (result.status === 'checked' ? 'CHECKED' : result.status.toUpperCase()),
    'Query window (UTC): ' + result.queryWindow.from + ' to ' + result.queryWindow.to,
    'Heartbeats with Social Pulse: ' + aggregate.heartbeatsWithSocialPulse,
    'Unique interactions: ' + aggregate.uniqueInteractionCount,
    'Duplicate observations suppressed: ' + aggregate.duplicateObservationsSuppressed,
    'Omitted interactions: ' + aggregate.omittedInteractions,
    'Non-deduplicable interactions: ' + aggregate.nonDeduplicableRecords,
    ''
  ];

  lines.push('REPEAT CONTACTS');
  if (aggregate.repeatActors.length) {
    for (const actor of aggregate.repeatActors.slice(0, 10)) {
      lines.push('- ' + actor.actorName + ' — ' + actor.interactions +
        ' interactions; first contact ' + (actor.firstContactAt ?? 'not supplied') +
        '; latest contact ' + (actor.lastContactAt ?? 'not supplied') +
        '; threads ' + actor.threadReferences.length);
    }
  } else lines.push('- No repeat actor IDs were confirmed in this query window.');
  lines.push('', 'UNANSWERED PUBLIC CONVERSATIONS');
  if (aggregate.unansweredConversations.length) {
    for (const item of aggregate.unansweredConversations.slice(0, 10)) {
      lines.push('- ' + (item.actorName ?? 'Unknown account') + ' — ' +
        item.threadType + ' ' + item.threadId + '; ' + item.interactionCount +
        ' interaction(s); identity ' + item.identityStatus);
    }
  } else lines.push('- No explicitly unanswered conversations were identified.');
  lines.push('', 'RECENT INTERACTIONS');
  for (const item of aggregate.interactions.slice(-5).reverse()) {
    lines.push('- ' + (item.actorName ?? 'Unknown account') + ' [' + item.type + ']: ' +
      (item.contentPreview ?? 'No public text supplied') + ' — ' +
      (item.replyStatus ?? 'No reply status recorded') + '.');
  }
  if (aggregate.identityUnverifiedInteractions.length) {
    lines.push('', 'IDENTITY UNVERIFIED: ' + aggregate.identityUnverifiedInteractions.length +
      ' interaction(s) have no stable actor ID or conflicting actor IDs.');
  }
  lines.push('', 'COVERAGE');
  lines.push('- ' + aggregate.coverageStatus.toUpperCase());
  lines.push('- History gap: ' + (aggregate.historyGap ? 'YES' : 'NO'));
  lines.push('- Query truncated: ' + (aggregate.queryTruncated ? 'YES' : 'NO'));
  lines.push('- Event payloads truncated: ' + aggregate.truncatedHeartbeats);
  lines.push('- Normalization incomplete: ' + (aggregate.normalizationIncomplete ? 'YES' : 'NO'));
  lines.push('- Query pages: ' + result.query.pages + '; rows returned: ' + result.query.rowsReturned);
  lines.push('- Rows scanned: ' + result.query.rowsRead + '; bytes scanned: ' + result.query.bytesRead);
  lines.push('- Query budget exceeded: ' + (result.query.queryBudgetExceeded ? 'YES' : 'NO'));
  lines.push('- Cloudflare query elapsed: ' + result.query.elapsedSeconds + ' seconds');
  lines.push('- ' + aggregate.identityRule);
  lines.push('- ' + aggregate.contactTimeRule);
  lines.push('- ' + aggregate.unansweredRule);
  lines.push('- ' + aggregate.limitation);
  return lines.join('\n');
}

export async function runObservabilitySocialPulseWatchdog({
  env = process.env,
  fetchImpl = globalThis.fetch,
  now = new Date(),
  previousState = null,
  historyStatus = 'unavailable'
} = {}) {
  const current = validDate(now);
  if (!current) throw new TypeError('now must be a valid date');
  const nowMs = current.getTime();
  const toMs = nowMs - INGESTION_LAG_MS;
  const token = env.CLOUDFLARE_ANALYTICS_API_TOKEN;
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;

  if (!token || typeof token !== 'string' || !/^[a-f0-9]{32}$/iu.test(accountId ?? '')) {
    const error = { ...WATCHDOG_ERRORS.CONFIGURATION, retryable: false };
    return {
      ok: false, status: 'unavailable', errors: [error],
      queryWindow: { from: null, to: iso(toMs) },
      query: { pages: 0, rowsReturned: 0, rowsRead: 0, bytesRead: 0, elapsedSeconds: 0 },
      aggregate: aggregateObservabilitySocialPulse([], {
        from: iso(Math.max(0, toMs - DEFAULT_INTERVAL_MS)), to: iso(toMs),
        historyGap: true, normalizationIncomplete: true
      }),
      nextState: previousState ?? { version: 1, lastQueriedTo: null, heartbeats: [] }
    };
  }
  if (typeof fetchImpl !== 'function') {
    const error = { ...WATCHDOG_ERRORS.CONFIGURATION, detail: 'This runner has no HTTP request function.', retryable: false };
    return { ok: false, status: 'unavailable', errors: [error], nextState: previousState };
  }
  if (previousState?.queryBudgetLockout === true && env.RUSTY_OBSERVABILITY_FORCE_QUERY !== 'true') {
    const error = { ...WATCHDOG_ERRORS.SCAN_BUDGET_LOCKOUT, retryable: false };
    return {
      ok: false, status: 'unavailable', errors: [error],
      queryWindow: { from: null, to: iso(toMs) },
      query: { pages: 0, rowsReturned: 0, rowsRead: 0, bytesRead: 0, elapsedSeconds: 0, queryBudgetExceeded: true },
      nextState: previousState
    };
  }

  const previousLastQueried = parseIso(previousState?.lastQueriedTo);
  let historyGapSince = parseIso(previousState?.historyGapSince);
  const missingCheckpoint = historyStatus !== 'restored' || previousLastQueried === null;
  if (missingCheckpoint && historyGapSince === null) historyGapSince = nowMs;
  const historyGapActive = historyGapSince !== null;
  const requestedFrom = !historyGapActive
    ? previousLastQueried - QUERY_OVERLAP_MS
    : toMs - DEFAULT_INTERVAL_MS;
  // Keep every API request within one heartbeat interval plus its small overlap.
  // A missed checkpoint is reported as a gap; it never triggers a seven-day scan.
  const maximumWindowFrom = toMs - MAX_QUERY_WINDOW_MS;
  const fromMs = Math.max(requestedFrom, maximumWindowFrom);
  let historyLimitReached = requestedFrom < maximumWindowFrom;
  const from = iso(fromMs), to = iso(toMs);

  let rows = [];
  let pages = 0, rowsRead = 0, bytesRead = 0, elapsedSeconds = 0;
  let matchedCount = 0, offset = null, queryTruncated = false, queryBudgetExceeded = false;
  try {
    while (pages < MAX_QUERY_PAGES) {
      const payload = await queryPage({ fetchImpl, accountId, token, from: fromMs, to: toMs, offset });
      const result = payload.result;
      const pageRows = result.events.events;
      rows.push(...pageRows);
      matchedCount = Math.max(matchedCount, Number(result.events.count) || 0);
      rowsRead += Number(result.statistics?.rows_read) || 0;
      bytesRead += Number(result.statistics?.bytes_read) || 0;
      elapsedSeconds += Number(result.statistics?.elapsed) || 0;
      pages += 1;

      if (rowsRead > MAX_QUERY_ROWS_READ || bytesRead > MAX_QUERY_BYTES_READ) {
        queryBudgetExceeded = true;
        queryTruncated = true;
        break;
      }
      if (rows.length >= matchedCount || pageRows.length < MAX_QUERY_EVENTS) break;
      const lastId = pageRows.at(-1)?.$metadata?.id;
      if (!lastId || pages >= MAX_QUERY_PAGES) {
        queryTruncated = true;
        break;
      }
      offset = lastId;
    }
    if (rows.length < matchedCount) queryTruncated = true;
  } catch (error) {
    const classified = safeError(error);
    return {
      ok: false, status: 'unavailable', errors: [classified],
      queryWindow: { from, to },
      query: { pages, rowsReturned: rows.length, rowsRead, bytesRead, elapsedSeconds, queryBudgetExceeded },
      nextState: previousState ?? { version: 1, lastQueriedTo: null, heartbeats: [] }
    };
  }

  const normalized = normalizeObservabilitySocialPulseRows(rows);
  const priorHeartbeats = Array.isArray(previousState?.heartbeats) ? previousState.heartbeats : [];
  const merged = mergeHeartbeats(priorHeartbeats, normalized.heartbeats, nowMs);
  const normalizationIncomplete = normalized.stats.normalizationIncomplete ||
    normalized.stats.normalisedHeartbeats === 0;
  if (historyLimitReached || merged.trimmed || queryTruncated || normalizationIncomplete) {
    historyGapSince = nowMs;
  }
  if (historyGapSince !== null && nowMs - historyGapSince >= HISTORY_RETENTION_MS) {
    historyGapSince = null;
  }
  const historyGap = historyGapSince !== null;
  const aggregate = aggregateObservabilitySocialPulse(merged.heartbeats, {
    from: iso(Math.max(nowMs - HISTORY_RETENTION_MS, fromMs)),
    to,
    queryTruncated,
    historyLimitReached: historyLimitReached || merged.trimmed,
    historyGap,
    normalizationIncomplete
  });
  const canAdvanceCheckpoint = !queryTruncated && !queryBudgetExceeded;
  const query = {
    pages, matchedCount, rowsReturned: rows.length,
    rowsRead, bytesRead, elapsedSeconds: Number(elapsedSeconds.toFixed(3)), queryBudgetExceeded
  };
  const result = {
    ok: true,
    status: aggregate.coverageStatus === 'bounded-query-complete' ? 'checked' : 'partial',
    errors: [],
    queryWindow: { from, to },
    query,
    normalization: normalized.stats,
    aggregate
  };
  const nextState = {
    version: 1,
    lastQueriedTo: canAdvanceCheckpoint ? to : (previousState?.lastQueriedTo ?? null),
    updatedAt: current.toISOString(),
    historyGapSince: historyGapSince === null ? null : iso(historyGapSince),
    queryBudgetLockout: queryBudgetExceeded,
    heartbeats: merged.heartbeats
  };
  return { ...result, summary: formatSocialPulseSummary(result), nextState };
}

async function main() {
  const statePath = process.env.RUSTY_SOCIAL_PULSE_STATE;
  const historyStatus = process.env.RUSTY_SOCIAL_PULSE_HISTORY_STATUS ?? 'unavailable';
  let previousState = null;
  if (statePath) {
    try { previousState = JSON.parse(readFileSync(statePath, 'utf8')); }
    catch { previousState = null; }
  }
  const result = await runObservabilitySocialPulseWatchdog({ previousState, historyStatus });
  if (result.nextState) {
    mkdirSync('state', { recursive: true });
    writeFileSync('state/next-state.json', JSON.stringify(result.nextState, null, 2) + '\n');
  }
  if (result.summary) {
    mkdirSync('state', { recursive: true });
    writeFileSync('state/social-pulse-report.txt', result.summary + '\n');
    process.stdout.write(result.summary + '\n');
  } else {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  }
  if (result.status === 'unavailable') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
