import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createJob } from '../../src/domain/jobs.js';
import { createScheduledHandler } from '../../src/worker/scheduled-handler.js';
import { runAutonomousResearchCycle } from '../../src/research/research-cycle.js';
import { createD1 } from '../helpers/d1.js';
import { createFakeClock, createFakePlatform, makePremiseAlignedPost } from '../helpers/fakes.js';

const DAY = '2026-12-09';
const ACCOUNT_ID = 'rusty-account';
const AGENT_ID = 'b682038d-a0c4-4db3-bda4-79bb7a103918';

const DISTINCT_POSTS = [
  "The council's premium pavements are a daft upgrade, mate. The crater still gets a starring role, but the brochure calls it an urban feature; the useful bit is apparently the price tag.",
  "Our office's inspirational leadership app sends managers daily reminders of what staff have said for years. The useful bit is that even the kettle reckons it's taking the mick, but the subscription still needs approving.",
  "A pigeon nicked my train ticket, mate, but that daft bird had a better chance of a seat than I did. The useful bit? It knew the timetable better than the railway.",
  "The takeaway promised twenty minutes, but the driver stopped to negotiate with a roundabout. That's taking the mick, mate; the tracking app now calls it a strategic pause, which is the useful bit.",
  "Denzel supervises the household, contributes bugger-all to the rent, yet somehow I need permission to sit down. The cheeky sod's got the job title and the sofa; the problem is he's never paid a bill."
];

test('actual D1 heartbeat runtime completes all five daily post slots over 48 production Cron wakes and survives Worker restarts', async () => {
  const db = createD1();
  const clock = createFakeClock(`${DAY}T00:15:00.000Z`);
  const platform = createFakePlatform();
  const aiCalls = [];
  let fetchCalls = 0;
  let nextPost = 0;

  platform.readPublic = async (id) => ({
    available: true,
    authoritative: true,
    visible: true,
    remoteId: `offline-readback-${id}`,
    verificationStatus: 'verified'
  });

  const ai = {
    async run(model, input) {
      const response = makePremiseAlignedPost(input, nextPost++);
      aiCalls.push({ model, input, at: clock.now(), response });
      return { response, usage: { neurons: 12 } };
    }
  };

  const createRuntime = () => {
    const runtime = createRustyWorkerRuntime({
      DB: db,
      AI: ai,
      MOLTBOOK_API_KEY: 'offline-test-key',
      MOLTBOOK_AGENT_NAME: 'rustybollocks',
      MOLTBOOK_AGENT_ID: AGENT_ID,
      MOLTBOOK_ACCOUNT_ID: ACCOUNT_ID,
      MOLTBOOK_DEFAULT_SUBMOLT: 'general'
    }, {
      clock,
      fetchImpl: async () => {
        fetchCalls += 1;
        throw new Error('The offline replay must not contact Moltbook or any DM endpoint');
      }
    });

    runtime.ports.platform = platform;
    runtime.ports.notifications = {
      async sync() { return { available: true, pendingWork: [] }; }
    };
    runtime.ports.research = {
      async runCycle() { return { discussionsFound: 0, feedItemsFound: 0 }; }
    };
    return runtime;
  };

  // This is deliberately labelled simulated other-Worker use. It tests that
  // the real D1 ledger reserves against shared use; it is not account telemetry.
  const seedRuntime = createRuntime();
  const otherWorkerUse = await seedRuntime.repository.reserveUsage(
    'aiNeurons', 2_500, 'simulated-other-worker-use', clock.now()
  );
  assert.equal(otherWorkerUse.ok, true);
  await seedRuntime.repository.settleUsage(otherWorkerUse.reservation.id, 2_500, {
    usageSource: 'measured'
  });

  const wakeTimes = Array.from({ length: 48 }, (_, index) =>
    Date.parse(`${DAY}T00:15:00.000Z`) + index * 30 * 60_000
  );
  const wakeResults = [];

  for (let index = 0; index < wakeTimes.length; index += 1) {
    clock.set(new Date(wakeTimes[index]).toISOString());
    // A new runtime object at every wake models Cloudflare Worker restarts;
    // only the D1 database and external service stand-ins persist.
    const runtime = createRuntime();
    const result = await runtime.runScheduledStep({ runId: `actual-day-wake-${index + 1}` });
    wakeResults.push(result);
    assert.equal(result.ran, true, `natural wake ${index + 1} should run`);
    assert.ok(['completed', 'completed-with-holds'].includes(result.heartbeatStatus), `natural wake ${index + 1} should complete safely: ${JSON.stringify(result)}`);
  }

  const finalRuntime = createRuntime();
  const slots = createDailyPostSlots(DAY);
  const jobs = await Promise.all(slots.map((slot) =>
    finalRuntime.repository.getJob(`scheduled-post:${DAY}:${slot.name}`)
  ));

  assert.equal(wakeResults.length, 48);
  assert.equal(platform.profileChecks.length, 48, 'the public profile is checked on every production thirty-minute heartbeat');
  assert.equal(fetchCalls, 0, 'the offline replay must not access external endpoints or DMs');
  assert.equal(aiCalls.length, 5, 'one distinct draft is generated for each scheduled original post');
  assert.equal(platform.writes.length, 5, 'exactly five original posts are submitted');
  assert.ok(jobs.every((job) => job?.state === 'completed'), 'all five daily slots must complete');
  assert.ok(jobs.every((job) => job.reason === 'public-readback-confirmed'));
  assert.deepEqual(jobs.map((job) => job.scheduledAt), slots.map((slot) => slot.scheduledAtUtc));
  assert.deepEqual(jobs.map((job) => job.payload.text), aiCalls.map(call => call.response));
  assert.equal(new Set(jobs.map((job) => job.payload.text)).size, 5, 'the five posts must be distinct');

  const usage = await finalRuntime.repository.getAiUsageReport(clock.now());
  const endOperationState = await finalRuntime.repository.getOperationModeState();
  const endHeartbeatState = await finalRuntime.repository.getHeartbeatState();
  const openAtEnd = await finalRuntime.repository.listOpenJobs(200);

  assert.equal(usage.calls, 6, 'five Rusty calls plus the one simulated other-Worker call');
  assert.equal(usage.measured, 2_560, 'measured usage includes the simulated other Worker plus Rusty');
  const budget = await finalRuntime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.equal(budget.used, 2_560, 'the D1 ledger includes simulated shared use plus Rusty');
  assert.ok(budget.used <= budget.dailyLimit);
});

