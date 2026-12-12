import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import isolatedWorker from '../../src/worker/isolated-test-entry.js';
import { createD1 } from '../helpers/d1.js';

test('isolated deployment configs cannot bind shared Workers AI', () => {
  const localConfig = JSON.parse(readFileSync(new URL('../../wrangler.isolated-test.jsonc', import.meta.url), 'utf8'));
  const runtimeConfig = JSON.parse(readFileSync(new URL('../../wrangler.isolated-runtime.jsonc', import.meta.url), 'utf8'));
  const isolatedSource = readFileSync(new URL('../../src/worker/isolated-test-entry.js', import.meta.url), 'utf8');
  assert.equal(Object.hasOwn(localConfig, 'ai'), false);
  assert.equal(Object.hasOwn(runtimeConfig, 'ai'), false);
  assert.equal(runtimeConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(runtimeConfig.vars.RUSTY_ISOLATED_NO_NETWORK, 'true');
  assert.equal(runtimeConfig.preview_urls, false);
  assert.notEqual(runtimeConfig.d1_databases[0].database_id, '7d3e71bd-77c5-4840-9e72-f38686a900b6');
  assert.doesNotMatch(isolatedSource, /\benv\.AI\b/u);
  assert.doesNotMatch(isolatedSource, /useBoundAi|RUSTY_SCHEDULED_AI_STUB/u);
});

test('public isolated health reports token status without exposing the secret', async () => {
  const env = { RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token' };
  const healthUrl = 'https://isolated.test/health';
  const unauthenticated = await isolatedWorker.fetch(new Request(healthUrl), env);
  const unauthenticatedBody = await unauthenticated.json();
  assert.equal(unauthenticatedBody.diagnosticTokenConfigured, true);
  assert.equal(unauthenticatedBody.suppliedTokenMatches, false);
  const authenticated = await isolatedWorker.fetch(new Request(healthUrl, {
    headers: { 'x-rusty-isolated-test-token': 'test-only-token' }
  }), env);
  const authenticatedBody = await authenticated.json();
  assert.equal(authenticatedBody.suppliedTokenMatches, true);
  assert.equal(JSON.stringify(authenticatedBody).includes('test-only-token'), false);
});

test('isolated version probe confirms the secret-bearing Worker receives POST without side effects', async () => {
  const env = { RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token' };
  const url = 'https://isolated.test/version-probe';
  const unauthorised = await isolatedWorker.fetch(new Request(url, { method: 'POST' }), env);
  assert.equal(unauthorised.status, 404);
  const wrongMethod = await isolatedWorker.fetch(new Request(url, {
    headers: { 'x-rusty-isolated-test-token': 'test-only-token' }
  }), env);
  assert.equal(wrongMethod.status, 405);
  const authorised = await isolatedWorker.fetch(new Request(url, {
    method: 'POST',
    headers: { 'x-rusty-isolated-test-token': 'test-only-token' }
  }), env);
  assert.equal(authorised.status, 204);
  assert.equal(await authorised.text(), '');
});

// Challenge-solving AI is observed in live operation; this harness deliberately has no replay fixture or endpoint.
test('isolated D1 replay executes a fresh proof for its supplied run id', async () => {
  const env = {
    DB: createD1(),
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token'
  };
  const staleAt = '2026-12-12T10:00:00.000Z';
  await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
    .bind('operation_mode', 'singleton', staleAt, staleAt, JSON.stringify({
      mode: 'paused',
      pauseReason: 'Heartbeat step failed: stale diagnostic state',
      lastStartedSlot: '2026-12-12T10:00:00.000Z'
    })).run();
  await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
    .bind('heartbeat_state', 'singleton', staleAt, staleAt, JSON.stringify({
      activeRun: { runId: 'stale-failed-run' },
      lastRun: { runId: 'stale-failed-run', status: 'failed' }
    })).run();
  await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
    .bind('job', 'stale-deferred-job', staleAt, staleAt, JSON.stringify({
      id: 'stale-deferred-job', state: 'deferred', nextAttemptAt: staleAt
    })).run();
  await env.DB.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,job_id,day_utc,status,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?)`)
    .bind('stale-replay-reservation', 'aiNeurons', '[]', 100, 'stale-deferred-job',
      '2026-12-12', 'settled', staleAt, staleAt).run();

  const runId = 'isolated-unit-run-20261212-1';
  const url = 'https://isolated.test/d1-replay?run_id=' + runId;
  const headers = { 'x-rusty-isolated-test-token': 'test-only-token' };
  const invalid = await isolatedWorker.fetch(new Request('https://isolated.test/d1-replay?run_id=bad%2Fid', { headers }), env);
  assert.equal(invalid.status, 400);

  // A rejected diagnostic ID must not consume the one-shot slot for a fresh proof.
  const response = await isolatedWorker.fetch(new Request(url, { headers }), env);
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.runId, runId);
  assert.equal(result.markerId, 'd1-replay-' + runId);
  assert.equal(result.alreadyRunToday, undefined);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
  assert.ok(Object.values(result.checks).every(value => value === true));

  const marker = await env.DB.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_d1_replay' AND record_id=?"
  ).bind(result.markerId).first();
  const payload = JSON.parse(marker.payload_json);
  assert.equal(payload.runId, runId);
  assert.equal(payload.status, 'completed');
  assert.equal(payload.checks.testJobCleanedUp, true);
  assert.equal(await env.DB.prepare(
    "SELECT record_id FROM rusty_runtime_records WHERE record_type='operation_mode' AND record_id='singleton'"
  ).first(), null);
  assert.equal(await env.DB.prepare(
    "SELECT record_id FROM rusty_runtime_records WHERE record_type='job' AND record_id='stale-deferred-job'"
  ).first(), null);
  assert.equal(await env.DB.prepare(
    "SELECT id FROM rusty_usage_reservations WHERE id='stale-replay-reservation'"
  ).first(), null);
  const heartbeatAfter = await env.DB.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='heartbeat_state' AND record_id='singleton'"
  ).first();
  const heartbeatPayload = JSON.parse(heartbeatAfter.payload_json);
  assert.equal(heartbeatPayload.activeRun, null);
  assert.equal(heartbeatPayload.lastRun.status, 'completed');
});

test('isolated network proof endpoint exercises profile, notification and research readers without reaching fetch', async () => {
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token'
  };
  const url = 'https://isolated.test/network-self-test';
  const headers = { 'x-rusty-isolated-test-token': 'test-only-token' };
  const unauthorised = await isolatedWorker.fetch(new Request(url), env);
  assert.equal(unauthorised.status, 404);
  const methodRejected = await isolatedWorker.fetch(new Request(url, { method: 'POST', headers }), env);
  assert.equal(methodRejected.status, 405);
  const response = await isolatedWorker.fetch(new Request(url, { headers }), env);
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.ok, true);
  assert.equal(result.mode, 'isolated-outbound-network-proof');
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.communityActionsDisabled, true);
  assert.equal(result.profileAvailable, false);
  assert.equal(result.inboxAvailable, false);
  assert.equal(result.networkGuardEnabled, true);
  assert.ok(result.blockedOutboundAttempts > 0);
  assert.equal(result.injectedFetchCalls, 0);
  assert.deepEqual(result.errors, []);
  const rateLimited = await isolatedWorker.fetch(new Request(url, { headers }), env);
  assert.equal(rateLimited.status, 429);
});


test('isolated scheduled runtime uses an empty offline inbox and never reaches external fetch', async () => {
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_TEST_NOW: '2026-12-10T19:15:00.000Z'
  };
  await isolatedWorker.scheduled({
    cron: '15,45 * * * *',
    scheduledTime: Date.parse(env.RUSTY_TEST_NOW)
  }, env);

  const state = await env.DB.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='operation_mode' AND record_id='singleton'"
  ).first();
  const heartbeat = await env.DB.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='heartbeat_state' AND record_id='singleton'"
  ).first();
  const operation = JSON.parse(state.payload_json);
  const heartbeatState = JSON.parse(heartbeat.payload_json);

  assert.equal(operation.mode, 'normal');
  assert.equal(operation.lastLogicalHeartbeat.status, 'completed');
  assert.equal(operation.lastLogicalHeartbeat.reason, null);
  assert.equal(heartbeatState.lastRun.status, 'completed');
  assert.doesNotMatch(JSON.stringify(heartbeatState), /notification-inbox-unavailable/u);
});


test('isolated version probe confirms authenticated POST routing without doing work', async () => {
  const env = { RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token' };
  const url = 'https://isolated.test/version-probe';
  const headers = { 'x-rusty-isolated-test-token': 'test-only-token' };

  const unauthorised = await isolatedWorker.fetch(new Request(url, { method: 'POST' }), env);
  assert.equal(unauthorised.status, 404);

  const getRejected = await isolatedWorker.fetch(new Request(url, { headers }), env);
  assert.equal(getRejected.status, 405);

  const accepted = await isolatedWorker.fetch(new Request(url, { method: 'POST', headers }), env);
  assert.equal(accepted.status, 204);
  assert.equal(await accepted.text(), '');
});

test('on-demand isolated scheduled endpoint executes the real bounded scheduled handler without public writes', async () => {
  let realAiCalls = 0;
  const env = {
    AI: { async run() { realAiCalls += 1; throw new Error('scheduled isolation must not call account Workers AI'); } },
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_TEST_NOW: '2026-12-10T19:15:00.000Z',
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token'
  };
  const staleAt = '2026-12-10T19:00:00.000Z';
  await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
    .bind('operation_mode', 'singleton', staleAt, staleAt, JSON.stringify({
      mode: 'paused',
      pauseReason: 'Heartbeat step failed: invalid job state transition',
      lastStartedSlot: env.RUSTY_TEST_NOW
    })).run();
  await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
    .bind('heartbeat_state', 'singleton', staleAt, staleAt, JSON.stringify({
      activeRun: { runId: 'stale-failed-run' },
      lastRun: { runId: 'stale-failed-run', status: 'failed' }
    })).run();
  await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
    .bind('job', 'stale-deferred-post', staleAt, staleAt, JSON.stringify({
      id: 'stale-deferred-post',
      state: 'deferred',
      reason: 'ai-post-writing-quality-repair-retry',
      nextAttemptAt: env.RUSTY_TEST_NOW
    })).run();
  await env.DB.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,job_id,day_utc,status,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?)`)
    .bind('stale-ai-reservation', 'aiNeurons', '[]', 100, 'stale-deferred-post',
      '2026-12-10', 'settled', staleAt, staleAt).run();

  const url = 'https://isolated.test/run-scheduled-now';
  const headers = { 'x-rusty-isolated-test-token': 'test-only-token' };
  const unauthorised = await isolatedWorker.fetch(new Request(url, { method: 'POST' }), env);
  assert.equal(unauthorised.status, 404);
  const getRejected = await isolatedWorker.fetch(new Request(url, { headers }), env);
  assert.equal(getRejected.status, 405);
  const response = await isolatedWorker.fetch(new Request(url, { method: 'POST', headers }), env);
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.ok, true);
  assert.equal(result.mode, 'on-demand-isolated-scheduled-handler');
  assert.equal(result.eventType, 'fetch-triggered-scheduled-handler');
  assert.equal(result.scheduledHandlerExecuted, true);
  assert.equal(result.testStateReset, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.outboundNetwork, 'blocked');
  assert.equal(result.result.operationMode, 'normal');
  assert.equal(result.result.publicWrites, 0);
  assert.equal(result.result.ran, true);
  assert.equal(result.result.stepBatch.stepCount, 1);
  assert.equal(result.scheduledProof.stepCount, 1);
  assert.equal(result.scheduledProof.ranSteps, 1);
  assert.equal(result.scheduledProof.safeCompletedSteps, 1);
  assert.equal(result.scheduledProof.allSavedReportsErrorFree, true);
  assert.equal(result.scheduledProof.publicWrites, 0);
  assert.equal(result.scheduledProof.steps[0].reportFound, true);
  assert.equal(typeof result.scheduledProof.steps[0].heartbeatId, 'string');
  assert.ok(['completed', 'completed-with-holds'].includes(result.scheduledProof.steps[0].reportStatus));
  assert.equal(result.scheduledProof.steps[0].errorCount, 0);
  assert.equal(result.scheduledProof.steps[0].publicWrites, 0);
  assert.equal(realAiCalls, 0, 'scheduled isolation must use only its in-process fake AI');
  assert.equal(result.logs.length, 1);
  assert.equal(result.logs[0].event, 'rusty-worker-step-batch-finished');
  assert.ok(result.logs[0].phaseTimings.some(item => item.phase === 'scheduled-step-0'));
  const staleJob = await env.DB.prepare(
    "SELECT record_id FROM rusty_runtime_records WHERE record_type='job' AND record_id='stale-deferred-post'"
  ).first();
  const staleReservation = await env.DB.prepare(
    "SELECT id FROM rusty_usage_reservations WHERE id='stale-ai-reservation'"
  ).first();
  assert.equal(staleJob, null);
  assert.equal(staleReservation, null);
  const rateLimited = await isolatedWorker.fetch(new Request(url, { method: 'POST', headers }), env);
  assert.equal(rateLimited.status, 429);
});

