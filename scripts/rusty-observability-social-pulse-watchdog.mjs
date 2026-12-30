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
export const RUSTY_HEARTBEAT_EVENT = 'rusty-worker-step-batch-finished';
export const MAX_QUERY_EVENTS = 1;
export const MAX_QUERY_PAGES = 1;
export const MAX_QUERY_ROWS_READ = 50_000;
export const MAX_QUERY_BYTES_READ = 5_000_000;
export const MAX_HISTORY_HEARTBEATS = 2_000;
export const HISTORY_RETENTION_MS = 30 * 24 * 60 * 60 * 1_000;
export const AGGREGATION_WINDOW_MS = 7 * 24 * 60 * 60 * 1_000;
// A gap beyond 45 minutes means at least one :15/:45 scheduled checkpoint was missed.
export const MAX_CHECKPOINT_GAP_MS = 45 * 60 * 1_000;
export const MAX_QUERY_WINDOW_MS = 1_000;
export const QUERY_TIME_TOLERANCE_MS = 500;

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

function queryBody({ from, to, heartbeatId, eventTimestampMs, scheduledTimeMs }) {
  return {
    queryId: 'rusty-heartbeat-exact-field-filter',
    timeframe: { from, to },
    view: 'events',
    limit: MAX_QUERY_EVENTS,
    dry: true,
    parameters: {
      datasets: [OBSERVABILITY_DATASET],
      filterCombination: 'and',
      filters: [
        { key: '$metadata.service', operation: 'eq', type: 'string', value: RUSTY_OBSERVABILITY_SERVICE },
        { key: '$workers.scriptName', operation: 'eq', type: 'string', value: RUSTY_WORKER_SCRIPT_NAME },
        { key: '$workers.eventType', operation: 'eq', type: 'string', value: 'scheduled' },
        { key: '$workers.event.cron', operation: 'eq', type: 'string', value: '15,45 * * * *' },
        { key: '$workers.event.scheduledTime', operation: 'eq', type: 'number', value: Math.floor(scheduledTimeMs / 1_000) },
        { key: 'event', operation: 'eq', type: 'string', value: RUSTY_HEARTBEAT_EVENT },
        { key: 'heartbeatId', operation: 'eq', type: 'string', value: heartbeatId },
        { key: 'observabilityEventTimestampMs', operation: 'eq', type: 'number', value: eventTimestampMs }
      ]
    }
  };
}

