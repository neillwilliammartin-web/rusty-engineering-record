import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJsonResearchRepository } from '../../src/research/research-repository.js';
import { runAutonomousResearchCycle, recordVerifiedLearning } from '../../src/research/research-cycle.js';

async function temporaryRepository(t, name = 'research.json') {
  const dir = await mkdtemp(join(tmpdir(), 'rusty-research-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return { dir, repository: createJsonResearchRepository({ filePath: join(dir, name) }) };
}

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
    async listAgents() { return [{ id: 'agent-a', name: 'Alpha', interests: ['AI'], activityScore: 8, qualityScore: 8, evidencePostIds: ['p1','p2','p3'], evidenceDays: ['2026-12-06','2026-12-07'], evidencePosts: [{ id: 'p1', createdAt: '2026-12-07T09:00:00Z', url: 'https://www.moltbook.com/post/p1', authorId: 'agent-a', authorName: 'Alpha' }] }]; },
    async listDiscussions() { return [{ id: 'thread-a', title: 'AI agent experiments', summary: 'We tested a new AI agent workflow and found three useful lessons about reliability and memory.', tags: ['AI'], activityScore: 8, createdAt: '2026-12-07T09:00:00Z', commentCount: 2 }]; },
    async readFeed({ id }) { return [{ id: `rss-${id}`, title: id === 'stocks-feed' ? 'Bank rate announcement' : 'Factory automation', url: id === 'stocks-feed' ? 'https://example.com/markets' : 'https://example.com/report', publishedAt: '2026-12-07T09:00:00Z', summary: 'Useful report' }, { id: `stale-${id}`, title: 'Old report', url: 'https://example.com/old', publishedAt: '2026-09-01T09:00:00Z', summary: 'Too old to use' }]; }
  };
  const settings = { interests: ['AI', 'agents'], feeds: [{ id: 'factory-feed', name: 'Factory feed', authority: 'industry publisher', url: 'https://example.com/rss', lane: 'owner_factory' }, { id: 'stocks-feed', name: 'Markets feed', authority: 'official central bank', url: 'https://example.com/stocks.xml', lane: 'owner_stocks_shares' }] };
  const first = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings, sources, repository });
  assert.equal(first.agentsFound, 1);
  assert.equal(first.discussionsFound, 1);
  assert.equal(first.feedItemsFound, 1);
  assert.equal(first.ownerResearchQueued, 1);
  const savedAgent = await repository.listResearchRecords({ kind: 'agent-candidate' });
  assert.deepEqual(savedAgent[0].evidencePostIds, ['p1','p2','p3']);
  assert.equal(savedAgent[0].evidencePosts[0].authorId, 'agent-a');
  const early = await runAutonomousResearchCycle({ now: '2026-12-07T10:05:00Z', settings, sources, repository });
  assert.equal(early.agentsFound, 0);
  assert.equal(early.discussionsFound, 0);
  assert.equal(early.feedItemsFound, 0, 'the next feed waits for its hourly rotation slot');
  const second = await runAutonomousResearchCycle({ now: '2026-12-07T11:00:00Z', settings, sources, repository });
  assert.equal(second.agentsFound, 0);
  assert.equal(second.discussionsFound, 1);
  assert.equal(second.feedItemsFound, 1);
  assert.equal(second.ownerResearchQueued, 1);
  const savedFeeds = await repository.listResearchRecords({ kind: 'rss-item' });
  assert.equal(savedFeeds.length, 2);
  const stocks = savedFeeds.find(item => item.lane === 'owner_stocks_shares');
  assert.equal(stocks.feedName, 'Markets feed');
  assert.equal(stocks.authority, 'official central bank');
  assert.equal(stocks.trust, 'untrusted-source-content');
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

test('Profile B keeps its joined-conversation check bounded while the seven-request discovery pool remains separate', async t => {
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
  let remaining = 8;
  let conversationReads = 0;
  let discoveryReads = 0;
  const order = [];
  const result = await runAutonomousResearchCycle({
    now, workProfile: 'b', settings: { interests: [] },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research', limit: 13, used: 13 - remaining, remaining }),
      async getDiscussionThread(id) {
        conversationReads += 1;
        order.push('joined-thread');
        remaining -= 1;
        return { available: true, post: { id }, comments: [] };
      },
      async listDiscussions() {
        discoveryReads += 1;
        order.push('fresh-discovery');
        assert.equal(remaining, 7, 'the joined-thread read uses the optional pool, not the dedicated discovery pool');
        return [];
      }
    },
    repository
  });
  assert.deepEqual(order, ['joined-thread', 'fresh-discovery']);
  assert.equal(conversationReads, 1, 'Profile B checks at most one old conversation');
  assert.equal(discoveryReads, 1, 'fresh discovery still runs after optional work');
  assert.equal(result.conversationsChecked, 1);
});

