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
export const MAX_QUERY_EVENTS = 10;
export const MAX_QUERY_PAGES = 1;
export const MAX_QUERY_ROWS_READ = 50_000;
export const MAX_QUERY_BYTES_READ = 5_000_000;
export const MAX_HISTORY_HEARTBEATS = 2_000;
export const HISTORY_RETENTION_MS = 30 * 24 * 60 * 60 * 1_000;
export const HEARTBEAT_QUERY_BEFORE_MS = 5 * 60 * 1_000;
export const HEARTBEAT_QUERY_AFTER_MS = 15 * 60 * 1_000;
export const MAX_QUERY_WINDOW_MS = HEARTBEAT_QUERY_BEFORE_MS + HEARTBEAT_QUERY_AFTER_MS;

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
  },
  EXACT_HEARTBEAT_REQUIRED: {
    code: 'RST-OBS-005',
    description: 'An exact heartbeat ID and scheduled time are required. Broad time-window polling is disabled.'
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

export function buildExactHeartbeatQueryBody({ from, to, heartbeatId, scheduledTime }) {
  if (!/^[A-Za-z0-9_-]{1,160}$/u.test(String(heartbeatId ?? ''))) {
    throw new TypeError('A valid exact heartbeat ID is required');
  }
  const scheduled = validDate(scheduledTime);
  if (!scheduled) throw new TypeError('A valid heartbeat scheduled time is required');
  return {
    queryId: 'rusty-exact-heartbeat-event',
    timeframe: { from, to },
    view: 'events',
    limit: MAX_QUERY_EVENTS,
    dry: true,
    parameters: {
      datasets: [OBSERVABILITY_DATASET],
      filterCombination: 'and',
      filters: [
        { key: '$metadata.service', operation: 'eq', type: 'string', value: RUSTY_OBSERVABILITY_SERVICE },
        { key: 'event', operation: 'eq', type: 'string', value: RUSTY_HEARTBEAT_EVENT },
        { key: 'heartbeatId', operation: 'eq', type: 'string', value: heartbeatId },
        { key: 'scheduledTime', operation: 'eq', type: 'string', value: scheduled.toISOString() }
      ]
    }
  };
}

async function queryPage({ fetchImpl, accountId, token, from, to, heartbeatId, scheduledTime }) {
  const url = OBSERVABILITY_ENDPOINT.replace('{account_id}', accountId);
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + token,
      'content-type': 'application/json',
      accept: 'application/json'
    },
    body: JSON.stringify(buildExactHeartbeatQueryBody({ from, to, heartbeatId, scheduledTime }))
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
    'RUSTY SOCIAL PULSE — EXACT HEARTBEAT REPORT',
    'Current heartbeat record: ' + (result.status === 'checked' ? 'CHECKED' : 'PARTIAL'),
    'Heartbeat ID: ' + (result.heartbeatId ?? 'not supplied'),
    'Scheduled: ' + (result.heartbeatSummary?.scheduledTime ?? 'not recorded') +
      '; observed: ' + (result.heartbeatSummary?.observedAt ?? 'not recorded'),
    'Cross-heartbeat history: ' + (aggregate.historyGap ? 'INCOMPLETE' : 'complete within the saved window'),
    'Query window (UTC): ' + result.queryWindow.from + ' to ' + result.queryWindow.to,
    'Heartbeats with Social Pulse: ' + aggregate.heartbeatsWithSocialPulse,
    'Unique interactions: ' + aggregate.uniqueInteractionCount,
    'Duplicate observations suppressed: ' + aggregate.duplicateObservationsSuppressed,
    'Omitted interactions: ' + aggregate.omittedInteractions,
    'Non-deduplicable interactions: ' + aggregate.nonDeduplicableRecords,
    ''
  ];

  const heartbeat = result.heartbeatSummary;
  lines.push('', 'HEARTBEAT WORK');
  if (!heartbeat) {
    lines.push('- The exact Worker event was returned, but its safe step summary could not be read.');
  } else {
    lines.push('- ' + (heartbeat.status ?? 'Status not recorded') +
      '; ' + (heartbeat.finished === true ? 'finished' : heartbeat.finished === false ? 'not finished' : 'finish state not recorded') +
      '; ' + (heartbeat.publicWrites ?? 'public writes not recorded') + ' public writes across ' +
      (heartbeat.stepCount ?? 'an unrecorded number of') + ' steps.');
    const wallParts = [];
    if (heartbeat.preflightDurationMs !== null) wallParts.push('preflight ' + heartbeat.preflightDurationMs + ' ms');
    if (heartbeat.runtimeInitDurationMs !== null) wallParts.push('runtime setup ' + heartbeat.runtimeInitDurationMs + ' ms');
    if (heartbeat.stepDurationMsTotal !== null) wallParts.push('step work ' + heartbeat.stepDurationMsTotal + ' ms');
    if (heartbeat.stepDurationMsMax !== null) wallParts.push('longest step ' + heartbeat.stepDurationMsMax + ' ms');
    if (heartbeat.stepBatchDurationMs !== null) wallParts.push('whole step batch ' + heartbeat.stepBatchDurationMs + ' ms');
    if (wallParts.length) lines.push('- Wall time (not CPU): ' + wallParts.join('; ') + '.');
    for (const step of heartbeat.stepSummaries ?? []) {
      if (step.researchProfile) {
        const research = step.research ?? {};
        const parts = [];
        if (research.feedScans?.attempted !== undefined) parts.push(research.feedScans.attempted + ' feed scans');
        if (Array.isArray(research.discussionSources)) parts.push(research.discussionSources.length + ' discussion sources');
        if (research.discussionsFound !== undefined) parts.push(research.discussionsFound + ' discussions found');
        if (research.threadsChecked !== undefined) parts.push(research.threadsChecked + ' threads checked');
        if (research.commentsQueued !== undefined) parts.push(research.commentsQueued + ' comments queued');
        if (research.commentsSkipped !== undefined) parts.push(research.commentsSkipped + ' comments skipped');
        if (research.firstPassAccepted !== undefined || research.firstPassFailures !== undefined) {
          parts.push((research.firstPassAccepted ?? 'not recorded') + ' first-pass accepted / ' +
            (research.firstPassFailures ?? 'not recorded') + ' failed');
        }
        if (research.repairedAccepted !== undefined) parts.push(research.repairedAccepted + ' accepted after repair');
        lines.push('- Profile ' + step.researchProfile.toUpperCase() + ': ' +
          (step.researchProfileStatus ?? step.status ?? 'status not recorded') +
          (parts.length ? ' — ' + parts.join('; ') : '') +
          (step.durationMs !== undefined ? ' (' + step.durationMs + ' ms wall)' : '') + '.');
      }
      const notification = step.notifications;
      if (notification) {
        const parts = [];
        for (const [key, label] of [
          ['pagesRead', 'pages read'], ['postsChecked', 'posts checked'], ['commentsChecked', 'comments checked'],
          ['replyJobsCreated', 'reply jobs created'], ['draftAttempts', 'reply drafts attempted'],
          ['draftAccepted', 'reply drafts accepted'], ['draftFailures', 'reply drafts failed'], ['pendingWork', 'pending items']
        ]) if (notification[key] !== undefined) parts.push(notification[key] + ' ' + label);
        if (notification.pageCursorPersisted !== undefined) parts.push('cursor ' + (notification.pageCursorPersisted ? 'saved' : 'not saved'));
        if (notification.pageCursorAdvanced !== undefined) parts.push('cursor ' + (notification.pageCursorAdvanced ? 'advanced' : 'not advanced'));
        if (notification.pageCursorHasMore === true) parts.push('more pages remain');
        if (notification.inboxReadFailed === true) parts.push('inbox read failed');
        if (parts.length) lines.push('- Notifications: ' + parts.join('; ') +
          (step.durationMs !== undefined ? ' (' + step.durationMs + ' ms wall)' : '') + '.');
      }
      const pulse = step.socialPulse;
      if (pulse) {
        const parts = [];
        for (const [key, label] of [
          ['interactions', 'interactions'], ['repeatActors', 'repeat contacts'],
          ['newFollowers', 'new followers'], ['pendingCount', 'pending']
        ]) if (pulse[key] !== undefined) parts.push(pulse[key] + ' ' + label);
        if (parts.length) lines.push('- Social activity: ' + parts.join('; ') +
          (step.durationMs !== undefined ? ' (' + step.durationMs + ' ms wall)' : '') + '.');
        for (const item of (pulse.recentInteractions ?? []).slice(-3)) {
          lines.push('  - ' + (item.actorName ?? 'Unknown account') + ' [' + (item.type ?? 'interaction') +
            ']: ' + (item.contentPreview ?? 'No public text supplied') +
            (item.replyStatus ? ' — ' + item.replyStatus : '') + '.');
        }
      }
      const scheduledPost = step.scheduledPost;
      if (scheduledPost) {
        const qaCount = scheduledPost.qaFailures
          ? Object.values(scheduledPost.qaFailures).reduce((total, value) => total + value, 0) : null;
        const details = [];
        if (scheduledPost.editorialTotal !== undefined) details.push('quality score ' + scheduledPost.editorialTotal);
        if (scheduledPost.editorialPassed !== undefined) details.push(scheduledPost.editorialPassed ? 'editorial checks passed' : 'editorial checks failed');
        if (qaCount !== null) details.push(qaCount + ' writing checks flagged');
        if (details.length) lines.push('- Scheduled post: ' + details.join('; ') +
          (step.durationMs !== undefined ? ' (' + step.durationMs + ' ms wall)' : '') + '.');
      }
      const budgetLine = (label, budget) => {
        const snapshot = budget?.sharedBudget ?? budget?.actionBudget ?? budget;
        if (!snapshot || typeof snapshot !== 'object') return null;
        const used = snapshot.used ?? snapshot.committed;
        const limit = snapshot.dailyLimit;
        const remaining = snapshot.remaining;
        if (used === undefined && limit === undefined && remaining === undefined) return null;
        return '- ' + label + ': ' + (used ?? 'not recorded') + ' used / ' +
          (limit ?? 'limit not recorded') + ' allowed / ' +
          (remaining ?? 'remaining not recorded') + ' left.';
      };
      for (const line of [
        budgetLine('Shared comment/reply allowance', step.sharedCommentReplyBudget),
        budgetLine('Notification-reply allowance', step.notificationReplyBudget)
      ]) if (line) lines.push(line);
    }
  }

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
  historyStatus = 'unavailable',
  heartbeatId,
  scheduledTime
} = {}) {
  const current = validDate(now);
  if (!current) throw new TypeError('now must be a valid date');
  const nowMs = current.getTime();
  const scheduled = validDate(scheduledTime);
  const safeId = typeof heartbeatId === 'string' && /^[A-Za-z0-9_-]{1,160}$/u.test(heartbeatId)
    ? heartbeatId : null;
  const priorState = previousState ?? { version: 1, lastQueriedTo: null, heartbeats: [] };

  if (!safeId || !scheduled) {
    const error = { ...WATCHDOG_ERRORS.EXACT_HEARTBEAT_REQUIRED, retryable: false };
    return {
      ok: false, status: 'unavailable', errors: [error],
      queryWindow: { from: null, to: null },
      query: { pages: 0, rowsReturned: 0, rowsRead: 0, bytesRead: 0, elapsedSeconds: 0 },
      nextState: priorState
    };
  }

  const fromMs = scheduled.getTime() - HEARTBEAT_QUERY_BEFORE_MS;
  const toMs = scheduled.getTime() + HEARTBEAT_QUERY_AFTER_MS;
  const from = iso(fromMs), to = iso(toMs);
  const token = env.CLOUDFLARE_ANALYTICS_API_TOKEN;
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;

  if (!token || typeof token !== 'string' || !/^[a-f0-9]{32}$/iu.test(accountId ?? '')) {
    const error = { ...WATCHDOG_ERRORS.CONFIGURATION, retryable: false };
    return {
      ok: false, status: 'unavailable', errors: [error],
      queryWindow: { from, to },
      query: { pages: 0, rowsReturned: 0, rowsRead: 0, bytesRead: 0, elapsedSeconds: 0 },
      nextState: priorState
    };
  }
  if (typeof fetchImpl !== 'function') {
    const error = { ...WATCHDOG_ERRORS.CONFIGURATION, detail: 'This runner has no HTTP request function.', retryable: false };
    return { ok: false, status: 'unavailable', errors: [error], queryWindow: { from, to }, nextState: priorState };
  }
  if (priorState?.queryBudgetLockout === true && env.RUSTY_OBSERVABILITY_FORCE_QUERY !== 'true') {
    const error = { ...WATCHDOG_ERRORS.SCAN_BUDGET_LOCKOUT, retryable: false };
    return {
      ok: false, status: 'unavailable', errors: [error],
      queryWindow: { from, to },
      query: { pages: 0, rowsReturned: 0, rowsRead: 0, bytesRead: 0, elapsedSeconds: 0, queryBudgetExceeded: true },
      nextState: priorState
    };
  }

  let rows = [];
  let pages = 0, rowsRead = 0, bytesRead = 0, elapsedSeconds = 0;
  let matchedCount = 0, queryTruncated = false, queryBudgetExceeded = false;
  try {
    const payload = await queryPage({
      fetchImpl, accountId, token, from: fromMs, to: toMs,
      heartbeatId: safeId, scheduledTime: scheduled.toISOString()
    });
    const result = payload.result;
    rows = result.events.events;
    matchedCount = Math.max(0, Number(result.events.count) || 0);
    rowsRead = Number(result.statistics?.rows_read) || 0;
    bytesRead = Number(result.statistics?.bytes_read) || 0;
    elapsedSeconds = Number(result.statistics?.elapsed) || 0;
    pages = 1;
    queryTruncated = rows.length > MAX_QUERY_EVENTS || rows.length < matchedCount;
    queryBudgetExceeded = rowsRead > MAX_QUERY_ROWS_READ || bytesRead > MAX_QUERY_BYTES_READ;
  } catch (error) {
    const classified = safeError(error);
    return {
      ok: false, status: 'unavailable', errors: [classified],
      heartbeatId: safeId,
      queryWindow: { from, to },
      query: { pages, rowsReturned: rows.length, rowsRead, bytesRead, elapsedSeconds, queryBudgetExceeded },
      nextState: priorState
    };
  }

  const query = {
    pages, matchedCount, rowsReturned: rows.length,
    rowsRead, bytesRead, elapsedSeconds: Number(elapsedSeconds.toFixed(3)),
    queryTruncated, queryBudgetExceeded
  };
  if (rows.length === 0) {
    const error = {
      ...WATCHDOG_ERRORS.QUERY_UNAVAILABLE,
      detail: 'No matching event was returned for this exact heartbeat ID and scheduled time. No retry or wider query was attempted.',
      retryable: false
    };
    return {
      ok: false, status: 'unavailable', errors: [error],
      heartbeatId: safeId,
      queryWindow: { from, to },
      query,
      nextState: priorState
    };
  }

  const normalized = normalizeObservabilitySocialPulseRows(rows);
  const priorHeartbeats = Array.isArray(priorState?.heartbeats) ? priorState.heartbeats : [];
  const merged = mergeHeartbeats(priorHeartbeats, normalized.heartbeats, nowMs);
  const matchingHeartbeatSummaries = normalized.heartbeatSummaries.filter(item =>
    item.heartbeatId === safeId && item.scheduledTime === scheduled.toISOString());
  const completeSum = values => values.length > 0 && values.every(Number.isSafeInteger)
    ? values.reduce((total, value) => total + value, 0) : null;
  const lastHeartbeatSummary = matchingHeartbeatSummaries.at(-1) ?? null;
  const heartbeatSummary = lastHeartbeatSummary ? {
    ...lastHeartbeatSummary,
    eventIds: matchingHeartbeatSummaries.map(item => item.eventId).filter(Boolean),
    observedAt: lastHeartbeatSummary.observedAt,
    stepCount: completeSum(matchingHeartbeatSummaries.map(item => item.stepCount)),
    publicWrites: completeSum(matchingHeartbeatSummaries.map(item => item.publicWrites)),
    preflightDurationMs: completeSum(matchingHeartbeatSummaries.map(item => item.preflightDurationMs)),
    runtimeInitDurationMs: completeSum(matchingHeartbeatSummaries.map(item => item.runtimeInitDurationMs)),
    stepBatchDurationMs: completeSum(matchingHeartbeatSummaries.map(item => item.stepBatchDurationMs)),
    stepDurationMsTotal: completeSum(matchingHeartbeatSummaries.map(item => item.stepDurationMsTotal)),
    stepDurationMsMax: matchingHeartbeatSummaries.every(item => Number.isSafeInteger(item.stepDurationMsMax))
      ? Math.max(...matchingHeartbeatSummaries.map(item => item.stepDurationMsMax)) : null,
    durationMs: completeSum(matchingHeartbeatSummaries.map(item => item.durationMs)),
    truncated: matchingHeartbeatSummaries.some(item => item.truncated),
    stepSummaries: matchingHeartbeatSummaries.flatMap(item => item.stepSummaries)
  } : null;
  const normalizationIncomplete = normalized.stats.normalizationIncomplete ||
    normalized.stats.normalisedSummaryRows === 0 || heartbeatSummary === null;
  let historyGapSince = parseIso(priorState?.historyGapSince);
  const previousLastQueriedMs = parseIso(priorState?.lastQueriedTo);
  const staleCheckpointGap = previousLastQueriedMs !== null &&
    fromMs - previousLastQueriedMs > MAX_QUERY_WINDOW_MS;
  const missingHistory = historyStatus !== 'restored' || !Array.isArray(previousState?.heartbeats);
  if (historyGapSince === null && staleCheckpointGap) historyGapSince = previousLastQueriedMs;
  if (missingHistory && historyGapSince === null) historyGapSince = nowMs;
  if (queryTruncated || queryBudgetExceeded || merged.trimmed || normalizationIncomplete) {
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
    historyLimitReached: merged.trimmed,
    historyGap,
    normalizationIncomplete
  });
  const canAdvanceCheckpoint = !queryTruncated && !queryBudgetExceeded;
  const result = {
    ok: true,
    status: !queryTruncated && !queryBudgetExceeded && !normalizationIncomplete ? 'checked' : 'partial',
    errors: [],
    heartbeatId: safeId,
    heartbeatSummary,
    queryWindow: { from, to },
    query,
    normalization: normalized.stats,
    aggregate
  };
  const nextState = {
    version: 1,
    lastQueriedTo: canAdvanceCheckpoint ? to : (priorState?.lastQueriedTo ?? null),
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
  const result = await runObservabilitySocialPulseWatchdog({
    previousState,
    historyStatus,
    heartbeatId: process.env.RUSTY_OBSERVABILITY_HEARTBEAT_ID,
    scheduledTime: process.env.RUSTY_OBSERVABILITY_SCHEDULED_TIME
  });
  if (result.ok && result.nextState) {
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