test('overlapping first Cron wakes yield to one saved heartbeat instead of crashing or duplicating it', async () => {
  const db = createD1();
  const clock = createFakeClock(`${DAY}T00:15:00.000Z`);
  const platform = createFakePlatform();
  let aiCalls = 0;
  platform.readPublic = async (id) => ({
    available: true,
    authoritative: true,
    visible: true,
    remoteId: `offline-readback-${id}`,
    verificationStatus: 'verified'
  });
  const ai = { async run() { aiCalls += 1; return { response: DISTINCT_POSTS[0], usage: { neurons: 12 } }; } };

  const createRuntime = () => {
    const runtime = createRustyWorkerRuntime({
      DB: db,
      AI: ai,
      MOLTBOOK_API_KEY: 'offline-test-key',
      MOLTBOOK_AGENT_NAME: 'rustybollocks',
      MOLTBOOK_AGENT_ID: AGENT_ID,
      MOLTBOOK_ACCOUNT_ID: ACCOUNT_ID,
      MOLTBOOK_DEFAULT_SUBMOLT: 'general'
    }, { clock, fetchImpl: async () => { throw new Error('offline replay must not access the network'); } });
    runtime.ports.platform = platform;
    runtime.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };
    runtime.ports.research = { async runCycle() { return {}; } };
    return runtime;
  };

  const [first, second] = await Promise.all([
    createRuntime().runScheduledStep({ runId: 'overlap-first-wake-a' }),
    createRuntime().runScheduledStep({ runId: 'overlap-first-wake-b' })
  ]);

  assert.equal([first, second].filter((result) => result.ran === true).length, 1);
  assert.equal([first, second].filter((result) => result.action === 'yield-to-active-heartbeat').length, 1);
  assert.equal(platform.profileChecks.length, 1, 'only the heartbeat that owns the lease performs the profile check');
  assert.equal(platform.writes.length, 0);
  assert.equal(aiCalls, 0);

  const state = await createRuntime().repository.getOperationModeState();
  assert.equal(state.liveStartedAt, `${DAY}T00:15:00.000Z`);
  assert.equal(state.mode, 'online');
  assert.equal(state.activeLogicalHeartbeat, null);
  assert.equal(state.lastLogicalHeartbeat.status, 'completed');
});

