import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_QUERY_EVENTS,
  MAX_QUERY_ROWS_READ,
  MAX_QUERY_WINDOW_MS,
  OBSERVABILITY_DATASET,
  RUSTY_HEARTBEAT_EVENT,
  RUSTY_OBSERVABILITY_SERVICE,
  RUSTY_WORKER_SCRIPT_NAME,
  WATCHDOG_ERRORS,
  buildExactHeartbeatQueryBody,
  runObservabilitySocialPulseWatchdog
} from '../scripts/rusty-observability-social-pulse-watchdog.mjs';

const NOW = new Date('2026-12-20T06:00:00.000Z');
const ACCOUNT_ID = '48715944d273f5e3af3b714c0004de1f';
const ENV = { CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID, CLOUDFLARE_ANALYTICS_API_TOKEN: 'offline-observability-token' };
const interaction = (id, actorId = 'actor-1') => ({
  eventId: 'event-' + id, notificationId: 'notification-' + id,
  type: 'comment', actorId, actorName: 'PublicUser',
  receivedAt: '2026-12-20T05:40:00.000Z',
  postId: 'post-' + id, commentId: 'comment-' + id,
  parentCommentId: 'parent-' + id, replyStatus: 'Reply pending',
  contentPreview: 'A public comment ' + id
});
const row = (id, heartbeatId, at, interactions = []) => ({
  timestamp: Date.parse(at),
  $metadata: { id: 'row-' + id },
  source: {
    event: RUSTY_HEARTBEAT_EVENT,
    heartbeatId,
    scheduledTime: SCHEDULED_TIME,
    cron: '15,45 * * * *',
    status: 'completed',
    operationMode: 'online',
    finished: true,
    stepCount: 1,
    publicWrites: 1,
    preflightDurationMs: 3,
    runtimeInitDurationMs: 5,
    stepBatchDurationMs: 10,
    stepDurationMsTotal: 7,
    stepDurationMsMax: 7,
    durationMs: 15,
    stepSummaries: [{
      step: 1,
      durationMs: 7,
      socialPulse: {
        status: 'checked',
        recentInteractions: interactions,
        recentInteractionsOmitted: 0
      }
    }]
  }
});
const HEARTBEAT_ID = 'heartbeat-1';
const SCHEDULED_TIME = '2026-12-20T05:45:00.000Z';
const runLookup = options => runObservabilitySocialPulseWatchdog({
  heartbeatId: HEARTBEAT_ID,
  scheduledTime: SCHEDULED_TIME,
  ...options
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

test('Social Pulse watchdog identity matches the checked-in production Worker config and Observability service', () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.production-live.jsonc', import.meta.url), 'utf8'));
  assert.equal(config.name, 'rusty-moltbook-live');
  assert.equal(RUSTY_WORKER_SCRIPT_NAME, config.name);
  assert.equal(RUSTY_OBSERVABILITY_SERVICE, config.name);
});

test('missing exact heartbeat ID or schedule fails closed without a request', async () => {
  let calls = 0;
  const previousState = { version: 1, lastQueriedTo: '2026-12-20T05:30:00.000Z', heartbeats: [] };
  const result = await runObservabilitySocialPulseWatchdog({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async () => { calls += 1; return response([]); }
  });
  assert.equal(calls, 0);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].code, WATCHDOG_ERRORS.EXACT_HEARTBEAT_REQUIRED.code);
  assert.deepEqual(result.nextState, previousState);
});

test('exact query builder refuses invalid IDs and pins both heartbeat ID and scheduled time', () => {
  assert.throws(() => buildExactHeartbeatQueryBody({
    from: Date.parse('2026-12-20T05:40:00.000Z'),
    to: Date.parse('2026-12-20T06:00:00.000Z'),
    heartbeatId: 'bad id',
    scheduledTime: SCHEDULED_TIME
  }), /exact heartbeat ID/u);
  const body = buildExactHeartbeatQueryBody({
    from: Date.parse('2026-12-20T05:40:00.000Z'),
    to: Date.parse('2026-12-20T06:00:00.000Z'),
    heartbeatId: HEARTBEAT_ID,
    scheduledTime: SCHEDULED_TIME
  });
  assert.equal(body.parameters.filterCombination, 'and');
  assert.deepEqual(body.parameters.filters.map(filter => filter.key), [
    '$metadata.service', 'event', 'heartbeatId', 'scheduledTime'
  ]);
});

