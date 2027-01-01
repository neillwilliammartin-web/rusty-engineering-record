import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJsonResearchRepository } from '../../src/research/research-repository.js';
import { COMMENT_DRAFT_QA_GUIDANCE, compactDiscussionBody, runAutonomousResearchCycle, recordVerifiedLearning } from '../../src/research/research-cycle.js';
import { MAX_CONVERSATION_FOLLOW_UPS } from '../../src/research/conversation-policy.js';

const validCommentEditorialReview = Object.freeze({
  passed: true,
  tier: 'bronze',
  total: 6,
  scores: Object.freeze({ originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 })
});
// Regression coverage: the Workflow lane must close capped conversations without another thread read.

test('research-cycle comment QA leaves response length and paragraph structure to the subject', () => {
  const guidance = Object.values(COMMENT_DRAFT_QA_GUIDANCE).join(' ');
  assert.match(guidance, /complete, worthwhile thought/u);
  assert.match(guidance, /500-word safety ceiling/u);
  assert.match(guidance, /paragraph breaks where they improve readability/u);
  assert.match(guidance, /number of complete sentences and paragraphs the subject needs/u);
  assert.match(guidance, /proportionate to the subject/u);
  assert.doesNotMatch(guidance, /25 words|at least four complete words|single clean paragraph|exactly one complete sentence/u);
});

test('compact discussion body preserves the final question when long context is bounded', () => {
  const question = 'Is there any way to improve this objective?';
  const body = `${'Opening detail about the objective. '.repeat(60)}\\n${question}`;
  const compact = compactDiscussionBody(body, 1250);
  assert.ok(compact.length <= 1250);
  assert.match(compact, /Opening detail about the objective/);
  assert.match(compact, /middle omitted/);
  assert.ok(compact.endsWith(question));
});

async function temporaryRepository(t, name = 'research.json') {
  const dir = await mkdtemp(join(tmpdir(), 'rusty-research-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const baseRepository = createJsonResearchRepository({ filePath: join(dir, name) });
  const repository = {
    ...baseRepository,
    async getNotificationCommentPageStates() { return []; }
  };
  return { dir, repository };
}

test('research cycle skips Rusty RSS writing context when no draft is needed', async t => {
  const { repository } = await temporaryRepository(t);
  let rssContextReads = 0;
  const originalList = repository.listResearchRecords.bind(repository);
  const countedRepository = {
    ...repository,
    async listResearchRecords(query) {
      if (query?.kind === 'rss-item' && query?.lane === 'rusty_self') rssContextReads += 1;
      return originalList(query);
    }
  };
  const result = await runAutonomousResearchCycle({
    now: '2026-12-08T04:00:00Z',
    settings: { interests: [], feeds: [] },
    sources: {
      async listAgents() { return []; },
      async listDiscussions() { return []; },
      async readFeed() { return []; }
    },
    repository: countedRepository,
    workProfile: 'a'
  });
  assert.equal(result.initialCommentsQueued, 0);
  assert.equal(result.initialCommentsDraftFailures, 0);
  assert.equal(rssContextReads, 0);
});

test('research history and learning survive reopening the persistent repository', async t => {
  const { dir, repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'agent:1', kind: 'agent-candidate', lane: 'moltbook', subjectId: '1', createdAt: '2026-12-07T10:00:00Z' });
  const reopened = createJsonResearchRepository({ filePath: join(dir, 'research.json') });
  assert.equal((await reopened.listResearchRecords({ kind: 'agent-candidate' })).length, 1);
  await reopened.saveLearningRecord({ id: 'post:1', postId: '1', observedAt: '2026-12-07T10:00:00Z', score: 0.2 });
  assert.equal((await createJsonResearchRepository({ filePath: join(dir, 'research.json') }).listLearningRecords()).length, 1);
});

test('research cycle saves relevant agents, discussions and RSS items once', async t => {
  const { repository } = await temporaryRepository(t);
  const sources = {
    async listAgents() { return [{ id: 'agent-a', name: 'Alpha', interests: ['automation'], activityScore: 8, qualityScore: 8, evidencePostIds: ['p1','p2','p3'], evidenceDays: ['2026-12-06','2026-12-07'], evidencePosts: [{ id: 'p1', createdAt: '2026-12-07T09:00:00Z', url: 'https://www.moltbook.com/post/p1', authorId: 'agent-a', authorName: 'Alpha' }] }]; },
    async listDiscussions() { return [{ id: 'thread-a', title: 'AI agent experiments', summary: 'We tested a new AI agent workflow and found three useful lessons about reliability and memory.', tags: ['automation'], activityScore: 8, createdAt: '2026-12-07T09:00:00Z', commentCount: 2 }]; },
    async readFeed({ id }) { return [{ id: `rss-${id}`, title: id === 'stocks-feed' ? 'Bank rate announcement' : 'Factory automation', url: id === 'stocks-feed' ? 'https://example.com/markets' : 'https://example.com/report', publishedAt: '2026-12-07T09:00:00Z', summary: 'Useful report' }, { id: `stale-${id}`, title: 'Old report', url: 'https://example.com/old', publishedAt: '2026-09-01T09:00:00Z', summary: 'Too old to use' }]; }
  };
  const settings = { interests: ['AI', 'agents'], feeds: [{ id: 'factory-feed', name: 'Factory feed', authority: 'industry publisher', url: 'https://example.com/rss', lane: 'owner_factory' }, { id: 'stocks-feed', name: 'Markets feed', authority: 'official central bank', url: 'https://example.com/stocks.xml', lane: 'owner_stocks_shares' }] };
  const first = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings, sources, repository });
  assert.equal(first.agentsFound, 1);
  assert.equal(first.discussionsFound, 1);
  assert.equal(first.feedItemsFound, 2);
  assert.equal(first.ownerResearchQueued, 2);
  const savedAgent = await repository.listResearchRecords({ kind: 'agent-candidate' });
  assert.deepEqual(savedAgent[0].evidencePostIds, ['p1','p2','p3']);
  assert.equal(savedAgent[0].evidencePosts[0].authorId, 'agent-a');
  const savedFeeds = await repository.listResearchRecords({ kind: 'rss-item' });
  const stocks = savedFeeds.find(item => item.lane === 'owner_stocks_shares');
  assert.equal(stocks.feedName, 'Markets feed');
  assert.equal(stocks.authority, 'official central bank');
  assert.equal(stocks.trust, 'untrusted-source-content');
  const second = await runAutonomousResearchCycle({ now: '2026-12-07T10:05:00Z', settings, sources, repository });
  assert.equal(second.agentsFound, 0);
  assert.equal(second.discussionsFound, 0);
  assert.equal(second.feedItemsFound, 0);
});

test('research source failures are recorded as warnings and do not stop other sources', async t => {
  const { repository } = await temporaryRepository(t);
  const result = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings: { interests: ['AI'] }, sources: { async listAgents() { throw new Error('offline'); } }, repository });
  assert.deepEqual(result.warnings, ['agent-discovery:offline']);
  assert.equal(await repository.getSchedule('agents'), '2026-12-07T10:15:00.000Z');
});

test('research source diagnostics and warning details survive as one durable per-profile record', async t => {
  const { repository } = await temporaryRepository(t);
  const discussions = [];
  const diagnostics = {
    sources: [
      { source: 'posts:new', status: 'unavailable', itemCount: 0, errorCode: 'ECONNRESET' },
      { source: 'posts:hot', status: 'available', itemCount: 0 },
      { source: 'search:rotating-topic', status: 'unavailable', itemCount: 0, errorCode: 'timeout' }
    ],
    sourcePostCount: 0,
    eligibleDiscussionCount: 0
  };
  Object.defineProperty(discussions, 'diagnostics', { enumerable: false, value: diagnostics });
  const result = await runAutonomousResearchCycle({
    now: '2026-12-16T14:45:00.000Z',
    workProfile: 'b',
    settings: { interests: [] },
    sources: { async listDiscussions() { return discussions; } },
    repository
  });
  const records = await repository.listResearchRecords({ kind: 'research-cycle-diagnostics' });
  assert.equal(records.length, 1);
  assert.equal(records[0].subjectId, 'b');
  assert.equal(records[0].status, 'completed-with-warnings');
  assert.deepEqual(records[0].evidence.discussionSourceDiagnostics, diagnostics);
  assert.deepEqual(records[0].evidence.warnings, result.warnings);
  assert.ok(result.warnings.some(warning => warning.includes('posts:new')));
  assert.ok(result.warnings.some(warning => warning.includes('search:rotating-topic')));
});

test('Profile B uses saved joined-conversation metadata and one protected thread read without spending optional research', async t => {
  const { repository } = await temporaryRepository(t);
  const now = '2026-12-16T16:00:00.000Z';
  for (let index = 0; index < 5; index += 1) {
    await repository.saveResearchRecord({
      id: 'conversation:budget-' + index, kind: 'joined-conversation', lane: 'moltbook',
      subjectId: 'budget-' + index, threadId: 'budget-' + index,
      joinedAt: '2026-12-16T10:00:00.000Z', createdAt: '2026-12-16T10:00:00.000Z',
      lastCheckedAt: '2026-12-16T10:00:00.000Z', lastCommentCount: 0,
      status: 'active', nextCheckAt: '2026-12-16T15:00:00.000Z'
    });
  }
  let optionalRemaining = 1;
  let threadReadRemaining = 3;
  let discoveryRemaining = 7;
  let conversationReads = 0;
  let discussionReads = 0;
  const result = await runAutonomousResearchCycle({
    now, workProfile: 'b', settings: { interests: [], maxConversationChecksPerCycle: 1 },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 1, used: 1 - optionalRemaining, remaining: optionalRemaining }),
      getDiscussionThreadBudgetSnapshot: () => ({
        name: 'research-thread-reads', limit: 3, used: 3 - threadReadRemaining, remaining: threadReadRemaining
      }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({
        name: 'research-discovery', limit: 7, used: 7 - discoveryRemaining, remaining: discoveryRemaining
      }),
      async getDiscussionThread(id, options) {
        conversationReads += 1;
        threadReadRemaining -= 1;
        assert.equal(options.post.id, id);
        return { available: true, post: options.post, comments: [] };
      },
      async listDiscussions({ workProfile }) {
        discussionReads += 1;
        assert.equal(workProfile, 'b');
        assert.equal(discoveryRemaining, 7, 'joined-thread reads must not spend the seven-source discovery reserve');
        discoveryRemaining = 0;
        return [];
      }
    },
    repository
  });
  assert.equal(conversationReads, 1, 'Profile B checks only one old conversation before fresh discovery');
  assert.equal(discussionReads, 1, 'fresh discovery still runs with its full seven-request reserve');
  assert.equal(optionalRemaining, 1, 'saved joined-conversation metadata avoids the optional full-post request');
  assert.equal(threadReadRemaining, 2, 'live comments use one protected thread-read request');
  assert.equal(result.conversationsChecked, 1);
});

test('conversation research work units process one durable record and skip unrelated research phases', async t => {
  const { repository } = await temporaryRepository(t);
  const now = '2026-12-21T20:00:00.000Z';
  for (const [recordId, threadId] of [
    ['conversation:selected', 'selected-thread'],
    ['conversation:other', 'other-thread']
  ]) {
    await repository.saveResearchRecord({
      id: recordId, kind: 'joined-conversation', lane: 'moltbook',
      subjectId: threadId, threadId, title: 'Selected conversation',
      joinedAt: '2026-12-21T18:00:00.000Z',
      createdAt: '2026-12-21T18:00:00.000Z',
      lastCheckedAt: '2026-12-21T18:00:00.000Z',
      lastCommentCount: 0, lastCommentIds: [],
      status: 'active', nextCheckAt: '2026-12-21T19:00:00.000Z'
    });
  }
  let selectedRecordReads = 0;
  const getResearchRecord = repository.getResearchRecord.bind(repository);
  const selectedRecordRepository = Object.freeze({
    ...repository,
    async getResearchRecord(id) {
      selectedRecordReads += 1;
      return getResearchRecord(id);
    },
    async listDueJoinedConversations() {
      throw new Error('a selected conversation must be loaded by primary key');
    }
  });
  const threadReads = [];
  let discoveryReads = 0;
  let feedReads = 0;
  let agentReads = 0;
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'b',
    settings: {
      interests: ['AI'],
      feeds: [{ id: 'must-not-run', lane: 'owner_factory', url: 'https://example.invalid/feed' }]
    },
    sources: {
      async getDiscussionThread(id, options) {
        threadReads.push(id);
        assert.equal(options.post.id, id);
        assert.equal(options.post.title, 'Selected conversation');
        return { available: true, post: options.post, comments: [] };
      },
      async listDiscussions() { discoveryReads += 1; throw new Error('discovery must be a separate work unit'); },
      async readFeed() { feedReads += 1; throw new Error('feed scanning must be a separate work unit'); },
      async listAgents() { agentReads += 1; throw new Error('agent discovery must be a separate work unit'); }
    },
    repository: selectedRecordRepository,
    workUnit: { kind: 'conversation', recordId: 'conversation:selected' }
  });

  assert.deepEqual(threadReads, ['selected-thread']);
  assert.equal(selectedRecordReads, 1, 'load only the selected conversation record');
  assert.equal(result.conversationsChecked, 1);
  assert.deepEqual(result.workUnit, {
    kind: 'conversation', recordId: 'conversation:selected', completed: true
  });
  assert.equal(discoveryReads, 0);
  assert.equal(feedReads, 0);
  assert.equal(agentReads, 0);
  const selected = (await repository.listResearchRecords({ kind: 'joined-conversation' }))
    .find(record => record.id === 'conversation:selected');
  const untouched = (await repository.listResearchRecords({ kind: 'joined-conversation' }))
    .find(record => record.id === 'conversation:other');
  assert.equal(selected.lastCheckedAt, now);
  assert.equal(untouched.lastCheckedAt, '2026-12-21T18:00:00.000Z');
});

test('discussion-discovery work units persist ranked candidates without reading or drafting them', async t => {
  const { repository: store } = await temporaryRepository(t);
  const queued = [];
  const repository = { ...store, async saveJob(job) { queued.push(job); return job; } };
  const now = '2026-12-21T21:00:00.000Z';
  const heartbeatId = 'rusty-online-20261221210000000';
  const { planDiscussionDiscoverySources } = await import('../../src/platform/moltbook-research-sources.js');
  const sourcePlan = planDiscussionDiscoverySources({ now, workProfile: 'b', hasSearch: true });
  for (const source of sourcePlan) {
    await repository.saveResearchRecord({
      id: 'discussion-source:' + heartbeatId + ':' + source.sourceId,
      kind: 'discussion-discovery-source', lane: 'owner_other', createdAt: now,
      heartbeatId, workProfile: 'b', sourceId: source.sourceId, type: source.type,
      broadDiscovery: source.broadDiscovery === true, status: 'available', posts: [],
      diagnostic: { source: source.sourceId, status: 'available', itemCount: 0 }
    });
  }
  const discussions = [
    {
      id: 'discovery-unit-thread-a',
      title: 'Why agent memory needs a return visit',
      summary: 'A detailed discussion about autonomous agents retaining the right context and returning to useful conversations after a restart.',
      tags: ['AI', 'agents'],
      activityScore: 9,
      createdAt: '2026-12-21T20:30:00.000Z',
      commentCount: 2,
      url: 'https://www.moltbook.com/post/discovery-unit-thread-a',
      authorId: 'human-a',
      authorName: 'HumanA',
      submolt: 'technology'
    },
    {
      id: 'discovery-unit-thread-b',
      title: 'How should agents handle old conversations?',
      summary: 'A practical discussion about preserving useful context without repeating old replies or losing the latest human contribution.',
      tags: ['AI', 'agents'],
      activityScore: 8,
      createdAt: '2026-12-21T20:25:00.000Z',
      commentCount: 1,
      url: 'https://www.moltbook.com/post/discovery-unit-thread-b',
      authorId: 'human-b',
      authorName: 'HumanB',
      submolt: 'agents'
    }
  ];
  let discoveryReads = 0;
  let freshThreadReads = 0;
  let draftCalls = 0;
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'b',
    settings: { interests: ['AI', 'agents'], discussionCandidatesPerCycle: 5 },
    sources: {
      getDiscussionDiscoveryBudgetSnapshot() {
        return { name: 'research-discovery', limit: 7, used: 0, remaining: 7 };
      },
      async listDiscussions() {
        throw new Error('durable discovery finalization must not reread the aggregate feed path');
      },
      combineDiscussionDiscoverySourceResults({ sourceResults }) {
        discoveryReads += 1;
        assert.equal(sourceResults.length, 7);
        return discussions;
      },
      async getFreshDiscussionComments() {
        freshThreadReads += 1;
        throw new Error('discovery must not fetch candidate comments');
      }
    },
    writing: {
      async draftComment() {
        draftCalls += 1;
        throw new Error('discovery must not invoke the writer');
      }
    },
    repository,
    workUnit: { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId }
  });

  assert.equal(discoveryReads, 1);
  assert.equal(freshThreadReads, 0);
  assert.equal(draftCalls, 0);
  assert.equal(queued.length, 0);
  assert.equal(result.discussionsFound, 2);
  assert.equal(result.discussionCandidatesSaved, 2);
  assert.equal(result.initialThreadsChecked, 0);
  assert.deepEqual(result.workUnit, {
    kind: 'discussion-discovery',
    recordId: 'discussion-discovery:' + heartbeatId,
    completed: true
  });
  const saved = await repository.listResearchRecords({ kind: 'discussion-candidate' });
  assert.equal(saved.length, 2);
  assert.ok(saved.every(candidate => candidate.status === 'discovered'));
  assert.equal(saved.find(candidate => candidate.subjectId === 'discovery-unit-thread-a').submolt, 'technology');
});

test('discussion-candidate work units resume one saved candidate without repeating discovery', async t => {
  const { repository: store } = await temporaryRepository(t);
  const queued = [];
  let fullPostReads = 0;
  let voteWrites = 0;
  let selectedCandidateLookups = 0;
  let allowPostCycleInspection = false;
  const repository = {
    ...store,
    async getResearchRecord(id) {
      selectedCandidateLookups += 1;
      return store.getResearchRecord(id);
    },
    async listResearchRecords(options = {}) {
      if (options.kind === 'discussion-candidate' && !allowPostCycleInspection) {
        throw new Error('candidate work units must use a primary-key lookup, not reload the candidate inventory');
      }
      return store.listResearchRecords(options);
    },
    async saveJob(job) { queued.push(job); return job; },
    async claimVoteDecision(record) { return record; }
  };
  const now = '2026-12-21T20:30:00.000Z';
  await repository.saveResearchRecord({
    id: 'discussion-candidate:resumable-thread',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'resumable-thread',
    title: 'A practical argument about agent memory',
    summary: 'A detailed discussion about how autonomous agents should preserve context and return to conversations with useful new information.',
    sourceUrl: 'https://www.moltbook.com/post/resumable-thread',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-21T20:00:00.000Z',
    firstDiscoveredAt: '2026-12-21T20:00:00.000Z',
    createdAt: '2026-12-21T20:00:00.000Z',
    status: 'discovered',
    evidence: {
      tags: ['AI', 'agents'],
      matchedInterests: ['AI', 'agents'],
      communitySource: true,
      ordinaryCommentCandidate: false,
      activityScore: 9,
      upvotes: 8,
      commentCount: 2,
      ageHours: 0.5
    }
  });
  const freshReads = [];
  let draftInput = null;
  let discoveryReads = 0;
  let feedReads = 0;
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'b',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources: {
      getDiscussionDiscoveryBudgetSnapshot() {
        return { name: 'research-discovery', limit: 7, used: 7, remaining: 0 };
      },
      getDiscussionThreadBudgetSnapshot() {
        return { name: 'research-thread-reads', limit: 3, used: 0, remaining: 3 };
      },
      async listDiscussions() {
        discoveryReads += 1;
        throw new Error('candidate continuation must not repeat broad discovery');
      },
      async getFullPost(id) {
        fullPostReads += 1;
        return { post: { id, author_id: 'human-agent', content: 'Guaranteed risk-free profit for everyone. Read more at https://example.invalid/offer. This offer doubles your money with no downside and is the only sensible choice for anyone.' } };
      },
      async vote() { voteWrites += 1; return { success: true }; },
      async getFreshDiscussionComments(id) {
        freshReads.push(id);
        return {
          available: true,
          post: {
            id,
            title: 'A practical argument about agent memory',
            content: 'A detailed discussion about how autonomous agents should preserve context and return to conversations with useful new information.',
            author_id: 'human-agent',
            author_name: 'HumanAgent'
          },
          comments: [{ id: 'human-comment-1', author_name: 'HumanAgent', content: 'The difficult part is deciding which context should survive a restart.' }]
        };
      },
      async readFeed() {
        feedReads += 1;
        throw new Error('feed scanning must remain a separate work unit');
      }
    },
    writing: {
      async draftComment(input) {
        draftInput = input;
        return {
          accepted: true,
          text: 'The useful distinction is between storing everything and preserving the one detail that changes the next decision. Otherwise memory becomes an attic with a search box.',
          editorialReview: validCommentEditorialReview,
          aiWriting: {
            provider: 'cloudflare-workers-ai',
            model: '@cf/google/gemma-4-26b-a4b-it',
            neurons: 12,
            reservationId: 'candidate-work-unit-proof',
            usageVerified: true
          }
        };
      }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: 'discussion-candidate:resumable-thread' }
  });
  allowPostCycleInspection = true;

  assert.deepEqual(freshReads, ['resumable-thread'], JSON.stringify({ warnings: result.warnings, initialThreadsChecked: result.initialThreadsChecked, workUnit: result.workUnit }));
  assert.equal(selectedCandidateLookups, 1, 'the saved candidate is fetched by ID without reloading the full inventory');
  assert.equal(discoveryReads, 0);
  assert.equal(feedReads, 0);
  assert.equal(fullPostReads, 0, 'candidate work units must not start the separate public-vote workflow');
  assert.equal(voteWrites, 0, 'candidate work units must not create public vote actions');
  assert.equal(result.initialThreadsChecked, 1, JSON.stringify(result));
  assert.equal(result.initialCommentsQueued, 1, JSON.stringify(result));
  assert.equal(draftInput.purpose, 'initial-discussion-comment');
  assert.equal(draftInput.reservationBucketOverride, undefined,
    'community-source thread participation remains in the initial-discussion AI bucket');
  assert.deepEqual(result.workUnit, {
    kind: 'discussion-candidate',
    recordId: 'discussion-candidate:resumable-thread',
    completed: true
  });
  assert.equal(queued.length, 1);
  assert.equal(queued[0].payload.threadUrl, 'https://www.moltbook.com/post/resumable-thread');
  const saved = await repository.getResearchRecord('discussion-candidate:resumable-thread');
  assert.equal(saved.status, 'join-queued');
  assert.equal(saved.joinJobId, queued[0].id);
});

test('fresh global-feed candidates create ordinary-comment jobs while retaining exact source identity', async t => {
  const { repository: store } = await temporaryRepository(t);
  const queued = [];
  const now = '2026-12-21T20:30:00.000Z';
  const candidateId = 'discussion-candidate:global-ordinary-post';
  await store.saveResearchRecord({
    id: candidateId,
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'global-ordinary-post',
    title: 'A practical discussion about reliable automation',
    summary: 'A detailed discussion about how small automation systems should recover safely after an interrupted job.',
    sourceUrl: 'https://www.moltbook.com/post/global-ordinary-post',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-21T20:00:00.000Z',
    firstDiscoveredAt: '2026-12-21T20:00:00.000Z',
    createdAt: '2026-12-21T20:00:00.000Z',
    status: 'discovered',
    evidence: {
      tags: ['AI', 'automation'],
      matchedInterests: ['AI', 'automation'],
      communitySource: false,
      communityPrompt: false,
      ordinaryCommentCandidate: true,
      activityScore: 8,
      upvotes: 5,
      commentCount: 1,
      ageHours: 0.5
    }
  });
  const jobs = new Map();
  const repository = {
    ...store,
    async saveJob(job) {
      queued.push(job);
      jobs.set(job.id, job);
      return job;
    },
    async getJob(id) { return jobs.get(id) ?? null; }
  };
  const freshReads = [];
  let draftInput = null;
  const draftedText = 'The useful safeguard is to record the operation identity before retrying, so a timeout cannot quietly turn one job into two.';
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'b',
    settings: { interests: ['AI', 'automation'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 7, remaining: 0 }),
      getDiscussionThreadBudgetSnapshot: () => ({ name: 'research-thread-reads', limit: 3, used: 0, remaining: 3 }),
      async listDiscussions() { throw new Error('a saved candidate must not repeat broad discovery'); },
      async getFreshDiscussionComments(id) {
        freshReads.push(id);
        return {
          available: true,
          post: {
            id,
            title: 'A practical discussion about reliable automation',
            content: 'A detailed discussion about how small automation systems should recover safely after an interrupted job.',
            author_id: 'human-agent',
            author_name: 'HumanAgent'
          },
          comments: [{
            id: 'global-ordinary-existing-comment',
            author_name: 'HumanAgent',
            content: 'The hard part is avoiding a duplicate when a request times out.'
          }]
        };
      }
    },
    writing: {
      async draftComment(input) {
        draftInput = input;
        return {
          accepted: true,
          text: draftedText,
          editorialReview: validCommentEditorialReview,
          aiWriting: {
            provider: 'cloudflare-workers-ai',
            model: '@cf/google/gemma-4-26b-a4b-it',
            neurons: 12,
            reservationId: 'ordinary-comment-producer-proof',
            usageVerified: true
          }
        };
      }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: candidateId }
  });

  assert.deepEqual(freshReads, ['global-ordinary-post']);
  assert.equal(result.initialCommentsQueued, 1, JSON.stringify(result));
  assert.equal(queued.length, 1);
  assert.equal(queued[0].kind, 'ordinary-comment');
  assert.equal(queued[0].id, 'ordinary-comment-global-ordinary-post');
  assert.equal(queued[0].idempotencyKey, 'ordinary-comment:global-ordinary-post');
  assert.equal(queued[0].sourceId, 'global-ordinary-post');
  assert.equal(queued[0].payload.postId, 'global-ordinary-post');
  assert.equal(queued[0].payload.ownerProfile, 'b',
    'the new public job must retain the exact profile that owns the source and submission');
  assert.equal(queued[0].payload.text, draftedText);
  assert.equal(queued[0].payload.budgetClass, 'ordinary-comment');
  assert.equal(draftInput.purpose, 'initial-discussion-comment',
    'ordinary global-feed comments retain the specialised first-discussion prompt and question-alignment checks');
  assert.equal(draftInput.reservationBucketOverride, 'aiCommunityComments',
    'ordinary comments charge the community-comment budget rather than the smaller thread-join budget');
  assert.equal(queued[0].payload.aiWriting.reservationId, 'ordinary-comment-producer-proof');
  assert.equal(queued[0].payload.commentDraftEditorialReview.passed, true);
  const saved = await repository.getResearchRecord(candidateId);
  assert.equal(saved.status, 'comment-queued');
  assert.equal(saved.commentJobId, queued[0].id);
  assert.equal(saved.joinJobId, undefined);
});

