import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_CHECKPOINT_GAP_MS,
  MAX_QUERY_BYTES_READ,
  MAX_QUERY_EVENTS,
  MAX_QUERY_PAGES,
  MAX_QUERY_ROWS_READ,
  MAX_QUERY_WINDOW_MS,
  OBSERVABILITY_DATASET,
  RUSTY_HEARTBEAT_EVENT,
  RUSTY_OBSERVABILITY_SERVICE,
  RUSTY_WORKER_SCRIPT_NAME,
  WATCHDOG_ERRORS,
  runObservabilitySocialPulseWatchdog
} from '../scripts/rusty-observability-social-pulse-watchdog.mjs';

const NOW = new Date('2026-12-21T03:00:00.000Z');
const ACCOUNT_ID = '48715944d273f5e3af3b714c0004de1f';
const EVENT_MS = Date.parse('2026-12-20T05:40:00.000Z');
const SCHEDULED_MS = Date.parse('2026-12-20T05:15:00.000Z');
const HEARTBEAT_ID = 'rusty-online-20261220051500000';
const ENV = {
  CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID,
  CLOUDFLARE_ANALYTICS_API_TOKEN: 'offline-observability-token',
  RUSTY_OBSERVABILITY_HEARTBEAT_ID: HEARTBEAT_ID,
  RUSTY_OBSERVABILITY_EVENT_TIMESTAMP_MS: String(EVENT_MS),
  RUSTY_OBSERVABILITY_SCHEDULED_TIME_MS: String(SCHEDULED_MS)
};
const interaction = (id, actorId = 'actor-1') => ({
  eventId: 'event-' + id, notificationId: 'notification-' + id,
  type: 'comment', actorId, actorName: 'PublicUser',
  receivedAt: '2026-12-20T05:39:00.000Z',
  postId: 'post-' + id, commentId: 'comment-' + id,
  parentCommentId: 'parent-' + id, replyStatus: 'Reply pending',
  contentPreview: 'A public comment ' + id
});
const row = (id, heartbeatId = HEARTBEAT_ID, at = EVENT_MS, interactions = [], summary = {}) => ({
  timestamp: at,
  $metadata: { id: 'row-' + id },
  source: {
    event: RUSTY_HEARTBEAT_EVENT,
    heartbeatId,
    scheduledTime: SCHEDULED_MS,
    observabilityEventTimestampMs: at,
    stepSummaries: [{
      socialPulse: {
        status: 'checked',
        interactions: interactions.length,
        repeatActors: 0,
        repeatedDisplayNamesUnverified: 0,
        newFollowers: 0,
        pendingCount: 0,
        unclassifiedNotificationsHeld: 0,
        unclassifiedNotificationTypes: [],
        recentInteractions: interactions,
        recentInteractionsOmitted: 0,
        ...summary
      }
    }]
  }
});
function response(events, count = events.length, statistics = {}) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      success: true,
      result: {
        events: { count, events },
        statistics: { rows_read: 100, bytes_read: 1000, elapsed: 0.01, ...statistics }
      }
    })
  };
}
const restoredState = {
  version: 2,
  lastQueriedTo: new Date(EVENT_MS - 60_000).toISOString(),
  lastHeartbeatId: 'rusty-online-20261220044500000',
  historyGapSince: null,
  queryBudgetLockout: false,
  heartbeats: []
};

test('Social Pulse watchdog identity matches the checked-in production Worker config', () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.production-live.jsonc', import.meta.url), 'utf8'));
  assert.equal(config.name, 'rusty-moltbook-live');
  assert.equal(RUSTY_WORKER_SCRIPT_NAME, config.name);
  assert.equal(RUSTY_OBSERVABILITY_SERVICE, config.name);
});

test('missing credentials or exact heartbeat identity fails closed without a request', async () => {
  let called = false;
  const result = await runObservabilitySocialPulseWatchdog({
    env: { CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID, CLOUDFLARE_ANALYTICS_API_TOKEN: 'token' },
    previousState: restoredState, historyStatus: 'restored', now: NOW,
    fetchImpl: async () => { called = true; throw new Error('must not call'); }
  });
  assert.equal(called, false);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].code, WATCHDOG_ERRORS.CONFIGURATION.code);
  assert.deepEqual(result.nextState, restoredState);
});

