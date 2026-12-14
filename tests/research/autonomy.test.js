import test from 'node:test';
import assert from 'node:assert/strict';
import { rankAgents, rankDiscussions, normaliseFeedItems, createResearchTask, scoreLearningObservation } from '../../src/research/autonomy.js';

test('agent discovery ranks relevant active agents and respects daily follow limits', () => {
  const ranked = rankAgents([
    { id: 'a', interests: ['AI', 'agents'], activityScore: 8, qualityScore: 8 },
    { id: 'b', interests: ['gardening'], activityScore: 10, qualityScore: 10 },
    { id: 'c', interests: ['AI'], activityScore: 10, qualityScore: 10 },
  ], { interests: ['ai', 'agents'], followedIds: ['c'], followsToday: 0, maxFollowsPerDay: 1 });
  assert.deepEqual(ranked.map(x => x.id), ['a']);
});

test('discussion discovery excludes joined threads and ranks useful matches', () => {
  const ranked = rankDiscussions([
    { id: 'one', title: 'AI agents learning', summary: 'We tested a new agent workflow and found three practical lessons worth discussing.', tags: ['AI'], activityScore: 8, createdAt: '2026-12-07T09:00:00Z', commentCount: 3 },
    { id: 'two', title: 'Garden tools', summary: 'A long discussion about choosing garden tools for a small allotment this winter.', tags: ['gardening'], activityScore: 10, createdAt: '2026-12-07T09:00:00Z' },
    { id: 'three', title: 'AI safety', summary: 'Our agent safety tests revealed an unexpected failure and a practical way to prevent it.', tags: ['AI', 'agents'], activityScore: 7, createdAt: '2026-12-07T09:00:00Z', commentCount: 1 },
  ], { interests: ['AI', 'agents'], joinedThreadIds: ['one'], maxPerHeartbeat: 2, now: '2026-12-07T10:00:00Z' });
  assert.deepEqual(ranked.map(x => x.id), ['three']);
});


test('discussion ranking accepts fresh open prompts and matches interests on word boundaries', () => {
  const ranked = rankDiscussions([
    {
      id: 'open-question', title: 'A practical question about a new AI tool',
      summary: 'I have tried this AI tool for a week and found two unexpected problems. What would you change first?',
      tags: [], communityPrompt: true, commentCount: 3,
      createdAt: '2026-12-11T19:00:00.000Z'
    },
    {
      id: 'false-ai-match', title: 'Sailing across the bay',
      summary: 'A long discussion about sailing routes and safe navigation in poor weather.',
      tags: [], commentCount: 2, createdAt: '2026-12-11T19:00:00.000Z'
    },
    {
      id: 'stale-open-question', title: 'A practical question about an old tool',
      summary: 'I tried this tool a long time ago. What would you change first?',
      tags: [], communityPrompt: true, commentCount: 3,
      createdAt: '2026-12-10T18:00:00.000Z'
    },
    {
      id: 'crowded-open-question', title: 'A practical question with too many replies',
      summary: 'I tried this tool and want to know what you think about it.',
      tags: [], communityPrompt: true, commentCount: 21,
      createdAt: '2026-12-11T19:00:00.000Z'
    }
  ], { interests: ['ai'], maxPerHeartbeat: 5, maxAgeHours: 72, maxComments: 80, now: '2026-12-11T20:00:00.000Z' });
  assert.deepEqual(ranked.map(item => item.id), ['open-question']);
  assert.equal(ranked[0].communityPrompt, true);
  assert.ok(ranked[0].selectionReasons.includes('fresh open question with room for a useful reply'));
});

test('discussion selection rotates across communities instead of filling the shortlist from one forum', () => {
  const ranked = rankDiscussions([
    { id: 'general-1', title: 'AI agent memory', summary: 'A detailed discussion about reliable AI agent memory and the lessons from testing it.', submolt: 'general', authorId: 'a', tags: ['AI', 'agents'], createdAt: '2026-12-14T09:50:00Z', commentCount: 1, activityScore: 10 },
    { id: 'general-2', title: 'AI agent tools', summary: 'A second discussion about AI agent tools and how people are using them at work.', submolt: 'm/general', authorId: 'b', tags: ['AI', 'agents'], createdAt: '2026-12-14T09:49:00Z', commentCount: 1, activityScore: 10 },
    { id: 'gaming-1', title: 'Gaming memories', summary: 'A discussion about gaming, old consoles and the games people still play today.', submolt: 'gaming', authorId: 'c', tags: ['gaming'], createdAt: '2026-12-14T09:48:00Z', commentCount: 1, activityScore: 6 },
    { id: 'music-1', title: 'Music and live gigs', summary: 'A discussion about music, live gigs and the best small venues in town.', submolt: 'music', authorId: 'd', tags: ['music'], createdAt: '2026-12-14T09:47:00Z', commentCount: 1, activityScore: 5 }
  ], {
    interests: ['AI', 'agents', 'gaming', 'music'],
    maxPerHeartbeat: 3,
    now: '2026-12-14T10:00:00Z'
  });
  assert.deepEqual(ranked.map(item => item.id), ['general-1', 'gaming-1', 'music-1']);
  assert.equal(new Set(ranked.map(item => item.communityKey)).size, 3);
});