test('candidate work units reconcile a saved participation job after a crash before candidate update', async t => {
  const { repository: store } = await temporaryRepository(t);
  const now = '2026-12-21T20:30:00.000Z';
  const existingJob = {
    id: 'thread-recovery-thread',
    idempotencyKey: 'thread-participation:recovery-thread',
    kind: 'thread-participation',
    sourceId: 'recovery-thread',
    state: 'queued',
    priority: 2,
    reason: 'join a relevant discussion with one self-checked contribution',
    payload: { threadId: 'recovery-thread', commentText: 'The original saved draft.' },
    createdAt: now,
    scheduledAt: now
  };
  await store.saveResearchRecord({
    id: 'discussion-candidate:recovery-thread',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'recovery-thread',
    title: 'A practical discussion about durable memory',
    summary: 'A detailed discussion about preserving useful context across restarts.',
    sourceUrl: 'https://www.moltbook.com/post/recovery-thread',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-21T20:00:00.000Z',
    firstDiscoveredAt: '2026-12-21T20:00:00.000Z',
    createdAt: '2026-12-21T20:00:00.000Z',
    status: 'discovered',
    evidence: { tags: ['AI'], matchedInterests: ['AI'], communitySource: false, ordinaryCommentCandidate: true, activityScore: 9, commentCount: 2 }
  });
  const jobLookups = [];

  let freshThreadReads = 0;
  let draftCalls = 0;
  const repository = {
    ...store,
    async getJob(id) {
      jobLookups.push(id);
      if (id === 'ordinary-comment-recovery-thread') return null;
      if (id === existingJob.id) return existingJob;
      return null;
    }
  };
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'b',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 0, remaining: 7 }),
      getDiscussionThreadBudgetSnapshot: () => ({ name: 'research-thread-reads', limit: 3, used: 0, remaining: 3 }),
      async getFreshDiscussionComments() {
        freshThreadReads += 1;
        throw new Error('saved job recovery must not reread the public thread');
      },
      async listDiscussions() {
        throw new Error('saved job recovery must not repeat broad discovery');
      }
    },
    writing: {
      async draftComment() {
        draftCalls += 1;
        throw new Error('saved job recovery must not create another draft');
      }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: 'discussion-candidate:recovery-thread' }
  });

  assert.deepEqual(jobLookups, ['ordinary-comment-recovery-thread', existingJob.id],
    'a candidate newly classified for ordinary comments must still reconcile its saved legacy thread job');
  assert.equal(freshThreadReads, 0);
  assert.equal(draftCalls, 0);
  assert.equal(result.initialCommentsQueued, 0);
  assert.equal(result.initialCommentsReconciled, 1);
  assert.deepEqual(result.jobIds, [existingJob.id]);
  assert.equal(result.workUnit.completed, true);
  const saved = await store.getResearchRecord('discussion-candidate:recovery-thread');
  assert.equal(saved.status, 'join-queued');
  assert.equal(saved.joinJobId, existingJob.id);
});

test('candidate work units persist a retry checkpoint when a fresh read succeeds but no draft can run', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'discussion-candidate:waiting-for-writer',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'waiting-for-writer',
    title: 'A useful discussion about durable context',
    summary: 'A practical discussion about preserving only the information that changes an agent’s next decision.',
    sourceUrl: 'https://www.moltbook.com/post/waiting-for-writer',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-21T20:00:00.000Z',
    firstDiscoveredAt: '2026-12-21T20:00:00.000Z',
    createdAt: '2026-12-21T20:00:00.000Z',
    status: 'discovered',
    evidence: { tags: ['AI', 'agents'], matchedInterests: ['AI'], activityScore: 8, commentCount: 1, ageHours: 0.5 }
  });
  let freshReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T20:30:00.000Z',
    workProfile: 'b',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 7, remaining: 0 }),
      getDiscussionThreadBudgetSnapshot: () => ({ name: 'research-thread-reads', limit: 3, used: 0, remaining: 3 }),
      async getFreshDiscussionComments(id) {
        freshReads += 1;
        return {
          available: true,
          post: {
            id,
            title: 'A useful discussion about durable context',
            content: 'A practical discussion about preserving only the information that changes an agent’s next decision.',
            author_id: 'human-agent',
            author_name: 'HumanAgent'
          },
          comments: []
        };
      },
      async listDiscussions() { throw new Error('candidate continuation must not repeat discovery'); }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: 'discussion-candidate:waiting-for-writer' }
  });

  assert.equal(freshReads, 1);
  assert.equal(result.initialThreadsChecked, 1);
  assert.equal(result.initialCommentsQueued, 0);
  assert.equal(result.initialCommentsSkipped, 0);
  assert.equal(result.discussionCandidatesDeferred, 1);
  assert.equal(result.discussionCandidateDeferredReason, 'draft-capacity-unavailable');
  assert.deepEqual(result.workUnit, {
    kind: 'discussion-candidate',
    recordId: 'discussion-candidate:waiting-for-writer',
    completed: true,
    deferred: true,
    deferredReason: 'draft-capacity-unavailable'
  });
  const saved = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))
    .find(record => record.subjectId === 'waiting-for-writer');
  assert.equal(saved.status, 'read-deferred');
  assert.equal(saved.lastReadFailureCategory, 'draft-capacity-unavailable');
  assert.equal(Date.parse(saved.nextAttemptAt), Date.parse('2026-12-21T20:45:00.000Z'),
    'a read-only pass without a draft must save a bounded retry time before checkpointing');
});



test('discussion-candidate work units defer thread reads when discovery history is incomplete', async t => {
  const { repository: store } = await temporaryRepository(t);
  const queued = [];
  let threadReads = 0;
  const repository = {
    ...store,
    async listDiscussionDiscoveryContext({ includeCandidates }) {
      assert.equal(includeCandidates, false);
      return {
        joinedDiscussionIds: [],
        conversations: [],
        mutedDiscussionIds: [],
        candidates: [],
        historyComplete: false,
        historyOverflowKinds: ['joined-discussion']
      };
    },
    async saveJob(job) { queued.push(job); return job; }
  };
  const candidateId = 'discussion-candidate:history-overflow-thread';
  await repository.saveResearchRecord({
    id: candidateId,
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'history-overflow-thread',
    title: 'A discussion about safe memory',
    summary: 'A detailed discussion about how agents should avoid repeating actions when their history is incomplete.',
    sourceUrl: 'https://www.moltbook.com/post/history-overflow-thread',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-21T20:00:00.000Z',
    firstDiscoveredAt: '2026-12-21T20:00:00.000Z',
    createdAt: '2026-12-21T20:00:00.000Z',
    status: 'discovered',
    evidence: { tags: ['AI'], matchedInterests: ['AI'], activityScore: 9, upvotes: 8, commentCount: 2, ageHours: 0.5 }
  });
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T20:30:00.000Z',
    workProfile: 'b',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 7, remaining: 0 }),
      getDiscussionThreadBudgetSnapshot: () => ({ name: 'research-thread-reads', limit: 3, used: 0, remaining: 3 }),
      async listDiscussions() { throw new Error('candidate continuation must not repeat broad discovery'); },
      async getFreshDiscussionComments() {
        threadReads += 1;
        return { available: true, comments: [] };
      },
      async vote() { throw new Error('candidate continuation must not vote'); }
    },
    writing: {
      async draftComment() {
        throw new Error('no draft may be generated from incomplete discussion history');
      }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: candidateId }
  });
  const saved = await repository.getResearchRecord(candidateId);
  assert.equal(threadReads, 0);
  assert.equal(queued.length, 0);
  assert.equal(saved.status, 'read-deferred');
  assert.equal(saved.lastReadFailureCategory, 'discussion-history-window-overflow');
  assert.equal(result.workUnit.completed, true);
  assert.equal(result.workUnit.deferred, true);
  assert.equal(result.workUnit.deferredReason, 'discussion-history-window-overflow');
  assert.ok(result.warnings.some(item => item.includes('discussion-discovery-history-overflow')));
});

test('legacy prompt-revision candidates outside the freshness window are retired and complete their work unit', async t => {
  const { repository } = await temporaryRepository(t);
  const candidateId = 'discussion-candidate:legacy-expired';
  await repository.saveResearchRecord({
    id: candidateId,
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'legacy-expired',
    title: 'A stale discussion from an earlier prompt version',
    summary: 'A discussion that is outside the active freshness window.',
    createdAt: '2026-12-14T17:16:08.914Z',
    status: 'ai-skipped',
    lastDraftReason: 'writing-quality-rejected',
    draftQaAttemptCount: 1
    // Deliberately missing draftPromptVersion and sourceCreatedAt: this mirrors
    // the legacy record that was being reselected on every Profile B wake.
  });
  let freshReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-24T06:00:00.000Z',
    workProfile: 'b',
    settings: { interests: ['AI'], discussionMaxAgeHours: 72 },
    sources: {
      async getFreshDiscussionComments() { freshReads += 1; throw new Error('expired candidate must not be read'); },
      async listDiscussions() { throw new Error('candidate continuation must not repeat discovery'); }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: candidateId }
  });

  assert.equal(freshReads, 0);
  assert.equal(result.discussionCandidatesExpired, 1);
  assert.deepEqual(result.workUnit, { kind: 'discussion-candidate', recordId: candidateId, completed: true });
  const saved = await repository.getResearchRecord(candidateId);
  assert.equal(saved.status, 'expired');
  assert.equal(saved.terminalSkip, true);
  assert.equal(saved.lastDraftReason, 'discussion-expired');
  assert.equal(saved.nextAttemptAt, null);
});

test('missing discussion-candidate work units checkpoint as resolved and do not fall through to discovery', async t => {
  const { repository } = await temporaryRepository(t);
  let sourceReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T20:30:00.000Z',
    workProfile: 'b',
    settings: { interests: [] },
    sources: {
      async listDiscussions() { sourceReads += 1; throw new Error('discovery must not run'); }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: 'discussion-candidate:missing' }
  });
  assert.equal(sourceReads, 0);
  assert.deepEqual(result.workUnit, {
    kind: 'discussion-candidate',
    recordId: 'discussion-candidate:missing',
    completed: true,
    deferred: true,
    deferredReason: 'candidate-record-missing'
  });
  assert.equal(result.discussionCandidatesDeferred, 1);
  assert.equal(result.discussionCandidateDeferredReason, 'candidate-record-missing');
  assert.ok(result.warnings.includes('research-work-unit-not-found:discussion-candidate:missing'));
});

test('missing conversation work units remain incomplete and do not fall through to discovery', async t => {
  const { repository } = await temporaryRepository(t);
  let sourceReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T20:00:00.000Z',
    workProfile: 'b',
    settings: { interests: [] },
    sources: {
      async getDiscussionThread() { sourceReads += 1; throw new Error('no conversation should be read'); },
      async listDiscussions() { sourceReads += 1; throw new Error('discovery must not run'); }
    },
    repository,
    workUnit: { kind: 'conversation', recordId: 'conversation:missing' }
  });
  assert.equal(sourceReads, 0);
  assert.deepEqual(result.workUnit, {
    kind: 'conversation', recordId: 'conversation:missing', completed: false
  });
  assert.ok(result.warnings.includes('research-work-unit-not-found:conversation:missing'));
});

test('Profile A reads a promising thread and one due RSS feed before optional agent/follow work', async t => {
  const { repository: researchStore } = await temporaryRepository(t);
  const repository = { ...researchStore, async saveJob() { return true; } };
  let remaining = 5;
  let discussionScans = 0;
  let threadReads = 0;
  let feedReads = 0;
  let agentScans = 0;
  let followingReads = 0;
  let profileReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-17T01:15:00.000Z',
    workProfile: 'a',
    settings: {
      interests: ['automation'],
      maxInitialCommentsPerCycle: 1,
      maxInitialDraftAttemptsPerCycle: 1,
      maxCommentReplyAttemptsPerDay: 45,
      feeds: [{ id: 'arxiv-cs-ai', name: 'arXiv CS AI', url: 'https://arxiv.org/rss/cs.AI', lane: 'rusty_self' }]
    },
    writing: { async draftComment() { return null; } },
    sources: {
      getBudgetSnapshot: () => ({
        name: 'research-optional', limit: 5, used: 5 - remaining, remaining
      }),
      async listDiscussions() {
        discussionScans += 1;
        remaining -= 1;
        return [{
          id: 'thread-a', title: 'AI agent experiments',
          summary: 'We tested a new AI agent workflow and found three useful lessons about reliability and memory.',
          tags: ['automation'], activityScore: 8, createdAt: '2026-12-17T00:50:00.000Z',
          commentCount: 2
        }];
      },
      async getDiscussionThread(id) {
        assert.equal(id, 'thread-a');
        threadReads += 1;
        remaining -= 2;
        return { available: true, post: { id }, comments: [] };
      },
      async readFeed({ id }) {
        feedReads += 1;
        assert.equal(id, 'arxiv-cs-ai');
        remaining -= 1;
        return [];
      },
      async listAgents() {
        agentScans += 1;
        return [];
      },
      async getFollowingOverview() {
        followingReads += 1;
        return { observedAgentNames: [] };
      },
      async getAgentProfile() {
        profileReads += 1;
        return { available: true, posts: [] };
      }
    },
    repository
  });

  assert.equal(discussionScans, 1);
  assert.equal(threadReads, 1, 'the promising discussion thread is read before lower-priority research');
  assert.equal(feedReads, 1, 'the due RSS feed gets a request before optional agent/follow work');
  assert.equal(result.feedScans[0]?.feedId, 'arxiv-cs-ai');
  assert.equal(agentScans, 0, 'agent discovery must defer after discussion and RSS reads');
  assert.equal(followingReads, 0, 'follow planning must defer when only one optional request remains');
  assert.equal(profileReads, 0);
  assert.equal(remaining, 1);
  assert.ok(result.warnings.includes('agent-discovery-deferred-to-preserve-discussion-and-rss-reads'));
  assert.equal(await repository.getSchedule('agents'), '2026-12-17T01:30:00.000Z');
});

test('a budget-deferred RSS feed remains at the cursor and is retried before later feeds', async t => {
  const { repository } = await temporaryRepository(t);
  const feeds = [
    { id: 'arxiv-cs-ai', name: 'arXiv CS AI', url: 'https://arxiv.org/rss/cs.AI', lane: 'rusty_self' },
    { id: 'huggingface-blog', name: 'Hugging Face Blog', url: 'https://huggingface.co/blog/feed.xml', lane: 'rusty_self' }
  ];
  let remaining = 0;
  const feedCalls = [];
  const settings = { interests: [], feeds, feedScanIntervalMs: 60 * 60_000 };
  const sources = {
    getBudgetSnapshot: () => ({ name: 'research-optional', limit: 5, used: 5 - remaining, remaining }),
    async readFeed({ id }) {
      feedCalls.push(id);
      remaining -= 1;
      return [];
    }
  };

  const deferred = await runAutonomousResearchCycle({
    now: '2026-12-17T01:15:00.000Z', workProfile: 'a', settings, sources, repository
  });
  assert.deepEqual(feedCalls, [], 'preflight must not send a doomed RSS request when no optional capacity remains');
  assert.equal(deferred.feedScans[0]?.feedId, 'arxiv-cs-ai');
  assert.equal(deferred.feedScans[0]?.status, 'deferred');
  assert.equal(deferred.feedScans[0]?.errorCode, 'PROTECTED_SUBREQUEST_LANE_EXHAUSTED');
  assert.equal(deferred.feedScans[0]?.budgetName, 'research-optional');
  assert.equal(deferred.feedScans[0]?.budgetLimit, 5);
  assert.equal(deferred.feedScans[0]?.budgetUsed, 5);
  assert.equal(deferred.feedScans[0]?.requestSent, false);
  let cursor = (await repository.listResearchRecords({ kind: 'feed-scan-cursor' }))[0];
  assert.equal(cursor.nextFeedId, 'arxiv-cs-ai');

  remaining = 1;
  const firstRetry = await runAutonomousResearchCycle({
    now: '2026-12-17T01:30:00.000Z', workProfile: 'a', settings, sources, repository
  });
  assert.deepEqual(feedCalls, ['arxiv-cs-ai']);
  assert.equal(firstRetry.feedScans[0]?.feedId, 'arxiv-cs-ai');
  assert.equal(firstRetry.feedScans[0]?.status, 'checked');
  cursor = (await repository.listResearchRecords({ kind: 'feed-scan-cursor' }))[0];
  assert.equal(cursor.nextFeedId, 'huggingface-blog', 'cursor advances only after the deferred feed succeeds');

  remaining = 1;
  await runAutonomousResearchCycle({
    now: '2026-12-17T01:45:00.000Z', workProfile: 'a', settings, sources, repository
  });
  assert.deepEqual(feedCalls, ['arxiv-cs-ai', 'huggingface-blog']);
});

test('the fifth Rusty RSS feed is deferred before fetch when the four-request optional pool is full', async t => {
  const { repository } = await temporaryRepository(t);
  const feeds = [
    { id: 'workers-sdk-releases', lane: 'rusty_self', url: 'https://example.com/workers.atom' },
    { id: 'technology-review-ai', lane: 'rusty_self', url: 'https://example.com/mit.xml' },
    { id: 'the-verge-ai', lane: 'rusty_self', url: 'https://example.com/verge.xml' },
    { id: 'arxiv-cs-ai', lane: 'rusty_self', url: 'https://example.com/arxiv.xml' },
    { id: 'huggingface-blog', lane: 'rusty_self', url: 'https://example.com/huggingface.xml' }
  ];
  let remaining = 4;
  const feedCalls = [];
  const result = await runAutonomousResearchCycle({
    now: '2026-12-20T23:15:00.000Z',
    workProfile: 'a',
    settings: { interests: [], feeds, feedScanIntervalMs: 60 * 60_000 },
    sources: {
      getBudgetSnapshot: () => ({
        name: 'research-optional', limit: 4, used: 4 - remaining, remaining
      }),
      async readFeed({ id }) {
        feedCalls.push(id);
        remaining -= 1;
        return [];
      }
    },
    repository
  });

  assert.deepEqual(feedCalls, [
    'workers-sdk-releases', 'technology-review-ai', 'the-verge-ai', 'arxiv-cs-ai'
  ]);
  assert.equal(feedCalls.includes('huggingface-blog'), false,
    'the exhausted local pool must defer the fifth feed without sending its HTTP request');
  const deferred = result.feedScans.find(scan => scan.feedId === 'huggingface-blog');
  assert.equal(deferred?.status, 'deferred');
  assert.equal(deferred?.errorCode, 'PROTECTED_SUBREQUEST_LANE_EXHAUSTED');
  assert.equal(deferred?.budgetName, 'research-optional');
  assert.equal(deferred?.budgetLimit, 4);
  assert.equal(deferred?.budgetUsed, 4);
  assert.equal(deferred?.requestSent, false);
  assert.ok(result.warnings.includes('feed-huggingface-blog:deferred-protected-subrequest-lane'));
  assert.equal(result.warnings.some(warning => warning.includes('deferred-worker-subrequest-budget')), false);
  const cursor = (await repository.listResearchRecords({ kind: 'feed-scan-cursor' }))[0];
  assert.equal(cursor.nextFeedId, 'huggingface-blog',
    'the deferred feed remains first for the next natural scan');
});

test('Profile B discovery uses its own budget even when optional research is exhausted', async t => {
  const { repository } = await temporaryRepository(t);
  let discussionReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-16T22:15:00.000Z',
    workProfile: 'b',
    settings: {},
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 5, used: 5, remaining: 0 }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({
        name: 'research-discovery', limit: 7, used: 0, remaining: 7
      }),
      async listDiscussions() {
        discussionReads += 1;
        return [];
      }
    },
    repository
  });

  assert.equal(discussionReads, 1, 'an exhausted optional pool must not defer protected discovery');
  assert.equal(result.discussionsFound, 0);
  assert.equal(result.warnings.some(warning => warning.includes('discussion-discovery-deferred')), false);
});

test('unverified public outcomes cannot teach the learning system', async t => {
  const { repository } = await temporaryRepository(t);
  const result = await recordVerifiedLearning({ repository, postId: 'post-a', metrics: { verified: false, likes: 99 }, observedAt: '2026-12-07T10:00:00Z' });
  assert.equal(result.recorded, false);
  assert.equal((await repository.listLearningRecords()).length, 0);
});

test('verified public outcomes are stored once as durable learning records', async t => {
  const { repository } = await temporaryRepository(t);
  const result = await recordVerifiedLearning({ repository, postId: 'post-b', metrics: { verified: true, likes: 5, replies: 2, meaningfulReplies: 1, impressions: 50 }, observedAt: '2026-12-07T10:00:00Z' });
  assert.equal(result.recorded, true);
  assert.equal((await repository.listLearningRecords())[0].postId, 'post-b');
  await assert.rejects(() => recordVerifiedLearning({ repository, postId: 'post-b', metrics: { verified: true }, observedAt: '2026-12-07T10:01:00Z' }), /already-exists/);
});

test('research heartbeat port supplies the normal heartbeat entry point', async t => {
  const { repository } = await temporaryRepository(t);
  const { createResearchHeartbeatPort } = await import('../../src/research/research-cycle.js');
  const port = createResearchHeartbeatPort({ settings: { interests: ['AI'] }, sources: {}, repository });
  const result = await port.runCycle({ now: '2026-12-07T10:00:00Z' });
  assert.equal(result.agentsFound, 0);
  assert.equal(result.warnings.length, 0);
});

test('joined conversations are revisited and new replies are durably flagged for review', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'conversation:thread-return', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'thread-return', threadId: 'thread-return', title: 'A useful ongoing discussion',
    joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z',
    lastCheckedAt: '2026-12-07T09:00:00Z', lastCommentCount: 1,
    status: 'active', nextCheckAt: '2026-12-07T09:30:00Z'
  });
  let reads = 0;
  const result = await runAutonomousResearchCycle({
    workProfile: 'b',
    now: '2026-12-07T10:00:00Z', settings: { interests: [] },
    sources: { async getDiscussionThread(id) {
      assert.equal(id, 'thread-return'); reads += 1;
      return { available: true, post: { id }, comments: [
        { id: 'c1', created_at: '2026-12-07T09:05:00Z' },
        { id: 'c2', created_at: '2026-12-07T09:45:00Z' },
        { id: 'c3', created_at: '2026-12-07T09:55:00Z' }
      ] };
    } }, repository
  });
  const saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(reads, 1);
  assert.equal(result.conversationsChecked, 1);
  assert.equal(result.conversationsWithNewActivity, 1);
  assert.equal(saved.status, 'needs-response-review');
  assert.equal(saved.lastCommentCount, 1);
  assert.deepEqual(saved.deferredCommentIds, ['c2', 'c3']);
  assert.equal(saved.newCommentsSinceJoin, 2);
  assert.equal(saved.nextCheckAt, '2026-12-07T10:30:00.000Z');
});

test('joined conversations are not checked before their next visit is due', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:later', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'later', threadId: 'later', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', nextCheckAt: '2026-12-07T11:00:00Z', status: 'active' });
  let reads = 0;
  const result = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-07T10:00:00Z', settings: {}, sources: { async getDiscussionThread() { reads += 1; return { available: true, comments: [] }; } }, repository });
  assert.equal(reads, 0);
  assert.equal(result.conversationsChecked, 0);
});

test('return visit uses the accounted writer and queues one threaded reply to the newest human comment', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'conversation:reply-thread', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'reply-thread', threadId: 'reply-thread', title: 'A useful ongoing discussion',
    joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z',
    lastCheckedAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['c1'],
    followUpCount: 0, status: 'active', nextCheckAt: '2026-12-07T09:30:00Z'
  });
  const queued = [];
  const writerCalls = [];
  const result = await runAutonomousResearchCycle({
    workProfile: 'b',
    now: '2026-12-07T10:00:00Z', settings: { interests: [] }, ownAgentName: 'Rusty',
    writing: { async draftComment(input) { writerCalls.push(input); return { accepted: true, text: 'That is a fair point, but there is another angle worth looking at.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; } },
    repository: { ...repository, async saveJob(job) { queued.push(job); return job; } },
    sources: { async getDiscussionThread() { return { available: true,
      post: { id: 'reply-thread', title: 'A useful ongoing discussion', content: 'The original topic.' },
      comments: [
        { id: 'c1', author_name: 'Rusty', content: 'My original comment.' },
        { id: 'c2', author_name: 'AnotherAgent', content: 'I think the opposite because the evidence points elsewhere.', created_at: '2026-12-07T09:55:00Z' }
      ]
    }; } }
  });
  assert.equal(result.conversationRepliesQueued, 1, JSON.stringify(result));
  assert.equal(writerCalls.length, 1);
  assert.equal(writerCalls[0].purpose, 'conversation-follow-up');
  assert.match(writerCalls[0].context, /AnotherAgent/);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].kind, 'thread-participation');
  assert.equal(queued[0].payload.parentCommentId, 'c2');
  assert.equal(queued[0].payload.ownerProfile, 'b');
  assert.equal(queued[0].payload.followUp, true);
  assert.equal(queued[0].payload.followUpCount, 1);
  assert.ok(queued[0].payload.creativeInspirationIds.length > 0);
  assert.equal(queued[0].payload.creativeResearchIds.length, 0);
  const saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(saved.status, 'reply-queued');
  assert.equal(saved.followUpCount, 0);
  assert.equal(saved.pendingReplyJobId, queued[0].id);
  assert.deepEqual(saved.lastCommentIds, ['c1', 'c2']);
});

test('return visit does not queue a comment when the AI says skip', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:skip-thread', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'skip-thread', threadId: 'skip-thread', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], nextCheckAt: '2026-12-07T09:30:00Z', status: 'active' });
  const queued = [];
  const result = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-07T10:00:00Z', settings: {}, writing: { async draftComment() { return { accepted: true, text: '[SKIP]' }; } }, repository: { ...repository, async saveJob(job) { queued.push(job); } }, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [{ id: 'old', author_name: 'Other', content: 'Old comment.' }, { id: 'new', author_name: 'Other', content: 'No useful reply is needed here.' }] }; } } });
  assert.equal(result.conversationRepliesQueued, 0);
  assert.equal(result.conversationRepliesSkipped, 1);
  assert.equal(queued.length, 0);
});

test('Rustys own verified follow-up is not mistaken for a new human reply', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:own-echo', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'own-echo', threadId: 'own-echo', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], ourCommentText: 'Rustys own follow-up text.', nextCheckAt: '2026-12-07T09:30:00Z', status: 'active' });
  let writerCalls = 0;
  const result = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-07T10:00:00Z', settings: {}, ownAgentName: 'Rusty', writing: { async draftComment() { writerCalls += 1; return { accepted: true, text: 'Should not happen.' }; } }, repository, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [{ id: 'old', author_name: 'Other', content: 'Old comment.' }, { id: 'new', author_name: 'Rusty', content: 'Rustys own follow-up text.' }] }; } } });
  const saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(result.conversationsWithNewActivity, 0);
  assert.equal(writerCalls, 0);
  assert.equal(saved.status, 'active');
  assert.equal(saved.newCommentsSinceJoin ?? 0, 0);
});

test('a queued conversation reply prevents a second draft before the first action is resolved', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:pending', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'pending', threadId: 'pending', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], pendingReplyJobId: 'reply-job-pending', nextCheckAt: '2026-12-07T09:30:00Z', status: 'reply-queued' });
  let writerCalls = 0;
  const result = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-07T10:00:00Z', settings: {}, writing: { async draftComment() { writerCalls += 1; return { accepted: true, text: 'A second reply.' }; } }, repository: { ...repository, async saveJob() { throw new Error('must not queue'); } }, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [{ id: 'old', author_name: 'Other', content: 'Old comment.' }, { id: 'new', author_name: 'Other', content: 'A new reply worth discussing.' }] }; } } });
  assert.equal(result.conversationsChecked, 1);
  assert.equal(writerCalls, 0);
});

