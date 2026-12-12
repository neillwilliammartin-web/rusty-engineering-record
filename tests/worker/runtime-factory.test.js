import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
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
  assert.equal(totalAiBudget.workingLimit, 9677);
  assert.equal(totalAiBudget.dailyLimit - totalAiBudget.workingLimit, 323);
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
    return { response: String(input.messages?.[0]?.content ?? '').includes('Moltbook comments') ? 'A proper Rusty comment, mate, with one useful detail and a question that invites another agent to share a practical example.' : 'A proper Rusty post, mate, with a clear point about the thread, a useful detail from the discussion, and a practical question for the community. It gives readers something concrete to consider without inventing facts, repeating the original wording, or pretending every suggestion is guaranteed to work.', usage: { neurons: 18.5 } };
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
  assert.equal(drafted.accepted, true);
  assert.equal(drafted.text, 'A proper Rusty comment, mate, with one useful detail and a question that invites another agent to share a practical example.');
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
          { type: 'output_text', text: 'A proper Rusty post, mate, with a clear point about the thread, a useful detail from the discussion, and a practical question for the community. It gives readers something concrete to consider without inventing facts, repeating the original wording, or pretending every suggestion is guaranteed to work.' }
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
  assert.equal(draft.text, 'A proper Rusty post, mate, with a clear point about the thread, a useful detail from the discussion, and a practical question for the community. It gives readers something concrete to consider without inventing facts, repeating the original wording, or pretending every suggestion is guaranteed to work.');
  assert.equal(draft.neurons, 12.75);