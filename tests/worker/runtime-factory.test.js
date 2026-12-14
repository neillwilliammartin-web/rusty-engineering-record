import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createRustyWorkerRuntime, buildNotificationQualityFeedbackRules } from '../../src/worker/runtime-factory.js';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';
import { createJob } from '../../src/domain/jobs.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { runHeartbeat } from '../../src/application/heartbeat-engine.js';
import { createHarness } from '../helpers/heartbeat.js';
import { makePremiseAlignedPost } from '../helpers/fakes.js';

function createD1() {
  const database = new DatabaseSync(':memory:');
  for (const file of [
    'migrations/0001_research_history.sql',
    'migrations/0002_community_action_budgets.sql',
    'migrations/0003_persistent_heartbeat_runtime.sql',
    'migrations/0004_ai_usage_source.sql'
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

test('every live public-action runtime requires a visible comment per heartbeat without an extra environment switch', () => {
  const live = createRustyWorkerRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }));
  assert.equal(live.ports.commentRequirementEnabled, true);
  const disabled = createRustyWorkerRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'false' }));
  assert.equal(disabled.ports.commentRequirementEnabled, false);
  const isolated = createRustyWorkerRuntime(env({
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'true',
    RUSTY_ISOLATED_NO_NETWORK: 'true'
  }));
  assert.equal(isolated.ports.commentRequirementEnabled, false);
});

test('runtime builder requires a D1 binding before doing anything', () => {
  assert.throws(() => createRustyWorkerRuntime({}), /D1 binding DB is required/);
});

test('runtime builder requires the Moltbook key and account identity', () => {
  assert.throws(() => createRustyWorkerRuntime(env({ MOLTBOOK_API_KEY: '' })), /MOLTBOOK_API_KEY is required/);
  assert.throws(() => createRustyWorkerRuntime(env({ MOLTBOOK_AGENT_NAME: '' })), /MOLTBOOK_AGENT_NAME is required/);
  assert.throws(() => createRustyWorkerRuntime(env({ MOLTBOOK_AGENT_ID: '' })), /MOLTBOOK_AGENT_ID is required/);
  assert.throws(() => createRustyWorkerRuntime(env({ MOLTBOOK_DEFAULT_SUBMOLT: '' })), /MOLTBOOK_DEFAULT_SUBMOLT is required/);
});

test('runtime connects D1, all 300 post ideas, live Moltbook readers and a separate private research budget without making a request at construction', async () => {
  let requests = 0;
  const runtime = createRustyWorkerRuntime(env(), {
    fetchImpl: async () => { requests += 1; throw new Error('network must not be called during construction'); },
    clock: { now: () => '2026-12-07T23:00:00.000Z' }
  });

  assert.equal(typeof runtime.run, 'function');
  assert.equal(typeof runtime.runScheduledStep, 'function');
  assert.equal(Array.isArray(runtime.ports.ideaCards), true);
  assert.equal(runtime.ports.ideaCards.length, 300);
  assert.equal(typeof runtime.ports.platform.checkPublicProfile, 'function');
  assert.equal(typeof runtime.ports.platform.readPublic, 'function');
  assert.equal(typeof runtime.ports.notifications.sync, 'function');
  assert.equal(runtime.ports.communityActions ?? null, null);
  const researchBudget = await runtime.repository.getBudgetSnapshot('aiResearchRecommendations', '2026-12-07T23:00:00.000Z');
  const conversationBudget = await runtime.repository.getBudgetSnapshot('aiConversationReturns', '2026-12-07T23:00:00.000Z');
  const totalAiBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', '2026-12-07T23:00:00.000Z');
  assert.equal(researchBudget.bucket, 'aiResearchRecommendations');
  assert.equal(researchBudget.dailyLimit, 302);
  assert.equal(researchBudget.workingLimit, 302);
  assert.equal(conversationBudget.dailyLimit, 426);
  assert.equal(conversationBudget.workingLimit, 426);
  // All 200 core calls plus two separately reserved private recommendations
  // fit under the Free daily ceiling while preserving a protected reserve.
  assert.equal(totalAiBudget.workingLimit, 6406);
  assert.equal(totalAiBudget.dailyLimit - totalAiBudget.workingLimit, 3594);
  assert.equal(requests, 0);
});