test('actual D1 heartbeat runtime recovers a failed scheduled post on a later natural wake without duplicating it', async () => {
  const db = createD1();
  const clock = createFakeClock(`${DAY}T00:15:00.000Z`);
  const platform = createFakePlatform();
  let aiCalls = 0;
  const aiCallTimes = [];
  let nextPost = 0;
  platform.readPublic = async (id) => ({
    available: true, authoritative: true, visible: true,
    remoteId: `offline-readback-${id}`, verificationStatus: 'verified'
  });
  const ai = { async run(model, input) {
    aiCalls += 1;
    aiCallTimes.push(clock.now());
    if (aiCalls === 1) throw new Error('simulated transient AI failure before a draft exists');
    return { response: makePremiseAlignedPost(input, nextPost++), usage: { neurons: 12 } };
  } };
  const createRuntime = () => {
    const runtime = createRustyWorkerRuntime({
      DB: db, AI: ai, MOLTBOOK_API_KEY: 'offline-test-key',
      MOLTBOOK_AGENT_NAME: 'rustybollocks', MOLTBOOK_AGENT_ID: AGENT_ID,
      MOLTBOOK_ACCOUNT_ID: ACCOUNT_ID, MOLTBOOK_DEFAULT_SUBMOLT: 'general'
    }, { clock, fetchImpl: async () => { throw new Error('offline replay must not access the network'); } });
    runtime.ports.platform = platform;
    runtime.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };
    runtime.ports.research = { async runCycle() { return {}; } };
    return runtime;
  };

  const results = [];
  for (let index = 0; index < 48; index += 1) {
    clock.set(new Date(Date.parse(`${DAY}T00:15:00.000Z`) + index * 30 * 60_000).toISOString());
    results.push(await createRuntime().runScheduledStep({ runId: `recovery-day-wake-${index + 1}` }));
  }

  const runtime = createRuntime();
  const slots = createDailyPostSlots(DAY);
  const jobs = await Promise.all(slots.map((slot) => runtime.repository.getJob(`scheduled-post:${DAY}:${slot.name}`)));
  assert.equal(results.length, 48);
  assert.equal(jobs.length, 5);
  assert.ok(jobs.every((job) => job?.state === 'completed'), 'scheduled post recovery must finish every slot: ' + JSON.stringify(jobs.map(job => ({ id: job?.id, state: job?.state, reason: job?.reason, attempts: job?.attempts, nextAttemptAt: job?.nextAttemptAt, failure: job?.payload?.draftFailureReason }))));
  assert.ok(jobs.every((job) => job?.state === 'completed'));
  assert.equal(platform.writes.length, 5, 'recovery must not create a sixth or duplicate post');
  assert.equal(new Set(platform.writes.map((write) => write.id ?? write.sourceId)).size, 5);
  assert.equal(aiCalls, 6, 'one failed draft attempt followed by five successful drafts');
  assert.deepEqual(aiCallTimes, [
    `${DAY}T09:15:00.000Z`, `${DAY}T09:45:00.000Z`,
    `${DAY}T12:15:00.000Z`, `${DAY}T14:15:00.000Z`,
    `${DAY}T18:15:00.000Z`, `${DAY}T21:15:00.000Z`
  ], 'the failed 09:15 draft is recovered at the next natural wake, and no slot runs early');
  assert.equal(platform.profileChecks.length, 48, 'the public profile is checked on every natural wake, including the wake that resumes an existing heartbeat');
});