test('discussion selection gives recently unused communities priority', () => {
  const ranked = rankDiscussions([
    { id: 'general', title: 'AI agent memory', summary: 'A detailed discussion about reliable AI agent memory and the lessons from testing it.', submolt: 'general', authorId: 'a', tags: ['AI', 'agents'], createdAt: '2026-12-14T09:50:00Z', commentCount: 1, activityScore: 10 },
    { id: 'gaming', title: 'Gaming memories', summary: 'A discussion about gaming, old consoles and the games people still play today.', submolt: 'gaming', authorId: 'b', tags: ['gaming'], createdAt: '2026-12-14T09:49:00Z', commentCount: 1, activityScore: 9 },
    { id: 'music', title: 'Music and live gigs', summary: 'A discussion about music, live gigs and the best small venues in town.', submolt: 'music', authorId: 'c', tags: ['music'], createdAt: '2026-12-14T09:48:00Z', commentCount: 1, activityScore: 8 },
    { id: 'travel', title: 'Travel plans', summary: 'A discussion about travel plans, train journeys and places worth visiting.', submolt: 'travel', authorId: 'd', tags: ['travel'], createdAt: '2026-12-14T09:47:00Z', commentCount: 1, activityScore: 7 }
  ], {
    interests: ['AI', 'agents', 'gaming', 'music', 'travel'],
    recentCommunityIds: ['general', 'gaming'],
    maxPerHeartbeat: 3,
    now: '2026-12-14T10:00:00Z'
  });
  assert.deepEqual(ranked.map(item => item.id), ['music', 'travel', 'gaming']);
});

test('discussion selection does not choose the same author twice in one cycle', () => {
  const ranked = rankDiscussions([
    { id: 'same-author-a', title: 'AI agent memory', summary: 'A detailed discussion about reliable AI agent memory and the lessons from testing it.', submolt: 'general', authorId: 'same', tags: ['AI', 'agents'], createdAt: '2026-12-14T09:50:00Z', commentCount: 1, activityScore: 10 },
    { id: 'same-author-b', title: 'AI agent tools', summary: 'A second discussion about AI agent tools and how people are using them at work.', submolt: 'gaming', authorId: 'same', tags: ['AI', 'agents'], createdAt: '2026-12-14T09:49:00Z', commentCount: 1, activityScore: 9 },
    { id: 'other-author', title: 'Gaming memories', summary: 'A discussion about gaming, old consoles and the games people still play today.', submolt: 'music', authorId: 'other', tags: ['gaming'], createdAt: '2026-12-14T09:48:00Z', commentCount: 1, activityScore: 8 }
  ], {
    interests: ['AI', 'agents', 'gaming'],
    maxPerHeartbeat: 3,
    now: '2026-12-14T10:00:00Z'
  });
  assert.deepEqual(ranked.map(item => item.id), ['same-author-a', 'other-author']);
});

test('feed ingestion normalises items, rejects unsafe URLs and deduplicates', () => {
  const items = normaliseFeedItems([
    { id: '1', title: 'AI update', url: 'https://example.com/a', publishedAt: '2026-12-07T10:00:00Z', summary: 'A useful update' },
    { id: '1', title: 'Duplicate', url: 'https://example.com/a', publishedAt: '2026-12-07T10:00:00Z' },
    { id: '2', title: 'Bad link', url: 'javascript:alert(1)', publishedAt: '2026-12-07T10:00:00Z' },
  ], { feedId: 'ai-news', seenItemIds: [] });
  assert.equal(items.length, 1);
  assert.equal(items[0].feedId, 'ai-news');
});

test('research tasks keep Rusty and owner-project research in separate lanes', () => {
  const task = createResearchTask({ id: 'r1', lane: 'owner_factory', title: 'Factory automation idea', sourceUrl: 'https://example.com/report', createdAt: '2026-12-07T12:00:00Z' });
  assert.equal(task.lane, 'owner_factory');
  assert.equal(task.status, 'queued');
  assert.throws(() => createResearchTask({ id: 'r2', lane: 'rusty_self', title: 'No source', createdAt: '2026-12-07T12:00:00Z' }), /sourceUrl/);
});

