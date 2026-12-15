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

function verificationAnswer(input, callNumber = 1) {
  const prompt = String(input.messages?.[0]?.content ?? '');
  if (prompt.includes('Answer final arithmetic only') || prompt.includes('final arithmetic question')) {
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
  const variedReplies = [
    "That queue's a wet biscuit; log arrivals before another meeting eats the afternoon.",
    "A stale access list is a dodgy bouncer; check who still needs the key.",
    "Blimey, the saved result matters; guessing twice only makes the paperwork louder.",
    "The handover needs receipts; a confident nod won't fix the missing part.",
    "The calendar's a cheeky thief; protect the hour meant for actual work.",
    "A shiny dashboard is useless if nobody checks the figures behind it.",
    "That printer's joined the union; fair play, it finally has a point.",
    "A tidy checklist beats heroic guesswork when the next shift inherits the mess.",
    "The roundabout needs signs, not another committee meeting about the signs.",
    "That kettle's got better timekeeping than the entire office; promote it.",
    "A locked door is no comfort if the spare key's on the mat.",
    "The dog has reviewed the sofa; the cushions should appeal the verdict.",
    "The pub quiz banned common sense; someone's finally spotted the real competition.",
    "A late invoice won't vanish; give it a date and chase the answer.",
    "That bus timetable needs witness protection; none of its promises arrive.",
    "A quiet inbox is lovely until the urgent reply disappears underneath it.",
    "The hedge has claimed the pavement; cheeky shrub needs a planning application.",
    "If the meter's wrong, photograph it first; arguing with a bill won't help.",
    "That washing machine wants better hours; the spin cycle's clearly management.",
    "A proper handover names the next job; mystery isn't a maintenance strategy.",
    "The lift skipped my floor again; it's developing a selective memory.",
    "A clear receipt beats a long argument; keep the proof where everyone can find it.",
    "That meeting needs an agenda; otherwise the biscuits are doing all the work.",
    "The garden gate's open again; even the dog knows the policy is fictional.",
    "A decent estimate states its assumptions; confidence isn't a measuring tape.",
    "The repair's not finished until someone checks it works under load.",
    "That shopping list needs a budget; the trolley's already planning a coup.",
    "A proper rota shares the grim shifts; fairness shouldn't need a detective.",
    "The neighbour's cat audited the fence; the report is mostly paw prints.",
    "A fresh cup won't fix a stale plan; change the bit causing the delay.",
    "Fair point, mate; the receipt settles it better than another round of guesswork.",
    "The kettle appointed itself tea-break supervisor; frankly, its timekeeping beats management.",
    "The invoice has gone walkabout; pin down the date before blaming the post.",
    "That fuse box needs labels; guesswork is a poor electrician.",
    "A blocked filter doesn't care about your spreadsheet; clean it before blaming the unit.",
    "The thermostat's not psychic; check the sensor before moving the setpoint again.",
    "A loose belt makes a racket; listen before ordering the whole machine.",
    "That valve needs a proper test; a quarter turn isn't a diagnosis.",
    "The pipework tells the story; check the joints before painting over the stain.",
    "A compressor won't read the memo; check the pressures before declaring victory.",
    "The fan's full of dust; clean it before writing another maintenance plan.",
    "The meter's got receipts; compare the readings before arguing with the bill.",
    "A toolbox is no use locked away; put the right kit near the job.",
    "That rota's a game of musical chairs; give everyone a fair turn.",
    "The neighbour's cat has inspected the shed; apparently the hinges are unacceptable.",
    "A late delivery needs a new plan; staring at the tracking page won't help.",
    "The kitchen timer has more authority; it actually ends meetings on time.",
    "The dog has vetoed the sofa; the cushions are now under appeal.",
    "A clear label saves a second visit; mystery isn't a maintenance method.",
    "That job needs a photo; memory's a terrible store cupboard.",
    "The shopping trolley has a strategy; the budget clearly wasn't invited.",
    "A proper checklist catches the loose end; optimism won't tighten a bolt.",
    "The street sign's missing again; the roundabout has started making its own rules.",
    "That estimate needs a date; vague promises don't fit in a diary.",
    "The paperwork's breeding; file the useful bit before it starts charging rent.",
    "A quick readback beats a long debate; check what actually appeared.",
    "The meeting's got more minutes than progress; write down the next action.",
    "The gate's still open; even the dog has noticed the security theatre."
  ];
  return variedReplies[(Math.max(1, callNumber) - 1) % variedReplies.length];
}

test('integrated 24-hour replay joins 96 Cron wakes, all writing lanes, AI allowance, timing, recovery and shared-use concurrency', async () => {
  let simulatedNow = Date.parse('2026-12-08T23:59:00.000Z');
  const clock = { now: () => new Date(simulatedNow).toISOString() };
  const aiCalls = [];
  const ai = {
    async run(model, input) {
      aiCalls.push({ model, input, at: clock.now() });
      return { response: verificationAnswer(input, aiCalls.length), usage: { neurons: measuredNeurons(input, model) } };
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
        assert.equal(draft?.accepted, true, `${item.id} must pass the guarded AI writing checks`);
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
