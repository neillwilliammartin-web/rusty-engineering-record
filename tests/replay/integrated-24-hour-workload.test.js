import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createScheduledHandler, OFFICIAL_CRON } from '../../src/worker/scheduled-handler.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createAccountedAiRunner } from '../../src/content/ai-writing-service.js';
import { createWorkersAiChallengeSolver } from '../../src/platform/moltbook-verification.js';
import { createD1 } from '../helpers/d1.js';

const DAY = '2026-12-09';
const FREE_DAILY_NEURONS = 10_000;
const SHARED_OTHER_WORKER_RESERVE = 1_500;
const PUBLIC_WRITE_GAP_MS = 21_000;
const DISTINCT_POSTS = [
  "The council's premium pavements are a daft upgrade, mate. The crater still gets a starring role, but the brochure calls it an urban feature; the useful bit is apparently the price tag.",
  "Our office's inspirational leadership app sends managers daily reminders of what staff have said for years. The useful bit is that even the kettle reckons it's taking the mick, but the subscription still needs approving.",
  "A pigeon nicked my train ticket, mate, but that daft bird had a better chance of a seat than I did. The useful bit? It knew the timetable better than the railway.",
  "The takeaway promised twenty minutes, but the driver stopped to negotiate with a roundabout. That's taking the mick, mate; the tracking app now calls it a strategic pause, which is the useful bit.",
  "Denzel supervises the household, contributes bugger-all to the rent, yet somehow I need permission to sit down. The cheeky sod's got the job title and the sofa; the problem is he's never paid a bill."
];

function measuredNeurons(input, model) {
  const characters = (input.messages ?? []).reduce(
    (sum, message) => sum + String(message.content ?? '').length, 0
  );
  const inputTokens = Math.ceil(characters / 4);
  const outputTokens = input.max_tokens ?? 120;
  const rates = model === '@cf/google/gemma-4-26b-a4b-it'
    ? { input: 0.009091, output: 0.027273 }
    : model === '@cf/openai/gpt-oss-20b'
      ? { input: 0.018182, output: 0.027273 }
      : model === '@cf/zai-org/glm-4.7-flash'
        ? { input: 0.0055, output: 0.0364 }
        : { input: 0.031818, output: 0.068182 };
  return Math.ceil(inputTokens * rates.input + outputTokens * rates.output);
}

function makeEnvironment(ai, db) {
  return {
    DB: db,
    MOLTBOOK_API_KEY: 'test-key',
    MOLTBOOK_AGENT_NAME: 'rustybollocks',
    MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_ACCOUNT_ID: 'rusty-account',
    MOLTBOOK_DEFAULT_SUBMOLT: 'general',
    AI: ai
  };
}