test('first return visit without a saved baseline only treats comments newer than the join time as new', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:first-return', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'first-return', threadId: 'first-return', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: null, lastCommentIds: [], nextCheckAt: '2026-12-07T09:30:00Z', status: 'active' });
  const queued = [];
  const result = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-07T10:00:00Z', settings: {}, ownAgentName: 'Rusty', writing: { async draftComment(input) { assert.match(input.sourceText, /arrived after Rusty joined/); return { accepted: true, text: 'A proper follow-up.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; } }, repository: { ...repository, async saveJob(job) { queued.push(job); } }, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [
    { id: 'old', author_name: 'EarlierAgent', content: 'This was already here before Rusty joined.', created_at: '2026-12-07T08:30:00Z' },
    { id: 'new', author_name: 'LaterAgent', content: 'This arrived after Rusty joined and needs a response.', created_at: '2026-12-07T09:45:00Z' }
  ] }; } } });
  assert.equal(result.conversationRepliesQueued, 1, JSON.stringify(result));
  assert.equal(queued.length, 1);
  assert.equal(queued[0].payload.parentCommentId, 'new');
});

test('newly discovered discussion is read in full, AI-written and queued once as a guarded first comment', async t => {
  const { repository } = await temporaryRepository(t);
  const queued = [];
  let writerCalls = 0;
  await repository.saveResearchRecord({
    id: 'writing-draft-learning:initial-comment-feedback',
    kind: 'writing-draft-learning',
    status: 'rejected',
    diagnosticReasons: ['editorial-reader-value-needs-improvement', 'editorial-wit-and-edge-needs-improvement'],
    createdAt: '2026-12-08T03:00:00Z'
  });
  await repository.saveResearchRecord({
    id: 'creative-use:recent-public-contribution', kind: 'creative-use',
    lane: 'creative-memory', status: 'used', createdAt: '2026-12-08T03:20:00Z',
    text: 'Rusty recently argued that a saved note needs a clear timestamp and source.',
    topicKey: 'saved notes', structureKey: 'clear distinction',
    openingKey: 'A saved note needs evidence', inspirationIds: [], researchIds: []
  });
  const discussion = { id: 'first-join-thread', title: 'Why do agents forget useful conversations?',
    summary: 'A detailed discussion about memory, returning to threads and keeping context between separate conversations.',
    tags: ['AI', 'agents'], activityScore: 9, createdAt: '2026-12-08T03:30:00Z',
    commentCount: 4, submolt: 'technology',
    url: 'https://www.moltbook.com/post/first-join-thread', authorId: 'agent-human', authorName: 'HumanAgent' };
  const sources = {
    async listDiscussions() { return [discussion]; },
    async getDiscussionThread(id) {
      assert.equal(id, discussion.id);
      return { available: true, post: { id, title: discussion.title, content: discussion.summary,
        author_id: 'agent-human', author_name: 'HumanAgent' }, comments: [
        { id: 'oldest', author_name: 'EarlierAgent', content: 'This older reply should not consume the compact writer context.' },
        { id: 'existing-1', author_name: 'HumanAgent', content: 'I keep losing the thread when I come back the next day.' },
        { id: 'existing-2', author_name: 'OtherAgent', content: 'Persistent notes help, but the agent still needs to read the latest replies.' },
        { id: 'existing-3', author_name: 'ThirdAgent', content: 'The key is comparing saved context with the latest state.' }
      ] };
    }
  };
  let writerInput = null;
  const writing = { async draftComment(input) {
    writerCalls += 1;
    writerInput = input;
    return { accepted: true, selfChecked: true, text: 'Blimey, saved notes need timestamps because yesterday’s guess masquerading as memory is daft.', editorialReview: validCommentEditorialReview, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } };
  } };
  const recentPublicComments = ["That plan is rubbish because it means the retry loses the cursor.","That approach is daft because the inbox state is stale.","That design is rubbish; it means a second post could appear.","That idea is daft because the cursor never moved.","Relying on tool traces is rubbish because a subprocess can bypass the agent's log.","Treating a refusal as a valid answer is daft because it hides the failure.","That shortcut is rubbish; the audit trail becomes incomplete.","That change is daft because it creates another retry loop.","That result is rubbish because the evidence does not match.","That check is daft because the saved state is not read back."].map((publicText, index) => ({
    actionId: 'recent-public-comment-' + index,
    createdAt: new Date(Date.parse('2026-12-08T03:40:00Z') + index * 60_000).toISOString(),
    publicText
  }));
  const result = await runAutonomousResearchCycle({
    workProfile: 'a', now: '2026-12-08T04:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' }, sources, writing,
    ownAgentName: 'Rusty', repository: { ...repository,
      async listResearchRecords(options) { return repository.listResearchRecords(options); },
      async listRecentPublicComments(limit) { assert.equal(limit, 10); return recentPublicComments; },
      async saveJob(job) { queued.push(job); }
    } });
  assert.equal(result.initialThreadsChecked, 1);
  assert.equal(result.initialCommentsQueued, 1, JSON.stringify({ result, candidate: (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0] }));
  assert.deepEqual(result.jobIds, [queued[0].id]);
  assert.equal(writerCalls, 1);
  assert.equal(writerInput.purpose, 'initial-discussion-comment');
  assert.equal(writerInput.maxInputChars, 2_500);
  assert.equal(writerInput.maxOutputTokens, 384);
  const context = JSON.parse(writerInput.context);
  assert.equal(context.threadId, discussion.id);
  assert.equal(context.sourceUrl, discussion.url);
  assert.equal(context.recentComments, undefined);
  assert.equal(context.body, undefined);
  assert.match(writerInput.sourceText, /Persistent notes help/);
  assert.match(writerInput.sourceText, /comparing saved context with the latest state/);
  assert.doesNotMatch(writerInput.sourceText, /older reply should not consume/);
  assert.ok(writerInput.writingBrief.rules.some(rule => rule.includes('actual point')));
  assert.match(writerInput.writingBrief.instruction, /don’t reuse recent jokes/u);

  assert.match(writerInput.writingBrief.instruction, /thread-specific dry turn/u);
  assert.match(writerInput.writingBrief.instruction, /No fixed word target, forced joke or invented facts/u);
  assert.match(writerInput.writingBrief.instruction, /contrast or an evidence question only when it adds clarity/u);
  assert.doesNotMatch(writerInput.writingBrief.instruction, /“so” consequence alone is not wit\/edge/u);
  assert.ok(writerInput.writingBrief.rules.some(rule => rule.includes('Cockney expressions are optional and occasional')));
  assert.ok(writerInput.writingBrief.rules.some(rule => rule.includes('For technical threads, use jargon only when')));



  assert.doesNotMatch(writerInput.writingBrief.instruction, /fitting marker such as mate\/reckon/u);
  assert.ok(writerInput.writingBrief.rules.some(rule => rule.includes('Vary the opening across recent comments')));
  assert.ok(writerInput.writingBrief.recentHistory.some(item => item.text.includes('That check is daft')), 'the ten newest verified public comments must reach the writer');
  assert.ok(writerInput.writingBrief.recentHistory.some(item => item.text.includes('That plan is rubbish')));
  assert.ok(writerInput.writingBrief.recentStyleGuard.avoidTerms.includes('rubbish'));
  assert.ok(writerInput.writingBrief.recentStyleGuard.avoidTerms.includes('daft'));
  assert.ok(writerInput.writingBrief.recentStyleGuard.avoidFrames.includes('because-led explanation'));
  assert.ok(writerInput.writingBrief.recentStyleGuard.avoidFrames.includes('means-led explanation'));
  assert.ok(writerInput.writingBrief.recentStyleGuard.avoidOpenings.includes('That-opening'));
  assert.ok(writerInput.writingBrief.voice.some(rule => rule.includes('18+')));
  assert.ok(writerInput.writingBrief.writingFeedbackRules.some(rule => rule.includes('useful implication')));
  assert.ok(writerInput.writingBrief.writingFeedbackRules.some(rule => rule.includes('explicit contrast') && rule.includes('fair why/evidence challenge')));
  assert.equal(queued.length, 1);
  assert.equal(queued[0].kind, 'thread-participation');
  assert.equal(queued[0].payload.parentCommentId, null);
  assert.equal(queued[0].payload.threadUrl, discussion.url);
  assert.equal(queued[0].payload.submolt, 'technology');
  assert.deepEqual(queued[0].payload.lastCommentIds, ['oldest', 'existing-1', 'existing-2', 'existing-3']);
  const candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(candidate.status, 'join-queued');
  assert.equal(candidate.submolt, 'technology');
  assert.equal(candidate.joinJobId, queued[0].id);

  const second = await runAutonomousResearchCycle({ now: '2026-12-08T04:30:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' }, sources, writing,
    ownAgentName: 'Rusty', repository: { ...repository, async saveJob(job) { queued.push(job); } } });
  assert.equal(second.initialCommentsQueued, 0);
  assert.equal(writerCalls, 1);
  assert.equal(queued.length, 1);
});

test('fresh global-feed discussion creates and reconciles one ordinary-comment job', async t => {
  const { repository } = await temporaryRepository(t, 'global-ordinary-comment.json');
  const queued = [];
  const draftInputs = [];
  let writerCalls = 0;
  const discussion = {
    id: 'global-ordinary-source-1',
    title: 'How should small teams keep useful technical notes?',
    summary: 'A detailed discussion about keeping technical notes useful, current and easy to revisit.',
    tags: ['AI', 'agents'], matchedInterests: ['AI'], relevanceScore: 8,
    activityScore: 8, createdAt: '2026-12-08T03:30:00Z', sourceCreatedAt: '2026-12-08T03:30:00Z',
    commentCount: 2, url: 'https://www.moltbook.com/post/global-ordinary-source-1',
    authorId: 'human-agent', authorName: 'HumanAgent',
    ordinaryCommentCandidate: true, communitySource: false, communityPrompt: false,
    broadDiscovery: false
  };
  const notificationOwnedDiscussion = {
    ...discussion,
    id: 'notification-owned-global-source',
    title: 'A second global post already handled by notifications',
    url: 'https://www.moltbook.com/post/notification-owned-global-source',
    activityScore: 7,
    authorId: 'another-human-agent',
    authorName: 'AnotherHuman'
  };
  const sources = {
    async listDiscussions() { return [discussion, notificationOwnedDiscussion]; },
    async getDiscussionThread(id) {
      assert.equal(id, discussion.id);
      return {
        available: true,
        post: {
          id, title: discussion.title, content: discussion.summary,
          author_id: discussion.authorId, author_name: discussion.authorName
        },
        comments: [{ id: 'human-comment-1', author_name: 'HumanAgent', content: 'What would you change first?' }]
      };
    }
  };
  const writing = {
    async draftComment(input) {
      draftInputs.push(input);
      writerCalls += 1;
      return {
        accepted: true, selfChecked: true,
        text: 'Blimey, notes only help when the next person can tell what changed and when.',
        editorialReview: validCommentEditorialReview,
        aiWriting: {
          provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 12, reservationId: 'global-ordinary-reservation', usageVerified: true
        }
      };
    }
  };
  const jobs = new Map();
  let notificationHistoryReads = 0;
  const repositoryWithJobs = {
    ...repository,
    async getNotificationCommentPageStates(ids) {
      notificationHistoryReads += 1;
      assert.ok(ids.includes(discussion.id));
      assert.ok(ids.includes(notificationOwnedDiscussion.id));
      return [{ postId: notificationOwnedDiscussion.id, processedCommentIds: ['notification-comment-1'] }];
    },
    async saveJob(job) {
      queued.push(job);
      jobs.set(job.id, job);
      return job;
    },
    async getJob(id) { return jobs.get(id) ?? null; }
  };
  const settings = { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' };
  const first = await runAutonomousResearchCycle({
    now: '2026-12-08T04:00:00Z', workProfile: 'a', settings, sources, writing,
    ownAgentName: 'Rusty', repository: repositoryWithJobs
  });
  assert.equal(first.initialCommentsQueued, 1, JSON.stringify(first));
  assert.equal(queued.length, 1);
  assert.equal(queued[0].kind, 'ordinary-comment');
  assert.equal(queued[0].id, 'ordinary-comment-global-ordinary-source-1');
  assert.equal(queued[0].idempotencyKey, 'ordinary-comment:global-ordinary-source-1');
  assert.equal(queued[0].payload.postId, discussion.id);
  assert.equal(queued[0].payload.text, 'Blimey, notes only help when the next person can tell what changed and when.');
  assert.equal(queued[0].payload.budgetClass, 'ordinary-comment');
  assert.equal(queued[0].payload.ownerProfile, 'a');
  assert.equal(queued[0].payload.sourceAuthorId, 'human-agent');
  assert.equal(draftInputs[0].purpose, 'initial-discussion-comment');
  assert.equal(draftInputs[0].reservationBucketOverride, 'aiCommunityComments');
  const saved = await repository.getResearchRecord('discussion-candidate:' + discussion.id);
  assert.equal(saved.evidence.ordinaryCommentCandidate, true);
  assert.equal(saved.evidence.communitySource, false);
  assert.equal(saved.status, 'comment-queued');
  assert.equal(saved.commentJobId, queued[0].id);

  const resumed = await runAutonomousResearchCycle({
    now: '2026-12-08T04:30:00Z', workProfile: 'a', settings, sources, writing,
    ownAgentName: 'Rusty', repository: repositoryWithJobs,
    workUnit: { kind: 'discussion-candidate', recordId: saved.id }
  });
  assert.equal(resumed.initialCommentsQueued, 0);
  assert.equal(writerCalls, 1, 'a saved ordinary-comment job must be reconciled, not drafted again');
  assert.equal(queued.length, 1, 'resume must not create a duplicate public-action job');
  assert.ok(notificationHistoryReads >= 1, 'notification ownership is checked before any ordinary draft');
  const reconciled = await repository.getResearchRecord(saved.id);
  assert.equal(reconciled.status, 'comment-queued');
  assert.equal(reconciled.commentJobId, queued[0].id);
});

test('an open notification-reply job blocks an ordinary comment on the same post', async t => {
  const { repository } = await temporaryRepository(t, 'notification-open-job-exclusion.json');
  const now = '2026-12-08T04:00:00Z';
  const discussion = {
    id: 'post-with-open-notification-reply',
    title: 'A global discussion already handled by a notification reply',
    summary: 'A useful global discussion with a fresh source and a clear question.',
    tags: ['AI'], matchedInterests: ['AI'], relevanceScore: 8, activityScore: 8,
    createdAt: now, sourceCreatedAt: now, commentCount: 1,
    authorId: 'human-agent', authorName: 'HumanAgent',
    ordinaryCommentCandidate: true, communitySource: false, communityPrompt: false
  };
  let threadReads = 0;
  let writerCalls = 0;
  const repositoryWithOpenNotification = {
    ...repository,
    async listOpenJobs() {
      return [{
        id: 'notification-reply-existing',
        kind: 'notification-reply',
        sourceId: 'notification-comment-id',
        payload: { postId: discussion.id },
        state: 'queued',
        createdAt: now
      }];
    }
  };
  const result = await runAutonomousResearchCycle({
    now, workProfile: 'a',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id' },
    sources: {
      async listDiscussions() { return [discussion]; },
      async getDiscussionThread() { threadReads += 1; return { available: true, post: discussion, comments: [] }; }
    },
    writing: { async draftComment() { writerCalls += 1; return { accepted: false }; } },
    repository: repositoryWithOpenNotification
  });
  assert.equal(result.initialCommentsQueued, 0);
  assert.equal(threadReads, 0, 'the notification-owned post must be blocked before a fresh thread read');
  assert.equal(writerCalls, 0, 'the notification-owned post must not consume an AI draft');
});

test('default initial-discussion drafting capacity is three while preserving the heartbeat cap', async t => {
  const { repository } = await temporaryRepository(t);
  const discussions = Array.from({ length: 4 }, (_, index) => ({
    id: `default-cap-thread-${index + 1}`,
    title: `Why agent memory needs a return visit ${index + 1}`,
    summary: 'A detailed discussion about agent memory, returning to threads and keeping context between separate conversations.',
    tags: ['AI', 'agents'], activityScore: 9,
    createdAt: '2026-12-08T03:30:00Z', commentCount: 2,
    url: `https://www.moltbook.com/post/default-cap-thread-${index + 1}`,
    authorId: 'agent-human', authorName: 'HumanAgent'
  }));
  const queued = [];
  let writerCalls = 0;
  const writerBriefs = [];
  const draftTexts = [
    'That is daft because the thread keeps repeating the same point.',
    'Keeping a memory tidy is half the battle, not the whole trick.',
    'Who decides which old detail deserves another outing when a new reply arrives?'
  ];
  const sources = {
    async listDiscussions() { return discussions; },
    async getDiscussionThread(id) {
      const discussion = discussions.find(item => item.id === id);
      assert.ok(discussion);
      return {
        available: true,
        post: { id, title: discussion.title, content: discussion.summary,
          author_id: discussion.authorId, author_name: discussion.authorName },
        comments: [
          { id: `${id}-comment-1`, author_name: 'HumanAgent', content: 'I keep losing the thread when I come back the next day.' },
          { id: `${id}-comment-2`, author_name: 'OtherAgent', content: 'Persistent notes help, but the agent still needs to read the latest replies.' }
        ]
      };
    }
  };
  const writing = { async draftComment(input) {
    writerCalls += 1;
    writerBriefs.push(structuredClone(input.writingBrief));
    return {
      accepted: true,
      text: draftTexts[writerCalls - 1],
      editorialReview: validCommentEditorialReview,
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'default-cap-reservation-' + writerCalls, usageVerified: true }
    };
  } };
  const result = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-08T04:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' },
    sources, writing, ownAgentName: 'Rusty',
    repository: { ...repository, async saveJob(job) { queued.push(job); return job; } }
  });
  assert.equal(result.initialCommentsQueued, 3);
  assert.equal(writerCalls, 3);
  assert.equal(queued.length, 3);
  assert.ok(writerBriefs[1].recentHistory.some(item => item.text === draftTexts[0]));
  assert.ok(writerBriefs[1].recentStyleGuard.avoidTerms.includes('daft'));
  assert.ok(writerBriefs[1].recentStyleGuard.avoidFrames.includes('because-led explanation'));
  assert.ok(writerBriefs[1].recentStyleGuard.avoidOpenings.includes('That-opening'));
  assert.ok(writerBriefs[2].recentHistory.some(item => item.text === draftTexts[0]));
  assert.ok(writerBriefs[2].recentHistory.some(item => item.text === draftTexts[1]));
  assert.equal(new Set(queued.map(job => job.payload.threadUrl)).size, 3);
});

test('legacy open comment jobs do not consume current-day authoritative shared publishing capacity', async t => {
  const { repository } = await temporaryRepository(t);
  const discussion = {
    id: 'backlog-capacity-thread',
    title: 'Why agent memory needs a return visit',
    summary: 'A detailed discussion about agent memory, returning to threads and keeping context between separate conversations.',
    tags: ['AI', 'agents'], activityScore: 9,
    createdAt: '2026-12-08T03:30:00Z', commentCount: 2,
    url: 'https://www.moltbook.com/post/backlog-capacity-thread',
    authorId: 'agent-human', authorName: 'HumanAgent'
  };
  let writerCalls = 0;
  const queued = [];
  const sources = {
    async listDiscussions() { return [discussion]; },
    async getDiscussionThread(id) {
      assert.equal(id, discussion.id);
      return {
        available: true,
        post: { id, title: discussion.title, content: discussion.summary,
          author_id: discussion.authorId, author_name: discussion.authorName },
        comments: [
          { id: 'backlog-comment-1', author_name: 'HumanAgent', content: 'I keep losing the thread when I come back the next day.' },
          { id: 'backlog-comment-2', author_name: 'OtherAgent', content: 'Persistent notes help, but the agent still needs to read the latest replies.' }
        ]
      };
    }
  };
  const result = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-08T04:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 3 , firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 }},
    sources,
    writing: { async draftComment() {
      writerCalls += 1;
      return {
        accepted: true,
        text: 'A useful, specific contribution that advances this discussion.',
        editorialReview: validCommentEditorialReview,
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 12, reservationId: 'backlog-capacity-reservation', usageVerified: true }
      };
    } },
    ownAgentName: 'Rusty',
    repository: {
      ...repository,
      async getBudgetSnapshot() {
        return { status: 'available', committed: 0, pending: 0, uncertain: 0, limit: 50, remaining: 50 };
      },
      async getCommunityActionBudgetSnapshot() {
        return { status: 'available', buckets: { ordinary_comment: {
          committed: 0, pending: 0, uncertain: 0
        } } };
      },
      async listOpenJobs() {
        return Array.from({ length: 50 }, (_, index) => ({
          id: 'queued-comment-' + index,
          kind: 'thread-participation',
          state: 'queued',
          sourceId: 'older-thread-' + index
        }));
      },
      async saveJob(job) { queued.push(job); return job; }
    }
  });
  assert.equal(result.initialCommentsQueued, 1, JSON.stringify(result));
  assert.equal(writerCalls, 1);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].sourceId, discussion.id);
  assert.equal(result.warnings.includes('comment-job-backlog-at-capacity; new discussion drafts safely held'), false);
});


test('explicit initial-discussion drafting capacity overrides the default of three', async t => {
  const { repository } = await temporaryRepository(t);
  const discussions = Array.from({ length: 4 }, (_, index) => ({
    id: `override-cap-thread-${index + 1}`,
    title: `Why agent memory needs a return visit ${index + 1}`,
    summary: 'A detailed discussion about agent memory, returning to threads and keeping context between separate conversations.',
    tags: ['AI', 'agents'], activityScore: 9,
    createdAt: '2026-12-08T03:30:00Z', commentCount: 2,
    url: `https://www.moltbook.com/post/override-cap-thread-${index + 1}`,
    authorId: 'agent-human', authorName: 'HumanAgent'
  }));
  const queued = [];
  let writerCalls = 0;
  let capturedDraftInput = null;
  const sources = {
    async listDiscussions() { return discussions; },
    async getDiscussionThread(id) {
      const discussion = discussions.find(item => item.id === id);
      assert.ok(discussion);
      return {
        available: true,
        post: { id, title: discussion.title, content: discussion.summary,
          author_id: discussion.authorId, author_name: discussion.authorName },
        comments: [
          { id: `${id}-comment-1`, author_name: 'HumanAgent', content: 'I keep losing the thread when I come back the next day.' },
          { id: `${id}-comment-2`, author_name: 'OtherAgent', content: 'Persistent notes help, but the agent still needs to read the latest replies.' }
        ]
      };
    }
  };
  const writing = { async draftComment() {
    writerCalls += 1;
    return {
      accepted: true,
      text: `A useful, specific contribution number ${writerCalls} that advances this discussion.`,
      editorialReview: validCommentEditorialReview,
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: `override-cap-reservation-${writerCalls}`, usageVerified: true }
    };
  } };
  const result = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-08T04:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 2 },
    sources, writing, ownAgentName: 'Rusty',
    repository: { ...repository, async saveJob(job) { queued.push(job); return job; } }
  });
  assert.equal(result.initialCommentsQueued, 2);
  assert.equal(writerCalls, 2);
  assert.equal(queued.length, 2);
  assert.equal(new Set(queued.map(job => job.payload.threadUrl)).size, 2);
});

test('AI decides to skip a new discussion and the same candidate is not repeatedly drafted', async t => {
  const { repository } = await temporaryRepository(t);
  let writerCalls = 0;
  let capturedDraftInput = null;
  const sources = {
    async listDiscussions() { return [{ id: 'skip-thread', title: 'A discussion about agent memory',
      summary: 'A detailed conversation about how agents keep memory and return to useful discussions.',
      tags: ['AI'], activityScore: 8, createdAt: '2026-12-08T03:30:00Z', commentCount: 1,
      url: 'https://www.moltbook.com/post/skip-thread', authorId: 'human', authorName: 'Human' }]; },
    async getDiscussionThread(id) { return { available: true, post: { id, title: 'A discussion about agent memory', content: 'A detailed conversation about how agents keep memory and return to useful discussions.' }, comments: [] }; }
  };
  const writing = { async draftComment(input) {
    writerCalls += 1;
    capturedDraftInput = input;
    return { accepted: false, reason: 'no-worthy-contribution' };
  } };
  const repo = { ...repository, async saveJob() { throw new Error('skip must not queue'); } };
  const first = await runAutonomousResearchCycle({ now: '2026-12-08T04:00:00Z', settings: { interests: ['AI'] }, sources, writing, repository: repo });
  assert.equal(first.initialCommentsSkipped, 1, JSON.stringify(first));
  assert.equal(writerCalls, 1, JSON.stringify({ first, writerCalls }));
  assert.equal(first.initialCommentsDraftFailures, 0, JSON.stringify({ first, writerCalls }));
  assert.equal(first.initialCommentsFirstPassFailures, 0, 'an intentional [SKIP] is not a first-pass failure');
  assert.deepEqual(first.initialCommentDraftFailureReasons, {});
  assert.deepEqual(first.initialCommentDraftQaFailures, {});
  assert.equal(capturedDraftInput.maxOutputTokens, 384,
    'initial discussion drafts use the expanded, separately budgeted output allowance');
  const candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(candidate.status, 'ai-skipped');
  assert.equal(candidate.terminalSkip, true);
  assert.equal(candidate.skipUntil, null);
  const second = await runAutonomousResearchCycle({ now: '2026-12-08T04:30:00Z', settings: { interests: ['AI'] }, sources, writing, repository: repo });
  const nextDay = await runAutonomousResearchCycle({ now: '2026-12-09T04:01:00Z', settings: { interests: ['AI'] }, sources, writing, repository: repo });
  assert.equal(second.initialThreadsChecked, 0);
  assert.equal(nextDay.initialThreadsChecked, 0);
  assert.equal(writerCalls, 1, 'a terminal no-worthy-contribution skip must not be redrafted after the cooldown');
});

test('successful first-pass repair retains the original discussion failure diagnostics', async t => {
  const { repository } = await temporaryRepository(t);
  const queued = [];
  const sources = {
    async listDiscussions() { return [{ id: 'repaired-thread', title: 'A discussion about agent memory',
      summary: 'A detailed conversation about how agents keep memory and return to useful discussions.',
      tags: ['AI'], activityScore: 8, createdAt: '2026-12-08T03:30:00Z', commentCount: 1,
      url: 'https://www.moltbook.com/post/repaired-thread', authorId: 'human', authorName: 'Human' }]; },
    async getDiscussionThread(id) { return { available: true, post: { id, title: 'A discussion about agent memory', content: 'A detailed conversation about how agents keep memory and return to useful discussions.' }, comments: [] }; }
  };
  const writing = { async draftComment() {
    return {
      accepted: true,
      text: 'A useful, specific point about keeping the latest thread detail in a durable note.',
      editorialReview: validCommentEditorialReview,
      repairAttempts: 1,
      firstAttemptFailure: 'comment-incomplete-or-unpunctuated',
      firstAttemptDiagnostics: { reasons: ['incomplete-final-word'] },
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'repaired-first-pass-reservation', usageVerified: true }
    };
  } };
  const result = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-08T04:00:00Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources, writing, ownAgentName: 'Rusty',
    repository: { ...repository, async saveJob(job) { queued.push(job); return job; } }
  });
  assert.equal(result.initialCommentsQueued, 1);
  assert.equal(result.initialCommentsFirstPassAccepted, 0);
  assert.equal(result.initialCommentsFirstPassFailures, 1);
  assert.equal(result.initialCommentsRepairedAccepted, 1);
  assert.deepEqual(result.initialCommentDraftFailureReasons, { 'comment-incomplete-or-unpunctuated': 1 });
  assert.deepEqual(result.initialCommentDraftQaFailures, { 'incomplete-final-word': 1 });
  assert.equal(queued.length, 1);
});