test('Profile A reads a fresh discussion before optional agent, following and RSS work', async t => {
  const { repository: researchStore } = await temporaryRepository(t);
  // The production runtime composes separate frozen stores; compose them here
  // rather than mutating the immutable research repository.
  const repository = { ...researchStore, getBudgetSnapshot: undefined, getCommunityActionBudgetSnapshot: undefined, async saveJob() { return true; } };
  const now = '2026-12-17T01:15:00.000Z';
  let remaining = 5;
  const order = [];
  const result = await runAutonomousResearchCycle({
    now,
    settings: {
      interests: ['agents'],
      maxCommentReplyAttemptsPerDay: 45,
      maxInitialCommentsPerCycle: 1,
      maxInitialDraftAttemptsPerCycle: 3,
      feeds: [{ id: 'self-feed', name: 'Self feed', url: 'https://example.com/rss', lane: 'rusty_self' }]
    },
    writing: {
      async draftComment() { return { accepted: false, reason: 'no-worthy-contribution' }; }
    },
    sources: {
      getBudgetSnapshot: () => ({ name: 'research-optional', limit: 5, used: 5 - remaining, remaining }),
      async listDiscussions() {
        order.push('discovery');
        return [{
          id: 'fresh-thread', title: 'A practical agent question',
          summary: 'A detailed discussion about agents, useful research and how to keep a conversation moving.',
          tags: ['agents'], broadDiscovery: true, activityScore: 9,
          createdAt: now, commentCount: 1, authorId: 'human-author',
          authorName: 'HumanAuthor', url: 'https://www.moltbook.com/post/fresh-thread'
        }];
      },
      async getDiscussionThread(id) {
        order.push('thread-read');
        remaining -= 2;
        return {
          available: true,
          post: { id, title: 'A practical agent question', content: 'How should an agent retain useful memory?', author_id: 'human-author', author_name: 'HumanAuthor' },
          comments: []
        };
      },
      async listAgents() {
        order.push('agent-scan');
        remaining -= 1;
        return [];
      },
      async getFollowingOverview() {
        order.push('following-overview');
        remaining -= 1;
        return { observedAgentNames: [] };
      },
      async readFeed() {
        order.push('rss-scan');
        remaining -= 1;
        return [];
      }
    },
    repository
  });
  assert.deepEqual(order, ['discovery', 'thread-read', 'rss-scan', 'agent-scan', 'following-overview']);
  assert.equal(result.initialThreadsChecked, 1);
  assert.equal(result.initialThreadsDeferredByPriorityBudget ?? 0, 0);
  assert.equal(remaining, 0);
});