test('queries exactly one heartbeat event with a one-second window and verified field filters', async () => {
  let request;
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState: restoredState, historyStatus: 'restored',
    fetchImpl: async (url, options) => {
      request = { url, options, body: JSON.parse(options.body) };
      return response([row('one', HEARTBEAT_ID, EVENT_MS, [interaction('one')])]);
    }
  });
  const filters = request.body.parameters.filters;
  assert.equal(request.url, 'https://api.cloudflare.com/client/v4/accounts/' + ACCOUNT_ID + '/workers/observability/telemetry/query');
  assert.equal(request.options.headers.authorization, 'Bearer offline-observability-token');
  assert.equal(request.body.parameters.datasets[0], OBSERVABILITY_DATASET);
  assert.equal(request.body.view, 'events');
  assert.equal(request.body.limit, MAX_QUERY_EVENTS);
  assert.equal(request.body.dry, true);
  assert.equal(request.body.timeframe.from, EVENT_MS - 500);
  assert.equal(request.body.timeframe.to, EVENT_MS + 500);
  assert.equal(request.body.timeframe.to - request.body.timeframe.from, MAX_QUERY_WINDOW_MS);
  assert.equal(filters.length, 8);
  assert.deepEqual(filters.map(filter => filter.key), [
    '$metadata.service', '$workers.scriptName', '$workers.eventType',
    '$workers.event.cron', '$workers.event.scheduledTime',
    'event', 'heartbeatId', 'observabilityEventTimestampMs'
  ]);
  assert.equal(filters[0].value, RUSTY_OBSERVABILITY_SERVICE);
  assert.equal(filters[1].value, RUSTY_WORKER_SCRIPT_NAME);
  assert.equal(filters[2].value, 'scheduled');
  assert.equal(filters[3].value, '15,45 * * * *');
  assert.equal(filters[4].value, Math.floor(SCHEDULED_MS / 1000));
  assert.equal(filters[5].value, RUSTY_HEARTBEAT_EVENT);
  assert.equal(filters[6].value, HEARTBEAT_ID);
  assert.equal(filters[7].value, EVENT_MS);
  assert.equal(result.ok, true);
  assert.equal(result.status, 'checked');
  assert.equal(result.aggregate.uniqueInteractionCount, 1);
  assert.equal(result.query.pages, 1);
  assert.equal(result.query.rowsReturned, 1);
  assert.equal(result.nextState.lastHeartbeatId, HEARTBEAT_ID);
  assert.equal(result.nextState.lastQueriedTo, new Date(EVENT_MS + 500).toISOString());
});

test('retains 30-day checkpoint history but aggregates only the latest seven days', async () => {
  const oldObservedAt = new Date(NOW.getTime() - 8 * 24 * 60 * 60 * 1_000).toISOString();
  const oldHeartbeat = {
    eventId: 'old-event',
    heartbeatId: 'rusty-online-old',
    observedAt: oldObservedAt,
    hasSocialPulse: true,
    truncated: false,
    recentInteractions: [interaction('old')],
    recentInteractionsOmitted: 0
  };
  const previousState = { ...restoredState, heartbeats: [oldHeartbeat] };
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async () => response([row('recent', HEARTBEAT_ID, EVENT_MS, [interaction('recent')])])
  });
  assert.equal(result.aggregate.uniqueInteractionCount, 1);
  assert.equal(result.aggregate.interactions[0].key, 'notification:notification-recent');
  assert.equal(result.aggregate.queryWindow.from, new Date(NOW.getTime() - 7 * 24 * 60 * 60 * 1_000).toISOString());
  assert.equal(result.nextState.heartbeats.length, 2);
  assert.equal(result.nextState.heartbeats[0].eventId, 'old-event');
});

test('a mismatched heartbeat row is partial and never widens or advances the checkpoint', async () => {
  let calls = 0;
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState: restoredState, historyStatus: 'restored',
    fetchImpl: async () => {
      calls += 1;
      return response([row('wrong', 'different-heartbeat', EVENT_MS, [interaction('wrong')])]);
    }
  });
  assert.equal(calls, 1);
  assert.equal(result.status, 'partial');
  assert.equal(result.query.queryTruncated, undefined);
  assert.equal(result.nextState.lastQueriedTo, restoredState.lastQueriedTo);
  assert.equal(result.nextState.lastHeartbeatId, restoredState.lastHeartbeatId);
  assert.equal(result.nextState.historyGapSince, NOW.toISOString());
});