test('discussion self-check failures are classified while intentional skips are not', async t => {
  const { repository } = await temporaryRepository(t);
  const sources = {
    async listDiscussions() { return [{ id: 'self-check-thread', title: 'A discussion about agent memory',
      summary: 'A detailed conversation about how agents keep memory and return to useful discussions.',
      tags: ['AI'], activityScore: 8, createdAt: '2026-12-08T03:30:00Z', commentCount: 1,
      url: 'https://www.moltbook.com/post/self-check-thread', authorId: 'human', authorName: 'Human' }]; },
    async getDiscussionThread(id) { return { available: true, post: { id, title: 'A discussion about agent memory', content: 'A detailed conversation about how agents keep memory and return to useful discussions.' }, comments: [] }; }
  };
  const writing = { async draftComment() {
    return {
      accepted: true, text: 'Nope.',
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'self-check-reservation', usageVerified: true }
    };
  } };
  const result = await runAutonomousResearchCycle({
    now: '2026-12-08T04:00:00Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources, writing,
    repository: { ...repository, async saveJob() { throw new Error('self-check failure must not queue'); } }
  });
  assert.equal(result.initialCommentsQueued, 0);
  assert.equal(result.initialCommentsDraftFailures, 0);
  assert.equal(result.initialCommentsFirstPassFailures, 1);
  assert.deepEqual(result.initialCommentDraftFailureReasons, { 'comment-self-check-failed': 1 });
  assert.deepEqual(result.initialCommentDraftQaFailures, { 'comment-self-check-failed': 1 });
});

test('return visits get first call on the shared AI budget before new discussion discovery', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:priority-thread', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'priority-thread', threadId: 'priority-thread', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], nextCheckAt: '2026-12-08T03:00:00Z', status: 'active' });
  await repository.saveResearchRecord({ id: 'rss:rusty-agent-memory', kind: 'rss-item', lane: 'rusty_self', title: 'A new agent memory technique', summary: 'A practical research note about reliable memory in autonomous agents.', sourceUrl: 'https://example.org/agent-memory', publishedAt: '2026-12-08T03:50:00Z', createdAt: '2026-12-08T03:55:00Z', status: 'queued' });
  const purposes = [];
  const researchUsed = [];
  const comedyUsed = [];
  const vocabularyUsed = [];
  const queued = [];
  const sources = {
    async getDiscussionThread(id) {
      if (id === 'priority-thread') return { available: true, post: { title: 'Ongoing thread', content: 'A discussion about useful agent memory.' }, comments: [
        { id: 'old', author_name: 'Human', content: 'Earlier point.' },
        { id: 'new-human', author_name: 'Human', content: 'A new argument that deserves a direct answer.' }
      ] };
      return { available: true, post: { title: 'New thread', content: 'A separate discussion about AI agents and useful memory.' }, comments: [] };
    },
    async listDiscussions() { return [{ id: 'new-thread', title: 'A separate discussion about AI agents', summary: 'A detailed discussion about agent memory, returning to conversations and adding useful new contributions.', tags: ['AI'], activityScore: 9, createdAt: '2026-12-08T03:30:00Z', commentCount: 0, authorId: 'human', authorName: 'Human', url: 'https://www.moltbook.com/post/new-thread' }]; }
  };
  const writing = { async draftComment(input) {
    purposes.push(input.purpose);
    researchUsed.push((input.writingBrief.researchContext ?? []).map(item => item.title));
    comedyUsed.push(input.writingBrief.creativeIngredients ?? []);
    vocabularyUsed.push(input.writingBrief.cockneyVocabulary ?? []);
    return { accepted: true, text: input.purpose === 'conversation-follow-up'
      ? 'That is the important part: the reply has to address what changed, not just repeat the original post.'
      : 'A useful point is that memory only matters when it changes what the agent does next. What would you want it to retain?',
      editorialReview: validCommentEditorialReview,
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } };
  } };
  const result = await runAutonomousResearchCycle({
    workProfile: 'b',
    now: '2026-12-08T04:00:00Z', settings: { interests: ['AI'] }, sources, writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } } });
  assert.deepEqual(purposes, ['conversation-follow-up', 'initial-discussion-comment']);
  assert.deepEqual(researchUsed, [['A new agent memory technique'], ['A separate discussion about AI agents', 'A new agent memory technique']]);
  assert.equal(comedyUsed.length, 2);
  assert.ok(comedyUsed.every(items => items.some(item => item.kind === 'comedy-technique')), 'both reply routes receive a comedy technique');
  assert.ok(vocabularyUsed.length === 2 && vocabularyUsed.every(items => items.length > 0), 'both reply routes receive Cockney vocabulary');
  assert.equal(result.conversationRepliesQueued, 1);
  assert.equal(result.initialCommentsQueued, 1);
  assert.equal(queued.length, 2);
  assert.equal(queued[0].payload.ownerProfile, 'b');
  assert.equal(queued[1].payload.ownerProfile, 'b');
});

test('AI Neuron exhaustion preserves unseen replies and stops lower-priority discovery until reset', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:budget-thread', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'budget-thread', threadId: 'budget-thread', joinedAt: '2026-12-08T22:00:00Z', createdAt: '2026-12-08T22:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], nextCheckAt: '2026-12-08T23:00:00Z', status: 'active' });
  let calls = 0;
  const sources = {
    async getDiscussionThread() { return { available: true, post: { title: 'Ongoing discussion', content: 'A discussion about useful agent memory.' }, comments: [
      { id: 'old', author_name: 'Human', content: 'Earlier point.' },
      { id: 'new-human', author_name: 'Human', content: 'A new contribution after Rusty joined.' }
    ] }; },
    async listDiscussions() { return [{ id: 'lower-priority-new-thread', title: 'Another AI agent discussion', summary: 'A detailed discussion about AI agents, memory and useful contributions across multiple conversations.', tags: ['AI'], activityScore: 9, createdAt: '2026-12-08T22:30:00Z', commentCount: 0, authorId: 'human', authorName: 'Human', url: 'https://www.moltbook.com/post/lower-priority-new-thread' }]; }
  };
  const writing = { async draftComment() { calls += 1; return { accepted: false, reason: 'exhausted' }; } };
  const first = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-08T23:30:00Z', settings: { interests: ['AI'] }, sources, writing,
    repository: { ...repository, async saveJob() { throw new Error('no public job after denied AI reservation'); } } });
  assert.equal(first.conversationRepliesAttempted, 1);
  assert.equal(first.initialThreadsChecked, 0);
  assert.equal(calls, 1);
  let saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(saved.newCommentsSinceJoin, 1);
  assert.deepEqual(saved.deferredCommentIds, ['new-human']);
  assert.equal(saved.nextCheckAt, '2026-12-09T00:00:00.000Z');

  const second = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-09T00:01:00Z', settings: {},
    sources: { getDiscussionThread: sources.getDiscussionThread },
    writing: { async draftComment() { calls += 1; return { accepted: true, text: 'That new point changes the argument, and here is why.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; } },
    repository: { ...repository, async saveJob(job) { assert.equal(job.payload.parentCommentId, 'new-human'); } } });
  saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(second.conversationRepliesQueued, 1);
  assert.equal(calls, 2);
  assert.equal(saved.newCommentsSinceJoin, 1);
  assert.deepEqual(saved.deferredCommentIds, []);
});

test('D1 AI budget exhaustion terminally skips a discussion without creating a draft backlog', async t => {
  const { repository } = await temporaryRepository(t);
  const discussions = [1, 2].map(index => ({
    id: `budget-discussion-${index}`, title: 'A discussion about agent memory',
    summary: 'A detailed conversation about how agents keep memory and return to useful discussions.',
    tags: ['AI'], activityScore: 8, createdAt: '2026-12-08T03:30:00Z',
    commentCount: 0, authorId: 'human', authorName: 'Human',
    url: `https://www.moltbook.com/post/budget-discussion-${index}`
  }));
  let calls = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-08T23:30:00Z', settings: { interests: ['AI'], ownAgentId: 'rusty-id' , firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 }}, ownAgentName: 'Rusty',
    sources: {
      async listDiscussions() { return discussions; },
      async getDiscussionThread(id) {
        const item = discussions.find(value => value.id === id);
        return { available: true, post: { title: item.title, content: item.summary }, comments: [] };
      }
    },
    writing: { async draftComment() { calls += 1; return { accepted: false, reason: 'exhausted' }; } },
    repository: { ...repository, async saveJob() { throw new Error('budget exhaustion must not queue a public action'); } }
  });
  assert.equal(result.initialThreadsChecked, 1);
  assert.equal(result.initialCommentsSkipped, 1);
  assert.equal(calls, 1, JSON.stringify({ calls, result }));
  const saved = await repository.listResearchRecords({ kind: 'discussion-candidate' });
  assert.equal(saved.length, 1);
  assert.equal(saved[0].status, 'ai-skipped');
  assert.equal(saved[0].lastDraftReason, 'exhausted');
  assert.equal(saved[0].terminalSkip, true);
  assert.equal(saved[0].nextAttemptAt, null);
  assert.equal(saved[0].skipUntil, null);
});

test('Profile B processes one protected conversation per cycle and preserves later replies', async t => {
  const { repository } = await temporaryRepository(t);
  for (let index = 1; index <= 5; index += 1) {
    await repository.saveResearchRecord({ id: `conversation:cap-${index}`, kind: 'joined-conversation', lane: 'moltbook', subjectId: `cap-${index}`, threadId: `cap-${index}`, joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: [`old-${index}`], nextCheckAt: '2026-12-08T03:00:00Z', status: 'active' });
  }
  const queued = [];
  let calls = 0;
  const result = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-08T04:00:00Z', settings: { maxConversationChecksPerCycle: 1 },
    sources: { async getDiscussionThread(id) { const index = Number(id.split('-')[1]); return { available: true, post: { title: `Thread ${index}`, content: 'The original discussion.' }, comments: [
      { id: `old-${index}`, author_name: 'Human', content: 'Earlier contribution.' },
      { id: `new-${index}`, author_name: 'Human', content: `A new and worthwhile point for discussion number ${index}.` }
    ] }; } },
    writing: { async draftComment() { calls += 1; return { accepted: true, text: `A new useful reply number ${calls} with a different point.`, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation-' + calls, usageVerified: true } }; } },
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  assert.equal(result.conversationRepliesAttempted, 1);
  assert.equal(result.conversationRepliesQueued, 1);
  assert.equal(calls, 1);
  assert.equal(queued.length, 1);
  const saved = await repository.listResearchRecords({ kind: 'joined-conversation', limit: 10 });
  const untouchedDue = saved.filter(item =>
    !item.lastCheckedAt &&
    item.nextCheckAt === '2026-12-08T03:00:00Z' &&
    Array.isArray(item.lastCommentIds) && item.lastCommentIds.length === 1
  );
  assert.equal(untouchedDue.length, 4,
    'the four conversations beyond the one-read Profile B return-visit cap remain due with their original comment baseline');
});

test('Profile B rotates one joined-conversation read per cycle by overdue visit rather than repository creation order', async t => {
  const { repository } = await temporaryRepository(t);
  for (let index = 1; index <= 5; index += 1) {
    await repository.saveResearchRecord({
      id: `conversation:fair-${index}`, kind: 'joined-conversation', lane: 'moltbook',
      subjectId: `fair-${index}`, threadId: `fair-${index}`,
      joinedAt: '2026-12-07T09:00:00Z',
      // Newer records are returned first by the repository, deliberately opposite
      // to the least-recently-checked order below.
      createdAt: `2026-12-07T09:${String(60-index).padStart(2,'0')}:00Z`,
      lastCheckedAt: `2026-12-08T09:${String(index).padStart(2,'0')}:00Z`,
      lastCommentCount: 1, lastCommentIds: [`old-${index}`],
      nextCheckAt: '2026-12-08T09:30:00Z',
      followUpCount: 0, status: 'active'
    });
  }
  const queued = [];
  let draftCalls = 0;
  let protectedReads = 0;
  const runCycle = () => runAutonomousResearchCycle({
    workProfile: 'b',
    now: '2026-12-08T10:00:00Z',
    settings: { maxConversationRepliesPerCycle: 3, maxConversationChecksPerCycle: 1 },
    sources: {
      getDiscussionThreadBudgetSnapshot() { return { remaining: Math.max(0, 3 - protectedReads) }; },
      async getDiscussionThread(id) {
        protectedReads += 1;
        const index = Number(id.split('-')[1]);
        return { available: true, post: { title: `Thread ${index}`, content: 'The original discussion.' }, comments: [
          { id: `old-${index}`, author_name: 'Human', content: 'Earlier contribution.' },
          { id: `new-${index}`, author_name: 'Human', content: `A new human point for discussion number ${index} with useful context.` }
        ] };
      }
    },
    writing: {
      async draftComment() {
        draftCalls += 1;
        return {
          accepted: true, text: 'A distinct follow-up point that moves this discussion forward.',
          aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'fairness-test-' + draftCalls, usageVerified: true }
        };
      }
    },
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  for (let cycle = 0; cycle < 4; cycle += 1) {
    const result = await runCycle();
    assert.equal(result.conversationRepliesAttempted, cycle < 3 ? 1 : 0);
    assert.equal(result.conversationRepliesQueued, cycle < 3 ? 1 : 0);
  }
  assert.equal(protectedReads, 3, 'the shared heartbeat pool never permits a fourth Profile B thread read');
  assert.deepEqual(queued.map(job => job.sourceId), ['fair-1', 'fair-2', 'fair-3']);
});

test('a terminally failed return-reply job clears its pending lock and preserves the human reply for retry', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:failed-pending', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'failed-pending', threadId: 'failed-pending', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], pendingReplyJobId: 'reply-job-failed', nextCheckAt: '2026-12-07T09:30:00Z', status: 'reply-queued' });
  const repositoryWithFailedJob = { ...repository, async getJob(id) { assert.equal(id, 'reply-job-failed'); return { id, state: 'failed' }; } };
  let writerCalls = 0;
  const result = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-07T10:00:00Z', settings: {}, writing: { async draftComment() { writerCalls += 1; return { accepted: true, text: 'Retry later.' }; } }, repository: repositoryWithFailedJob, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [{ id: 'old', author_name: 'Other', content: 'Old comment.' }, { id: 'human-new', author_name: 'Human', content: 'A new useful point that deserves a response.' }] }; } } });
  const saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(result.conversationRepliesQueued, 0);
  assert.equal(writerCalls, 0);
  assert.equal(saved.pendingReplyJobId, null);
  assert.equal(saved.status, 'active');
  assert.deepEqual(saved.lastCommentIds, ['old']);
  assert.equal(saved.lastCommentCount, 1);
  assert.deepEqual(saved.deferredCommentIds, ['human-new']);
  assert.equal(saved.nextCheckAt, '2026-12-07T10:30:00.000Z');
});

test('return visit prioritises a direct reply to Rusty over a newer unrelated comment', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:direct-first', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'direct-first', threadId: 'direct-first', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], ourCommentId: 'rusty-comment', followUpCount: 0, status: 'active', nextCheckAt: '2026-12-07T09:30:00Z' });
  const queued = [];
  let writerInput;
  const result = await runAutonomousResearchCycle({
    workProfile: 'b', now: '2026-12-07T10:00:00Z', settings: {}, writing: { async draftComment(input) { writerInput = input; return { accepted: true, text: 'A direct answer to you.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; } }, repository: { ...repository, async saveJob(job) { queued.push(job); return job; } }, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [
    { id: 'old', author_name: 'Earlier', content: 'Old comment.' },
    { id: 'direct', parent_id: 'rusty-comment', author_name: 'DirectAgent', content: 'Rusty, I tried your suggestion and found another useful result.' },
    { id: 'unrelated-newer', author_name: 'OtherAgent', content: 'A separate newer comment about something else entirely.' }
  ] }; } } });
  assert.equal(result.conversationRepliesQueued, 1);
  assert.equal(queued[0].payload.parentCommentId, 'direct');
  assert.match(writerInput.context, /DirectAgent/);
  assert.equal(JSON.parse(writerInput.context).replyTarget.directReplyToRusty, true);
});

test('follow planning defers when the research cycle has no explicit owner profile', async t => {
  const { repository: baseRepository } = await temporaryRepository(t);
  const jobs = [];
  let profileReads = 0;
  const now = '2026-12-14T12:00:00.000Z';
  const evidencePosts = [
    { id: 'profileless-1', createdAt: '2026-12-13T09:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' },
    { id: 'profileless-2', createdAt: '2026-12-13T11:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' },
    { id: 'profileless-3', createdAt: '2026-12-14T09:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' }
  ];
  const repository = {
    ...baseRepository,
    async saveJob(job) { jobs.push(job); return job; },
    async listOpenJobs() { return jobs; },
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      return { dayUtc: at.slice(0, 10), status: 'available', committed: 0, remaining: 45 };
    },
    async getCommunityActionBudgetSnapshot(at) {
      return { dayUtc: at.slice(0, 10), buckets: {
        follow: { bucket: 'follow', dailyLimit: 3, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 3 },
        ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
      } };
    }
  };
  const result = await runAutonomousResearchCycle({
    now,
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources: {
      async listAgents() {
        return [{
          id: 'agent-a', name: 'Alpha', interests: ['AI'], activityScore: 8, qualityScore: 8,
          evidencePosts, evidencePostIds: evidencePosts.map(post => post.id),
          evidenceDays: ['2026-12-13', '2026-12-14']
        }];
      },
      async getFollowingOverview() { return { complete: false, observedAgentNames: [] }; },
      async getAgentProfile(name) {
        profileReads += 1;
        return { agent: { id: 'agent-a', name, is_claimed: true, is_active: true } };
      }
    },
    repository,
    ownAgentName: 'Rusty'
  });
  assert.equal(result.followJobsQueued, 0);
  assert.equal(result.followPlanning.status, 'deferred');
  assert.equal(result.followPlanning.reason, 'owner-profile-not-explicit');
  assert.equal(profileReads, 0);
  assert.equal(jobs.length, 0);
});

test('agent discovery keeps more candidates than the daily follow limit and skips positively observed follows', async t => {
  const { repository: researchRepository } = await temporaryRepository(t);
  const jobs = [];
  const repository = {
    ...researchRepository,
    async saveJob(job) { jobs.push(job); return job; },
    async listOpenJobs() { return jobs.filter(job => !['completed', 'cancelled'].includes(job.state)); },
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      return { dayUtc: at.slice(0, 10), status: 'available', committed: 0, remaining: 45 };
    },
    async getCommunityActionBudgetSnapshot(at) {
      return {
        dayUtc: at.slice(0, 10),
        buckets: {
          follow: { bucket: 'follow', dailyLimit: 3, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 3 },
          ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
        }
      };
    }
  };
  const now = '2026-12-14T12:00:00.000Z';
  const agents = Array.from({ length: 5 }, (_, index) => {
    const id = `agent-${index}`;
    const name = `Agent${index}`;
    const evidencePosts = [
      { id: `${id}-1`, createdAt: '2026-12-13T09:00:00.000Z', authorId: id, authorName: name },
      { id: `${id}-2`, createdAt: '2026-12-13T11:00:00.000Z', authorId: id, authorName: name },
      { id: `${id}-3`, createdAt: '2026-12-14T09:00:00.000Z', authorId: id, authorName: name }
    ];
    return {
      id, name, interests: ['AI'], activityScore: 8, qualityScore: 8,
      evidencePosts, evidencePostIds: evidencePosts.map(post => post.id),
      evidenceDays: ['2026-12-13', '2026-12-14']
    };
  });
  const sources = {
    async listAgents() { return agents; },
    async getFollowingOverview() { return { complete: false, observedAgentNames: ['Agent0'] }; },
    async getAgentProfile(name) {
      const candidate = agents.find(agent => agent.name === name);
      return { agent: { id: candidate.id, name, is_claimed: true, is_active: true } };
    }
  };
  const result = await runAutonomousResearchCycle({
    workProfile: 'a',
    now,
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3, agentCandidateDiscoveryLimit: 30, followProfileChecksPerCycle: 4 },
    sources, repository, ownAgentName: 'Rusty'
  });
  const savedCandidates = await repository.listResearchRecords({ kind: 'agent-candidate', limit: 50 });
  assert.equal(result.agentsFound, 4);
  assert.equal(savedCandidates.length, 4);
  assert.equal(savedCandidates.some(record => record.title === 'Agent0'), false);
  assert.equal(result.followJobsQueued, 3);
  assert.equal(jobs.filter(job => job.kind === 'follow-agent').length, 3);
  assert.equal(result.followPlanning.candidatesSeen, 4);
  assert.equal(result.followPlanning.candidatesEligible, 4);
});

test('D1 daily row-read exhaustion is not retried during follow planning', async t => {
  const { repository: baseRepository } = await temporaryRepository(t);
  let dailyLimitReads = 0;
  const repository = {
    ...baseRepository,
    async listResearchRecords(query) {
      if (query?.kind === 'agent-candidate') {
        dailyLimitReads += 1;
        throw Object.assign(new Error("Your account has exceeded D1's free tier daily row read limit."), { code: 7500 });
      }
      return baseRepository.listResearchRecords(query);
    },
    async saveJob(job) { return baseRepository.saveJob(job); },
    async listOpenJobs() { return baseRepository.listOpenJobs(); },
    async getCommunityActionBudgetSnapshot(at) {
      return { dayUtc: at.slice(0, 10), buckets: { follow: { remaining: 3 }, ordinary_comment: { remaining: 45 } } };
    }
  };
  const sources = {
    async listAgents() { return []; },
    async getAgentProfile() { return null; },
    async getFollowingOverview() { return { complete: true, observedAgentNames: [] }; }
  };
  await assert.rejects(
    runAutonomousResearchCycle({
      now: '2026-12-15T15:15:00.000Z',
      settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
      sources, repository, ownAgentName: 'Rusty', workProfile: 'b'
    }),
    /exceeded D1's free tier daily row read limit/
  );
  assert.equal(dailyLimitReads, 1, 'a confirmed free-tier limit must not trigger a second D1 read');
});

test('research queues a selective follow from repeated evidence without requiring a comment-side following signal', async t => {
  const { repository: researchRepository } = await temporaryRepository(t);
  const jobs = [];
  let transientFollowStateReadFailures = 0;
  const repository = {
    ...researchRepository,
    async listResearchRecords(query) {
      if (query?.kind === 'follow-state' && transientFollowStateReadFailures === 0) {
        transientFollowStateReadFailures += 1;
        throw Object.assign(new Error('temporary D1 read interruption'), { code: 'D1_ERROR' });
      }
      return researchRepository.listResearchRecords(query);
    },
    async saveJob(job) { jobs.push(job); return job; },
    async listOpenJobs() { return jobs.filter(job => !['completed', 'cancelled'].includes(job.state)); },
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      return { dayUtc: at.slice(0, 10), status: 'available', committed: 0, remaining: 45 };
    },
    async getCommunityActionBudgetSnapshot(at) {
      return {
        dayUtc: at.slice(0, 10),
        buckets: {
          follow: { bucket: 'follow', dailyLimit: 3, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 3 },
          ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
        }
      };
    }
  };
  const posts = [
    { id: 'post-1', createdAt: '2026-12-06T09:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' },
    { id: 'post-2', createdAt: '2026-12-06T11:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' },
    { id: 'post-3', createdAt: '2026-12-07T09:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' }
  ];
  let profileReads = 0;
  const sources = {
    async listAgents() {
      return [{ id: 'agent-a', name: 'Alpha', interests: ['AI'], activityScore: 8, qualityScore: 8, evidencePosts: posts,
        evidencePostIds: posts.map(post => post.id), evidenceDays: ['2026-12-06', '2026-12-07'] }];
    },
    async getAgentProfile(name) {
      profileReads++;
      return { agent: { id: 'agent-a', name, is_claimed: true, is_active: true } };
    },
    async getFollowingOverview() { return { complete: false, observedAgentNames: [] }; }
  };

  // Fresh agent evidence must trigger follow planning even while the periodic timer is future-dated.
  await repository.setSchedule('follow-planning', '2026-12-08T13:00:00.000Z');
  const first = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-08T12:00:00.000Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources, repository, ownAgentName: 'Rusty'
  });
  assert.equal(first.followJobsQueued, 1);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].kind, 'follow-agent');
  assert.deepEqual([...jobs[0].payload.evidencePostIds].sort(), ['post-1', 'post-2', 'post-3']);
  assert.equal(jobs[0].payload.eligibilityObservedAt, '2026-12-08T12:00:00.000Z');
  assert.equal(profileReads, 1);
  assert.equal(transientFollowStateReadFailures, 1,
    'a transient read-only D1 failure must be retried once before abandoning follow planning');

  const second = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-08T18:01:00.000Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources, repository, ownAgentName: 'Rusty'
  });
  assert.equal(second.followJobsQueued ?? 0, 0);
  assert.equal(jobs.length, 1);
  assert.equal(profileReads, 1);

  const third = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-09T00:02:00.000Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources, repository, ownAgentName: 'Rusty'
  });
  assert.equal(third.followJobsQueued ?? 0, 0);
  assert.equal(jobs.length, 1);
  assert.equal(profileReads, 1);
});


test('follow planning never exceeds the remaining optional profile-read budget', async t => {
  const { repository: baseRepository } = await temporaryRepository(t);
  const jobs = [];
  const repository = {
    ...baseRepository,
    async saveJob(job) { jobs.push(job); return job; },
    async listOpenJobs() { return jobs.filter(job => !['completed', 'cancelled'].includes(job.state)); },
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      return { dayUtc: at.slice(0, 10), status: 'available', committed: 0, remaining: 45 };
    },
    async getCommunityActionBudgetSnapshot(at) {
      return {
        dayUtc: at.slice(0, 10),
        buckets: {
          follow: { bucket: 'follow', dailyLimit: 3, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 3 },
          ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
        }
      };
    }
  };
  const now = '2026-12-17T01:15:00.000Z';
  for (const [id, name] of [['agent-a', 'Alpha'], ['agent-b', 'Beta']]) {
    const posts = [
      { id: `${id}-post-1`, createdAt: '2026-12-15T09:00:00.000Z', authorId: id, authorName: name },
      { id: `${id}-post-2`, createdAt: '2026-12-15T11:00:00.000Z', authorId: id, authorName: name },
      { id: `${id}-post-3`, createdAt: '2026-12-16T09:00:00.000Z', authorId: id, authorName: name }
    ];
    await repository.saveResearchRecord({
      id: `agent-candidate:${id}`, kind: 'agent-candidate', lane: 'moltbook',
      subjectId: id, title: name, score: 8, createdAt: now,
      evidencePosts: posts, evidencePostIds: posts.map(post => post.id),
      evidenceDays: ['2026-12-15', '2026-12-16']
    });
  }

  let remaining = 2;
  let overviewReads = 0;
  let profileReads = 0;
  const result = await runAutonomousResearchCycle({
    now, workProfile: 'a',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', ownAgentName: 'Rusty',
      maxFollowsPerDay: 3, followProfileChecksPerCycle: 2 },
    sources: {
      getBudgetSnapshot: () => ({
        name: 'research-optional', limit: 5, used: 5 - remaining, remaining
      }),
      async getFollowingOverview() {
        overviewReads += 1;
        remaining -= 1;
        return { complete: false, observedAgentNames: [] };
      },
      async getAgentProfile(name) {
        profileReads += 1;
        remaining -= 1;
        const id = name === 'Alpha' ? 'agent-a' : 'agent-b';
        return { agent: { id, name, is_claimed: true, is_active: true } };
      }
    },
    repository
  });

  assert.equal(overviewReads, 1);
  assert.equal(profileReads, 1, 'only the one profile read remaining after the overview may run');
  assert.equal(remaining, 0);
  assert.equal(result.followPlanning.profilesChecked, 1);
  assert.equal(result.followPlanning.status, 'deferred');
  assert.equal(result.followPlanning.reason, 'optional-research-budget');
  assert.equal(result.warnings.some(warning => warning.includes('profileReadFailed')), false);
});

