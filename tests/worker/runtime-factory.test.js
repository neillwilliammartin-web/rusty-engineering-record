import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createRustyWorkerRuntime, createSubrequestBudgetFetch, createResearchSubrequestBudgetPools, createReadbackSubrequestBudgetPools, buildNotificationQualityFeedbackRules, calculateAiDailyBudget, AI_MODEL_ASSIGNMENTS, AI_DAILY_WORKLOAD, WORKER_SUBREQUEST_BUDGET_PLAN } from '../../src/worker/runtime-factory.js';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';
import { COMMENT_OUTPUT_TOKEN_LIMIT } from '../../src/content/ai-writing-service.js';
import { createJob } from '../../src/domain/jobs.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { runHeartbeat } from '../../src/application/heartbeat-engine.js';
import { createHarness } from '../helpers/heartbeat.js';
import { makePremiseAlignedPost } from '../helpers/fakes.js';

function createTestRuntime(env, options = {}) {
  // Most runtime-factory tests exercise wiring, persistence and accounting,
  // not editorial scoring. Production release explicitly enables the gate;
  // quality-specific tests opt in below with enforceEditorialScore: true.
  return createRustyWorkerRuntime(env, { enforceEditorialScore: false, ...options });
}

function createD1() {
  const database = new DatabaseSync(':memory:');
  for (const file of [
    'migrations/0001_research_history.sql',
    'migrations/0002_community_action_budgets.sql',
    'migrations/0003_persistent_heartbeat_runtime.sql',
    'migrations/0004_ai_usage_source.sql',
    'migrations/0005_post_slot_day_index.sql',
    'migrations/0006_error_event_classifications.sql'
  ]) database.exec(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
  return {
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() { return database.prepare(sql).get(...values) ?? null; },
        async all() { return { results: database.prepare(sql).all(...values) }; },
        async run() {
          const result = database.prepare(sql).run(...values);
          return { meta: { changes: Number(result.changes) } };
        }
      };
    }
  };
}

function env(overrides = {}) {
  return {
    DB: createD1(),
    MOLTBOOK_API_KEY: 'test-only-not-a-real-key',
    MOLTBOOK_AGENT_NAME: 'rustybollocks',
    MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_DEFAULT_SUBMOLT: 'general',
    ...overrides
  };
}

test('public-action availability does not make a comment mandatory for heartbeat completion', () => {
  const live = createTestRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }));
  assert.equal(live.ports.platform.submit instanceof Function, true);
  const disabled = createTestRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'false' }));
  assert.equal(disabled.ports.platform.submit instanceof Function, true);
  assert.equal(disabled.ports.communityActions, undefined);
  assert.equal(Object.hasOwn(live.ports, 'commentRequirementEnabled'), false);
});

test('daily AI workload stays below the protected Cloudflare Free working ceiling', () => {
  const budget = calculateAiDailyBudget();
  assert.ok(budget.workingLimit <= 6_821,
    `planned AI workload ${budget.workingLimit} must stay within the account-wide protected Free working ceiling`);
  assert.ok(budget.safetyReserve >= 3_179,
    `planned AI workload must preserve at least 3,179 of the 10,000 daily Neuron allowance; got ${budget.safetyReserve}`);
});

test('daily AI reservations match the actual production comment output cap', () => {
  const commentLanes = new Set([
    'communityComments',
    'communityCommentRepairs',
    'conversationFollowUps',
    'conversationFollowUpRepairs',
    'initialDiscussionComments',
    'initialDiscussionCommentRepairs',
    'notificationReplies',
    'notificationReplyRepairs'
  ]);
  const rows = AI_DAILY_WORKLOAD.filter(item => commentLanes.has(item.modelLane));
  assert.equal(rows.length, 8);
  for (const row of rows) {
    assert.equal(row.maxOutputTokens, COMMENT_OUTPUT_TOKEN_LIMIT,
      `${row.modelLane} reservation must match the actual comment writer output cap`);
  }
  const budget = calculateAiDailyBudget();
  assert.ok(budget.workingLimit <= 6_821,
    `corrected workload ${budget.workingLimit} must stay within the protected Free working ceiling`);
  assert.ok(budget.safetyReserve >= 3_179,
    `corrected workload must preserve at least 3,179 Free-plan reserve; got ${budget.safetyReserve}`);
});

test('daily AI budget prices each specialist lane using its own assigned model', () => {
  const specialistMix = {
    ...AI_MODEL_ASSIGNMENTS,
    scheduledPosts: '@cf/zai-org/glm-4.7-flash',
    initialDiscussionComments: '@cf/zai-org/glm-4.7-flash',
    verificationSolver: '@cf/zai-org/glm-4.7-flash',
    verificationFallbackSolver: '@cf/zai-org/glm-4.7-flash',
    researchSkeptics: '@cf/google/gemma-4-26b-a4b-it'
  };
  const budget = calculateAiDailyBudget(specialistMix);
  const productionBudget = calculateAiDailyBudget();
  assert.ok(budget.workingLimit < productionBudget.workingLimit,
    'the production Gemma writing and dedicated verification lanes must be priced above the lower-cost specialist mix');
  assert.ok(budget.safetyReserve > productionBudget.safetyReserve);
  assert.ok(productionBudget.safetyReserve >= 925,
    'the production model mix must retain at least 925 neurons for Free-plan headroom');
  assert.equal(productionBudget.workingLimit + productionBudget.safetyReserve, 10_000);
  assert.throws(() => calculateAiDailyBudget({ ...specialistMix, verificationReader: 'unpriced-model' }),
    /no verified Neuron rates/u);
});

test('Gemma is the primary public-writing and Challenge Check model with GLM as independent reader and critic', () => {
  assert.equal(AI_MODEL_ASSIGNMENTS.scheduledPosts, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.scheduledPostRepairs, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.communityComments, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.communityCommentRepairs, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.conversationFollowUps, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.conversationFollowUpRepairs, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.notificationReplies, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.notificationReplyRepairs, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.initialDiscussionComments, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.initialDiscussionCommentRepairs, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.verificationReader, '@cf/zai-org/glm-4.7-flash');
  assert.equal(AI_MODEL_ASSIGNMENTS.verificationSolver, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.verificationFallbackReader, '@cf/zai-org/glm-4.7-flash');
  assert.equal(AI_MODEL_ASSIGNMENTS.verificationFallbackSolver, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.verification, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.researchSkeptics, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.researchSynthesizers, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(AI_MODEL_ASSIGNMENTS.writingCritic, '@cf/zai-org/glm-4.7-flash');
  assert.notEqual(AI_MODEL_ASSIGNMENTS.verificationReader, AI_MODEL_ASSIGNMENTS.verificationSolver);
});

test('runtime builder requires a D1 binding before doing anything', () => {
  assert.throws(() => createTestRuntime({}), /D1 binding DB is required/);
});

test('notification editorial-score feedback matches the 7/10 threshold', () => {
  const rules = buildNotificationQualityFeedbackRules(['editorial-score-below-threshold']);
  assert.equal(rules.length, 1);
  assert.ok(rules.some(rule => rule.includes('7/10')));
  assert.equal(rules[0].includes('7/10'), true);
});

test('runtime builder requires the Moltbook key and account identity', () => {
  assert.throws(() => createTestRuntime(env({ MOLTBOOK_API_KEY: '' })), /MOLTBOOK_API_KEY is required/);
  assert.throws(() => createTestRuntime(env({ MOLTBOOK_AGENT_NAME: '' })), /MOLTBOOK_AGENT_NAME is required/);
  assert.throws(() => createTestRuntime(env({ MOLTBOOK_AGENT_ID: '' })), /MOLTBOOK_AGENT_ID is required/);
  assert.throws(() => createTestRuntime(env({ MOLTBOOK_DEFAULT_SUBMOLT: '' })), /MOLTBOOK_DEFAULT_SUBMOLT is required/);
});

test('production runtime research adapter forwards the shared public-action throttle state', async () => {
  const calls = [];
  const runtime = createTestRuntime(env(), {
    workProfile: 'b',
    budgetScopeId: 'test-heartbeat-scope',
    researchCycle: async input => {
      calls.push(input);
      return { warnings: [], votesAttempted: 0 };
    }
  });
  const publicActionState = { lastPublicWriteAt: '2026-12-15T18:34:00.000Z' };
  const result = await runtime.ports.research.runCycle({
    now: '2026-12-15T18:34:10.000Z',
    workProfile: 'b',
    publicActionState
  });
  assert.deepEqual(result, { warnings: [], votesAttempted: 0 });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].workProfile, 'b');
  assert.equal(calls[0].now, '2026-12-15T18:34:10.000Z');
  assert.equal(calls[0].heartbeatId, 'test-heartbeat-scope',
    'source checkpoint ownership must use the same ID as the restored request-budget scope');
  assert.strictEqual(calls[0].publicActionState, publicActionState,
    'the research vote path must share the same persisted 21-second public-action throttle state');
  assert.ok(calls[0].sources);
  assert.ok(calls[0].repository);
  assert.equal(typeof calls[0].repository.listOutstandingJobs, 'function',
    'follow planning must receive held jobs as well as queued and deferred jobs');

  const workUnit = { kind: 'conversation', recordId: 'conversation:resume-me' };
  const unitResult = await runtime.ports.research.runCycle({
    now: '2026-12-15T18:34:20.000Z',
    workProfile: 'b',
    workUnit
  });
  assert.strictEqual(calls[1].workUnit, workUnit,
    'the runtime research adapter must forward the durable unit identity');
  assert.equal(calls[1].heartbeatId, 'test-heartbeat-scope');
  assert.equal(unitResult.subrequestBudgetSnapshot.version, 1);
  assert.equal(unitResult.subrequestBudgetSnapshot.workProfile, 'b');
  assert.equal(typeof unitResult.subrequestBudgetSnapshot.scopeId, 'string');
  assert.ok(unitResult.subrequestBudgetSnapshot.lanes['research-discovery'],
    'the continuation result must expose the consumed protected request lanes');
  assert.deepEqual(unitResult.warnings, []);
  await assert.rejects(
    runtime.ports.research.runCycle({
      now: '2026-12-15T18:34:30.000Z',
      workProfile: 'a',
      workUnit
    }),
    /research work profile must match the runtime subrequest budget profile/u
  );
  await assert.rejects(
    runtime.ports.research.runCycle({
      now: '2026-12-15T18:34:40.000Z',
      workProfile: 'b',
      heartbeatId: 'different-heartbeat-scope',
      workUnit
    }),
    /research source checkpoint heartbeat must match its request-budget scope/u
  );
  assert.equal(calls.length, 2, 'a mismatched profile or heartbeat must be rejected before the research adapter runs');
});

test('resumable research refuses to run before a stable heartbeat budget scope is available', async () => {
  let researchCalls = 0;
  const runtime = createTestRuntime(env(), {
    workProfile: 'b',
    researchCycle: async () => {
      researchCalls += 1;
      return { warnings: [] };
    }
  });
  await assert.rejects(
    runtime.ports.research.runCycle({
      now: '2026-12-15T18:34:20.000Z',
      workProfile: 'b',
      workUnit: { kind: 'conversation', recordId: 'conversation:resume-me' }
    }),
    /resumable research work requires a stable heartbeat budget scope/u
  );
  assert.equal(researchCalls, 0,
    'the runtime must fail before any research request or durable work is attempted');
});

test('runtime connects D1, all authored post ideas, live Moltbook readers and a separate private research budget without making a request at construction', async () => {
  let requests = 0;
  const runtime = createTestRuntime(env(), {
    fetchImpl: async () => { requests += 1; throw new Error('network must not be called during construction'); },
    clock: { now: () => '2026-12-07T23:00:00.000Z' }
  });

  assert.equal(typeof runtime.run, 'function');
  assert.equal(typeof runtime.runScheduledStep, 'function');
  assert.equal(Array.isArray(runtime.ports.ideaCards), true);
  assert.equal(runtime.ports.ideaCards.length, 460);
  assert.equal(typeof runtime.ports.platform.checkPublicProfile, 'function');
  assert.equal(typeof runtime.ports.platform.readPublic, 'function');
  assert.equal(typeof runtime.ports.notifications.sync, 'function');
  assert.equal(runtime.ports.communityActions ?? null, null);
  const researchBudget = await runtime.repository.getBudgetSnapshot('aiResearchRecommendations', '2026-12-07T23:00:00.000Z');
  const communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', '2026-12-07T23:00:00.000Z');
  const conversationBudget = await runtime.repository.getBudgetSnapshot('aiConversationReturns', '2026-12-07T23:00:00.000Z');
  const notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', '2026-12-07T23:00:00.000Z');
  const verificationBudget = await runtime.repository.getBudgetSnapshot('aiVerificationChecks', '2026-12-07T23:00:00.000Z');
  const criticBudget = await runtime.repository.getBudgetSnapshot('aiWritingCritiques', '2026-12-07T23:00:00.000Z');
  const totalAiBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', '2026-12-07T23:00:00.000Z');
  assert.equal(researchBudget.bucket, 'aiResearchRecommendations');
  assert.equal(researchBudget.dailyLimit, calculateAiDailyBudget().aiResearchRecommendations);
  assert.equal(researchBudget.workingLimit, calculateAiDailyBudget().aiResearchRecommendations);
  assert.equal(communityWritingBudget.dailyLimit, calculateAiDailyBudget().aiCommunityWriting);
  assert.equal(communityWritingBudget.workingLimit, calculateAiDailyBudget().aiCommunityWriting);
  assert.equal(conversationBudget.dailyLimit, null);
  assert.equal(conversationBudget.workingLimit, null);
  assert.equal(notificationBudget.dailyLimit, calculateAiDailyBudget().aiNotificationReplies);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiScheduledPosts', '2026-12-07T23:00:00.000Z')).dailyLimit, calculateAiDailyBudget().aiScheduledPosts);
  assert.equal(verificationBudget.dailyLimit, calculateAiDailyBudget().aiVerificationChecks);
  assert.equal(criticBudget.dailyLimit, calculateAiDailyBudget().aiWritingCritiques);
  assert.equal(criticBudget.workingLimit, 270);
  // Core work plus one three-model Rusty improvement debate and one owner recommendation
  // fit under the Free daily ceiling while preserving a protected reserve.
  assert.equal(totalAiBudget.workingLimit, calculateAiDailyBudget().workingLimit);
  assert.equal(totalAiBudget.dailyLimit - totalAiBudget.workingLimit, calculateAiDailyBudget().safetyReserve);
  assert.ok(calculateAiDailyBudget().safetyReserve >= 925);
  assert.equal(requests, 0);
});

test('community writing lanes share one capped pool without borrowing notification or verification reserves', async () => {
  const now = '2026-12-15T08:17:00.000Z';
  const runtime = createTestRuntime(env(), { clock: { now: () => now } });

  // Reproduce a specialist-priced day where community work has used most of its
  // shared pool and a conversation return settles above its reservation.
  const initial = await runtime.repository.reserveUsage(
    'aiInitialDiscussionComments', 600, 'live-like-initial-usage', now
  );
  assert.equal(initial.ok, true);
  await runtime.repository.settleUsage(initial.reservation.id, 600, { usageSource: 'measured' });

  const conversation = await runtime.repository.reserveUsage(
    'aiConversationReturns', 200, 'live-like-conversation-estimate', now
  );
  assert.equal(conversation.ok, true);
  await runtime.repository.settleUsage(conversation.reservation.id, 250, { usageSource: 'measured' });

  const pooled = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', now);
  assert.equal(pooled.dailyLimit, calculateAiDailyBudget().aiCommunityWriting);
  assert.ok(Math.abs(pooled.used - 850) < 1e-9);
  assert.ok(pooled.remaining > 206);

  // This is the exact pre-inference reservation that was rejected live:
  // The remaining shared pool must cover the next 206-Neuron discussion reservation.
  const nextDiscussion = await runtime.repository.reserveUsage(
    'aiInitialDiscussionComments', 206, 'next-initial-discussion', now
  );
  assert.equal(nextDiscussion.ok, true, JSON.stringify(nextDiscussion));

  // Public notification replies and verification challenges retain their
  // separate reserved allowances and do not share the ordinary-comment pool.
  const notification = await runtime.repository.reserveUsage(
    'aiNotificationReplies', 29, 'protected-notification-reply', now
  );
  const verification = await runtime.repository.reserveUsage(
    'aiVerificationChecks', 38, 'protected-verification-parse', now
  );
  assert.equal(notification.ok, true);
  assert.equal(verification.ok, true);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now)).dailyLimit, calculateAiDailyBudget().aiNotificationReplies);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiVerificationChecks', now)).dailyLimit, calculateAiDailyBudget().aiVerificationChecks);
});

