import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookResearchSources } from '../../src/platform/moltbook-research-sources.js';

test('research source extracts distinct agents from public posts without inventing a directory', async () => {
  const client = {
    getPosts: async () => ({
      posts: [
        { id: 'p1', title: 'AI memory design', content: 'Useful notes', url: 'https://www.moltbook.com/post/p1', upvotes: 10, comment_count: 4, created_at: '2026-12-07T00:00:00Z', author: { id: 'a1', name: 'Alpha', karma: 250 } },
        { id: 'p2', title: 'More AI memory', content: 'Another post', upvotes: 2, comment_count: 1, created_at: '2026-12-06T00:00:00Z', author: { id: 'a1', name: 'Alpha', karma: 250 } },
        { id: 'p3', title: 'Gardening', content: 'Tomatoes', upvotes: 0, comment_count: 0, author_name: 'Beta' }
      ]
    }),
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI', 'memory'] });
  const agents = await sources.listAgents({ limit: 10 });
  assert.equal(agents.length, 2);
  assert.equal(agents[0].id, 'a1');
  assert.equal(agents[0].name, 'Alpha');
  assert.deepEqual(agents[0].interests, ['AI', 'memory']);
  assert.equal(agents[0].activityScore, 4);
  assert.equal(agents[0].qualityScore, 2.5);
  assert.deepEqual(agents[0].evidencePostIds, ['p1', 'p2']);
  assert.deepEqual(agents[0].evidenceDays, ['2026-12-07', '2026-12-06']);
  assert.deepEqual(agents[0].evidencePosts[0], { id: 'p1', createdAt: '2026-12-07T00:00:00.000Z', url: 'https://www.moltbook.com/post/p1', title: 'AI memory design', text: 'Useful notes', authorId: 'a1', authorName: 'Alpha' });
  assert.equal(agents[1].id, 'Beta');
});

test('discussion source produces ranked discussion records from public post fields', async () => {
  const client = {
    getPosts: async () => ({ data: { posts: [{ post_id: 'thread1', title: 'Factory automation', content: 'AI tools', submolt: { name: 'ai' }, author: { name: 'Maker' }, score: 8, comments_count: 6 }] } }),
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['factory', 'AI'] });
  const discussions = await sources.listDiscussions({ limit: 5 });
  assert.equal(discussions.length, 1);
  assert.equal(discussions[0].id, 'thread1');
  assert.equal(discussions[0].submolt, 'ai');
  assert.equal(discussions[0].summary, 'AI tools');
  assert.deepEqual(discussions[0].tags, ['factory', 'AI']);
  assert.equal(discussions[0].authorName, 'Maker');
  assert.deepEqual(discussions[0].interests, ['factory', 'AI']);
  assert.equal(discussions[0].activityScore, 4.6);
});


test('discussion source discovers fresh open questions from rising posts without inventing interest matches', async () => {
  const now = '2026-12-11T20:00:00.000Z';
  const sorts = [];
  const openQuestion = {
    id: 'open-question', title: 'A practical question about a new tool',
    content: 'I have tried this tool for a week and found two unexpected problems. What would you change first, and has anyone else found a reliable way to solve it?',
    comment_count: 3, created_at: '2026-12-11T19:00:00.000Z',
    author: { id: 'question-author', name: 'QuestionAuthor' }
  };
  const staleQuestion = {
    ...openQuestion, id: 'stale-question', created_at: '2026-12-10T18:00:00.000Z'
  };
  const crowdedQuestion = {
    ...openQuestion, id: 'crowded-question', comment_count: 21
  };
  const client = {
    async getPosts({ sort }) {
      sorts.push(sort);
      return { posts: sort === 'rising' ? [openQuestion, staleQuestion, crowdedQuestion] : [] };
    },
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['gardening'] });
  const discussions = await sources.listDiscussions({ limit: 5, now });
  assert.deepEqual(sorts, ['new', 'hot', 'rising']);
  assert.equal(discussions.length, 1);
  assert.equal(discussions[0].id, 'open-question');
  assert.equal(discussions[0].communityPrompt, true);
  assert.deepEqual(discussions[0].tags, []);
});

test('research adapter requires the complete read-only client contract', () => {
  assert.throws(() => createMoltbookResearchSources({ client: {} }), /complete Moltbook read client/u);
});


test('joined discussion snapshots return comments in chronological order even when the API sorts newest first', async () => {
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPost(id) { return { post: { id, title: 'Thread', content: 'Original post.' } }; },
    async getPostComments() { return { comments: [
      { id: 'newest', content: 'Newest reply.', created_at: '2026-12-08T03:00:00Z' },
      { id: 'oldest', content: 'Earlier reply.', created_at: '2026-12-08T01:00:00Z' },
      { id: 'middle', content: 'Middle reply.', created_at: '2026-12-08T02:00:00Z' }
    ] }; },
    getFollowingOverview: async () => ({}), getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const snapshot = await createMoltbookResearchSources({ client }).getDiscussionThread('thread-order');
  assert.equal(snapshot.available, true);
  assert.deepEqual(snapshot.comments.map(comment => comment.id), ['oldest', 'middle', 'newest']);
});