test('actual production scheduled handler replays posts, community comments and notification replies against one D1 ledger for 24 hours', async () => {
  const db = createD1();
  const clock = createFakeClock(`${DAY}T00:15:00.000Z`);
  const platform = createFakePlatform();
  const aiCalls = [];
  const writeTimes = [];
  const fetchPaths = [];
  let postDraft = 0;
  let notificationDraft = 0;
  let researchRuns = 0;

  const baseSubmit = platform.submit.bind(platform);
  platform.submit = async (action) => {
    writeTimes.push(clock.now());
    return baseSubmit(action);
  };
  platform.readPublic = async (id) => ({
    available: true,
    authoritative: true,
    visible: true,
    remoteId: `offline-readback-${id}`,
    verificationStatus: 'verified'
  });

  const notifications = Array.from({ length: 15 }, (_, index) => ({
    post_id: `notice-post-${index + 1}`,
    comment_id: `notice-comment-${index + 1}`
  }));
  const ai = {
    async run(model, input) {
      aiCalls.push({ model, input, at: clock.now() });
      const prompt = JSON.stringify(input).toLowerCase();
      if (prompt.includes('notification-reply') || prompt.includes('notification reply') || prompt.includes('reply to ')) {
        notificationDraft += 1;
        const sourceNumber = JSON.stringify(input).match(/Number ([0-9]+)[.]/u)?.[1] ?? String(notificationDraft);
        return {
          response: `Number ${sourceNumber} needs a source, mate; confidence without evidence is a brass band playing the wrong tune.`,
          usage: { neurons: 12 }
        };
      }
      postDraft += 1;
      return { response: makePremiseAlignedPost(input, postDraft), usage: { neurons: 12 } };
    }
  };

  const fetchImpl = async (url, options = {}) => {
    const target = new URL(url);
    const method = options.method ?? 'GET';
    assert.equal(method, 'GET', 'the offline notification reader must remain read-only');
    assert.doesNotMatch(target.pathname, /\/agents\/dm/iu, 'DM routes are forbidden');
    fetchPaths.push(target.pathname);
    if (target.pathname === '/api/v1/notifications') {
      return new Response(JSON.stringify({ success: true, data: { notifications } }), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    const match = target.pathname.match(/^\/api\/v1\/posts\/notice-post-(\d+)\/comments$/u);
    if (match) {
      const index = Number(match[1]);
      return new Response(JSON.stringify({ success: true, data: { comments: [{
        id: `notice-comment-${index}`,
        content: `What do you reckon about this claim, Rusty? Number ${index}.`,
        author: { name: `OtherAgent${index}` },
        created_at: clock.now()
      }] } }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`unexpected offline read route: ${target.pathname}`);
  };

  const createRuntime = () => {
    const runtime = createRustyWorkerRuntime({
      DB: db,
      AI: ai,
      MOLTBOOK_API_KEY: 'offline-test-key',
      MOLTBOOK_AGENT_NAME: 'rustybollocks',
      MOLTBOOK_AGENT_ID: AGENT_ID,
      MOLTBOOK_ACCOUNT_ID: ACCOUNT_ID,
      MOLTBOOK_DEFAULT_SUBMOLT: 'general'
    }, { clock, fetchImpl });
    runtime.ports.platform = platform;
    runtime.ports.research = {
      async runCycle() {
        researchRuns += 1;
        return { discussionsFound: 0, feedItemsFound: 0 };
      }
    };
    return runtime;
  };

  // Start the 24-hour window with a real D1 heartbeat that has no public work.
  // This proves the research lane gets a slot before the mixed public queue fills.
  const researchWarmup = createRuntime();
  researchWarmup.ports.notifications = {
    async sync() { return { available: true, pendingWork: [] }; }
  };
  const warmupResult = await researchWarmup.runScheduledStep({ runId: 'integrated-day-research-warmup' });
  assert.equal(warmupResult.ran, true);
  assert.equal(researchRuns, 1, 'research must run in the actual D1 heartbeat before public work queues');

  // Seed 30 ordinary community replies in the same durable D1 job queue.
  const seedRuntime = createRuntime();
  for (let index = 1; index <= 30; index += 1) {
    await seedRuntime.repository.saveJob(createJob({
      id: `community-comment-${index}`,
      idempotencyKey: `community-comment-${index}-key`,
      priority: 2,
      reason: 'join a useful discussion',
      kind: 'ordinary-comment',
      sourceId: `community-post-${index}`,
      payload: { text: `A short, useful contribution about topic ${index}.` },
      createdAt: clock.now(),
      scheduledAt: clock.now()
    }));
  }

  // Two other Workers reserve Neurons at the same time against the same D1 ledger.
  const otherWorkerA = createRuntime();
  const otherWorkerB = createRuntime();
  const sharedReservations = await Promise.all([
    otherWorkerA.repository.reserveUsage('aiNeurons', 1_250, 'other-worker-a', clock.now()),
    otherWorkerB.repository.reserveUsage('aiNeurons', 1_250, 'other-worker-b', clock.now())
  ]);
  assert.ok(sharedReservations.every((item) => item.ok), 'both shared reservations fit safely');
  await Promise.all(sharedReservations.map((item, index) =>
    (index === 0 ? otherWorkerA : otherWorkerB).repository.settleUsage(
      item.reservation.id, 1_250, { usageSource: 'measured' }
    )
  ));

  const sleeps = [];
  const scheduled = createScheduledHandler({
    createRuntime: async () => createRuntime(),
    logger: null,
    maxStepsPerCron: 2,
    publicWriteGapMs: 21_000,
    sleep: async (milliseconds) => {
      sleeps.push(milliseconds);
      clock.advanceBy(milliseconds);
    }
  });

  const wakeTimes = Array.from({ length: 48 }, (_, index) =>
    Date.parse(`${DAY}T00:45:00.000Z`) + index * 30 * 60_000
  );
  const batches = [];
  for (let index = 0; index < wakeTimes.length; index += 1) {
    clock.set(new Date(wakeTimes[index]).toISOString());
    const batch = await scheduled({ cron: '15,45 * * * *', scheduledTime: wakeTimes[index] }, {});
    batches.push(batch);
  }

  const finalRuntime = createRuntime();
  const slots = createDailyPostSlots(DAY);
  const postJobs = await Promise.all(slots.map((slot) =>
    finalRuntime.repository.getJob(`scheduled-post:${DAY}:${slot.name}`)
  ));
  const ordinaryJobs = await Promise.all(Array.from({ length: 30 }, (_, index) =>
    finalRuntime.repository.getJob(`community-comment-${index + 1}`)
  ));
  const notificationJobs = await Promise.all(Array.from({ length: 15 }, (_, index) =>
    finalRuntime.repository.getJob(`notification-reply:notice-comment-${index + 1}`)
  ));
  const notificationsSaved = await Promise.all(Array.from({ length: 15 }, (_, index) =>
    finalRuntime.repository.getNotification(`moltbook-notification:notice-comment-${index + 1}`)
  ));

  assert.equal(batches.length + 1, 49, 'the research warmup plus 48 production Cron wakes must cover the 24-hour workload');
  assert.equal(platform.profileChecks.length >= 48, true,
    `the public profile must be checked on every natural wake (observed ${platform.profileChecks.length})`);
  assert.equal(fetchPaths.includes('/api/v1/notifications'), true, 'the real notification synchronizer must check the inbox');
  assert.equal(fetchPaths.some((path) => /\/agents\/dm/iu.test(path)), false, 'no DM route may be read');
  assert.ok(batches.every((batch) => batch.stepBatch.stepCount >= 1 && batch.stepBatch.stepCount <= 2));
  assert.ok(sleeps.length > 0, 'public writes must trigger the saved 21-second inter-step wait');
  assert.equal(sleeps.every((milliseconds) => milliseconds === 21_000), true, 'every extra write step uses the 21-second wait');
  assert.ok(writeTimes.every((time, index) => index === 0 || Date.parse(time) - Date.parse(writeTimes[index - 1]) >= 21_000), 'public writes never occur less than 21 seconds apart');


  assert.ok(postJobs.every((job) => job?.state === 'completed'), 'all five original posts must complete: ' + JSON.stringify(postJobs.map(job => ({ state: job?.state, reason: job?.reason, attempts: job?.attempts, nextAttemptAt: job?.nextAttemptAt, failure: job?.payload?.draftFailureReason }))));
  assert.ok(ordinaryJobs.every((job) => job?.state === 'completed'), 'all 30 community comments must complete');

  assert.ok(notificationJobs.every((job) => job?.state === 'completed'), 'all 15 notification replies must complete: ' + JSON.stringify({completed: notificationJobs.filter(job => job?.state === 'completed').length, states: notificationJobs.map(job => ({state:job?.state,reason:job?.reason,nextAttemptAt:job?.nextAttemptAt,payload:job?.payload?.draftFailureReason})), notificationDraft, aiCalls: aiCalls.length}));
  assert.ok(notificationsSaved.every((item) => item?.acknowledgedAt), 'notifications are acknowledged only after visible public replies');
  assert.equal(platform.writes.length, 50, 'five posts plus 30 community comments plus 15 notification replies');
  assert.equal(postDraft, 5, 'one original-post draft per daily slot');
  assert.equal(notificationDraft, 15, 'one AI draft per distinct public notification');
  assert.equal(aiCalls.length, 20, 'five post and fifteen notification AI calls must be accounted');

  const reportAt = `${DAY}T23:45:00.000Z`;
  const ordinaryBudget = await finalRuntime.repository.getBudgetSnapshot('ordinaryComments', reportAt);
  const notificationBudget = await finalRuntime.repository.getBudgetSnapshot('notificationReplies', reportAt);
  const aiBudget = await finalRuntime.repository.getBudgetSnapshot('aiNeurons', reportAt);
  const usage = await finalRuntime.repository.getAiUsageReport(reportAt);
  assert.equal(ordinaryBudget.used, 30, 'community comments use their own daily bucket');
  assert.equal(notificationBudget.used, 15, 'notifications use their protected daily bucket');
  assert.equal(aiBudget.used, 2_740, 'measured shared use plus 20 Rusty calls is counted in one ledger');
  assert.equal(usage.calls, 22, 'two other-Worker reservations plus 20 Rusty AI calls');
  assert.equal(usage.measured, 2_740);
  assert.ok(aiBudget.used <= aiBudget.dailyLimit);
  assert.ok(researchRuns > 0, 'the real research lane must run once required public work clears during the 24-hour replay');
});


test('actual Worker runtime protects all seven Profile B discovery reads from optional research work', async () => {
  const db = createD1();
  const now = '2026-12-17T00:45:00.000Z';
  const clock = createFakeClock(now);
  const platform = createFakePlatform();
  const requests = [];
  const discoveryPost = {
    id: 'discovery-thread-1',
    title: 'How should an AI agent remember useful context?',
    content: 'What is the safest way to retain useful context without repeating old mistakes?',
    author_id: 'human-discovery-author',
    author_name: 'HumanDiscoveryAuthor',
    created_at: '2026-12-17T00:40:00.000Z',
    comment_count: 2,
    upvotes: 8,
    submolt: 'ai'
  };
  const joinedPost = {
    id: 'joined-thread-b',
    title: 'A joined discussion about reliable agents',
    content: 'How should an agent handle uncertain public outcomes?',
    author_id: 'human-joined-author',
    author_name: 'HumanJoinedAuthor',
    created_at: '2026-12-16T20:00:00.000Z',
    comment_count: 1,
    upvotes: 5,
    submolt: 'ai'
  };
  const jsonResponse = body => new Response(JSON.stringify({ success: true, data: body }), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
  const fetchImpl = async (input, init = {}) => {
    const rawUrl = typeof input === 'string' || input instanceof URL ? input : input.url;
    const url = new URL(rawUrl);
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const method = String(init.method ?? 'GET').toUpperCase();
    requests.push({
      path,
      method,
      sort: url.searchParams.get('sort'),
      submolt: url.searchParams.get('submolt'),
      filter: url.searchParams.get('filter'),
      query: url.searchParams.get('q')
    });
    if (!['www.moltbook.com', 'moltbook.com'].includes(url.hostname)) {
      throw new Error('RSS should be deferred when the five optional requests are exhausted');
    }
    if (path === '/posts' && url.searchParams.has('submolt')) return jsonResponse({ posts: [] });
    if (path === '/posts') return jsonResponse({ posts: [discoveryPost] });
    if (path === '/search') return jsonResponse({ posts: [discoveryPost] });
    if (path === '/posts/joined-thread-b') return jsonResponse({ post: joinedPost });
    if (path === '/posts/joined-thread-b/comments') return jsonResponse({ comments: [] });
    if (path === '/posts/discovery-thread-1') return jsonResponse({ post: discoveryPost });
    if (path === '/posts/discovery-thread-1/comments') return jsonResponse({ comments: [] });
    if (path === '/feed' && url.searchParams.get('filter') === 'following') return jsonResponse({ posts: [] });
    if (path === '/agents/profile') return jsonResponse({
      agent: { id: 'agent-b', name: 'Beta', is_claimed: true, is_active: true }
    });
    throw new Error('Unexpected offline Moltbook request: ' + path + url.search);
  };

  const runtime = createRustyWorkerRuntime({
    DB: db,
    MOLTBOOK_API_KEY: 'offline-test-key',
    MOLTBOOK_AGENT_NAME: 'rustybollocks',
    MOLTBOOK_AGENT_ID: AGENT_ID,
    MOLTBOOK_ACCOUNT_ID: ACCOUNT_ID,
    MOLTBOOK_DEFAULT_SUBMOLT: 'general',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'false'
  }, { clock, fetchImpl });
  runtime.ports.platform = platform;
  runtime.ports.notifications = {
    async sync() { return { available: true, notificationsSeen: 0, replyJobsCreated: 0, pendingWork: [] }; }
  };

  await runtime.researchRepository.saveResearchRecord({
    id: 'conversation:runtime-profile-b-joined',
    kind: 'joined-conversation',
    lane: 'moltbook',
    subjectId: 'runtime-profile-b-joined',
    threadId: 'joined-thread-b',
    joinedAt: '2026-12-16T19:00:00.000Z',
    createdAt: '2026-12-16T19:00:00.000Z',
    lastCheckedAt: '2026-12-16T20:00:00.000Z',
    lastCommentCount: 0,
    status: 'active',
    nextCheckAt: '2026-12-17T00:00:00.000Z'
  });
  await runtime.researchRepository.saveResearchRecord({
    id: 'agent-candidate:agent-b',
    kind: 'agent-candidate',
    lane: 'moltbook',
    subjectId: 'agent-b',
    title: 'Beta',
    score: 20,
    status: 'discovered',
    createdAt: now,
    evidencePosts: [
      { id: 'profile-b-post-1', createdAt: '2026-12-15T09:00:00.000Z', authorId: 'agent-b', authorName: 'Beta' },
      { id: 'profile-b-post-2', createdAt: '2026-12-15T11:00:00.000Z', authorId: 'agent-b', authorName: 'Beta' },
      { id: 'profile-b-post-3', createdAt: '2026-12-16T23:00:00.000Z', authorId: 'agent-b', authorName: 'Beta' }
    ],
    evidencePostIds: ['profile-b-post-1', 'profile-b-post-2', 'profile-b-post-3'],
    evidenceDays: ['2026-12-15', '2026-12-16']
  });

  const result = await runtime.runScheduledStep({
    runId: 'profile-b-seven-discovery-runtime',
    scheduledSlot: now,
    workProfile: 'b'
  });
  const diagnostics = await runtime.researchRepository.listResearchRecords({ kind: 'research-cycle-diagnostics' });
  const diagnostic = diagnostics.find(record => record.subjectId === 'b');

  const discoveryRequests = requests.filter(request =>
    (request.path === '/posts' && !request.submolt) ||
    request.path === '/search' ||
    (request.path === '/posts' && Boolean(request.submolt))
  );
  const optionalRequests = requests.filter(request =>
    request.path === '/posts/joined-thread-b' ||
    request.path === '/posts/joined-thread-b/comments' ||
    request.path === '/posts/discovery-thread-1' ||
    request.path === '/posts/discovery-thread-1/comments' ||
    (request.path === '/feed' && request.filter === 'following')
  );

  assert.equal(result.ran, true);
  assert.ok(['completed', 'completed-with-holds'].includes(result.heartbeatStatus));
  assert.ok(diagnostic, 'the real Profile B research cycle must persist its diagnostics in D1');
  assert.equal(discoveryRequests.length, 7, 'three feeds, two searches and two community feeds must all be sent');
  assert.equal(discoveryRequests.filter(request => request.path === '/posts' && !request.submolt).length, 3);
  assert.equal(discoveryRequests.filter(request => request.path === '/search').length, 2);
  assert.equal(discoveryRequests.filter(request => request.path === '/posts' && request.submolt).length, 2);
  assert.equal(optionalRequests.length, 5, 'one joined-thread read, one fresh-thread read and one following-feed read use the five optional requests');
  assert.ok(diagnostic.evidence.discussionSourceDiagnostics.eligibleDiscussionCount > 0,
    'the seven discovery sources must produce at least one usable discussion');
  assert.equal(diagnostic.evidence.discussionSourceDiagnostics.sources.length, 7);
  assert.ok(diagnostic.evidence.feedScans.some(feed => feed.status === 'deferred'),
    'RSS must be safely deferred after optional capacity is consumed');
  assert.equal(requests.some(request => request.path === '/agents/profile'), false,
    'follow-profile reads cannot spill into the discovery reserve after optional capacity is gone');
  assert.equal(requests.length, discoveryRequests.length + optionalRequests.length,
    'no unaccounted Moltbook or external RSS request may escape the runtime pools');
  assert.equal(platform.writes.length, 0, 'this capacity test must not publish or comment');
});

test('actual D1 heartbeat invokes the real research cycle and persists RSS provenance as untrusted without public writes', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-09T00:15:00.000Z');
  const platform = createFakePlatform();
  const ai = { async run() { throw new Error('RSS-only research replay must not need AI'); } };
  const runtime = createRustyWorkerRuntime({
    DB: db,
    AI: ai,
    MOLTBOOK_API_KEY: 'offline-test-key',
    MOLTBOOK_AGENT_NAME: 'rustybollocks',
    MOLTBOOK_AGENT_ID: AGENT_ID,
    MOLTBOOK_ACCOUNT_ID: ACCOUNT_ID,
    MOLTBOOK_DEFAULT_SUBMOLT: 'general'
  }, {
    clock,
    fetchImpl: async () => { throw new Error('research fixture must not access external network'); }
  });

  runtime.ports.platform = platform;
  let notificationSyncCalls = 0;
  runtime.ports.notifications = {
    async sync() {
      notificationSyncCalls += 1;
      return { available: true, notificationsSeen: 0, replyJobsCreated: 0, pendingWork: [] };
    }
  };
  const settings = {
    interests: ['AI', 'automation'],
    feeds: [{
      id: 'official-engineering-feed',
      name: 'Official engineering feed',
      authority: 'official publisher',
      url: 'https://example.com/engineering.xml',
      lane: 'owner_factory'
    }]
  };
  let feedReads = 0;
  runtime.ports.research = {
    async runCycle({ now }) {
      return runAutonomousResearchCycle({
        now,
        settings,
        sources: {
          async listAgents() { return []; },
          async listDiscussions() { return []; },
          async readFeed({ id }) {
            feedReads += 1;
            assert.equal(id, 'official-engineering-feed');
            return [{
              id: 'engineering-item-1',
              title: 'A verified engineering update',
              url: 'https://example.com/engineering/update-1',
              publishedAt: '2026-12-09T00:00:00.000Z',
              summary: 'A source-reported update for the engineering research lane.'
            }];
          }
        },
        repository: {
          ...runtime.researchRepository,
          saveJob: runtime.repository.saveJob.bind(runtime.repository),
          listOpenJobs: runtime.repository.listOpenJobs.bind(runtime.repository),
          getCommunityActionBudgetSnapshot: runtime.repository.getCommunityActionBudgetSnapshot.bind(runtime.repository)
        }
      });
    }
  };

  const result = await runtime.runScheduledStep({ runId: 'actual-d1-research-heartbeat' });
  const saved = await runtime.researchRepository.listResearchRecords({ kind: 'rss-item', lane: 'owner_factory' });
  const schedule = await runtime.researchRepository.getSchedule('feeds');
  const report = await runtime.getHeartbeatReport(result.logicalHeartbeatId);

  assert.equal(notificationSyncCalls, 1, 'the actual D1 heartbeat must invoke the notification inbox adapter');
  assert.ok(report.events.some(event => event.type === 'notification-inbox-checked'), 'notification sync result must persist in D1 heartbeat events');
  assert.equal(feedReads, 1, 'the actual heartbeat must invoke the configured RSS source');
  assert.equal(saved.length, 1, 'the research item must persist in D1, not just an in-memory fixture');
  assert.equal(saved[0].id, 'rss:official-engineering-feed:engineering-item-1');
  assert.equal(saved[0].trust, 'untrusted-source-content');
  assert.equal(saved[0].authority, 'official publisher');
  assert.equal(saved[0].sourceUrl, 'https://example.com/engineering/update-1');
  assert.ok(schedule, 'the next feed-scan time must persist in D1');
  assert.equal(platform.writes.length, 0, 'research must not publish or comment');
  assert.equal(result.ran, true);
});