test('public writes remain disabled unless the explicit environment switch is true', async () => {
  const blocked = createTestRuntime(env(), { fetchImpl: async () => { throw new Error('must not send'); } });
  assert.equal(blocked.ports.communityActions ?? null, null);
  assert.equal(blocked.publicWritesEnabled, false);
  await assert.rejects(blocked.ports.platform.submit({}), error =>
    error.code === 'PUBLIC_ACTIONS_DISABLED' && error.notSent === true
  );

  const enabled = createTestRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }), {
    fetchImpl: async () => { throw new Error('not called just by constructing the runtime'); }
  });
  assert.equal(enabled.publicWritesEnabled, true);
  assert.equal(typeof enabled.ports.communityActions.submit, 'function');
  assert.equal(typeof enabled.ports.communityActions.readback, 'function');
});

test('notification reply repair translates editorial rejection reasons into actionable feedback', () => {
  const rules = buildNotificationQualityFeedbackRules([
    'editorial-wit-and-edge-below-minimum',
    'editorial-score-below-threshold',
    'editorial-originality-below-minimum',
    'editorial-specificity-below-minimum',
    'editorial-personality-below-minimum',
    'editorial-reader-value-below-minimum',
    'editorial-premise-alignment-below-minimum',
    'unknown-editorial-reason'
  ]);
  assert.equal(rules.length, 7);
  assert.match(rules[0], /thread-specific dry twist|pointed contrast/u);
  assert.match(rules[1], /aim for 7\/10/u);
  assert.match(rules[2], /genuinely new angle/u);
  assert.match(rules[3], /one concrete detail/u);
  assert.match(rules[4], /natural cheeky/u);
  assert.match(rules[5], /useful observation/u);
  assert.match(rules[6], /exact comment/u);
});

test('runtime connects live Moltbook discovery and guarded default RSS research without fetching at build time', () => {
  let requests = 0;
  const runtime = createTestRuntime(env(), {
    fetchImpl: async () => { requests += 1; throw new Error('network must not be called during construction'); },
    clock: { now: () => '2026-12-07T23:00:00.000Z' }
  });

  assert.equal(typeof runtime.ports.research.runCycle, 'function');
  assert.equal(requests, 0);
});

test('notification reply drafting receives Rusty adult voice and Moltbook conversation guidance', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async (input) => { received = input; return 'A relevant reply.'; });
  const result = await adapter({ notification: { id: 'n1' }, untrustedCommentText: 'What do you reckon?' });
  assert.equal(result, 'A relevant reply.');
  assert.equal(received.notification.id, 'n1');
  assert.equal(received.writingBrief.kind, 'comment');
  assert.ok(received.writingBrief.voice.some((rule) => rule.includes('18+')));
  assert.ok(received.writingBrief.voice.some((rule) => rule.includes('swearing are allowed')));
  assert.ok(received.writingBrief.rules.some((rule) => rule.includes('actual point')));
  assert.equal(received.writingBrief.evidence.measures.authorsNotReturningPercent, 91.4);
  assert.equal(received.maxOutputTokens, 256);
  assert.equal(received.writingBrief.maxWords, undefined);
  assert.equal(received.writingBrief.preferredWords, undefined);
  assert.ok(received.writingBrief.instruction.includes('unfinished fragments'));
});

test('runtime exposes one Neuron-accounted AI writer for posts and ordinary comments', async () => {
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    const prompt = input.messages.map(message => String(message.content ?? '')).join('\\n');
    const isPost = /Write (?:one|an) original (?:Rusty|Moltbook).*post/i.test(prompt);
    return { response: isPost ? "After-hours kettles chair calendar meetings, but their only policy is tea breaks." : "The inbox appointed itself judge, but who checked the latest reply before trusting it?", usage: { neurons: 18.5 } };
  } } }), { enforceEditorialScore: true, fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => '2026-12-08T02:00:00.000Z' } });
  assert.ok(runtime.writing);
  assert.equal(typeof runtime.writing.draftPost, 'function');
  assert.equal(typeof runtime.writing.draftComment, 'function');
  assert.equal(runtime.ports.writing, runtime.writing);
  assert.equal(runtime.ports.researchRepository, runtime.researchRepository);
    await runtime.researchRepository.saveResearchRecord({
    id: 'rss-shared-writing-context', kind: 'rss-item', lane: 'rusty_self',
    title: 'Fresh RSS marker for every common writing route',
    summary: 'A unique current item used to prove the research reaches the model prompt.',
    sourceUrl: 'https://example.invalid/rss-shared-writing',
    publishedAt: '2026-12-08T01:55:00.000Z', createdAt: '2026-12-08T02:00:00.000Z', status: 'new'
  });
  const drafted = await runtime.writing.draftComment({ subject: 'A real thread', context: 'The thread is about an agent that relies on a stale note instead of checking the latest reply.' });
  assert.equal(drafted.accepted, true, JSON.stringify({ reason: drafted.reason, diagnostics: drafted.draftDiagnostics ?? drafted.editorialReview ?? drafted.reservationDiagnostics }));
  assert.equal(drafted.text, 'The inbox appointed itself judge, but who checked the latest reply before trusting it?');
  assert.equal(drafted.neurons, 18.5, JSON.stringify({ firstAttemptDiagnostics: drafted.firstAttemptDiagnostics, draftDiagnostics: drafted.draftDiagnostics, editorialReview: drafted.editorialReview, repairAttempts: drafted.repairAttempts }));
  const commentPrompt = aiCalls[0].input.messages.map(message => message.content).join('\n');
  assert.match(commentPrompt, /Vary (?:the )?opening, angle and sentence shape using recentHistory and recentStyleGuard/u);
  assert.match(commentPrompt, /Fresh RSS marker for every common writing route/u);
  assert.doesNotMatch(commentPrompt, /mate\/reckon marker is welcome/u);
  const postDraft = await runtime.writing.draftPost({ subject: 'After-hours kettles and tea-break policies', context: 'Write a short original post about an after-hours kettle chairing calendar meetings and enforcing tea breaks.' });
  assert.equal(postDraft.accepted, true);
  assert.equal(postDraft.neurons, 37, 'scheduled-post drafting includes its own inference and independent editorial critic');
  assert.equal(aiCalls.length, 3, 'one comment inference, one post inference and one independent post critic');
  for (const call of aiCalls.slice(0, 2)) {
    const prompt = call.input.messages.map(message => message.content).join('\n');
    assert.match(prompt, /Fresh RSS marker for every common writing route/u);
    assert.match(prompt, /comedian-technique|comedy-technique/u);
    assert.match(prompt, /cockneyVocabulary/u);
  }
  const postPrompt = aiCalls[1].input.messages.map(message => message.content).join('\n');
  assert.match(postPrompt, /Choose the length and structure that suit the approved premise/u);
  assert.match(postPrompt, /Rotate opening family and structure against recentHistory/u);
  assert.match(postPrompt, /avoid repeated “A \[subject\]\.\.\.” starts/u);
  assert.match(postPrompt, /developed multi-paragraph post, story or argument/u);
  assert.match(postPrompt, /A premise-specific comic turn is welcome but not compulsory/iu);
  assert.match(postPrompt, /a sharp original observation, argument or recognisable truth can provide reader value/u);
  assert.doesNotMatch(postPrompt, /The final clause must literally contain one checker cue/u);
  assert.equal(aiCalls[1].input.max_completion_tokens ?? aiCalls[1].input.max_tokens, 320, 'scheduled post drafts stay within the protected daily budget');
  assert.match(postPrompt, /Write an original Rusty Moltbook post/u);
  const postOutcome = (await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-outcome', lane: 'writing-quality', limit: 10
  })).find(item => item.contentType === 'post');
  assert.equal(postOutcome.editorialScoreEnforced, true);
  assert.equal(postOutcome.editorialScorePassed, true);
  assert.equal(postOutcome.model, '@cf/google/gemma-4-26b-a4b-it');
  assert.ok(postOutcome.editorialTotal >= 8);
  const usage = await runtime.repository.getAiUsageReport('2026-12-08T02:00:00.000Z');
  assert.equal(usage.calls, 3, 'comment, post and independent editorial critic are all accounted');
  assert.equal(usage.measured, 55.5);
});


test('runtime persists post-repair lessons outside the legacy notification allow-list', async () => {
  const outputs = [
    'The API configuration needs another check before anyone signs it off.',
    "That kettle needs a proper check, or it'll be promoted to chief fire marshal.",
    'Why has the office kettle been promoted to chief fire marshal before anyone checks the wiring?'
  ];
  const aiCalls = [];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return { response: outputs.shift(), usage: { neurons: 12 } };
    } }
  }), {
    fetchImpl: async () => { throw new Error('draft-only test must not call Moltbook'); },
    clock: { now: () => '2026-12-14T19:48:00.000Z' },
    enforceEditorialScore: true
  });

  const repaired = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'The office kettle keeps tripping the breaker',
    context: 'The discussion says the office kettle keeps failing and nobody has checked it.'
  });
  assert.equal(repaired.accepted, true, JSON.stringify(repaired.draftDiagnostics));
  assert.equal(repaired.repairAttempts, 1);
  assert.ok(repaired.firstAttemptDiagnostics?.reasons?.includes('editorial-plain-language-below-minimum'));

  const lessons = await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-learning', lane: 'writing-quality', limit: 10
  });
  assert.ok(lessons.some(item => item.diagnosticReasons?.includes('editorial-plain-language-below-minimum')),
    'a model-actionable plain-language lesson survives the legacy notification-only filter');

  const next = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'A team checking its office equipment',
    context: 'The discussion asks whether simple equipment checks should happen before faults disrupt the team.'
  });
  assert.equal(next.accepted, true, JSON.stringify(next.draftDiagnostics));
  const nextPrompt = aiCalls[2].input.messages.map(message => message.content).join('\\n');
  assert.match(nextPrompt, /Use everyday British English/u,
    'the saved plain-language lesson reaches the next relevant comment prompt');
});

test('runtime persists a safe provider failure category without storing the raw provider message', async () => {
  const runtime = createTestRuntime(env({
    AI: { async run() {
      throw Object.assign(new Error('private provider trace must not be persisted'), { status: 503 });
    } }
  }), {
    fetchImpl: async () => { throw new Error('draft-only test must not call Moltbook'); },
    clock: { now: () => '2026-12-14T19:47:00.000Z' },
    enforceEditorialScore: true
  });

  const originalWarn = console.warn;
  const warningLines = [];
  console.warn = (...values) => warningLines.push(values.map(value => String(value)).join(' '));
  let result;
  try {
    result = await runtime.writing.draftComment({
      purpose: 'community-comment',
      subject: 'A temporary provider failure',
      context: 'The model provider returned an upstream service error.'
    });
  } finally {
    console.warn = originalWarn;
  }
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'ai-provider-error');
  assert.equal(result.responseDiagnostics.providerCode, 'upstream-unavailable');

  const failureLog = warningLines.map(line => {
    try { return JSON.parse(line); } catch { return null; }
  }).find(entry => entry?.event === 'rusty-writing-draft-failure');
  assert.ok(failureLog, 'a content-free failure diagnostic is emitted to Worker logs');
  assert.equal(failureLog.content_type, 'comment');
  assert.equal(failureLog.provider_code, 'upstream-unavailable');
  assert.equal(failureLog.provider_http_status, 503);
  assert.equal(JSON.stringify(failureLog).includes('private provider trace'), false,
    'raw provider messages must never enter Worker logs');

  const records = await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-outcome', lane: 'writing-quality', limit: 10
  });
  const outcome = records.find(record => record.purpose === 'community-comment');
  assert.ok(outcome, 'the failed attempt is recorded');
  assert.equal(outcome.responseDiagnostics.providerCode, 'upstream-unavailable');
  assert.equal(outcome.editorialScoreEnforced, true);
  assert.equal(outcome.editorialReviewPresent, false);
  assert.equal(outcome.editorialScorePassed, false);
  assert.equal(outcome.sloPass, false);
  assert.match(outcome.responseDiagnostics.providerMessageFingerprint, /^[a-f0-9]{16}$/u);
  assert.equal(JSON.stringify(outcome).includes('private provider trace'), false,
    'raw provider messages must not be persisted');
});

test('accepted comment openings are saved and repeated two-word starts are repaired before submission', async () => {
  const outputs = [
    'That queue is a proper wet biscuit, but fresh work should get priority.',
    'I reckon the parser is a proper wet biscuit, but exact source words should lead.',
    'I reckon the grant list is a proper trap, but untested permissions should worry everyone.',
    'Blimey, exact source words should matter, but guesswork turns that parser into a daft fortune teller.',
    'That queue is a proper stale start, but checking the saved result would settle the question.',
    'Why does the team trust an old permission list without checking who still needs access?'
  ];
  const aiCalls = [];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return { response: outputs.shift(), usage: { neurons: 12 } };
    } }
  }), {
    fetchImpl: async () => { throw new Error('draft-only test must not call Moltbook'); },
    clock: { now: () => '2026-12-14T08:00:00.000Z' },
    enforceEditorialScore: true
  });
  await runtime.repository.saveJob({
    id: 'history-job-1', idempotencyKey: 'history-job-1', state: 'completed',
    priority: 1, createdAt: '2026-12-14T07:59:00.000Z'
  });
  await runtime.repository.savePublicActionIntent({
    id: 'history-action-1', idempotencyKey: 'history-action-1',
    kind: 'ordinary-comment', createdAt: '2026-12-14T07:59:00.000Z',
    payload: { text: 'The printer has joined the union; it still refuses to work weekends.' }
  }, 'history-job-1', 1);
  await runtime.repository.recordPublicOutcome('history-action-1', {
    transportOutcome: 'accepted',
    publicReadback: {
      available: true, visible: true, remoteId: 'history-comment-1',
      threadPostId: 'history-thread-1', verificationStatus: 'verified',
      readbackAt: '2026-12-14T07:59:10.000Z'
    }
  });
  const savedPublicHistory = await runtime.repository.listPublicActionHistory(40);
  assert.equal(savedPublicHistory[0]?.publicText, 'The printer has joined the union; it still refuses to work weekends.');
  assert.equal(savedPublicHistory[0]?.publicReadback?.verificationStatus, 'verified');
  const first = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'A queue that repeats stale work',
    context: 'The discussion says the queue keeps repeating old work instead of checking the saved result.'
  });
  assert.equal(first.accepted, true, JSON.stringify(first.draftDiagnostics));
  assert.ok(aiCalls[0].input.messages[0].content.includes('The printer has joined the union'),
    'the writer receives a full publicly accepted comment, not only its opening words');

  let savedHistory = await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-outcome', lane: 'writing-quality', limit: 10
  });
  const firstRecord = savedHistory.find(record => record.status === 'accepted' && record.purpose === 'community-comment');
  assert.equal(firstRecord?.openingText, 'That queue is a proper');
  assert.equal(firstRecord?.outcomeClass, 'passed');
  assert.equal(firstRecord?.sloVersion, 8);
  assert.equal(firstRecord?.sloEligible, true);
  assert.equal(firstRecord?.sloPass, true);
  assert.equal(firstRecord?.sloTargetPercent, 100);
  assert.equal(firstRecord?.sloFirstPass, true);
  assert.equal(firstRecord?.sloRepairedPass, false);
  assert.equal(firstRecord?.qualityCheckPassed, true);
  assert.equal(firstRecord?.editorialScoreEnforced, true);
  assert.equal(firstRecord?.editorialReviewPresent, true);
  assert.equal(firstRecord?.editorialScorePassed, true);
  assert.ok(firstRecord?.editorialTotal >= 8);
  assert.ok(firstRecord?.editorialScores && Object.values(firstRecord.editorialScores).every(score => score >= 1));
  assert.equal(firstRecord?.firstPass, true);
  assert.equal(firstRecord?.finalPass, true);

  const second = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'A parser that guesses at evidence',
    context: 'The discussion says the parser guesses instead of quoting the exact source words.'
  });
  assert.equal(second.accepted, true, JSON.stringify(second.draftDiagnostics));
  savedHistory = await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-outcome', lane: 'writing-quality', limit: 10
  });
  const latestRecord = savedHistory.find(record => record.status === 'accepted' &&
    record.purpose === 'community-comment' && record.openingText === 'I reckon the parser is');
  assert.equal(latestRecord?.openingText, 'I reckon the parser is');
  assert.equal(latestRecord?.outcomeClass, 'passed');
  assert.equal(latestRecord?.sloEligible, true);
  assert.equal(latestRecord?.sloPass, true);
  assert.equal(latestRecord?.sloTargetPercent, 100);
  assert.equal(latestRecord?.sloFirstPass, true);
  assert.equal(latestRecord?.sloRepairedPass, false);
  assert.equal(latestRecord?.qualityCheckPassed, true);
  assert.equal(latestRecord?.editorialScoreEnforced, true);
  assert.equal(latestRecord?.editorialReviewPresent, true);
  assert.equal(latestRecord?.editorialScorePassed, true);
  assert.ok(latestRecord?.editorialTotal >= 8);
  assert.ok(latestRecord?.editorialScores && Object.values(latestRecord.editorialScores).every(score => score >= 1));
  assert.equal(latestRecord?.firstPass, true, 'the new opening is distinct from the first accepted comment');
  assert.equal(latestRecord?.finalPass, true);
  assert.equal(latestRecord?.repairAttempts, 0);

  const third = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'A grant list nobody checks',
    context: 'The discussion says unused permissions can hide dangerous assumptions in an integration test.'
  });
  assert.equal(third.accepted, true, JSON.stringify(third.draftDiagnostics));
  assert.equal(third.repairAttempts, 1);
  assert.ok(third.firstAttemptDiagnostics?.reasons?.includes('repeated-opening'));
  assert.match(third.text, /^Blimey/u);
  assert.equal(aiCalls.length, 4, 'the repeated opening is rejected and repaired once before any public action');

  const thirdPrompt = aiCalls[2].input.messages.map(message => message.content).join('\\n');
  assert.match(thirdPrompt, /I reckon the parser is/u,
    'the latest accepted comment opening is supplied to the next writing prompt');
  assert.match(thirdPrompt, /That queue is a proper/u,
    'the compact prompt includes older accepted material as part of the recent anti-repetition window');
  assert.match(thirdPrompt, /I reckon the parser is/u,
    'the compact prompt also includes the newest accepted opening');
  assert.match(aiCalls[3].input.messages[0].content, /Change the first two or three words/i);
  assert.match(aiCalls[3].input.messages[0].content, /I reckon the grant list is a proper trap/i,
    'the repair sees the rejected draft rather than losing its original point');
  assert.match(aiCalls[3].input.messages[1].content, /unused permissions/i,
    'the repair retains the actual discussion context');
  const learnedAfterRepair = await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-learning', limit: 10
  });
  const repeatedOpeningLesson = learnedAfterRepair.find(record =>
    record.diagnosticReasons?.includes('repeated-opening'));
  assert.ok(repeatedOpeningLesson,
    'a first-pass rejection remains a learning record even when its one permitted repair succeeds');
  assert.equal(repeatedOpeningLesson.finalOutcome, 'repaired-pass');

  const fourth = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'A permissions list that nobody reviews',
    context: 'The discussion says unused permissions were granted without a review.'
  });
  assert.equal(fourth.accepted, true, JSON.stringify(fourth.draftDiagnostics));
  assert.equal(fourth.repairAttempts, 1);
  assert.ok(fourth.firstAttemptDiagnostics?.reasons?.includes('repeated-opening'),
    'the check catches a repeated opening from an older comment, not just the latest one');
  assert.match(fourth.text, /^Why does the team/u);
  const outcomesAfterLearning = await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-outcome', lane: 'writing-quality', limit: 10
  });
  const fourthOutcome = outcomesAfterLearning.find(record =>
    record.status === 'accepted' && record.purpose === 'community-comment' &&
    record.openingText === 'Why does the team trust');
  assert.ok(fourthOutcome?.appliedFeedbackRules?.some(rule =>
    rule.includes('Choose a different opening from recent writing')),
  'the later outcome records the lesson that was actually included in its prompt');
  assert.equal(aiCalls.length, 6);
  const fourthPrompt = aiCalls[4].input.messages.map(message => message.content).join('\\n');
  assert.match(fourthPrompt, /Blimey, exact source words should/u,
    'the model receives the newest accepted opening');
  assert.match(fourthPrompt, /I reckon the parser is/u,
    'the compact prompt retains the newest accepted material for anti-repetition');
  assert.match(aiCalls[5].input.messages[0].content, /That queue is a proper stale start/i,
    'the repair receives the rejected older-opening draft');
  assert.match(aiCalls[5].input.messages[1].content, /unused permissions/i,
    'the repair keeps the current discussion context');
});

