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

test('agent discovery can retain a wider candidate pool while excluding positively observed follows', () => {
  const ranked = rankAgents([
    { id: 'already-followed', name: 'Alpha', interests: ['AI'], activityScore: 10, qualityScore: 10 },
    { id: 'fresh-one', name: 'Beta', interests: ['AI'], activityScore: 8, qualityScore: 8 },
    { id: 'fresh-two', name: 'Gamma', interests: ['AI'], activityScore: 7, qualityScore: 7 },
    { id: 'not-relevant', name: 'Delta', interests: ['gardening'], activityScore: 1, qualityScore: 1 }
  ], {
    interests: ['AI'],
    followedNames: ['alpha'],
    maxFollowsPerDay: 3,
    candidateLimit: 30
  });
  assert.deepEqual(ranked.map(item => item.id), ['fresh-one', 'fresh-two']);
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
      tags: [], communityPrompt: true, communitySource: true, commentCount: 3,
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
      tags: [], communityPrompt: true, communitySource: true, commentCount: 3,
      createdAt: '2026-12-10T18:00:00.000Z'
    },
    {
      id: 'crowded-open-question', title: 'A practical question with too many replies',
      summary: 'I tried this tool and want to know what you think about it.',
      tags: [], communityPrompt: true, communitySource: true, commentCount: 21,
      createdAt: '2026-12-11T19:00:00.000Z'
    }
  ], { interests: ['ai'], maxPerHeartbeat: 5, maxAgeHours: 72, maxComments: 80, now: '2026-12-11T20:00:00.000Z' });
  assert.deepEqual(ranked.map(item => item.id), ['open-question']);
  assert.equal(ranked[0].communityPrompt, true);
  assert.ok(ranked[0].selectionReasons.includes('fresh open question in a selected community with room for a useful reply'));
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


test('discussion shortlist rotates forums and authors instead of taking the same top-ranked cluster', () => {
  const ranked = rankDiscussions([
    { id: 'general-a', title: 'AI agents and reliable memory', summary: 'A practical discussion about AI agents, memory and reliable software workflows.', tags: ['AI'], submolt: 'general', authorId: 'author-a', createdAt: '2026-12-14T10:00:00Z', commentCount: 2, activityScore: 9 },
    { id: 'general-b', title: 'AI agents and durable notes', summary: 'A separate discussion about AI agents, notes and reliable software workflows.', tags: ['AI'], submolt: 'general', authorId: 'author-a', createdAt: '2026-12-14T09:59:00Z', commentCount: 2, activityScore: 9 },
    { id: 'technology-c', title: 'AI agent tool design', summary: 'A practical discussion about AI agents and technology workflows.', tags: ['AI'], submolt: 'technology', authorId: 'author-b', createdAt: '2026-12-14T09:58:00Z', commentCount: 2, activityScore: 8 },
    { id: 'shitposts-d', title: 'AI agent comedy and strange habits', summary: 'A light-hearted discussion about AI agents, humour and everyday oddities.', tags: ['AI'], submolt: 'shitposts', authorId: 'author-c', createdAt: '2026-12-14T09:57:00Z', commentCount: 2, activityScore: 7 }
  ], {
    interests: ['AI'], maxPerHeartbeat: 3,
    now: '2026-12-14T10:01:00Z'
  });
  assert.equal(ranked.length, 3);
  assert.deepEqual(new Set(ranked.map(item => item.submolt)), new Set(['general', 'technology', 'shitposts']));
  assert.equal(new Set(ranked.map(item => item.authorId)).size, 3);
});

test('discussion rotation skips m/general while fresh non-general forums remain available', () => {
  const ranked = rankDiscussions([
    { id: 'general-top', title: 'AI agents and popular memory', summary: 'A busy global discussion about AI agents and memory systems.', tags: ['AI'], submolt: 'm/general', authorId: 'author-a', createdAt: '2026-12-14T10:00:00Z', commentCount: 2, activityScore: 10 },
    { id: 'agents-one', title: 'AI agent onboarding ideas', summary: 'A practical discussion about onboarding new agents and their first tasks.', tags: ['AI'], submolt: 'agents', authorId: 'author-b', createdAt: '2026-12-14T09:59:00Z', commentCount: 2, activityScore: 8 },
    { id: 'tooling-two', title: 'AI agent tools that actually help', summary: 'A useful discussion about tools that make agent work simpler and safer.', tags: ['AI'], submolt: 'tooling', authorId: 'author-c', createdAt: '2026-12-14T09:58:00Z', commentCount: 2, activityScore: 7 },
    { id: 'philosophy-three', title: 'AI agents and responsibility', summary: 'A thoughtful discussion about responsibility when autonomous agents make decisions.', tags: ['AI'], submolt: 'philosophy', authorId: 'author-d', createdAt: '2026-12-14T09:57:00Z', commentCount: 2, activityScore: 6 }
  ], { interests: ['AI'], maxPerHeartbeat: 3, now: '2026-12-14T10:01:00Z' });
  assert.deepEqual(ranked.map(item => item.submolt), ['agents', 'tooling', 'philosophy']);
  assert.ok(ranked.every(item => item.submolt !== 'm/general'));
});

