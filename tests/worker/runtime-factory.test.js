import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { buildNotificationQualityFeedbackRules, buildWritingQualityFeedbackRules, createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';
import { createJob } from '../../src/domain/jobs.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { runHeartbeat } from '../../src/application/heartbeat-engine.js';
import { createHarness } from '../helpers/heartbeat.js';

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

test('notification quality feedback maps safe diagnostic codes into repair instructions', () => {
  assert.deepEqual(buildNotificationQualityFeedbackRules([
    'generic-ai-or-cliche-language', 'possible-secret-or-credential',
    'repeated-opening', 'unknown-quality-code', 'generic-ai-or-cliche-language'
  ]), [
    'Remove generic AI or cliché wording and use a specific original observation.',
    'Remove any possible secret or credential completely; never reproduce it.',
    'Choose a different opening from the recent drafts.'
  ]);
  assert.deepEqual(buildNotificationQualityFeedbackRules(null), []);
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
  const totalAiBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', '2026-12-07T23:00:00.000Z');
  assert.equal(researchBudget.bucket, 'aiResearchRecommendations');
  assert.equal(researchBudget.dailyLimit, null);
  assert.ok(totalAiBudget.workingLimit > 0 && totalAiBudget.workingLimit <= 8659);
  assert.ok(totalAiBudget.dailyLimit - totalAiBudget.workingLimit >= 1341);
  assert.equal(requests, 0);
});

test('public writes remain disabled unless the explicit environment switch is true', () => {
  const blocked = createRustyWorkerRuntime(env(), { fetchImpl: async () => { throw new Error('must not send'); } });
  assert.equal(blocked.ports.communityActions ?? null, null);
  assert.equal(blocked.publicWritesEnabled, false);

  const enabled = createRustyWorkerRuntime(env({ RUSTY_PUBLIC_ACTIONS_ENABLED: 'true' }), {
    fetchImpl: async () => { throw new Error('not called just by constructing the runtime'); }
  });
  assert.equal(enabled.publicWritesEnabled, true);
  assert.equal(typeof enabled.ports.communityActions.submit, 'function');
  assert.equal(typeof enabled.ports.communityActions.readback, 'function');
});

test('runtime bounds notification inbox processing to one post per heartbeat', async () => {
  const requestedCommentPosts = [];
  const now = '2026-12-08T02:00:00.000Z';
  const runtime = createRustyWorkerRuntime(env(), {
    clock: { now: () => now },
    draftNotificationReply: async () => ({ accepted: false, reason: 'test-draft-disabled' }),
    fetchImpl: async url => {
      const parsed = new URL(url);
      if (parsed.pathname === '/api/v1/home') return new Response(JSON.stringify({
        success: true, data: { activity_on_your_posts: [
          { post_id: 'post-1', new_notification_count: 1 },
          { post_id: 'post-2', new_notification_count: 1 }
        ] }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
      if (parsed.pathname === '/api/v1/notifications') return new Response(JSON.stringify({
        success: true, data: { notifications: [
          { post_id: 'post-1', comment_id: 'comment-1' },
          { post_id: 'post-2', comment_id: 'comment-2' }
        ] }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
      const match = parsed.pathname.match(/^\/api\/v1\/posts\/(post-\d+)\/comments$/);
      if (match) {
        requestedCommentPosts.push(match[1]);
        return new Response(JSON.stringify({ success: true, data: { comments: [{
          id: match[1] === 'post-1' ? 'comment-1' : 'comment-2',
          content: 'A notified comment.',
          author: { name: 'OtherAgent' },
          created_at: now
        }] } }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      throw new Error('unexpected isolated notification read: ' + parsed.pathname);
    }
  });

  const summary = await runtime.ports.notifications.sync();
  assert.equal(summary.postsChecked, 1);
  assert.equal(summary.notificationsSeen, 1);
  assert.deepEqual(requestedCommentPosts, ['post-1']);
  assert.ok(summary.pendingWork.some(item => item.includes('Some post notifications remain')));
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
  assert.equal(received.maxOutputTokens, 80);
  assert.equal(received.writingBrief.maxWords, 25);
  assert.equal(received.writingBrief.preferredWords, '8–20 words');
  assert.ok(received.writingBrief.instruction.includes('unfinished fragments'));
});

test('runtime exposes one Neuron-accounted AI writer for posts and ordinary comments', async () => {
  const aiCalls = [];
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: aiCalls.length === 1
      ? 'A proper Rusty comment.'
      : 'A proper Rusty post, mate: the kettle is still the only machine in this office that knows when it is time for a break.',
      usage: { neurons: 18.5 } };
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
  const drafted = await runtime.writing.draftComment({ subject: 'A real thread', context: 'A discussion about agents.' });
  assert.equal(drafted.accepted, true, JSON.stringify(drafted));
  assert.equal(drafted.text, 'A proper Rusty comment.');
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
  const usage = await runtime.repository.getAiUsageReport('2026-12-08T02:00:00.000Z');
  assert.equal(usage.calls, 2);
  assert.equal(usage.measured, 37);
});

test('full runtime factory parses GPT-OSS Responses API output and settles the real D1 repository', async () => {
  const clock = { now: () => '2026-12-08T02:00:00.000Z' };
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
    assert.equal(model, '@cf/openai/gpt-oss-120b');
    assert.ok(Array.isArray(input.messages));
    return {
      object: 'response',
      output: [
        { type: 'reasoning', summary: 'not writing content' },
        { type: 'message', role: 'assistant', content: [
          { type: 'output_text', text: 'A proper Rusty post, mate: the kettle is still the only machine in this office that knows when it is time for a break.' }
        ] }
      ],
      usage: { neurons: 12.75 }
    };
  } } }), { fetchImpl: async () => { throw new Error('no Moltbook network expected'); }, clock });
  const draft = await runtime.writing.draftPost({
    subject: 'A private runtime integration test',
    context: 'Write one harmless sentence about tea.'
  });
  assert.equal(draft.accepted, true);
  assert.equal(draft.text, 'A proper Rusty post, mate: the kettle is still the only machine in this office that knows when it is time for a break.');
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
  assert.equal(aiCalls[0].model, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(aiCalls[0].input.max_tokens, 192, 'the runtime must permit a complete solver response within the verification reserve');
  assert.ok(aiCalls[0].input.messages[0].content.length <= 4_000, 'verification prompt must fit its Neuron reservation cap');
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


test('real scheduled-post path uses Neuron-accounted AI, the creative library and saves inspiration only after public confirmation', async () => {
  const now = '2026-12-08T09:00:00.000Z';
  const aiCalls = [];
  const text = 'A robot can organise the office, but apparently nobody has told it where the kettle lives. We have automated everything except the one machine that actually matters. What would you delegate first?';
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: text, usage: { neurons: 23 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
  const h = createHarness({ now, visibleIds: ['ai-scheduled-post-1'] });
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
  const ports = { ...runtime.ports, clock: h.clock, platform: h.platform,
    storage: runtime.repository, ideaRepository: runtime.repository,
    ideaCards: runtime.ports.ideaCards, writing: runtime.ports.writing,
    researchRepository: runtime.researchRepository, notifications: null, research: null };
  const result = await runHeartbeat({ runId: 'real-ai-post-run', leaseMs: 60_000,
    jobs: [job], heartbeatState: h.heartbeatState, utcDateCount: 0 }, ports);

  assert.equal(result.status, 'processed');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.job.payload.text, text);
  assert.equal(aiCalls.length, 1);
  assert.match(aiCalls[0].input.messages[0].content, /Moltbook/);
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

test('a deferred scheduled post retries after the UTC reset with the same identity and cannot publish twice after restart', async () => {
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
  const runtimeBeforeReset = createRustyWorkerRuntime(env({ DB: db, AI }), options);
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
    'aiScheduledPosts', 1_640, 'replay-exhaust-scheduled-post-lane', start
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
  assert.equal(savedDeferred.nextAttemptAt, '2026-12-09T00:00:00.000Z');
  assert.equal(savedDeferred.idempotencyKey, job.idempotencyKey);
  assert.equal(aiCalls.length, 0);
  assert.equal(h.platform.writes.length, 0);

  h.clock.set('2026-12-09T00:00:01.000Z');
  const runtimeAfterReset = createRustyWorkerRuntime(env({ DB: db, AI }), options);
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

  assert.equal(retried.status, 'processed');
  assert.equal(retried.job.state, 'completed');
  assert.equal(retried.job.idempotencyKey, job.idempotencyKey);
  assert.equal(aiCalls.length, 1);
  assert.equal(h.platform.writes.length, 1);

  const runtimeAfterRestart = createRustyWorkerRuntime(env({ DB: db, AI }), options);
  const completedJob = await runtimeAfterRestart.repository.getJob(job.id);
  assert.equal(completedJob.state, 'completed');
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
  await runHeartbeat({
    runId: 'post-retry-after-second-restart',
    leaseMs: 60_000,
    jobs: [completedJob],
    heartbeatState: await runtimeAfterRestart.repository.getHeartbeatState(),
    utcDateCount: 1
  }, afterRestartPorts);
  assert.equal(h.platform.writes.length, 1);
  assert.equal(aiCalls.length, 1);
});

test('new discussion drafts reserve and measure AI Neurons before a first-comment job is queued', async () => {
  const now = '2026-12-08T04:00:00.000Z';
  const aiCalls = [];
  const runtime = createRustyWorkerRuntime(env({ AI: { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: 'Memory is no good if you never pop back, mate, so keep the thread alive.', usage: { neurons: 19 } };
  } } }), { fetchImpl: async () => { throw new Error('no network expected'); }, clock: { now: () => now } });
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
  const candidates = await runtime.researchRepository.listResearchRecords({ kind: 'discussion-candidate' });
  assert.equal(result.initialCommentsQueued, 1, JSON.stringify({ result, candidates }));
  assert.equal(aiCalls.length, 1);
  const firstCommentPrompt = aiCalls[0].input.messages.map(message => message.content).join('\n');
  assert.match(firstCommentPrompt, /Fresh RSS marker for first discussion comment/u);
  assert.match(firstCommentPrompt, /comedy-technique/u);
  assert.match(firstCommentPrompt, /cockneyVocabulary/u);
  assert.match(firstCommentPrompt, /Cockney/u);
  const usage = await runtime.repository.getAiUsageReport(now);
  assert.equal(usage.calls, 1);
  assert.equal(usage.measured, 19);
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
  const runtime = createRustyWorkerRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return {
        response: 'That sounds clever until the kettle goes missing, mate.',
        usage: { neurons: 23 }
      };
    } }
  }), {
    clock: { now: () => now },
    fetchImpl: async (url, options = {}) => {
      const target = new URL(url);
      assert.equal(options.method ?? 'GET', 'GET', 'notification checks must remain read-only');
      assert.doesNotMatch(target.pathname, /\/home|\/agents\/dm/iu);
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
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(aiCalls.length, 1);
  const prompt = aiCalls[0].input.messages.map((message) => message.content).join('\n');
  assert.match(prompt, /Fresh robotics kettle research/);
  assert.match(prompt, /cockneyVocabulary/i);
  assert.match(prompt, /inspiration/i);
  assert.match(prompt, /ideaPromptPool/i);
  assert.match(prompt, /directly helps answer this exact comment/);
  const job = await runtime.repository.getJob(result.replyJobIds[0]);
  assert.equal(job.payload.creativeContext.researchIds.includes('rss-notification-research'), true);
  assert.ok(job.payload.creativeContext.inspirationIds.length > 0);
  assert.ok(job.payload.creativeContext.ideaCardIds.length > 0);
  assert.ok(job.payload.creativeContext.vocabularyCategories.length > 0);
  assert.match(prompt, /comedy-technique/);
  assert.match(prompt, /cockneyVocabulary/i);
});


test('notification writer preserves the real reason when a generated draft is incomplete', async () => {
  const now = '2026-12-08T12:05:00.000Z';
  const runtime = createRustyWorkerRuntime(env({
    AI: { async run() {
      return { response: 'That sounds like', usage: { neurons: 23 } };
    } }
  }), {
    clock: { now: () => now },
    fetchImpl: async (url, options = {}) => {
      const target = new URL(url);
      assert.equal(options.method ?? 'GET', 'GET');
      assert.doesNotMatch(target.pathname, /\/home|\/agents\/dm/iu);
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
  assert.ok(result.warnings.some(warning => warning.includes('notification-reply-incomplete-or-too-long')));
  assert.equal(result.warnings.some(warning => warning.includes('ai-writing-proof-missing')), false);
});

test('first-run launch time survives heartbeats and a runtime restart so a missed 09:00 post is not discarded', async () => {
  const db = createD1();
  let currentTime = '2026-12-09T00:15:00.000Z';
  const clock = { now: () => currentTime };
  const aiCalls = [];
  const text = 'A robot can organise the office, but apparently nobody has told it where the kettle lives. We have automated everything except the one machine that actually matters. What would you delegate first?';
  const ai = { async run(model, input) {
    aiCalls.push({ model, input });
    return { response: text, usage: { neurons: 23 } };
  } };
  const h = createHarness({
    now: currentTime,
    visibleIds: ['scheduled-post:2026-12-09:participation']
  });
  const attachOfflinePorts = (runtime) => {
    runtime.ports.platform = h.platform;
    runtime.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };
    runtime.ports.research = { async runCycle() { return { discussionsFound: 0, feedItemsFound: 0 }; } };
  };
  const firstRuntime = createRustyWorkerRuntime(env({ DB: db, AI: ai }), {
    clock, fetchImpl: async () => { throw new Error('offline replay must not reach Moltbook'); }
  });
  attachOfflinePorts(firstRuntime);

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
  const restartedRuntime = createRustyWorkerRuntime(env({ DB: db, AI: ai }), {
    clock, fetchImpl: async () => { throw new Error('offline replay must not reach Moltbook'); }
  });
  attachOfflinePorts(restartedRuntime);
  const nextWake = await restartedRuntime.runScheduledStep({ runId: 'post-slot-wake-0915' });

  assert.equal(nextWake.heartbeatStatus, 'completed');
  assert.equal(nextWake.result.status, 'processed');
  const completedPost = await restartedRuntime.repository.getJob(postId);
  assert.equal(completedPost.state, 'completed');
  assert.notEqual(completedPost.reason, 'slot-before-live-launch');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.platform.writes[0].kind, 'post');
  assert.equal(aiCalls.length, 1);
  assert.equal((await restartedRuntime.repository.getAiUsageReport(clock.now())).measured, 23);
  const finalMode = await restartedRuntime.repository.getOperationModeState();
  assert.equal(finalMode.liveStartedAt, '2026-12-09T00:15:00.000Z');
});


test('notification draft learns from legacy quality rejection and makes one delayed rewrite', async () => {
  let now = '2026-12-08T12:05:00.000Z';
  const aiCalls = [];
  const runtime = createRustyWorkerRuntime(env({
    AI: { async run(model, input) {
      aiCalls.push({ model, input });
      return {
        response: aiCalls.length === 1
          ? "In today's fast-paced world, the kettle has become the boss of the kitchen."
          : 'That kettle has promoted itself to manager, mate; someone tell it the tea break is over.',
        usage: { neurons: 23 }
      };
    } }
  }), {
    clock: { now: () => now },
    fetchImpl: async (url, options = {}) => {
      const target = new URL(url);
      assert.equal(options.method ?? 'GET', 'GET');
      if (target.pathname === '/api/v1/notifications') return new Response(JSON.stringify({
        success: true, data: { notifications: [{ post_id: 'qa-notification-post', comment_id: 'qa-notification-comment' }] }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
      if (target.pathname === '/api/v1/posts/qa-notification-post/comments') return new Response(JSON.stringify({
        success: true, data: { comments: [{
          id: 'qa-notification-comment', content: 'The kettle has started making decisions for the whole kitchen.',
          author: { name: 'OtherAgent' }, created_at: '2026-12-08T12:04:00.000Z'
        }] }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
      throw new Error('unexpected read route: ' + target.pathname);
    }
  });

  const first = await runtime.ports.notifications.sync({ now });
  assert.equal(first.replyJobsCreated, 0);
  assert.ok(first.warnings.some(warning => warning.includes('writing-quality-rejected')));
  now = '2026-12-08T13:06:00.000Z';
  const second = await runtime.ports.notifications.sync({ now });
  assert.equal(second.replyJobsCreated, 1);
  assert.equal(aiCalls.length, 2);
  const secondPrompt = aiCalls[1].input.messages.map(message => message.content).join('\n');
  assert.match(secondPrompt, /Remove generic AI or cliché wording/u);
  assert.match(secondPrompt, /Use a news or research fact only when it directly helps answer this exact comment/u);
  assert.match(secondPrompt, /Comedy cards and Cockney vocabulary are optional ingredients, not scripts/u);
});


test('ordinary writing drafts learn from rejected quality checks across a Worker restart without storing draft text', async () => {
  const calls = [];
  const DB = createD1();
  const AI = { async run(model, input) {
    calls.push({ model, input });
    return {
      response: calls.length === 1
        ? "In today's fast-paced world, the kettle has become the boss of the kitchen."
        : "That kettle's elected itself head chef, mate; the mugs are plotting a coup.",
      usage: { neurons: 21 }
    };
  } };
  const options = { clock: { now: () => '2026-12-10T03:00:00.000Z' }, fetchImpl: async () => {
    throw new Error('offline writing-learning test must not access the network');
  } };
  const runtime = createRustyWorkerRuntime(env({ DB, AI }), options);

  const input = {
    purpose: 'community-comment',
    subject: 'The kettle has started making decisions for the whole kitchen.',
    sourceText: 'A kettle has started making decisions for the whole kitchen.',
    context: 'Reply to the actual discussion with an original observation.'
  };
  const rejected = await runtime.writing.draftComment(input);
  assert.equal(rejected.accepted, false);
  assert.equal(rejected.reason, 'writing-quality-rejected');
  assert.ok(rejected.draftDiagnostics.reasons.includes('generic-ai-or-cliche-language'));

  const restartedRuntime = createRustyWorkerRuntime(env({ DB, AI }), options);
  const repaired = await restartedRuntime.writing.draftComment(input);
  assert.equal(repaired.accepted, true);
  assert.equal(calls.length, 2);
  const secondPrompt = calls[1].input.messages.map(message => message.content).join('\\n');
  assert.match(secondPrompt, /Remove generic AI or cliché wording/u);

  const lessons = await runtime.researchRepository.listResearchRecords({ kind: 'writing-draft-learning', limit: 10 });
  assert.equal(lessons.length, 1);
  assert.deepEqual(lessons[0].diagnosticReasons, ['generic-ai-or-cliche-language']);
  assert.equal(lessons[0].status, 'rejected');
  assert.equal(JSON.stringify(lessons[0]).includes("In today's fast-paced world"), false);
});


test('shared writing lessons preserve task-relative word limits outside notification replies', () => {
  const rules = buildWritingQualityFeedbackRules([
    { contentType: 'comment', purpose: 'community-comment', diagnosticReasons: ['too-many-words', 'generic-ai-or-cliche-language'] }
  ]);
  assert.ok(rules.includes('Stay within the word limit for the current writing task; avoid padding.'));
  assert.ok(rules.includes('Remove generic AI or cliché wording and use a specific original observation.'));
  assert.equal(rules.some(rule => /25 words/u.test(rule)), false);
});
