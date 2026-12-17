import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createJob } from '../../src/domain/jobs.js';
import { createScheduledHandler } from '../../src/worker/scheduled-handler.js';
import { runAutonomousResearchCycle } from '../../src/research/research-cycle.js';
import { createD1 } from '../helpers/d1.js';
import { createFakeClock, createFakePlatform, makePremiseAlignedPost } from '../helpers/fakes.js';

const DAY = '2026-12-17';
const ACCOUNT_ID = 'rusty-account';
const AGENT_ID = 'b682038d-a0c4-4db3-bda4-79bb7a103918';

test('integrated 24-hour actual-runtime workload follows 48 natural :15/:45 Cron wakes and persists public readbacks and notification cursors', async () => {
  const db = createD1();
  const clock = createFakeClock(`${DAY}T00:15:00.000Z`);
  const platform = createFakePlatform();
  const aiCalls = [];
  const writeTimes = [];
  const fetchPaths = [];
  let postDraft = 0;
  let notificationDraft = 0;
  let researchRuns = 0;
  const researchProfiles = [];
  const poolUsage = [];
  const notificationCursors = [];
  const commentPageCursors = [];
  const readbackIds = [];
  let feedReads = 0;
  const feedReadWakes = [];
  let agentScans = 0;
  let followingOverviewReads = 0;

  const baseSubmit = platform.submit.bind(platform);
  platform.submit = async (action) => {
    writeTimes.push(clock.now());
    return baseSubmit(action);
  };
  platform.readPublic = async (id) => {
    readbackIds.push(id);
    return {
      available: true,
      authoritative: true,
      visible: true,
      remoteId: 'offline-readback-' + id,
      verificationStatus: 'verified'
    };
  };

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
      const cursor = target.searchParams.get('cursor');
      notificationCursors.push(cursor);
      const pageItems = cursor === 'notification-page-2' ? notifications.slice(10) : notifications.slice(0, 10);
      const page = cursor === 'notification-page-2'
        ? { notifications: pageItems, has_more: false }
        : { notifications: pageItems, has_more: true, next_cursor: 'notification-page-2' };
      return new Response(JSON.stringify({ success: true, data: page }), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    const match = target.pathname.match(/^\/api\/v1\/posts\/notice-post-(\d+)\/comments$/u);
    if (match) {
      const index = Number(match[1]);
      const cursor = target.searchParams.get('cursor');
      commentPageCursors.push({ postId: 'notice-post-' + index, cursor });
      if (index === 1 && !cursor) {
        return new Response(JSON.stringify({
          success: true,
          data: { comments: [], has_more: true, next_cursor: 'comment-page-2' }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify({
        success: true,
        data: {
          comments: [{
            id: 'notice-comment-' + index,
            content: 'What do you reckon about this claim, Rusty? Number ' + index + '.',
            author: { name: 'OtherAgent' + index },
            created_at: clock.now()
          }],
          has_more: false
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error('unexpected offline read route: ' + target.pathname);
  };

  const researchSettings = {
    interests: ['AI', 'automation'],
    ownAgentId: AGENT_ID,
    ownAgentName: 'Rusty',
    followProfileChecksPerCycle: 1,
    feeds: [{
      id: 'official-engineering-feed',
      name: 'Official engineering feed',
      authority: 'official publisher',
      url: 'https://example.com/engineering.xml',
      lane: 'owner_factory'
    }]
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
    const researchRepository = {
      ...runtime.researchRepository,
      saveJob: runtime.repository.saveJob.bind(runtime.repository),
      listOpenJobs: runtime.repository.listOpenJobs.bind(runtime.repository),
      getCommunityActionBudgetSnapshot: runtime.repository.getCommunityActionBudgetSnapshot.bind(runtime.repository)
    };
    runtime.ports.research = {
      async runCycle({ now, workProfile }) {
        const wakeIndex = researchRuns++;
        researchProfiles.push(workProfile);
        const optional = { limit: 5, used: 0, remaining: 5 };
        const discovery = { limit: 7, used: 0, remaining: 7 };
        let budgetErrors = 0;
        const spend = (pool, amount, lane) => {
          if (pool.remaining < amount) {
            budgetErrors += 1;
            const error = new Error(lane + ' request was not sent because its reserved pool was exhausted');
            error.code = 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED';
            error.notSent = true;
            throw error;
          }
          pool.remaining -= amount;
          pool.used += amount;
        };
        const discussion = {
          id: 'discussion-' + workProfile + '-' + wakeIndex,
          title: 'A useful discussion about durable agent state',
          summary: 'How should an agent preserve a cursor after a failed page and continue without losing useful context?',
          tags: ['AI', 'automation'],
          activityScore: 9,
          createdAt: now,
          commentCount: 2,
          submolt: 'technology',
          url: 'https://www.moltbook.com/post/discussion-' + workProfile + '-' + wakeIndex,
          authorId: 'other-agent',
          authorName: 'OtherAgent'
        };
        const hasFreshDiscussion = workProfile === 'b' || wakeIndex % 4 === 0;
        const summary = await runAutonomousResearchCycle({
          now,
          workProfile,
          settings: researchSettings,
          sources: {
            getBudgetSnapshot: () => ({ ...optional }),
            getDiscussionDiscoveryBudgetSnapshot: () => ({ ...discovery }),
            async listDiscussions() {
              for (let request = 0; request < 7; request += 1) spend(discovery, 1, 'discussion-discovery');
              return hasFreshDiscussion ? [discussion] : [];
            },
            async listJoinedDiscussions() {
              // On the first A wake, existing joined-thread checks consume
              // three optional requests; the useful fresh thread still gets
              // its protected two-request read, so RSS must defer safely.
              if (workProfile === 'a' && wakeIndex === 0) {
                spend(optional, 3, 'joined-discussion-review');
              }
              return [];
            },
            async getDiscussionThread(id) {
              spend(optional, 2, 'discussion-thread');
              return {
                available: true,
                post: {
                  id,
                  title: discussion.title,
                  content: discussion.summary,
                  author_id: discussion.authorId,
                  author_name: discussion.authorName
                },
                comments: []
              };
            },
            async listAgents() {
              agentScans += 1;
              spend(optional, 1, 'agent-discovery');
              return [];
            },
            async getFollowingOverview() {
              followingOverviewReads += 1;
              spend(optional, 1, 'following-overview');
              return { complete: true, observedAgentNames: [] };
            },
            async getAgentProfile(name) {
              spend(optional, 1, 'follow-profile');
              return { agent: { id: 'agent-' + String(name).toLowerCase(), name, is_claimed: true, is_active: true } };
            },
            async readFeed({ id }) {
              feedReads += 1;
              feedReadWakes.push({ wakeIndex, profile: workProfile });
              spend(optional, 1, 'rss-feed');
              assert.equal(id, 'official-engineering-feed');
              return [{
                id: 'engineering-item-' + wakeIndex,
                title: 'A verified engineering update',
                url: 'https://example.com/engineering/update-' + wakeIndex,
                publishedAt: now,
                summary: 'A source-reported engineering update for the research lane.'
              }];
            }
          },
          repository: researchRepository
        });
        poolUsage.push({
          profile: workProfile,
          optionalUsed: optional.used,
          optionalRemaining: optional.remaining,
          discoveryUsed: discovery.used,
          discoveryRemaining: discovery.remaining,
          budgetErrors,
          warnings: summary.warnings ?? []
        });
        return summary;
      }
    };
    return runtime;
  };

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
    Date.parse(DAY + 'T00:15:00.000Z') + index * 30 * 60_000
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

  assert.equal(batches.length, 48, 'the acceptance window must use the production 15,45 UTC schedule: 48 wakes in 24 hours');
  assert.equal(platform.profileChecks.length >= 48, true,
    `the public profile must be checked on every natural wake (observed ${platform.profileChecks.length})`);
  assert.equal(fetchPaths.includes('/api/v1/notifications'), true, 'the real notification synchronizer must check the inbox');
  assert.equal(researchRuns, 48, 'the real research cycle must run on each of the 48 natural schedule wakes');
  assert.equal(researchProfiles.filter(profile => profile === 'a').length, 24);
  assert.equal(researchProfiles.filter(profile => profile === 'b').length, 24);
  assert.equal(poolUsage.length, 48);
  assert.ok(poolUsage.every(item => item.optionalUsed <= 5 && item.discoveryUsed <= 7 && item.budgetErrors === 0),
    'each wake must stay within its five optional and seven discovery requests without a doomed over-budget call');
  assert.ok(poolUsage.filter(item => item.profile === 'b').every(item => item.discoveryUsed === 7),
    'Profile B must use its full protected seven-request discovery pool on every due research wake');
  assert.ok(agentScans > 0, 'deferred agent discovery must make progress on later eligible wakes');
  assert.ok(followingOverviewReads > 0, 'follow planning must make progress without exceeding the optional pool');
  assert.ok(feedReads > 0, 'deferred RSS work must be retried and make progress on later natural wakes');
  assert.equal(feedReadWakes[0].wakeIndex, 2,
    'the first A wake defers RSS after protecting its useful thread read; the next natural A wake retries the feed');
  assert.ok(notificationCursors.includes('notification-page-2'),
    'the second notification page must be read using the cursor saved by an earlier runtime instance');
  assert.ok(commentPageCursors.some(item => item.postId === 'notice-post-1' && item.cursor === 'comment-page-2'),
    'the second comment page must be resumed from its persisted per-post cursor');
  assert.equal(readbackIds.length, 50, 'every public write must use the authoritative readback path');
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

  assert.equal(await finalRuntime.repository.getNotificationPageCursor(), null,
    'the notification cursor must be cleared only after both pages are fully processed');
  const savedCommentCursor = await finalRuntime.repository.getNotificationCommentPageState('notice-post-1');
  assert.equal(savedCommentCursor?.cursor ?? null, null, 'the per-post cursor must clear after the second comment page is processed');
  assert.ok(savedCommentCursor?.processedCommentIds?.includes('notice-comment-1'),
    'the processed comment ID must survive runtime restarts');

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
  assert.equal(researchRuns, 48, 'the actual research lane must complete on all production-schedule wakes');
});


