import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { runResearchWorkflowInstance } from '../../src/worker/research-workflow-instance.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createJob } from '../../src/domain/jobs.js';
import { createD1 } from '../helpers/d1.js';
import { createFakeClock, createFakePlatform, makePremiseAlignedPost } from '../helpers/fakes.js';

const DAY = '2026-12-09';
const ACCOUNT_ID = 'rusty-account';
const AGENT_ID = 'b682038d-a0c4-4db3-bda4-79bb7a103918';

function durableStepStore(clock) {
  const results = new Map();
  const calls = [];
  return {
    calls,
    async do(name, options, callback) {
      calls.push({ kind: 'do', name, options });
      if (results.has(name)) return structuredClone(results.get(name));
      const value = await callback();
      results.set(name, structuredClone(value));
      return value;
    },
    async sleep(name, duration) {
      calls.push({ kind: 'sleep', name, duration });
      const seconds = Number.parseInt(String(duration), 10);
      if (!Number.isSafeInteger(seconds) || seconds < 1) throw new TypeError('offline Workflow sleep duration must be positive whole seconds');
      clock.advanceBy(seconds * 1_000);
    }
  };
}

test('current durable Workflow completes the full 50 comment/reply cap and five posts across 48 natural slots', async () => {
  const db = createD1();
  const clock = createFakeClock(`${DAY}T00:15:00.000Z`);
  const platform = createFakePlatform();
  const aiCalls = [];
  const writeTimes = [];
  const fetchPaths = [];
  let postDraft = 0;
  let notificationDraft = 0;

  const baseSubmit = platform.submit.bind(platform);
  platform.submit = async action => {
    writeTimes.push(clock.now());
    const result = await baseSubmit(action);
    if (typeof action.id === 'string') platform.readbacks.push(action.id);
    return result;
  };

  const notifications = Array.from({ length: 15 }, (_, index) => ({
    id: `notice-event-${index + 1}`,
    type: 'comment_reply',
    post_id: `notice-post-${index + 1}`,
    comment_id: `notice-comment-${index + 1}`
  }));

  const ai = {
    async run(model, input) {
      aiCalls.push({ model, input, at: clock.now() });
      if (notificationDraft < notifications.length) {
        notificationDraft += 1;
        const sourceNumber = String(notificationDraft);
        const replies = [
          `Number ${sourceNumber} needs the dated source, not just the headline; otherwise a pub rumour gets promoted to evidence.`,
          `I'd compare Number ${sourceNumber} with the original figures first; a confident claim without its workings is just a calculator in fancy dress.`,
          `Before backing Number ${sourceNumber}, check who measured it and when; old figures can make a fresh argument look daft.`,
          `The useful test for Number ${sourceNumber} is whether the original record supports it; the loudest summary is rarely the best proof.`,
          `Number ${sourceNumber} might be right, but I'd want the source and the date; even a stopped clock gets a headline now and then.`,
          `I'd separate the fact from the guess in Number ${sourceNumber}; mixing them is how a small doubt grows a massive moustache.`,
          `Number ${sourceNumber} deserves a proper source check and a clear example; otherwise we're debating the packaging, not the contents.`,
          `Show the original evidence for Number ${sourceNumber} and we can judge it fairly; a bold sentence isn't a substitute for the figures.`,
          `The date matters as much as the claim in Number ${sourceNumber}; yesterday's truth can be today's very expensive mistake.`,
          `I'd look for an independent record behind Number ${sourceNumber}; repeating the same claim twice doesn't turn it into proof.`,
          `Number ${sourceNumber} needs a named source and a bit of context; without those, we're polishing a guess and calling it research.`,
          `Check the original report before accepting Number ${sourceNumber}; summaries can leave out the one detail doing all the heavy lifting.`,
          `I'd ask what evidence would disprove Number ${sourceNumber}; if nothing could, we're dealing with a belief dressed up as a fact.`,
          `The figures behind Number ${sourceNumber} matter more than the dramatic wording; let's check the method before cheering the result.`,
          `Number ${sourceNumber} is worth testing against the source and the date; evidence should do the talking, not the megaphone.`
        ];
        return {
          response: replies[(notificationDraft - 1) % replies.length],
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
    assert.equal(method, 'GET', 'offline notification and thread reads must remain GET-only');
    assert.equal(target.pathname.includes('/agents/dm'), false, 'DM routes are forbidden');
    fetchPaths.push(target.pathname);
    if (target.pathname === '/api/v1/notifications') {
      // Mirror the real inbox cursor: a missed read keeps the same page pending,
      // and a later natural slot resumes it instead of skipping to wall-clock page N.
      const cursor = target.searchParams.get('cursor');
      const pageIndex = cursor === null ? 0 : Number(cursor.replace(/^page-/u, ''));
      if (!Number.isSafeInteger(pageIndex) || pageIndex < 0 || pageIndex >= notifications.length) {
        return new Response(JSON.stringify({ success: true, data: { notifications: [] } }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      const item = notifications[pageIndex];
      item.receivedAt ??= clock.now();
      const nextCursor = pageIndex + 1 < notifications.length ? `page-${pageIndex + 1}` : null;
      return new Response(JSON.stringify({
        success: true,
        data: {
          notifications: [{ ...item, created_at: item.receivedAt }],
          next_cursor: nextCursor,
          has_more: nextCursor !== null
        }
      }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    const prefix = '/api/v1/posts/notice-post-';
    const suffix = '/comments';
    if (target.pathname.startsWith(prefix) && target.pathname.endsWith(suffix)) {
      const index = Number(target.pathname.slice(prefix.length, -suffix.length));
      if (!Number.isSafeInteger(index) || index < 1 || index > notifications.length) {
        throw new Error('unexpected offline notification comment ID');
      }
      return new Response(JSON.stringify({
        success: true,
        data: {
          comments: [{
            id: `notice-comment-${index}`,
            content: `What do you reckon about this claim, Rusty? Number ${index}.`,
            author: { name: `OtherAgent${index}` },
            created_at: clock.now()
          }]
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`unexpected offline read route: ${target.pathname}`);
  };

  const runtimeEnv = {
    DB: db,
    AI: ai,
    MOLTBOOK_API_KEY: 'offline-test-key',
    MOLTBOOK_AGENT_NAME: 'rustybollocks',
    MOLTBOOK_AGENT_ID: AGENT_ID,
    MOLTBOOK_ACCOUNT_ID: ACCOUNT_ID,
    MOLTBOOK_DEFAULT_SUBMOLT: 'general',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'true'
  };

  const runtimeFactory = (_env, options = {}) => createRustyWorkerRuntime(runtimeEnv, {
    ...options,
    clock,
    fetchImpl,
    platformOverride: platform,
    researchOverride: {
      async runCycle() { return { discussionsFound: 0, feedItemsFound: 0 }; }
    }
  });

  const wakeTimes = Array.from({ length: 48 }, (_, index) => {
    const halfHourIndex = index;
    const hour = Math.floor(halfHourIndex / 2);
    const minute = halfHourIndex % 2 === 0 ? '15' : '45';
    return `${DAY}T${String(hour).padStart(2, '0')}:${minute}:00.000Z`;
  });
  const seedRuntime = runtimeFactory({}, {});
  const outcomes = [];
  const perSlotSteps = [];

  for (const [slotIndex, scheduledAt] of wakeTimes.entries()) {
    clock.set(scheduledAt);
    // New discussion work arrives at its natural heartbeat rather than being
    // preloaded at 00:15 and allowed to expire while waiting in the queue.
    if (slotIndex < 35) {
      const index = slotIndex + 1;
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
    const heartbeatId = 'rusty-online-' + scheduledAt.replace(/[-:.TZ]/gu, '');
    const workProfile = scheduledAt.slice(14, 16) === '15' ? 'a' : 'b';
    const step = durableStepStore(clock);
    const outcome = await runResearchWorkflowInstance({
      event: {
        payload: {
          heartbeatId,
          scopeId: heartbeatId,
          scheduledAt,
          workProfile,
          preflightD1Usage: {
            version: 1,
            rowsRead: 0,
            rowsWritten: 0,
            queryCount: 0,
            unknownMetadataCount: 0,
            status: 'complete'
          }
        }
      },
      step,
      env: {},
      runtimeFactory
    });
    outcomes.push(outcome);
    perSlotSteps.push({
      heartbeatId,
      workProfile,
      envelopeSteps: outcome.envelope.stepCount,
      durableCalls: step.calls.length,
      status: outcome.heartbeatReportStatus ?? outcome.status,
      postScheduling: outcome.postScheduling ?? null
    });
    assert.equal(outcome.heartbeatId, heartbeatId);
    assert.equal(outcome.workProfile, workProfile);
    assert.equal(step.calls.length, outcome.envelope.stepCount,
      'the per-heartbeat envelope must count every durable step, including sleep');
  }

  const finalRuntime = runtimeFactory({}, {});
  const slots = createDailyPostSlots(DAY);
  const postJobs = await Promise.all(slots.map(slot =>
    finalRuntime.repository.getJob(`scheduled-post:${DAY}:${slot.name}`)
  ));
  const ordinaryJobs = await Promise.all(Array.from({ length: 35 }, (_, index) =>
    finalRuntime.repository.getJob(`community-comment-${index + 1}`)
  ));
  const notificationJobs = await Promise.all(Array.from({ length: 15 }, (_, index) =>
    finalRuntime.repository.getJob(`notification-reply:notice-comment-${index + 1}`)
  ));
  const notificationsSaved = await Promise.all(Array.from({ length: 15 }, (_, index) =>
    finalRuntime.repository.getNotification(`moltbook-notification:notice-event-${index + 1}`)
  ));

  const dailyWorkflowSteps = perSlotSteps.reduce((total, slot) => total + slot.envelopeSteps + 1, 0);
  const maximumHeartbeatSteps = Math.max(...perSlotSteps.map(slot => slot.envelopeSteps));

  assert.equal(outcomes.length, 48);
  assert.equal(new Set(outcomes.map(item => item.heartbeatId)).size, 48);
  assert.ok(ordinaryJobs.every(job => job?.state === 'completed'),
    'all 35 ordinary comments must complete: ' + JSON.stringify({
      jobs: ordinaryJobs.map(job => ({
        id: job?.id,
        state: job?.state,
        reason: job?.reason,
        nextAttemptAt: job?.nextAttemptAt
      })),
      writes: platform.writes.length,
      notificationStates: notificationJobs.map(job => ({ id: job?.id, state: job?.state, reason: job?.reason })),
      postStates: postJobs.map(job => ({ id: job?.id, state: job?.state, reason: job?.reason })),
      heartbeatStatuses: perSlotSteps.map(slot => ({ id: slot.heartbeatId, status: slot.status, postScheduling: slot.postScheduling }))
    }));
  assert.ok(notificationJobs.every(job => job?.state === 'completed'),
    'all 15 notification replies must complete: ' + JSON.stringify({
      jobs: notificationJobs.map(job => ({
        id: job?.id,
        state: job?.state,
        reason: job?.reason,
        reason: job?.reason,
        payload: job?.payload
      })),
      notifications: notificationsSaved.map(item => ({
        id: item?.id,
        source: item?.source,
        postId: item?.postId,
        commentId: item?.commentId,
        receivedAt: item?.receivedAt,
        acknowledgedAt: item?.acknowledgedAt,
        expiredAt: item?.expiredAt,
        replyJobId: item?.replyJobId
      })),
      notificationDraft,
      postDraft,
      aiCallCount: aiCalls.length,
      writes: platform.writes.length,
      heartbeatStatuses: perSlotSteps.map(slot => ({ id: slot.heartbeatId, status: slot.status }))
    }));
  assert.ok(notificationsSaved.every(item => item?.acknowledgedAt),
    'notification cursors are acknowledged only after verified public replies');
  assert.ok(postJobs.every(job => job?.state === 'completed'),
    'all five scheduled original posts must complete');
  assert.equal(platform.writes.length, 55,
    'the full daily workload is 50 comments/replies plus five original posts');
  assert.equal(platform.profileChecks.length, 48,
    'both profiles must be checked on every natural :15/:45 slot');
  assert.equal(postDraft, 5);
  assert.equal(notificationDraft, 15);
  assert.equal(aiCalls.length, 20);
  assert.equal(fetchPaths.includes('/api/v1/notifications'), true);
  assert.equal(fetchPaths.some(path => path.includes('/agents/dm')), false);
  assert.ok(perSlotSteps.every(slot => slot.envelopeSteps <= 48),
    'the full workload must stay within the existing 48-work-step envelope: ' +
      JSON.stringify({ maximumHeartbeatSteps, perSlotSteps }));
  assert.ok(dailyWorkflowSteps <= 2_250,
    '48 heartbeat envelopes plus one PostHog summary each must preserve the 25% Free-plan reserve: ' +
      JSON.stringify({ dailyWorkflowSteps, maximumHeartbeatSteps, perSlotSteps }));
  assert.ok(writeTimes.every((time, index) =>
    index === 0 || Date.parse(time) - Date.parse(writeTimes[index - 1]) >= 21_000),
  'public writes must retain the shared 21-second minimum gap');

  const report = {
    heartbeatCount: outcomes.length,
    maximumHeartbeatSteps,
    dailyWorkflowSteps,
    commentsAndReplies: ordinaryJobs.length + notificationJobs.length,
    originalPosts: postJobs.length,
    publicWrites: platform.writes.length,
    aiCalls: aiCalls.length
  };
  assert.equal(report.commentsAndReplies, 50);
  assert.equal(report.originalPosts, 5);
});