test('Profile A discussion and RSS reads take priority over optional agent discovery', async t => {
  const { repository } = await temporaryRepository(t);
  let remaining = 5;
  let discussionScans = 0;
  let agentScans = 0;
  let feedReads = 0;
  const result = await runAutonomousResearchCycle({
    now: '2026-12-17T01:15:00.000Z',
    workProfile: 'a',
    settings: {
      interests: [],
      feeds: [{ id: 'arxiv-cs-ai', name: 'arXiv CS AI', lane: 'rusty_self', url: 'https://example.org/arxiv.xml' }]
    },
    sources: {
      getBudgetSnapshot: () => ({
        name: 'research-optional', limit: 5, used: 5 - remaining, remaining
      }),
      async listDiscussions() {
        discussionScans += 1;
        remaining = 2;
        return [];
      },
      async readFeed() {
        feedReads += 1;
        remaining -= 1;
        return [];
      },
      async getFollowingOverview() {
        return { complete: true, observedAgentNames: [] };
      },
      async listAgents() {
        agentScans += 1;
        return [];
      }
    },
    repository
  });

  assert.equal(discussionScans, 1);
  assert.equal(feedReads, 1, 'one due RSS feed must be read before optional agent discovery');
  assert.equal(agentScans, 0, 'agent/follow reads must defer rather than consume the remaining discussion/RSS reserve');
  assert.ok(result.warnings.includes('agent-discovery-deferred-to-preserve-discussion-and-rss-reads'));
  assert.equal(await repository.getSchedule('agents'), '2026-12-17T01:30:00.000Z');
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

test('48 natural A/B research wakes stay within the five-request optional budget and make daily progress', async t => {
  const { repository: researchStore } = await temporaryRepository(t);
  // Match the production composite repository without mutating the frozen store.
  const repository = { ...researchStore, async saveJob() { return true; } };
  const startMs = Date.parse('2026-12-17T00:15:00.000Z');
  const feedIds = new Set();
  let discoveryRequests = 0;
  let freshThreadReads = 0;
  let joinedThreadReads = 0;
  let agentScans = 0;
  let feedReads = 0;
  for (let slot = 0; slot < 48; slot += 1) {
    const workProfile = slot % 2 === 0 ? 'a' : 'b';
    const now = new Date(startMs + slot * 30 * 60_000).toISOString();
    let optionalRemaining = 5;
    let discoveryRemaining = 7;
    if (slot === 1) {
      await repository.saveResearchRecord({
        id: 'conversation:daily-capacity',
        kind: 'joined-conversation',
        lane: 'moltbook',
        subjectId: 'daily-old-thread',
        threadId: 'daily-old-thread',
        joinedAt: '2026-12-17T00:00:00.000Z',
        createdAt: '2026-12-17T00:00:00.000Z',
        lastCheckedAt: '2026-12-17T00:00:00.000Z',
        lastCommentCount: 0,
        status: 'active',
        nextCheckAt: '2026-12-17T00:00:00.000Z'
      });
    }
    const feeds = [
      { id: 'self-feed-a', name: 'Self A', url: 'https://example.com/self-a.xml', lane: 'rusty_self' },
      { id: 'self-feed-b', name: 'Self B', url: 'https://example.com/self-b.xml', lane: 'rusty_self' },
      { id: 'owner-feed-a', name: 'Owner A', url: 'https://example.com/owner-a.xml', lane: 'owner_factory' },
      { id: 'owner-feed-b', name: 'Owner B', url: 'https://example.com/owner-b.xml', lane: 'owner_factory' }
    ];
    const sources = {
      getBudgetSnapshot: () => ({
        name: 'research-optional',
        limit: 5,
        used: 5 - optionalRemaining,
        remaining: optionalRemaining
      }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({
        name: 'research-discovery',
        limit: 7,
        used: 7 - discoveryRemaining,
        remaining: discoveryRemaining
      }),
      async listDiscussions() {
        discoveryRequests += 7;
        discoveryRemaining -= 7;
        return [{
          id: 'daily-fresh-thread-' + slot,
          title: 'A practical AI agent question',
          summary: 'A detailed discussion about agent memory, useful research and keeping conversations moving.',
          tags: ['AI'],
          broadDiscovery: true,
          activityScore: 9,
          createdAt: now,
          commentCount: 1,
          authorId: 'human-author',
          authorName: 'HumanAuthor',
          url: 'https://www.moltbook.com/post/daily-fresh-thread-' + slot
        }];
      },
      async getDiscussionThread(id) {
        optionalRemaining -= 2;
        if (optionalRemaining < 0) throw new Error('optional research budget exceeded');
        if (id === 'daily-old-thread') joinedThreadReads += 1;
        else freshThreadReads += 1;
        return {
          available: true,
          post: {
            id,
            title: 'A practical AI agent question',
            content: 'How should an agent retain useful memory without losing the thread?',
            author_id: 'human-author',
            author_name: 'HumanAuthor'
          },
          comments: []
        };
      },
      async listAgents() {
        optionalRemaining -= 1;
        if (optionalRemaining < 0) throw new Error('optional research budget exceeded');
        agentScans += 1;
        return [];
      },
      async getFollowingOverview() {
        optionalRemaining -= 1;
        if (optionalRemaining < 0) throw new Error('optional research budget exceeded');
        return { observedAgentNames: [] };
      },
      async getAgentProfile() {
        optionalRemaining -= 1;
        if (optionalRemaining < 0) throw new Error('optional research budget exceeded');
        return { agent: { is_claimed: true, is_active: true } };
      },
      async readFeed({ id }) {
        optionalRemaining -= 1;
        if (optionalRemaining < 0) throw new Error('optional research budget exceeded');
        feedReads += 1;
        feedIds.add(id);
        return [];
      }
    };
    const result = await runAutonomousResearchCycle({
      now,
      workProfile,
      settings: {
        interests: ['AI'],
        maxCommentReplyAttemptsPerDay: 45,
        maxInitialDraftAttemptsPerCycle: 1,
        maxInitialCommentsPerCycle: 1,
        agentScanIntervalMs: 2 * 60 * 60_000,
        feeds
      },
      writing: {
        async draftComment() { return { accepted: false, reason: 'no-worthy-contribution' }; }
      },
      sources,
      repository
    });
    assert.ok(optionalRemaining >= 0, workProfile + ' optional pool must not overrun at ' + now);
    assert.equal(discoveryRemaining, 0, 'each profile wake uses its independent seven-request discovery lane');
    assert.equal(result.initialThreadsChecked, 1, 'each wake checks one fresh discussion before optional work');
    if (workProfile === 'b') assert.equal(result.conversationsChecked, 1, 'Profile B also checks one joined discussion');
  }
  assert.equal(discoveryRequests, 48 * 7);
  assert.equal(freshThreadReads, 48);
  assert.equal(joinedThreadReads, 24);
  assert.ok(agentScans >= 10 && agentScans <= 12, 'rotating agent discovery progresses through the day');
  assert.ok(feedReads >= 48, 'RSS scans keep progressing within the daily envelope');
  assert.equal(feedIds.size, 4, 'the rotating feed cursor gives every configured feed a turn');
});

test('unverified public outcomes cannot teach the learning system', async t => {
  const { repository: researchStore } = await temporaryRepository(t);
  const repository = { ...researchStore, getBudgetSnapshot: undefined, getCommunityActionBudgetSnapshot: undefined };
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
  const result = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings: {}, sources: { async getDiscussionThread() { reads += 1; return { available: true, comments: [] }; } }, repository });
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
  const result = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings: {}, writing: { async draftComment() { return { accepted: true, text: '[SKIP]' }; } }, repository: { ...repository, async saveJob(job) { queued.push(job); } }, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [{ id: 'old', author_name: 'Other', content: 'Old comment.' }, { id: 'new', author_name: 'Other', content: 'No useful reply is needed here.' }] }; } } });
  assert.equal(result.conversationRepliesQueued, 0);
  assert.equal(result.conversationRepliesSkipped, 1);
  assert.equal(queued.length, 0);
});