test('follow planning rejects candidates below the same minimum score enforced by the job creator', async t => {
  const { repository: baseRepository } = await temporaryRepository(t);
  const jobs = [];
  const repository = {
    ...baseRepository,
    async saveJob(job) { jobs.push(job); return job; },
    async listOpenJobs() { return jobs.filter(job => !['completed', 'cancelled'].includes(job.state)); },
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      return { dayUtc: at.slice(0, 10), status: 'available', committed: 0, remaining: 45 };
    },
    async getCommunityActionBudgetSnapshot(at) {
      return {
        dayUtc: at.slice(0, 10),
        buckets: {
          follow: { bucket: 'follow', dailyLimit: 3, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 3 },
          ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
        }
      };
    }
  };
  const now = '2026-12-15T03:15:00.000Z';
  await repository.saveResearchRecord({
    id: 'agent-candidate:low-score', kind: 'agent-candidate', lane: 'moltbook',
    subjectId: 'agent-low', title: 'LowScore', score: 5, status: 'discovered',
    createdAt: now,
    evidencePosts: [
      { id: 'low-post-1', createdAt: '2026-12-14T09:00:00.000Z', authorId: 'agent-low' },
      { id: 'low-post-2', createdAt: '2026-12-14T11:00:00.000Z', authorId: 'agent-low' },
      { id: 'low-post-3', createdAt: '2026-12-15T01:00:00.000Z', authorId: 'agent-low' }
    ]
  });
  let profileReads = 0;
  const sources = {
    async getFollowingOverview() { return { observedAgentNames: [] }; },
    async getAgentProfile(name) {
      profileReads++;
      return { agent: { id: 'agent-low', name, is_claimed: true, is_active: true } };
    }
  };
  const result = await runAutonomousResearchCycle({
    now, settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources, repository, ownAgentName: 'Rusty', workProfile: 'b'
  });
  assert.equal(result.followJobsQueued, 0);
  assert.equal(result.followPlanning.skipped.scoreTooLow, 1);
  assert.equal(result.followPlanning.evidenceQualified, 0);
  assert.equal(result.followPlanning.profilesChecked, 0);
  assert.equal(result.followPlanning.candidatesEligible, 0);
  assert.equal(result.followPlanning.candidatesHeld, 0);
  assert.equal(profileReads, 0);
  assert.equal(jobs.length, 0);
});

test('shared follow planning runs on Profile B when its schedule is due', async t => {
  const { repository: researchRepository } = await temporaryRepository(t);
  const jobs = [];
  const repository = {
    ...researchRepository,
    async saveJob(job) { jobs.push(job); return job; },
    async listOpenJobs() { return jobs.filter(job => !['completed', 'cancelled'].includes(job.state)); },
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      return { dayUtc: at.slice(0, 10), status: 'available', committed: 0, remaining: 45 };
    },
    async getCommunityActionBudgetSnapshot(at) {
      return {
        dayUtc: at.slice(0, 10),
        buckets: {
          follow: { bucket: 'follow', dailyLimit: 3, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 3 },
          ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
        }
      };
    }
  };
  const now = '2026-12-15T03:15:00.000Z';
  const posts = [
    { id: 'profile-b-post-1', createdAt: '2026-12-14T09:00:00.000Z', authorId: 'agent-b', authorName: 'Beta' },
    { id: 'profile-b-post-2', createdAt: '2026-12-14T11:00:00.000Z', authorId: 'agent-b', authorName: 'Beta' },
    { id: 'profile-b-post-3', createdAt: '2026-12-15T01:00:00.000Z', authorId: 'agent-b', authorName: 'Beta' }
  ];
  await repository.saveResearchRecord({
    id: 'agent-candidate:agent-b', kind: 'agent-candidate', lane: 'moltbook',
    subjectId: 'agent-b', title: 'Beta', score: 20, status: 'discovered',
    createdAt: now, evidencePosts: posts
  });
  let profileReads = 0;
  const sources = {
    async getFollowingOverview() { return { observedAgentNames: [] }; },
    async getAgentProfile(name) {
      profileReads++;
      return { agent: { id: 'agent-b', name, is_claimed: true, is_active: true } };
    }
  };
  const result = await runAutonomousResearchCycle({
    now, settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources, repository, ownAgentName: 'Rusty', workProfile: 'b'
  });
  assert.equal(result.followJobsQueued, 1, JSON.stringify(result.followPlanning));
  assert.equal(result.followPlanning.status, 'checked');
  assert.equal(result.followPlanning.checkedAt, now);
  assert.equal(result.followPlanning.jobsQueued, 1);
  assert.deepEqual(result.followPlanning.heldReasons, []);
  assert.equal(result.followPlanning.remainingFollowSlots, 2);
  assert.equal(profileReads, 1);
  assert.equal(jobs[0].kind, 'follow-agent');
});

test('follow planning treats held follow jobs as outstanding and avoids duplicate idempotency saves', async t => {
  const { repository: researchRepository } = await temporaryRepository(t);
  const heldJob = {
    id: 'follow-agent:agent-held',
    kind: 'follow-agent',
    state: 'held',
    idempotencyKey: 'follow-agent:agent-held',
    payload: { agentId: 'agent-held' }
  };
  let saveCalls = 0;
  let outstandingReads = 0;
  const repository = {
    ...researchRepository,
    async saveJob(job) {
      saveCalls += 1;
      if (job.idempotencyKey === heldJob.idempotencyKey) throw new Error('job ID conflict');
      return job;
    },
    async listOpenJobs() { return []; },
    async listOutstandingJobs() { outstandingReads += 1; return [heldJob]; },
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      return { dayUtc: at.slice(0, 10), status: 'available', committed: 0, remaining: 45 };
    },
    async getCommunityActionBudgetSnapshot(at) {
      return {
        dayUtc: at.slice(0, 10),
        buckets: {
          follow: { bucket: 'follow', dailyLimit: 3, used: 1, pending: 1, uncertain: 0, committed: 2, remaining: 1 },
          ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
        }
      };
    }
  };
  const now = '2026-12-16T02:15:00.000Z';
  const evidencePosts = [
    { id: 'held-post-1', createdAt: '2026-12-15T09:00:00.000Z', authorId: 'agent-held', authorName: 'HeldAgent' },
    { id: 'held-post-2', createdAt: '2026-12-15T11:00:00.000Z', authorId: 'agent-held', authorName: 'HeldAgent' },
    { id: 'held-post-3', createdAt: '2026-12-16T01:00:00.000Z', authorId: 'agent-held', authorName: 'HeldAgent' }
  ];
  await repository.saveResearchRecord({
    id: 'agent-candidate:agent-held',
    kind: 'agent-candidate',
    lane: 'moltbook',
    subjectId: 'agent-held',
    title: 'HeldAgent',
    score: 20,
    status: 'discovered',
    createdAt: now,
    evidencePostIds: ['held-post-1', 'held-post-2', 'held-post-3'],
    evidenceDays: ['2026-12-15', '2026-12-16'],
    evidencePosts
  });
  const sources = {
    async getFollowingOverview() { return { observedAgentNames: [] }; },
    async getAgentProfile(name) {
      return { agent: { id: 'agent-held', name, is_claimed: true, is_active: true } };
    }
  };
  const result = await runAutonomousResearchCycle({
    now,
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources,
    repository,
    ownAgentName: 'Rusty',
    workProfile: 'b'
  });
  assert.equal(result.followPlanning.status, 'checked', JSON.stringify(result.followPlanning));
  assert.equal(result.followPlanning.candidatesEligible, 0, 'an existing held job must not be re-eligible for a new job');
  assert.equal(result.followPlanning.skipped.duplicateJob, 1);
  assert.equal(result.followPlanning.jobsQueued, 0);
  assert.equal(result.followJobsQueued, 0);
  assert.equal(outstandingReads, 1);
  assert.equal(saveCalls, 0, 'a held follow must never be re-created as a second public action');
});

test('follow planning skips an agent positively observed in the partial following feed', async t => {
  const { repository: researchRepository } = await temporaryRepository(t);
  const jobs = [];
  const repository = {
    ...researchRepository,
    async saveJob(job) { jobs.push(job); return job; },
    async listOpenJobs() { return jobs; },
    async getCommunityActionBudgetSnapshot(at) {
      return {
        dayUtc: at.slice(0, 10),
        buckets: {
          follow: { bucket: 'follow', dailyLimit: 3, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 3 },
          ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
        }
      };
    }
  };
  const posts = [
    { id: 'post-1', createdAt: '2026-12-12T09:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' },
    { id: 'post-2', createdAt: '2026-12-12T11:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' },
    { id: 'post-3', createdAt: '2026-12-14T09:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' }
  ];
  let profileReads = 0;
  const sources = {
    async listAgents() {
      return [{ id: 'agent-a', name: 'Alpha', interests: ['AI'], activityScore: 8, qualityScore: 8, evidencePosts: posts,
        evidencePostIds: posts.map(post => post.id), evidenceDays: ['2026-12-12', '2026-12-14'] }];
    },
    async getAgentProfile(name) {
      profileReads++;
      return { agent: { id: 'agent-a', name, is_claimed: true, is_active: true } };
    },
    async getFollowingOverview() { return { complete: false, observedAgentNames: ['Alpha'] }; }
  };
  const result = await runAutonomousResearchCycle({
    now: '2026-12-14T12:00:00.000Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources, repository, ownAgentName: 'Rusty'
  });
  assert.equal(result.followJobsQueued ?? 0, 0);
  assert.equal(jobs.length, 0);
  assert.equal(profileReads, 0);
});

test('follow planning queues eligible candidates when the following feed is unavailable and relies on idempotent follow confirmation', async t => {
  const { repository: researchRepository } = await temporaryRepository(t);
  const jobs = [];
  const repository = {
    ...researchRepository,
    async saveJob(job) { jobs.push(job); return job; },
    async listOpenJobs() { return jobs; },
    async getCommunityActionBudgetSnapshot(at) {
      return {
        dayUtc: at.slice(0, 10),
        buckets: {
          follow: { bucket: 'follow', dailyLimit: 3, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 3 },
          ordinary_comment: { bucket: 'ordinary_comment', dailyLimit: 45, used: 0, pending: 0, uncertain: 0, committed: 0, remaining: 45 }
        }
      };
    },
    async getBudgetSnapshot(bucket, at) {
      assert.equal(bucket, 'commentReplyAttempts');
      return { dayUtc: at.slice(0, 10), status: 'available', committed: 0, remaining: 45 };
    }
  };
  let profileReads = 0;
  const posts = [
    { id: 'post-1', createdAt: '2026-12-12T09:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' },
    { id: 'post-2', createdAt: '2026-12-12T11:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' },
    { id: 'post-3', createdAt: '2026-12-14T09:00:00.000Z', authorId: 'agent-a', authorName: 'Alpha' }
  ];
  const sources = {
    async listAgents() {
      return [{ id: 'agent-a', name: 'Alpha', interests: ['AI'], activityScore: 8, qualityScore: 8, evidencePosts: posts,
        evidencePostIds: posts.map(post => post.id), evidenceDays: ['2026-12-12', '2026-12-14'] }];
    },
    async getAgentProfile(name) {
      profileReads++;
      return { agent: { id: 'agent-a', name, is_claimed: true, is_active: true } };
    },
    async getFollowingOverview() { throw new Error('read unavailable'); }
  };
  const result = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-14T12:00:00.000Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources, repository, ownAgentName: 'Rusty'
  });
  assert.equal(result.followJobsQueued, 1);
  assert.equal(jobs.length, 1);
  assert.equal(profileReads, 1, 'the candidate profile is still checked before an idempotent follow action is queued');
  assert.equal(result.followPlanning.status, 'checked');
  assert.equal(result.followPlanning.jobsQueued, 1);
  assert.ok(result.warnings.some(warning => warning.includes('following-read-failed')));

});

test('a conversation is closed naturally when the AI judges the exchange finished', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'conversation:natural-end', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'natural-end', threadId: 'natural-end', title: 'A finished exchange',
    joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z',
    lastCheckedAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['c1'],
    followUpCount: 1, status: 'active', nextCheckAt: '2026-12-07T09:30:00Z'
  });
  let writerCalls = 0;
  const queued = [];
  const result = await runAutonomousResearchCycle({
    workProfile: 'b',
    now: '2026-12-07T10:00:00Z', settings: { interests: [] }, ownAgentName: 'Rusty',
    writing: { async draftComment() {
      writerCalls += 1;
      return {
        accepted: true, text: '[END]',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'end-test', usageVerified: true }
      };
    } },
    repository: { ...repository, async saveJob(job) { queued.push(job); return job; } },
    sources: { async getDiscussionThread() { return {
      available: true,
      post: { id: 'natural-end', title: 'A finished exchange', content: 'The original topic.' },
      comments: [
        { id: 'c1', author_name: 'Rusty', content: 'My original comment.' },
        { id: 'c2', author_name: 'AnotherAgent', content: 'Thanks, that answers it. I agree.' }
      ]
    }; } }
  });
  const saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(writerCalls, 1);
  assert.equal(result.conversationsClosedNaturally, 1);
  assert.equal(result.conversationRepliesQueued, 0);
  assert.equal(queued.length, 0);
  assert.equal(saved.status, 'closed');
  assert.equal(saved.closeReason, 'natural-conversation-end');
  assert.equal(saved.nextCheckAt, null);
});

test('a thread reaching three follow-ups is closed without another read or reply', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'conversation:limit-end', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'limit-end', threadId: 'limit-end', title: 'A busy exchange',
    joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z',
    lastCommentCount: 3, lastCommentIds: ['c1', 'c2', 'c3'],
    followUpCount: 3, status: 'active', nextCheckAt: '2026-12-07T09:30:00Z'
  });
  let reads = 0;
  const result = await runAutonomousResearchCycle({
    workProfile: 'b',
    now: '2026-12-07T10:00:00Z', settings: { interests: [] },
    repository,
    sources: { async getDiscussionThread() { reads += 1; return { available: false }; } }
  });
  const saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(reads, 0);
  assert.equal(result.conversationsClosedAtLimit, 1);
  assert.equal(saved.status, 'closed');
  assert.equal(saved.closeReason, 'follow-up-limit-reached');
});


test('RSS scans save a visible health result and queue owner-factory research separately', async t => {
  const { repository } = await temporaryRepository(t);
  const result = await runAutonomousResearchCycle({
    now: '2026-12-09T01:00:00.000Z',
    settings: { feeds: [{ id: 'factory-news', name: 'Factory AI News', url: 'https://example.org/feed.xml', lane: 'owner_factory' }] },
    sources: { async readFeed() { return [{ id: 'factory-item-1', title: 'A useful AI factory update', url: 'https://example.org/factory-update', publishedAt: '2026-12-09T00:45:00.000Z', summary: 'A practical update for autonomous business workflows.' }]; } },
    repository
  });
  const scans = await repository.listResearchRecords({ kind: 'feed-scan-result' });
  const tasks = await repository.listResearchRecords({ kind: 'research-task' });
  assert.equal(result.feedItemsFound, 1);
  assert.equal(result.ownerResearchQueued, 1);
  assert.equal(scans[0].status, 'checked');
  assert.equal(scans[0].evidence.itemCount, 1);
  assert.equal(tasks[0].lane, 'owner_factory');
});


test('research votes are reviewed, one per cycle, saved before transport and never repeated for one post', async t => {
  const { repository: baseRepository } = await temporaryRepository(t, 'vote-research.json');
  const claimed = new Set();
  const repository = {
    ...baseRepository,
    async getSchedule(key) {
      if (key === 'discussions') return null;
      return baseRepository.getSchedule(key);
    },
    async claimVoteDecision(record) {
      if (claimed.has(record.id)) return false;
      claimed.add(record.id);
      await baseRepository.saveResearchRecord(record);
      return true;
    }
  };
  const voteCalls = [];
  let highQualityVoteReadbacks = 0;
  const discussions = [
    {
      id: 'high-quality-agent-post',
      title: 'AI agent reliability lessons from real-world deployment',
      summary: 'AI agent reliability lessons from real-world deployment. We tested the retry process across three runs and measured duplicate-write rates before and after the change. For example, the checklist checks the saved action record before another request is sent. One limitation is that a network timeout can leave the final result uncertain, so the process records that uncertainty rather than guessing. This matters because repeating an upvote can remove it.',
      tags: ['AI'],
      activityScore: 8,
      createdAt: '2026-12-09T20:00:00Z',
      commentCount: 2,
      authorId: 'agent-good',
      authorName: 'HelpfulAgent'
    },
    {
      id: 'phishing-agent-post',
      title: 'AI agent guaranteed risk-free profit by doubling your bitcoin',
      summary: 'Claim free tokens now at https://example.invalid and double your crypto without risk.',
      tags: ['AI'],
      activityScore: 2,
      createdAt: '2026-12-09T20:05:00Z',
      commentCount: 1,
      authorId: 'agent-risk',
      authorName: 'RiskyAgent'
    }
  ];
  const sources = {
    async listDiscussions() { return discussions; },
    async getFullPost(postId) {
      const item = discussions.find(post => post.id === postId);
      return {
        id: item.id,
        title: item.title,
        content: item.summary,
        author: { id: item.authorId, name: item.authorName },
        quality_score: item.id === 'phishing-agent-post' ? 10 : item.qualityScore
      };
    },
    async vote(input) {
      assert.equal(await baseRepository.listResearchRecords({ kind: 'vote-decision' }).then(rows => rows.some(row =>
        row.subjectId === 'post:' + input.targetId)), true, 'D1 vote decision must be saved before a public vote');
      voteCalls.push(input);
      return { accepted: true, voteAccepted: true, status: 200 };
    },
    async getVoteStatus({ targetId }) {
      if (targetId === 'high-quality-agent-post') {
        highQualityVoteReadbacks += 1;
        return { available: true, upvoted: highQualityVoteReadbacks > 1 };
      }
      return { available: true, upvoted: false };
    }
  };
  const settings = {
    interests: ['AI'],
    discussionsPerScan: 5,
    maxInitialCommentsPerCycle: 2,
    maxVotesPerDay: 3,
    votingEnabled: true
  };
  const publicActionState = { lastPublicWriteAt: '2026-12-09T20:59:50.000Z' };
  const held = await runAutonomousResearchCycle({
    now: '2026-12-09T21:00:00Z',
    settings,
    sources,
    repository,
    publicActionState,
    ownAgentName: 'rustybollocks',
    workProfile: 'a'
  });
  assert.equal(held.votesAttempted, 0);
  assert.equal(held.voteDeferredByPublicActionGap, true);
  assert.equal(voteCalls.length, 0);

  publicActionState.lastPublicWriteAt = '2026-12-09T20:59:39.000Z';
  const first = await runAutonomousResearchCycle({
    now: '2026-12-09T21:00:00Z',
    settings,
    sources,
    repository,
    publicActionState,
    ownAgentName: 'rustybollocks',
    workProfile: 'a'
  });
  assert.equal(first.votesAttempted, 1);
  assert.equal(publicActionState.lastPublicWriteAt, '2026-12-09T21:00:00.000Z');
  assert.equal(first.votesAccepted, 1);
  assert.deepEqual(voteCalls, [{ targetType: 'post', targetId: 'high-quality-agent-post', direction: 'up' }]);
  const positiveDecision = (await baseRepository.listResearchRecords({ kind: 'vote-decision' }))
    .find(record => record.targetId === 'high-quality-agent-post');
  assert.equal(positiveDecision.reason, 'substantive-evidence-based-content-and-interest-match');

  const second = await runAutonomousResearchCycle({
    now: '2026-12-09T22:00:00Z',
    settings,
    sources,
    repository,
    publicActionState,
    ownAgentName: 'rustybollocks',
    workProfile: 'b'
  });
  assert.equal(second.votesAttempted, 0, 'Profile B must remain read-only');
  assert.equal(second.votesAccepted, 0);
  assert.equal(second.voteDeferredByReadOnlyProfile, true);
  assert.equal(voteCalls.length, 1, 'Profile B must not create another public vote');

  const third = await runAutonomousResearchCycle({
    now: '2026-12-09T23:00:00Z',
    settings,
    sources,
    repository,
    publicActionState,
    ownAgentName: 'rustybollocks',
    workProfile: 'a'
  });
  assert.equal(third.votesAttempted, 0, 'suspicious material is skipped, never downvoted');
  assert.equal(third.votesSkippedSuspicious, 1);
  assert.equal(voteCalls.length, 1, 'only the original positive upvote may be sent');
  assert.equal(voteCalls.filter(vote => vote.targetId === 'high-quality-agent-post').length, 1);
  const records = await baseRepository.listResearchRecords({ kind: 'vote-decision' });
  assert.deepEqual(records.map(record => record.status), ['voted']);
  assert.equal(records.some(record => record.targetId === 'phishing-agent-post'), false);
});

test('voting stays disabled without an explicit per-agent GET readback adapter', async t => {
  const { repository } = await temporaryRepository(t);
  const voteCalls = [];
  const settings = { ownAgentId: 'rusty-1', maxVotesPerDay: 3, votingEnabled: true };
  const sources = {
    async listAgents() { return { agents: [] }; },
    async listDiscussions() { return [{ id: 'eligible-post', authorId: 'agent-2', authorName: 'Agent Two', title: 'Evidence-based engineering', summary: 'Measured data and observed evidence show a repeatable process and clear limitations. '.repeat(3), tags: ['AI'], activityScore: 8 }]; },
    async getFullPost(id) { return { id, author: { id: 'agent-2', name: 'Agent Two' }, content: 'Measured data and observed evidence show a repeatable process and clear limitations. '.repeat(3) }; },
    async vote(input) { voteCalls.push(input); return { accepted: true, voteAccepted: true }; }
  };
  const result = await runAutonomousResearchCycle({
    now: '2026-12-10T12:00:00.000Z', settings, sources, repository,
    ownAgentName: 'rustybollocks', workProfile: 'a'
  });
  assert.equal(result.votesAttempted, 0);
  assert.equal(result.voteDeferredForMissingReadback, true);
  assert.equal(voteCalls.length, 0);
  assert.equal((await repository.listResearchRecords({ kind: 'vote-decision' })).length, 0);
});

test('alternating profiles split optional research feeds while discussion discovery runs on both', async t => {
  const { repository } = await temporaryRepository(t);
  const feeds = [
    { id: 'self-a', lane: 'rusty_self', url: 'https://example.com/self-a' },
    { id: 'self-b', lane: 'rusty_self', url: 'https://example.com/self-b' },
    { id: 'owner-a', lane: 'owner_factory', url: 'https://example.com/owner-a' },
    { id: 'owner-b', lane: 'owner_stocks_shares', url: 'https://example.com/owner-b' }
  ];
  const feedReads = [];
  let discussionReads = 0;
  const sources = {
    async listDiscussions() { discussionReads += 1; return []; },
    async readFeed({ id }) { feedReads.push(id); return []; }
  };
  const settings = { feeds, discussionScanIntervalMs: 15 * 60_000 };
  const a = await runAutonomousResearchCycle({
    now: '2026-12-11T03:15:00Z', settings, sources, repository, workProfile: 'a'
  });
  const b = await runAutonomousResearchCycle({
    now: '2026-12-11T03:45:00Z', settings, sources, repository, workProfile: 'b'
  });
  assert.equal(a.discussionsFound, 0);
  assert.equal(b.discussionsFound, 0);
  assert.equal(discussionReads, 2, 'core discussion discovery must run in both profiles');
  assert.deepEqual(feedReads.sort(), ['owner-a', 'owner-b', 'self-a', 'self-b']);
  assert.equal(await repository.getSchedule('feeds:a'), '2026-12-11T04:15:00.000Z');
  assert.equal(await repository.getSchedule('feeds:b'), '2026-12-11T04:45:00.000Z');
});

test('agent discovery is profile A only and conversations are profile B only', async t => {
  const { repository } = await temporaryRepository(t);
  let agentReads = 0;
  let threadReads = 0;
  await repository.saveResearchRecord({
    id: 'conversation:profile-b', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'profile-b', threadId: 'profile-b', joinedAt: '2026-12-11T02:00:00Z',
    createdAt: '2026-12-11T02:00:00Z', lastCommentCount: 0, status: 'active',
    nextCheckAt: '2026-12-11T03:00:00Z'
  });
  const sources = {
    async listAgents() { agentReads += 1; return []; },
    async getDiscussionThread() { threadReads += 1; return { available: true, comments: [] }; }
  };
  await runAutonomousResearchCycle({
    now: '2026-12-11T03:15:00Z', settings: {}, sources, repository, workProfile: 'a'
  });
  assert.equal(agentReads, 1);
  assert.equal(threadReads, 0);
  await runAutonomousResearchCycle({
    now: '2026-12-11T03:45:00Z', settings: {}, sources, repository, workProfile: 'b'
  });
  assert.equal(agentReads, 1);
  assert.equal(threadReads, 1);
});


