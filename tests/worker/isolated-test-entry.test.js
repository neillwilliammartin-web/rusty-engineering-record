import test from 'node:test';
import assert from 'node:assert/strict';
import isolatedWorker from '../../src/worker/isolated-test-entry.js';
import { createD1 } from '../helpers/d1.js';
import { REAL_MOLTBOOK_CHALLENGE_REPLAYS } from '../../src/worker/fixtures/real-moltbook-challenge-replays.js';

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

test('isolated verification endpoint replays two captured Moltbook challenges with accounted AI and never publishes', async () => {
  let aiCalls = 0;
  const accelerationSolution = {
    operandA: 23,
    operandB: 7,
    operator: '+',
    confidence: 0.99,
    aE: 'tWeNtY tHrEe ~cMmEeTtEeRrS\\pEr| sEcOnD',
    bE: 'sEvEn {cMmEeTtEeRrS}/pEr SeCoNd',
    opE: 'aCcElErAtEs- bY',
    qE: 'wHaT<s> iS- tHe^ nEw- vElAwCiTy?'
  };
  const gainSolution = {
    operandA: 23,
    operandB: 5,
    operator: '+',
    confidence: 0.99,
    aE: 'tW/eN tY tHrEe Ce^nTiMeTeRs\\ PeR sE cOnD',
    bE: 'fI vE Ce^nTiMeTeRs| PeR sE cOnD',
    opE: 'gAaIiNnSs',
    qE: 'wHaT< iS> tHe N eW- vElOoCiTy?'
  };
  const env = {
    DB: createD1(),
    AI: {
      async run(_model, input) {
        aiCalls += 1;
        const prompt = input.messages[0].content;
        assert.match(prompt, /Solve the final arithmetic question/u);
        const puzzleMarker = prompt.lastIndexOf('Puzzle:');
        assert.notEqual(puzzleMarker, -1, 'the solver prompt must include the puzzle payload');
        const puzzleText = JSON.parse(prompt.slice(puzzleMarker + 'Puzzle:'.length).trim());
        const fixture = REAL_MOLTBOOK_CHALLENGE_REPLAYS.find(item => item.challengeText === puzzleText);
        assert.ok(fixture, 'the model must receive one of the captured challenge texts');
        assert.equal(prompt.includes(fixture.expected.answer), false, 'the expected answer must not be disclosed to the model');
        const solution = fixture.id === 'live-velocity-20261212-1416'
          ? accelerationSolution : gainSolution;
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

  assert.equal(response.status, 200);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.mode, 'isolated-real-moltbook-challenge-replay');
  assert.equal(result.model, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(result.challengePassed, true);
  assert.equal(result.realChallengeReplayPassed, true);
  assert.equal(result.realChallengeReplayCount, 2);
  assert.equal(result.challengeSource, 'live-moltbook-verification-learning');
  assert.deepEqual(result.challengeFixtureIds, REAL_MOLTBOOK_CHALLENGE_REPLAYS.map(item => item.id));
  assert.deepEqual(result.answers, ['30.00', '28.00']);
  assert.deepEqual(result.challengeResults.map(item => item.status), ['verified', 'verified']);
  assert.deepEqual(result.challengeResults.map(item => item.answerMatched), [true, true]);
  assert.deepEqual(result.challengeResults.map(item => item.operandsMatched), [true, true]);
  assert.deepEqual(result.challengeResults.map(item => item.operandA), [23, 23]);
  assert.deepEqual(result.challengeResults.map(item => item.operandB), [7, 5]);
  assert.deepEqual(result.challengeResults.map(item => item.operator), ['+', '+']);
  assert.deepEqual(result.challengeResults.map(item => item.finalIndependentParsesAccepted), [true, true]);
  assert.equal(result.verificationStatus, 'verified');
  assert.equal(result.verificationCalls, 2);
  assert.equal(result.aiCalls, 4);
  assert.equal(result.attemptCount, 4);
  assert.equal(result.learningRecordSaved, true);
  assert.equal(result.learningRecordsSaved, 2);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
  assert.equal(aiCalls, 4);
  assert.equal(result.finalIndependentParsesAccepted, true, 'both independent parses for both real challenges must pass local checks');
});

test('isolated D1 replay requires and persists a unique workflow run-attempt marker', async () => {
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token'
  };
  const url = 'https://isolated.test/d1-replay';
  const headers = { 'x-rusty-isolated-test-token': 'test-only-token' };

  const missingRunId = await isolatedWorker.fetch(new Request(url, { headers }), env);
  assert.equal(missingRunId.status, 400);

  const malformedRunId = await isolatedWorker.fetch(new Request(url + '?run_id=not-a-run', { headers }), env);
  assert.equal(malformedRunId.status, 400);

  const runId = '49028624034-1';
  const response = await isolatedWorker.fetch(new Request(url + '?run_id=' + runId, { headers }), env);
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.runId, runId);
  assert.equal(result.markerId, 'd1-replay-' + runId);
  assert.equal(result.alreadyRunToday, false);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
  assert.ok(Object.values(result.checks).every(value => value === true));

  const marker = await env.DB.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_d1_replay' AND record_id=?"
  ).bind(result.markerId).first();
  const payload = JSON.parse(marker.payload_json);
  assert.equal(payload.runId, runId);
  assert.equal(payload.status, 'completed');
  assert.ok(payload.finishedAt);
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
  assert.ok(result.communityCommentDraftBenchmark.passed >= 9, JSON.stringify(result.communityCommentDraftBenchmark.failures));
  assert.equal(result.notificationReplyDraftBenchmark.attempts, 10);
  assert.ok(result.notificationReplyDraftBenchmark.passed >= 9, JSON.stringify(result.notificationReplyDraftBenchmark.failures));
  assert.equal(postOutputLimit, 320, 'the isolated post smoke uses the same ceiling as the live scheduled-post writer');
  assert.equal(Object.hasOwn(result, 'writingTestText'), false, 'raw draft text is not retained in diagnostic output');
  assert.equal(result.ok, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
});