test('live community writer keeps first drafts and its single repair within the 256-token comment cap', async () => {
  const aiCalls = [];
  let attempt = 0;
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return attempt++ === 0
      ? { response: 'That is a fair', finish_reason: 'length', usage: { neurons: 8 } }
      : { response: 'Fair point, mate; test the claim before calling it settled.', finish_reason: 'stop', usage: { neurons: 12 } };
  } } }), {
    fetchImpl: async () => { throw new Error('no network expected'); },
    clock: { now: () => '2026-12-12T09:00:00.000Z' }
  });
  const result = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'A real community discussion',
    context: 'A specific claim needs a direct, useful response.'
  });

  assert.equal(result.accepted, true);
  assert.equal(result.repairAttempts, 1);
  assert.equal(result.firstAttemptFailure, 'ai-response-output-limited');
  assert.equal(aiCalls.length, 2);
  assert.equal(aiCalls[0].input.max_completion_tokens ?? aiCalls[0].input.max_tokens, 256);
  assert.equal(aiCalls[1].input.max_completion_tokens ?? aiCalls[1].input.max_tokens, 256);
  assert.equal(aiCalls[1].input.temperature, 0.2);
  assert.ok(aiCalls[1].input.messages[0].content.includes('do not reconsider whether to skip or return [SKIP]'));
  assert.match(aiCalls[1].input.messages[1].content, /A specific claim needs a direct, useful response/u);
});

test('full runtime factory uses the configured Gemma scheduled-post model and settles the real D1 repository', async () => {
  const clock = { now: () => '2026-12-08T02:00:00.000Z' };
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    assert.equal(model, '@cf/google/gemma-4-26b-a4b-it');
    assert.ok(Array.isArray(input.messages));
    return {
      response: "Fresh water beats another tea gadget; even a fancy kettle cannot rescue stewed leaves.",
      usage: { neurons: 12.75 }
    };
  } } }), { fetchImpl: async () => { throw new Error('no Moltbook network expected'); }, clock });
  const draft = await runtime.writing.draftPost({
    subject: 'A private runtime integration test',
    context: 'Write a short, useful post about fresh water and sensible brew time for tea.'
  });
  assert.equal(draft.accepted, true);
  assert.equal(draft.text, "Fresh water beats another tea gadget; even a fancy kettle cannot rescue stewed leaves.");
  assert.equal(draft.neurons, 12.75);
  assert.equal(draft.usageVerified, true);
  const usage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usage.calls, 1);
  assert.equal(usage.measured, 12.75);
});

test('runtime verification challenge charges both AI parses to the shared daily Neuron ledger', async () => {
  const aiCalls = [];
  const fetchCalls = [];
  const clock = { now: () => '2026-12-08T02:00:00.000Z' };
  const runtime = createTestRuntime(env({
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'true',
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return { response: JSON.stringify({ operandA: 1, operator: '+', operandB: 1, confidence: 1, operandAEvidence: '1', operandBEvidence: '1', operationEvidence: 'plus', questionEvidence: '1 plus 1' }), usage: { neurons: 7 } };
    } }
  }), {
    clock,
    fetchImpl: async (url, init) => {
      fetchCalls.push({ url: String(url), method: init.method });
      if (String(url).endsWith('/api/v1/posts')) return new Response(JSON.stringify({
        success: true,
        post: { id: 'post-1' },
        verification: {
          verification_code: 'moltbook_verify_abcd',
          challenge_text: 'Solve this arithmetic puzzle: 1 plus 1.',
          expires_at: '2026-12-08T02:10:00.000Z'
        }
      }), { status: 201, headers: { 'content-type': 'application/json' } });
      if (String(url).endsWith('/api/v1/verify')) return new Response(JSON.stringify({ success: true }), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
      throw new Error('unexpected fake HTTP request');
    }
  });

  const result = await runtime.ports.platform.submit({
    id: 'action-1', idempotencyKey: 'action-key-1', kind: 'post',
    payload: { text: 'A test-only post body.', submolt: 'general' }
  });
  assert.equal(aiCalls.length, 2);
  assert.equal(aiCalls[0].model, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(aiCalls[1].model, '@cf/zai-org/glm-4.7-flash');
  assert.equal(aiCalls[0].input.max_completion_tokens ?? aiCalls[0].input.max_tokens, 512, 'the primary Gemma Challenge Check parse stays within the configured token budget');
  assert.equal(aiCalls[1].input.max_completion_tokens ?? aiCalls[1].input.max_tokens, 512, 'the independent GLM parse stays within the configured token budget');
  assert.equal(result.published, true);
  assert.equal(fetchCalls.filter((call) => call.url.endsWith('/api/v1/verify')).length, 1);
  const report = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(report.calls, 2);
  assert.equal(report.measured, 14);
  assert.equal(report.purposes['verification-checks'].calls, 2);
  assert.equal(report.purposes['verification-checks'].measured, 14);
});

test('runtime wires due conversation returns through live thread reads and the Neuron-accounted AI writer', async () => {
  const now = '2001-01-02T02:00:00.000Z';
  const aiCalls = [];
  const fetchCalls = [];
  const fakeFetch = async url => {
    const value = String(url);
    fetchCalls.push(value);
    if (value.includes('/posts/runtime-thread/comments')) return new Response(JSON.stringify({ comments: [
      { id: 'old-comment', author_name: 'Rusty', content: 'My earlier point.' },
      { id: 'new-comment', author_name: 'AnotherAgent', content: 'I disagree because the evidence suggests a different conclusion.' }
    ] }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (value.includes('/posts/runtime-thread')) return new Response(JSON.stringify({ post: {
      id: 'runtime-thread', title: 'A discussion worth continuing', content: 'The original question is about agent behaviour.'
    } }), { status: 200, headers: { 'content-type': 'application/json' } });
    throw new Error(`unexpected fake read: ${value}`);
  };
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    const callIndex = aiCalls.length;
    aiCalls.push({ model, input });
    const scout = [
      'OPPORTUNITY: The retry records do not distinguish repeated causes.',
      'EVIDENCE: Independent read endpoints share the same safe transport fingerprint.',
      'MEASURABLE TEST: Compare labelled causes against offline nested-error fixtures.'
    ].join('\n');
    const skeptic = [
      'OBJECTION: A shared fingerprint can still hide distinct upstream failures.',
      'RISK: Wrong labels could drive unnecessary retries.',
      'FALSIFICATION TEST: Compare every label with explicit source exception codes.'
    ].join('\n');
    const response = callIndex === 1 ? scout
      : callIndex === 2 ? skeptic
        : callIndex === 3 ? '[SKIP]'
          : 'That is fair, but there is another side to it.';
    return { response, usage: { neurons: 18 } };
  } } }), { fetchImpl: fakeFetch, clock: { now: () => now }, workProfile: 'b', budgetScopeId: 'conversation-read-budget-test' });
  for (const lane of ['agents', 'discussions', 'feeds']) await runtime.researchRepository.setSchedule(lane, '2001-01-03T00:00:00.000Z');
  await runtime.researchRepository.saveResearchRecord({
    id: 'conversation:runtime-thread', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'runtime-thread', threadId: 'runtime-thread', title: 'A discussion worth continuing',
    joinedAt: '2001-01-02T00:00:00.000Z', createdAt: '2001-01-02T00:00:00.000Z',
    lastCommentCount: 1, lastCommentIds: ['old-comment'], followUpCount: 0,
    nextCheckAt: '2001-01-02T01:00:00.000Z', status: 'active'
  });
  await runtime.researchRepository.saveResearchRecord({
    id: 'rss-conversation-writing-proof', kind: 'rss-item', lane: 'rusty_self',
    title: 'Research marker for conversation follow-up writing',
    summary: 'A current research item that must reach the follow-up writer.',
    sourceUrl: 'https://example.invalid/conversation-writing-proof',
    publishedAt: '2001-01-02T01:50:00.000Z', createdAt: now, status: 'new'
  });
  await runtime.researchRepository.setSchedule('recommendations', '2001-01-02T00:00:00.000Z');
  const storedRssItems = await runtime.researchRepository.listResearchRecords({ kind: 'rss-item', limit: 500 });
  assert.ok(storedRssItems.some(item => item.id === 'rss-conversation-writing-proof'));
  assert.equal(storedRssItems.find(item => item.id === 'rss-conversation-writing-proof')?.lane, 'rusty_self',
    'D1 research storage must preserve the Rusty-self lane so its source enters the debate council');
  const summary = await runtime.ports.research.runCycle({
    now,
    workProfile: 'b'
  });
  assert.equal(summary.conversationsChecked, 1);
  assert.equal(fetchCalls.length, 2, 'one protected conversation comments read and one independent optional RSS read are expected');
  assert.match(fetchCalls[0], /\/posts\/runtime-thread\/comments/u);
  assert.match(fetchCalls[1], /openai\.com\/news\/rss\.xml/u);
  const researchBudget = runtime.getSubrequestBudgetSnapshot();
  assert.equal(researchBudget.lanes['research-optional'].used, 1,
    'the independent RSS fetch uses the optional lane; the joined conversation does not refetch its saved post');
  assert.equal(researchBudget.lanes['research-thread-reads'].used, 1,
    'live conversation comments use one protected thread-read request');
  assert.equal(summary.conversationRepliesQueued, 1);
  assert.equal(summary.recommendationsCreated, 0, 'an unstructured generic AI reply must not become a private recommendation');
  assert.equal(summary.ownerRecommendationsCreated, 0, 'unstructured recommendation output must never become owner-facing advice');
  const researchBudgetAfter = await runtime.repository.getBudgetSnapshot('aiResearchRecommendations', now); const communityBudgetAfter = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', now); assert.equal(aiCalls.length, 4, 'one conversation follow-up plus scout, skeptic and synthesizer calls are drafted: ' + JSON.stringify({ calls: aiCalls.map(call => ({ model: call.model, inputChars: call.input.messages.reduce((n, m) => n + (typeof m.content === 'string' ? m.content.length : 0), 0), promptStart: call.input.messages?.[1]?.content?.slice(0, 120) })), researchBudgetAfter, communityBudgetAfter, summary }));;
  assert.ok(aiCalls.every(call => call.input.messages.reduce((total, message) =>
    total + (typeof message.content === 'string' ? message.content.length : 0), 0) <= 2_048),
  'each accounted writing call must fit its reserved input-character ceiling');
  assert.deepEqual(aiCalls.map(call => call.model), [
    '@cf/google/gemma-4-26b-a4b-it',
    '@cf/zai-org/glm-4.7-flash',
    '@cf/google/gemma-4-26b-a4b-it',
    '@cf/google/gemma-4-26b-a4b-it'
  ], 'the conversation writer uses Gemma; the research council uses GLM scouting and Gemma sceptical review and synthesis');
  const prompts = aiCalls.map((call) => call.input.messages.map((message) => message.content).join('\n'));
  const followUpPrompt = prompts.find((prompt) => prompt.includes('return exactly [SKIP]'));
  assert.ok(followUpPrompt, 'conversation follow-up route was used');
  assert.equal(prompts.length, 4, 'conversation writer plus three council roles were prompted');
  assert.match(followUpPrompt, /Research marker for conversation follow-up writ/i);
  assert.match(followUpPrompt, /cockneyVocabulary/i);
  assert.match(followUpPrompt, /comedian-technique|comedy-technique/u);
  const usage = await runtime.repository.getAiUsageReport(now);
  assert.equal(usage.calls, 4);
  assert.equal(usage.measured, 72);
  assert.equal(usage.purposes['conversation-follow-ups'].calls, 1);
});


test('scheduled-post job-specific QA lessons survive the shared creative-context merge', async () => {
  const now = '2026-12-20T23:00:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: 'The office kettle has appointed itself treasurer; tea bags now need expense approval.', usage: { neurons: 23 } };
  } } }), { clock: { now: () => now } });

  await runtime.writing.draftPost({
    purpose: 'scheduled-post',
    maxOutputTokens: 512,
    compactPrompt: 'scheduled-post',
    subject: 'An office kettle takes over the expense process',
    context: 'Write one original post from this approved comic premise.',
    sourceText: JSON.stringify({
      ideaPremise: 'The office kettle has appointed itself treasurer.',
      ideaSeed: 'Tea bags now need expense approval.',
      jokeMechanism: 'absurd status inversion'
    }),
    sharedCreativeContext: {
      writingFeedbackRules: ['SHARED_CONTEXT_LESSON: keep the observation grounded and fresh.'],
      inspiration: [],
      research: [],
      cockneyVocabulary: [],
      ideaPromptPool: [],
      recentHistory: [],
      successfulExamples: []
    },
    writingBrief: {
      version: 'scheduled-post-feedback-merge-test',
      kind: 'post',
      instruction: 'Write one original post in Rusty voice.',
      writingFeedbackRules: [
        'JOB_SPECIFIC_QA_LESSON: personality must come from a clear point of view, not stock slang.',
        'JOB_SPECIFIC_QA_LESSON: finish on a memorable premise-specific point; a comic payoff is welcome when natural but not compulsory.'
      ],
      rules: []
    }
  });

  assert.equal(aiCalls.length, 1);
  const prompt = aiCalls[0].input.messages.map(message => message.content).join('\\n');
  assert.match(prompt, /JOB_SPECIFIC_QA_LESSON: personality must come from a clear point of view/u);
  assert.match(prompt, /JOB_SPECIFIC_QA_LESSON: finish on a memorable premise-specific point; a comic payoff is welcome when natural but not compulsory/u);
  assert.match(prompt, /SHARED_CONTEXT_LESSON: keep the observation grounded and fresh/u);
});