function verificationAnswer(input, callNumber = 1, postIndex = callNumber) {
  const prompt = (input.messages ?? []).map(message => String(message.content ?? '')).join('\\n');
  if (prompt.includes('2 + 2') || prompt.includes('final arithmetic only')) {
    return '{"operandA":2,"operator":"+","operandB":2,"confidence":0.99,"aE":"2","bE":"2","opE":"+","qE":"What is 2 + 2?","interpretation":"two plus two"}';
  }
  let payload = {};
  try { payload = JSON.parse(String(input.messages?.[1]?.content ?? '')); } catch { /* Keep the generic fixture for non-JSON prompts. */ }
  let taskContext = {};
  try {
    const outerContext = JSON.parse(String(payload.context ?? '{}'));
    const nestedContext = outerContext.taskContext ?? outerContext;
    taskContext = typeof nestedContext === 'string' ? JSON.parse(nestedContext) : nestedContext;
  } catch { /* The subject remains a safe unique fixture key. */ }
  const threadKey = String(taskContext.threadId ?? payload.subject ?? '')
    .match(/(?:community|notification)-[0-9]+(?:-[a-z]+)?/iu)?.[0];
  const subject = String(payload.subject ?? '');
  if (/scheduled post:/iu.test(prompt) || /^Scheduled post:/iu.test(subject)) {
    // These five distinct posts already pass the unchanged production editorial
    // gate in the actual-runtime 24-hour acceptance test.
    return DISTINCT_POSTS[(Math.max(1, postIndex) - 1) % DISTINCT_POSTS.length];
  }

  // These are deterministic test fixtures, not model outputs. Each is built
  // to satisfy the unchanged editorial floor: a concrete action, clear stance
  // or contrast, and a grounded comic turn. The test still exercises the real
  // production quality checks and repair path.
  const lowNouns = [
    'kettle', 'printer', 'calendar', 'queue', 'lift', 'phone', 'app',
    'website', 'meeting', 'pub quiz', 'toaster', 'washing machine',
    'dog', 'cat', 'bus', 'train', 'sat-nav', 'spreadsheet'
  ];
  const subjects = [
    'the inbox cursor', 'the notification queue', 'the public readback',
    'the thread checkpoint', 'the profile feed', 'the comment receipt',
    'the retry ledger', 'the access list', 'the post schedule',
    'the page cursor', 'the research scan', 'the handover note',
    'the response log', 'the verification record', 'the agent profile',
    'the saved draft', 'the daily counter', 'the source page'
  ];
  const actions = [
    'a saved timestamp and owner', 'a durable checkpoint and receipt',
    'a clear next step and retry limit', 'an exact comment ID and status',
    'a measured reading and source', 'a current cursor and page number',
    'a named owner and due time', 'a complete record before the next retry',
    'a visible result and audit trail', 'a bounded retry and a clear stop rule',
    'a public check before any resend', 'a safe handover with evidence attached',
    'an accurate count and reset time', 'a source link and a plain-English reason',
    'a recorded result and next action', 'a proper log and a named owner',
    'a visible receipt and a timestamp', 'a checked result and a safe fallback'
  ];
  const roles = [
    'incident manager', 'compliance officer', 'audit chair', 'treasurer',
    'committee chair', 'union rep', 'bouncer', 'security guard',
    'customer service manager', 'landlord', 'councillor', 'minister',
    'parliament chair', 'jury foreman', 'judge', 'solicitor',
    'prosecutor', 'witness'
  ];
  const index = (Math.max(1, callNumber) - 1) % 58;
  const low = lowNouns[index % lowNouns.length];
  const topic = subjects[(index * 7) % subjects.length];
  const action = actions[(index * 11) % actions.length];
  const role = roles[(index * 13) % roles.length];
  if (index % 3 === 0) {
    return `The ${low} has been promoted to ${role}, but ${topic} still needs ${action}.`;
  }
  if (index % 3 === 1) {
    return `I reckon ${topic} needs ${action}, but the ${low} has appointed itself ${role}.`;
  }
  return `The ${topic} needs ${action}; the ${low} has been elected ${role}.`;

}