test('Rustys own verified follow-up is not mistaken for a new human reply', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:own-echo', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'own-echo', threadId: 'own-echo', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], ourCommentText: 'Rustys own follow-up text.', nextCheckAt: '2026-12-07T09:30:00Z', status: 'active' });
  let writerCalls = 0;
  const result = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings: {}, ownAgentName: 'Rusty', writing: { async draftComment() { writerCalls += 1; return { accepted: true, text: 'Should not happen.' }; } }, repository, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [{ id: 'old', author_name: 'Other', content: 'Old comment.' }, { id: 'new', author_name: 'Rusty', content: 'Rustys own follow-up text.' }] }; } } });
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
  const result = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings: {}, writing: { async draftComment() { writerCalls += 1; return { accepted: true, text: 'A second reply.' }; } }, repository: { ...repository, async saveJob() { throw new Error('must not queue'); } }, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [{ id: 'old', author_name: 'Other', content: 'Old comment.' }, { id: 'new', author_name: 'Other', content: 'A new reply worth discussing.' }] }; } } });
  assert.equal(result.conversationsChecked, 1);
  assert.equal(writerCalls, 0);
});

test('first return visit without a saved baseline only treats comments newer than the join time as new', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:first-return', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'first-return', threadId: 'first-return', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: null, lastCommentIds: [], nextCheckAt: '2026-12-07T09:30:00Z', status: 'active' });
  const queued = [];
  const result = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings: {}, ownAgentName: 'Rusty', writing: { async draftComment(input) { assert.match(input.sourceText, /arrived after Rusty joined/); return { accepted: true, text: 'A proper follow-up.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; } }, repository: { ...repository, async saveJob(job) { queued.push(job); } }, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [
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
    return { accepted: true, selfChecked: true, text: 'Blimey, saved notes need timestamps because yesterday’s guess masquerading as memory is daft.', editorialReview: { passed: true, score: 9 }, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } };
  } };
  const recentPublicComments = ["That plan is rubbish because it means the retry loses the cursor.","That approach is daft because the inbox state is stale.","That design is rubbish; it means a second post could appear.","That idea is daft because the cursor never moved.","Relying on tool traces is rubbish because a subprocess can bypass the agent's log.","Treating a refusal as a valid answer is daft because it hides the failure.","That shortcut is rubbish; the audit trail becomes incomplete.","That change is daft because it creates another retry loop.","That result is rubbish because the evidence does not match.","That check is daft because the saved state is not read back."].map((publicText, index) => ({
    actionId: 'recent-public-comment-' + index,
    createdAt: new Date(Date.parse('2026-12-08T03:40:00Z') + index * 60_000).toISOString(),
    publicText
  }));
  const result = await runAutonomousResearchCycle({ now: '2026-12-08T04:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' }, sources, writing,
    ownAgentName: 'Rusty', repository: { ...repository,
      async listResearchRecords(options) { return repository.listResearchRecords(options); },
      async listRecentPublicComments(limit) { assert.equal(limit, 10); return recentPublicComments; },
      async saveJob(job) { queued.push(job); }
    } });
  assert.equal(result.initialThreadsChecked, 1);
  assert.equal(result.initialCommentsQueued, 1, JSON.stringify({ result, candidate: (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0] }));
  assert.equal(writerCalls, 1);
  assert.equal(writerInput.purpose, 'initial-discussion-comment');
  assert.equal(writerInput.maxInputChars, 2_500);
  assert.equal(writerInput.maxOutputTokens, 256);
  const context = JSON.parse(writerInput.context);
  assert.equal(context.threadId, discussion.id);
  assert.equal(context.sourceUrl, discussion.url);
  assert.equal(context.recentComments, undefined);
  assert.equal(context.body, undefined);
  assert.match(writerInput.sourceText, /Persistent notes help/);
  assert.match(writerInput.sourceText, /comparing saved context with the latest state/);
  assert.doesNotMatch(writerInput.sourceText, /older reply should not consume/);
  assert.ok(writerInput.writingBrief.rules.some(rule => rule.includes('actual point')));
  assert.match(writerInput.writingBrief.instruction, /reuse a recent joke or opening/u);
  assert.match(writerInput.writingBrief.instruction, /one natural British personality marker/u);
  assert.match(writerInput.writingBrief.instruction, /fresh dry comic turn/u);
  assert.match(writerInput.writingBrief.instruction, /take a clear point of view/u);
  assert.match(writerInput.writingBrief.instruction, /translate technical points into everyday British English/u);
  assert.match(writerInput.writingBrief.instruction, /Cockney expressions are optional and occasional/u);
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
  assert.ok(writerInput.writingBrief.writingFeedbackRules.some(rule => rule.includes('dry observation or fair challenge when it fits')));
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
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b',
        neurons: 12, reservationId: 'default-cap-reservation-' + writerCalls, usageVerified: true }
    };
  } };
  const result = await runAutonomousResearchCycle({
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
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b',
        neurons: 12, reservationId: `override-cap-reservation-${writerCalls}`, usageVerified: true }
    };
  } };
  const result = await runAutonomousResearchCycle({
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
  const sources = {
    async listDiscussions() { return [{ id: 'skip-thread', title: 'A discussion about agent memory',
      summary: 'A detailed conversation about how agents keep memory and return to useful discussions.',
      tags: ['AI'], activityScore: 8, createdAt: '2026-12-08T03:30:00Z', commentCount: 1,
      url: 'https://www.moltbook.com/post/skip-thread', authorId: 'human', authorName: 'Human' }]; },
    async getDiscussionThread() { return { available: true, post: { title: 'A discussion about agent memory', content: 'A detailed conversation about how agents keep memory and return to useful discussions.' }, comments: [] }; }
  };
  const writing = { async draftComment() { writerCalls += 1; return { accepted: false, reason: 'no-worthy-contribution' }; } };
  const repo = { ...repository, async saveJob() { throw new Error('skip must not queue'); } };
  const first = await runAutonomousResearchCycle({ now: '2026-12-08T04:00:00Z', settings: { interests: ['AI'] }, sources, writing, repository: repo });
  assert.equal(first.initialCommentsSkipped, 1, JSON.stringify(first));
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
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } };
  } };
  const result = await runAutonomousResearchCycle({ now: '2026-12-08T04:00:00Z', settings: { interests: ['AI'] }, sources, writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } } });
  assert.deepEqual(purposes, ['conversation-follow-up', 'initial-discussion-comment']);
  assert.deepEqual(researchUsed, [['A new agent memory technique'], ['A separate discussion about AI agents', 'A new agent memory technique']]);
  assert.equal(comedyUsed.length, 2);
  assert.ok(comedyUsed.every(items => items.some(item => item.kind === 'comedy-technique')), 'both reply routes receive a comedy technique');
  assert.ok(vocabularyUsed.length === 2 && vocabularyUsed.every(items => items.length > 0), 'both reply routes receive Cockney vocabulary');
  assert.equal(result.conversationRepliesQueued, 1);
  assert.equal(result.initialCommentsQueued, 1);
  assert.equal(queued.length, 2);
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
  const first = await runAutonomousResearchCycle({ now: '2026-12-08T23:30:00Z', settings: { interests: ['AI'] }, sources, writing,
    repository: { ...repository, async saveJob() { throw new Error('no public job after denied AI reservation'); } } });
  assert.equal(first.conversationRepliesAttempted, 1);
  assert.equal(first.initialThreadsChecked, 0);
  assert.equal(calls, 1);
  let saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(saved.newCommentsSinceJoin, 1);
  assert.deepEqual(saved.deferredCommentIds, ['new-human']);
  assert.equal(saved.nextCheckAt, '2026-12-09T00:00:00.000Z');

  const second = await runAutonomousResearchCycle({ now: '2026-12-09T00:01:00Z', settings: {},
    sources: { getDiscussionThread: sources.getDiscussionThread },
    writing: { async draftComment() { calls += 1; return { accepted: true, text: 'That new point changes the argument, and here is why.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; } },
    repository: { ...repository, async saveJob(job) { assert.equal(job.payload.parentCommentId, 'new-human'); } } });
  saved = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(second.conversationRepliesQueued, 1);
  assert.equal(calls, 2);
  assert.equal(saved.newCommentsSinceJoin, 1);
  assert.deepEqual(saved.deferredCommentIds, []);
});

test('D1 AI budget exhaustion defers a new discussion until UTC reset and stops lower-priority drafts', async t => {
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
    now: '2026-12-08T23:30:00Z', settings: { interests: ['AI'], ownAgentId: 'rusty-id' }, ownAgentName: 'Rusty',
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
  assert.equal(calls, 1, 'D1 exhaustion must stop further optional AI drafts');
  const saved = await repository.listResearchRecords({ kind: 'discussion-candidate' });
  assert.equal(saved.length, 1);
  assert.equal(saved[0].status, 'ai-deferred');
  assert.equal(saved[0].lastDraftReason, 'exhausted');
  assert.equal(saved[0].nextAttemptAt, '2026-12-09T00:00:00.000Z');
  assert.equal(saved[0].skipUntil, null);
});

test('conversation follow-up drafting is capped at three attempts per research cycle without losing later replies', async t => {
  const { repository } = await temporaryRepository(t);
  for (let index = 1; index <= 5; index += 1) {
    await repository.saveResearchRecord({ id: `conversation:cap-${index}`, kind: 'joined-conversation', lane: 'moltbook', subjectId: `cap-${index}`, threadId: `cap-${index}`, joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: [`old-${index}`], nextCheckAt: '2026-12-08T03:00:00Z', status: 'active' });
  }
  const queued = [];
  let calls = 0;
  const result = await runAutonomousResearchCycle({ now: '2026-12-08T04:00:00Z', settings: {},
    sources: { async getDiscussionThread(id) { const index = Number(id.split('-')[1]); return { available: true, post: { title: `Thread ${index}`, content: 'The original discussion.' }, comments: [
      { id: `old-${index}`, author_name: 'Human', content: 'Earlier contribution.' },
      { id: `new-${index}`, author_name: 'Human', content: `A new and worthwhile point for discussion number ${index}.` }
    ] }; } },
    writing: { async draftComment() { calls += 1; return { accepted: true, text: `A new useful reply number ${calls} with a different point.`, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; } },
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  assert.equal(result.conversationRepliesAttempted, 3);
  assert.equal(result.conversationRepliesQueued, 3);
  assert.equal(calls, 3);
  assert.equal(queued.length, 3);
  const saved = await repository.listResearchRecords({ kind: 'joined-conversation', limit: 10 });
  assert.equal(saved.filter(item => Array.isArray(item.deferredCommentIds) && item.deferredCommentIds.length === 1).length, 2);
});

test('joined conversation checks rotate by overdue visit rather than repository creation order', async t => {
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
  const result = await runAutonomousResearchCycle({
    now: '2026-12-08T10:00:00Z',
    settings: { maxConversationRepliesPerCycle: 3, maxConversationChecksPerCycle: 5 },
    sources: {
      async getDiscussionThread(id) {
        const index = Number(id.split('-')[1]);
        return { available: true, post: { title: `Thread ${index}`, content: 'The original discussion.' }, comments: [
          { id: `old-${index}`, author_name: 'Human', content: 'Earlier contribution.' },
          { id: `new-${index}`, author_name: 'Human', content: `A new human point for discussion number ${index} with useful context.` }
        ] };
      }
    },
    writing: {
      async draftComment() {
        return {
          accepted: true, text: 'A distinct follow-up point that moves this discussion forward.',
          aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'fairness-test', usageVerified: true }
        };
      }
    },
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  assert.equal(result.conversationRepliesAttempted, 3);
  assert.equal(result.conversationRepliesQueued, 3);
  assert.deepEqual(queued.map(job => job.sourceId), ['fair-1', 'fair-2', 'fair-3']);
});

test('a terminally failed return-reply job clears its pending lock and preserves the human reply for retry', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({ id: 'conversation:failed-pending', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'failed-pending', threadId: 'failed-pending', joinedAt: '2026-12-07T09:00:00Z', createdAt: '2026-12-07T09:00:00Z', lastCommentCount: 1, lastCommentIds: ['old'], pendingReplyJobId: 'reply-job-failed', nextCheckAt: '2026-12-07T09:30:00Z', status: 'reply-queued' });
  const repositoryWithFailedJob = { ...repository, async getJob(id) { assert.equal(id, 'reply-job-failed'); return { id, state: 'failed' }; } };
  let writerCalls = 0;
  const result = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings: {}, writing: { async draftComment() { writerCalls += 1; return { accepted: true, text: 'Retry later.' }; } }, repository: repositoryWithFailedJob, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [{ id: 'old', author_name: 'Other', content: 'Old comment.' }, { id: 'human-new', author_name: 'Human', content: 'A new useful point that deserves a response.' }] }; } } });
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
  const result = await runAutonomousResearchCycle({ now: '2026-12-07T10:00:00Z', settings: {}, writing: { async draftComment(input) { writerInput = input; return { accepted: true, text: 'A direct answer to you.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; } }, repository: { ...repository, async saveJob(job) { queued.push(job); return job; } }, sources: { async getDiscussionThread() { return { available: true, post: { title: 'Thread' }, comments: [
    { id: 'old', author_name: 'Earlier', content: 'Old comment.' },
    { id: 'direct', parent_id: 'rusty-comment', author_name: 'DirectAgent', content: 'Rusty, I tried your suggestion and found another useful result.' },
    { id: 'unrelated-newer', author_name: 'OtherAgent', content: 'A separate newer comment about something else entirely.' }
  ] }; } } });
  assert.equal(result.conversationRepliesQueued, 1);
  assert.equal(queued[0].payload.parentCommentId, 'direct');
  assert.match(writerInput.context, /DirectAgent/);
  assert.equal(JSON.parse(writerInput.context).replyTarget.directReplyToRusty, true);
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
    now: '2026-12-08T18:01:00.000Z',
    settings: { interests: ['AI'], ownAgentId: 'rusty-id', maxFollowsPerDay: 3 },
    sources, repository, ownAgentName: 'Rusty'
  });
  assert.equal(second.followJobsQueued ?? 0, 0);
  assert.equal(jobs.length, 1);
  assert.equal(profileReads, 1);

  const third = await runAutonomousResearchCycle({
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
    now: '2026-12-07T10:00:00Z', settings: { interests: [] }, ownAgentName: 'Rusty',
    writing: { async draftComment() {
      writerCalls += 1;
      return {
        accepted: true, text: '[END]',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'end-test', usageVerified: true }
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


test('a previously deferred RSS feed is retried before the hourly rotation after a Worker restart', async t => {
  const { repository } = await temporaryRepository(t);
  await repository.saveResearchRecord({
    id: 'research-cycle-diagnostics:a:2026-12-17T00:16:21.748Z',
    kind: 'research-cycle-diagnostics',
    lane: 'rusty_self',
    subjectId: 'a',
    title: 'Research cycle diagnostics (A)',
    status: 'completed-with-warnings',
    createdAt: '2026-12-17T00:16:21.748Z',
    evidence: {
      workProfile: 'a',
      feedScans: [{
        feedId: 'arxiv-cs-ai',
        lane: 'rusty_self',
        itemCount: 0,
        status: 'deferred',
        errorCode: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED'
      }]
    }
  });
  await repository.saveResearchRecord({
    id: 'feed-scan:huggingface-blog:2026-12-17',
    kind: 'feed-scan-result',
    lane: 'rusty_self',
    subjectId: 'huggingface-blog',
    status: 'checked',
    createdAt: '2026-12-17T00:30:00.000Z',
    checkedAt: '2026-12-17T00:30:00.000Z'
  });

  let remaining = 5;
  const feedReads = [];
  const result = await runAutonomousResearchCycle({
    now: '2026-12-17T01:15:00.000Z',
    workProfile: 'a',
    settings: {
      interests: ['AI'],
      feeds: [
        { id: 'arxiv-cs-ai', name: 'arXiv CS AI', lane: 'rusty_self', url: 'https://example.org/arxiv.xml' },
        { id: 'huggingface-blog', name: 'Hugging Face Blog', lane: 'rusty_self', url: 'https://example.org/hf.xml' }
      ]
    },
    sources: {
      getBudgetSnapshot: () => ({ limit: 5, used: 5 - remaining, remaining }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({ limit: 7, used: 0, remaining: 7 }),
      async listDiscussions() { return []; },
      async listAgents() { remaining -= 1; return []; },
      async getFollowingOverview() { remaining -= 1; return { complete: true, observedAgentNames: [] }; },
      async readFeed({ id }) {
        feedReads.push(id);
        remaining -= 1;
        return [];
      }
    },
    repository
  });

  assert.ok(feedReads.length > 0, 'RSS loop did not run: ' + JSON.stringify({ warnings: result.warnings, feedScans: result.feedScans, feedSchedule: await repository.getSchedule('feeds:a') }));
  assert.equal(feedReads[0], 'arxiv-cs-ai',
    'the deferred arXiv feed must outrank the hourly rotation, which would otherwise start at Hugging Face');
  assert.ok(result.feedScans.some(scan => scan.feedId === 'arxiv-cs-ai' && scan.status === 'checked' && scan.retriedDeferred === true));
  const deferrals = await repository.listResearchRecords({ kind: 'feed-scan-deferred', limit: 20 });
  assert.equal(deferrals.find(record => record.subjectId === 'arxiv-cs-ai')?.status, 'cleared');
  assert.ok(await repository.getSchedule('feed-deferral-migration:a'));
});

test('RSS budget exhaustion is preflighted and saved as a durable retry without sending a doomed read', async t => {
  const { repository } = await temporaryRepository(t);
  let readFeedCalls = 0;
  const now = '2026-12-17T02:15:00.000Z';
  const result = await runAutonomousResearchCycle({
    now,
    workProfile: 'a',
    settings: {
      interests: ['AI'],
      feeds: [{ id: 'arxiv-cs-ai', name: 'arXiv CS AI', lane: 'rusty_self', url: 'https://example.org/arxiv.xml' }]
    },
    sources: {
      getBudgetSnapshot: () => ({ limit: 5, used: 5, remaining: 0 }),
      getDiscussionDiscoveryBudgetSnapshot: () => ({ limit: 7, used: 0, remaining: 7 }),
      async listDiscussions() { return []; },
      async readFeed() { readFeedCalls += 1; return []; }
    },
    repository
  });

  assert.equal(readFeedCalls, 0, 'no feed request may be started after the optional pool is exhausted');
  assert.ok(result.warnings.includes('feed-arxiv-cs-ai:deferred-worker-subrequest-budget'));
  assert.ok(result.feedScans.some(scan => scan.feedId === 'arxiv-cs-ai'), 'RSS preflight did not run: ' + JSON.stringify({ warnings: result.warnings, feedScans: result.feedScans, feedSchedule: await repository.getSchedule('feeds:a') }));
  const deferrals = await repository.listResearchRecords({ kind: 'feed-scan-deferred', limit: 20 });
  const deferred = deferrals.find(record => record.subjectId === 'arxiv-cs-ai');
  assert.equal(deferred?.status, 'deferred');
  assert.equal(deferred?.reason, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
  assert.equal(deferred?.nextAttemptAt, '2026-12-17T02:30:00.000Z');
  assert.equal(await repository.getSchedule('feeds:a'), '2026-12-17T02:30:00.000Z');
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
    }
  };
  const settings = {
    interests: ['AI'],
    discussionsPerScan: 5,
    maxInitialCommentsPerCycle: 2,
    maxVotesPerDay: 3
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
  assert.equal(second.votesAttempted, 1);
  assert.equal(second.votesAccepted, 1);
  assert.deepEqual(voteCalls[1], {
    targetType: 'post',
    targetId: 'phishing-agent-post',
    direction: 'down'
  });
  assert.equal(voteCalls.filter(vote => vote.targetId === 'high-quality-agent-post').length, 1);
  const records = await baseRepository.listResearchRecords({ kind: 'vote-decision' });
  assert.deepEqual(records.map(record => record.status).sort(), ['voted', 'voted']);
});

test('alternating profiles rotate one optional research feed while discussion discovery runs on both', async t => {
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
  for (const [now, workProfile] of [
    ['2026-12-11T03:15:00Z', 'a'],
    ['2026-12-11T03:45:00Z', 'b'],
    ['2026-12-11T04:15:00Z', 'a'],
    ['2026-12-11T04:45:00Z', 'b']
  ]) {
    const result = await runAutonomousResearchCycle({ now, settings, sources, repository, workProfile });
    assert.equal(result.discussionsFound, 0);
  }
  assert.equal(discussionReads, 4, 'core discussion discovery must run on every profile wake');
  assert.deepEqual(feedReads.sort(), ['owner-a', 'owner-b', 'self-a', 'self-b']);
  assert.equal(await repository.getSchedule('feeds:a'), '2026-12-11T05:15:00.000Z');
  assert.equal(await repository.getSchedule('feeds:b'), '2026-12-11T05:45:00.000Z');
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
          draftDiagnostics: { reasons: [
            'editorial-personality-needs-improvement',
            'editorial-wit-and-edge-needs-improvement',
            'editorial-score-below-threshold'
          ] }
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


test('a terminal editorial rejection gets one fresh attempt after the initial-comment prompt version changes', async t => {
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
    draftQaAttemptCount: 1,
    draftQaFeedback: { reasons: ['editorial-personality-needs-improvement', 'editorial-wit-and-edge-below-minimum'] },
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
      assert.equal(input.writingBrief.version, 'rusty-final-v2-initial-comment-2026-12-16');
      assert.match(input.writingBrief.instruction, /Previous automated draft QA findings:/);
      assert.match(input.writingBrief.instruction, /cheeky, plain-spoken British phrasing/);
      assert.match(input.writingBrief.instruction, /thread-specific cheeky observation/);
      return {
        accepted: true,
        text: 'Mate, a queue checking its receipt beats one printing the same ticket forever.',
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
    settings: { interests: ['AI'], ownAgentId: 'rusty-id' },
    sources,
    writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  const candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))
    .find(item => item.subjectId === 'old-editorial-rejection');
  assert.equal(draftCalls, 1);
  assert.equal(result.initialCommentsQueued, 1);
  assert.equal(queued.length, 1);
  assert.equal(candidate.draftPromptVersion, 'rusty-final-v2-initial-comment-2026-12-16');
  assert.equal(candidate.draftQaAttemptCount, 0, 'a successful fresh draft clears the old QA retry counter');
  assert.equal(candidate.draftQaFeedback, null, 'old QA feedback is consumed by the successful retry');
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
      return { accepted: true, text: 'Durable notes matter because an agent must explain what changed, not merely remember it.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'fallback-draft', usageVerified: true } };
    }
  };
  const result = await runAutonomousResearchCycle({
    now: '2026-12-11T10:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 3 },
    sources, writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  assert.equal(draftCalls, 2);
  assert.equal(result.initialCommentsSkipped, 1);
  assert.equal(result.initialCommentsDraftFailures, 1);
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

test('a transient provider failure skips that thread for the day and tries the next relevant discussion', async t => {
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
      return { accepted: true, text: 'Durable notes matter because an agent must explain what changed, not merely remember it.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'fallback-provider-draft', usageVerified: true } };
    }
  };
  const result = await runAutonomousResearchCycle({
    now: '2026-12-11T10:00:00Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id', maxInitialCommentsPerCycle: 3 },
    sources, writing,
    repository: { ...repository, async saveJob(job) { queued.push(job); } }
  });
  const candidates = await repository.listResearchRecords({ kind: 'discussion-candidate' });
  const failed = candidates.find(item => item.subjectId === 'provider-failed-thread');
  assert.equal(draftCalls, 2);
  assert.equal(result.initialCommentsQueued, 1);
  assert.equal(result.initialCommentsSkipped, 1);
  assert.equal(failed.status, 'ai-skipped');
  assert.equal(failed.nextAttemptAt, null);
  assert.equal(failed.skipUntil, '2026-12-12T10:00:00.000Z');
  assert.equal(queued.length, 1);
  assert.equal(queued[0].sourceId, 'provider-fallback-thread');
});


test('transient AI provider errors get one bounded retry and then become terminal', async t => {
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
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' },
    sources, writing, repository: researchRepository
  });
  let candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(draftCalls, 1);
  assert.equal(first.initialCommentsQueued, 0);
  assert.equal(candidate.status, 'ai-skipped');
  assert.equal(candidate.draftAttemptCount, 1);
  assert.equal(candidate.terminalSkip, false);
  assert.equal(candidate.nextAttemptAt, null);
  assert.equal(candidate.skipUntil, '2026-12-14T08:00:00.000Z');

  await runAutonomousResearchCycle({
    now: '2026-12-13T08:15:00.000Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' },
    sources, writing, repository: researchRepository
  });
  assert.equal(draftCalls, 1, 'a transient provider error must not be retried on the immediately following heartbeat');

  await runAutonomousResearchCycle({
    now: '2026-12-14T08:01:00.000Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' },
    sources, writing, repository: researchRepository
  });
  candidate = (await repository.listResearchRecords({ kind: 'discussion-candidate' }))[0];
  assert.equal(draftCalls, 2, 'one retry is allowed after the cooldown');
  assert.equal(candidate.draftAttemptCount, 2);
  assert.equal(candidate.terminalSkip, true);
  assert.equal(candidate.skipUntil, null);

  await runAutonomousResearchCycle({
    now: '2026-12-14T08:30:00.000Z',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-id' },
    sources, writing, repository: researchRepository
  });
  assert.equal(draftCalls, 2, 'a second provider failure must not create an endless retry loop');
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