test('isolated self-test falls back to local fake and ignores any account AI binding', async () => {
  let realAiCalls = 0;
  const env = {
    AI: { async run() { realAiCalls += 1; throw new Error('account Workers AI must never be called'); } },
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token'
  };
  const response = await isolatedWorker.fetch(new Request('https://isolated.test/self-test?benchmark=skip', {
    headers: { 'x-rusty-isolated-test-token': 'test-only-token' }
  }), env);
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.realAiBindingUsed, false);
  assert.equal(result.testAiProvider, 'local-test-stub');
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
  assert.equal(realAiCalls, 0);
});

test('isolated self-test reports separate ten-draft comment and notification reply pass rates', async () => {
  const replies = [
    'Fair point, mate; that theory’s a wet biscuit, so where’s the evidence?',
    'That sounds tidy, but the awkward details are daft; who checked them?',
    'I’d test the simple fix first; replacing everything before proof is daft, isn’t it?',
    'Mate, a cheaper option is a daft bargain if the same fault returns; who pays twice?',
    'Mate, what changed? A daft confident claim still needs the data, doesn’t it?',
    'That is one angle, mate; ignoring running costs is daft, so who pays?',
    'A plan without proof outside the meeting room is daft theatre, isn’t it?',
    'I’d rather see measured results than another daft prediction; who has the figures?',
    'There’s no shame in asking; guessing is a daft way to buy trouble, eh?',
    'The best tool does the job; a shiny badge proves nowt, so is it daft?',
    'A quick fix that returns tomorrow is a daft bargain; who tested it?',
    'Mate, check the daft evidence-free opinion before it takes over; where’s the proof?',
    'That might work on paper, but real conditions can be daft; tried it?',
    'Start with the actual problem, not the fanciest daft solution; what broke?',
    'I reckon daft headline numbers hide the quiet details; where did that figure come from?',
    'Check the long-term cost before cheering the cheap quote; is that daft price real?',
    'A proper test beats a daft confident guess; who ran one, then?',
    'That’s fair, mate; ignoring the practical trade-offs would be daft, wouldn’t it?',
    'Keep an open mind, but show some proof; otherwise it’s a daft punt.',
    'A tool earns its keep by working, not by a daft badge; does it?'
  ];
  let aiCalls = 0;
  let liveAiCalls = 0;
  let requestCount = 0;
  let postOutputLimit = null;
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    AI: { async run() { liveAiCalls += 1; throw new Error('real Workers AI must never be used by isolated tests'); } },
    TEST_AI: { async run(_model, input) {
      if (requestCount++ === 0) postOutputLimit = input.max_tokens;
      const comment = String(input.messages?.[0]?.content ?? '').includes('Moltbook comments');
      const response = comment
        ? replies[aiCalls++ % replies.length]
        : 'Right mate, the office kettle has a better diary than the calendar; at least it knows when everyone needs a proper break. Why are we scheduling meetings to discuss the work instead of doing it when the kettle has already got the mugs out?';
      return { response, usage: { neurons: 12 } };
    } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_TEST_NOW: '2026-12-11T05:15:00.000Z',
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token'
  };
  const headers = { 'x-rusty-isolated-test-token': 'test-only-token' };
  const response = await isolatedWorker.fetch(new Request('https://isolated.test/self-test', { headers }), env);
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.communityCommentDraftBenchmark.attempts, 10);
  assert.ok(result.communityCommentDraftBenchmark.passed >= 9, JSON.stringify(result.communityCommentDraftBenchmark.failures));
  assert.equal(result.notificationReplyDraftBenchmark.attempts, 10);
  assert.ok(result.notificationReplyDraftBenchmark.passed >= 9, JSON.stringify(result.notificationReplyDraftBenchmark.failures));
  assert.equal(postOutputLimit, 320, 'the isolated post smoke uses the same ceiling as the live scheduled-post writer');
  assert.equal(Object.hasOwn(result, 'writingTestText'), false, 'raw draft text is not retained in diagnostic output');
  assert.equal(result.ok, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
  assert.equal(result.realAiBindingUsed, false);
  assert.equal(result.testAiProvider, 'injected-test-double');
  assert.equal(liveAiCalls, 0, 'the isolated test must never call the account-level Workers AI binding');
});