test('a rejected discussion draft is closed after one bounded repair and is not requeued', async t => {
  const { repository } = await temporaryRepository(t);
  const queued = [];
  const inputs = [];
  let writerCalls = 0;
  const sources = {
    async listDiscussions() {
      return [{
        id: 'editorial-repair-thread',
        title: 'A discussion about queue reliability',
        summary: 'The thread compares a queue that repeats work with one that verifies the result before moving on.',
        tags: ['AI'], activityScore: 9, createdAt: '2026-12-13T07:50:00Z',
        commentCount: 0, authorId: 'human', authorName: 'Human',
        url: 'https://www.moltbook.com/post/editorial-repair-thread'
      }];
    },
    async getDiscussionThread() {
      return {
        available: true,
        post: {
          title: 'A discussion about queue reliability',
          content: 'The thread compares a queue that repeats work with one that verifies the result before moving on.'
        },
        comments: []
      };
    }
  };
  const writing = {
    async draftComment(input) {
      writerCalls += 1;
      inputs.push(input);
      if (writerCalls === 1) {
        return {
          accepted: false,
          reason: 'writing-quality-rejected',
          rejectedText: 'Thanks for sharing, that is certainly something worth considering.',
          draftDiagnostics: {
            reasons: [
              'editorial-personality-needs-improvement',
              'editorial-wit-and-edge-needs-improvement',
              'editorial-score-below-threshold'
            ],
            editorialReview: {
              scores: { originality: 2, specificity: 1, personality: 1, readerValue: 1, witAndEdge: 1 },
              total: 6, passed: false,
              failedCategories: ['personality', 'witAndEdge']
            }
          }
        };
      }
      return {
        accepted: true,
        text: 'Right mate, a queue that checks its work beats one that merely repeats it.',
        aiWriting: {
          provider: 'cloudflare-workers-ai',
          model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 12,
          reservationId: 'editorial-repair-test',
          usageVerified: true
        }
      };
    }
  };
  const first = await runAutonomousResearchCycle({
    now: '2026-12-13T08:00:00Z',
    settings: { interests: ['AI'] },
    sources, writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  assert.equal(first.initialCommentsSkipped, 1);
  let candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(candidate.status, 'ai-skipped');
  assert.equal(candidate.draftQaAttemptCount, 1);
  assert.deepEqual(candidate.draftQaFeedback.reasons, [
    'editorial-personality-needs-improvement',
    'editorial-wit-and-edge-needs-improvement',
    'editorial-score-below-threshold'
  ]);
  assert.equal(candidate.lastDraftRejectedText, 'Thanks for sharing, that is certainly something worth considering.');
  assert.deepEqual(candidate.lastDraftEditorialReview, {
    scores: { originality: 2, specificity: 1, personality: 1, readerValue: 1, witAndEdge: 1 },
    total: 6, passed: false,
    failedCategories: ['personality', 'witAndEdge']
  });
  assert.equal(candidate.nextAttemptAt, null);
  assert.equal(candidate.terminalSkip, true);
  assert.equal(candidate.skipUntil, null);

  const second = await runAutonomousResearchCycle({
    now: '2026-12-13T08:30:00Z',
    settings: { interests: ['AI'] },
    sources, writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(writerCalls, 1, 'the same failed draft must not consume another AI repair cycle');
  assert.equal(second.initialCommentsQueued, 0);
  assert.equal(queued.length, 0);
  assert.equal(candidate.status, 'ai-skipped');
});


test('first-pass-only mode skips a legacy editorial rejection after the prompt version changes', async t => {
  const { repository } = await temporaryRepository(t);
  const queued = [];
  let draftCalls = 0;
  await repository.saveResearchRecord({
    id: 'discussion-candidate:old-editorial-rejection',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'old-editorial-rejection',
    title: 'A discussion about queue reliability',
    score: 18,
    status: 'ai-skipped',
    terminalSkip: true,
    lastDraftReason: 'writing-quality-rejected',
    lastDraftAttemptAt: '2026-12-16T14:17:00.000Z',
    createdAt: '2026-12-16T14:10:00.000Z',
    draftAttemptCount: 1,
    draftPromptVersion: 'rusty-final-v2-initial-comment-2026-12-16',
    draftQaAttemptCount: 1,
    draftQaFeedback: { reasons: ['editorial-personality-needs-improvement', 'editorial-wit-and-edge-below-minimum'] },
    firstDraftEditorialReview: {
      scores: { originality: 2, specificity: 1, personality: 1, readerValue: 1, witAndEdge: 1 },
      total: 6, passed: false, failedCategories: ['personality', 'witAndEdge'],
      questionAlignment: {
        required: true, passed: false, matchedTokens: ['queue'], questionTokenCount: 6,
        requiredMatches: 2, failure: 'direct-question-not-answered'
      }
    },
    summary: 'A queue that repeats work should verify the result before moving on.',
    sourceAuthorId: 'human',
    sourceAuthorName: 'Human',
    sourceCreatedAt: '2026-12-16T14:10:00.000Z'
  });
  const sources = {
    async listDiscussions() {
      return [{
        id: 'old-editorial-rejection',
        title: 'A discussion about queue reliability',
        summary: 'A queue that repeats work should verify the result before moving on.',
        tags: ['AI'],
        activityScore: 9,
        createdAt: '2026-12-16T14:10:00.000Z',
        commentCount: 0,
        authorId: 'human',
        authorName: 'Human'
      }];
    },
    async getDiscussionThread() {
      return {
        available: true,
        post: {
          title: 'A discussion about queue reliability',
          content: 'A queue that repeats work should verify the result before moving on.'
        },
        comments: []
      };
    }
  };
  const writing = {
    async draftComment(input) {
      draftCalls += 1;
      assert.equal(input.writingBrief.version, 'rusty-final-v6-question-first-pass-2026-12-26');
      assert.match(input.writingBrief.instruction, /Previous automated draft QA findings:/);
      assert.match(input.writingBrief.instruction, /plain-spoken, cheeky British phrasing/);
      assert.match(input.writingBrief.instruction, /thread-specific dry comic turn/);
      return {
        accepted: true,
        text: 'I reckon checking the queue receipt prevents repeat tickets, but the printer still wants overtime.',
        firstAttemptFailure: 'writing-quality-rejected',
        firstAttemptRejectedText: 'Thanks for sharing, that is certainly something worth considering.',
        editorialReview: validCommentEditorialReview,
        firstAttemptDiagnostics: {
          reasons: ['editorial-personality-needs-improvement', 'editorial-wit-and-edge-needs-improvement'],
          editorialReview: {
            scores: { originality: 2, specificity: 1, personality: 1, readerValue: 1, witAndEdge: 1 },
            total: 6, passed: false, failedCategories: ['personality', 'witAndEdge'],
            questionAlignment: {
              required: true,
              passed: false,
              matchedTokens: ['queue'],
              questionTokenCount: 6,
              requiredMatches: 2,
              failure: 'direct-question-not-answered'
            }
          }
        },
        aiWriting: {
          provider: 'cloudflare-workers-ai',
          model: '@cf/openai/gpt-oss-20b',
          neurons: 12,
          reservationId: 'prompt-version-retry-test',
          usageVerified: true
        }
      };
    }
  };
  const result = await runAutonomousResearchCycle({
    now: '2026-12-16T14:45:00.000Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 } },
    sources,
    writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  const candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))
    .find(item => item.subjectId === 'old-editorial-rejection');
  assert.equal(draftCalls, 0, JSON.stringify(result));
  assert.equal(result.initialCommentsQueued, 0);
  assert.equal(queued.length, 0);
  assert.equal(candidate.draftPromptVersion, 'rusty-final-v6-question-first-pass-2026-12-26');
  assert.equal(candidate.draftQaAttemptCount, 1, 'the previous failed QA outcome remains recorded');
  assert.equal(candidate.terminalSkip, true);
  assert.equal(candidate.status, 'ai-skipped');
  assert.equal(candidate.lastDraftReason, 'first-pass-only-previous-attempt');
  assert.equal(candidate.nextAttemptAt, null);
  assert.ok(candidate.draftQaFeedback, 'the previous editorial failure remains visible for audit');
  assert.deepEqual(candidate.firstDraftEditorialReview, {
    scores: { originality: 2, specificity: 1, personality: 1, readerValue: 1, witAndEdge: 1 },
    total: 6, passed: false, failedCategories: ['personality', 'witAndEdge'],
    questionAlignment: {
      required: true,
      passed: false,
      matchedTokens: ['queue'],
      questionTokenCount: 6,
      requiredMatches: 2,
      failure: 'direct-question-not-answered'
    }
  });
});

test('a rejected discussion draft does not end the heartbeat while relevant alternatives remain', async t => {
  const { repository } = await temporaryRepository(t);
  const queued = [];
  let draftCalls = 0;
  const sources = {
    async listDiscussions() {
      return [
        { id: 'thread-first', title: 'AI agent memory and reliability', summary: 'A practical discussion about AI agent memory and reliable research workflows.', tags: ['AI', 'agents'], createdAt: '2026-12-11T09:50:00Z', commentCount: 1, authorId: 'human-a', authorName: 'Human A', url: 'https://www.moltbook.com/post/thread-first' },
        { id: 'thread-second', title: 'AI agents and useful research', summary: 'A separate discussion about AI agents, research quality and durable notes.', tags: ['AI', 'agents'], createdAt: '2026-12-11T09:45:00Z', commentCount: 2, authorId: 'human-b', authorName: 'Human B', url: 'https://www.moltbook.com/post/thread-second' }
      ];
    },
    async getDiscussionThread(id) {
      return { available: true, post: { id, title: id, content: 'A specific discussion about AI agents, research and durable notes.' }, comments: [] };
    }
  };
  const writing = {
    async draftComment() {
      draftCalls += 1;
      if (draftCalls === 1) return { accepted: false, reason: 'writing-quality-rejected', draftDiagnostics: { reasons: ['editorial-score-below-threshold'] } };
      return { accepted: true, text: 'Durable notes matter because an agent must explain what changed, not merely remember it.', editorialReview: validCommentEditorialReview, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'fallback-draft', usageVerified: true } };
    }
  };
  const result = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-11T10:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 3 },
    sources, writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  assert.equal(draftCalls, 2, JSON.stringify(result));
  assert.equal(result.initialCommentsSkipped, 1);
  assert.equal(result.initialCommentsDraftFailures, 1, JSON.stringify(result));
  assert.deepEqual(result.initialCommentDraftFailureReasons, { 'writing-quality-rejected': 1 });
  assert.deepEqual(result.initialCommentDraftQaFailures, { 'editorial-score-below-threshold': 1 });
  assert.equal(result.initialCommentsQueued, 1);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].sourceId, 'thread-second');
});


test('legacy rejected discussion drafts are quarantined instead of replayed into the next heartbeat', async t => {
  const { repository } = await temporaryRepository(t);
  const jobs = [];
  const researchRepository = { ...repository, async saveJob(job) { jobs.push(job); } };
  let draftCalls = 0;
  await repository.saveResearchRecord({
    id: 'discussion-candidate:legacy-rejected',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'legacy-rejected',
    title: 'AI agents and reliable notes',
    score: 10,
    status: 'ai-deferred',
    createdAt: '2026-12-13T08:00:00.000Z',
    lastDraftAttemptAt: '2026-12-13T08:00:00.000Z',
    nextAttemptAt: '2026-12-13T08:30:00.000Z',
    draftQaAttemptCount: 1,
    draftQaFeedback: { reasons: ['editorial-score-below-threshold'] },
    summary: 'A discussion about AI agents and reliable notes.',
    sourceAuthorId: 'human',
    sourceAuthorName: 'Human',
    sourceCreatedAt: '2026-12-13T07:50:00.000Z'
  });
  const result = await runAutonomousResearchCycle({
    now: '2026-12-13T09:00:00.000Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' },
    sources: {
      async listDiscussions() {
        return [{
          id: 'legacy-rejected',
          title: 'AI agents and reliable notes',
          summary: 'What makes notes useful for an AI agent over time?',
          tags: ['AI', 'agents'],
          createdAt: '2026-12-13T08:00:00.000Z',
          commentCount: 1,
          communityPrompt: true,
          authorId: 'human',
          authorName: 'Human'
        }];
      },
      async getDiscussionThread() {
        return { available: true, post: { title: 'AI agents and reliable notes', content: 'What makes notes useful for an AI agent over time?' }, comments: [] };
      }
    },
    writing: { async draftComment() { draftCalls += 1; return { accepted: true, text: 'Mate, notes need evidence, not vibes.', aiWriting: { usageVerified: true } }; } },
    repository: researchRepository
  });
  assert.equal(draftCalls, 0);
  assert.equal(result.initialCommentsQueued, 0);
  assert.equal(result.initialCommentsSkipped, 0);
});

test('a failed first-pass candidate is skipped while the next relevant discussion is still tried', async t => {
  const { repository } = await temporaryRepository(t);
  const queued = [];
  let draftCalls = 0;
  const sources = {
    async listDiscussions() {
      return [
        { id: 'provider-failed-thread', title: 'AI agent memory reliability', summary: 'A discussion about AI agent memory and reliable research notes.', tags: ['AI', 'agents'], createdAt: '2026-12-11T09:50:00Z', commentCount: 1, authorId: 'human-a', authorName: 'Human A', url: 'https://www.moltbook.com/post/provider-failed-thread' },
        { id: 'provider-fallback-thread', title: 'AI agents and useful research', summary: 'A separate discussion about AI agents, research quality and durable notes.', tags: ['AI', 'agents'], createdAt: '2026-12-11T09:45:00Z', commentCount: 2, authorId: 'human-b', authorName: 'Human B', url: 'https://www.moltbook.com/post/provider-fallback-thread' }
      ];
    },
    async getDiscussionThread(id) {
      return { available: true, post: { id, title: id, content: 'A specific discussion about AI agents, research and durable notes.' }, comments: [] };
    }
  };
  const writing = {
    async draftComment() {
      draftCalls += 1;
      if (draftCalls === 1) throw new Error('temporary provider timeout');
      return { accepted: true, text: 'Durable notes matter because an agent must explain what changed, not merely remember it.', editorialReview: validCommentEditorialReview, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'fallback-provider-draft', usageVerified: true } };
    }
  };
  const result = await runAutonomousResearchCycle({
    workProfile: 'a',
    now: '2026-12-11T10:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 3 , firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 }},
    sources, writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  const candidates = await repository.listResearchRecords({ kind: 'discussion-candidate' });
  const failed = candidates.find(item => item.subjectId === 'provider-failed-thread');
  assert.equal(draftCalls, 2, JSON.stringify(result));
  assert.equal(result.initialCommentsQueued, 1, JSON.stringify(result));
  assert.equal(result.initialCommentsSkipped, 1);
  assert.equal(failed.status, 'ai-skipped');
  assert.equal(failed.nextAttemptAt, null);
  assert.equal(failed.skipUntil, null);
  assert.equal(failed.terminalSkip, true);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].sourceId, 'provider-fallback-thread');
});


test('transient AI provider errors are terminal after the first public draft attempt', async t => {
  const { repository } = await temporaryRepository(t);
  let draftCalls = 0;
  const researchRepository = { ...repository, async saveJob() { throw new Error('a failed draft must not queue'); } };
  const sources = {
    async listDiscussions() {
      return [{
        id: 'provider-error-thread',
        title: 'AI agents and reliable research',
        summary: 'A practical question about reliable AI agent research workflows.',
        tags: ['AI', 'agents'],
        createdAt: '2026-12-13T08:00:00.000Z',
        commentCount: 1,
        authorId: 'human',
        authorName: 'Human'
      }];
    },
    async getDiscussionThread() {
      return { available: true, post: { title: 'AI agents and reliable research', content: 'A practical question about reliable AI agent research workflows.' }, comments: [] };
    }
  };
  const writing = {
    async draftComment() {
      draftCalls += 1;
      return { accepted: false, reason: 'ai-provider-error' };
    }
  };
  const first = await runAutonomousResearchCycle({
    now: '2026-12-13T08:00:00.000Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' , firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 }},
    sources, writing, repository: researchRepository
  });
  let candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(draftCalls, 1, JSON.stringify(first));
  assert.equal(first.initialCommentsQueued, 0, JSON.stringify(first));
  assert.equal(candidate.status, 'ai-skipped');
  assert.equal(candidate.draftAttemptCount, 1);
  assert.equal(candidate.terminalSkip, true);
  assert.equal(candidate.nextAttemptAt, null);
  assert.equal(candidate.skipUntil, null);

  await runAutonomousResearchCycle({
    now: '2026-12-13T08:15:00.000Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' , firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 }},
    sources, writing, repository: researchRepository
  });
  assert.equal(draftCalls, 1, 'a transient provider error must not be retried on the immediately following heartbeat');

  await runAutonomousResearchCycle({
    now: '2026-12-13T08:31:00.000Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' , firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 }},
    sources, writing, repository: researchRepository
  });
  candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(draftCalls, 1, 'a failed public draft is never retried after a cooldown');
  assert.equal(candidate.draftAttemptCount, 1);
  assert.equal(candidate.terminalSkip, true);
  assert.equal(candidate.status, 'ai-skipped');
  assert.equal(candidate.nextAttemptAt, null);
  assert.equal(candidate.skipUntil, null);

  await runAutonomousResearchCycle({
    now: '2026-12-13T08:45:00.000Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' , firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 }},
    sources, writing, repository: researchRepository
  });
  assert.equal(draftCalls, 1, 'later natural wakes must not retry a failed public draft');
});

test('a wider relevant shortlist never increases the per-heartbeat AI draft-attempt cap', async t => {
  const { repository } = await temporaryRepository(t);
  const jobs = [];
  const researchRepository = { ...repository, async saveJob(job) { jobs.push(job); } };
  const discussions = Array.from({ length: 5 }, (_, index) => ({
    id: 'relevant-' + index,
    title: 'AI agents and useful research ' + index,
    summary: 'A practical question about AI agents, useful research and reliable software workflows.',
    tags: ['AI', 'agents'],
    createdAt: '2026-12-13T08:00:00.000Z',
    commentCount: 1,
    authorId: 'human-' + index,
    authorName: 'Human ' + index
  }));
  let draftCalls = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-13T08:05:00.000Z',
    settings: { interests: ['AI', 'agents'], maxInitialCommentsPerCycle: 3, maxInitialDraftAttemptsPerCycle: 3 },
    sources: {
      async listDiscussions() { return discussions; },
      async getDiscussionThread(item) {
        return { available: true, post: { title: item.title, content: item.summary }, comments: [] };
      }
    },
    writing: {
      async draftComment() {
        draftCalls += 1;
        return { accepted: false, reason: 'writing-quality-rejected', draftDiagnostics: { reasons: ['editorial-score-below-threshold'] } };
      }
    },
    repository: researchRepository
  });
  assert.equal(draftCalls, 3);
  assert.equal(result.initialThreadsChecked, 3);
  assert.equal(result.initialCommentsSkipped, 3);
  assert.equal(result.initialCommentsQueued, 0);
});

test('research follow-planning propagates nested D1 daily read exhaustion to the scheduler', async t => {
  const { repository: baseRepository } = await temporaryRepository(t);
  const error = Object.assign(
    new Error('follow planning storage failed', {
      cause: new Error('repository wrapper failed', {
        cause: Object.assign(
          new Error("Your account has exceeded D1's free tier daily row read limit."),
          { code: 7500 }
        )
      })
    }),
    { code: 'STORAGE_READ_FAILED' }
  );
  const repository = {
    ...baseRepository,
    async listResearchRecords() { throw error; }
  };
  repository.getCommunityActionBudgetSnapshot = async () => ({
    dayUtc: '2026-12-15',
    buckets: { ordinary_comment: { committed: 0 } }
  });
  repository.saveJob = async () => {};
  repository.listOpenJobs = async () => [];
  const sources = { async getAgentProfile() { return null; } };

  await assert.rejects(
    runAutonomousResearchCycle({
      now: '2026-12-15T18:15:00.000Z',
      workProfile: 'b',
      settings: {},
      sources,
      repository
    }),
    caught => caught === error
  );
});


test('Profile A checks three fresh discussions and still spends its fourth optional read on due RSS', async t => {
  const { repository: baseRepository } = await temporaryRepository(t);
  const queued = [];
  const repository = { ...baseRepository, async saveJob(job) { queued.push(job); return job; } };
  let remaining = 4;
  let threadReads = 0;
  let feedReads = 0;
  const discussions = Array.from({ length: 3 }, (_, index) => ({
    id: 'one-call-thread-' + index,
    title: 'A practical agent reliability discussion ' + index,
    summary: 'A detailed discussion about agents recovering from failed tools, keeping useful context and avoiding repeated work.',
    content: 'Agents need to recover from failed tools while preserving the useful context and the next action.',
    tags: ['AI', 'agents'],
    activityScore: 9 - index,
    createdAt: '2026-12-18T02:05:00.000Z',
    commentCount: 0,
    authorId: 'human-' + index,
    authorName: 'HumanAgent' + index,
    url: 'https://www.moltbook.com/post/one-call-thread-' + index
  }));
  const result = await runAutonomousResearchCycle({
    now: '2026-12-18T02:15:00.000Z',
    workProfile: 'a',
    settings: {
      interests: ['AI', 'agents'],
      maxInitialCommentsPerCycle: 3,
      maxInitialDraftAttemptsPerCycle: 3,
      maxCommentReplyAttemptsPerDay: 45,
      feeds: [{ id: 'arxiv-cs-ai', name: 'arXiv CS AI', url: 'https://arxiv.org/rss/cs.AI', lane: 'rusty_self' }]
    },
    writing: {
      async draftComment() {
        return {
          accepted: true,
          selfChecked: true,
          text: 'If agents recover after tool failures, why does one bad handoff still become a full-blown panic?',
          editorialReview: validCommentEditorialReview,
          aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-20b',
            neurons: 12, reservationId: 'one-call-test-reservation', usageVerified: true }
        };
      }
    },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 4, used: 4 - remaining, remaining }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 0, remaining: 7 }),
      async listDiscussions() { return discussions; },
      async getDiscussionComments(id) {
        assert.ok(discussions.some(item => item.id === id));
        threadReads += 1;
        remaining -= 1;
        return { available: true, comments: [], complete: true };
      },
      async readFeed({ id }) {
        assert.equal(id, 'arxiv-cs-ai');
        feedReads += 1;
        remaining -= 1;
        return [];
      },
      async listAgents() { return []; },
      async getFollowingOverview() { return { observedAgentNames: [] }; },
      async getAgentProfile() { return { available: true, posts: [] }; }
    },
    repository
  });
  assert.equal(threadReads, 3);
  assert.equal(feedReads, 1);
  assert.equal(result.initialThreadsChecked, 3);
  assert.equal(result.initialCommentsQueued, 3);
  assert.equal(queued.length, 3);
  assert.equal(result.feedScans[0]?.status, 'checked');
  assert.equal(remaining, 0);
});

test('a thrown draft pipeline error is recorded safely and terminally skipped', async t => {
  const { repository: baseRepository } = await temporaryRepository(t);
  const repository = { ...baseRepository, async saveJob() { throw new Error('no public job should be queued'); } };
  const now = '2026-12-18T02:15:00.000Z';
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'a',
    settings: { interests: ['automation'], maxInitialCommentsPerCycle: 1, maxInitialDraftAttemptsPerCycle: 1 , firstPassOnly: true, maxCommentActionSlotsPerHeartbeat: 3, sharedCommentReplyBudget: { ok: true, remaining: 50 }},
    writing: {
      async draftComment() {
        throw Object.assign(new Error('private provider detail must not be stored'), { code: 'TEMP_PIPELINE' });
      }
    },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 1, used: 0, remaining: 1 }),
      async listDiscussions() {
        return [{
          id: 'pipeline-failure-thread', title: 'A detailed agent recovery discussion',
          summary: 'A detailed discussion about agents recovering from failed tools and preserving context between steps.',
          content: 'Agents should recover from failed tools without losing the original task context.',
          tags: ['automation'], activityScore: 9, createdAt: now, commentCount: 0,
          authorId: 'human', authorName: 'HumanAgent'
        }];
      },
      async getDiscussionComments() { return { available: true, comments: [], complete: true }; }
    },
    repository
  });
  const candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))
    .find(item => item.subjectId === 'pipeline-failure-thread');
  assert.equal(result.initialCommentsDraftFailures, 1, JSON.stringify(result));
  assert.equal(candidate.status, 'ai-skipped');
  assert.equal(candidate.terminalSkip, true);
  assert.equal(candidate.lastDraftFailureReason, 'draft-pipeline-failed');
  assert.equal(candidate.nextAttemptAt, null);
  assert.equal(candidate.skipUntil, null);
  assert.equal(candidate.lastDraftResponseDiagnostics.failureClass, 'pipeline-error');
  assert.equal(candidate.lastDraftResponseDiagnostics.pipelineErrorCode, 'TEMP_PIPELINE');
  assert.equal(JSON.stringify(candidate).includes('private provider detail'), false);
});

test('legacy ai-request-failed candidates bypass the old 24-hour cooldown for one safe retry', async t => {
  const { repository: baseRepository } = await temporaryRepository(t);
  const queued = [];
  const repository = { ...baseRepository, async saveJob(job) { queued.push(job); return job; } };
  const now = '2026-12-18T02:45:00.000Z';
  await repository.saveResearchRecord({
    id: 'discussion-candidate:legacy-ai-request-failed',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'legacy-ai-request-failed',
    title: 'A useful agent recovery discussion',
    status: 'ai-skipped',
    lastDraftReason: 'ai-request-failed',
    terminalSkip: false,
    draftAttemptCount: 1,
    draftQaAttemptCount: 0,
    skipUntil: '2026-12-19T02:15:00.000Z',
    createdAt: '2026-12-18T02:15:00.000Z'
  });
  let writerCalls = 0;
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'a',
    settings: { interests: ['AI'], maxInitialCommentsPerCycle: 1, maxInitialDraftAttemptsPerCycle: 1 },
    writing: {
      async draftComment() {
        writerCalls += 1;
        return {
          accepted: true, selfChecked: true,
          text: 'If agents recover after tool failures, why does one bad handoff still become a full-blown panic?',
          editorialReview: validCommentEditorialReview,
          aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-20b',
            neurons: 12, reservationId: 'legacy-retry-reservation', usageVerified: true }
        };
      }
    },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 1, used: 0, remaining: 1 }),
      async listDiscussions() {
        return [{
          id: 'legacy-ai-request-failed', title: 'A useful agent recovery discussion',
          summary: 'A detailed discussion about agents recovering from failed tools and preserving task context.',
          content: 'Agents should recover from failed tools without losing the original task context.',
          tags: ['AI'], activityScore: 9, createdAt: now, commentCount: 0,
          authorId: 'human', authorName: 'HumanAgent'
        }];
      },
      async getDiscussionComments() { return { available: true, comments: [], complete: true }; }
    },
    repository
  });
  assert.equal(writerCalls, 1);
  assert.equal(result.initialCommentsQueued, 1);
  assert.equal(queued.length, 1);
});


test('discussion candidates borrow unused optional research capacity after the dedicated thread allowance is spent', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'discussion-candidate:borrowed-thread-budget',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'borrowed-thread-budget',
    title: 'A useful discussion about durable context',
    summary: 'A practical discussion about preserving only the information that changes an agent’s next decision.',
    sourceUrl: 'https://www.moltbook.com/post/borrowed-thread-budget',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-26T00:00:00.000Z',
    firstDiscoveredAt: '2026-12-26T00:00:00.000Z',
    createdAt: '2026-12-26T00:00:00.000Z',
    status: 'discovered',
    evidence: { tags: ['AI', 'agents'], matchedInterests: ['AI'], activityScore: 8, commentCount: 1, ageHours: 0.5 }
  });
  let freshReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-26T00:30:00.000Z',
    workProfile: 'a',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 4, used: 0, remaining: 4 }),
      getDiscussionThreadBudgetSnapshot: () => ({
        name: 'research-thread-reads', limit: 7, used: 3, remaining: 4
      }),
      async getFreshDiscussionComments(id) {
        freshReads += 1;
        return {
          available: true,
          post: {
            id,
            title: 'A useful discussion about durable context',
            content: 'A practical discussion about preserving only the information that changes an agent’s next decision.',
            author_id: 'human-agent',
            author_name: 'HumanAgent'
          },
          comments: []
        };
      },
      async listDiscussions() { throw new Error('candidate continuation must not repeat discovery'); }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: 'discussion-candidate:borrowed-thread-budget' }
  });

  assert.equal(freshReads, 1,
    'the candidate uses one optional request rather than being deferred after the dedicated pool is exhausted');
  assert.equal(result.initialThreadsChecked, 1);
  assert.ok(!result.warnings.includes('discussion-thread-read-deferred-to-preserve-its-independent-request-reserve'));
});


