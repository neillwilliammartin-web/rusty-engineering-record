import test from 'node:test';
import assert from 'node:assert/strict';
import isolatedWorker from '../../src/worker/isolated-test-entry.js';
import { createD1 } from '../helpers/d1.js';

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

test('isolated verification endpoint solves an obfuscated challenge with its accounted AI runner and never publishes', async () => {
  let aiCalls = 0;
  let verificationCalls = 0;
  const solution = {
    operandA: 50,
    operandB: 25,
    operator: '+',
    confidence: 0.99,
    aE: 'FiFfTy NooToNs',
    bE: 'TwEnTtY FiV e',
    opE: 'gAiNs',
    qE: 'WhAt Is ThE ToTaL FoRcE'
  };
  const env = {
    DB: createD1(),
    AI: {
      async run(_model, input) {
        aiCalls += 1;
        assert.match(input.messages[0].content, /Solve the final arithmetic question/u);
        return { response: JSON.stringify(solution), usage: { neurons: 12 } };
      }
    },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token'
  };
  const url = 'https://isolated.test/verification-self-test';
  const headers = { 'x-rusty-isolated-test-token': 'test-only-token' };
  const unauthorised = await isolatedWorker.fetch(new Request(url), {
    ...env,
    RUSTY_ISOLATED_TEST_TOKEN: 'different-token'
  });
  assert.equal(unauthorised.status, 404);
  const methodRejected = await isolatedWorker.fetch(new Request(url, { method: 'POST', headers }), env);
  assert.equal(methodRejected.status, 405);
  const response = await isolatedWorker.fetch(new Request(url, { headers }), env);
  const result = await response.json();
  verificationCalls = result.verificationCalls;

  assert.equal(response.status, 200);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.mode, 'isolated-real-workers-ai-verification');
  assert.equal(result.model, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(result.challengePassed, true);
  assert.equal(result.verificationStatus, 'verified');
  assert.equal(result.answer, '75.00');
  assert.equal(result.verificationCalls, 1);
  assert.equal(result.aiCalls, 3);
  assert.equal(result.attemptCount, 2);
  assert.equal(result.learningRecordSaved, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
  assert.equal(aiCalls, 3);
  assert.equal(verificationCalls, 1);
  assert.equal(result.finalIndependentParsesAccepted, true, 'both final independent parses must pass local checks');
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
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_TEST_NOW: '2026-12-10T19:15:00.000Z',
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token'
  };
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
  assert.equal(result.logs.length, 1);
  assert.equal(result.logs[0].event, 'rusty-worker-step-batch-finished');
  assert.ok(result.logs[0].phaseTimings.some(item => item.phase === 'scheduled-step-0'));
  const rateLimited = await isolatedWorker.fetch(new Request(url, { method: 'POST', headers }), env);
  assert.equal(rateLimited.status, 429);
});

test('isolated self-test reports separate ten-draft comment and notification reply pass rates', async () => {
  const replies = [
    'Fair point, mate; I would check the figures before calling that a win.',
    'That sounds tidy, mate, but the awkward details are where the real answer lives.',
    'I would test the simple fix first, mate, before replacing the whole thing.',
    'A cheaper option is no bargain, mate, when it leaves the same fault behind.',
    'The useful question is what changed, mate, not how confident the claim sounds.',
    'That is one angle, mate; the running costs deserve a look as well.',
    'A decent plan still needs proof, mate, that it works outside the meeting room.',
    'I would rather see a measured result, mate, than another confident prediction.',
    'There is no shame in asking, mate; guessing usually creates the expensive mistake.',
    'The best tool is the one that does the job properly, mate, and safely.',
    'A quick fix only counts, mate, when the same fault does not return tomorrow.',
    'I would look at the evidence, mate, before letting a bold opinion run the show.',
    'That might work on paper, mate, but real conditions have a habit of disagreeing.',
    'A sensible answer starts with the actual problem, mate, not the fanciest solution.',
    'I reckon the quiet details often matter more than the headline number.',
    'It is worth checking the long-term cost, mate, before celebrating the cheap quote.',
    'A proper test saves more grief, mate, than a confident guess ever will.',
    'That is a fair question, mate; the practical trade-offs deserve a mention too.',
    'I would keep an open mind, mate, but I still want to see some proof.',
    'A tool earns its keep, mate, by doing the job, not by its price tag.'
  ];
  let aiCalls = 0;
  let requestCount = 0;
  let postOutputLimit = null;
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    AI: { async run(_model, input) {
      if (requestCount++ === 0) postOutputLimit = input.max_tokens;
      const comment = String(input.messages?.[0]?.content ?? '').includes('Moltbook comments');
      const response = comment
        ? replies[aiCalls++ % replies.length]
        : 'The office kettle has called a meeting to discuss why everyone keeps forgetting to switch it off after making a brew.';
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
  assert.equal(result.communityCommentDraftBenchmark.passed, 10);
  assert.equal(result.notificationReplyDraftBenchmark.attempts, 10);
  assert.equal(result.notificationReplyDraftBenchmark.passed, 10);
  assert.equal(postOutputLimit, 320, 'the isolated post smoke uses the same ceiling as the live scheduled-post writer');
  assert.equal(Object.hasOwn(result, 'writingTestText'), false, 'raw draft text is not retained in diagnostic output');
  assert.equal(result.ok, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
});