test('missing credentials fail closed without making a request or advancing the checkpoint', async () => {
  let called = false;
  const previousState = { version: 1, lastQueriedTo: '2026-12-20T05:30:00.000Z', heartbeats: [] };
  const result = await runLookup({
    env: {}, previousState, historyStatus: 'restored', now: NOW,
    fetchImpl: async () => { called = true; throw new Error('must not call'); }
  });
  assert.equal(called, false);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].code, WATCHDOG_ERRORS.CONFIGURATION.code);
  assert.deepEqual(result.nextState, previousState);
});

test('queries one exact Worker heartbeat and preserves every batch in its summary', async () => {
  let request;
  const rows = [
    row('1', 'heartbeat-1', '2026-12-20T05:40:00.000Z', [interaction('1')]),
    row('2', 'heartbeat-1', '2026-12-20T05:41:00.000Z', [interaction('2')])
  ];
  const result = await runLookup({
    env: ENV, now: NOW, historyStatus: 'first-run',
    fetchImpl: async (url, options) => {
      request = { url, options, body: JSON.parse(options.body) };
      return response(rows);
    }
  });
  assert.equal(request.url, 'https://api.cloudflare.com/client/v4/accounts/' + ACCOUNT_ID + '/workers/observability/telemetry/query');
  assert.equal(request.options.headers.authorization, 'Bearer offline-observability-token');
  assert.equal(request.body.parameters.datasets[0], OBSERVABILITY_DATASET);
  assert.equal(request.body.parameters.filters[0].value, RUSTY_OBSERVABILITY_SERVICE);
  assert.equal(request.body.parameters.filters[1].value, RUSTY_HEARTBEAT_EVENT);
  assert.equal(request.body.parameters.filters[2].key, 'heartbeatId');
  assert.equal(request.body.parameters.filters[2].value, HEARTBEAT_ID);
  assert.equal(request.body.parameters.filters[3].key, 'scheduledTime');
  assert.equal(request.body.parameters.filters[3].value, SCHEDULED_TIME);
  assert.equal(request.body.queryId, 'rusty-exact-heartbeat-event');
  assert.equal(request.body.timeframe.from, Date.parse('2026-12-20T05:40:00.000Z'));
  assert.equal(request.body.timeframe.to, Date.parse('2026-12-20T06:00:00.000Z'));
  assert.equal(RUSTY_WORKER_SCRIPT_NAME, 'rusty-moltbook-live');
  assert.equal(request.body.limit, MAX_QUERY_EVENTS);
  assert.equal(request.body.dry, true);
  assert.equal(result.ok, true, 'a successful exact heartbeat query should save its checkpoint');
  assert.equal(result.status, 'checked');
  assert.equal(result.heartbeatSummary.heartbeatId, HEARTBEAT_ID);
  assert.equal(result.heartbeatSummary.stepSummaries.length, 2);
  assert.equal(result.heartbeatSummary.preflightDurationMs, 6);
  assert.equal(result.heartbeatSummary.runtimeInitDurationMs, 10);
  assert.equal(result.heartbeatSummary.stepBatchDurationMs, 20);
  assert.equal(result.heartbeatSummary.stepDurationMsTotal, 14);
  assert.equal(result.heartbeatSummary.stepDurationMsMax, 7);
  assert.equal(result.heartbeatSummary.durationMs, 30);
  assert.equal(result.aggregate.historyGap, true);
  assert.equal(result.aggregate.uniqueInteractionCount, 2);
  assert.equal(result.aggregate.repeatActors[0].interactions, 2);
  assert.equal(result.nextState.heartbeats.length, 2);
  assert.equal(result.nextState.heartbeats[0].heartbeatId, 'heartbeat-1');
  assert.equal(result.query.rowsReturned, 2);
  assert.match(result.summary, /RUSTY SOCIAL PULSE/);
  assert.match(result.summary, /Current heartbeat record: CHECKED/);
  assert.match(result.summary, /HEARTBEAT WORK/);
  assert.match(result.summary, /Wall time \(not CPU\)/);
  assert.match(result.summary, /preflight 6 ms/);
});

