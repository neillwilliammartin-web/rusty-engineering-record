// Deterministic offline 48-wake workload used by the candidate CPU profiler.
// Keep its fixtures local: this must never call the live Worker, D1, KV or Moltbook.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createJob } from '../../src/domain/jobs.js';
import { createScheduledHandler } from '../../src/worker/scheduled-handler.js';
import { scoreMoltbookEditorialDraft } from '../../src/content/writing-quality-spec.js';
import { runAutonomousResearchCycle } from '../../src/research/research-cycle.js';
import { createD1 } from '../helpers/d1.js';
import { createFakeClock, createFakePlatform } from '../helpers/fakes.js';

const DAY = '2026-12-17';
const ACCOUNT_ID = 'rusty-account';
const AGENT_ID = 'b682038d-a0c4-4db3-bda4-79bb7a103918';

function getFixtureUserText(input) {
  const userMessage = (input?.messages ?? []).filter(message => message?.role === 'user').at(-1);
  return String(userMessage?.content ?? input?.user ?? input?.prompt ?? '');
}

function getFixtureUserPayload(input) {
  const text = getFixtureUserText(input);
  try {
    const payload = JSON.parse(text);
    return payload && typeof payload === 'object' ? payload : {};
  } catch {
    return { sourceText: text };
  }
}

function makeFullDayPremiseAlignedPost(input, variation = 0) {
  const payload = getFixtureUserPayload(input);
  const source = JSON.parse(payload.sourceText ?? '{}');
  const premise = String(source.ideaPremise ?? source.premise ?? '');
  const seed = String(source.ideaSeed ?? source.seed ?? '');
  const tokens = value => value.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) ?? [];
  const stop = new Set('a an and are as at be by for from has have how if in is it its of on or the this to was were what when who why with'.split(' '));
  const premiseAnchors = [...new Set(tokens(premise).filter(token => token.length > 2 && !stop.has(token.toLowerCase())))];
  const seedAnchor = tokens(seed).find(token => token.length > 2 && !stop.has(token.toLowerCase()));
  if (premiseAnchors.length < 2 || !seedAnchor) throw new TypeError('integrated post fixture needs two premise anchors and one seed anchor');
  const subject = premiseAnchors.slice(0, 2).join(' ');
  const patterns = [
    `Blimey, "${subject}" appointed "${seedAnchor}" as treasurer; the best bit is, people still need a job description and a rulebook.`,
    `Right then, "${subject}" put "${seedAnchor}" in charge of standards; the irony is, people writing the rules still need a job description.`,
    `Fair play, "${subject}" promoted "${seedAnchor}" to chair; the catch is, people cannot explain the job or find the rulebook.`,
    `Oi, "${subject}" made "${seedAnchor}" chief inspector; what could possibly go wrong when people need a map to find the job and rulebook?`,
    `Apparently, "${subject}" appointed "${seedAnchor}" as legal counsel; so much for impartial advice when people still need the job and rulebook explained.`
  ];
  return patterns[Math.abs(Number(variation) || 0) % patterns.length];
}