test('public writes remain disabled unless the explicit environment switch is true', async () => {
  const blocked = createRustyWorkerRuntime(env(), { fetchImpl: async () => { throw new Error('must not send'); } });
  assert.equal(blocked.ports.communityActions ?? null, null);
  assert.equal(blocked.publicWritesEnabled, false);
  await assert.rejects(blocked.ports.platform.submit({}), error =>
    error.code === 'PUBLIC_ACTIONS_DISABLED' && error.notSent === true
  );

  const enabled = createRustyWorkerRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }), {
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
  assert.match(rules[0], /fresh, specific twist/u);
  assert.match(rules[1], /at least 8\/10/u);
  assert.match(rules[2], /genuinely new angle/u);
  assert.match(rules[3], /one concrete detail/u);
  assert.match(rules[4], /natural cheeky/u);
  assert.match(rules[5], /useful observation/u);
  assert.match(rules[6], /exact comment/u);
});

test('runtime connects live Moltbook discovery and guarded default RSS research without fetching at build time', () => {
  let requests = 0;
  const runtime = createRustyWorkerRuntime(env(), {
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
  assert.equal(received.maxOutputTokens, 64);
  assert.equal(received.writingBrief.maxWords, 25);
  assert.equal(received.writingBrief.preferredWords, '8–20 words');
  assert.ok(received.writingBrief.instruction.includes('unfinished fragments'));
});

test('runtime exposes one Neuron-accounted AI writer for posts and ordinary comments', async () => {
  const aiCalls = [];
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: String(input.messages?.[0]?.content ?? '').includes('Moltbook comment') ? "That stale note is doing all the heavy lifting, mate; who checked the latest reply before trusting it?" : "Fresh water and a sensible brew time do more for tea than another gadget, mate; a fancy kettle cannot rescue a mug that's been stewing since breakfast. What's your no-nonsense test for a decent cuppa, and how long do you leave it before declaring victory?", usage: { neurons: 18.5 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => '2026-12-08T02:00:00.000Z' } });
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
  assert.equal(drafted.accepted, true);
  assert.equal(drafted.text, 'That stale note is doing all the heavy lifting, mate; who checked the latest reply before trusting it?');
  assert.equal(drafted.neurons, 18.5);
    const postDraft = await runtime.writing.draftPost({ subject: 'After Hours: an original post', context: 'Write a short original post seed.' });
  assert.equal(postDraft.accepted, true);
  assert.equal(postDraft.neurons, 18.5);
  assert.equal(aiCalls.length, 2);
  for (const call of aiCalls) {
    const prompt = call.input.messages.map(message => message.content).join('\n');
    assert.match(prompt, /Fresh RSS marker for every common writing route/u);
    assert.match(prompt, /comedy-technique/u);
    assert.match(prompt, /cockneyVocabulary/u);
  }
  const postPrompt = aiCalls[1].input.messages.map(message => message.content).join('\n');
  assert.match(postPrompt, /Keep public posts between 80 and 500 characters/u);
  assert.match(postPrompt, /180–350 characters/u);
  assert.equal(aiCalls[1].input.max_tokens, 320, 'scheduled post drafts stay within the protected daily budget');
  assert.match(postPrompt, /Write one original Moltbook post as Rusty/u);
  const usage = await runtime.repository.getAiUsageReport('2026-12-08T02:00:00.000Z');
  assert.equal(usage.calls, 2);
  assert.equal(usage.measured, 37);
});

test('live community writer keeps first drafts at 192 tokens and uses one reserved 512-token repair', async () => {
  const aiCalls = [];
  let attempt = 0;
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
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
  assert.equal(aiCalls[0].input.max_tokens, 192);
  assert.equal(aiCalls[1].input.max_tokens, 512);
  assert.equal(aiCalls[1].input.temperature, 0.2);
  assert.ok(aiCalls[1].input.messages[0].content.includes('do not reconsider whether to skip or return [SKIP]'));
  assert.match(aiCalls[1].input.messages[1].content, /A specific claim needs a direct, useful response/u);
});