async function queryPage({ fetchImpl, accountId, token, from, to, heartbeatId, eventTimestampMs, scheduledTimeMs }) {
  const url = OBSERVABILITY_ENDPOINT.replace('{account_id}', accountId);
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + token,
      'content-type': 'application/json',
      accept: 'application/json'
    },
    body: JSON.stringify(queryBody({ from, to, heartbeatId, eventTimestampMs, scheduledTimeMs }))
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

  const latest = aggregate.latestHeartbeatSummary;
  lines.push('LATEST HEARTBEAT NOTIFICATION SUMMARY');
  if (latest) {
    const display = value => Number.isSafeInteger(value) && value >= 0
      ? String(value).replace(/\\B(?=(\\d{3})+(?!\\d))/gu, ',') : 'NOT SUPPLIED';
    lines.push('- Heartbeat: ' + (latest.heartbeatId ?? 'not supplied') +
      ' at ' + (latest.observedAt ?? 'time not supplied'));
    lines.push('- Inbox status: ' + (latest.status ?? 'not supplied'));
    lines.push('- Identified new follower notifications: ' + display(latest.newFollowerNotifications));
    lines.push('- Pending notifications loaded: ' + display(latest.pendingNotificationsLoaded));
    lines.push('- Change since previous complete heartbeat: ' +
      (aggregate.pendingNotificationsLoadedDelta === null
        ? 'NOT AVAILABLE — two consecutive complete observations were not available'
        : String(aggregate.pendingNotificationsLoadedDelta)));
    lines.push('- Unclassified notifications held: ' + display(latest.unclassifiedNotificationsHeld));
    lines.push('- Unclassified notification types: ' +
      (Array.isArray(latest.unclassifiedNotificationTypes)
        ? (latest.unclassifiedNotificationTypes.join(', ') || 'none reported')
        : 'NOT SUPPLIED'));
  } else {
    lines.push('- No saved per-heartbeat notification summary was available.');
  }
  lines.push('- Summary coverage: ' + aggregate.summaryCoverageStatus.toUpperCase(), '');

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
  const formatInteger = value => String(Math.max(0, Math.trunc(Number(value) || 0)))
    .replace(/\B(?=(\d{3})+(?!\d))/gu, ',');
  lines.push('- Exact heartbeat: ' + (result.query.exactHeartbeatId ?? 'NOT AVAILABLE'));
  lines.push('- Query pages: ' + result.query.pages + '; rows returned: ' + result.query.rowsReturned);
  lines.push('- Rows scanned: ' + formatInteger(result.query.rowsRead) + '; bytes scanned: ' + formatInteger(result.query.bytesRead));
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
  const token = env.CLOUDFLARE_ANALYTICS_API_TOKEN;
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const heartbeatId = typeof env.RUSTY_OBSERVABILITY_HEARTBEAT_ID === 'string'
    ? env.RUSTY_OBSERVABILITY_HEARTBEAT_ID.trim()
    : '';
  const eventTimestampMs = Number(env.RUSTY_OBSERVABILITY_EVENT_TIMESTAMP_MS);
  const scheduledTimeMs = Number(env.RUSTY_OBSERVABILITY_SCHEDULED_TIME_MS);
  const validIdentity = /^[A-Za-z0-9_-]{1,160}$/u.test(heartbeatId);
  const validTimestamp = Number.isSafeInteger(eventTimestampMs) && eventTimestampMs > 0;
  const validScheduledTime = Number.isSafeInteger(scheduledTimeMs) && scheduledTimeMs > 0;

  if (!token || typeof token !== 'string' || !/^[a-f0-9]{32}$/iu.test(accountId ?? '') ||
      !validIdentity || !validTimestamp || !validScheduledTime) {
    const error = {
      ...WATCHDOG_ERRORS.CONFIGURATION,
      description: 'Cloudflare credentials and the exact heartbeat ID, log timestamp and scheduled time are required. No broad search was attempted.',
      retryable: false
    };
    return {
      ok: false, status: 'unavailable', errors: [error],
      queryWindow: { from: null, to: null },
      query: { pages: 0, rowsReturned: 0, rowsRead: 0, bytesRead: 0, elapsedSeconds: 0, queryBudgetExceeded: false },
      aggregate: aggregateObservabilitySocialPulse([], {
        from: iso(Math.max(0, nowMs - AGGREGATION_WINDOW_MS)), to: current.toISOString(),
        historyGap: true, normalizationIncomplete: true
      }),
      nextState: previousState ?? { version: 2, lastQueriedTo: null, heartbeats: [] }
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
      queryWindow: { from: null, to: null },
      query: { pages: 0, rowsReturned: 0, rowsRead: 0, bytesRead: 0, elapsedSeconds: 0, queryBudgetExceeded: true },
      nextState: previousState
    };
  }

  const fromMs = eventTimestampMs - QUERY_TIME_TOLERANCE_MS;
  const toMs = eventTimestampMs + QUERY_TIME_TOLERANCE_MS;
  if (toMs - fromMs !== MAX_QUERY_WINDOW_MS) {
    throw new Error('Exact heartbeat query window must remain one second.');
  }
  const from = iso(fromMs), to = iso(toMs);
  let rows = [];
  let pages = 0, rowsRead = 0, bytesRead = 0, elapsedSeconds = 0;
  let matchedCount = 0, queryTruncated = false, queryBudgetExceeded = false;
  try {
    const payload = await queryPage({
      fetchImpl, accountId, token, from: fromMs, to: toMs,
      heartbeatId, eventTimestampMs, scheduledTimeMs
    });
    const result = payload.result;
    rows = result.events.events.slice(0, MAX_QUERY_EVENTS);
    matchedCount = Math.max(0, Number(result.events.count) || 0);
    rowsRead = Number(result.statistics?.rows_read) || 0;
    bytesRead = Number(result.statistics?.bytes_read) || 0;
    elapsedSeconds = Number(result.statistics?.elapsed) || 0;
    pages = 1;
    queryBudgetExceeded = rowsRead > MAX_QUERY_ROWS_READ || bytesRead > MAX_QUERY_BYTES_READ;
    queryTruncated = matchedCount > rows.length || result.events.events.length > MAX_QUERY_EVENTS;
  } catch (error) {
    const classified = safeError(error);
    return {
      ok: false, status: 'unavailable', errors: [classified],
      queryWindow: { from, to },
      query: { pages, rowsReturned: rows.length, rowsRead, bytesRead, elapsedSeconds, queryBudgetExceeded },
      nextState: previousState ?? { version: 2, lastQueriedTo: null, heartbeats: [] }
    };
  }

  const exactRow = rows.length === 1 ? rows[0] : null;
  const exactSource = exactRow?.source && typeof exactRow.source === 'object' ? exactRow.source : null;
  const rowTimestamp = Number(exactRow?.timestamp);
  const exactMatch = Boolean(exactSource &&
    exactSource.event === RUSTY_HEARTBEAT_EVENT &&
    exactSource.heartbeatId === heartbeatId &&
    Number(exactSource.observabilityEventTimestampMs) === eventTimestampMs &&
    Number(exactSource.scheduledTime) === scheduledTimeMs &&
    Math.abs(rowTimestamp - eventTimestampMs) <= QUERY_TIME_TOLERANCE_MS);
  if (!exactMatch) queryTruncated = true;

  const normalized = normalizeObservabilitySocialPulseRows(exactMatch ? rows : []);
  const priorHeartbeats = Array.isArray(previousState?.heartbeats) ? previousState.heartbeats : [];
  const merged = mergeHeartbeats(priorHeartbeats, normalized.heartbeats, nowMs);
  const previousLastQueried = parseIso(previousState?.lastQueriedTo);
  let historyGapSince = parseIso(previousState?.historyGapSince);
  const missingCheckpoint = historyStatus !== 'restored' || previousLastQueried === null;
  const checkpointGap = previousLastQueried !== null &&
    eventTimestampMs - previousLastQueried > MAX_CHECKPOINT_GAP_MS;
  if ((missingCheckpoint || checkpointGap) && historyGapSince === null) historyGapSince = nowMs;
  if (merged.trimmed || queryTruncated || normalized.stats.normalizationIncomplete ||
      normalized.stats.normalisedHeartbeats === 0 || queryBudgetExceeded) {
    historyGapSince = nowMs;
  }
  if (historyGapSince !== null && nowMs - historyGapSince >= HISTORY_RETENTION_MS) historyGapSince = null;
  const historyGap = historyGapSince !== null;
  const aggregationFromMs = Math.max(nowMs - AGGREGATION_WINDOW_MS, 0);
  const aggregationHeartbeats = merged.heartbeats.filter(item => {
    const observedMs = parseIso(item.observedAt);
    return observedMs !== null && observedMs >= aggregationFromMs;
  });
  const aggregate = aggregateObservabilitySocialPulse(aggregationHeartbeats, {
    from: iso(aggregationFromMs),
    to,
    queryTruncated,
    historyLimitReached: merged.trimmed,
    historyGap,
    normalizationIncomplete: normalized.stats.normalizationIncomplete || !exactMatch
  });
  const canAdvanceCheckpoint = exactMatch && !queryTruncated && !queryBudgetExceeded;
  const query = {
    pages, matchedCount, rowsReturned: rows.length,
    rowsRead, bytesRead, elapsedSeconds: Number(elapsedSeconds.toFixed(3)),
    queryBudgetExceeded, exactHeartbeatId: heartbeatId,
    queryWindowMs: toMs - fromMs
  };
  const result = {
    ok: true,
    status: canAdvanceCheckpoint && aggregate.coverageStatus === 'bounded-query-complete' ? 'checked' : 'partial',
    errors: [],
    queryWindow: { from, to },
    query,
    normalization: normalized.stats,
    aggregate
  };
  const nextState = {
    version: 2,
    lastQueriedTo: canAdvanceCheckpoint ? to : (previousState?.lastQueriedTo ?? null),
    lastHeartbeatId: canAdvanceCheckpoint ? heartbeatId : (previousState?.lastHeartbeatId ?? null),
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