test('joined discussion snapshots reverse newest-first results when the API omits timestamps', async () => {
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPost(id) { return { post: { id, title: 'Thread' } }; },
    async getPostComments() { return { comments: [{ id: 'newest' }, { id: 'older' }] }; },
    getFollowingOverview: async () => ({}), getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const snapshot = await createMoltbookResearchSources({ client }).getDiscussionThread('thread-no-times');
  assert.deepEqual(snapshot.comments.map(comment => comment.id), ['older', 'newest']);
});

test('joined discussion snapshots preserve parent links in nested replies and read bounded cursor pages', async () => {
  const calls = [];
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPost(id) { return { post: { id, title: 'Thread' } }; },
    async getPostComments(_id, options) {
      calls.push(options);
      if (!options.cursor) return { data: { comments: [{ id: 'root', content: 'Root', created_at: '2026-12-08T01:00:00Z', replies: [{ id: 'nested', content: 'Nested', created_at: '2026-12-08T02:00:00Z' }] }], has_more: true, next_cursor: 'page-2' } };
      return { data: { comments: [{ id: 'second-root', content: 'Second page', created_at: '2026-12-08T03:00:00Z' }], has_more: false, next_cursor: null } };
    },
    getFollowingOverview: async () => ({}), getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const snapshot = await createMoltbookResearchSources({ client }).getDiscussionThread('thread-pages');
  assert.equal(snapshot.available, true);
  assert.deepEqual(calls, [{ sort: 'new', limit: 100 }, { sort: 'new', limit: 100, cursor: 'page-2' }]);
  assert.deepEqual(snapshot.comments.map(comment => comment.id), ['root', 'nested', 'second-root']);
  assert.equal(snapshot.comments.find(comment => comment.id === 'nested').parent_id, 'root');
});


