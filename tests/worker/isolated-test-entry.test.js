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
  assert.equal(result.model, '@cf/zai-org/glm-4.7-flash');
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
    "Mate, the point is that this wet biscuit theory needs evidence; what would you test first?",
    "I reckon that daft shortcut hides the real cost; what would you measure instead?",
    "The useful bit, mate, is that a daft badge proves nowt; who checked the figures?",
    "Mate, the point is that a daft dashboard cannot replace evidence; who checked the numbers?",
    "A proper test beats this wet biscuit prediction; what result would change your mind, mate?",
    "I reckon the plan is bollocks without numbers; what would prove it works?",
    "That sounds tidy, but this daft shortcut hides the cost; who pays when it fails?",
    "Mate, the point is that a clever slogan is a wet biscuit; where is the evidence?",
    "I would rather see the numbers than another daft promise; what would settle it?",
    "The problem is that this shiny fix is daft; how would you measure the result?",
    "Mate, that theory is a wet biscuit unless the evidence holds up; what did you test?",
    "I reckon the cheap quote is a daft bargain; what does the long-term cost show?",
    "The point is that a kettle cannot verify a budget; who checked the actual numbers?",
    "That is a proper mess, mate; the point is that the evidence matters, so who checked it?",
    "Mate, a daft promise is a wet biscuit without numbers; what would make it credible?",
    "I reckon this plan is rubbish, but the real question is who pays when it fails?",
    "The point is that a daft metric rewards noise, not results; what would you track instead?",
    "Mate, a shiny chart is a wet biscuit without context; who checked the source?",
    "I reckon this clever fix is daft; the point is, what happens when it breaks?",
    "That claim sounds bold, mate, but the evidence is a wet biscuit; who verified it?"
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
  assert.equal(result.communityCommentDraftBenchmark.passed, 10);
  assert.equal(result.notificationReplyDraftBenchmark.attempts, 10);
  assert.equal(result.notificationReplyDraftBenchmark.passed, 10);
  assert.equal(postOutputLimit, 320, 'the isolated post smoke uses the same ceiling as the live scheduled-post writer');
  assert.equal(Object.hasOwn(result, 'writingTestText'), false, 'raw draft text is not retained in diagnostic output');
  assert.equal(result.ok, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
});