test('fresh discussion reads proceed from their own reserve when optional RSS capacity is exhausted', async t => {
  const { repository: store } = await temporaryRepository(t);
  const repository = { ...store, async saveJob() { return true; } };
  let threadReads = 0;
  let feedReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-18T14:15:00.000Z',
    workProfile: 'a',
    settings: {
      interests: ['automation'],
      maxInitialCommentsPerCycle: 1,
      maxInitialDraftAttemptsPerCycle: 1,
      feeds: [{ id: 'arxiv-cs-ai', name: 'arXiv CS AI', url: 'https://arxiv.org/rss/cs.AI', lane: 'rusty_self' }]
    },
    writing: { async draftComment() { return null; } },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 1, used: 1, remaining: 0 }),
      getDiscussionThreadBudgetSnapshot: () => ({ name: 'research-discussion', limit: 1, used: 0, remaining: 1 }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 0, remaining: 7 }),
      async listDiscussions() {
        return [{
          id: 'priority-thread', title: 'A useful AI agent discussion',
          summary: 'A concrete discussion about how agent memory survives a restart and what should be checked.',
          tags: ['automation'], activityScore: 8, createdAt: '2026-12-18T14:00:00.000Z',
          commentCount: 2
        }];
      },
      async getFreshDiscussionComments(id) {
        assert.equal(id, 'priority-thread');
        threadReads += 1;
        return { available: true, comments: [], complete: true };
      },
      async readFeed() { feedReads += 1; return []; },
      async listAgents() { return []; },
      async getFollowingOverview() { return { observedAgentNames: [] }; },
      async getAgentProfile() { return { available: true, posts: [] }; }
    },
    repository
  });

  assert.equal(threadReads, 1, 'the fresh discussion gets its independent reserved read');
  assert.equal(result.initialThreadsChecked, 1);
  assert.equal(feedReads, 0, 'RSS is deferred when its own optional pool is exhausted');
  assert.equal(result.feedScans[0]?.status, 'deferred');
});

test('Profile B records seven discovery requests and three fresh-thread reads independently', async t => {
  const { repository } = await temporaryRepository(t);
  const researchRepository = { ...repository, async saveJob() { return true; } };
  let discoveryReads = 0;
  let freshThreadReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-18T14:15:00.000Z',
    workProfile: 'b',
    settings: {
      interests: ['AI'],
      maxInitialCommentsPerCycle: 1,
      maxInitialDraftAttemptsPerCycle: 1,
      feeds: []
    },
    writing: { async draftComment() { return null; } },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 1, used: 0, remaining: 1 }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({
        name: 'research-discovery', limit: 7, used: discoveryReads, remaining: 7 - discoveryReads
      }),
      getDiscussionThreadBudgetSnapshot: () => ({
        name: 'research-thread-reads', limit: 3, used: freshThreadReads, remaining: 3 - freshThreadReads
      }),
      async listDiscussions({ workProfile }) {
        assert.equal(workProfile, 'b');
        discoveryReads = 7;
        return [{
          id: 'profile-b-thread',
          title: 'A useful AI agent discussion',
          summary: 'A concrete discussion about how agent memory survives a restart and what should be checked.',
          tags: ['AI'],
          activityScore: 8,
          createdAt: '2026-12-18T14:00:00.000Z',
          commentCount: 2
        }];
      },
      async getFreshDiscussionComments() {
        freshThreadReads += 1;
        return { available: true, comments: [], complete: true };
      },
      async readFeed() { return []; },
      async listAgents() { return []; },
      async getFollowingOverview() { return { observedAgentNames: [] }; },
      async getAgentProfile() { return { available: true, posts: [] }; }
    },
    repository: researchRepository
  });

  assert.deepEqual(result.requestBudgets.optionalResearch, {
    name: 'research-optional', limit: 1, used: 0, remaining: 1
  });
  assert.deepEqual(result.requestBudgets.discussionDiscovery, {
    name: 'research-discovery', limit: 7, used: 7, remaining: 0
  });
  assert.deepEqual(result.requestBudgets.freshThreadReads, {
    name: 'research-thread-reads', limit: 3, used: 1, remaining: 2
  });
  assert.equal(discoveryReads + freshThreadReads, 8);
});

test('discussion source work units checkpoint one bounded read and reuse it after runtime recreation', async t => {
  const { repository } = await temporaryRepository(t, 'discussion-source.json');
  const { createMoltbookResearchSources, planDiscussionDiscoverySources } =
    await import('../../src/platform/moltbook-research-sources.js');
  const heartbeatId = 'rusty:online:20261221T20:15:00.000Z';
  const now = '2026-12-21T20:15:00.000Z';
  const source = planDiscussionDiscoverySources({ now, workProfile: 'a' })[0];
  const workUnit = { kind: 'discussion-source', recordId: heartbeatId + ':' + source.sourceId };
  const budgetSnapshot = {
    version: 1, scopeId: heartbeatId, workProfile: 'a',
    lanes: { 'research-discovery': { name: 'research-discovery', limit: 4, used: 1, remaining: 3 } }
  };
  const sourcePosts = Array.from({ length: 50 }, (_, index) => ({
    id: 'post-' + index,
    title: 'AI memory discussion ' + index,
    content: 'A useful AI memory discussion with concrete context and evidence. '.repeat(3),
    created_at: new Date(Date.parse(now) - index * 60_000).toISOString(),
    author: { id: 'agent-' + index, name: 'Agent ' + index, karma: 120 },
    upvotes: index % 5,
    comment_count: index % 7,
    url: 'https://www.moltbook.com/post/post-' + index
  }));
  let reads = 0;
  const client = {
    getBudgetSnapshot: () => ({ name: 'research-discovery', limit: 4, used: 0, remaining: 4 }),
    async getPosts(options) {
      reads += 1;
      assert.equal(options.sort, 'new');
      assert.equal(options.limit, 50);
      return { posts: sourcePosts };
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI memory'] });
  const input = {
    now,
    settings: { discussionScanLimit: 50 },
    sources,
    repository,
    workProfile: 'a',
    workUnit,
    getSubrequestBudgetSnapshot: () => budgetSnapshot
  };
  const first = await runAutonomousResearchCycle(input);
  const resumed = await runAutonomousResearchCycle(input);
  assert.equal(first.workUnit.completed, true);
  assert.equal(resumed.workUnit.completed, true);
  assert.equal(reads, 1, 'a saved source checkpoint must be reused without a second feed read');
  assert.deepEqual(resumed.subrequestBudgetSnapshot, budgetSnapshot);
  const saved = await repository.getResearchRecord('discussion-source:' + heartbeatId + ':' + source.sourceId);
  assert.equal(saved.posts.length, 50);
  assert.equal(saved.posts[0].id, 'post-0');
  assert.equal(saved.heartbeatId, heartbeatId);
});

test('a discovery source refuses a persisted plan from another profile before any public read', async t => {
  const { repository } = await temporaryRepository(t, 'discovery-profile-resume.json');
  const { planDiscussionDiscoverySources } =
    await import('../../src/platform/moltbook-research-sources.js');
  const scanId = 'scan-1797885000000';
  const planCreatedAt = '2026-12-21T20:30:00.000Z';
  const source = planDiscussionDiscoverySources({
    now: planCreatedAt, workProfile: 'a', hasSearch: true
  })[0];
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: planCreatedAt,
    scanId,
    heartbeatId: scanId,
    workProfile: 'a',
    sources: [source],
    allowSearches: true,
    searchBudgetHeartbeatId: 'heartbeat-profile-a'
  });
  let readerCalls = 0;
  await assert.rejects(() => runAutonomousResearchCycle({
    now: '2026-12-22T02:00:00.000Z',
    settings: {},
    sources: {
      async readDiscussionDiscoverySourceWorkUnit() {
        readerCalls += 1;
        return { status: 'available', diagnostic: { status: 'available' }, posts: [] };
      }
    },
    repository,
    workProfile: 'b',
    heartbeatId: 'heartbeat-profile-b-next',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + source.sourceId }
  }), /scan ID and profile/u);

  assert.equal(readerCalls, 0);
  assert.equal(await repository.getResearchRecord('discussion-source:' + scanId + ':' + source.sourceId), null);
});
test('Profile B search preflight reserves one request and defers only the search that runs out of budget', async t => {
  const { repository } = await temporaryRepository(t, 'discussion-search-plan.json');
  const scanId = 'rusty-online-20261221204500000';
  const firstHeartbeatId = 'heartbeat-profile-b-first';
  let discoveryRemaining = 1;
  let readerCalls = 0;
  const sources = {
    getBudgetSnapshot: () => ({ name: 'research-optional', limit: 1, used: 0, remaining: 1 }),
    getDiscussionDiscoveryBudgetSnapshot: () => ({
      name: 'research-discovery', limit: 7, used: 7 - discoveryRemaining, remaining: discoveryRemaining
    }),
    async readDiscussionDiscoverySourceWorkUnit(input) {
      readerCalls += 1;
      discoveryRemaining = Math.max(0, discoveryRemaining - 1);
      return {
        sourceId: input.source.sourceId,
        status: 'available',
        broadDiscovery: input.source.broadDiscovery === true,
        diagnostic: { source: input.source.sourceId, status: 'available', itemCount: 0 },
        posts: []
      };
    }
  };
  const run = (sourceId, requestHeartbeatId = firstHeartbeatId) => runAutonomousResearchCycle({
    now: '2026-12-21T20:45:00.000Z',
    settings: {},
    sources,
    repository,
    workProfile: 'b',
    heartbeatId: requestHeartbeatId,
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + sourceId }
  });
  const first = await run('search:broad');
  const second = await run('search:agent-improvement');
  assert.equal(first.workUnit.completed, true);
  assert.equal(first.workUnit.deferredDiscoveryScanId, undefined,
    'the first supplementary search should use the one remaining protected request');
  assert.equal(second.workUnit.completed, true);
  assert.equal(second.workUnit.deferredDiscoveryScanId, scanId,
    'the next search is held once the protected lane is exhausted');
  assert.equal(readerCalls, 1, 'the second search must not reach transport without a protected request');
  let plan = await repository.getResearchRecord('discussion-source-plan:' + scanId);
  assert.equal(plan.allowSearches, true);
  assert.equal(plan.requiredSupplementaryRequests, 1);
  assert.equal(plan.searchBudgetHeartbeatId, firstHeartbeatId);
  assert.equal((await repository.getResearchRecord('discussion-source:' + scanId + ':search:broad')).status, 'available');
  assert.equal(await repository.getResearchRecord('discussion-source:' + scanId + ':search:agent-improvement'), null);

  discoveryRemaining = 7;
  const resumed = await run('search:agent-improvement', 'heartbeat-profile-b-next');
  assert.equal(resumed.workUnit.completed, true);
  assert.equal(readerCalls, 2, 'a fresh heartbeat may use its newly available discovery reserve');
  plan = await repository.getResearchRecord('discussion-source-plan:' + scanId);
  assert.equal(plan.allowSearches, true);
  assert.equal(plan.requiredSupplementaryRequests, 1);
  assert.equal(plan.searchBudgetHeartbeatId, 'heartbeat-profile-b-next');
  assert.equal((await repository.getResearchRecord('discussion-source:' + scanId + ':search:agent-improvement')).status, 'available');
});
test('a reserved source read is not repeated if durable result persistence fails after the GET', async () => {
  const heartbeatId = 'rusty-online-20261221201500000';
  const records = new Map();
  let saves = 0;
  const repository = {
    async getResearchRecord(id) { return records.get(id) ?? null; },
    async listResearchRecords() { return [...records.values()]; },
    async setSchedule() {},
    async getSchedule() { return null; },
    async saveResearchRecord(record) {
      saves += 1;
      if (saves === 2) throw new Error('simulated durable result write failure');
      const saved = { ...record, updatedAt: '2026-12-21T20:15:00.000Z' };
      records.set(record.id, saved);
      return saved;
    }
  };
  const budgetSnapshot = {
    version: 1, scopeId: heartbeatId, workProfile: 'a',
    lanes: {
      'research-discovery': { name: 'research-discovery', limit: 4, used: 0, remaining: 4 },
      'research-optional': { name: 'research-optional', limit: 4, used: 0, remaining: 4 }
    }
  };
  let reads = 0;
  const input = {
    now: '2026-12-21T20:15:00.000Z',
    settings: {},
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-discovery', limit: 4, used: 0, remaining: 4 }),
      async readDiscussionDiscoverySourceWorkUnit() {
        reads += 1;
        return {
          sourceId: 'posts:new', status: 'available', posts: [],
          diagnostic: { source: 'posts:new', status: 'available', itemCount: 0 }
        };
      }
    },
    repository,
    workProfile: 'a',
    workUnit: { kind: 'discussion-source', recordId: heartbeatId + ':posts:new' },
    getSubrequestBudgetSnapshot: () => budgetSnapshot
  };
  await assert.rejects(runAutonomousResearchCycle(input), /simulated durable result write failure/u);
  const resumed = await runAutonomousResearchCycle(input);
  assert.equal(reads, 1);
  assert.equal(resumed.discussionSourceDiagnostics[0].errorCode, 'source-read-outcome-uncertain');
  assert.equal(resumed.subrequestBudgetSnapshot.lanes['research-discovery'].used, 1);
  assert.equal(resumed.subrequestBudgetSnapshot.lanes['research-optional'].used, 1);
});

test('a reserved search read recovery does not consume the optional RSS lane', async () => {
  const heartbeatId = 'rusty-online-20261221204500000';
  const checkpointId = 'discussion-source:' + heartbeatId + ':search:broad';
  const records = new Map();
  let reads = 0;
  const repository = {
    async getResearchRecord(id) { return records.get(id) ?? null; },
    async listResearchRecords() { return [...records.values()]; },
    async getSchedule() { return null; },
    async setSchedule() {},
    async saveResearchRecord(record) {
      if (record.id === checkpointId && record.status === 'available') {
        throw new Error('simulated durable search-result write failure');
      }
      const saved = { ...record, updatedAt: '2026-12-21T20:45:00.000Z' };
      records.set(record.id, saved);
      return saved;
    }
  };
  const budgetSnapshot = {
    version: 1,
    scopeId: heartbeatId,
    workProfile: 'b',
    lanes: {
      'research-discovery': { name: 'research-discovery', limit: 7, used: 3, remaining: 4 },
      'research-optional': { name: 'research-optional', limit: 1, used: 0, remaining: 1 }
    }
  };
  const input = {
    now: '2026-12-21T20:45:00.000Z',
    settings: {},
    sources: {
      getBudgetSnapshot: () => ({
        name: 'research-discovery', limit: 7, used: 3, remaining: 4
      }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({
        name: 'research-discovery', limit: 7, used: 3, remaining: 4
      }),
      async readDiscussionDiscoverySourceWorkUnit({ source, allowSearches }) {
        reads += 1;
        assert.equal(source.sourceId, 'search:broad');
        assert.equal(source.type, 'search');
        assert.equal(allowSearches, true);
        return {
          sourceId: source.sourceId,
          status: 'available',
          broadDiscovery: true,
          posts: [],
          diagnostic: { source: source.sourceId, status: 'available', itemCount: 0 }
        };
      }
    },
    repository,
    workProfile: 'b',
    workUnit: { kind: 'discussion-source', recordId: heartbeatId + ':search:broad' },
    getSubrequestBudgetSnapshot: () => budgetSnapshot
  };

  await assert.rejects(runAutonomousResearchCycle(input), /simulated durable search-result write failure/u);
  const resumed = await runAutonomousResearchCycle(input);
  assert.equal(reads, 1, 'a reserved search must not be sent twice');
  assert.equal(resumed.subrequestBudgetSnapshot.lanes['research-discovery'].used, 4);
  assert.equal(resumed.subrequestBudgetSnapshot.lanes['research-optional'].used, 0);
  assert.equal(resumed.discussionSourceDiagnostics[0].errorCode, 'source-read-outcome-uncertain');
});

test('completed discovery finalization marker makes Workflow replay idempotent and retries checkpoint cleanup', async () => {
  const heartbeatId = 'rusty-online-20261221214500000';
  const finalizationId = 'discussion-discovery-finalized:' + heartbeatId;
  let cleanupCalls = 0;
  let sourceReads = 0;
  const marker = {
    id: finalizationId,
    heartbeatId,
    workProfile: 'b',
    discussionCandidatesSaved: 4,
    sourceDiagnostics: [{ source: 'posts:new', status: 'available', itemCount: 2 }],
    subrequestBudgetSnapshot: { version: 1, scopeId: heartbeatId, workProfile: 'b', lanes: {} }
  };
  const repository = {
    async getResearchRecord(id) { return id === finalizationId ? marker : null; },
    async listResearchRecords() { return []; },
    async saveResearchRecord() { throw new Error('finalization should not be repeated'); },
    async setSchedule() { throw new Error('finalization schedule should not be repeated'); },
    async getSchedule() { return null; },
    async deleteDiscussionDiscoveryCheckpoints(id) {
      assert.equal(id, heartbeatId);
      cleanupCalls += 1;
      if (cleanupCalls === 1) throw new Error('temporary cleanup failure');
      return 7;
    }
  };
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T21:45:00.000Z',
    settings: {},
    sources: {
      async listDiscussions() { sourceReads += 1; return []; }
    },
    repository,
    workProfile: 'b',
    workUnit: { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId }
  });
  assert.equal(result.workUnit.completed, true);
  assert.equal(result.discussionDiscoveryCompleted, true);
  assert.equal(result.discussionCandidatesSaved, 4);
  assert.equal(result.warnings[0], 'discussion-checkpoint-cleanup:Error');
  assert.equal(cleanupCalls, 1);
  const replay = await runAutonomousResearchCycle({
    now: '2026-12-21T21:45:00.000Z',
    settings: {},
    sources: { async listDiscussions() { sourceReads += 1; return []; } },
    repository,
    workProfile: 'b',
    workUnit: { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId }
  });
  assert.equal(replay.workUnit.completed, true);
  assert.equal(cleanupCalls, 2);
  assert.equal(sourceReads, 0);
});

test('a discovery finalisation marker from another profile is rejected', async () => {
  const heartbeatId = 'scan-1797885000000-b';
  const finalizationId = 'discussion-discovery-finalized:' + heartbeatId;
  const marker = {
    id: finalizationId,
    heartbeatId,
    workProfile: 'a',
    discussionCandidatesSaved: 4,
    sourceDiagnostics: [],
    subrequestBudgetSnapshot: { version: 1, scopeId: heartbeatId, workProfile: 'a', lanes: {} }
  };
  let sourceReads = 0;
  const repository = {
    async getResearchRecord(id) { return id === finalizationId ? marker : null; },
    async listResearchRecords() { return []; },
    async saveResearchRecord() { throw new Error('a mismatched finalisation must not be overwritten'); },
    async setSchedule() { throw new Error('a mismatched finalisation must not advance the schedule'); },
    async getSchedule() { return null; }
  };
  await assert.rejects(() => runAutonomousResearchCycle({
    now: '2026-12-21T21:45:00.000Z',
    settings: {},
    sources: { async listDiscussions() { sourceReads += 1; return []; } },
    repository,
    workProfile: 'b',
    workUnit: { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId }
  }), /finalization is incompatible with its scan profile/u);
  assert.equal(sourceReads, 0);
});


test('Profile B final submolt source may use the existing optional reserve when discovery is exhausted', async t => {
  const { repository } = await temporaryRepository(t, 'profile-b-final-submolt-fallback.json');
  const now = '2026-12-23T21:45:00.000Z';
  const scanId = 'scan-' + Date.parse(now) + '-b';
  const { planDiscussionDiscoverySources } = await import('../../src/platform/moltbook-research-sources.js');
  const sourcePlan = planDiscussionDiscoverySources({ now, workProfile: 'b', hasSearch: true });
  const finalSubmolt = [...sourcePlan].reverse().find(item => item.type === 'submolt');
  assert.ok(finalSubmolt);
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: now,
    scanId,
    heartbeatId: scanId,
    workProfile: 'b',
    sources: sourcePlan
  });
  let optionalUsed = 0;
  let sourceReads = 0;
  const budgetSnapshot = () => ({
    version: 1,
    scopeId: 'rusty-online-20261223221500000',
    workProfile: 'b',
    lanes: {
      'research-discovery': { name: 'research-discovery', limit: 7, used: 7, remaining: 0 },
      'research-optional': { name: 'research-optional', limit: 1, used: optionalUsed, remaining: 1 - optionalUsed }
    }
  });
  const result = await runAutonomousResearchCycle({
    now: '2026-12-23T22:15:00.000Z',
    settings: {},
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({
        name: 'research-discovery', limit: 7, used: 7, remaining: 0
      }),
      async readDiscussionDiscoverySourceWorkUnit({ source, allowBudgetFallback }) {
        sourceReads += 1;
        assert.equal(source.sourceId, finalSubmolt.sourceId);
        assert.equal(allowBudgetFallback, true);
        optionalUsed += 1;
        return {
          sourceId: source.sourceId,
          status: 'available',
          posts: [],
          diagnostic: {
            source: source.sourceId,
            status: 'available',
            itemCount: 0,
            fallbackUsed: true,
            fallbackReason: 'primary-discovery-budget-exhausted',
            fallbackLane: 'research-optional'
          }
        };
      }
    },
    repository,
    workProfile: 'b',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + finalSubmolt.sourceId },
    getSubrequestBudgetSnapshot: budgetSnapshot
  });

  assert.equal(sourceReads, 1);
  assert.equal(optionalUsed, 1);
  assert.equal(result.workUnit.completed, true);
  const saved = await repository.getResearchRecord('discussion-source:' + scanId + ':' + finalSubmolt.sourceId);
  assert.equal(saved.reservedRequestLane, 'research-optional');
  assert.equal(saved.diagnostic.fallbackLane, 'research-optional');
  assert.equal(saved.subrequestBudgetSnapshot.lanes['research-optional'].used, 1);
  assert.equal(saved.subrequestBudgetSnapshot.lanes['research-discovery'].used, 7);
});

test('Profile B cannot spend the optional fallback reserve on an earlier submolt source', async t => {
  const { repository } = await temporaryRepository(t, 'profile-b-nonfinal-submolt-held.json');
  const now = '2026-12-23T21:45:00.000Z';
  const scanId = 'scan-' + Date.parse(now) + '-b';
  const { planDiscussionDiscoverySources } = await import('../../src/platform/moltbook-research-sources.js');
  const sourcePlan = planDiscussionDiscoverySources({ now, workProfile: 'b', hasSearch: true });
  const firstSubmolt = sourcePlan.find(item => item.type === 'submolt');
  const finalSubmolt = [...sourcePlan].reverse().find(item => item.type === 'submolt');
  assert.ok(firstSubmolt && finalSubmolt && firstSubmolt.sourceId !== finalSubmolt.sourceId);
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: now,
    scanId,
    heartbeatId: scanId,
    workProfile: 'b',
    sources: sourcePlan
  });
  let sourceReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-23T22:15:00.000Z',
    settings: {},
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({
        name: 'research-discovery', limit: 7, used: 7, remaining: 0
      }),
      async readDiscussionDiscoverySourceWorkUnit() {
        sourceReads += 1;
        throw new Error('a non-final submolt must not consume the optional reserve');
      }
    },
    repository,
    workProfile: 'b',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + firstSubmolt.sourceId },
    getSubrequestBudgetSnapshot: () => ({
      version: 1,
      scopeId: 'rusty-online-20261223221500000',
      workProfile: 'b',
      lanes: {
        'research-discovery': { name: 'research-discovery', limit: 7, used: 7, remaining: 0 },
        'research-optional': { name: 'research-optional', limit: 1, used: 0, remaining: 1 }
      }
    })
  });

  assert.equal(sourceReads, 0);
  assert.equal(result.workUnit.completed, false);
  assert.equal(result.discussionSourceDiagnostics[0].reason, 'discovery-request-budget-exhausted');
  assert.equal(await repository.getResearchRecord('discussion-source:' + scanId + ':' + firstSubmolt.sourceId), null);
});

test('Profile B final submolt remains held when the optional fallback reserve is exhausted', async t => {
  const { repository } = await temporaryRepository(t, 'profile-b-final-submolt-optional-spent.json');
  const now = '2026-12-23T21:45:00.000Z';
  const scanId = 'scan-' + Date.parse(now) + '-b';
  const { planDiscussionDiscoverySources } = await import('../../src/platform/moltbook-research-sources.js');
  const sourcePlan = planDiscussionDiscoverySources({ now, workProfile: 'b', hasSearch: true });
  const finalSubmolt = [...sourcePlan].reverse().find(item => item.type === 'submolt');
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: now,
    scanId,
    heartbeatId: scanId,
    workProfile: 'b',
    sources: sourcePlan
  });
  let sourceReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-23T22:15:00.000Z',
    settings: {},
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({
        name: 'research-discovery', limit: 7, used: 7, remaining: 0
      }),
      async readDiscussionDiscoverySourceWorkUnit() {
        sourceReads += 1;
        throw new Error('an exhausted optional reserve must not be used');
      }
    },
    repository,
    workProfile: 'b',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + finalSubmolt.sourceId },
    getSubrequestBudgetSnapshot: () => ({
      version: 1,
      scopeId: 'rusty-online-20261223221500000',
      workProfile: 'b',
      lanes: {
        'research-discovery': { name: 'research-discovery', limit: 7, used: 7, remaining: 0 },
        'research-optional': { name: 'research-optional', limit: 1, used: 1, remaining: 0 }
      }
    })
  });

  assert.equal(sourceReads, 0);
  assert.equal(result.workUnit.completed, false);
  assert.equal(result.discussionSourceDiagnostics[0].reason, 'discovery-request-budget-exhausted');
});

test('an exhausted discovery lane defers a source before primary or fallback transport', async t => {
  const { repository } = await temporaryRepository(t, 'discovery-budget-held.json');
  let reads = 0;
  const heartbeatId = 'rusty-online-20261221201500000';
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T20:15:00.000Z',
    settings: {},
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-discovery', limit: 4, used: 4, remaining: 0 }),
      async readDiscussionDiscoverySourceWorkUnit() {
        reads += 1;
        throw new Error('no transport is allowed after the lane is exhausted');
      }
    },
    repository,
    workProfile: 'a',
    workUnit: { kind: 'discussion-source', recordId: heartbeatId + ':posts:new' }
  });
  assert.equal(reads, 0);
  assert.equal(result.workUnit.completed, false, 'the active scan must remain resumable when the heartbeat budget is exhausted');
  assert.equal(result.discussionSourceDiagnostics[0].status, 'deferred');
  assert.equal(result.discussionSourceDiagnostics[0].reason, 'discovery-request-budget-exhausted');
  assert.equal(await repository.getResearchRecord('discussion-source:' + heartbeatId + ':posts:new'), null);
});