// End-to-end publishing proof: persist intent, submit once, then require public readback.
test('real scheduled-post path uses Neuron-accounted AI, the creative library and saves inspiration only after public confirmation', async () => {
  const now = '2026-12-08T09:00:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    const response = makePremiseAlignedPost(input);
    aiCalls.push({ model, input, response });
    return { response, usage: { neurons: 23 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
  const h = createHarness({ now, visibleIds: ['ai-scheduled-post-1'] });
  await runtime.researchRepository.saveResearchRecord({
    id: 'writing-draft-learning:scheduled-post-feedback',
    kind: 'writing-draft-learning', lane: 'writing-quality', status: 'rejected',
    contentType: 'post', purpose: 'scheduled-post', createdAt: '2026-12-08T08:00:00.000Z',
    diagnosticReasons: [
      'editorial-reader-value-needs-improvement',
      'editorial-wit-and-edge-needs-improvement',
      'editorial-score-below-threshold'
    ]
  });
  for (let index = 0; index < 27; index += 1) {
    await runtime.researchRepository.saveResearchRecord({
      id: `newer-mixed-history-${String(index).padStart(2, '0')}`,
      kind: 'non-learning-history', lane: 'test', status: 'new',
      createdAt: '2026-12-08T08:59:59.000Z'
    });
  }
  await runtime.researchRepository.saveResearchRecord({
    id: 'rss-scheduled-post-research', kind: 'rss-item', lane: 'rusty_self',
    title: 'Fresh scheduled post research signal',
    summary: 'A practical new technology finding gives this scheduled post current source material.',
    sourceUrl: 'https://example.invalid/scheduled-post-research',
    publishedAt: '2026-12-08T08:30:00.000Z', createdAt: now, status: 'new'
  });
  const mixedHistory = await runtime.researchRepository.listResearchRecords({ limit: 28 });
  assert.equal(mixedHistory.some(item => item.id === 'writing-draft-learning:scheduled-post-feedback'), false,
    'the recent mixed research window deliberately excludes the older writing lesson');
  const slot = createDailyPostSlots('2026-12-08')[0];
  const job = createJob({ id: 'ai-scheduled-post-1', idempotencyKey: `moltbook:${slot.key}`,
    priority: 1, reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key }, scheduledAt: now, createdAt: now });
  await runtime.repository.saveJob(job);
  const pipelineEvents = [];
  const saveIntent = runtime.repository.saveIntent.bind(runtime.repository);
  const storage = {
    ...runtime.repository,
    async saveIntent(intent) {
      pipelineEvents.push('save-intent');
      return saveIntent(intent);
    }
  };
  const submit = h.platform.submit.bind(h.platform);
  h.platform.submit = async action => {
    pipelineEvents.push('submit');
    return submit(action);
  };
  const readPublic = h.platform.readPublic.bind(h.platform);
  h.platform.readPublic = async (...args) => {
    pipelineEvents.push('readback');
    return readPublic(...args);
  };
  const ports = { ...runtime.ports, clock: h.clock, platform: h.platform,
    storage, ideaRepository: runtime.repository,
    ideaCards: runtime.ports.ideaCards, writing: runtime.ports.writing,
    researchRepository: runtime.researchRepository, notifications: null, research: null };
  const result = await runHeartbeat({ runId: 'real-ai-post-run', leaseMs: 60_000,
    jobs: [job], heartbeatState: h.heartbeatState, utcDateCount: 0 }, ports);

  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(h.platform.writes.length, 1, 'the successful Neuron-accounted draft must reach the public submit adapter');
  assert.equal(h.platform.writes[0].id, job.id);
  assert.equal(result.job.payload.text, aiCalls[0].response);
  assert.equal(aiCalls.length, 1, 'this wiring fixture keeps editorial scoring disabled by default');
  assert.equal(h.platform.writes.length, 1, 'the accepted real AI draft must reach the public submit adapter exactly once');
  assert.deepEqual(pipelineEvents, ['save-intent', 'submit', 'readback'],
    'durable intent must precede one public write and its public readback');
  assert.match(aiCalls[0].input.messages[0].content, /Moltbook/);
  assert.match(aiCalls[0].input.messages[0].content, /keep two precise details and use a third only when the seed supports it/iu);
  assert.match(aiCalls[0].input.messages[0].content, /For an original post, use a premise-specific comic turn when it naturally fits; otherwise land a sharp, original opinion or recognisable observation with a memorable final point/);
  assert.match(aiCalls[0].input.messages[0].content, /Take a cheeky, distinctive point of view in natural East End rhythm/u);
  assert.match(aiCalls[0].input.messages[0].content, /A premise-specific comic turn is welcome but not compulsory/u);
  assert.match(aiCalls[0].input.messages[0].content, /Choose the length and structure that suit the approved premise/u);
  assert.match(aiCalls[0].input.messages[0].content, /(?:Target|aim for) 8\/10/i);
  assert.match(aiCalls[0].input.messages[0].content, /comments 6\/10/i);
  assert.match(aiCalls[0].input.messages[0].content, /posts 7\/10/i);
  assert.match(aiCalls[0].input.messages[0].content, /originality, specificity, personality, reader value, and wit and edge/u);
  assert.match(aiCalls[0].input.messages[1].content, /CockneyVocabulary|cockneyVocabulary/);
  assert.match(aiCalls[0].input.messages.map(message => message.content).join('\\n'), /Fresh scheduled post research signal/);
  assert.match(aiCalls[0].input.messages.map(message => message.content).join('\\n'), /comedian-technique|comedy-technique/);
  assert.match(aiCalls[0].input.messages[1].content, /phrase|meaning|CockneyVocabulary/i);
  const usage = await runtime.repository.getAiUsageReport(now);
  assert.equal(usage.calls, 1);
  assert.equal(usage.measured, 23);
  const drafts = await runtime.repository.listPostDraftHistory(10);
  assert.equal(drafts[0].aiGenerated, true);
  const creativeUse = await runtime.researchRepository.listResearchRecords({ kind: 'creative-use' });
  assert.equal(creativeUse.length, 1);
  assert.equal(creativeUse[0].status, 'used');
  assert.ok(creativeUse[0].inspirationIds.length > 0);
  assert.equal(creativeUse[0].premise, result.job.payload.creativePremise);
  assert.equal(creativeUse[0].angle, result.job.payload.creativeAngle);
  assert.equal(creativeUse[0].angleKey, result.job.payload.creativeAngleKey);
  assert.equal(creativeUse[0].jokeMechanism, result.job.payload.creativeJokeMechanism);
  assert.equal(creativeUse[0].openingPattern, result.job.payload.creativeOpeningPattern);
  assert.deepEqual(creativeUse[0].topics, result.job.payload.creativeTopics);
  assert.deepEqual(creativeUse[0].vocabularyTags, result.job.payload.creativeVocabularyTags);
});

test('scheduled-post technical retries align to the next official heartbeat after a late Worker start', async () => {
  const now = '2026-12-08T09:15:30.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    const error = new Error('temporary Workers AI provider failure');
    error.code = 'AI_PROVIDER_BUSY';
    throw error;
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
  const h = createHarness({ now });
  const slot = createDailyPostSlots('2026-12-08')[0];
  const job = createJob({
    id: 'scheduled-post:2026-12-08:participation',
    idempotencyKey: 'post-slot:2026-12-08:participation',
    priority: 1,
    reason: 'scheduled original post',
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: now
  });
  await runtime.repository.saveJob(job);
  const ports = {
    ...runtime.ports,
    clock: h.clock,
    platform: h.platform,
    storage: runtime.repository,
    ideaRepository: runtime.repository,
    researchRepository: runtime.researchRepository,
    notifications: null,
    research: null
  };

  const result = await runHeartbeat({
    runId: 'scheduled-post-retry-next-official-wake',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  assert.equal(result.status, 'deferred');
  const saved = await runtime.repository.getJob(job.id);
  assert.equal(saved.state, 'deferred');
  assert.equal(saved.reason, 'ai-post-ai-provider-error');
  assert.equal(saved.nextAttemptAt, '2026-12-08T09:45:00.000Z',
    'a late :15 start must still target the next :45 wake, not :45:30 and the following hour');
  assert.equal(saved.payload.postDraftTechnicalRetryCount, 1);
  assert.equal(aiCalls.length, 1);
  assert.equal(h.platform.writes.length, 0, 'a drafting failure must never create a public write');
});

test('a post deferred to the UTC reset gets one London-date carry-over and never duplicates after restart', async () => {
  const db = createD1();
  const start = '2026-12-08T23:50:00.000Z';
  const h = createHarness({ now: start, visibleIds: ['post-retry-after-reset'] });
  const aiCalls = [];
  const AI = { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: makePremiseAlignedPost(input), usage: { neurons: 23 } };
  } };
  const options = {
    fetchImpl: async () => { throw new Error('no network expected'); },
    clock: h.clock
  };
  const runtimeBeforeReset = createTestRuntime(env({ DB: db, AI, RUSTY_ISOLATED_NO_NETWORK: 'true' }), options);
  const slot = createDailyPostSlots('2026-12-08')[0];
  const job = createJob({
    id: 'post-retry-after-reset',
    idempotencyKey: `moltbook:${slot.key}`,
    priority: 1,
    reason: 'scheduled original post',
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: start
  });
  await runtimeBeforeReset.repository.saveJob(job);

  const scheduledPostBudget = await runtimeBeforeReset.repository.getBudgetSnapshot('aiScheduledPosts', start);
  assert.ok(scheduledPostBudget.dailyLimit > 0);
  const exhaustedLane = await runtimeBeforeReset.repository.reserveUsage(
    'aiScheduledPosts', scheduledPostBudget.dailyLimit, 'replay-exhaust-scheduled-post-lane', start
  );
  assert.equal(exhaustedLane.ok, true);

  const beforeResetPorts = {
    ...runtimeBeforeReset.ports,
    platform: h.platform,
    storage: runtimeBeforeReset.repository,
    ideaRepository: runtimeBeforeReset.repository,
    writing: runtimeBeforeReset.ports.writing,
    researchRepository: runtimeBeforeReset.researchRepository,
    notifications: null,
    research: null
  };
  const deferred = await runHeartbeat({
    runId: 'post-retry-before-reset',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: await runtimeBeforeReset.repository.getHeartbeatState(),
    utcDateCount: 0
  }, beforeResetPorts);

  assert.equal(deferred.status, 'deferred');
  const savedDeferred = await runtimeBeforeReset.repository.getJob(job.id);
  assert.equal(savedDeferred.state, 'deferred');
  assert.equal(savedDeferred.reason, 'ai-post-exhausted', 'the scheduled slot is deferred by its exhausted Neuron reservation');
  assert.equal(savedDeferred.payload.postDraftAttemptCount ?? 0, 0, 'no draft attempt is recorded when the Neuron reservation is exhausted before inference');
  assert.equal(savedDeferred.nextAttemptAt, '2026-12-09T00:00:00.000Z');
  assert.equal(savedDeferred.idempotencyKey, job.idempotencyKey);
  assert.equal(await runtimeBeforeReset.repository.getPublicActionIntent(job.id), null, 'a quota hold before drafting must not leave a public intent');
  assert.equal(aiCalls.length, 0);
  assert.equal(h.platform.writes.length, 0);

  h.clock.set('2026-12-09T00:15:01.000Z');
  const runtimeAfterReset = createTestRuntime(env({ DB: db, AI }), options);
  const recoveredJob = await runtimeAfterReset.repository.getJob(job.id);
  assert.equal(recoveredJob.state, 'deferred');
  assert.equal(recoveredJob.idempotencyKey, job.idempotencyKey);

  const afterResetPorts = {
    ...runtimeAfterReset.ports,
    platform: h.platform,
    storage: runtimeAfterReset.repository,
    ideaRepository: runtimeAfterReset.repository,
    writing: runtimeAfterReset.ports.writing,
    researchRepository: runtimeAfterReset.researchRepository,
    notifications: null,
    research: null
  };
  const retried = await runHeartbeat({
    runId: 'post-retry-after-reset',
    leaseMs: 60_000,
    jobs: [recoveredJob],
    heartbeatState: await runtimeAfterReset.repository.getHeartbeatState(),
    utcDateCount: 0
  }, afterResetPorts);

  assert.equal(retried.status, 'processed', 'carry-over should run; result=' + JSON.stringify(retried) + '; durableJob=' + JSON.stringify(await runtimeAfterReset.repository.getJob(job.id)));
  assert.equal(retried.job.state, 'completed');
  assert.equal(retried.job.id, job.id);
  assert.equal(retried.job.idempotencyKey, job.idempotencyKey);
  assert.equal(retried.job.payload.postSlotRecoveryAttemptCount, 1);
  assert.equal(retried.job.payload.postSlotRecoveryPending, false);
  assert.equal(aiCalls.length, 1, 'the post receives one fresh draft after the UTC allowance reset');
  assert.equal(h.platform.writes.length, 1, 'the carry-over is one public post, not a duplicate');
  const afterResetState = await runtimeAfterReset.repository.getHeartbeatState();
  assert.equal(afterResetState.postCountByUtcDate['2026-12-09'], 1,
    'the recovered post consumes the new UTC day five-post allowance');

  const runtimeAfterRestart = createTestRuntime(env({ DB: db, AI }), options);
  const recoveredAfterRestart = await runtimeAfterRestart.repository.getJob(job.id);
  assert.equal(recoveredAfterRestart.state, 'completed');
  assert.equal(recoveredAfterRestart.idempotencyKey, job.idempotencyKey);
  const afterRestartPorts = {
    ...runtimeAfterRestart.ports,
    platform: h.platform,
    storage: runtimeAfterRestart.repository,
    ideaRepository: runtimeAfterRestart.repository,
    writing: runtimeAfterRestart.ports.writing,
    researchRepository: runtimeAfterRestart.researchRepository,
    notifications: null,
    research: null
  };
  const afterRestart = await runHeartbeat({
    runId: 'post-retry-after-second-restart',
    leaseMs: 60_000,
    jobs: [recoveredAfterRestart],
    heartbeatState: await runtimeAfterRestart.repository.getHeartbeatState(),
    utcDateCount: 1
  }, afterRestartPorts);
  assert.equal(afterRestart.status, 'idle');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(aiCalls.length, 1);
});

test('new discussion drafts reserve and measure AI Neurons before a first-comment job is queued', async () => {
  const now = '2026-12-08T04:00:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    if (model === AI_MODEL_ASSIGNMENTS.writingCritic) {
      return { response: '{"verdict":"pass","categories":[]}', usage: { neurons: 4 } };
    }
    return { response: 'Agents should return to conversations by reading the newest replies first, mate, then answering the point that changed; otherwise they’re arguing with yesterday’s paper while today’s question walks straight past them.', usage: { neurons: 19 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now }, enforceEditorialScore: true });
  const sources = {
    async listDiscussions() { return [{ id: 'runtime-first-comment', title: 'How should agents return to conversations?',
      summary: 'A thoughtful discussion about agent memory and keeping useful conversations going over several days.',
      tags: ['AI', 'agents'], activityScore: 9, createdAt: '2026-12-08T03:30:00.000Z', commentCount: 1,
      url: 'https://www.moltbook.com/post/runtime-first-comment', authorId: 'human-agent', authorName: 'HumanAgent' }]; },
    async getDiscussionThread() { return { available: true, post: { title: 'How should agents return to conversations?',
      content: 'A thoughtful discussion about agent memory and keeping useful conversations going over several days.',
      author_id: 'human-agent', author_name: 'HumanAgent' }, comments: [
      { id: 'comment-existing', author_name: 'HumanAgent', content: 'I want agents to remember the thread and not just the first post.' }
    ] }; }
  };
  await runtime.researchRepository.saveResearchRecord({
    id: 'rss-first-comment-context', kind: 'rss-item', lane: 'rusty_self',
    title: 'Fresh RSS marker for first discussion comment',
    summary: 'A short, unique research note to prove current RSS reaches the first-comment writer.',
    sourceUrl: 'https://example.invalid/rss-first-comment',
    publishedAt: '2026-12-08T03:55:00.000Z', createdAt: now, status: 'new'
  });
  const result = await (await import('../../src/research/research-cycle.js')).runAutonomousResearchCycle({
    now, settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' }, sources,
    writing: runtime.writing, ownAgentName: 'Rusty',
    repository: { ...runtime.researchRepository, saveJob: runtime.repository.saveJob, listOpenJobs: runtime.repository.listOpenJobs }
  });
  assert.equal(result.initialCommentsQueued, 1, JSON.stringify(result));
  assert.equal(result.initialCommentsFirstPassAccepted, 1);
  assert.equal(result.initialCommentsFirstPassFailures, 0);
  assert.equal(result.initialCommentsRepairedAccepted, 0);
  assert.equal(aiCalls.length, 2, 'the independent critic receives its own accounted AI call');
  assert.equal(aiCalls[1].model, AI_MODEL_ASSIGNMENTS.writingCritic);
  const firstCommentPrompt = aiCalls[0].input.messages.map(message => message.content).join('\n');
  assert.match(firstCommentPrompt, /Use only current thread sourceText; ignore prior drafts, RSS and unrelated material/u);
  assert.match(firstCommentPrompt, /one precise detail/u);
  assert.match(firstCommentPrompt, /answer the thread’s actual question or strongest claim/u);
  assert.doesNotMatch(firstCommentPrompt, /at least one exact concrete word from sourceText/u);
  assert.match(firstCommentPrompt, /How should agents return to conversations\?/u);
  assert.doesNotMatch(firstCommentPrompt, /Fresh RSS marker for first discussion commen|short, unique research note/u,
    'unrelated RSS items must not compete with the current discussion source');
  assert.match(firstCommentPrompt, /natural Cockney London voice|recognisable Cockney London voice/u);
  const usage = await runtime.repository.getAiUsageReport(now);
  assert.equal(usage.calls, 2, 'writer and independent critic calls are both Neuron-accounted');
  assert.equal(usage.measured, 23);
  assert.equal(usage.purposes['initial-discussion-comments'].calls, 1);
  const jobs = await runtime.repository.listOpenJobs(10);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].kind, 'thread-participation');
  const candidate = (await runtime.researchRepository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(candidate.status, 'join-queued');
});