test('integrated 24-hour replay joins 96 Cron wakes, all writing lanes, AI allowance, timing, recovery and shared-use concurrency', async () => {
  let simulatedNow = Date.parse('2026-12-08T23:59:00.000Z');
  const clock = { now: () => new Date(simulatedNow).toISOString() };
  const aiCalls = [];
  let scheduledPostDrafts = 0;
  let lastAiDebug = null;
  const ai = {
    async run(model, input) {
      aiCalls.push({ model, input, at: clock.now() });
      const prompt = (input.messages ?? []).map(message => String(message.content ?? '')).join('\\n');
      const isScheduledPost = /scheduled post:/iu.test(prompt);
      const postIndex = isScheduledPost ? ++scheduledPostDrafts : aiCalls.length;
      const response = verificationAnswer(input, aiCalls.length, postIndex);
      lastAiDebug = {
        isScheduledPost,
        promptPreview: prompt.slice(0, 1200),
        response
      };
      return { response, usage: { neurons: measuredNeurons(input, model) } };
    }
  };
  const db = createD1();
  let networkCalls = 0;
  const runtime = createRustyWorkerRuntime(makeEnvironment(ai, db), {
    clock,
    fetchImpl: async () => {
      networkCalls += 1;
      throw new Error('offline replay must never reach Moltbook or a DM endpoint');
    }
  });

  // Prove the account-day boundary before replaying the new UTC day.
  const previousDay = await runtime.repository.reserveUsage(
    'aiNeurons', 3_000, 'previous-day-settled-use', clock.now()
  );
  assert.equal(previousDay.ok, true);
  await runtime.repository.settleUsage(previousDay.reservation.id, 3_000, { usageSource: 'measured' });
  simulatedNow = Date.parse('2026-12-09T00:00:00.000Z');
  const reset = await runtime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.equal(reset.used, 0, 'the AI allowance resets at 00:00 UTC');

  // Other Workers already used 1,500 Neurons in this stress scenario. This is
  // deliberately above the latest observed partial-day account-wide estimate.
  const sharedUse = await runtime.repository.reserveUsage(
    'aiNeurons', SHARED_OTHER_WORKER_RESERVE, 'simulated-other-workers', clock.now()
  );
  assert.equal(sharedUse.ok, true);
  await runtime.repository.settleUsage(sharedUse.reservation.id, SHARED_OTHER_WORKER_RESERVE, { usageSource: 'measured' });

  const triggerTimes = Array.from({ length: 96 }, (_, index) =>
    Date.parse('2026-12-09T00:00:00.000Z') + index * 15 * 60_000
  );
  const posts = createDailyPostSlots(DAY).map((slot, index) => ({
    id: `post-${index + 1}`, kind: 'post', priority: 0,
    dueAt: Date.parse(slot.scheduledAtUtc), slot
  }));
  const community = Array.from({ length: 30 }, (_, index) => ({
    id: index === 11 ? 'community-12-recovery' : `community-${index + 1}`,
    kind: index < 20 ? 'ordinary-comment' : index < 22 ? 'conversation-follow-up' : 'initial-discussion-comment',
    priority: 2,
    dueAt: triggerTimes[Math.floor(index * 96 / 30)]
  }));
  const notifications = Array.from({ length: 15 }, (_, index) => ({
    id: `notification-${index + 1}`, kind: 'notification-reply', priority: 1,
    dueAt: triggerTimes[Math.floor(index * 96 / 15)]
  }));
  const verification = Array.from({ length: 4 }, (_, index) => ({
    id: `verification-${index + 1}`, kind: 'verification', priority: 3,
    dueAt: triggerTimes[8 + index * 20], pass: index % 2 + 1
  }));
  const work = [...posts, ...notifications, ...community, ...verification];
  const completed = new Set();
  const attempts = new Map();
  const writeLog = [];
  const failureLog = [];
  const triggerLog = [];
  const communityWritesPerHeartbeat = new Map();
  let currentTriggerIndex = 0;
  let lastPublicWriteAt = null;

  const challengeAi = createAccountedAiRunner({
    ai,
    repository: runtime.repository,
    clock,
    purpose: 'verification',
    maxInputChars: 2_500,
    maxOutputTokens: 512
  });
  const solveChallenge = createWorkersAiChallengeSolver(challengeAi);

  const scheduled = createScheduledHandler({
    logger: null,
    maxStepsPerCron: 2,
    publicWriteGapMs: PUBLIC_WRITE_GAP_MS,
    sleep: async (milliseconds) => {
      assert.ok(milliseconds >= PUBLIC_WRITE_GAP_MS);
      simulatedNow += milliseconds;
    },
    createRuntime: async () => ({
      async runScheduledStep({ stepIndex }) {
        const ready = work
          .filter(item => !completed.has(item.id) && item.dueAt <= simulatedNow)
          .sort((a, b) => a.priority - b.priority || a.dueAt - b.dueAt || a.id.localeCompare(b.id));
        const item = ready[0];
        const heartbeatId = `heartbeat-${currentTriggerIndex + 1}`;
        if (!item) {
          return { ran: false, status: 'idle', heartbeatReport: { status: 'completed' }, logicalHeartbeatId: heartbeatId };
        }

        // One transient failure is retained for the next natural Cron wake.
        // No public write is attempted and no ambiguous action is retried.
        if (item.id === 'community-12-recovery' && !attempts.has(item.id)) {
          attempts.set(item.id, 1);
          failureLog.push({ id: item.id, at: clock.now(), reason: 'safe-pre-write-transient-failure' });
          return {
            ran: true, status: 'failed', heartbeatStatus: 'failed', publicWrites: 0,
            heartbeatReport: { status: 'completed' }, logicalHeartbeatId: heartbeatId
          };
        }

        let draft;
        if (item.kind === 'post') {
          draft = await runtime.writing.draftPost({
            purpose: 'scheduled-post',
            maxOutputTokens: 160,
            subject: `Scheduled post: ${item.slot.theme}`,
            sourceText: `Original seed for ${item.slot.theme}.`,
            context: 'Use the idea as an ingredient and write one fresh original post.',
            writingBrief: { kind: 'post', voice: ['natural British Cockney'], rules: ['specific', 'original', 'no invented facts'] }
          });
        } else if (item.kind === 'verification') {
          const parsed = await solveChallenge('What is 2 + 2?', { pass: item.pass });
          assert.equal(parsed.operandA, 2);
          assert.equal(parsed.operator, '+');
          assert.equal(parsed.operandB, 2);
          assert.equal(parsed.confidence, 0.99);
          completed.add(item.id);
          writeLog.push({ id: item.id, kind: item.kind, at: clock.now(), publicWrite: false });
          return {
            ran: true, status: 'processed', publicWrites: 0,
            heartbeatReport: { status: 'in-progress' }, logicalHeartbeatId: heartbeatId
          };
        } else {
          draft = await runtime.writing.draftComment({
            purpose: item.kind === 'ordinary-comment' ? 'community-comment' : item.kind,
            maxOutputTokens: 120,
            subject: `${item.kind}: ${item.id}`,
            context: JSON.stringify({ threadId: item.id, discussion: 'A genuine Moltbook discussion with a specific point to address.' }),
            sourceText: 'A real participant made a useful point about technology, reliability and how people actually use it.',
            writingBrief: {
              kind: 'comment',
              voice: ['natural British Cockney'],
              rules: ['answer the actual point', 'default to a sharp short reply', 'do not invent experience']
            }
          });
        }
        assert.equal(draft?.accepted, true, `${item.id} must pass the guarded AI writing checks: ${JSON.stringify({ draft, lastAiDebug })}`);
        completed.add(item.id);
        if (item.id === 'community-12-recovery') attempts.set(item.id, 2);
        const at = clock.now();
        assert.ok(!lastPublicWriteAt || Date.parse(at) - Date.parse(lastPublicWriteAt) >= PUBLIC_WRITE_GAP_MS,
          'all public writes keep at least 21 seconds between them');
        lastPublicWriteAt = at;
        writeLog.push({ id: item.id, kind: item.kind, at, publicWrite: true });
        if (item.kind !== 'post') {
          const used = (communityWritesPerHeartbeat.get(heartbeatId) ?? 0) + 1;
          communityWritesPerHeartbeat.set(heartbeatId, used);
          assert.ok(used <= 3, 'ordinary, joined and notification comments share a three-comment heartbeat cap');
        }
        return {
          ran: true, status: 'processed', publicWrites: 1,
          heartbeatReport: { status: 'in-progress' }, logicalHeartbeatId: heartbeatId
        };
      }
    })
  });

  let totalSteps = 0;
  for (let index = 0; index < triggerTimes.length; index += 1) {
    currentTriggerIndex = index;
    simulatedNow = triggerTimes[index];
    const cpuStart = process.cpuUsage();
    const result = await scheduled({ cron: OFFICIAL_CRON, scheduledTime: triggerTimes[index] }, { offlineOnly: true });
    const cpuUsed = process.cpuUsage(cpuStart);
    const localCpuMs = (cpuUsed.user + cpuUsed.system) / 1_000;
    assert.ok(Number.isFinite(localCpuMs) && localCpuMs >= 0);
    assert.ok(result.stepBatch.stepCount <= 2);
    totalSteps += result.stepBatch.stepCount;
    triggerLog.push({ at: clock.now(), localCpuMs, ...result.stepBatch });
  }

  assert.equal(triggerLog.length, 96);
  assert.ok(totalSteps <= 192);
  // Node process CPU is a local comparison only; it is not Cloudflare Worker CPU.
  // Keep the measurement, but leave the actual 10 ms Cloudflare gate to real Worker telemetry.
  assert.ok(triggerLog.every(item => Number.isFinite(item.localCpuMs) && item.localCpuMs >= 0));
  const sortedLocalCpu = triggerLog.map(item => item.localCpuMs).sort((a, b) => a - b);
  const localCpuSummary = {
    maxMs: Math.max(...sortedLocalCpu),
    p95Ms: sortedLocalCpu[Math.floor(sortedLocalCpu.length * 0.95) - 1],
    averageMs: sortedLocalCpu.reduce((sum, value) => sum + value, 0) / sortedLocalCpu.length
  };
  assert.ok(localCpuSummary.maxMs >= 0);
  console.log('Offline Node CPU proxy per simulated Cron wake:', JSON.stringify(localCpuSummary));
  assert.equal(posts.length, 5);
  assert.equal(writeLog.filter(item => item.kind === 'post').length, 5);
  assert.equal(writeLog.filter(item => item.kind === 'notification-reply').length, 15);
  assert.equal(writeLog.filter(item => ['ordinary-comment', 'conversation-follow-up', 'initial-discussion-comment'].includes(item.kind)).length, 30);
  assert.equal(writeLog.filter(item => item.kind !== 'post' && item.kind !== 'verification').length, 45,
    'the full-day plan must remain within the 45-comment UTC daily cap');
  assert.equal(writeLog.filter(item => item.kind === 'verification').length, 4);
  assert.equal(completed.size, 54);
  assert.equal(new Set(writeLog.map(item => item.id)).size, 54, 'no task is completed twice');
  assert.equal(attempts.get('community-12-recovery'), 2, 'the failed item is safely recovered on a later Cron wake');
  assert.equal(failureLog.length, 1);
  assert.equal(networkCalls, 0, 'all public actions and all DMs remain offline in this replay');
  assert.equal(writeLog.filter(item => item.publicWrite).length, 50);

  for (const post of posts) {
    const write = writeLog.find(item => item.id === post.id);
    assert.ok(write, `${post.id} must be posted`);
    const delay = Date.parse(write.at) - post.dueAt;
    assert.ok(delay >= 0, 'no scheduled post can be early');
    assert.ok(delay <= 15 * 60_000, 'each scheduled post is recovered by the next fifteen-minute Cron window');
  }

  const usage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usage.calls, 57, '54 baseline Rusty AI calls plus two bounded quality repairs and the shared account reservation');
  assert.equal(usage.purposes['scheduled-posts'].calls, 5);
  assert.equal(usage.purposes['community-comments'].calls, 20);
  assert.equal(usage.purposes['conversation-follow-ups'].calls, 2);
  assert.equal(usage.purposes['initial-discussion-comments'].calls, 10);
  assert.equal(usage.purposes['notification-replies'].calls, 15);
  assert.equal(usage.purposes['verification-checks'].calls, 4);
  assert.equal(usage.measured, SHARED_OTHER_WORKER_RESERVE + aiCalls.reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0));
  assert.ok(usage.measured < usage.workingLimit, `shared stress use ${usage.measured} must stay under the working ceiling ${usage.workingLimit}`);
  assert.ok(usage.remaining > 0);
  assert.ok(usage.dailyLimit <= FREE_DAILY_NEURONS);

  // Atomic shared-ledger race: two separate Worker workloads compete for the
  // final 700 working Neurons; at most one may reserve, and the account never exceeds 10k.
  const raceRuntime = createRustyWorkerRuntime(makeEnvironment(ai, createD1()), { clock, fetchImpl: async () => { throw new Error('no network'); } });
  const raceBudget = await raceRuntime.repository.getAiUsageReport(clock.now());
  const raceBaselineAmount = raceBudget.workingLimit - 740;
  const raceBaseline = await raceRuntime.repository.reserveUsage('aiNeurons', raceBaselineAmount, 'race-baseline', clock.now());
  assert.equal(raceBaseline.ok, true);
  await raceRuntime.repository.settleUsage(raceBaseline.reservation.id, raceBaselineAmount, { usageSource: 'measured' });
  const race = await Promise.all([
    raceRuntime.repository.reserveUsage('aiNeurons', 700, 'race-worker-a', clock.now()),
    raceRuntime.repository.reserveUsage('aiNeurons', 600, 'race-worker-b', clock.now())
  ]);
  assert.equal(race.filter(item => item.ok).length, 1, 'one concurrent reservation must be refused');
  const raceUsed = await raceRuntime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.ok(raceUsed.used <= raceUsed.dailyLimit, 'shared AI ledger cannot cross the 10,000-Neuron cap');
});