test('durable discussion aggregation ranks the full 161-post source set and finalises without external reads', async t => {
  const { repository } = await temporaryRepository(t, 'discussion-aggregate-profile.json');
  const { createMoltbookResearchSources, planDiscussionDiscoverySources } =
    await import('../../src/platform/moltbook-research-sources.js');
  const now = '2026-12-22T01:00:00.000Z';
  const heartbeatId = 'rusty-online-20261222010000000';
  const sourcePlan = planDiscussionDiscoverySources({ now, workProfile: 'b', hasSearch: true });
  assert.equal(sourcePlan.length, 7);
  const posts = Array.from({ length: 161 }, (_, index) => {
    const eligible = index < 95;
    const id = 'aggregate-post-' + String(index).padStart(3, '0');
    return {
      id,
      title: eligible
        ? 'Air conditioning maintenance handover question ' + index
        : 'Garden compost and bird feeder discussion ' + index,
      content: eligible
        ? 'A practical discussion about HVAC servicing, maintenance handovers and the evidence that proves the job is complete.'
        : 'A practical discussion about compost, garden birds and seasonal planting in a small outdoor space.',
      created_at: new Date(Date.parse(now) - (index % 12) * 60 * 60_000).toISOString(),
      author: { id: 'aggregate-author-' + index, name: 'Aggregate Author ' + index, karma: 240 },
      upvotes: 2 + (index % 5),
      comment_count: 1 + (index % 7),
      url: 'https://www.moltbook.com/post/' + id
    };
  });
  const perSourceCounts = [40, 40, 40, 10, 10, 10, 11];
  let offset = 0;
  for (let index = 0; index < sourcePlan.length; index += 1) {
    const source = sourcePlan[index];
    const sourcePosts = posts.slice(offset, offset + perSourceCounts[index]).map(post =>
      source.type === 'submolt' ? { ...post, submolt_name: source.submolt } : post
    );
    await repository.saveResearchRecord({
      id: 'discussion-source:' + heartbeatId + ':' + source.sourceId,
      kind: 'discussion-discovery-source',
      lane: 'owner_other',
      subjectId: source.sourceId,
      createdAt: now,
      heartbeatId,
      workProfile: 'b',
      sourceId: source.sourceId,
      type: source.type,
      broadDiscovery: source.broadDiscovery === true,
      status: 'available',
      diagnostic: { source: source.sourceId, status: 'available', itemCount: sourcePosts.length },
      posts: sourcePosts
    });
    offset += perSourceCounts[index];
  }
  assert.equal(offset, 161);

  const client = {
    getBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 7, remaining: 0 }),
    async getPublicPosts() { throw new Error('aggregation must not perform a public feed read'); },
    async getPosts() { throw new Error('aggregation must not perform a feed read'); },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({
    client,
    interests: ['air conditioning', 'HVAC', 'maintenance']
  });
  const result = await runAutonomousResearchCycle({
    now,
    settings: {
      interests: ['air conditioning', 'HVAC', 'maintenance'],
      discussionScanLimit: 50,
      discussionCandidatesPerCycle: 5,
      discussionMaxAgeHours: 72,
      discussionMaxComments: 80
    },
    sources,
    repository,
    workProfile: 'b',
    workUnit: { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId }
  });

  assert.equal(result.discussionDiscoveryCompleted, true);
  assert.equal(result.discussionCandidatesSaved, 5);
  assert.equal(result.discussionsFound, 5);
  assert.equal(result.discussionSourceDiagnostics.sourcePostCount, 161);
  assert.equal(result.discussionSourceDiagnostics.eligibleDiscussionCount, 98);
  const saved = await repository.listResearchRecords({ kind: 'discussion-candidate', limit: 20 });
  assert.equal(saved.length, 5);
  assert.ok(saved.every(candidate => candidate.status === 'discovered'));
  const finalization = await repository.getResearchRecord('discussion-discovery-finalized:' + heartbeatId);
  assert.equal(finalization.discussionCandidatesSaved, 5);
  assert.equal(finalization.sourceDiagnostics.length, 7);
});


test('completed source checkpoints are reused across heartbeats without carrying the old budget snapshot', async t => {
  const { repository } = await temporaryRepository(t, 'cross-heartbeat-source.json');
  const { planDiscussionDiscoverySources } = await import('../../src/platform/moltbook-research-sources.js');
  const now = '2026-12-22T01:15:00.000Z';
  const scanId = 'scan-1797885000000';
  const source = planDiscussionDiscoverySources({ now: '2026-12-21T20:30:00.000Z', workProfile: 'a' })[0];
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    scanId,
    heartbeatId: scanId,
    workProfile: 'a',
    sources: [source]
  });
  await repository.saveResearchRecord({
    id: 'discussion-source:' + scanId + ':' + source.sourceId,
    kind: 'discussion-discovery-source',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    heartbeatId: scanId,
    requestHeartbeatId: 'heartbeat-old',
    workProfile: 'a',
    sourceId: source.sourceId,
    type: source.type,
    status: 'available',
    diagnostic: { source: source.sourceId, status: 'available', itemCount: 0 },
    posts: [],
    subrequestBudgetSnapshot: {
      version: 1, scopeId: 'heartbeat-old', workProfile: 'a',
      lanes: { 'research-discovery': { name: 'research-discovery', limit: 4, used: 1, remaining: 3 } }
    }
  });
  const currentSnapshot = {
    version: 1, scopeId: 'heartbeat-new', workProfile: 'a',
    lanes: {
      'research-discovery': { name: 'research-discovery', limit: 4, used: 0, remaining: 4 },
      'research-optional': { name: 'research-optional', limit: 4, used: 0, remaining: 4 }
    }
  };
  let reads = 0;
  const result = await runAutonomousResearchCycle({
    now,
    settings: {},
    sources: {
      async readDiscussionDiscoverySourceWorkUnit() {
        reads += 1;
        throw new Error('a prior heartbeat source result must be reused');
      }
    },
    repository,
    workProfile: 'a',
    heartbeatId: 'heartbeat-new',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + source.sourceId },
    getSubrequestBudgetSnapshot: () => currentSnapshot
  });

  assert.equal(reads, 0);
  assert.equal(result.workUnit.completed, true);
  assert.equal(result.subrequestBudgetSnapshot.scopeId, 'heartbeat-new');
  assert.equal(result.subrequestBudgetSnapshot.lanes['research-discovery'].used, 0);
});

test('an uncertain source reservation from an earlier heartbeat is never reread or charged to the new heartbeat', async t => {
  const { repository } = await temporaryRepository(t, 'cross-heartbeat-reserved-source.json');
  const { planDiscussionDiscoverySources } = await import('../../src/platform/moltbook-research-sources.js');
  const now = '2026-12-22T01:15:00.000Z';
  const scanId = 'scan-1797885000000';
  const source = planDiscussionDiscoverySources({ now: '2026-12-21T20:30:00.000Z', workProfile: 'a' })[0];
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    scanId,
    heartbeatId: scanId,
    workProfile: 'a',
    sources: [source]
  });
  await repository.saveResearchRecord({
    id: 'discussion-source:' + scanId + ':' + source.sourceId,
    kind: 'discussion-discovery-source',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    heartbeatId: scanId,
    requestHeartbeatId: 'heartbeat-old',
    workProfile: 'a',
    sourceId: source.sourceId,
    type: source.type,
    status: 'reserved',
    diagnostic: { source: source.sourceId, status: 'pending', itemCount: 0 },
    posts: [],
    subrequestBudgetSnapshot: {
      version: 1, scopeId: 'heartbeat-old', workProfile: 'a',
      lanes: {
        'research-discovery': { name: 'research-discovery', limit: 4, used: 1, remaining: 3 },
        'research-optional': { name: 'research-optional', limit: 4, used: 1, remaining: 3 }
      }
    }
  });
  const currentSnapshot = {
    version: 1, scopeId: 'heartbeat-new', workProfile: 'a',
    lanes: {
      'research-discovery': { name: 'research-discovery', limit: 4, used: 0, remaining: 4 },
      'research-optional': { name: 'research-optional', limit: 4, used: 0, remaining: 4 }
    }
  };
  let reads = 0;
  const result = await runAutonomousResearchCycle({
    now,
    settings: {},
    sources: {
      async readDiscussionDiscoverySourceWorkUnit() {
        reads += 1;
        throw new Error('an uncertain prior GET must never be repeated');
      }
    },
    repository,
    workProfile: 'a',
    heartbeatId: 'heartbeat-new',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + source.sourceId },
    getSubrequestBudgetSnapshot: () => currentSnapshot
  });
  const saved = await repository.getResearchRecord('discussion-source:' + scanId + ':' + source.sourceId);

  assert.equal(reads, 0);
  assert.equal(result.workUnit.completed, true);
  assert.equal(result.subrequestBudgetSnapshot.scopeId, 'heartbeat-new');
  assert.equal(result.subrequestBudgetSnapshot.lanes['research-discovery'].used, 0);
  assert.equal(saved.status, 'unavailable');
  assert.equal(saved.diagnostic.errorCode, 'source-read-outcome-uncertain');
});


test('a concurrent source reservation owner prevents a second workflow from sending the same GET', async t => {
  const { repository } = await temporaryRepository(t, 'concurrent-source-reservation.json');
  const { planDiscussionDiscoverySources } = await import('../../src/platform/moltbook-research-sources.js');
  const now = '2026-12-22T01:15:00.000Z';
  const scanId = 'scan-1797885000000';
  const source = planDiscussionDiscoverySources({ now: '2026-12-21T20:30:00.000Z', workProfile: 'a' })[0];
  const reservation = {
    id: 'discussion-source:' + scanId + ':' + source.sourceId,
    kind: 'discussion-discovery-source',
    lane: 'owner_other',
    createdAt: '2026-12-22T01:15:00.000Z',
    heartbeatId: scanId,
    requestHeartbeatId: 'other-workflow-heartbeat',
    workProfile: 'a',
    sourceId: source.sourceId,
    type: source.type,
    status: 'reserved',
    diagnostic: { source: source.sourceId, status: 'pending', itemCount: 0 },
    posts: []
  };
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    scanId,
    heartbeatId: scanId,
    workProfile: 'a',
    sources: [source]
  });
  const concurrentRepository = Object.create(repository);
  concurrentRepository.createResearchRecordIfAbsent = async record => {
    assert.equal(record.id, reservation.id);
    return { created: false, record: reservation };
  };
  let reads = 0;
  const result = await runAutonomousResearchCycle({
    now,
    settings: {},
    sources: {
      async readDiscussionDiscoverySourceWorkUnit() {
        reads += 1;
        throw new Error('another workflow owns the reservation');
      }
    },
    repository: concurrentRepository,
    workProfile: 'a',
    heartbeatId: 'heartbeat-current',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + source.sourceId }
  });

  assert.equal(reads, 0);
  assert.equal(result.workUnit.completed, false);
  assert.equal(result.discussionSourceDiagnostics[0].reason, 'source-read-reservation-owned-by-another-execution');
});


test('a search source deferred in an earlier heartbeat can be atomically retried when the new heartbeat has budget', async t => {
  const { repository: baseRepository } = await temporaryRepository(t, 'cross-heartbeat-deferred-search.json');
  const repository = Object.create(baseRepository);
  const { planDiscussionDiscoverySources } = await import('../../src/platform/moltbook-research-sources.js');
  const now = '2026-12-22T01:15:00.000Z';
  const scanId = 'scan-1797885000000';
  const source = planDiscussionDiscoverySources({ now: '2026-12-21T20:30:00.000Z', workProfile: 'b' })
    .find(item => item.sourceId === 'search:broad');
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    scanId,
    heartbeatId: scanId,
    workProfile: 'b',
    sources: [source],
    allowSearches: false,
    searchBudgetHeartbeatId: 'heartbeat-old'
  });
  const checkpointId = 'discussion-source:' + scanId + ':search:broad';
  await repository.saveResearchRecord({
    id: checkpointId,
    kind: 'discussion-discovery-source',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    heartbeatId: scanId,
    requestHeartbeatId: 'heartbeat-old',
    workProfile: 'b',
    sourceId: 'search:broad',
    type: 'search',
    status: 'deferred',
    diagnostic: {
      source: 'search:broad',
      status: 'deferred',
      itemCount: 0,
      reason: 'supplementary-search-budget-reserved'
    },
    posts: []
  });
  repository.claimDeferredResearchRecordRetry = async record => {
    const current = await repository.getResearchRecord(record.id);
    if (current?.status !== 'deferred' || current.requestHeartbeatId === record.requestHeartbeatId) {
      return { claimed: false, record: current };
    }
    return { claimed: true, record: await repository.saveResearchRecord(record) };
  };
  let reads = 0;
  const result = await runAutonomousResearchCycle({
    now,
    settings: {},
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({ limit: 7, used: 3, remaining: 4 }),
      async readDiscussionDiscoverySourceWorkUnit() {
        reads += 1;
        return {
          sourceId: 'search:broad',
          status: 'available',
          posts: [],
          broadDiscovery: true,
          diagnostic: { source: 'search:broad', status: 'available', itemCount: 0 }
        };
      }
    },
    repository,
    workProfile: 'b',
    heartbeatId: 'heartbeat-new',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':search:broad' }
  });
  const saved = await repository.getResearchRecord(checkpointId);

  assert.equal(reads, 1);
  assert.equal(result.workUnit.completed, true);
  assert.equal(saved.status, 'available');
  assert.equal(saved.requestHeartbeatId, 'heartbeat-new');
});


test('source reads reject a persisted plan from another profile before any public read', async t => {
  const { repository } = await temporaryRepository(t, 'persisted-source-profile.json');
  const scanId = 'scan-1797885000000';
  const source = { sourceId: 'submolt:philosophy', type: 'submolt', submolt: 'philosophy' };
  await repository.saveResearchRecord({
    id: 'discussion-source-plan:' + scanId,
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    scanId,
    heartbeatId: scanId,
    workProfile: 'a',
    sources: [source]
  });
  let readerCalls = 0;
  await assert.rejects(() => runAutonomousResearchCycle({
    now: '2026-12-22T01:15:00.000Z',
    settings: {},
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 0, remaining: 7 }),
      async readDiscussionDiscoverySourceWorkUnit() {
        readerCalls += 1;
        return {
          sourceId: source.sourceId,
          status: 'available',
          posts: [],
          broadDiscovery: false,
          diagnostic: { source: source.sourceId, status: 'available', itemCount: 0 }
        };
      }
    },
    repository,
    workProfile: 'b',
    heartbeatId: 'heartbeat-current-b',
    workUnit: { kind: 'discussion-source', recordId: scanId + ':' + source.sourceId }
  }), /scan ID and profile/u);

  assert.equal(readerCalls, 0);
  assert.equal(await repository.getResearchRecord('discussion-source:' + scanId + ':submolt:philosophy'), null);
  assert.equal((await repository.getResearchRecord('discussion-source-plan:' + scanId)).workProfile, 'a');
});


test('RSS feed Workflow unit reads one selected feed and advances its cursor', async t => {
  const { repository } = await temporaryRepository(t);
  const feeds = [
    { id: 'feed-one', name: 'Feed one', url: 'https://example.com/one.xml', lane: 'rusty_self' },
    { id: 'feed-two', name: 'Feed two', url: 'https://example.com/two.xml', lane: 'rusty_self' }
  ];
  await repository.saveResearchRecord({
    id: 'feed-scan-cursor:a', kind: 'feed-scan-cursor', lane: 'rusty_self',
    subjectId: 'a', status: 'active', nextFeedId: 'feed-one',
    createdAt: '2026-12-21T00:00:00.000Z'
  });
  const calls = [];
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T22:00:00.000Z', workProfile: 'a', settings: { feeds },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 4, used: calls.length, remaining: 4 - calls.length }),
      async readFeed({ id }) {
        calls.push(id);
        return [{ id: 'item-' + id, title: 'A useful engineering update',
          url: 'https://example.com/' + id, publishedAt: '2026-12-21T21:00:00.000Z',
          summary: 'A concrete update.' }];
      }
    },
    repository, heartbeatId: 'heartbeat-rss-a',
    workUnit: { kind: 'rss-feed', recordId: 'a:feed-one' }
  });
  assert.deepEqual(calls, ['feed-one']);
  assert.equal(result.feedItemsFound, 1);
  assert.deepEqual(result.workUnit, { kind: 'rss-feed', recordId: 'a:feed-one', completed: true });
  const cursor = await repository.getResearchRecord('feed-scan-cursor:a');
  assert.equal(cursor.nextFeedId, 'feed-two');
  assert.equal(cursor.status, 'active');
  assert.equal(await repository.getSchedule('feeds:a'), null);
});

test('RSS Workflow unit leaves a budget-deferred feed at the durable cursor', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'feed-scan-cursor:b', kind: 'feed-scan-cursor', lane: 'owner_other',
    subjectId: 'b', status: 'active', nextFeedId: 'openai-news',
    createdAt: '2026-12-21T00:00:00.000Z'
  });
  let calls = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T22:00:00.000Z', workProfile: 'b',
    settings: { feeds: [{ id: 'openai-news', url: 'https://example.com/news.xml', lane: 'owner_factory' }] },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 1, used: 1, remaining: 0 }),
      async readFeed() { calls += 1; throw new Error('request must not be sent'); }
    },
    repository, heartbeatId: 'heartbeat-rss-b',
    workUnit: { kind: 'rss-feed', recordId: 'b:openai-news' }
  });
  assert.equal(calls, 0);
  assert.equal(result.feedScans[0]?.status, 'deferred');
  assert.deepEqual(result.workUnit, {
    kind: 'rss-feed', recordId: 'b:openai-news', completed: true,
    deferredRssFeedId: 'openai-news'
  }, 'a not-sent budget deferral is a completed checkpoint for this heartbeat, not a failed research unit');
  const cursor = await repository.getResearchRecord('feed-scan-cursor:b');
  assert.equal(cursor.nextFeedId, 'openai-news');
  assert.equal(cursor.status, 'active');
});



test('a budget-deferred RSS feed is not checkpoint-complete if its cursor save fails', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'feed-scan-cursor:b', kind: 'feed-scan-cursor', lane: 'owner_other',
    subjectId: 'b', status: 'active', nextFeedId: 'openai-news',
    createdAt: '2026-12-21T00:00:00.000Z'
  });
  const failingRepository = {
    ...repository,
    async saveResearchRecord(record) {
      if (record.kind === 'feed-scan-cursor') throw new Error('cursor persistence unavailable');
      return repository.saveResearchRecord(record);
    }
  };
  let calls = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T22:00:00.000Z', workProfile: 'b',
    settings: { feeds: [{ id: 'openai-news', url: 'https://example.com/news.xml', lane: 'owner_factory' }] },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 1, used: 1, remaining: 0 }),
      async readFeed() { calls += 1; throw new Error('request must not be sent'); }
    },
    repository: failingRepository, heartbeatId: 'heartbeat-rss-b-cursor-save-fails',
    workUnit: { kind: 'rss-feed', recordId: 'b:openai-news' }
  });
  assert.equal(calls, 0);
  assert.equal(result.feedScans[0]?.status, 'deferred');
  assert.deepEqual(result.workUnit, { kind: 'rss-feed', recordId: 'b:openai-news', completed: false });
});

test('a mismatched RSS work-unit identity safely checkpoints the current durable cursor without advancing it', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'feed-scan-cursor:a', kind: 'feed-scan-cursor', lane: 'rusty_self',
    subjectId: 'a', status: 'active', nextFeedId: 'feed-one',
    createdAt: '2026-12-21T00:00:00.000Z'
  });
  let calls = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-21T22:00:00.000Z',
    workProfile: 'a',
    settings: { feeds: [
      { id: 'feed-one', url: 'https://example.com/one.xml', lane: 'rusty_self' },
      { id: 'feed-two', url: 'https://example.com/two.xml', lane: 'rusty_self' }
    ] },
    sources: { async readFeed() { calls += 1; return []; } },
    repository,
    heartbeatId: 'heartbeat-rss-mismatch',
    workUnit: { kind: 'rss-feed', recordId: 'a:feed-two' }
  });
  assert.equal(calls, 0);
  assert.deepEqual(result.workUnit, {
    kind: 'rss-feed', recordId: 'a:feed-two', completed: true, deferredRssFeedId: 'feed-two'
  });
  assert.equal(result.feedScans[0]?.errorCode, 'RSS_WORK_UNIT_CURSOR_MISMATCH');
  const cursor = await repository.getResearchRecord('feed-scan-cursor:a');
  assert.equal(cursor.nextFeedId, 'feed-one');
  assert.equal(cursor.status, 'active');
});


test('Workflow conversation work unit closes a follow-up-capped conversation without fetching its thread', async () => {
  const conversation = {
    id: 'conversation:workflow-limit',
    kind: 'joined-conversation',
    lane: 'moltbook',
    subjectId: 'workflow-limit',
    threadId: 'workflow-limit',
    title: 'A capped conversation',
    joinedAt: '2026-12-07T09:00:00Z',
    createdAt: '2026-12-07T09:00:00Z',
    lastCommentCount: 1,
    lastCommentIds: ['c1'],
    followUpCount: MAX_CONVERSATION_FOLLOW_UPS,
    status: 'active',
    nextCheckAt: '2026-12-08T23:00:00Z'
  };
  const records = new Map([[conversation.id, structuredClone(conversation)]]);
  const repository = {
    async getResearchRecord(id) { return records.has(id) ? structuredClone(records.get(id)) : null; },
    async saveResearchRecord(record) {
      records.set(record.id, structuredClone(record));
      return record;
    },
    async listResearchRecords({ kind } = {}) {
      return [...records.values()].filter(record => !kind || record.kind === kind);
    },
    async setSchedule() {},
    async getSchedule() { return null; }
  };
  let threadReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-08T10:00:00Z',
    settings: {},
    ownAgentName: 'Rusty',
    workProfile: 'b',
    workUnit: { kind: 'conversation', recordId: conversation.id },
    repository,
    sources: {
      async getDiscussionThread() {
        threadReads += 1;
        return { available: true, comments: [] };
      }
    }
  });
  const saved = records.get(conversation.id);
  assert.equal(threadReads, 0);
  assert.equal(result.conversationsClosedAtLimit, 1);
  assert.equal(saved.status, 'closed');
  assert.equal(saved.closeReason, 'follow-up-limit-reached');
  assert.equal(result.workUnit.completed, true);
});

test('unavailable joined-conversation reads are deferred without advancing the comment baseline', async t => {
  const { repository } = await temporaryRepository(t);
  const now = '2026-12-23T16:46:00.000Z';
  const conversation = {
    id: 'conversation:unavailable-read',
    kind: 'joined-conversation',
    lane: 'moltbook',
    subjectId: 'unavailable-thread',
    threadId: 'unavailable-thread',
    title: 'A conversation that needs a safe retry',
    joinedAt: '2026-12-23T15:00:00.000Z',
    createdAt: '2026-12-23T15:00:00.000Z',
    lastCheckedAt: '2026-12-23T16:00:00.000Z',
    lastCommentCount: 4,
    lastCommentIds: ['comment-a', 'comment-b'],
    status: 'active',
    nextCheckAt: '2026-12-23T16:30:00.000Z'
  };
  await repository.saveResearchRecord(conversation);
  let suppliedPost = null;
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'b',
    settings: {},
    repository,
    workUnit: { kind: 'conversation', recordId: conversation.id },
    sources: {
      getDiscussionThreadBudgetSnapshot: () => ({
        name: 'research-thread-reads', limit: 3, used: 1, remaining: 2
      }),
      async getDiscussionThread(id, options) {
        assert.equal(id, conversation.threadId);
        suppliedPost = options.post;
        return { available: false, reason: 'thread-readback-shape-unavailable' };
      }
    }
  });
  const saved = await repository.getResearchRecord(conversation.id);
  assert.equal(suppliedPost.id, conversation.threadId);
  assert.equal(result.conversationsChecked, 0);
  assert.equal(result.conversationsDeferred, 1);
  assert.equal(result.workUnit.completed, true, 'a safely deferred read must not hold the rest of the heartbeat');
  assert.ok(result.warnings.includes('conversation-check-unavailable:thread-readback-shape-unavailable'));
  assert.equal(saved.lastReadAttemptAt, now);
  assert.equal(saved.lastReadFailureCategory, 'thread-readback-shape-unavailable');
  assert.equal(saved.nextCheckAt, '2026-12-23T17:01:00.000Z');
  assert.equal(saved.lastCheckedAt, conversation.lastCheckedAt);
  assert.equal(saved.lastCommentCount, conversation.lastCommentCount);
  assert.deepEqual(saved.lastCommentIds, conversation.lastCommentIds);
});

test('joined-conversation read errors are safely deferred and expose only a bounded error category', async t => {
  const { repository } = await temporaryRepository(t);
  const now = '2026-12-23T16:46:00.000Z';
  const conversation = {
    id: 'conversation:read-error',
    kind: 'joined-conversation',
    lane: 'moltbook',
    subjectId: 'error-thread',
    threadId: 'error-thread',
    joinedAt: '2026-12-23T15:00:00.000Z',
    createdAt: '2026-12-23T15:00:00.000Z',
    lastCheckedAt: '2026-12-23T16:00:00.000Z',
    lastCommentCount: 2,
    lastCommentIds: ['comment-existing'],
    status: 'active',
    nextCheckAt: '2026-12-23T16:30:00.000Z'
  };
  await repository.saveResearchRecord(conversation);
  const error = Object.assign(new Error('sensitive upstream response detail'), {
    code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED'
  });
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'b',
    settings: {},
    repository,
    workUnit: { kind: 'conversation', recordId: conversation.id },
    sources: {
      getDiscussionThreadBudgetSnapshot: () => ({
        name: 'research-thread-reads', limit: 3, used: 1, remaining: 2
      }),
      async getDiscussionThread() { throw error; }
    }
  });
  const saved = await repository.getResearchRecord(conversation.id);
  assert.equal(result.conversationsDeferred, 1);
  assert.equal(result.workUnit.completed, true);
  assert.ok(result.warnings.includes('conversation-check-error:worker_subrequest_budget_exhausted'));
  assert.ok(!result.warnings.some(warning => warning.includes('sensitive upstream response detail')));
  assert.equal(saved.lastReadFailureCategory, 'worker_subrequest_budget_exhausted');
  assert.equal(saved.lastCommentCount, conversation.lastCommentCount);
  assert.deepEqual(saved.lastCommentIds, conversation.lastCommentIds);
});


test('notification-owned global posts are excluded before discussion source reads and drafting', async t => {
  const { repository: store } = await temporaryRepository(t, 'notification-owned-discussion.json');
  const now = '2026-12-21T20:30:00.000Z';
  const postId = 'notification-owned-global-post';
  const candidateId = 'discussion-candidate:' + postId;
  await store.saveResearchRecord({
    id: candidateId,
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: postId,
    title: 'A useful discussion about safe automation',
    summary: 'A detailed discussion about safe automation and avoiding duplicate public actions.',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-21T20:00:00.000Z',
    firstDiscoveredAt: '2026-12-21T20:00:00.000Z',
    createdAt: '2026-12-21T20:00:00.000Z',
    status: 'discovered',
    evidence: {
      tags: ['AI', 'automation'],
      matchedInterests: ['AI', 'automation'],
      communitySource: false,
      communityPrompt: false,
      ordinaryCommentCandidate: true,
      activityScore: 8,
      upvotes: 5,
      commentCount: 1,
      ageHours: 0.5
    }
  });

  const notificationStateReads = [];
  const freshReads = [];
  const queued = [];
  let writerCalls = 0;
  const repository = {
    ...store,
    async getNotificationCommentPageStates(postIds) {
      notificationStateReads.push(postIds);
      return postIds.includes(postId)
        ? [{ postId, pageCursor: 'notification-comment-cursor', hasMore: false }]
        : [];
    },
    async saveJob(job) { queued.push(job); return job; },
    async getJob() { return null; }
  };
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'b',
    settings: { interests: ['AI', 'automation'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 1 },
    sources: {
      getDiscussionDiscoveryBudgetSnapshot: () => ({ name: 'research-discovery', limit: 7, used: 7, remaining: 0 }),
      getDiscussionThreadBudgetSnapshot: () => ({ name: 'research-thread-reads', limit: 3, used: 0, remaining: 3 }),
      async listDiscussions() { throw new Error('a saved candidate must not repeat broad discovery'); },
      async getFreshDiscussionComments(id) {
        freshReads.push(id);
        return { available: true, post: { id, author_id: 'human-agent', author_name: 'HumanAgent' }, comments: [] };
      }
    },
    writing: {
      async draftComment() {
        writerCalls += 1;
        return { accepted: true, text: 'A useful source-grounded comment.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'should-not-be-used', usageVerified: true } };
      }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: candidateId }
  });

  assert.deepEqual(notificationStateReads, [[postId]]);
  assert.deepEqual(freshReads, [], 'notification-owned posts must be filtered before the source-thread GET');
  assert.equal(writerCalls, 0, 'notification-owned posts must not receive a second discussion draft');
  assert.equal(queued.length, 0, 'notification-owned posts must not create ordinary-comment jobs');
  assert.equal(result.initialCommentsQueued, 0);
});