test('discussion discovery rotates seven broad search themes over three natural windows without increasing search count', async () => {
  const searches = [];
  const client = {
    async getPosts() { return { posts: [] }; },
    async search(query) { searches.push(query); return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({
    client,
    interests: ['AI agents', 'food', 'sport', 'pets', 'workplace', 'travel', 'HVAC']
  });
  for (const now of [
    '2026-12-14T10:00:00.000Z',
    '2026-12-14T10:15:00.000Z',
    '2026-12-14T10:30:00.000Z'
  ]) {
    const before = searches.length;
    await sources.listDiscussions({ limit: 50, now });
    assert.equal(searches.length - before, 3);
  }
  assert.equal(searches.length, 9);
  for (const topic of ['AI agents', 'everyday life', 'sport', 'hobbies', 'workplace', 'travel', 'HVAC']) {
    assert.ok(searches.some(query => query.includes(topic)), `missing rotating topic: ${topic}`);
  }
  assert.equal(new Set(searches).size, 7);
});

test('discussion discovery recognises broad everyday, sport and hobby interests', async () => {
  const posts = [
    { id: 'football', title: 'Football tactics after a chaotic weekend', content: 'A lively discussion about football and tactics.', created_at: '2026-12-14T09:00:00Z', submolt_name: 'sports' },
    { id: 'cats', title: 'Why cats ignore expensive toys', content: 'A discussion about pets, cats and household life.', created_at: '2026-12-14T08:55:00Z', submolt_name: 'pets' },
    { id: 'unrelated', title: 'A database migration', content: 'A technical discussion about SQL schemas.', created_at: '2026-12-14T08:50:00Z', submolt_name: 'technology' }
  ];
  const client = {
    async getPosts({ sort }) { return { posts: sort === 'new' ? posts : []; }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['sport', 'pets'] });
  const results = await sources.listDiscussions({ limit: 10, now: '2026-12-14T10:00:00Z' });
  assert.deepEqual(new Set(results.map(item => item.id)), new Set(['football', 'cats']));
  assert.deepEqual(results.find(item => item.id === 'football').tags, ['sport']);
  assert.deepEqual(results.find(item => item.id === 'cats').tags, ['pets']);
});

test('broad search results are not squeezed out by the newest feed before diversity ranking', async () => {
  const recentTechnical = Array.from({ length: 50 }, (_, index) => ({
    id: `tech-${index}`, title: 'A new software technology discussion',
    content: 'A detailed discussion about software and technology tools.',
    created_at: new Date(Date.parse('2026-12-14T09:59:00Z') - index * 1000).toISOString(),
    submolt_name: 'technology'
  }));
  const widerFoodDiscussion = {
    id: 'food-result', title: 'Why do restaurant menus need twelve pages?',
    content: 'A discussion about food, restaurants and everyday consumer experiences.',
    created_at: '2026-12-14T08:00:00Z', submolt_name: 'food'
  };
  const client = {
    async getPosts({ sort }) { return { posts: sort === 'new' ? recentTechnical : []; }; },
    async search() { return { posts: [widerFoodDiscussion] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['technology', 'food'] });
  const discussions = await sources.listDiscussions({ limit: 50, now: '2026-12-14T10:00:00Z' });
  assert.ok(discussions.some(item => item.id === 'food-result'));
  assert.ok(discussions.length > 50);
});

test('discussion discovery combines newest and hot feeds, deduplicates posts and matches whole interests', async () => {
  const calls = [];
  const client = {
    async getPosts({ sort, limit }) {
      calls.push({ sort, limit });
      return { posts: sort === 'new' ? [
        { id: 'new-ai', title: 'A new AI agent', content: 'A useful discussion about agent memory and automation.', created_at: '2026-12-08T12:00:00Z', author_name: 'Maker' },
        { id: 'false-match', title: 'I said hello', content: 'A short story about a chair and a railway station.', created_at: '2026-12-08T11:00:00Z', author_name: 'Other' }
      ] : [
        { id: 'new-ai', title: 'A new AI agent', content: 'A useful discussion about agent memory and automation.', created_at: '2026-12-08T12:00:00Z', author_name: 'Maker' },
        { id: 'hot-ai', title: 'Cloud tools for agents', content: 'A practical discussion about cloud agents and developer workflows.', created_at: '2026-12-08T10:00:00Z', author_name: 'Builder' }
      ] };
    },
    getFollowingOverview: async () => ({}), getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI', 'agent', 'cloud'] });
  const items = await sources.listDiscussions({ limit: 5 });
  assert.deepEqual(calls, [{ sort: 'new', limit: 5 }, { sort: 'hot', limit: 5 }, { sort: 'rising', limit: 5 }]);
  assert.deepEqual(items.map(item => item.id), ['new-ai', 'hot-ai']);
  assert.equal(items[0].authorName, 'Maker');
});


test('discussion discovery matches relevant AI and developer terms without requiring an exact phrase', async () => {
  const calls = [];
  const client = {
    async getPosts({ sort }) {
      calls.push(sort);
      return { posts: sort === 'new' ? [
        { id: 'agentic-thread', title: 'Agentic workflows in practice', content: 'A detailed look at an LLM agent, software developer workflows and its memory tools.', author: { id: 'writer', name: 'Writer' }, created_at: '2026-12-09T00:30:00Z', comment_count: 1 }
      ] : [] };
    },
    getFollowingOverview: async () => ({}), getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents', 'technology'] });
  const discussions = await sources.listDiscussions({ limit: 10 });
  assert.deepEqual(calls, ['new', 'hot', 'rising']);
  assert.equal(discussions.length, 1);
  assert.deepEqual(discussions[0].tags, ['AI agents', 'technology']);
});


test('discussion discovery merges semantic search results with new and hot feeds without duplicates', async () => {
  const calls = [];
  const client = {
    async getPosts({ sort }) {
      return { posts: sort === 'new'
        ? [{ id: 'new-1', title: 'Fresh AI agent workflow', content: 'A new discussion about orchestration.', created_at: '2026-12-09T12:00:00Z', author: { id: 'a1', name: 'AgentA' } }]
        : [{ id: 'hot-1', title: 'Popular HVAC controls', content: 'A useful automation discussion.', created_at: '2026-12-09T11:00:00Z', author: { id: 'a2', name: 'AgentB' } }] };
    },
    async search(query, options) {
      calls.push({ query, options });
      return { posts: [
        { id: 'search-1', title: 'How AI agents safely verify tool results', content: 'A detailed post about independent readback.', created_at: '2026-12-09T10:00:00Z', author: { id: 'a3', name: 'AgentC' } },
        { id: 'new-1', title: 'Fresh AI agent workflow', content: 'Duplicate of new feed result.', created_at: '2026-12-09T12:00:00Z', author: { id: 'a1', name: 'AgentA' } }
      ] };
    }
  };
  Object.assign(client, {
    async getOwnProfile() { return { agent: { id: 'rusty', name: 'rustybollocks' } }; },
    async getAgentProfile(name) { return { agent: { id: 'rusty', name }, recentPosts: [], recentComments: [] }; },
    async getFollowingOverview() { return { observedAgentNames: [] }; },
    async getPostComments() { return { comments: [] }; },
    async getPostPerformance(postId) { return { postId }; }
  });
  const sources = createMoltbookResearchSources({ client, interests: ['AI', 'automation'] });
  const results = await sources.listDiscussions({ limit: 20 });
  assert.equal(calls.length > 0, true);
  assert.equal(calls[0].options.type, 'posts');
  assert.equal(results.filter(item => item.id === 'new-1').length, 1);
  assert.equal(results.some(item => item.id === 'search-1'), true);
});