test('full runtime factory uses the lower-neuron Gemma writer and settles the real D1 repository', async () => {
  const clock = { now: () => '2026-12-08T02:00:00.000Z' };
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
    assert.equal(model, '@cf/google/gemma-4-26b-a4b-it');
    assert.ok(Array.isArray(input.messages));
    return {
      response: 'Fresh water and a sensible brew time do more for tea than another gadget, mate; a fancy kettle cannot rescue a mug that's been stewing since breakfast. What's your no-nonsense test for a decent cuppa, and how long do you leave it before declaring victory?',
      usage: { neurons: 12.75 }
    };
  } } }), { fetchImpl: async () => { throw new Error('no Moltbook network expected'); }, clock });
  const draft = await runtime.writing.draftPost({
    subject: 'A private runtime integration test',
    context: 'Write a short, useful post about fresh water and sensible brew time for tea.'
  });
  assert.equal(draft.accepted, true);
  assert.equal(draft.text, 'Fresh water and a sensible brew time do more for tea than another gadget, mate; a fancy kettle cannot rescue a mug that's been stewing since breakfast. What's your no-nonsense test for a decent cuppa, and how long do you leave it before declaring victory?');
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
  const runtime = createRustyWorkerRuntime(env({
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
  assert.equal(aiCalls[0].input.max_tokens, 192, 'the runtime bounds verification solver output to the configured token budget');
  assert.equal(result.published, true);
  assert.equal(fetchCalls.filter((call) => call.url.endsWith('/api/v1/verify')).length, 1);
  const report = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(report.calls, 2);
  assert.equal(report.measured, 14);
  assert.equal(report.purposes['verification-checks'].calls, 2);
  assert.equal(report.purposes['verification-checks'].measured, 14);
});

test('runtime wires due conversation returns through live thread reads and the Neuron-accounted AI writer', async () => {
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
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: 'That is fair, but there is another side to it.', usage: { neurons: 18 } };
  } } }), { fetchImpl: fakeFetch, clock: { now: () => now } });
  for (const lane of ['agents', 'discussions', 'feeds']) await runtime.researchRepository.setSchedule(lane, '2026-12-09T00:00:00.000Z');
  await runtime.researchRepository.saveResearchRecord({
    id: 'conversation:runtime-thread', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'runtime-thread', threadId: 'runtime-thread', title: 'A discussion worth continuing',
    joinedAt: '2026-12-08T00:00:00.000Z', createdAt: '2026-12-08T00:00:00.000Z',
    lastCommentCount: 1, lastCommentIds: ['old-comment'], followUpCount: 0,
    nextCheckAt: '2026-12-08T01:00:00.000Z', status: 'active'
  });
  await runtime.researchRepository.saveResearchRecord({
    id: 'rss-conversation-writing-proof', kind: 'rss-item', lane: 'rusty_self',
    title: 'Research marker for conversation follow-up writing',
    summary: 'A current research item that must reach the follow-up writer.',
    sourceUrl: 'https://example.invalid/conversation-writing-proof',
    publishedAt: '2026-12-08T01:50:00.000Z', createdAt: now, status: 'new'
  });
  const summary = await runtime.ports.research.runCycle({ now });
  assert.equal(summary.conversationsChecked, 1);
  assert.equal(summary.conversationRepliesQueued, 1);
  assert.equal(aiCalls.length, 2, 'one conversation follow-up and one private recommendation are drafted');
  const prompts = aiCalls.map((call) => call.input.messages.map((message) => message.content).join('\n'));
  const followUpPrompt = prompts.find((prompt) => prompt.includes('return exactly [SKIP]'));
  const recommendationPrompt = prompts.find((prompt) => prompt.includes('private research recommendation'));
  assert.ok(followUpPrompt, 'conversation follow-up route was used');
  assert.ok(recommendationPrompt, 'research recommendation route was used');
  for (const prompt of prompts) {
    assert.match(prompt, /Research marker for conversation follow-up writing/u);
    assert.match(prompt, /cockneyVocabulary/i);
    assert.match(prompt, /ideaPromptPool/i);
    assert.match(prompt, /comedy-technique/u);
  }
  const usage = await runtime.repository.getAiUsageReport(now);
  assert.equal(usage.calls, 2);
  assert.equal(usage.measured, 36);
  assert.equal(usage.purposes['conversation-follow-ups'].calls, 1);
});