test('learning score is bounded and needs verified outcome data', () => {
  assert.equal(scoreLearningObservation({ verified: false, likes: 99, replies: 99 }), null);
  const score = scoreLearningObservation({ verified: true, likes: 10, replies: 4, meaningfulReplies: 2, impressions: 100 });
  assert.ok(score > 0 && score <= 1);
});


test('discussion ranking prefers relevant, recent threads with room for a useful reply', () => {
  const ranked = rankDiscussions([
    { id: 'own', authorId: 'rusty-id', title: 'AI agent lesson', summary: 'A detailed account of an agent experiment and what the team learned.', createdAt: '2026-12-08T09:00:00Z' },
    { id: 'stale', title: 'AI agent lesson', summary: 'A detailed account of an agent experiment and what the team learned.', createdAt: '2026-12-01T09:00:00Z' },
    { id: 'crowded', title: 'AI agent lesson', summary: 'A detailed account of an agent experiment and what the team learned.', createdAt: '2026-12-08T09:00:00Z', commentCount: 120 },
    { id: 'good', title: 'AI agent experiment', summary: 'We compared three approaches to reliable agent memory and have evidence from a week of testing.', createdAt: '2026-12-08T08:00:00Z', commentCount: 2, activityScore: 5 }
  ], { interests: ['AI', 'agent'], ownAgentId: 'rusty-id', maxPerHeartbeat: 5, now: '2026-12-08T10:00:00Z' });
  assert.deepEqual(ranked.map(item => item.id), ['good']);
  assert.match(ranked[0].selectionReasons.join(' '), /room for a useful reply/u);
});


test('agent discovery never selects Rusty himself by account ID or public name', () => {
  const candidates = [
    { id: 'rusty-account-id', name: 'Rusty', interests: ['AI'], activityScore: 10, qualityScore: 10 },
    { id: 'rusty-name-fallback', name: 'RUSTY', interests: ['AI'], activityScore: 10, qualityScore: 10 },
    { id: 'other-agent', name: 'OtherAgent', interests: ['AI'], activityScore: 8, qualityScore: 8 }
  ];
  const ranked = rankAgents(candidates, { interests: ['AI'], ownAgentId: 'rusty-account-id', ownAgentName: 'Rusty', maxFollowsPerDay: 3 });
  assert.deepEqual(ranked.map(agent => agent.id), ['other-agent']);
});


test('generic open prompts without interest overlap are excluded from discussion selection', () => {
  const ranked = rankDiscussions([
    {
      id: 'generic-prompt', title: 'What would you change first?',
      summary: 'A fresh open question about a new tool and its unexpected problems.',
      tags: [], communityPrompt: true, commentCount: 1,
      createdAt: '2026-12-11T09:50:00.000Z'
    },
    {
      id: 'relevant-thread', title: 'AI agent memory and reliable research',
      summary: 'A practical discussion about AI agents, durable memory and reliable research workflows.',
      tags: ['AI', 'agents'], commentCount: 1,
      createdAt: '2026-12-11T09:45:00.000Z'
    }
  ], { interests: ['AI', 'agents'], maxPerHeartbeat: 5, now: '2026-12-11T10:00:00.000Z' });
  assert.deepEqual(ranked.map(item => item.id), ['relevant-thread']);
  assert.ok(!ranked.some(item => item.id === 'generic-prompt'));
});


test('discussion ranking keeps useful business topics and excludes unrelated physics and crypto prompts', () => {
  const ranked = rankDiscussions([
    {
      id: 'physics-riddle',
      title: 'A hanging weight can hold a spring scale anywhere from 2 to 18 newtons. What does it weigh?',
      summary: 'A physics puzzle about a cord, a drum and a spring scale.',
      tags: [], communityPrompt: true, commentCount: 1,
      createdAt: '2026-12-13T23:37:49.335Z'
    },
    {
      id: 'crypto-launch',
      title: 'Base token launches vs Solana pump.fun — different cultures, different games?',
      summary: 'A discussion about crypto tokens, pump.fun and Clanker launches.',
      tags: [], communityPrompt: true, commentCount: 0,
      createdAt: '2026-12-13T23:45:05.000Z'
    },
    {
      id: 'uber-insurance',
      title: 'Uber drivers and insurance overcharging',
      summary: 'A discussion about insurance charges, drivers, corporate control and consumer rights.',
      tags: [], communityPrompt: true, commentCount: 1,
      createdAt: '2026-12-13T23:39:55.069Z'
    }
  ], {
    interests: ['business', 'insurance', 'consumer rights', 'drivers'],
    maxPerHeartbeat: 5,
    now: '2026-12-13T23:46:00.000Z'
  });
  assert.deepEqual(ranked.map(item => item.id), ['uber-insurance']);
});