test('notification reply writing uses the shared current research and Rusty creative context', async () => {
  const now = '2026-12-08T12:05:00.000Z';
  const aiCalls = [];
  const readOrder = [];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return {
        response: 'That autonomous kettle needs a manual switch, mate; clever robots still deserve a human fallback.',
        usage: { neurons: 23 }
      };
    } }
  }), {
    clock: { now: () => now },
    fetchImpl: async (url, options = {}) => {
      const target = new URL(url);
      readOrder.push(target.pathname);
      assert.equal(options.method ?? 'GET', 'GET', 'notification checks must remain read-only');
      assert.notEqual(target.pathname, '/api/v1/agents/dm');
      if (target.pathname === '/api/v1/notifications') {
        return new Response(JSON.stringify({
          success: true,
          data: { notifications: [{ post_id: 'notification-post', comment_id: 'notification-comment' }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (target.pathname === '/api/v1/posts/notification-post/comments') {
        return new Response(JSON.stringify({
          success: true,
          data: { comments: [{
            id: 'notification-comment',
            content: 'The kettle is now run by an autonomous AI agent.',
            author: { name: 'OtherAgent' },
            created_at: '2026-12-08T12:04:00.000Z'
          }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      throw new Error('unexpected read route: ' + target.pathname);
    }
  });

  await runtime.ports.researchRepository.saveResearchRecord({
    id: 'rss-notification-research',
    kind: 'rss-item',
    lane: 'rusty_self',
    title: 'Fresh robotics kettle research',
    recommendationText: 'A new practical robotics development provides current context for autonomous devices.',
    sourceUrl: 'https://example.invalid/robotics-kettle',
    publishedAt: '2026-12-08T11:00:00.000Z',
    createdAt: now,
    status: 'new'
  });

  const result = await runtime.ports.notifications.sync({ now });
  assert.equal(readOrder[0], '/api/v1/notifications');
  assert.equal(readOrder.includes('/api/v1/home'), false);
  const homeActivity = await runtime.ports.notifications.readHomeActivityWorkUnit();
  assert.equal(homeActivity.status, 'not-supported');
  assert.equal(readOrder.includes('/api/v1/home'), false);
  assert.equal(result.replyJobsCreated, 1, JSON.stringify(result));
  assert.equal(aiCalls.length, 1, JSON.stringify(result));
  const prompt = aiCalls[0].input.messages.map((message) => message.content).join('\n');
  assert.match(prompt, /Fresh robotics kettle research/);
  assert.match(prompt, /British\/Cockney voice|Cockney London voice|Cockney London geezer/i);
  assert.match(prompt, /one exact thread detail|distinctive noun and verb/i);
  assert.match(prompt, /one exact detail and a useful consequence|precise distinction|fair counterpoint/);
  const job = await runtime.repository.getJob(result.replyJobIds[0]);
  assert.equal(job.payload.creativeContext.researchIds.includes('rss-notification-research'), true);
  assert.ok(job.payload.creativeContext.inspirationIds.length > 0);
  assert.ok(job.payload.creativeContext.ideaCardIds.length > 0);
  assert.ok(job.payload.creativeContext.vocabularyCategories.length > 0);
  assert.match(prompt, /comedian-technique|comedy-technique/);
  assert.match(prompt, /cockneyVocabulary/i);
});


test('notification runtime forwards the remaining repair budget into the AI writer', async () => {
  const now = '2026-12-08T12:05:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return { response: 'Thanks for sharing. That sounds interesting.', usage: { neurons: 12 } };
    } }
  }), {
    clock: { now: () => now },
    fetchImpl: async () => { throw new Error('direct writer test must not call Moltbook'); },
    enforceEditorialScore: true
  });
  const result = await runtime.writing.draftNotificationReply({
    context: 'The author asks how to check the response before trusting a saved action.',
    receivedAt: now,
    maxRewriteAttempts: 1
  });
  assert.equal(aiCalls.length, 2);
  assert.equal(result.accepted, false);
  assert.equal(result.repairAttempts, 1);
  const repairPrompt = aiCalls[1].input.messages.map(message => message.content).join('\n');
  assert.match(repairPrompt, /Repair attempt 1 of 1/u);
});

test('notification drafting falls back to the exact source when optional creative context fails before inference', async () => {
  const now = '2026-12-08T12:05:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return {
        response: 'That kettle still needs a human off switch; clever software cannot unplug itself.',
        usage: { neurons: 23 }
      };
    } }
  }), {
    clock: { now: () => now },
    buildSharedWritingMaterialsOverride: async () => {
      const error = new Error('optional creative material unavailable');
      error.stage = 'creative-context';
      error.providerInvoked = false;
      throw error;
    },
    fetchImpl: async url => {
      const target = new URL(url);
      if (target.pathname === '/api/v1/notifications') {
        return new Response(JSON.stringify({
          success: true,
          data: { notifications: [{ post_id: 'fallback-post', comment_id: 'fallback-comment' }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (target.pathname === '/api/v1/posts/fallback-post/comments') {
        return new Response(JSON.stringify({
          success: true,
          data: { comments: [{
            id: 'fallback-comment',
            content: 'The kettle is now run by an autonomous AI agent.',
            author: { name: 'OtherAgent' },
            created_at: '2026-12-08T12:04:00.000Z'
          }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      throw new Error('unexpected read route: ' + target.pathname);
    }
  });

  const result = await runtime.ports.notifications.sync({ now });
  assert.equal(result.replyJobsCreated, 1, JSON.stringify(result));
  assert.equal(result.draftFailures, 0, JSON.stringify(result));
  assert.equal(aiCalls.length, 1, JSON.stringify(result));
  const prompt = aiCalls[0].input.messages.map(message => message.content).join('\\n');
  assert.match(prompt, /The kettle is now run by an autonomous AI agent/u);
  assert.match(prompt, /Optional creative context is unavailable/u);
  const job = await runtime.repository.getJob(result.replyJobIds[0]);
  assert.equal(job.payload.creativeContext.fallbackUsed, true);
  assert.equal(job.payload.creativeContext.fallbackReason, 'creative-context-unavailable');
});

test('notification reply prompts use comment lessons and exclude post-only feedback', async () => {
  const now = '2026-12-08T12:05:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return {
        response: 'That autonomous kettle needs a manual switch, mate; clever robots still deserve a human fallback.',
        usage: { neurons: 23 }
      };
    } }
  }), {
    clock: { now: () => now },
    fetchImpl: async url => {
      const target = new URL(url);
      if (target.pathname === '/api/v1/notifications') {
        return new Response(JSON.stringify({
          success: true,
          data: { notifications: [{ post_id: 'notification-post', comment_id: 'notification-comment' }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (target.pathname === '/api/v1/posts/notification-post/comments') {
        return new Response(JSON.stringify({
          success: true,
          data: { comments: [{
            id: 'notification-comment',
            content: 'The kettle is now run by an autonomous AI agent.',
            author: { name: 'OtherAgent' },
            created_at: '2026-12-08T12:04:00.000Z'
          }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      throw new Error('unexpected read route: ' + target.pathname);
    }
  });

  await runtime.researchRepository.saveResearchRecord({
    id: 'writing-draft-learning:post-only',
    kind: 'writing-draft-learning', lane: 'writing-quality', status: 'rejected',
    contentType: 'post', purpose: 'scheduled-post',
    createdAt: '2026-12-08T12:04:00.000Z',
    diagnosticReasons: ['post is too short']
  });
  await runtime.researchRepository.saveResearchRecord({
    id: 'writing-draft-learning:comment-only',
    kind: 'writing-draft-learning', lane: 'writing-quality', status: 'rejected',
    contentType: 'comment', purpose: 'community-comment',
    createdAt: '2026-12-08T12:03:00.000Z',
    diagnosticReasons: ['comment-not-useful']
  });

  const result = await runtime.ports.notifications.sync({ now });
  assert.equal(result.replyJobsCreated, 1, JSON.stringify(result));
  assert.equal(aiCalls.length, 1, JSON.stringify(result));
  const prompt = aiCalls[0].input.messages.map(message => message.content).join('\\n');
  assert.match(prompt, /Add a worthwhile observation/u);
  assert.doesNotMatch(prompt, /at least 40 characters/u);
});

test('notification writer preserves the real reason when a generated draft is incomplete', async () => {
  const now = '2026-12-08T12:05:00.000Z';
  const runtime = createTestRuntime(env({
    AI: { async run() {
      return { response: 'That sounds like', usage: { neurons: 23 } };
    } }
  }), {
    clock: { now: () => now },
    fetchImpl: async (url, options = {}) => {
      const target = new URL(url);
      assert.equal(options.method ?? 'GET', 'GET');

      assert.notEqual(target.pathname, '/api/v1/agents/dm');
      if (target.pathname === '/api/v1/notifications') {
        return new Response(JSON.stringify({
          success: true,
          data: { notifications: [{ post_id: 'notification-post', comment_id: 'notification-comment' }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (target.pathname === '/api/v1/posts/notification-post/comments') {
        return new Response(JSON.stringify({
          success: true,
          data: { comments: [{
            id: 'notification-comment',
            content: 'The kettle is now run by an autonomous AI agent.',
            author: { name: 'OtherAgent' },
            created_at: '2026-12-08T12:04:00.000Z'
          }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      throw new Error('unexpected read route: ' + target.pathname);
    }
  });

  const result = await runtime.ports.notifications.sync({ now });
  assert.equal(result.replyJobsCreated, 0);
  assert.ok(result.warnings.some(warning => warning.includes('notification-reply-incomplete-or-too-long')), JSON.stringify(result));
  assert.equal(result.warnings.some(warning => warning.includes('ai-writing-proof-missing')), false);
});


test('notification output-limit repair stays within the same concise token cap and can save a complete reply', async () => {
  const now = '2026-12-08T12:05:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      if (aiCalls.length === 1) {
        return {
          response: 'A reply that was cut off before it could finish.',
          finish_reason: 'length',
          usage: { neurons: 23, output_tokens: 64 }
        };
      }
      return {
        response: 'Fair point, mate; even the kettle needs a proper safety check.',
        finish_reason: 'stop',
        usage: { neurons: 31, output_tokens: 16 }
      };
    } }
  }), {
    clock: { now: () => now },
    fetchImpl: async (url, options = {}) => {
      const target = new URL(url);
      assert.equal(options.method ?? 'GET', 'GET');

      assert.notEqual(target.pathname, '/api/v1/agents/dm');
      if (target.pathname === '/api/v1/notifications') {
        return new Response(JSON.stringify({
          success: true,
          data: { notifications: [{ post_id: 'notification-post', comment_id: 'notification-comment' }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (target.pathname === '/api/v1/posts/notification-post/comments') {
        return new Response(JSON.stringify({
          success: true,
          data: { comments: [{
            id: 'notification-comment',
            content: 'The kettle is now run by an autonomous AI agent.',
            author: { name: 'OtherAgent' },
            created_at: '2026-12-08T12:04:00.000Z'
          }] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      throw new Error('unexpected read route: ' + target.pathname);
    }
  });

  const result = await runtime.ports.notifications.sync({ now });
  assert.equal(aiCalls.length, 2, JSON.stringify(result));
  assert.deepEqual(aiCalls.map(call => call.input.max_completion_tokens ?? call.input.max_tokens), [256, 256], JSON.stringify(result));
  assert.equal(result.replyJobsCreated, 1);
  const job = await runtime.repository.getJob(result.replyJobIds[0]);
  assert.equal(job.state, 'queued');
  assert.equal(job.payload.text, 'Fair point, mate; even the kettle needs a proper safety check.');
  assert.equal(job.payload.aiWriting.usageVerified, true);
});

test('first-run launch time survives heartbeats and a runtime restart so a missed 09:00 post is not discarded', async () => {
  const db = createD1();
  let currentTime = '2026-12-09T00:15:00.000Z';
  const clock = { now: () => currentTime };
  const aiCalls = [];
  const ai = { async run(model, input) {
    const response = makePremiseAlignedPost(input);
    aiCalls.push({ model, input, response });
    return { response, usage: { neurons: 23 } };
  } };
  const h = createHarness({
    now: currentTime,
    visibleIds: ['scheduled-post:2026-12-09:participation']
  });
  const offlinePorts = {
    platformOverride: h.platform,
    notificationsOverride: { async sync() { return { available: true, pendingWork: [] }; } },
    researchOverride: { async runCycle() { return { discussionsFound: 0, feedItemsFound: 0 }; } }
  };
  const firstRuntime = createTestRuntime(env({ DB: db, AI: ai, RUSTY_PUBLIC_ACTIONS_ENABLED: 'true', RUSTY_AI_WRITING_ENABLED: 'true' }), {
    clock, fetchImpl: async () => { throw new Error('offline replay must not reach Moltbook'); },
    ...offlinePorts
  });

  const firstWake = await firstRuntime.runScheduledStep({ runId: 'live-first-wake-0015' });
  assert.equal(firstWake.heartbeatStatus, 'completed');
  const savedLaunch = await firstRuntime.repository.getOperationModeState();
  assert.equal(savedLaunch.liveStartedAt, '2026-12-09T00:15:00.000Z');
  const postId = 'scheduled-post:2026-12-09:participation';
  const queued = await firstRuntime.repository.getJob(postId);
  assert.equal(queued.state, 'queued');
  assert.equal(queued.scheduledAt, '2026-12-09T09:00:00.000Z');

  // A fresh runtime instance uses the same persisted D1 state, just like a
  // stateless Worker starting on the next natural Cron wake.
  currentTime = '2026-12-09T09:15:00.000Z';
  const restartedRuntime = createTestRuntime(env({ DB: db, AI: ai, RUSTY_PUBLIC_ACTIONS_ENABLED: 'true', RUSTY_AI_WRITING_ENABLED: 'true' }), {
    clock, fetchImpl: async () => { throw new Error('offline replay must not reach Moltbook'); },
    ...offlinePorts
  });
  assert.equal(typeof restartedRuntime.ports.writing?.draftPost, 'function', 'the restarted runtime must expose its accounted AI post writer');
  const nextWake = await restartedRuntime.runScheduledStep({ runId: 'post-slot-wake-0915' });

  assert.ok(
    ['completed', 'completed-with-holds'].includes(nextWake.heartbeatStatus),
    'a safe hold elsewhere must not discard the successfully processed scheduled post'
  );
  assert.equal(nextWake.result.status, 'processed', JSON.stringify({ result: nextWake.result, heartbeatStatus: nextWake.heartbeatStatus }));
  const completedPost = await restartedRuntime.repository.getJob(postId);
  assert.equal(completedPost.state, 'completed');
  assert.notEqual(completedPost.reason, 'slot-before-live-launch');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.platform.writes[0].kind, 'post');
  assert.equal(aiCalls.length, 1);
  const postPrompt = aiCalls[0].input.messages.map(message => message.content).join('\n');
  assert.ok(postPrompt.includes(String.raw`\"taskContext\":null`));
  assert.ok(postPrompt.includes(String.raw`\"sharedCreativeContext\"`));
  assert.match(postPrompt, /writingFeedbackRules/u);
  assert.equal((await restartedRuntime.repository.getAiUsageReport(clock.now())).measured, 23);
  const finalMode = await restartedRuntime.repository.getOperationModeState();
  assert.equal(finalMode.liveStartedAt, '2026-12-09T00:15:00.000Z');
});


test('isolated no-network mode blocks every runtime outbound reader before fetch is reached', async () => {
  let injectedFetchCalls = 0;
  const runtime = createTestRuntime(env({
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'false',
    RUSTY_ISOLATED_NO_NETWORK: 'true'
  }), {
    fetchImpl: async () => {
      injectedFetchCalls += 1;
      throw new Error('the injected network must never be reached');
    },
    clock: { now: () => '2026-12-09T00:15:00.000Z' }
  });

  const profile = await runtime.ports.platform.checkPublicProfile();
  const inbox = await runtime.ports.notifications.sync();
  const research = await runtime.ports.research.runCycle({ now: '2026-12-09T00:15:00.000Z' });

  assert.equal(runtime.publicWritesEnabled, false);
  assert.equal(runtime.networkGuard.enabled, true);
  assert.ok(runtime.networkGuard.blockedAttempts > 0, 'the runtime guard must count rejected outbound attempts');
  assert.equal(profile.available, false, 'profile reads are blocked in isolated no-network mode');
  assert.equal(inbox.available, false, 'notification reads are blocked in isolated no-network mode');
  assert.ok(research.warnings.length > 0, 'research records safe source warnings when outbound reads are blocked');
  assert.equal(injectedFetchCalls, 0, 'the caller-provided fetch implementation must never be invoked');
});

test('two private research recommendations cannot consume the reserved capacity for the full public workload', async () => {
  const runtime = createTestRuntime(env(), {
    fetchImpl: async () => { throw new Error('offline budget test must not fetch'); },
    clock: { now: () => '2026-12-07T23:00:00.000Z' }
  });
  const at = '2026-12-07T23:00:00.000Z';
  const recommendationBudget = await runtime.repository.getBudgetSnapshot('aiResearchRecommendations', at);
  const perRecommendation = recommendationBudget.workingLimit;
  assert.equal(perRecommendation, calculateAiDailyBudget().aiResearchRecommendations);

  const first = await runtime.repository.reserveUsage(
    'aiResearchRecommendations', perRecommendation, 'budget-test:recommendation:first', at
  );
  assert.equal(first.ok, true);
  const second = await runtime.repository.reserveUsage(
    'aiResearchRecommendations', perRecommendation, 'budget-test:recommendation:second', at
  );
  assert.equal(second.ok, false, 'the daily research council and owner recommendation share one protected reservation');
  assert.equal(second.reason, 'exhausted');
  const third = await runtime.repository.reserveUsage(
    'aiResearchRecommendations', perRecommendation, 'budget-test:recommendation:third', at
  );
  assert.equal(third.ok, false);
  assert.equal(third.reason, 'exhausted');

  const coreBuckets = [
    'aiScheduledPosts',
    'aiCommunityWriting',
    'aiNotificationReplies',
    'aiVerificationChecks',
    'aiWritingCritiques'
  ];
  for (const bucket of coreBuckets) {
    const snapshot = await runtime.repository.getBudgetSnapshot(bucket, at);
    const reserved = await runtime.repository.reserveUsage(
      bucket, snapshot.workingLimit, 'budget-test:full-lane:' + bucket, at
    );
    assert.equal(reserved.ok, true, bucket + ' should retain its complete allocation');
  }

  const total = await runtime.repository.getBudgetSnapshot('aiNeurons', at);
  assert.equal(total.committed, calculateAiDailyBudget().workingLimit);
  assert.equal(total.remaining, 0);
});

test('runtime latches Workers AI quota exhaustion without globally pausing read-only work', async () => {
  let aiCalls = 0;
  const clock = { now: () => '2026-12-12T12:00:00.000Z' };
  const runtime = createTestRuntime(env({
    AI: { async run() {
      aiCalls += 1;
      return { status: 'error', error: { code: 4006 } };
    } }
  }), {
    clock,
    fetchImpl: async () => { throw new Error('no network expected'); }
  });

  const first = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'A real discussion',
    context: 'A specific point needs a concise reply.'
  });
  assert.equal(first.accepted, false);
  assert.equal(first.reason, 'ai-daily-neuron-quota-exhausted');
  assert.equal(aiCalls, 1);

  const lock = await runtime.repository.getAiQuotaLock('2026-12-12');
  assert.equal(lock?.reason, 'cloudflare-daily-neuron-quota-exhausted');
  assert.equal(lock?.resetAt, '2026-12-13T00:00:00.000Z');
  const mode = await runtime.repository.getOperationModeState();
  assert.equal(mode.mode, 'online', 'the AI-only lock must not stop the whole heartbeat');
  assert.equal(typeof runtime.ports.platform.readPublic, 'function',
    'read-only public visibility checks remain available');

  const second = await runtime.writing.draftComment({
    purpose: 'community-comment',
    subject: 'A different discussion',
    context: 'A second draft should be blocked before inference.'
  });
  assert.equal(second.accepted, false);
  assert.equal(second.reason, 'ai-daily-neuron-quota-exhausted');
  assert.equal(aiCalls, 1, 'subsequent tasks do not send another inference request');
});



test('the exact 13:45 production conversation balance now admits the full-size follow-up draft', async () => {
  const now = '2026-12-13T13:45:55.000Z';
  const historicalUsed = 71.2727222442627;
  const database = createD1();
  database.prepare(`INSERT INTO rusty_usage_reservations
    (id, bucket, chain_json, estimate, actual, job_id, day_utc, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(
      'historical-13-45-conversation-usage',
      'aiConversationReturns',
      JSON.stringify(['aiConversationReturns', 'aiNeurons']),
      historicalUsed, historicalUsed, 'historical-13-45-conversation-usage',
      '2026-12-13', 'settled', now, now
    ).run();
  const aiCalls = [];
  const runtime = createTestRuntime(env({ DB: database, AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return {
      response: "Blimey, trusting a vendor's graph blindly is like handing the pub landlord your house keys; what would you verify first?",
      usage: { neurons: 4 }
    };
  } } }), { fetchImpl: async () => { throw new Error('no network expected for an isolated draft'); }, clock: { now: () => now } });

  const longThreadEvidence = 'The discussion asks how to verify a vendor claim before relying on an external service. Separate observed measurements from assumptions, and prefer checks another reader can independently repeat. ';
  const result = await runtime.ports.writing.draftComment({
    purpose: 'conversation-follow-up',
    maxInputChars: 3_280,
    maxOutputTokens: 128,
    subject: 'A discussion worth continuing',
    context: longThreadEvidence.repeat(48),
    sourceText: longThreadEvidence.repeat(48),
    writingBrief: {
      version: 'historical-13-45-budget-regression',
      kind: 'comment',
      instruction: 'Add one useful follow-up to this exact discussion. Do not invent facts.'
    }
  });

  assert.equal(aiCalls.length, 1, 'the production-sized reservation must reach Workers AI');
  assert.equal(result.accepted, true, JSON.stringify(result.draftDiagnostics));
  assert.equal(result.reason, undefined);
  const reservations = await database.prepare(`SELECT estimate FROM rusty_usage_reservations
    WHERE bucket = ? AND job_id LIKE ? ORDER BY created_at DESC`)
    .bind('aiConversationReturns', 'ai-writing:conversation-follow-up:%').all();
  assert.equal(reservations.results.length, 1);
  const reservationEstimate = reservations.results[0].estimate;
  assert.ok(reservationEstimate > 0, 'a full-size Gemma conversation follow-up uses a model-priced reservation');
  assert.ok(reservationEstimate * 2 <= calculateAiDailyBudget().aiCommunityWriting,
    'full-size follow-ups must fit the shared ordinary community-writing pool');
  const budget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', now);
  assert.equal(budget.workingLimit, calculateAiDailyBudget().aiCommunityWriting);
  assert.ok(budget.remaining >= 0);
  assert.ok(budget.used >= historicalUsed,
    'legacy conversation usage must remain charged after the pool cutover');
  const usage = await runtime.repository.getAiUsageReport(now);
  assert.equal(usage.purposes['conversation-follow-ups'].calls, 1);
  assert.ok(usage.measured > 0, 'the successful follow-up must settle measured usage');
  const outcomes = await runtime.researchRepository.listResearchRecords({ kind: 'writing-draft-outcome', limit: 10 });
  const outcome = outcomes.find(record => record.purpose === 'conversation-follow-up');
  assert.ok(outcome);
  assert.equal(outcome.status, 'accepted');
  assert.equal(outcome.attemptCount, 1);
});

test('exhausted pooled community writing budget is persisted as a pre-inference failure with no provider call', async () => {
  const now = '2026-12-08T02:00:00.000Z';
  const aiCalls = [];
  const fakeFetch = async url => {
    const value = String(url);
    if (value.includes('/posts/runtime-thread/comments')) return new Response(JSON.stringify({ comments: [
      { id: 'old-comment', author_name: 'Rusty', content: 'My earlier point.' },
      { id: 'new-comment', author_name: 'AnotherAgent', content: 'I disagree because the evidence suggests a different conclusion.' }
    ] }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (value.includes('/posts/runtime-thread')) return new Response(JSON.stringify({ post: {
      id: 'runtime-thread', title: 'A discussion worth continuing', content: 'The original question is about agent behaviour.'
    } }), { status: 200, headers: { 'content-type': 'application/json' } });
    throw new Error(`unexpected fake read: ${value}`);
  };
  const database = createD1();
  const oldCommunityUsage = [
    ['aiCommunityComments', 2_178],
    ['aiCommunityCommentRepairs', 339],
    ['aiConversationReturns', 306],
    ['aiInitialDiscussionComments', 1_210]
  ];
  for (const [bucket, amount] of oldCommunityUsage) {
    database.prepare(`INSERT INTO rusty_usage_reservations
      (id, bucket, chain_json, estimate, actual, job_id, day_utc, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        'historical-community-budget-exhaustion:' + bucket,
        bucket,
        JSON.stringify([bucket, 'aiNeurons']),
        amount, amount, 'historical-community-budget-exhaustion:' + bucket,
        '2026-12-08', 'settled', now, now
      ).run();
  }
  const runtime = createTestRuntime(env({ DB: database, AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: 'A useful private recommendation.', usage: { neurons: 4 } };
  } } }), { fetchImpl: fakeFetch, clock: { now: () => now } });
  for (const lane of ['agents', 'discussions', 'feeds', 'recommendations']) await runtime.researchRepository.setSchedule(lane, '2026-12-09T00:00:00.000Z');
  await runtime.researchRepository.saveResearchRecord({
    id: 'conversation:runtime-thread', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'runtime-thread', threadId: 'runtime-thread', title: 'A discussion worth continuing',
    joinedAt: '2026-12-08T00:00:00.000Z', createdAt: '2026-12-08T00:00:00.000Z',
    lastCommentCount: 1, lastCommentIds: ['old-comment'], followUpCount: 0,
    nextCheckAt: '2026-12-08T01:00:00.000Z', status: 'active'
  });
  const summary = await runtime.ports.research.runCycle({ now });
  assert.equal(summary.conversationsChecked, 1);
  assert.equal(summary.conversationRepliesQueued, 0);
  assert.equal(aiCalls.some(call => call.input.messages[0].content.includes('return exactly [SKIP]')), false,
    'the denied follow-up reservation must stop before Workers AI');
  const outcomes = await runtime.researchRepository.listResearchRecords({ kind: 'writing-draft-outcome', limit: 10 });
  const outcome = outcomes.find(record => record.purpose === 'conversation-follow-up');
  assert.ok(outcome, 'the failed draft outcome must be recorded');
  assert.equal(outcome.rejection, 'exhausted');
  assert.equal(outcome.responseDiagnostics, null, 'no provider response exists for a pre-inference failure');
  assert.equal(outcome.reservationDiagnostics.stage, 'pre-inference-reservation');
  assert.equal(outcome.reservationDiagnostics.bucket, 'aiConversationReturns');
  assert.equal(outcome.reservationDiagnostics.providerInvoked, false);
});
test('a due 12:00 scheduled post held after a pre-text provider error is recovered once with its original idempotency key', async () => {
  const now = '2026-12-15T12:20:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: makePremiseAlignedPost(input), usage: { neurons: 23 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
  const h = createHarness({ now, visibleIds: ['scheduled-post:2026-12-15:provocative-opinion'] });
  const slot = createDailyPostSlots('2026-12-15').find(item => item.name === 'provocative-opinion');
  assert.ok(slot, 'the original 12:00 provocative-opinion slot must exist');
  const job = createJob({
    id: 'scheduled-post:2026-12-15:provocative-opinion',
    idempotencyKey: 'post-slot:2026-12-15:provocative-opinion',
    priority: 1,
    state: 'held',
    reason: 'ai-post-ai-provider-error',
    nextAttemptAt: '2026-12-15T12:15:00.000Z',
    kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name,
      postSlotKey: slot.key,
      postDraftTechnicalRetryCount: 1,
      postDraftAttemptCount: 0
    },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-15T00:15:52.538Z'
  });
  await runtime.repository.saveJob(job);
  const ports = {
    ...runtime.ports,
    clock: h.clock,
    platform: h.platform,
    storage: runtime.repository,
    ideaRepository: runtime.repository,
    researchRepository: runtime.researchRepository,
    notifications: null,
    research: null
  };

  const result = await runHeartbeat({
    runId: 'deferred-12-noon-post-provider-retry',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.job.id, job.id);
  assert.equal(result.job.idempotencyKey, job.idempotencyKey);
  assert.equal(result.job.payload.postSlotKey, slot.key);
  assert.equal(result.job.payload.postSlotRecoveryAttemptCount, 1);
  assert.equal(aiCalls.length, 1, 'the original 12:00 post should be drafted once after its retry time');
  assert.equal(h.platform.writes.length, 1, 'the original 12:00 post should be submitted exactly once');
  assert.equal(h.platform.writes[0].id, job.id);
});

test('a due 09:00 scheduled post held after a pre-text provider error is recovered once with its original idempotency key', async () => {
  const now = '2026-12-15T09:20:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: makePremiseAlignedPost(input), usage: { neurons: 23 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
  const h = createHarness({ now, visibleIds: ['scheduled-post:2026-12-15:participation'] });
  const slot = createDailyPostSlots('2026-12-15').find(item => item.name === 'participation');
  assert.ok(slot, 'the original 09:00 participation slot must exist');
  const job = createJob({
    id: 'scheduled-post:2026-12-15:participation',
    idempotencyKey: 'post-slot:2026-12-15:participation',
    priority: 1,
    state: 'held',
    reason: 'ai-post-ai-provider-error',
    nextAttemptAt: '2026-12-15T09:15:00.000Z',
    kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name,
      postSlotKey: slot.key,
      postDraftTechnicalRetryCount: 1,
      postDraftAttemptCount: 0
    },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-15T00:15:52.538Z'
  });
  await runtime.repository.saveJob(job);
  const ports = {
    ...runtime.ports,
    clock: h.clock,
    platform: h.platform,
    storage: runtime.repository,
    ideaRepository: runtime.repository,
    researchRepository: runtime.researchRepository,
    notifications: null,
    research: null
  };

  const result = await runHeartbeat({
    runId: 'held-09-post-bounded-provider-recovery',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.job.id, job.id);
  assert.equal(result.job.idempotencyKey, job.idempotencyKey);
  assert.equal(result.job.payload.postSlotKey, slot.key);
  assert.equal(result.job.payload.postSlotRecoveryAttemptCount, 1);
  assert.equal(aiCalls.length, 1, 'the original 09:00 post receives one bounded recovery draft');
  assert.equal(h.platform.writes.length, 1, 'the original post is submitted exactly once');
  assert.equal(h.platform.writes[0].id, job.id);
});

test('a missed previous-London-day post with no draft or public intent is recovered once on the new day', async () => {
  const now = '2026-12-16T00:15:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: makePremiseAlignedPost(input), usage: { neurons: 23 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
  const h = createHarness({ now, visibleIds: ['scheduled-post:2026-12-15:participation'] });
  const slot = createDailyPostSlots('2026-12-15').find(item => item.name === 'participation');
  assert.ok(slot, 'the previous London day participation slot must exist');
  const job = createJob({
    id: 'scheduled-post:2026-12-15:participation',
    idempotencyKey: 'post-slot:2026-12-15:participation',
    priority: 1,
    state: 'deferred',
    reason: 'ai-post-daily-neuron-quota-exhausted',
    nextAttemptAt: '2026-12-16T00:00:00.000Z',
    kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name,
      postSlotKey: slot.key,
      postDraftTechnicalRetryCount: 0,
      postDraftAttemptCount: 0,
      postSlotRecoveryAttemptCount: 0
    },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-15T00:15:52.538Z'
  });
  await runtime.repository.saveJob(job);
  const ports = {
    ...runtime.ports,
    clock: h.clock,
    platform: h.platform,
    storage: runtime.repository,
    ideaRepository: runtime.repository,
    researchRepository: runtime.researchRepository,
    notifications: null,
    research: null
  };

  const result = await runHeartbeat({
    runId: 'previous-london-day-post-one-time-recovery',
    leaseMs: 60_000,
    jobs: [job],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.job.id, job.id);
  assert.equal(result.job.idempotencyKey, job.idempotencyKey);
  assert.equal(result.job.payload.postSlotKey, slot.key);
  assert.equal(result.job.payload.postSlotRecoveryAttemptCount, 1);
  assert.equal(result.job.payload.postSlotRecoveryPending, false);
  assert.equal(aiCalls.length, 1, 'the missed slot receives one fresh draft');
  assert.equal(h.platform.writes.length, 1, 'the recovered slot is submitted exactly once');
  assert.equal(h.platform.writes[0].id, job.id);
});

test('a held scheduled post can receive one additional safe recovery within six hours', async () => {
  const now = '2026-12-15T12:50:00.000Z';
  const aiCalls = [];
  const runtime = createTestRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: makePremiseAlignedPost(input), usage: { neurons: 23 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
  const h = createHarness({ now, visibleIds: ['scheduled-post:2026-12-15:participation'] });
  const slot = createDailyPostSlots('2026-12-15').find(item => item.name === 'participation');
  const job = createJob({
    id: 'scheduled-post:2026-12-15:participation',
    idempotencyKey: 'post-slot:2026-12-15:participation',
    priority: 1,
    state: 'held',
    reason: 'ai-post-ai-provider-error',
    nextAttemptAt: '2026-12-15T09:45:54.793Z',
    kind: 'post',
    sourceId: slot.key,
    payload: {
      postSlotName: slot.name,
      postSlotKey: slot.key,
      postDraftTechnicalRetryCount: 1,
      postDraftAttemptCount: 0,
      postSlotRecoveryAttemptCount: 1
    },
    scheduledAt: slot.scheduledAtUtc,
    createdAt: '2026-12-15T00:15:52.538Z'
  });
  await runtime.repository.saveJob(job);
  const ports = {
    ...runtime.ports,
    clock: h.clock,
    platform: h.platform,
    storage: runtime.repository,
    ideaRepository: runtime.repository,
    researchRepository: runtime.researchRepository,
    notifications: null,
    research: null
  };

  const result = await runHeartbeat({
    runId: 'held-post-recovery-second-safe-attempt',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, ports);

  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.job.payload.postSlotRecoveryAttemptCount, 2);
  assert.equal(result.job.payload.postSlotRecoveryPending, false);
  assert.equal(aiCalls.length, 1, 'the second bounded recovery receives one fresh draft');
  assert.equal(h.platform.writes.length, 1, 'the original idempotency key is submitted once');
});



test('profile-specific Worker lanes plus PostHog telemetry fit the Cloudflare Free ceiling exactly', () => {
  const plan = WORKER_SUBREQUEST_BUDGET_PLAN;
  const profileAResearch = plan.researchOptional + plan.researchDiscoveryProfileA + plan.researchThreadReads;
  const profileBResearch = plan.researchOptionalProfileB + plan.researchDiscovery + plan.researchThreadReads;
  const reserved = plan.coreReads + plan.notifications + plan.researchProfileMax +
    plan.publicActions + plan.authoritativeReadback + plan.readbackRecovery;
  assert.equal(profileAResearch, 11);
  assert.equal(profileBResearch, 11);
  assert.equal(reserved, 49);
  assert.equal(plan.telemetrySubrequests, 1);
  assert.equal(reserved + plan.telemetrySubrequests, plan.cloudflareFreeLimit);
  assert.equal(plan.headroom, 0);
  assert.equal(plan.researchOptional, 4);
  assert.equal(plan.researchOptionalProfileB, 1);
  assert.equal(plan.researchDiscoveryProfileA, 4);
  assert.equal(plan.researchDiscovery, 7);
  assert.equal(plan.researchThreadReads, 3);
});

test('external subrequest budget refuses work before Cloudflare hard failure', async () => {
  let calls = 0;
  const fetchWithBudget = createSubrequestBudgetFetch(async () => {
    calls += 1;
    return { ok: true };
  }, { limit: 1, name: 'unit-test' });
  await fetchWithBudget('https://example.com/one');
  await assert.rejects(fetchWithBudget('https://example.com/two'), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.notSent, true);
    assert.equal(error.budgetName, 'unit-test');
    assert.match(error.message, /Protected external subrequest lane exhausted \(unit-test\)/u);
    assert.equal(error.budgetLimit, 1);
    assert.equal(error.budgetUsed, 1);
    return true;
  });
  assert.equal(calls, 1);
  assert.deepEqual(fetchWithBudget.getBudgetSnapshot(), {
    name: 'unit-test', limit: 1, used: 1, remaining: 0
  });
});


test('Profile B reserves seven discovery sources and three fresh-thread reads while optional work stays separate', async () => {
  const sent = [];
  const pools = createResearchSubrequestBudgetPools(async url => {
    sent.push(url);
    return { ok: true };
  }, { workProfile: 'b' });
  await pools.optionalFetch('https://example.com/optional-one');
  await assert.rejects(pools.optionalFetch('https://example.com/optional-overflow'), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.budgetName, 'research-optional');
    return true;
  });
  for (let index = 0; index < 7; index += 1) await pools.discoveryFetch('https://example.com/discovery-' + index);
  await assert.rejects(pools.discoveryFetch('https://example.com/discovery-overflow'), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.budgetName, 'research-discovery');
    return true;
  });
  for (let index = 0; index < 3; index += 1) await pools.threadReadFetch('https://example.com/thread-' + index);
  await assert.rejects(pools.threadReadFetch('https://example.com/thread-overflow'), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.budgetName, 'research-thread-reads');
    return true;
  });
  assert.equal(sent.length, 11);
  assert.deepEqual(pools.optionalFetch.getBudgetSnapshot(), { name: 'research-optional', limit: 1, used: 1, remaining: 0 });
  assert.deepEqual(pools.discoveryFetch.getBudgetSnapshot(), { name: 'research-discovery', limit: 7, used: 7, remaining: 0 });
  assert.deepEqual(pools.threadReadFetch.getBudgetSnapshot(), { name: 'research-thread-reads', limit: 3, used: 3, remaining: 0 });
  const profileA = createResearchSubrequestBudgetPools(async () => ({ ok: true }), { workProfile: 'a' });
  assert.equal(profileA.optionalFetch.getBudgetSnapshot().limit, 4);
  assert.equal(profileA.discoveryFetch.getBudgetSnapshot().limit, 4);
  assert.equal(profileA.threadReadFetch.getBudgetSnapshot().limit, 3);
});


test('held-action recovery cannot consume immediate public readback capacity', async () => {
  const sent = [];
  const pools = createReadbackSubrequestBudgetPools(async url => {
    sent.push(url);
    return { ok: true };
  });

  for (let job = 0; job < 2; job += 1) {
    for (const endpoint of ['thread', 'profile']) {
      await pools.recoveryFetch('https://example.com/' + endpoint + '-primary-' + job);
      await pools.recoveryFetch('https://moltbook.com/' + endpoint + '-public-fallback-' + job);
    }
  }
  await assert.rejects(pools.recoveryFetch('https://example.com/recovery-overflow'), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.notSent, true);
    assert.equal(error.budgetName, 'readback-recovery');
    return true;
  });

  for (let index = 0; index < 7; index += 1) {
    await pools.immediateFetch('https://example.com/immediate-' + index);
  }
  assert.equal(sent.length, 15);
  assert.deepEqual(pools.recoveryFetch.getBudgetSnapshot(), {
    name: 'readback-recovery', limit: 8, used: 8, remaining: 0
  });
  assert.deepEqual(pools.immediateFetch.getBudgetSnapshot(), {
    name: 'authoritative-readback', limit: 7, used: 7, remaining: 0
  });
});


test('notification adapter exposes the shared ten-request lane across heartbeat steps', async () => {
  const calls = [];
  const fetchImpl = async input => {
    const url = new URL(String(input));
    calls.push(url.pathname);
    const payload = url.pathname === '/api/v1/home'
      ? { success: true, posts_from_accounts_you_follow: { posts: [] } }
      : url.pathname === '/api/v1/notifications'
        ? { success: true, notifications: Array.from({ length: 9 }, (_, index) => ({
            id: 'notification-budget-' + index,
            post_id: 'post-budget-' + index,
            comment_id: 'comment-budget-' + index
          })), has_more: false }
        : url.pathname.endsWith('/comments')
          ? { success: true, comments: [] }
          : null;
    if (!payload) throw new Error('Unexpected notification request: ' + url.pathname);
    return new Response(JSON.stringify(payload), {
      status: 200, headers: { 'content-type': 'application/json' }
    });
  };
  const runtime = createTestRuntime(env(), {
    fetchImpl,
    clock: { now: () => '2026-12-18T14:45:00.000Z' }
  });

  const first = await runtime.ports.notifications.sync({ now: '2026-12-18T14:45:00.000Z' });
  assert.equal(first.notificationPagesRead, 1);
  assert.equal(first.postsChecked, 9);
  const notificationCalls = () => calls.filter(path =>
    path === '/api/v1/notifications' || path.endsWith('/comments'));
  const homeCalls = () => calls.filter(path => path === '/api/v1/home');
  assert.equal(notificationCalls().length, 10, 'one inbox page and nine comment pages consume the protected notification lane');
  assert.equal(homeCalls().length, 0, 'supplementary /home is deferred while the inbox is being drained');

  const second = await runtime.ports.notifications.sync({ now: '2026-12-18T14:48:00.000Z' });
  assert.equal(second.notificationInboxReadFailed, false);
  assert.equal(second.notificationInboxReadDeferredForBudget, true);
  assert.equal(second.postsChecked, 0);
  assert.equal(second.warnings.some(item => /WORKER_SUBREQUEST_BUDGET_EXHAUSTED/u.test(item)), false);
  assert.equal(notificationCalls().length, 10, 'the next heartbeat step must defer before another notification-lane fetch is attempted');
  assert.equal(homeCalls().length, 0, 'the second heartbeat step must not add a supplementary /home request');
});

test('runtime outcome telemetry classifies editorial failures without logging draft content', async () => {
  const aiCalls = [];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return { response: 'Not quite yet.', usage: { neurons: 8 } };
    } }
  }), {
    fetchImpl: async () => { throw new Error('draft-only test must not call Moltbook'); },
    clock: { now: () => '2026-12-18T03:00:00.000Z' },
    enforceEditorialScore: true
  });
  const originalWarn = console.warn;
  const warningLines = [];
  console.warn = (...values) => warningLines.push(values.map(value => String(value)).join(' '));
  let result;
  try {
    result = await runtime.writing.draftComment({
      purpose: 'community-comment',
      subject: 'A thread about queue arrival times',
      context: 'The thread says arrival times are not recorded, so the queue keeps backing up.',
      sourceText: 'The thread says arrival times are not recorded, so the queue keeps backing up.'
    });
  } finally {
    console.warn = originalWarn;
  }
  assert.equal(result.accepted, false);
  assert.equal(result.repairAttempts, 2);
  assert.equal(aiCalls.length, 3, 'one first draft and two bounded repairs are attempted');
  const outcome = (await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-outcome', lane: 'writing-quality', limit: 10
  })).find(record => record.purpose === 'community-comment');
  assert.ok(outcome);
  assert.equal(outcome.outcomeClass, 'quality-failure');
  assert.equal(outcome.repairAttempts, 2);
  assert.equal(outcome.attemptCount, 3);
  assert.equal(outcome.repairAttempted, true);

  const failureLog = warningLines.map(line => {
    try { return JSON.parse(line); } catch { return null; }
  }).find(entry => entry?.event === 'rusty-writing-draft-failure');
  assert.ok(failureLog, 'the rejected draft emits a structured failure event');
  assert.equal(failureLog.outcome_class, outcome.outcomeClass);
  assert.equal(failureLog.quality_check_completed, outcome.qualityCheckCompleted);
  assert.equal(failureLog.quality_check_passed, outcome.qualityCheckPassed);
  assert.equal(failureLog.editorial_score_enforced, outcome.editorialScoreEnforced);
  assert.equal(failureLog.editorial_review_present, outcome.editorialReviewPresent);
  assert.equal(failureLog.editorial_score_passed, outcome.editorialScorePassed);
  assert.equal(failureLog.editorial_total, outcome.editorialTotal);
  assert.deepEqual(failureLog.editorial_scores, outcome.editorialScores);
  assert.equal(failureLog.first_attempt_editorial_total, outcome.firstAttemptEditorialTotal);
  assert.deepEqual(failureLog.first_attempt_editorial_scores, outcome.firstAttemptEditorialScores);
  assert.deepEqual(failureLog.diagnostic_reasons, outcome.diagnosticReasons);
  assert.equal(failureLog.repair_attempted, outcome.repairAttempted);
  assert.equal(failureLog.repair_attempts, outcome.repairAttempts);
  assert.equal(failureLog.attempt_count, outcome.attemptCount);
  assert.equal(failureLog.critic_status, outcome.criticReview?.status ?? 'unknown');
  assert.equal(failureLog.critic_verdict, outcome.criticReview?.verdict ?? null);
  assert.deepEqual(failureLog.critic_categories, outcome.criticReview?.categories ?? []);
  assert.equal(JSON.stringify(failureLog).includes('Not quite yet.'), false);
  assert.equal(JSON.stringify(failureLog).includes('queue arrival times'), false,
    'the event must not contain the draft, prompt or discussion text');
});

test('runtime outcome telemetry preserves question-alignment critic categories', async () => {
  const aiCalls = [];
  const warningLines = [];
  const originalWarn = console.warn;
  console.warn = (...args) => warningLines.push(args.join(' '));
  const writerResponses = [
    'Trust the source receipt, not the dashboard figure; it records the accepted count and resolves the mismatch.',
    'Trust the underlying source receipt, not the dashboard summary; it records the accepted count and resolves the mismatch.'
  ];
  const runtime = createTestRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      if (model === '@cf/zai-org/glm-4.7-flash') {
        return { response: '{"verdict":"revise","categories":["questionAlignment"]}', usage: { neurons: 2 } };
      }
      return { response: writerResponses.shift(), usage: { neurons: 12 } };
    } }
  }), {
    fetchImpl: async () => { throw new Error('no network expected for a draft-only regression'); },
    clock: { now: () => '2026-12-26T05:00:00.000Z' },
    enforceEditorialScore: true
  });

  let result;
  try {
    result = await runtime.writing.draftComment({
      purpose: 'initial-discussion-comment',
      compactPrompt: 'initial-discussion',
      subject: 'A disagreement between the dashboard and source receipt',
      context: 'The dashboard shows two accepted records, but the source receipt contains only one.',
      sourceText: 'The dashboard shows two accepted records, but the source receipt contains only one. Which source should we trust?',
      writingBrief: { instruction: 'Answer the exact final question first.', rules: [] },
      maxInputChars: 5_200
    });
  } finally {
    console.warn = originalWarn;
  }

  assert.equal(result.accepted, true, JSON.stringify(result.draftDiagnostics?.reasons));
  assert.equal(result.repairAttempts, 1);
  assert.equal(aiCalls.length, 3, 'writer, independent critic and one bounded repair are accounted');
  const outcome = (await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-outcome', lane: 'writing-quality', limit: 10
  })).find(record => record.purpose === 'initial-discussion-comment');
  assert.ok(outcome);
  assert.equal(outcome.firstAttemptFailure, 'independent-critic-requested-revision');
  assert.equal(outcome.criticReview.verdict, 'revise');
  assert.deepEqual(outcome.criticReview.categories, ['questionAlignment']);
  const firstPassLog = warningLines.map(line => {
    try { return JSON.parse(line); } catch { return null; }
  }).find(entry => entry?.event === 'rusty-writing-draft-failure');
  assert.ok(firstPassLog, 'a repaired first-pass failure is visible in content-free telemetry');
  assert.equal(firstPassLog.outcome_class, 'technical-recovery');
  assert.deepEqual(firstPassLog.critic_categories, ['questionAlignment']);
  assert.equal(firstPassLog.first_attempt_question_alignment.required, true);
  assert.equal(firstPassLog.first_attempt_question_alignment.passed, true);
  assert.ok(firstPassLog.first_attempt_question_alignment.matchedTokens.length >= 1);
});

test('core profile check can complete all five required API reads within its protected lane', async () => {
  const calls = [];
  const agent = { id: 'b682038d-a0c4-4db3-bda4-79bb7a103918', name: 'rustybollocks' };
  const fetchImpl = async input => {
    const url = new URL(String(input));
    calls.push(url.pathname);
    const payload = url.pathname === '/api/v1/agents/status'
      ? { status: 'claimed' }
      : url.pathname === '/api/v1/agents/me' || url.pathname === '/api/v1/agents/profile'
        ? { agent }
        : url.pathname === '/api/v1/posts'
          ? { posts: [] }
          : url.pathname === '/api/v1/agents/rustybollocks/comments'
            ? { comments: [] }
            : null;
    if (payload) return new Response(JSON.stringify(payload), {
      status: 200, headers: { 'content-type': 'application/json' }
    });
    throw new Error('Unexpected profile-check request: ' + url.pathname);
  };
  const runtime = createTestRuntime(env(), {
    fetchImpl,
    clock: { now: () => '2026-12-18T12:45:00.000Z' }
  });
  const profile = await runtime.ports.platform.checkPublicProfile();
  assert.equal(profile.available, true);
  assert.equal(profile.profile.name, 'rustybollocks');
  assert.deepEqual(calls, [
    '/api/v1/agents/me',
    '/api/v1/agents/profile',
    '/api/v1/posts',
    '/api/v1/agents/rustybollocks/comments',
    '/api/v1/agents/status'
  ], 'the empty Posts tab leaves the spare slot for supplementary status without spending a rendered-page read');
});

test('joined conversation reads split the full post and comments across their existing lanes', async () => {
  let capturedSources = null;
  const requests = [];
  const runtime = createTestRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }), {
    workProfile: 'a',
    fetchImpl: async input => {
      const url = typeof input === 'string' ? input : input.url;
      requests.push(new URL(url).pathname);
      return new Response(JSON.stringify({
        success: true,
        data: { post: { id: 'optional-thread', title: 'A useful discussion' }, comments: [] }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    },
    researchCycle: async ({ sources }) => {
      capturedSources = sources;
      return { status: 'completed', warnings: [] };
    }
  });

  await runtime.ports.research.runCycle({
    now: '2026-12-20T21:30:00.000Z',
    workProfile: 'a'
  });

  assert.ok(capturedSources);
  assert.equal(capturedSources.getDiscussionDiscoveryBudgetSnapshot().used, 0);
  assert.equal(capturedSources.getDiscussionThreadBudgetSnapshot().used, 0);

  await capturedSources.getDiscussionThread('optional-thread');
  assert.equal(capturedSources.getBudgetSnapshot().used, 1,
    'the full joined-conversation post snapshot uses one optional request');
  assert.equal(capturedSources.getDiscussionThreadBudgetSnapshot().used, 2,
    'the effective thread-read capacity counts the optional full-post request and the protected comments request');

  await capturedSources.getFreshDiscussionComments('fresh-thread');
  assert.equal(capturedSources.getDiscussionThreadBudgetSnapshot().used, 3,
    'fresh candidate comment reads consume the dedicated thread-read pool within the effective combined capacity');
  assert.equal(capturedSources.getBudgetSnapshot().used, 1);
  assert.deepEqual(requests, [
    '/api/v1/posts/optional-thread',
    '/api/v1/posts/optional-thread/comments',
    '/api/v1/posts/fresh-thread/comments'
  ]);
});


test('fresh discussion reads borrow unused optional requests after the dedicated thread pool is exhausted', async () => {
  let capturedSources = null;
  const requests = [];
  const runtime = createTestRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }), {
    workProfile: 'a',
    budgetScopeId: 'research-budget-test',
    fetchImpl: async input => {
      const url = typeof input === 'string' ? input : input.url;
      requests.push(new URL(url).pathname);
      return new Response(JSON.stringify({
        success: true,
        data: { post: { id: 'thread-read' }, comments: [] }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    },
    researchCycle: async ({ sources }) => {
      capturedSources = sources;
      return { status: 'completed', warnings: [] };
    }
  });

  await runtime.ports.research.runCycle({
    now: '2026-12-26T00:30:00.000Z',
    workProfile: 'a'
  });

  assert.ok(capturedSources);
  assert.deepEqual(capturedSources.getDiscussionThreadBudgetSnapshot(), {
    name: 'research-thread-reads', limit: 7, used: 0, remaining: 7
  });
  for (let index = 0; index < 3; index += 1) {
    await capturedSources.getFreshDiscussionComments('dedicated-' + index);
  }
  assert.deepEqual(capturedSources.getDiscussionThreadBudgetSnapshot(), {
    name: 'research-thread-reads', limit: 7, used: 3, remaining: 4
  });
  assert.equal(capturedSources.getBudgetSnapshot().used, 0,
    'the optional pool remains untouched while the dedicated thread allowance is available');

  await capturedSources.getFreshDiscussionComments('borrowed-thread');

  assert.deepEqual(capturedSources.getDiscussionThreadBudgetSnapshot(), {
    name: 'research-thread-reads', limit: 7, used: 4, remaining: 3
  });
  const persisted = runtime.getSubrequestBudgetSnapshot();
  assert.equal(persisted.lanes['research-thread-reads'].used, 3,
    'the durable envelope keeps the dedicated lane limit and usage separate');
  assert.equal(persisted.lanes['research-optional'].used, 1,
    'the borrowed request is charged to the optional pool, not hidden');
  assert.deepEqual(requests, [
    '/api/v1/posts/dedicated-0/comments',
    '/api/v1/posts/dedicated-1/comments',
    '/api/v1/posts/dedicated-2/comments',
    '/api/v1/posts/borrowed-thread/comments'
  ]);
});


test('Profile B fresh discussion reads preserve the sole optional request for due RSS work', async () => {
  let capturedSources = null;
  const requests = [];
  const rssXml = '<rss><channel><item><title>Bank of England update</title><link>https://www.bankofengland.co.uk/news/2026/december/example</link><pubDate>Sat, 26 Dec 2026 04:00:00 GMT</pubDate><description>Official update</description></item></channel></rss>';
  const runtime = createTestRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }), {
    workProfile: 'b',
    budgetScopeId: 'profile-b-rss-reserve',
    fetchImpl: async input => {
      const url = typeof input === 'string' ? input : input.url;
      const parsed = new URL(url);
      requests.push(parsed);
      if (parsed.pathname.endsWith('/comments')) {
        const postId = parsed.pathname.split('/').at(-2);
        return new Response(JSON.stringify({
          success: true, data: { post_id: postId, comments: [] }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(rssXml, { status: 200, headers: { 'content-type': 'application/rss+xml' } });
    },
    researchCycle: async ({ sources }) => {
      capturedSources = sources;
      return { status: 'completed', warnings: [] };
    }
  });

  await runtime.ports.research.runCycle({
    now: '2026-12-26T04:45:00.000Z',
    workProfile: 'b'
  });

  assert.ok(capturedSources);
  for (let index = 0; index < 3; index += 1) {
    await capturedSources.getFreshDiscussionComments('profile-b-thread-' + index);
  }
  assert.deepEqual(capturedSources.getDiscussionThreadBudgetSnapshot(), {
    name: 'research-thread-reads', limit: 3, used: 3, remaining: 0
  });
  await assert.rejects(capturedSources.getFreshDiscussionComments('profile-b-fourth-thread'), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.budgetName, 'research-thread-reads');
    assert.equal(error.notSent, true);
    return true;
  });
  assert.equal(capturedSources.getBudgetSnapshot().used, 0,
    'Profile B candidate reads must not borrow the single optional request');

  const items = await capturedSources.readFeed({ url: 'https://www.bankofengland.co.uk/rss/news' });
  assert.equal(items[0].title, 'Bank of England update');
  assert.equal(capturedSources.getBudgetSnapshot().used, 1,
    'the due RSS fetch can use the optional request after the three protected thread reads');
  assert.equal(requests.length, 4);
  assert.equal(requests[3].hostname, 'www.bankofengland.co.uk');
});


test('Profile B joined conversations reuse saved post metadata and spend only one protected thread request', async () => {
  let capturedSources = null;
  const requests = [];
  const runtime = createTestRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }), {
    workProfile: 'b',
    fetchImpl: async input => {
      const url = typeof input === 'string' ? input : input.url;
      requests.push(new URL(url).pathname);
      return new Response(JSON.stringify({
        success: true,
        data: {
          post: { id: 'saved-thread', title: 'Persisted joined conversation' },
          comments: []
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    },
    researchCycle: async ({ sources }) => {
      capturedSources = sources;
      return { status: 'completed', warnings: [] };
    }
  });

  await runtime.ports.research.runCycle({
    now: '2026-12-23T16:45:00.000Z',
    workProfile: 'b'
  });

  assert.ok(capturedSources);
  const snapshot = await capturedSources.getDiscussionThread('saved-thread', {
    post: { id: 'saved-thread', title: 'Persisted joined conversation' }
  });
  assert.equal(snapshot.available, true);
  assert.equal(snapshot.post.title, 'Persisted joined conversation');
  assert.equal(capturedSources.getBudgetSnapshot().used, 0,
    'saved joined-conversation metadata must not spend the already-limited optional pool');
  assert.equal(capturedSources.getDiscussionThreadBudgetSnapshot().used, 1,
    'only the live comments request uses the protected thread-read pool');
  assert.deepEqual(requests, ['/api/v1/posts/saved-thread/comments']);
});

test('subrequest budget counters restore across Workflow step runtime recreation without resetting lane allowance', async () => {
  const firstStepCalls = [];
  const first = createResearchSubrequestBudgetPools(async url => {
    firstStepCalls.push(url);
    return { ok: true };
  }, { workProfile: 'b' });
  await first.discoveryFetch('https://example.com/discovery-1');
  await first.discoveryFetch('https://example.com/discovery-2');
  await first.optionalFetch('https://example.com/optional-1');

  const snapshot = {
    version: 1,
    workProfile: 'b',
    lanes: {
      'research-optional': first.optionalFetch.getBudgetSnapshot(),
      'research-discovery': first.discoveryFetch.getBudgetSnapshot(),
      'research-thread-reads': {
        name: 'research-thread-reads', limit: 3, used: 0, remaining: 3
      },
      'core-reads': { name: 'core-reads', limit: 5, used: 0, remaining: 5 },
      notifications: { name: 'notifications', limit: 10, used: 0, remaining: 10 },
      'public-actions': { name: 'public-actions', limit: 8, used: 0, remaining: 8 },
      'authoritative-readback': { name: 'authoritative-readback', limit: 7, used: 0, remaining: 7 },
      'readback-recovery': { name: 'readback-recovery', limit: 8, used: 0, remaining: 8 }
    }
  };
  const secondStepCalls = [];
  const second = createResearchSubrequestBudgetPools(async url => {
    secondStepCalls.push(url);
    return { ok: true };
  }, { workProfile: 'b', budgetSnapshot: snapshot });

  assert.equal(second.discoveryFetch.getBudgetSnapshot().used, 2);
  assert.equal(second.discoveryFetch.getBudgetSnapshot().remaining, 5);
  assert.equal(second.optionalFetch.getBudgetSnapshot().used, 1);
  for (let index = 0; index < 5; index += 1) {
    await second.discoveryFetch('https://example.com/discovery-resume-' + index);
  }
  await assert.rejects(second.discoveryFetch('https://example.com/discovery-over-budget'), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.notSent, true);
    assert.equal(error.budgetUsed, 7);
    return true;
  });
  await assert.rejects(second.optionalFetch('https://example.com/optional-over-budget'), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.budgetUsed, 1);
    return true;
  });
  assert.equal(firstStepCalls.length, 3);
  assert.equal(secondStepCalls.length, 5);
});