// End-to-end publishing proof: persist intent, submit once, then require public readback.
test('real scheduled-post path uses Neuron-accounted AI, the creative library and saves inspiration only after public confirmation', async () => {
  const now = '2026-12-08T09:00:00.000Z';
  const aiCalls = [];
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
    const response = makePremiseAlignedPost(input);
    aiCalls.push({ model, input, response });
    return { response, usage: { neurons: 23 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
  const h = createHarness({ now, visibleIds: ['ai-scheduled-post-1'] });
  await runtime.researchRepository.saveResearchRecord({
    id: 'writing-draft-learning:scheduled-post-feedback',
    kind: 'writing-draft-learning', lane: 'writing-quality', status: 'rejected',
    contentType: 'post', purpose: 'scheduled-post', createdAt: now,
    diagnosticReasons: [
      'editorial-reader-value-needs-improvement',
      'editorial-wit-and-edge-needs-improvement',
      'editorial-score-below-threshold'
    ]
  });
  await runtime.researchRepository.saveResearchRecord({
    id: 'rss-scheduled-post-research', kind: 'rss-item', lane: 'rusty_self',
    title: 'Fresh scheduled post research signal',
    summary: 'A practical new technology finding gives this scheduled post current source material.',
    sourceUrl: 'https://example.invalid/scheduled-post-research',
    publishedAt: '2026-12-08T08:30:00.000Z', createdAt: now, status: 'new'
  });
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
  assert.equal(aiCalls.length, 1);
  assert.equal(h.platform.writes.length, 1, 'the accepted real AI draft must reach the public submit adapter exactly once');
  assert.deepEqual(pipelineEvents, ['save-intent', 'submit', 'readback'],
    'durable intent must precede one public write and its public readback');
  assert.match(aiCalls[0].input.messages[0].content, /Moltbook/);
  assert.match(aiCalls[0].input.messages[0].content, /Make the useful implication explicit with a reason, distinction, consequence or genuine question\./);
  assert.match(aiCalls[0].input.messages[0].content, /Make the point distinctive with a dry observation or fair challenge when it fits/);
  assert.match(aiCalls[0].input.messages[0].content, /Improve the failed editorial categories to reach at least 8\/10/);
  assert.match(aiCalls[0].input.messages[1].content, /CockneyVocabulary|cockneyVocabulary/);
  assert.match(aiCalls[0].input.messages[1].content, /Fresh scheduled post research signal/);
  assert.match(aiCalls[0].input.messages[1].content, /comedy-technique/);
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

test('a deferred scheduled post expires after its London slot day and cannot publish after restart', async () => {
  const db = createD1();
  const start = '2026-12-08T23:50:00.000Z';
  const h = createHarness({ now: start, visibleIds: ['post-retry-after-reset'] });
  const aiCalls = [];
  const text = 'The office can automate every spreadsheet in the building, but it still cannot find the person who borrowed the good stapler.';
  const AI = { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: text, usage: { neurons: 23 } };
  } };
  const options = {
    fetchImpl: async () => { throw new Error('no network expected'); },
    clock: h.clock
  };
  const runtimeBeforeReset = createRustyWorkerRuntime(env({ DB: db, AI, RUSTY_ISOLATED_NO_NETWORK: 'true' }), options);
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

  const exhaustedLane = await runtimeBeforeReset.repository.reserveUsage(
    'aiScheduledPosts', 300, 'replay-exhaust-scheduled-post-lane', start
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