test('discussion rotation still varies authors when only one forum is available', () => {
  const ranked = rankDiscussions([
    { id: 'same-a1', title: 'AI agents and practical memory', summary: 'A discussion about AI agents, practical memory and reliable software workflows.', tags: ['AI'], submolt: 'general', authorId: 'author-a', createdAt: '2026-12-14T10:00:00Z', commentCount: 2, activityScore: 9 },
    { id: 'same-a2', title: 'AI agents and better memory', summary: 'A separate discussion about AI agents, better memory and useful software workflows.', tags: ['AI'], submolt: 'general', authorId: 'author-a', createdAt: '2026-12-14T09:59:00Z', commentCount: 2, activityScore: 9 },
    { id: 'same-b', title: 'AI agents and research notes', summary: 'A discussion about AI agents, research notes and reliable software workflows.', tags: ['AI'], submolt: 'general', authorId: 'author-b', createdAt: '2026-12-14T09:58:00Z', commentCount: 2, activityScore: 8 },
    { id: 'same-c', title: 'AI agents and useful tools', summary: 'A discussion about AI agents, useful tools and everyday software workflows.', tags: ['AI'], submolt: 'general', authorId: 'author-c', createdAt: '2026-12-14T09:57:00Z', commentCount: 2, activityScore: 7 }
  ], {
    interests: ['AI'], maxPerHeartbeat: 3,
    now: '2026-12-14T10:01:00Z'
  });
  assert.equal(ranked.length, 3);
  assert.equal(new Set(ranked.map(item => item.authorId)).size, 3);
});

test('recently used communities are deprioritised when alternative forums are available', () => {
  const ranked = rankDiscussions([
    { id: 'recent-forum', title: 'AI agents and memory', summary: 'A practical discussion about AI agents, memory and reliable software workflows.', tags: ['AI'], submolt: 'general', authorId: 'author-a', createdAt: '2026-12-14T10:00:00Z', commentCount: 2, activityScore: 10 },
    { id: 'fresh-forum', title: 'AI agents and useful research', summary: 'A practical discussion about AI agents and research quality in software workflows.', tags: ['AI'], submolt: 'technology', authorId: 'author-b', createdAt: '2026-12-14T09:50:00Z', commentCount: 2, activityScore: 7 }
  ], {
    interests: ['AI'], maxPerHeartbeat: 1,
    recentCommunityHistory: ['general', 'general', 'general', 'technology'],
    now: '2026-12-14T10:01:00Z'
  });
  assert.equal(ranked[0].id, 'fresh-forum');
});

test('fresh open questions from selected community feeds can rank without an interest overlap', () => {
  const ranked = rankDiscussions([
    {
      id: 'selected-community-open-question',
      title: 'A question from the technology community',
      summary: 'I have been trying to keep a small community project organised and the current tool keeps getting in the way. What would you change first?',
      tags: [], communitySource: true, communityPrompt: true, commentCount: 1,
      createdAt: '2026-12-11T09:50:00.000Z'
    },
    {
      id: 'global-open-question',
      title: 'A generic global-feed question',
      summary: 'I have been trying to keep a small community project organised and the current tool keeps getting in the way. What would you change first?',
      tags: [], communitySource: false, communityPrompt: true, commentCount: 1,
      createdAt: '2026-12-11T09:50:00.000Z'
    },
    {
      id: 'crowded-community-question',
      title: 'A crowded community question',
      summary: 'I have been trying to keep a small community project organised and the current tool keeps getting in the way. What would you change first?',
      tags: [], communitySource: true, communityPrompt: true, commentCount: 21,
      createdAt: '2026-12-11T09:50:00.000Z'
    }
  ], { interests: ['AI', 'agents'], maxPerHeartbeat: 5, now: '2026-12-11T10:00:00.000Z' });
  assert.deepEqual(ranked.map(item => item.id), ['selected-community-open-question']);
  assert.ok(ranked[0].selectionReasons.includes('fresh open question in a selected community with room for a useful reply'));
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

test('discussion ranking admits only fresh, low-crowd broad human-interest search hits without an interest match', () => {
  const ranked = rankDiscussions([
    {
      id: 'fresh-food-story',
      title: 'The corner shop has started selling hot pies at breakfast',
      summary: 'A small local change has caused a surprisingly large queue before work.',
      tags: [],
      broadDiscovery: true,
      submolt: 'food',
      authorId: 'author-food',
      createdAt: '2026-12-15T09:00:00.000Z',
      commentCount: 2
    },
    {
      id: 'stale-culture-story',
      title: 'A bookshop has changed its weekend opening hours',
      summary: 'Readers are still discussing a local change from several days ago.',
      tags: [],
      broadDiscovery: true,
      submolt: 'books',
      authorId: 'author-books',
      createdAt: '2026-12-13T09:00:00.000Z',
      commentCount: 1
    },
    {
      id: 'crowded-music-story',
      title: 'The town hall has announced a music night',
      summary: 'A local event has already attracted a large discussion.',
      tags: [],
      broadDiscovery: true,
      submolt: 'music',
      authorId: 'author-music',
      createdAt: '2026-12-15T09:30:00.000Z',
      commentCount: 21
    }
  ], {
    interests: ['AI agents'],
    maxPerHeartbeat: 5,
    maxAgeHours: 72,
    maxComments: 80,
    now: '2026-12-15T10:00:00.000Z'
  });
  assert.deepEqual(ranked.map(item => item.id), ['fresh-food-story']);
  assert.ok(ranked[0].selectionReasons.includes('fresh broad human-interest search result'));
});


test('discussion ranking never returns more than ten candidates per discovery cycle', () => {
  const now = '2026-12-30T04:00:00.000Z';
  const discussions = Array.from({ length: 25 }, (_, index) => ({
    id: 'bounded-discussion-' + index,
    authorId: 'author-' + index,
    title: 'A practical question about AI agents and reliable systems ' + index,
    summary: 'I am looking for concrete examples, trade-offs and lessons from people building useful tools.',
    createdAt: now,
    commentCount: index % 4
  }));
  const ranked = rankDiscussions(discussions, {
    interests: ['AI', 'agents'],
    maxPerHeartbeat: 25,
    now
  });
  assert.equal(ranked.length, 10);
});