test('restored checkpoint uses the exact heartbeat window and reports a complete bounded lookup', async () => {
  const previousState = {
    version: 1,
    lastQueriedTo: '2026-12-20T05:30:00.000Z',
    historyGapSince: null,
    heartbeats: [{
      eventId: 'old-row', heartbeatId: 'heartbeat-old',
      observedAt: '2026-12-20T05:29:00.000Z', hasSocialPulse: true,
      recentInteractions: [interaction('old')],
      recentInteractionsOmitted: 0
    }]
  };
  let body;
  const result = await runLookup({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async (_url, options) => {
      body = JSON.parse(options.body);
      return response([row('new', HEARTBEAT_ID, '2026-12-20T05:50:00.000Z', [interaction('new')])]);
    }
  });
  assert.equal(body.timeframe.from, Date.parse('2026-12-20T05:40:00.000Z'));
  assert.equal(result.status, 'checked');
  assert.equal(result.aggregate.historyGap, false);
  assert.equal(result.aggregate.uniqueInteractionCount, 2);
  assert.equal(result.aggregate.repeatActors[0].interactions, 2);
  assert.equal(result.nextState.lastQueriedTo, '2026-12-20T06:00:00.000Z');
});

test('exact heartbeat lookup makes one bounded request and never paginates', async () => {
  const firstPage = Array.from({ length: MAX_QUERY_EVENTS }, (_, i) =>
    row('page-' + i, HEARTBEAT_ID, '2026-12-20T05:50:00.000Z', []));
  const requests = [];
  const result = await runLookup({
    env: ENV, now: NOW, historyStatus: 'first-run',
    fetchImpl: async (_url, options) => {
      const body = JSON.parse(options.body);
      requests.push(body);
      return response(firstPage, MAX_QUERY_EVENTS + 1);
    }
  });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].limit, MAX_QUERY_EVENTS);
  assert.equal('offset' in requests[0], false);
  assert.equal(result.query.pages, 1);
  assert.equal(result.query.rowsReturned, MAX_QUERY_EVENTS);
  assert.equal(result.query.queryTruncated, true);
  assert.equal(result.status, 'partial');
});

test('does not advance the cursor when Cloudflare returns an HTTP error', async () => {
  const previousState = { version: 1, lastQueriedTo: '2026-12-20T05:30:00.000Z', heartbeats: [] };
  const result = await runLookup({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async () => ({ ok: false, status: 503 })
  });
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].code, WATCHDOG_ERRORS.QUERY_UNAVAILABLE.code);
  assert.deepEqual(result.nextState, previousState);
});

test('does not retry a rate-limited Observability request', async () => {
  let calls = 0;
  const result = await runLookup({
    env: ENV, now: NOW, historyStatus: 'first-run',
    fetchImpl: async () => { calls += 1; return { ok: false, status: 429 }; }
  });
  assert.equal(calls, 1);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].retryable, true);
});

test('a missing exact heartbeat event is reported without widening the search or advancing state', async () => {
  const previousState = { version: 1, lastQueriedTo: '2026-12-20T05:30:00.000Z', heartbeats: [] };
  let calls = 0;
  const result = await runLookup({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async () => { calls += 1; return response([], 0); }
  });
  assert.equal(calls, 1);
  assert.equal(result.ok, false);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].retryable, false);
  assert.deepEqual(result.nextState, previousState);
});