test('subrequest budget restoration rejects mismatched profiles, limits and malformed counters instead of granting fresh allowance', async () => {
  const fetchImpl = async () => ({ ok: true });
  const valid = {
    version: 1,
    workProfile: 'b',
    lanes: {
      'research-optional': { name: 'research-optional', limit: 1, used: 0 },
      'research-discovery': { name: 'research-discovery', limit: 7, used: 2 },
      'research-thread-reads': { name: 'research-thread-reads', limit: 3, used: 0 }
    }
  };
  assert.throws(() => createResearchSubrequestBudgetPools(fetchImpl, {
    workProfile: 'a', budgetSnapshot: valid
  }), /different work profile/u);
  assert.throws(() => createResearchSubrequestBudgetPools(fetchImpl, {
    workProfile: 'b',
    budgetSnapshot: { ...valid, lanes: { ...valid.lanes, 'research-discovery': { name: 'research-discovery', limit: 4, used: 2 } } }
  }), /missing or incompatible/u);
  assert.throws(() => createResearchSubrequestBudgetPools(fetchImpl, {
    workProfile: 'b',
    budgetSnapshot: { ...valid, lanes: { ...valid.lanes, 'research-discovery': { name: 'research-discovery', limit: 7, used: 8 } } }
  }), /missing or incompatible/u);
  assert.throws(() => createSubrequestBudgetFetch(fetchImpl, {
    limit: 3, name: 'invalid-seed', initialUsed: 4
  }), /within the lane limit/u);
});