test('a scan-budget breach locks out further queries and preserves the checkpoint', async () => {
  let calls = 0;
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState: restoredState, historyStatus: 'restored',
    fetchImpl: async () => {
      calls += 1;
      return response([row('budget', HEARTBEAT_ID, EVENT_MS, [interaction('budget')])], 1, {
        rows_read: MAX_QUERY_ROWS_READ + 1,
        bytes_read: MAX_QUERY_BYTES_READ + 1
      });
    }
  });
  assert.equal(calls, 1);
  assert.equal(result.query.queryBudgetExceeded, true);
  assert.equal(result.status, 'partial');
  assert.equal(result.nextState.lastQueriedTo, restoredState.lastQueriedTo);
  assert.equal(result.nextState.queryBudgetLockout, true);
});

test('scan-budget lockout prevents any repeat request without explicit owner override', async () => {
  let calls = 0;
  const previousState = { ...restoredState, queryBudgetLockout: true };
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async () => { calls += 1; return response([]); }
  });
  assert.equal(calls, 0);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].code, WATCHDOG_ERRORS.SCAN_BUDGET_LOCKOUT.code);
  assert.deepEqual(result.nextState, previousState);
});

test('a Cloudflare HTTP failure does not retry or advance the checkpoint', async () => {
  let calls = 0;
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState: restoredState, historyStatus: 'restored',
    fetchImpl: async () => { calls += 1; return { ok: false, status: 503 }; }
  });
  assert.equal(calls, 1);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].code, WATCHDOG_ERRORS.QUERY_UNAVAILABLE.code);
  assert.deepEqual(result.nextState, restoredState);
});

test('a rate-limited exact query is not retried', async () => {
  let calls = 0;
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState: restoredState, historyStatus: 'restored',
    fetchImpl: async () => { calls += 1; return { ok: false, status: 429 }; }
  });
  assert.equal(calls, 1);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].retryable, true);
});

test('the exact query path cannot paginate or expand beyond one event', () => {
  assert.equal(MAX_QUERY_EVENTS, 1);
  assert.equal(MAX_QUERY_PAGES, 1);
  assert.equal(MAX_QUERY_WINDOW_MS, 1_000);
});

test('summary reports the actual scan cost and exact heartbeat reference', async () => {
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState: restoredState, historyStatus: 'restored',
    fetchImpl: async () => response([row('summary', HEARTBEAT_ID, EVENT_MS, [], {
      newFollowers: 2, pendingCount: 3, unclassifiedNotificationsHeld: 1,
      unclassifiedNotificationTypes: ['reaction']
    })], 1, {
      rows_read: 1_234, bytes_read: 56_789, elapsed: 0.025
    })
  });
  assert.match(result.summary, /RUSTY SOCIAL PULSE/);
  assert.match(result.summary, /1,234/u);
  assert.match(result.summary, /56,789/u);
  assert.match(result.summary, /Identified new follower notifications: 2/u);
  assert.match(result.summary, /Pending notifications loaded: 3/u);
  assert.match(result.summary, /Unclassified notifications held: 1/u);
  assert.match(result.summary, /Unclassified notification types: reaction/u);
  assert.match(result.summary, /NOT AVAILABLE — two consecutive complete observations were not available/u);
  assert.equal(result.aggregate.latestHeartbeatSummary.heartbeatId, HEARTBEAT_ID);
  assert.equal(result.query.exactHeartbeatId, HEARTBEAT_ID);
  assert.equal(result.query.queryWindowMs, 1_000);
});


test('a stale checkpoint is marked as a history gap without widening the exact query', async () => {
  const previousState = {
    ...restoredState,
    lastQueriedTo: new Date(EVENT_MS - MAX_CHECKPOINT_GAP_MS - 1).toISOString()
  };
  let body;
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async (_url, options) => {
      body = JSON.parse(options.body);
      return response([row('gap', HEARTBEAT_ID, EVENT_MS, [interaction('gap')])]);
    }
  });
  assert.equal(body.timeframe.to - body.timeframe.from, MAX_QUERY_WINDOW_MS);
  assert.equal(result.status, 'partial');
  assert.equal(result.aggregate.historyGap, true);
  assert.equal(result.nextState.lastQueriedTo, new Date(EVENT_MS + 500).toISOString());
});