test('retains a known history gap for 30 days, then clears it after a complete rolling window', async () => {
  const firstGap = Date.parse('2026-12-20T05:00:00.000Z');
  const now = new Date(firstGap + 30 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000);
  const previousState = {
    version: 1,
    lastQueriedTo: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
    historyGapSince: new Date(firstGap).toISOString(),
    heartbeats: [{
      eventId: 'old-history-row', heartbeatId: 'old-history-heartbeat',
      observedAt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000).toISOString(),
      hasSocialPulse: true, recentInteractions: [interaction('history-old')],
      recentInteractionsOmitted: 0
    }]
  };
  const result = await runLookup({
    env: ENV, now, previousState, historyStatus: 'restored',
    fetchImpl: async () => response([
      row('history-new', HEARTBEAT_ID, '2026-12-20T05:58:00.000Z', [interaction('history-new')])
    ])
  });
  assert.equal(result.aggregate.historyGap, false);
  assert.equal(result.nextState.historyGapSince, null);
  assert.equal(result.ok, true);
});

test('an exact heartbeat can be checked even when it recorded no Social Pulse activity', async () => {
  const result = await runLookup({
    env: ENV, now: NOW, historyStatus: 'first-run',
    fetchImpl: async () => response([{
      timestamp: Date.parse('2026-12-20T05:50:00.000Z'),
      $metadata: { id: 'old-worker-row' },
      source: { event: RUSTY_HEARTBEAT_EVENT, heartbeatId: HEARTBEAT_ID, scheduledTime: SCHEDULED_TIME, stepSummaries: [] }
    }])
  });
  assert.equal(result.ok, true);
  assert.equal(result.status, 'checked');
  assert.equal(result.aggregate.coverageStatus, 'partial');
  assert.ok(result.nextState.lastQueriedTo);
  assert.ok(result.nextState.historyGapSince);
});


test('uses the same narrow exact window even when the saved checkpoint is stale', async () => {
  const previousState = {
    version: 1,
    lastQueriedTo: '2026-12-01T05:30:00.000Z',
    historyGapSince: null,
    heartbeats: []
  };
  let body;
  const result = await runLookup({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async (_url, options) => {
      body = JSON.parse(options.body);
      return response([row('fresh', HEARTBEAT_ID, '2026-12-20T05:50:00.000Z', [interaction('fresh')])]);
    }
  });
  const windowMs = body.timeframe.to - body.timeframe.from;
  assert.ok(windowMs <= MAX_QUERY_WINDOW_MS);
  assert.equal(body.timeframe.from, body.timeframe.to - MAX_QUERY_WINDOW_MS);
  assert.equal(result.aggregate.historyLimitReached, false);
  assert.equal(result.aggregate.historyGap, true);
  assert.equal(result.nextState.lastQueriedTo, '2026-12-20T06:00:00.000Z');
});

test('stops after the single exact lookup on a scan-budget breach and does not advance the checkpoint', async () => {
  const previousState = {
    version: 1,
    lastQueriedTo: '2026-12-20T05:30:00.000Z',
    historyGapSince: null,
    heartbeats: []
  };
  let calls = 0;
  const result = await runLookup({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async () => {
      calls += 1;
      return response([row('budget', HEARTBEAT_ID, '2026-12-20T05:50:00.000Z', [interaction('budget')])], 1, {
        rows_read: MAX_QUERY_ROWS_READ + 1,
        bytes_read: 1000
      });
    }
  });
  assert.equal(calls, 1);
  assert.equal(result.query.queryBudgetExceeded, true);
  assert.equal(result.aggregate.queryTruncated, false);
  assert.equal(result.status, 'partial');
  assert.equal(result.nextState.lastQueriedTo, previousState.lastQueriedTo);
  assert.equal(result.nextState.queryBudgetLockout, true);
});


test('scan-budget lockout prevents repeat Observability requests without explicit force', async () => {
  let calls = 0;
  const previousState = {
    version: 1,
    lastQueriedTo: '2026-12-20T05:30:00.000Z',
    queryBudgetLockout: true,
    heartbeats: []
  };
  const result = await runLookup({
    env: ENV, now: NOW, previousState, historyStatus: 'restored',
    fetchImpl: async () => { calls += 1; return response([]); }
  });
  assert.equal(calls, 0);
  assert.equal(result.status, 'unavailable');
  assert.equal(result.errors[0].code, WATCHDOG_ERRORS.SCAN_BUDGET_LOCKOUT.code);
  assert.deepEqual(result.nextState, previousState);
});