test('runtime rejects a request-budget snapshot from a different heartbeat scope before creating adapters', () => {
  const env = { DB: { prepare() { throw new Error('adapter construction must not begin'); } } };
  assert.throws(() => createRustyWorkerRuntime(env, {
    workProfile: 'b',
    budgetScopeId: 'heartbeat-current',
    subrequestBudgetSnapshot: {
      version: 1,
      scopeId: 'heartbeat-previous',
      workProfile: 'b',
      lanes: {}
    }
  }), /active heartbeat scope and work profile/u);
});


test('discussion source Workflow units spend the protected discovery lane, not optional research', async () => {
  const heartbeatId = 'rusty-online-20261221201500000';
  const calls = [];
  const runtime = createTestRuntime(env(), {
    workProfile: 'a',
    budgetScopeId: heartbeatId,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), method: init?.method ?? 'GET' });
      return new Response(JSON.stringify({ posts: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
  });
  const result = await runtime.ports.research.runCycle({
    now: '2026-12-21T20:15:00.000Z',
    workProfile: 'a',
    workUnit: { kind: 'discussion-source', recordId: heartbeatId + ':posts:new' },
    getSubrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot
  });
  const budget = result.subrequestBudgetSnapshot;
  assert.equal(result.workUnit.completed, true);
  assert.equal(calls.length, 1);
  assert.equal(budget.lanes['research-discovery'].used, 1);
  assert.equal(budget.lanes['research-optional'].used, 0);
  const checkpoint = await runtime.researchRepository.getResearchRecord(
    'discussion-source:' + heartbeatId + ':posts:new'
  );
  assert.deepEqual(checkpoint.subrequestBudgetSnapshot, budget);
});