function makeFullDaySourceAlignedComment(input, variation = 0, sourceTexts = [], sourceIndexOverride = null) {
  const payload = getFixtureUserPayload(input);
  const serialized = JSON.stringify(input ?? {});
  const matchedIndex = sourceTexts.findIndex(source => serialized.includes(source));
  const sourceIndex = Number.isInteger(sourceIndexOverride) && sourceIndexOverride >= 0
    ? sourceIndexOverride
    : matchedIndex >= 0 ? matchedIndex
      : Math.max(0, Math.trunc(Number(variation) || 1) - 1) % Math.max(1, sourceTexts.length);
  const exactThreadSource = sourceTexts[sourceIndex] ?? '';
  const rawSourceText = typeof payload.sourceText === 'string' ? payload.sourceText : '';
  const embeddedSourceText = sourceTexts.find(source => rawSourceText.includes(source));
  const suppliedSourceText = embeddedSourceText ?? exactThreadSource;
  const [bodyPart = suppliedSourceText, questionPart = ''] = suppliedSourceText.split(';');
  const stop = new Set('a an and are as at be by for from has have how if in is it its of on or the this to was were what when who why with check checks verifies verify'.split(' '));
  const anchorsIn = value => [...new Set((value.match(/[A-Za-z0-9]+/g) ?? [])
    .map(token => token.toLowerCase())
    .filter(token => token.length > 3 && !stop.has(token)))];
  const questionAnchors = anchorsIn(questionPart);
  const bodyAnchors = anchorsIn(bodyPart);
  const first = questionAnchors[0] ?? bodyAnchors[0];
  const second = questionAnchors.find(anchor => anchor !== first) ?? bodyAnchors.find(anchor => anchor !== first);
  if (!first || !second) throw new TypeError('full-day notification fixture requires two concrete thread anchors');
  const patterns = [
    `Hang on, I don't buy "${first}" without "${second}"; otherwise it's guesswork.`,
    `Here's the snag: I reckon "${first}" needs "${second}" in the record; otherwise we're guessing.`,
    `Fair enough, but I wouldn't trust "${first}" without "${second}"; who checked it?`,
    `I disagree: "${first}" isn't proof of "${second}" without evidence.`,
    `Before signing off, I'm not convinced; where's "${second}" backing up "${first}"?`,
    `One thing's missing: I don't buy "${first}" without "${second}" in the record.`,
    `That sounds tidy, but I reckon "${first}" needs "${second}"; otherwise we're guessing.`,
    `Look, I disagree with "${first}" standing alone; without "${second}", it's guesswork.`,
    `The test is simple: I wouldn't trust "${first}" without "${second}"; who checked it?`,
    `I see the point, but I don't buy "${first}" unless "${second}" backs it up.`,
    `Here's my objection: "${first}" isn't enough; without "${second}", we're guessing.`,
    `Worth asking: I don't buy "${first}" without "${second}"; who checked the record?`,
    `On this, I'm not convinced: "${second}" must support "${first}", otherwise we're guessing.`,
    `A fair challenge: I wouldn't treat "${first}" as proof without "${second}"; who checks?`,
    `The record decides it: I don't buy "${first}" alone; without "${second}", we're guessing.`
  ];
  const recentTexts = Array.isArray(payload.recentHistory)
    ? payload.recentHistory.map(item => typeof item === 'string' ? item : item?.text).filter(value => typeof value === 'string')
    : [];
  const reviewOptions = {
    recentTexts,
    premise: String(payload.subject ?? '') + ' ' + String(payload.context ?? '') + ' ' + suppliedSourceText,
    seed: suppliedSourceText,
    requirePremiseAlignment: true,
    kind: 'comment'
  };
  const fallbackPatterns = [
    `I disagree: "${first}" needs "${second}" first; who checks it?`,
    `I don't buy "${first}" until "${second}" is recorded; who confirms it?`,
    `I'm not convinced by "${first}" without "${second}"; who verifies it?`,
    `I reckon "${first}" needs "${second}" before sign-off; who checks the record?`
  ];
  const patternOffset = (sourceIndex + Math.max(0, Math.trunc(Number(variation) || 1) - 1)) % patterns.length;
  const orderedPatterns = [
    ...patterns.slice(patternOffset), ...patterns.slice(0, patternOffset), ...fallbackPatterns
  ];
  const selected = orderedPatterns.find(candidate => scoreMoltbookEditorialDraft(candidate, reviewOptions).passed);
  if (!selected) throw new TypeError('full-day notification fixture could not produce a first-pass 8/10 source-grounded reply');
  return selected;
}
test('integrated 24-hour actual-runtime workload follows 48 natural :15/:45 Cron wakes and persists public readbacks and notification cursors', async () => {
  const db = createD1();
  const clock = createFakeClock(`${DAY}T00:15:00.000Z`);
  const platform = createFakePlatform();
  const aiCalls = [];
  const writeTimes = [];
  const fetchPaths = [];
  let postDraft = 0;
  const postDraftResponses = [];
  let notificationDraft = 0;
  const notificationDraftResponses = [];
  const notificationDraftAttemptsBySource = new Map();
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

  const notificationSourceTexts = [
    'The council recycling rota leaves glass bins uncollected after Friday; who checks the depot schedule?',
    'The bakery delivery timetable skips the loading bay on Mondays; who verifies the driver manifest?',
    'The library heating sensor reports warm rooms despite cold reading logs; who checks the thermostat calibration?',
    'The school lunch supplier misses the allergy label on Tuesday trays; who verifies the ingredient register?',
    'The workshop compressor gauge shows pressure drops after maintenance; who checks the service record?',
    'The railway platform display lists delayed trains as on time; who checks the signal report?',
    'The garden irrigation timer floods the west beds overnight; who checks the valve schedule?',
    'The office printer queue duplicates invoices after restart; who checks the spooler settings?',
    'The clinic appointment reminder sends yesterday’s slot to patients; who checks the calendar sync?',
    'The warehouse barcode scanner skips damaged cartons on night shifts; who checks the dispatch manifest?',
    'The museum humidity sensor reports stable readings during a leak; who checks the calibration log?',
    'The sports hall booking board double-books the main court; who checks the reservation ledger?',
    'The café fridge temperature log misses overnight spikes; who checks the door seal?',
    'The ferry timetable omits the last return crossing; who checks the harbour notice?',
    'The council roadwork notice lists the wrong diversion route; who checks the traffic plan?'
  ];
  const notifications = Array.from({ length: 15 }, (_, index) => ({
    id: `notification-${index + 1}`,
    type: 'comment',
    post_id: `notice-post-${index + 1}`,
    comment_id: `notice-comment-${index + 1}`,
    created_at: clock.now()
  }));
  let lastApprovedPostPrompt = null;
  const ai = {
    async run(model, input) {
      aiCalls.push({ model, input, at: clock.now() });
      const userText = getFixtureUserText(input);
      // Gemma may receive a plain prompt while GPT-OSS uses messages. Include
      // both shapes so notification routing and source extraction are tested
      // against the same evidence the model actually receives.
      const allPromptText = [
        ...(input?.messages ?? []).map(message => String(message?.content ?? '')),
        String(input?.system ?? ''),
        String(input?.user ?? ''),
        String(input?.prompt ?? '')
      ].join('\n');
      const normalized = allPromptText.toLowerCase();
      let criticPayload = {};
      try { criticPayload = JSON.parse(userText); } catch { /* writer prompts are not critic payloads */ }
      const isCritic = typeof criticPayload?.draft === 'string' && typeof criticPayload?.discussion === 'string';
      const fixturePayload = getFixtureUserPayload(input);
      const isNotificationDraft = fixturePayload.purpose === 'notification-reply' ||
        allPromptText.includes('notification-reply') ||
        (typeof fixturePayload.subject === 'string' && /^Reply to /iu.test(fixturePayload.subject)) ||
        notificationSourceTexts.some(source => JSON.stringify(input ?? {}).includes(source));
      const serializedPrompt = `${allPromptText}\\n${JSON.stringify(input ?? {})}`;
      const matchedSourceIndex = notificationSourceTexts.findIndex(source => serializedPrompt.includes(source));

      // Notification prompts carry a distinct "Reply to" subject. Match the
      // actual untrusted comment text where available; fall back to the next
      // inbox item only when the provider prompt intentionally omits source IDs.
      if (!isCritic && isNotificationDraft) {
        notificationDraft += 1;
        const resolvedSourceIndex = matchedSourceIndex >= 0
          ? matchedSourceIndex
          : (notificationDraft - 1) % notificationSourceTexts.length;
        const sourceAttempt = (notificationDraftAttemptsBySource.get(resolvedSourceIndex) ?? 0) + 1;
        notificationDraftAttemptsBySource.set(resolvedSourceIndex, sourceAttempt);
        const response = makeFullDaySourceAlignedComment(input, sourceAttempt, notificationSourceTexts, resolvedSourceIndex);
        notificationDraftResponses.push({
          attempt: notificationDraft,
          sourceIndex: resolvedSourceIndex,
          sourceAttempt,
          response,
          prompt: userText.slice(0, 1800)
        });
        return { response, usage: { neurons: 12 } };
      }

      if (isCritic) {
        let review = {};
        try { review = JSON.parse(userText); } catch { /* malformed reviewer input must fail closed */ }
        const draft = String(review?.draft ?? '');
        const words = draft.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) ?? [];
        const discussion = String(review?.discussion ?? '').toLowerCase();
        const generic = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'before', 'after', 'check', 'mate', 'formal', 'complaint']);
        const groundedTokens = [...new Set(words
          .map(word => word.toLowerCase())
          .filter(word => word.length >= 3 && !generic.has(word) && discussion.includes(word)))];
        // Recognise short but distinctive source nouns (for example "jar lid")
        // instead of demanding arbitrary five-character matches.
        const premiseAligned = groundedTokens.length >= 2;
        const valid = words.length >= 8 && words.length <= 18 && premiseAligned;
        return {
          response: JSON.stringify({
            verdict: valid ? 'pass' : 'revise',
            categories: valid ? [] : ['specificity']
          }),
          usage: { neurons: 12 }
        };
      }

      if (!isCritic) {
        let parsed = {};
        try { parsed = JSON.parse(userText); } catch { /* malformed prompt must not invent a source */ }
        const approvedSourceText = parsed?.sourceText;
        if (typeof approvedSourceText !== 'string' || !approvedSourceText.trim()) {
          throw new TypeError('full-day fixture requires the runtime-approved sourceText');
        }
        const subject = String(parsed.subject ?? '');
        if (/create an original Moltbook post/i.test(subject) ||
            /Retry the missed original post slot/i.test(userText)) {
          lastApprovedPostPrompt = { sourceText: approvedSourceText };
          postDraft += 1;
          const approvedSource = JSON.parse(approvedSourceText);
          const stopwords = new Set(['a', 'an', 'the', 'it', 'its', 'has', 'have', 'had', 'that', 'this', 'with', 'from', 'because', 'which', 'when', 'what', 'your', 'their', 'and', 'for', 'before', 'every', 'one', 'step', 'become', 'becomes', 'resisted', 'any', 'not', 'by', 'of']);
          const premiseWords = String(approvedSource.ideaPremise ?? '').match(/[\p{L}][\p{L}’'-]{3,}/gu) ?? [];
          const seedWords = String(approvedSource.ideaSeed ?? '').match(/[\p{L}][\p{L}’'-]{3,}/gu) ?? [];
          const premiseDetail = premiseWords.filter(word => !stopwords.has(word.toLowerCase())).slice(0, 2).join(' ');
          const seedDetail = seedWords.filter(word => !stopwords.has(word.toLowerCase())).at(-1) ?? 'details';
          const postPatterns = [
            `Blimey, "${premiseDetail}" appointed "${seedDetail}" as treasurer; the best bit is, even the accounts need a solicitor.`,
            `Right then, "${premiseDetail}" put "${seedDetail}" in charge of standards; the irony is, nobody can find the rulebook.`,
            `Fair play, "${premiseDetail}" promoted "${seedDetail}" to chair; the catch is, the chair has filed an objection.`,
            `Oi, "${premiseDetail}" made "${seedDetail}" chief inspector; what could possibly go wrong with that appointment?`,
            `Apparently, "${premiseDetail}" appointed "${seedDetail}" as legal counsel; so much for impartial advice.`
          ];
          const response = postPatterns[(postDraft - 1) % postPatterns.length];
          postDraftResponses.push(response);
          return { response, usage: { neurons: 12 } };
        }
        let source = approvedSourceText;
        try {
          const nested = JSON.parse(source);
          if (nested && typeof nested === 'object') {
            source = [nested.ideaPremise, nested.ideaSeed, nested.title, nested.content]
              .filter(value => typeof value === 'string').join(' ');
          }
        } catch { /* ordinary comment source is already plain text */ }
        const anchors = [...new Set((source.match(/[\p{L}][\p{L}’'-]{3,}/gu) ?? [])
          .filter(word => word.length > 4))].slice(0, 2);
        if (!anchors.length) throw new TypeError('full-day comment fixture requires a source anchor');
        const first = anchors[0];
        const second = anchors[1] ?? first;
        return {
          response: `The "${first}" and "${second}" have appointed each other as auditors; who checks their first report?`,
          usage: { neurons: 12 }
        };
      }

      throw new TypeError(`unexpected AI workload in full-day fixture: ${model}`);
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
            content: notificationSourceTexts[index - 1],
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
      MOLTBOOK_DEFAULT_SUBMOLT: 'general',
      RUSTY_PUBLIC_ACTIONS_ENABLED: 'true'
    }, { clock, fetchImpl, platformOverride: platform });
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
        const profileWakeIndex = researchProfiles.filter(profile => profile === workProfile).length;
        researchProfiles.push(workProfile);
        // On each profile's first wake, higher-priority work has exhausted the
        // optional pool. The due RSS feed must remain at its persistent cursor;
        // a later natural profile wake must retry that feed without over-budget reads.
        const optional = { limit: 4, used: profileWakeIndex === 0 ? 4 : 0, remaining: profileWakeIndex === 0 ? 0 : 4 };
        const discovery = { limit: 7, used: 0, remaining: 7 };
        let budgetErrors = 0;
        const budgetErrorDetails = [];
        const spend = (pool, amount, lane) => {
          if (pool.remaining < amount) {
            budgetErrors += 1;
            budgetErrorDetails.push({ profile: workProfile, wakeIndex, lane, used: pool.used, remaining: pool.remaining, amount });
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
        const hasFreshDiscussion = workProfile === 'b' || profileWakeIndex % 2 === 0;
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
          repository: researchRepository,
          writing: {
            // This integration fixture proves request fairness and the shared
            // 45/day public-comment cap. The selected threads are deliberately
            // valid no-worthy-contribution skips, leaving the 30 ordinary
            // replies and 15 notification replies as the exact 45-action load.
            // Initial-discussion AI quality and Neuron use are proved separately
            // by the one-day AI workload and writing-contract suites.
            async draftComment() {
              return { accepted: false, reason: 'no-worthy-contribution' };
            }
          }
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
  await seedRuntime.researchRepository.saveResearchRecord({
    id: 'feed-scan-cursor:a',
    kind: 'feed-scan-cursor',
    lane: 'rusty_self',
    subjectId: 'a',
    title: 'RSS feed scan cursor (a)',
    status: 'active',
    nextFeedId: 'arxiv-cs-ai',
    lastScannedFeedId: 'huggingface-blog',
    createdAt: '2026-12-16T23:45:00.000Z',
    updatedAt: '2026-12-16T23:45:00.000Z',
    summary: 'Next RSS feed: arxiv-cs-ai',
    evidence: { nextFeedId: 'arxiv-cs-ai', lastScannedFeedId: 'huggingface-blog', feedBudgetExhausted: true }
  });
  await seedRuntime.researchRepository.saveResearchRecord({
    id: 'feed-scan-cursor:b',
    kind: 'feed-scan-cursor',
    lane: 'owner_other',
    subjectId: 'b',
    title: 'RSS feed scan cursor (b)',
    status: 'active',
    nextFeedId: 'openai-news',
    lastScannedFeedId: 'official-engineering-feed',
    createdAt: '2026-12-17T00:30:00.000Z',
    updatedAt: '2026-12-17T00:30:00.000Z',
    summary: 'Next RSS feed: openai-news',
    evidence: { nextFeedId: 'openai-news', lastScannedFeedId: 'official-engineering-feed', feedBudgetExhausted: true }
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
  assert.ok(poolUsage.every(item => item.optionalUsed <= 4 && item.discoveryUsed <= 7 && item.budgetErrors === 0),
    'each wake must stay within its five optional and seven discovery requests without a doomed over-budget call: ' +
      JSON.stringify(poolUsage.filter(item => item.budgetErrors > 0).slice(0, 8)));
  assert.ok(poolUsage.filter(item => item.profile === 'b').every(item => item.discoveryUsed === 7),
    'Profile B must use its full protected seven-request discovery pool on every due research wake');
  assert.ok(agentScans > 0, 'deferred agent discovery must make progress on later eligible wakes');
  assert.ok(followingOverviewReads > 0, 'follow planning must make progress without exceeding the optional pool');
  assert.ok(feedReads.some(item => item.profile === 'a' && item.id === 'arxiv-cs-ai'), 'Profile A must retry the deferred arXiv feed before its rotated feeds');
  assert.ok(feedReads.some(item => item.profile === 'b' && item.id === 'openai-news'), 'Profile B must retry the deferred OpenAI feed before its rotated feeds');
  const profileAScans = feedScanSummaries.filter(item => item.profile === 'a').flatMap(item => item.scans);
  const profileBScans = feedScanSummaries.filter(item => item.profile === 'b').flatMap(item => item.scans);
  assert.ok(profileAScans.some(scan => scan.feedId === 'arxiv-cs-ai' && scan.status === 'deferred'),
    'Profile A must persist the arXiv cursor when the four-request optional pool is exhausted: ' +
    JSON.stringify({ profileAScans, profileBScans, feedReads, poolUsage, researchProfiles }));
  assert.ok(profileAScans.some(scan => scan.feedId === 'arxiv-cs-ai' && scan.status === 'checked'),
    'a later natural Profile A wake must retry and complete the deferred arXiv feed after a runtime restart');
  assert.ok(profileBScans.some(scan => scan.feedId === 'openai-news' && scan.status === 'deferred'),
    'Profile B must preserve the deferred OpenAI feed cursor while keeping its seven discovery requests separate');
  assert.ok(profileBScans.some(scan => scan.feedId === 'openai-news' && scan.status === 'checked'),
    'a later natural Profile B wake must retry the deferred OpenAI feed after a runtime restart');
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
  // This natural 24-hour schedule can place each write on a separate wake.
  // The executor's explicit 21-second wait is covered by its focused runtime test;
  // the actual write timestamps below enforce the same minimum interval.
  assert.equal(sleeps.every((milliseconds) => milliseconds === 21_000), true, 'every extra write step uses the 21-second wait');
  assert.ok(writeTimes.every((time, index) => index === 0 || Date.parse(time) - Date.parse(writeTimes[index - 1]) >= 21_000), 'public writes never occur less than 21 seconds apart');


  const postDraftOutcomes = await db.prepare("SELECT payload_json FROM rusty_research_records WHERE kind = 'writing-draft-outcome' ORDER BY created_at DESC LIMIT 20").all();
  assert.ok(postJobs.every((job) => job?.state === 'completed'), 'all five original posts must complete: ' + JSON.stringify({
    postDraftOutcomes: postDraftOutcomes.results.map(row => { try { return JSON.parse(row.payload_json); } catch { return { malformed: true }; } }),
    jobs: postJobs.map(job => ({ state: job?.state, reason: job?.reason, attempts: job?.attempts, nextAttemptAt: job?.nextAttemptAt, failure: job?.payload?.draftFailureReason })),
    lastApprovedPostPrompt,
    recentAiCalls: aiCalls.slice(-12).map(call => ({
      model: call.model,
      user: call.input?.messages?.find(message => message?.role === 'user')?.content?.slice(0, 1200)
    }))
  }));
  assert.ok(ordinaryJobs.every((job) => job?.state === 'completed'), 'all 30 community comments must complete');

  assert.ok(notificationJobs.every((job) => job?.state === 'completed'), 'all 15 notification replies must complete: ' + JSON.stringify({completed: notificationJobs.filter(job => job?.state === 'completed').length, states: notificationJobs.map(job => ({state:job?.state,reason:job?.reason,nextAttemptAt:job?.nextAttemptAt,payload:job?.payload?.draftFailureReason,diagnostics:job?.payload?.draftFailureDiagnostics,attempts:job?.attempts})), ordinary: ordinaryJobs.map(job => ({state:job?.state,reason:job?.reason,nextAttemptAt:job?.nextAttemptAt})), posts: postJobs.map(job => ({state:job?.state,reason:job?.reason,nextAttemptAt:job?.nextAttemptAt})), notificationDraft, aiCalls: aiCalls.length, aiModels: aiCalls.reduce((counts, call) => { const model = String(call.model); counts[model] = (counts[model] ?? 0) + 1; return counts; }, {}), writes: platform.writes.length, recentNotificationSync: notificationSyncSummaries.slice(-8), recentBatches: batches.slice(-6).map(batch => ({steps:batch.stepBatch?.stepCount, writes:batch.stepBatch?.publicWrites, status:batch.heartbeatStatus, reason:batch.reason})), draftResponses: notificationDraftResponses.map(({attempt,response}) => ({attempt,response}))}));
  assert.ok(notificationsSaved.every((item) => item?.acknowledgedAt), 'notifications are acknowledged only after visible public replies');
  assert.equal(platform.writes.length, 50, 'five posts plus 30 community comments plus 15 notification replies');
  assert.equal(postDraft, 5, 'one original-post draft per daily slot');
  assert.ok(notificationDraft >= 15 && notificationDraft <= 45,
    'each of the fifteen notifications gets one first-pass draft and no more than two bounded repairs: ' +
    JSON.stringify({
      notificationDraft,
      notificationDraftResponses,
      notificationPageSamples,
      notificationCursors,
      notificationSyncSummaries: notificationSyncSummaries.slice(-8),
      notificationJobs: notificationJobs.map(job => ({state:job?.state,reason:job?.reason,attempts:job?.attempts,payload:job?.payload?.draftFailureReason})),
      notificationsSaved: notificationsSaved.map(item => ({acknowledged:Boolean(item?.acknowledgedAt),replyJobId:item?.replyJobId})),
      notificationComments: commentPageCursors.slice(-20),
      fetchPaths: fetchPaths.filter(path => path.includes('/notifications') || path.includes('/comments')).slice(-40)
    }));
  const parseCallPayload = (call) => {
    const userContent = call.input?.messages?.find(message => message?.role === 'user')?.content ??
      call.input?.user ?? call.input?.prompt ??
      (typeof call.input === 'string' ? call.input : null);
    try { return JSON.parse(userContent); } catch { return {}; }
  };
  const criticAiCalls = aiCalls.filter(call => {
    const payload = parseCallPayload(call);
    return typeof payload?.draft === 'string' && typeof payload?.discussion === 'string';
  });
  const firstPassNotificationDrafts = notificationDraftResponses.filter(item => item.sourceAttempt === 1);
  assert.equal(postDraft, 5, 'all five scheduled posts must pass their first writer call');
  assert.equal(firstPassNotificationDrafts.length, 15, 'all fifteen notification replies must pass the local editorial scorer on their first writer call');
  assert.equal(new Set(firstPassNotificationDrafts.map(item => item.sourceIndex)).size, 15,
    'each notification must receive one distinct first-pass draft');
  assert.equal(postDraft + firstPassNotificationDrafts.length, 20, 'all twenty public drafts must be first-pass');
  const firstPassDraftTexts = new Set([...postDraftResponses, ...firstPassNotificationDrafts.map(item => item.response)]);
  const firstPassCriticCalls = criticAiCalls.filter(call => firstPassDraftTexts.has(parseCallPayload(call).draft));
  assert.equal(firstPassCriticCalls.length, 5,
    'each of the five scheduled posts receives one independent critic review; notification replies use the local editorial scorer');
  assert.equal(new Set(firstPassCriticCalls.map(call => parseCallPayload(call).draft)).size, 5,
    'each scheduled post receives one distinct independent review');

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
  assert.ok(usage.measured > 0, 'the shared AI ledger must contain measured use');
  assert.equal(aiBudget.used, usage.measured, 'all measured shared use plus 40 Rusty generation and review calls is counted in one ledger');
  assert.equal(usage.calls, aiCalls.length + 2, 'the shared AI ledger must include every actual Rusty AI call plus the two other-Worker reservations');
  assert.ok(aiBudget.used <= aiBudget.dailyLimit);
  assert.equal(researchRuns, 48, 'the actual research lane must complete on all production-schedule wakes');
});


