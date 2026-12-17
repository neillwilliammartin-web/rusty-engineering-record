import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createJob } from '../../src/domain/jobs.js';
import { createScheduledHandler } from '../../src/worker/scheduled-handler.js';
import { runAutonomousResearchCycle } from '../../src/research/research-cycle.js';
import { createD1 } from '../helpers/d1.js';
import { createFakeClock, createFakePlatform } from '../helpers/fakes.js';

const DAY = '2026-12-17';
const ACCOUNT_ID = 'rusty-account';
const AGENT_ID = 'b682038d-a0c4-4db3-bda4-79bb7a103918';

function makeIntegratedQualityPost(sourceText) {
  const source = JSON.parse(sourceText);
  const premise = String(source.ideaPremise ?? '').toLowerCase();
  if (premise.includes('kettle')) {
    return 'Remember, the kettle has more authority than the calendar; otherwise nobody gets a proper break.';
  }
  if (premise.includes('taxi')) {
    return 'Remember, the parking meter has more authority than the taxi; otherwise each passenger pays for a mystery tour.';
  }
  if (premise.includes('training course')) {
    return 'The office map has filed a complaint about the training course; otherwise the certificate remains missing.';
  }
  if (premise.includes('finance influencer')) {
    return 'Remember, the spreadsheet has more authority than the influencer; otherwise hobbies disappear before payday.';
  }
  if (premise.includes('jar lid')) {
    return 'The jar’s strongest lid has resisted every household negotiation; without legal counsel, the cupboard won’t budge.';
  }
  const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'when', 'where', 'what', 'how', 'who', 'why', 'have', 'has', 'had', 'its', 'their', 'they', 'them', 'your', 'you', 'our', 'will', 'would', 'could', 'should', 'before', 'after', 'every', 'more', 'than', 'then', 'still', 'only', 'just', 'very', 'really', 'about', 'because', 'while', 'over', 'under', 'need', 'needs', 'make', 'makes', 'become', 'becomes', 'staff', 'idea', 'thing', 'things', 'people', 'person', 'someone', 'something', 'world', 'life', 'time', 'day', 'way', 'good', 'bad', 'new', 'old', 'proper', 'one', 'two', 'three', 'maybe', 'post', 'slot', 'ingredient', 'write', 'original', 'seed', 'ordinary', 'comment', 'actual', 'discussion', 'useful', 'point', 'reply', 'first', 'join', 'rusty', 'thread', 'respond', 'real']);
  const sourceTerms = [...new Set((String(source.ideaSeed ?? '') + ' ' + String(source.ideaPremise ?? ''))
    .toLowerCase().match(/[a-z]{4,}/gu) ?? [])].filter(word => !stopWords.has(word));
  if (sourceTerms.length < 2) throw new TypeError('full-day post fixture requires two concrete approved source terms');
  return 'Remember, ' + sourceTerms[0] + ' ' + sourceTerms[1] +
    ' need an office form; otherwise paperwork has more authority than the result.';

}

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
  const notificationPageSamples = [];
  const notificationSyncSummaries = [];
  const commentPageCursors = [];
  const readbackIds = [];
  const feedReads = [];
  const feedScanSummaries = [];
  let agentScans = 0;
  let followingOverviewReads = 0;

  const baseSubmit = platform.submit.bind(platform);
  const submittedIds = new Set();
  platform.submit = async (action) => {
    writeTimes.push(clock.now());
    submittedIds.add(action.id);
    return baseSubmit(action);
  };
  platform.readPublic = async (id, intent, submission) => {
    const visible = submittedIds.has(id);
    readbackIds.push({ id, kind: intent?.kind ?? null, hadSubmission: Boolean(submission), visible });
    return {
      available: true,
      authoritative: true,
      visible,
      ...(visible ? { remoteId: 'offline-readback-' + id } : {}),
      verificationStatus: visible ? 'verified' : 'not-found',
      verified: visible
    };
  };

  const notifications = Array.from({ length: 15 }, (_, index) => ({
    id: `notification-${index + 1}`,
    type: 'comment',
    post_id: `notice-post-${index + 1}`,
    comment_id: `notice-comment-${index + 1}`,
    created_at: clock.now()
  }));
  let lastApprovedPostPrompt = null;
  let lastAiError = null;
  const ai = {
    async run(model, input) {
      try {
        aiCalls.push({ model, input, at: clock.now() });
        const userMessages = Array.isArray(input?.messages)
          ? input.messages.filter(message => message?.role === 'user')
          : [];
        const asPromptText = value => typeof value === 'string'
          ? value
          : value && typeof value === 'object' ? JSON.stringify(value) : '';
        const userText = asPromptText(input?.user) || asPromptText(input?.prompt) ||
          String(userMessages.at(-1)?.content ?? userMessages[0]?.content ?? '');
        const normalized = userText.toLowerCase();

        if (/verification challenge|solve (?:the )?challenge/iu.test(normalized)) {
          throw new Error('AI-backed verification challenge solving is excluded from the offline workload proof');
        }

      if (normalized.includes('notification-reply') ||
          normalized.includes('notification reply') ||
          normalized.includes('reply to ')) {
        notificationDraft += 1;
        const sourceNumber = Number(userText.match(/Number ([0-9]+)[.]/u)?.[1] ?? notificationDraft);
        const replyDrafts = [
          `Number ${sourceNumber}'s claim needs a source, mate; confidence without evidence is a brass band playing the wrong tune.`,
          `A screenshot for Number ${sourceNumber} isn't the original, mate; where's the source?`,
          `Number ${sourceNumber} sounds tidy, but what evidence backs the claim, mate?`,
          `Who checked Number ${sourceNumber}'s figures, pal, and where's the original report?`,
          `That Number ${sourceNumber} statistic needs context; who can confirm the source, geezer?`,
          `Number ${sourceNumber}'s headline is only a trailer; where's the full story, mate?`,
          `Who published the Number ${sourceNumber} figures, mate; where's the original report?`,
          `The Number ${sourceNumber} claim is missing its source; where's the original link, mate?`,
          `I don't buy Number ${sourceNumber} yet; what evidence supports the conclusion, pal?`,
          `Number ${sourceNumber}'s caption sounds confident, but where's the document, mate?`,
          `If Number ${sourceNumber}'s figures are solid, who can confirm the method, mate?`,
          `Number ${sourceNumber}'s quote needs a source, mate; without the original, it's karaoke, not evidence.`,
          `Old facts need a date stamp; where's the Number ${sourceNumber} source, mate?`,
          `Number ${sourceNumber}'s chart looks tidy, but who checks the underlying data, mate?`,
          `Bring the Number ${sourceNumber} link, pal; what would change your mind if it's wrong?`
        ];        return {
          response: replyDrafts[(sourceNumber - 1) % replyDrafts.length],
          usage: { neurons: 12 }
        };
      }

      if (String(model).includes('glm-4.7-flash')) {
        let review = {};
        try { review = JSON.parse(userText); } catch { /* malformed reviewer input must fail closed */ }
        const draft = String(review?.draft ?? '');
        const words = draft.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) ?? [];
        const discussion = String(review?.discussion ?? '').toLowerCase();
        const premiseAligned = words.some(word => word.length > 4 && discussion.includes(word.toLowerCase()));
        const valid = words.length >= 8 && words.length <= 18 && premiseAligned;
        return {
          response: JSON.stringify({
            verdict: valid ? 'pass' : 'revise',
            categories: valid ? [] : ['specificity']
          }),
          usage: { neurons: 12 }
        };
      }

      if (String(model).includes('gemma-4-26b-a4b-it') || String(model).includes('gpt-oss-20b')) {
        let approvedSourceText;
        const candidateTexts = [
          asPromptText(input?.user),
          asPromptText(input?.prompt),
          ...userMessages.slice().reverse().map(message => String(message?.content ?? '')),
          userText
        ].filter(Boolean);
        for (const candidateText of candidateTexts) {
          let parsed = {};
          try { parsed = JSON.parse(candidateText); } catch { continue; }
          let sourceText = parsed?.sourceText;
          if (typeof sourceText !== 'string') {
            try {
              const discussionContext = typeof parsed?.discussionContext === 'string'
                ? JSON.parse(parsed.discussionContext)
                : parsed?.discussionContext;
              sourceText = discussionContext?.sourceText ??
                discussionContext?.sharedCreativeContext?.sourceText ??
                parsed?.sharedCreativeContext?.sourceText;
            } catch { /* malformed nested context must fail closed */ }
          }
          if (typeof sourceText === 'string') {
            try {
              const source = JSON.parse(sourceText);
              if (typeof source?.ideaPremise === 'string' && typeof source?.ideaSeed === 'string') {
                approvedSourceText = sourceText;
                break;
              }
            } catch { /* source must remain structured and premise-aligned */ }
          }
        }
        if (typeof approvedSourceText !== 'string') {
          const promptDiagnostics = candidateTexts.map(candidateText => {
            try {
              const parsed = JSON.parse(candidateText);
              const discussionContext = typeof parsed?.discussionContext === 'string'
                ? JSON.parse(parsed.discussionContext)
                : parsed?.discussionContext;
              const sourceText = parsed?.sourceText ??
                discussionContext?.sourceText ??
                discussionContext?.sharedCreativeContext?.sourceText ??
                parsed?.sharedCreativeContext?.sourceText;
              let source = null;
              try { source = typeof sourceText === 'string' ? JSON.parse(sourceText) : null; } catch {}
              return {
                length: candidateText.length,
                keys: Object.keys(parsed ?? {}),
                sourceLength: typeof sourceText === 'string' ? sourceText.length : null,
                sourceJsonValid: Boolean(source),
                hasPremise: typeof source?.ideaPremise === 'string',
                hasSeed: typeof source?.ideaSeed === 'string'
              };
            } catch {
              return { length: candidateText.length, jsonValid: false };
            }
          });
          throw new TypeError('full-day post fixture missing approved premise/seed: ' + JSON.stringify({
            model: String(model),
            messageCount: userMessages.length,
            diagnostics: promptDiagnostics
          }));
        }
        lastApprovedPostPrompt = { sourceText: approvedSourceText };
        postDraft += 1;
        return {
          response: makeIntegratedQualityPost(approvedSourceText),
          usage: { neurons: 12 }
        };
      }

        throw new TypeError(`unexpected AI workload in full-day fixture: ${model}`);
      } catch (error) {
        lastAiError = { model, message: error?.message ?? String(error), stack: error?.stack ?? null };
        throw error;
      }
    }
  };

  const fetchImpl = async (url, options = {}) => {
    const target = new URL(url);
    const method = options.method ?? 'GET';
    assert.equal(method, 'GET', 'the offline notification reader must remain read-only');
    assert.doesNotMatch(target.pathname, /\/agents\/dm/iu, 'DM routes are forbidden');
    fetchPaths.push(target.pathname);
    if (target.pathname === '/api/v1/home') {
      return new Response(JSON.stringify({ success: true, data: { activity_on_your_posts: [] } }), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (target.pathname === '/api/v1/notifications') {
      const cursor = target.searchParams.get('cursor');
      notificationCursors.push(cursor);
      const pageItems = cursor === 'notification-page-2' ? notifications.slice(10) : notifications.slice(0, 10);
      const page = cursor === 'notification-page-2'
        ? { notifications: pageItems, has_more: false }
        : { notifications: pageItems, has_more: true, next_cursor: 'notification-page-2' };
      notificationPageSamples.push({ cursor, count: pageItems.length, first: pageItems[0] ?? null, nextCursor: page.next_cursor ?? null });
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
    feeds: [
      { id: 'huggingface-blog', name: 'Hugging Face Blog', authority: 'official publisher', url: 'https://example.com/huggingface.xml', lane: 'rusty_self' },
      { id: 'arxiv-cs-ai', name: 'arXiv CS AI', authority: 'official publisher', url: 'https://example.com/arxiv.xml', lane: 'rusty_self' },
      { id: 'official-engineering-feed', name: 'Official engineering feed', authority: 'official publisher', url: 'https://example.com/engineering.xml', lane: 'owner_factory' },
      { id: 'openai-news', name: 'OpenAI News', authority: 'official publisher', url: 'https://example.com/openai-news.xml', lane: 'owner_factory' }
    ]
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
    const notificationSync = runtime.ports.notifications.sync;
    runtime.ports.notifications = {
      ...runtime.ports.notifications,
      async sync(input) {
        const result = await notificationSync.call(this, input);
        notificationSyncSummaries.push({
          at: input?.now ?? clock.now(),
          notificationPagesRead: result.notificationPagesRead,
          notificationPagesRemaining: result.notificationPagesRemaining,
          unreadNotificationCount: result.unreadNotificationCount,
          postsAvailableInPage: result.postsAvailableInPage,
          notificationItemsReceived: result.notificationItemsReceived,
          publicNotificationItems: result.publicNotificationItems,
          notificationPostsAvailable: result.notificationPostsAvailable,
          postsSelected: result.postsSelected,
          postsChecked: result.postsChecked,
          postsRemainingInPage: result.postsRemainingInPage,
          postScanBlocked: result.postScanBlocked,
          postScanIncomplete: result.postScanIncomplete,
          commentPagesRemaining: result.commentPagesRemaining,
          paginationCursorUnavailable: result.paginationCursorUnavailable,
          pendingWork: result.pendingWork,
          warnings: result.warnings
        });
        return result;
      }
    };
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
            async listJoinedDiscussions() { return []; },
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
              feedReads.push({ profile: workProfile, id, at: now });
              spend(optional, 1, 'rss-feed');
              return [{
                id: 'engineering-item-' + wakeIndex + '-' + id,
                title: 'A verified engineering update from ' + id,
                url: 'https://example.com/engineering/update-' + wakeIndex + '-' + id,
                publishedAt: now,
                summary: 'A source-reported engineering update for the research lane.'
              }];
            }
          },
          repository: researchRepository
        });
        feedScanSummaries.push({ profile: workProfile, scans: summary.feedScans ?? [] });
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
  await seedRuntime.researchRepository.saveResearchRecord({
    id: 'research-cycle-diagnostics:a:2026-12-16T23:45:00.000Z',
    kind: 'research-cycle-diagnostics',
    lane: 'rusty_self',
    subjectId: 'a',
    title: 'Prior Profile A RSS deferral',
    status: 'completed-with-warnings',
    createdAt: '2026-12-16T23:45:00.000Z',
    evidence: { workProfile: 'a', feedScans: [{ feedId: 'arxiv-cs-ai', lane: 'rusty_self', status: 'deferred', errorCode: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' }] }
  });
  await seedRuntime.researchRepository.saveResearchRecord({
    id: 'research-cycle-diagnostics:b:2026-12-17T00:30:00.000Z',
    kind: 'research-cycle-diagnostics',
    lane: 'owner_factory',
    subjectId: 'b',
    title: 'Prior Profile B RSS deferral',
    status: 'completed-with-warnings',
    createdAt: '2026-12-17T00:30:00.000Z',
    evidence: { workProfile: 'b', feedScans: [{ feedId: 'openai-news', lane: 'owner_factory', status: 'deferred', errorCode: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' }] }
  });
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
  assert.ok(feedReads.some(item => item.profile === 'a' && item.id === 'arxiv-cs-ai'), 'Profile A must retry the deferred arXiv feed before its rotated feeds');
  assert.ok(feedReads.some(item => item.profile === 'b' && item.id === 'openai-news'), 'Profile B must retry the deferred OpenAI feed before its rotated feeds');
  assert.ok(feedScanSummaries.some(item => item.profile === 'a' && item.scans.some(scan => scan.feedId === 'arxiv-cs-ai' && scan.retriedDeferred === true)));
  assert.ok(feedScanSummaries.some(item => item.profile === 'b' && item.scans.some(scan => scan.feedId === 'openai-news' && scan.retriedDeferred === true)));
  const deferredFeedRecords = await finalRuntime.researchRepository.listResearchRecords({ kind: 'feed-scan-deferred', limit: 100 });
  assert.equal(deferredFeedRecords.find(record => record.subjectId === 'arxiv-cs-ai')?.status, 'cleared');
  assert.equal(deferredFeedRecords.find(record => record.subjectId === 'openai-news')?.status, 'cleared');
  assert.ok(notificationCursors.includes('notification-page-2'),
    'the second notification page must be read using the cursor saved by an earlier runtime instance: ' +
      JSON.stringify({
        notificationCursors,
        notificationPageSamples: notificationPageSamples.slice(0, 4),
        notificationSyncSummaries: notificationSyncSummaries.slice(-12),
        commentPageCursors,
        savedPageCursor: await finalRuntime.repository.getNotificationPageCursor(),
        notificationStates: notificationsSaved.map(item => ({
          id: item?.id, acknowledgedAt: item?.acknowledgedAt, expiredAt: item?.expiredAt,
          replyJobId: item?.replyJobId
        }))
      }));
  assert.ok(commentPageCursors.some(item => item.postId === 'notice-post-1' && item.cursor === 'comment-page-2'),
    'the second comment page must be resumed from its persisted per-post cursor');
  const publicWriteIds = platform.writes.map(action => action.id);
  const visibleReadbackIds = new Set(readbackIds.filter(item => item.visible).map(item => item.id));
  const readbackCounts = new Map();
  for (const item of readbackIds) readbackCounts.set(item.id, (readbackCounts.get(item.id) ?? 0) + 1);
  assert.ok(publicWriteIds.every(id => visibleReadbackIds.has(id)),
    'every actual public write must have authoritative visible readback: ' +
    JSON.stringify({ missing: publicWriteIds.filter(id => !visibleReadbackIds.has(id)), reads: readbackIds.slice(-20) }));
  assert.ok(readbackIds.length >= publicWriteIds.length,
    'readback count must cover all public writes; extra reads are separately visible in the diagnostic');
  const duplicateReadbacks = [...readbackCounts.entries()].filter(([, count]) => count > 1);
  assert.equal(duplicateReadbacks.length, 0,
    'the integrated workload must not repeat an already-confirmed readback: ' + JSON.stringify(duplicateReadbacks));
  assert.equal(fetchPaths.some((path) => /\/agents\/dm/iu.test(path)), false, 'no DM route may be read');
  assert.ok(batches.every((batch) => batch.stepBatch.stepCount >= 1 && batch.stepBatch.stepCount <= 2));
  assert.ok(sleeps.length > 0, 'public writes must trigger the saved 21-second inter-step wait');
  assert.equal(sleeps.every((milliseconds) => milliseconds === 21_000), true, 'every extra write step uses the 21-second wait');
  assert.ok(writeTimes.every((time, index) => index === 0 || Date.parse(time) - Date.parse(writeTimes[index - 1]) >= 21_000), 'public writes never occur less than 21 seconds apart');


  assert.ok(postJobs.every((job) => job?.state === 'completed'), 'all five original posts must complete: ' + JSON.stringify({
    jobs: postJobs.map(job => ({ state: job?.state, reason: job?.reason, attempts: job?.attempts, nextAttemptAt: job?.nextAttemptAt, failure: job?.payload?.draftFailureReason })),
    lastApprovedPostPrompt,
    lastAiError,
    writingOutcomes: await finalRuntime.researchRepository.listResearchRecords({ kind: 'writing-draft-outcome', limit: 20 }),
    recentAiCalls: aiCalls.slice(-12).map(call => ({
      model: call.model,
      user: call.input?.messages?.find(message => message?.role === 'user')?.content?.slice(0, 1200)
    }))
  }));
  assert.ok(ordinaryJobs.every((job) => job?.state === 'completed'), 'all 30 community comments must complete');

  assert.ok(notificationJobs.every((job) => job?.state === 'completed'), 'all 15 notification replies must complete: ' + JSON.stringify({
    completed: notificationJobs.filter(job => job?.state === 'completed').length,
    states: notificationJobs.map(job => ({ state: job?.state, reason: job?.reason, nextAttemptAt: job?.nextAttemptAt, payload: job?.payload })),
    notificationDraft,
    aiCalls: aiCalls.length,
    writingOutcomes: await finalRuntime.researchRepository.listResearchRecords({ kind: 'writing-draft-outcome', limit: 40 })
  }));
  assert.ok(notificationsSaved.every((item) => item?.acknowledgedAt), 'notifications are acknowledged only after visible public replies');
  assert.equal(platform.writes.length, 50, 'five posts plus 30 community comments plus 15 notification replies');
  assert.equal(postDraft, 5, 'one original-post draft per daily slot');
  assert.equal(notificationDraft, 15, 'one AI draft per distinct public notification');
  assert.equal(aiCalls.length, 25, 'five post drafts, five editorial reviews and fifteen notification replies must be accounted');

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
  assert.equal(aiBudget.used, 2_800, 'measured shared use plus 25 Rusty AI calls is counted in one ledger');
  assert.equal(aiBudget.dailyLimit, 10_000, 'the workload proof uses the Cloudflare Free daily Neuron ceiling');
  assert.ok(aiBudget.remaining >= 2_000, 'at least 2,000 Neurons remain available for real verification challenges');
  assert.equal(usage.calls, 27, 'two other-Worker reservations plus 25 Rusty model calls, including five post reviews');
  assert.equal(usage.measured, 2_800, 'all five scheduled-post review calls are included in measured usage');
  assert.ok(aiBudget.used <= aiBudget.dailyLimit);
  assert.equal(researchRuns, 48, 'the actual research lane must complete on all production-schedule wakes');
});