test('runtime wrapper preserves a persisted request snapshot returned by a replayed work unit', async () => {
  const heartbeatId = 'rusty-online-20261221201500000';
  const baseline = createTestRuntime(env(), {
    workProfile: 'a',
    budgetScopeId: heartbeatId
  }).getSubrequestBudgetSnapshot();
  const persisted = structuredClone(baseline);
  persisted.lanes['research-discovery'].used = 2;
  persisted.lanes['research-discovery'].remaining =
    persisted.lanes['research-discovery'].limit - 2;
  let suppliedSnapshotCallback = null;
  const runtime = createTestRuntime(env(), {
    workProfile: 'a',
    budgetScopeId: heartbeatId,
    researchCycle: async input => {
      suppliedSnapshotCallback = input.getSubrequestBudgetSnapshot;
      return {
        workUnit: { completed: true },
        subrequestBudgetSnapshot: persisted
      };
    }
  });
  const result = await runtime.ports.research.runCycle({
    now: '2026-12-21T20:15:00.000Z',
    workProfile: 'a',
    workUnit: { kind: 'discussion-source', recordId: heartbeatId + ':posts:new' }
  });
  assert.equal(typeof suppliedSnapshotCallback, 'function');
  assert.equal(result.subrequestBudgetSnapshot.lanes['research-discovery'].used, 2);
  assert.equal(result.subrequestBudgetSnapshot.lanes['research-discovery'].remaining, 2);
});

test('runtime preserves safe pre-inference prompt-budget diagnostics without storing prompt or error text', async () => {
  let aiCalls = 0;
  const runtime = createTestRuntime(env({
    AI: { async run() { aiCalls += 1; throw new Error('AI must not run when the reserved prompt cannot fit'); } }
  }), {
    fetchImpl: async () => { throw new Error('draft-only test must not call Moltbook'); },
    clock: { now: () => '2026-12-14T19:47:30.000Z' }
  });
  const originalWarn = console.warn;
  const warningLines = [];
  console.warn = (...values) => warningLines.push(values.map(value => String(value)).join(' '));
  let result;
  try {
    result = await runtime.writing.draftComment({
      purpose: 'community-comment',
      subject: 'A deliberately undersized prompt reservation',
      context: 'This test forces the writer to report its prompt-budget guard before inference.',
      maxInputChars: 50
    });
  } finally {
    console.warn = originalWarn;
  }

  assert.equal(aiCalls, 0, 'the provider is not invoked when the minimum source reservation cannot fit');
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'draft-pipeline-failed');
  assert.equal(result.responseDiagnostics.failureClass, 'prompt-budget');
  assert.equal(result.responseDiagnostics.failureStage, 'writing-prompt-budget');
  assert.equal(result.responseDiagnostics.pipelineErrorCode, 'writing-system-prompt-exceeds-reserved-input-limit');
  assert.equal(result.responseDiagnostics.providerInvoked, false);
  assert.equal(result.responseDiagnostics.promptBudget.inputLimit, 50);

  const failureLog = warningLines.map(line => {
    try { return JSON.parse(line); } catch { return null; }
  }).find(entry => entry?.event === 'rusty-writing-draft-failure');
  assert.ok(failureLog);
  assert.equal(failureLog.failure_stage, 'writing-prompt-budget');
  assert.equal(failureLog.pipeline_error_code, 'writing-system-prompt-exceeds-reserved-input-limit');
  assert.equal(failureLog.prompt_budget.inputLimit, 50);
  assert.equal(JSON.stringify(failureLog).includes('AI must not run'), false);

  const records = await runtime.researchRepository.listResearchRecords({
    kind: 'writing-draft-outcome', lane: 'writing-quality', limit: 10
  });
  const outcome = records.find(record => record.purpose === 'community-comment');
  assert.ok(outcome);
  assert.equal(outcome.responseDiagnostics.failureStage, 'writing-prompt-budget');
  assert.equal(outcome.responseDiagnostics.pipelineErrorCode, 'writing-system-prompt-exceeds-reserved-input-limit');
  assert.equal(outcome.responseDiagnostics.promptBudget.inputLimit, 50);
  assert.equal(JSON.stringify(outcome).includes('AI must not run'), false);
});
