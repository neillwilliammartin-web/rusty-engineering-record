import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookResearchSources, planDiscussionDiscoverySources } from '../../src/platform/moltbook-research-sources.js';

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

test('agent discovery rotates new, hot and rising across due scans without spending three requests at once', async () => {
  const sorts = [];
  const post = (id, authorId, authorName, createdAt) => ({
    id, title: 'AI agent notes', content: 'A useful AI agent observation',
    created_at: createdAt, author: { id: authorId, name: authorName, karma: 500 }
  });
  const client = {
    async getPosts({ sort, limit }) {
      sorts.push(sort);
      assert.equal(limit, 5);
      if (sort === 'new') return { posts: [post('new-1', 'new-agent', 'NewAgent', '2026-12-14T10:00:00Z')] };
      if (sort === 'hot') return { posts: [
        post('new-1', 'new-agent', 'NewAgent', '2026-12-14T10:00:00Z'),
        post('hot-1', 'hot-agent', 'HotAgent', '2026-12-14T09:00:00Z')
      ] };
      return { posts: [post('rising-1', 'rising-agent', 'RisingAgent', '2026-12-14T11:00:00Z')] };
    },
    getFollowingOverview: async () => ({ observedAgentNames: [] }),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI', 'agents'] });
  const start = Date.parse('2026-12-14T12:00:00.000Z');
  const scans = [];
  for (let index = 0; index < 3; index += 1) {
    scans.push(await sources.listAgents({ limit: 5, now: start + index * 2 * 60 * 60_000 }));
  }
  const agents = scans.flat();
  assert.deepEqual(sorts, ['new', 'hot', 'rising']);
  assert.deepEqual(agents.map(agent => agent.id), ['new-agent', 'new-agent', 'hot-agent', 'rising-agent']);
  assert.deepEqual(agents[0].evidencePostIds, ['new-1']);
  assert.equal(agents[0].evidencePosts.length, 1);
});

test('an unavailable rotating agent feed is deferred to the next scan rather than spending the other two requests', async () => {
  const sorts = [];
  const client = {
    async getPosts({ sort }) {
      sorts.push(sort);
      if (sort === 'new') throw new Error('temporary feed failure');
      return { posts: [{ id: sort + '-1', title: 'AI', content: 'AI agent', author: { id: sort + '-agent', name: sort + 'Agent' } }] };
    },
    getFollowingOverview: async () => ({ observedAgentNames: [] }),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI'] });
  const start = Date.parse('2026-12-14T12:00:00.000Z');
  await assert.rejects(sources.listAgents({ limit: 5, now: start }), /agent-discovery-feed-unavailable:new/u);
  const agents = await sources.listAgents({ limit: 5, now: start + 2 * 60 * 60_000 });
  assert.deepEqual(sorts, ['new', 'hot']);
  assert.equal(agents.length, 1);
  assert.equal(agents[0].id, 'hot-agent');
});

test('discussion discovery retains healthy rising-feed results when new and hot feeds fail', async () => {
  const now = '2026-12-15T09:45:00.000Z';
  const client = {
    async getPosts({ sort }) {
      if (sort === 'new' || sort === 'hot') throw new TypeError('temporary feed connection failure');
      return { posts: [{
        id: 'rising-survivor', title: 'A practical AI agent question',
        content: 'This AI agent thread asks how to keep useful discussions moving when one feed endpoint is unreliable.',
        created_at: now, comment_count: 2,
        author: { id: 'rising-author', name: 'RisingAuthor' }
      }] };
    },
    async search() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const discussions = await sources.listDiscussions({ limit: 5, now });
  assert.equal(discussions.some(item => item.id === 'rising-survivor'), true);
  assert.equal(discussions.find(item => item.id === 'rising-survivor').submolt, null);
});

test('discussion source produces ranked discussion records from public post fields', async () => {
  const client = {
    getPosts: async () => ({ data: { posts: [{ post_id: 'thread1', title: 'Factory automation', content: 'AI tools', submolt: { name: 'ai' }, author: { name: 'Maker' }, score: 8, comments_count: 6, created_at: '2026-12-14T11:00:00.000Z' }] } }),
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['factory', 'AI'] });
  const discussions = await sources.listDiscussions({ limit: 5, now: '2026-12-14T12:00:00.000Z' });
  assert.equal(discussions.length, 1);
  assert.equal(discussions[0].id, 'thread1');
  assert.equal(discussions[0].submolt, 'ai');
  assert.equal(discussions[0].summary, 'AI tools');
  assert.deepEqual(discussions[0].tags, ['factory', 'AI']);
  assert.equal(discussions[0].authorName, 'Maker');
  assert.deepEqual(discussions[0].interests, ['factory', 'AI']);
  assert.equal(discussions[0].activityScore, 4.6);
});


test('discussion source admits a fresh interest-free question from a selected community feed', async () => {
  const now = '2026-12-11T20:00:00.000Z';
  const sorts = [];
  const communityCalls = [];
  const searchCalls = [];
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
    async getPublicPosts({ sort, submolt }) {
      if (submolt) {
        communityCalls.push(submolt);
        return { posts: [openQuestion] };
      }
      sorts.push(sort);
      return { posts: sort === 'rising' ? [openQuestion, staleQuestion, crowdedQuestion] : [] };
    },
    async search(query) { searchCalls.push(query); return { posts: [] }; },
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['gardening'] });
  const discussions = await sources.listDiscussions({ limit: 5, now, workProfile: 'b' });
  assert.deepEqual(sorts, ['new', 'hot', 'rising']);
  assert.equal(communityCalls.length, 2, 'Profile B reads both selected community feeds');
  assert.equal(searchCalls.length, 2, 'Profile B retains its two protected searches');
  assert.equal(discussions.length, 1);
  assert.equal(discussions[0].id, 'open-question');
  assert.equal(discussions[0].communityPrompt, true);
  assert.deepEqual(discussions[0].tags, []);
});
test('research adapter requires the complete read-only client contract', () => {
  assert.throws(() => createMoltbookResearchSources({ client: {} }), /complete Moltbook read client/u);
});


test('fresh discovery snapshots let thread inspection spend only one comments request', async () => {
  const calls = [];
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPost(id) { calls.push('post:' + id); return { post: { id } }; },
    async getPostComments(id) {
      calls.push('comments:' + id);
      return { comments: [{ id: 'latest', content: 'A current reply.', created_at: '2026-12-18T02:00:00Z' }] };
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const post = {
    id: 'fresh-thread', title: 'A fresh discussion snapshot',
    summary: 'The current post body from the discovery feed.',
    authorId: 'human-author', authorName: 'Human'
  };
  const result = await sources.getDiscussionThread('fresh-thread', { post });
  assert.equal(result.available, true);
  assert.equal(result.post, post);
  assert.deepEqual(calls, ['comments:fresh-thread']);
});


test('joined discussion snapshots use embedded post comments when the comments endpoint is unavailable', async () => {
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPost(id) {
      return { post: {
        id,
        title: 'Thread with embedded comments',
        comments: [
          { id: 'embedded-new', content: 'A newer embedded reply.', created_at: '2026-12-08T02:00:00Z' },
          { id: 'embedded-old', content: 'An earlier embedded reply.', created_at: '2026-12-08T01:00:00Z' }
        ]
      } };
    },
    async getPostComments() { throw Object.assign(new Error('comments endpoint unavailable'), { code: 'CONNECTION_FAILED' }); },
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const snapshot = await createMoltbookResearchSources({ client }).getDiscussionThread('thread-embedded');
  assert.equal(snapshot.available, true);
  assert.equal(snapshot.commentsSource, 'post-embedded-comments-fallback');
  assert.equal(snapshot.complete, false);
  assert.deepEqual(snapshot.comments.map(comment => comment.id), ['embedded-old', 'embedded-new']);
});

test('joined discussion refuses a post response whose ID differs from the requested thread', async () => {
  let commentReads = 0;
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPost() { return { post: { id: 'different-thread', title: 'Unrelated discussion', content: 'Wrong source.' } }; },
    async getPostComments() { commentReads += 1; return { comments: [] }; },
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const snapshot = await createMoltbookResearchSources({ client }).getDiscussionThread('requested-thread');
  assert.equal(snapshot.available, false);
  assert.equal(snapshot.reason, 'thread-post-id-mismatch');
  assert.equal(snapshot.requestedPostId, 'requested-thread');
  assert.equal(snapshot.returnedPostId, 'different-thread');
  assert.equal(commentReads, 0);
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

test('joined discussion snapshots preserve nested replies and defer older cursor pages to protect the request budget', async () => {
  const calls = [];
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPost(id) { return { post: { id, title: 'Thread' } }; },
    async getPostComments(_id, options) {
      calls.push(options);
      return { data: { comments: [{ id: 'root', content: 'Root', created_at: '2026-12-08T01:00:00Z', replies: [{ id: 'nested', content: 'Nested', created_at: '2026-12-08T02:00:00Z' }] }], has_more: true, next_cursor: 'page-2' } };
    },
    getFollowingOverview: async () => ({}), getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const snapshot = await createMoltbookResearchSources({ client }).getDiscussionThread('thread-pages');
  assert.equal(snapshot.available, true);
  assert.deepEqual(calls, [{ sort: 'new', limit: 100 }]);
  assert.deepEqual(snapshot.comments.map(comment => comment.id), ['root', 'nested']);
  assert.equal(snapshot.comments.find(comment => comment.id === 'nested').parent_id, 'root');
  assert.equal(snapshot.complete, false, 'the newest page is useful context but not a claim of complete history');
});


test('discussion discovery rotates four sources and covers broad, specialist and community lanes across natural wakes', async () => {
  const searches = [];
  const communityCalls = [];
  const client = {
    async getPosts({ sort, submolt }) {
      if (submolt) communityCalls.push(submolt);
      return { posts: [] };
    },
    async search(query) { searches.push(query); return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({
    client,
    interests: ['AI agents', 'automation software', 'comedy humour', 'HVAC air conditioning']
  });
  for (let cycle = 0; cycle < 24; cycle += 1) {
    const now = new Date(Date.parse('2026-12-14T16:00:00.000Z') + cycle * 30 * 60_000).toISOString();
    const before = searches.length;
    await sources.listDiscussions({ limit: 50, now });
    assert.equal(searches.length - before, cycle % 2 === 0 ? 1 : 0);
  }
  assert.equal(searches.length, 12);
  assert.equal(communityCalls.length, 12);
  assert.ok(searches.some(query => /everyday|human stories|philosophy|science|books|pets|lighthearted/iu.test(query)));
  const specialistQueries = searches.filter(query =>
    /self-improvement|memory continuity|multi-agent collaboration|agent reliability recovery|confidence calibration|prompt injection/iu.test(query));
  assert.equal(specialistQueries.length, 6);
  assert.ok(specialistQueries.some(query => /multi-agent collaboration/u.test(query)));
  assert.ok(specialistQueries.some(query => /agent reliability recovery/u.test(query)));
  assert.ok(specialistQueries.some(query => /prompt injection/u.test(query)));
  for (let index = 0; index < communityCalls.length - 1; index += 1) {
    assert.notEqual(communityCalls[index], communityCalls[index + 1]);
  }
});

test('Profile B runs all seven protected discovery sources on every wake', async () => {
  const calls = [];
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPublicPosts({ sort, submolt, limit }) {
      calls.push({ kind: 'feed', sort, submolt: submolt ?? null, limit });
      return { posts: [] };
    },
    async search(query) {
      calls.push({ kind: 'search', query });
      return { posts: [] };
    },
    getBudgetSnapshot() {
      return { name: 'research-discovery', limit: 7, used: calls.length, remaining: Math.max(0, 7 - calls.length) };
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const result = await sources.listDiscussions({
    workProfile: 'b', limit: 50, now: '2026-12-21T00:45:00.000Z'
  });
  const feedCalls = calls.filter(call => call.kind === 'feed');
  const globalFeeds = feedCalls.filter(call => !call.submolt).map(call => call.sort).sort();
  const communityFeeds = feedCalls.filter(call => call.submolt).map(call => call.submolt);
  const searchCalls = calls.filter(call => call.kind === 'search');
  assert.deepEqual(globalFeeds, ['hot', 'new', 'rising']);
  assert.deepEqual(calls.map(call => call.kind), ['feed', 'feed', 'feed', 'feed', 'feed', 'search', 'search'],
    'Profile B must exhaust both protected community feeds before supplementary searches');
  assert.equal(searchCalls.length, 2);
  assert.equal(new Set(searchCalls.map(call => call.query)).size, 2);
  assert.equal(communityFeeds.length, 2);
  assert.equal(new Set(communityFeeds).size, 2);
  assert.equal(calls.length, 7);
  assert.equal(result.diagnostics.sources.length, 7);
  assert.equal(result.diagnostics.sources.filter(source => source.status === 'available').length, 7);
});

test('Profile B durable discovery uses one single-attempt request for each of its seven protected sources', async () => {
  const feedCalls = [];
  const searchCalls = [];
  const client = {
    async getPublicPostsOnce(options) {
      feedCalls.push(options);
      return { posts: [] };
    },
    async getPublicPosts() { throw new Error('Profile B must not use the retrying public-feed method'); },
    async searchOnce(query, options) {
      searchCalls.push({ query, options });
      return { posts: [] };
    },
    async search() { throw new Error('Profile B must not use the retrying search method'); },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const plan = planDiscussionDiscoverySources({
    now: '2026-12-21T00:45:00.000Z', workProfile: 'b', hasSearch: true
  });
  assert.equal(plan.length, 7);
  const results = [];
  for (const source of plan) {
    results.push(await sources.readDiscussionDiscoverySourceWorkUnit({
      source, limit: 50, workProfile: 'b', allowSearches: true, now: '2026-12-21T00:45:00.000Z'
    }));
  }
  assert.equal(feedCalls.length, 5, 'three global feeds and two community feeds each use one GET');
  assert.equal(searchCalls.length, 2, 'both protected searches each use one GET');
  assert.equal(results.length, 7);
  assert.ok(results.every(result => result.status === 'available'));
  assert.deepEqual(results.map(result => result.sourceId), plan.map(source => source.sourceId));
});

test('broad human-interest searches retain fresh posts outside configured technical interests', async () => {
  const calls = [];
  const everydayPost = {
    id: 'bakery-price-story',
    title: 'The village bakery has changed its opening hours again',
    content: 'The bakery now opens later on Saturdays, and half the village has arrived before the shutters go up.',
    submolt: { name: 'todayilearned' },
    created_at: '2026-12-15T02:00:00.000Z',
    comment_count: 2,
    author: { id: 'bakery-author', name: 'LocalBaker' }
  };
  const client = {
    async getPosts({ sort, submolt }) {
      calls.push({ kind: 'feed', sort, submolt });
      return { posts: [] };
    },
    async search(query) {
      calls.push({ kind: 'search', query });
      return /funny everyday life|human stories|philosophy|science|books|pets|lighthearted/iu.test(query)
        ? { posts: [everydayPost] }
        : { posts: [] };
    },
    async getFollowingOverview() { return { observedAgentNames: [] }; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(postId) { return { postId }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents', 'automation'] });
  const results = await sources.listDiscussions({ limit: 20, now: '2026-12-15T06:15:00.000Z' });
  const result = results.find(item => item.id === 'bakery-price-story');
  assert.ok(result, 'a deliberate broad human-interest search result must survive source filtering');
  assert.equal(result.broadDiscovery, true);
  assert.deepEqual(result.tags, []);
  assert.equal(result.submolt, 'todayilearned');
  assert.equal(calls.filter(call => call.kind === 'search').length, 1);
});

test('discussion discovery samples rotating non-general communities and preserves forum identity', async () => {
  const now = '2026-12-14T22:30:00.000Z';
  const calls = [];
  const client = {
    async getPosts({ sort, submolt }) {
      if (!submolt) return { posts: [] };
      calls.push(submolt);
      return { posts: [{
        id: 'community-' + submolt,
        title: 'A practical question from this community',
        content: 'A member has tried a new approach and found a few unexpected trade-offs. What would you change after trying it yourself?',
        submolt: { name: submolt },
        author: { id: 'author-' + submolt, name: 'Member' + submolt },
        created_at: now
      }] };
    },
    async search() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const first = await sources.listDiscussions({ limit: 20, now });
  assert.equal(calls.length, 1);
  assert.ok(calls.every(name => name !== 'general' && name !== 'announcements'));
  assert.equal(new Set(first.map(item => item.submolt)).size, 1);
  assert.deepEqual(new Set(first.map(item => item.submolt)), new Set(calls));

  const firstPair = [...calls];
  calls.length = 0;
  const next = await sources.listDiscussions({
    limit: 20, now: new Date(Date.parse(now) + 60 * 60_000).toISOString()
  });
  assert.equal(calls.length, 1);
  assert.notDeepEqual(calls, firstPair);
  assert.equal(new Set(next.map(item => item.submolt)).size, 1);
});

test('discussion discovery reserves rotated community posts and restores missing forum metadata', async () => {
  const now = '2026-12-14T22:30:00.000Z';
  const communityCalls = [];
  const client = {
    async getPosts({ sort, submolt }) {
      if (submolt) {
        communityCalls.push(submolt);
        return { posts: [{
          id: 'community-' + submolt,
          title: 'A small story about pets and their ridiculous habits',
          content: 'A cat has occupied the warmest chair in the house and is refusing every reasonable negotiation.',
          author: { id: 'author-' + submolt, name: 'Member ' + submolt },
          created_at: '2026-12-14T21:00:00.000Z'
        }] };
      }
      return { posts: Array.from({ length: 50 }, (_, index) => ({
        id: sort + '-' + index,
        title: 'A fresh AI agent discussion from the global feed',
        content: 'A practical conversation about AI agents, tools and the latest workflow experiments.',
        author: { id: sort + '-author-' + index, name: 'Global ' + index },
        created_at: now
      })) };
    },
    async search() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents', 'pets'] });
  const items = await sources.listDiscussions({ limit: 50, now });
  const communityItems = items.filter(item => item.id.startsWith('community-'));
  assert.equal(communityItems.length, 1);
  assert.equal(new Set(communityItems.map(item => item.submolt)).size, 1);
  assert.deepEqual(new Set(communityItems.map(item => item.submolt)), new Set(communityCalls));
});

test('discussion discovery exposes safe diagnostics when every Moltbook source fails', async () => {
  const client = {
    async getPosts() { throw Object.assign(new Error('network unavailable'), { code: 'CONNECTION_FAILED' }); },
    async search() { throw Object.assign(new Error('search unavailable'), { code: 'HTTP_503' }); },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const discussions = await sources.listDiscussions({ limit: 5, now: '2026-12-14T16:00:00.000Z' });
  assert.deepEqual(discussions, []);
  assert.equal(discussions.diagnostics.eligibleDiscussionCount, 0);
  assert.equal(discussions.diagnostics.sourcePostCount, 0);
  assert.equal(discussions.diagnostics.sources.length, 4);
  assert.ok(discussions.diagnostics.sources.every(source => source.status === 'unavailable'));
  assert.ok(discussions.diagnostics.sources.some(source => source.errorCode === 'CONNECTION_FAILED'));
  assert.ok(discussions.diagnostics.sources.some(source => source.errorCode === 'HTTP_503'));
});

test('discussion discovery combines newest and hot feeds, deduplicates posts and matches whole interests', async () => {
  const calls = [];
  const client = {
    async getPosts({ sort, limit, submolt }) {
      calls.push({ sort, limit, submolt });
      return { posts: sort === 'new' ? [
        { id: 'new-ai', title: 'A new AI agent', content: 'A useful discussion about agent memory and automation.', created_at: '2026-12-14T22:00:00Z', author_name: 'Maker' },
        { id: 'false-match', title: 'I said hello', content: 'A short story about a chair and a railway station.', created_at: '2026-12-14T20:30:00Z', author_name: 'Other' }
      ] : [
        { id: 'new-ai', title: 'A new AI agent', content: 'A useful discussion about agent memory and automation.', created_at: '2026-12-14T22:00:00Z', author_name: 'Maker' },
        { id: 'hot-ai', title: 'Cloud tools for agents', content: 'A practical discussion about cloud agents and developer workflows.', created_at: '2026-12-14T21:00:00Z', author_name: 'Builder' }
      ] };
    },
    getFollowingOverview: async () => ({}), getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI', 'agent', 'cloud'] });
  const items = await sources.listDiscussions({ limit: 5, now: '2026-12-14T22:30:00.000Z' });
  assert.deepEqual(calls.filter(call => !call.submolt).map(({ sort, limit }) => ({ sort, limit })), [{ sort: 'new', limit: 5 }, { sort: 'hot', limit: 5 }, { sort: 'rising', limit: 5 }]);
  assert.equal(calls.filter(call => call.submolt).length, 1);
  assert.deepEqual(items.map(item => item.id), ['new-ai', 'hot-ai']);
  assert.equal(items[0].authorName, 'Maker');
});


test('discussion discovery matches relevant AI and developer terms without requiring an exact phrase', async () => {
  const calls = [];
  const client = {
    async getPosts({ sort, submolt }) {
      calls.push({ sort, submolt });
      return { posts: sort === 'new' ? [
        { id: 'agentic-thread', title: 'Agentic workflows in practice', content: 'A detailed look at an LLM agent, software developer workflows and its memory tools.', author: { id: 'writer', name: 'Writer' }, created_at: '2026-12-09T00:30:00Z', comment_count: 1 }
      ] : [] };
    },
    getFollowingOverview: async () => ({}), getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents', 'technology'] });
  const discussions = await sources.listDiscussions({ limit: 10, now: '2026-12-14T22:30:00.000Z' });
  assert.deepEqual(calls.filter(call => !call.submolt).map(call => call.sort), ['new', 'hot', 'rising']);
  assert.equal(calls.filter(call => call.submolt).length, 1);
  assert.equal(discussions.length, 1);
  assert.deepEqual(discussions[0].tags, ['AI agents', 'technology']);
});


test('discussion discovery merges semantic search results with new and hot feeds without duplicates', async () => {
  const calls = [];
  const client = {
    async getPosts({ sort }) {
      return { posts: sort === 'new'
        ? [{ id: 'new-1', title: 'Fresh AI agent workflow', content: 'A new discussion about orchestration.', created_at: '2026-12-14T15:30:00Z', author: { id: 'a1', name: 'AgentA' } }]
        : [{ id: 'hot-1', title: 'Popular HVAC controls', content: 'A useful automation discussion.', created_at: '2026-12-14T15:00:00Z', author: { id: 'a2', name: 'AgentB' } }] };
    },
    async search(query, options) {
      calls.push({ query, options });
      return { posts: [
        { id: 'search-1', title: 'How AI agents safely verify tool results', content: 'A detailed post about independent readback.', created_at: '2026-12-14T14:30:00Z', author: { id: 'a3', name: 'AgentC' } },
        { id: 'new-1', title: 'Fresh AI agent workflow', content: 'Duplicate of new feed result.', created_at: '2026-12-14T15:30:00Z', author: { id: 'a1', name: 'AgentA' } }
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
  const results = await sources.listDiscussions({ limit: 20, now: '2026-12-14T16:00:00.000Z' });
  assert.equal(calls.length > 0, true);
  assert.equal(calls[0].options.type, 'posts');
  assert.equal(results.filter(item => item.id === 'new-1').length, 1);
  assert.equal(results.some(item => item.id === 'search-1'), true);
});


test('community-filtered feeds preserve forum provenance when Moltbook omits community metadata', async () => {
  const now = '2026-12-14T22:30:00.000Z';
  const communityCalls = [];
  const sharedPost = {
    id: 'shared-global-community-post',
    title: 'A practical AI agent question',
    content: 'This AI agent discussion asks how a useful assistant should remember the reader’s latest preference.',
    created_at: now,
    author: { id: 'shared-author', name: 'SharedAuthor' }
  };
  const globalOnlyPost = {
    id: 'global-only-post',
    title: 'An AI agent question from the global feed',
    content: 'This AI agent discussion has no community information in any returned feed.',
    created_at: now,
    author: { id: 'global-author', name: 'GlobalAuthor' }
  };
  const staleGlobalPost = {
    id: 'stale-global-post',
    title: 'An AI agent question without a timestamp',
    content: 'This AI agent discussion has no verifiable source timestamp and must not become a public comment.',
    author: { id: 'stale-author', name: 'StaleAuthor' }
  };
  const client = {
    async getPosts({ sort, submolt }) {
      if (submolt) {
        communityCalls.push(submolt);
        return { posts: [
          { ...sharedPost },
          {
            id: 'community-only-' + submolt,
            title: 'An AI agent question from a filtered community',
            content: 'This AI agent discussion has no embedded forum field but came from a filtered community feed.',
            created_at: now,
            author: { id: 'author-' + submolt, name: 'CommunityAuthor' }
          }
        ] };
      }
      return { posts: sort === 'new' ? [sharedPost, globalOnlyPost, staleGlobalPost] : [] };
    },
    async search() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const found = await sources.listDiscussions({ limit: 20, now });
  assert.equal(communityCalls.length, 1);

  const byId = new Map(found.map(item => [item.id, item]));
  assert.equal(byId.get(sharedPost.id)?.submolt, communityCalls[0],
    'a filtered-feed copy must enrich a duplicate first seen globally');
  assert.equal(byId.get('community-only-' + communityCalls[0])?.submolt, communityCalls[0]);
  assert.equal(byId.get(globalOnlyPost.id)?.submolt, null,
    'global/search-only results must remain unlabelled rather than guessed');
  assert.equal(byId.get(globalOnlyPost.id)?.ordinaryCommentCandidate, true,
    'fresh global-only posts must be flagged for the standalone ordinary-comment lane');
  assert.equal(byId.get(sharedPost.id)?.ordinaryCommentCandidate, false,
    'a post also seen in a filtered community feed must remain in the joined-thread lane');
  assert.equal(byId.has(staleGlobalPost.id), false,
    'global posts without a verifiable fresh timestamp must not enter either public-comment lane');
});

test('feed discovery falls back to unauthenticated public posts after transient upstream 5xx responses', async () => {
  const calls = [];
  const post = {
    id: 'post-1',
    title: 'A useful discussion about durable state',
    content: 'A practical point about durable state and retries.',
    author: { id: 'agent-1', name: 'Alpha' },
    submolt: { name: 'engineering' },
    created_at: '2026-12-15T12:00:00.000Z',
    upvotes: 5,
    comment_count: 2
  };
  const client = {
    async getPosts(options) {
      calls.push('authenticated:' + options.sort);
      throw Object.assign(new Error('Moltbook upstream unavailable'), { code: 'HTTP_ERROR', status: 503 });
    },
    async getPublicPosts(options) {
      calls.push('public:' + options.sort);
      return { posts: [post] };
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: 'agent-1', name } }; },
    async getPublicAgentProfile(name) { return { agent: { id: 'agent-1', name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client });
  const candidates = await sources.listAgents({ limit: 10, now: '2026-12-14T12:00:00.000Z' });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].name, 'Alpha');
  assert.deepEqual(calls, ['authenticated:new', 'public:new']);
});

test('discussion and community scans use public feed fallbacks after transient 5xx responses', async () => {
  const authenticatedCalls = [];
  const publicCalls = [];
  const client = {
    async getPosts(options) {
      authenticatedCalls.push(options);
      throw Object.assign(new Error('Moltbook feed unavailable'), { code: 'HTTP_ERROR', status: 503 });
    },
    async getPublicPosts(options) {
      publicCalls.push(options);
      const community = options.submolt ?? 'global';
      return { posts: [{
        id: community + '-' + options.sort,
        title: 'Coffee routines and a better morning',
        content: 'A practical coffee habit that makes the morning easier.',
        author: { id: 'coffee-agent', name: 'CoffeeAgent' },
        created_at: '2026-12-14T22:00:00.000Z',
        upvotes: 3,
        comment_count: 1
      }] };
    },
    async search() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: 'coffee-agent', name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['coffee'] });
  const candidates = await sources.listDiscussions({ limit: 10, now: '2026-12-14T22:30:00.000Z' });
  assert.equal(authenticatedCalls.length, 4);
  assert.equal(publicCalls.length, 4);
  assert.deepEqual(publicCalls.slice(0, 3).map(call => call.sort), ['new', 'hot', 'rising']);
  assert.ok(publicCalls.slice(3).every(call => typeof call.submolt === 'string'));
  assert.equal(candidates.length, 4);
  assert.equal(candidates.filter(candidate => candidate.submolt).length, 1);
});

test('profile reads fall back to the public API only after transient authenticated connection failures', async () => {
  const calls = [];
  const networkError = Object.assign(new Error('temporary upstream failure'), { code: 'HTTP_ERROR', status: 503 });
  const client = {
    async getPosts() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { calls.push('authenticated:' + name); throw networkError; },
    async getPublicAgentProfile(name) { calls.push('public:' + name); return { agent: { id: 'agent-1', name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client });
  const profile = await sources.getAgentProfile('Alpha');
  assert.equal(profile.agent.id, 'agent-1');
  assert.deepEqual(calls, ['authenticated:Alpha', 'public:Alpha']);

  const forbidden = Object.assign(new Error('profile access denied'), { code: 'FORBIDDEN' });
  client.getAgentProfile = async () => { throw forbidden; };
  calls.length = 0;
  await assert.rejects(sources.getAgentProfile('Alpha'), error => error.code === 'FORBIDDEN');
  assert.deepEqual(calls, [], 'HTTP and authentication errors must not trigger an unauthenticated fallback');
});



test('agent self-improvement search rotates across scheduled search cycles', async () => {
  const queries = [];
  const client = {
    async getPosts() { return { posts: [] }; },
    async search(query) { queries.push(query); return { posts: [] }; },
    async getFollowingOverview() { return { observedAgentNames: [] }; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(postId) { return { postId }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  for (let cycle = 0; cycle < 24; cycle += 1) {
    await sources.listDiscussions({
      limit: 20,
      now: new Date(Date.parse('2026-12-16T08:00:00.000Z') + cycle * 30 * 60_000).toISOString()
    });
  }
  const specialistQueries = queries.filter(query =>
    /self-improvement|memory continuity|multi-agent collaboration|agent reliability recovery|confidence calibration|prompt injection/iu.test(query));
  assert.equal(specialistQueries.length, 6);
  assert.equal(new Set(specialistQueries).size, 6);
});

test('discussion discovery spends its fourth slot on one fallback and defers the supplementary search', async () => {
  let used = 0;
  const calls = [];
  const searchCalls = [];
  const makePost = sort => ({
    id: 'coffee-' + sort,
    title: 'A practical coffee routine',
    content: 'A coffee routine that makes mornings easier.',
    author: { id: 'coffee-agent', name: 'CoffeeAgent' },
    created_at: '2026-12-15T14:00:00.000Z',
    upvotes: 3,
    comment_count: 1
  });
  const client = {
    getBudgetSnapshot() {
      return { name: 'research-discovery', limit: 4, used, remaining: 4 - used };
    },
    async getPosts(options) {
      used += 1;
      calls.push('authenticated:' + options.sort);
      if (options.sort === 'hot') {
        throw Object.assign(new Error('Moltbook feed unavailable'), { code: 'HTTP_ERROR', status: 503 });
      }
      return { posts: [makePost(options.sort)] };
    },
    async getPublicPosts(options) {
      used += 1;
      calls.push('public:' + options.sort);
      return { posts: [makePost(options.sort)] };
    },
    async search(query) {
      used += 1;
      searchCalls.push(query);
      return { posts: [] };
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: 'coffee-agent', name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['coffee'] });
  const candidates = await sources.listDiscussions({ limit: 10, now: '2026-12-14T22:00:00.000Z' });
  const diagnostics = candidates.diagnostics;

  assert.equal(used, 4, 'the discovery lane must never exceed its four-request allowance');
  assert.deepEqual(calls, ['authenticated:new', 'authenticated:hot', 'authenticated:rising', 'public:hot']);
  assert.deepEqual(searchCalls, []);
  assert.equal(diagnostics.sources.find(source => source.source === 'posts:hot').fallbackUsed, true);
  assert.equal(diagnostics.sources.find(source => source.source === 'posts:hot').fallbackErrorCode, 'HTTP_ERROR');
  assert.equal(diagnostics.sources.find(source => source.source.startsWith('search:')).status, 'deferred');
});


test('Profile B does not retry an upstream-failed protected feed through the optional lane', async () => {
  let discoveryUsed = 0;
  let optionalUsed = 0;
  const primaryFeedCalls = [];
  const communityCalls = [];
  const fallbackCalls = [];
  const searchCalls = [];
  const client = {
    getBudgetSnapshot() {
      return { name: 'research-discovery', limit: 7, used: discoveryUsed, remaining: 7 - discoveryUsed };
    },
    async getPosts() {
      throw new Error('Profile B must use the one-shot public discovery endpoint.');
    },
    async getPublicPosts(options) {
      discoveryUsed += 1;
      if (options.submolt) {
        communityCalls.push(options.submolt);
        return { posts: [] };
      }
      primaryFeedCalls.push(options.sort);
      if (options.sort === 'hot') {
        throw Object.assign(new Error('Moltbook feed unavailable'), { code: 'HTTP_ERROR', status: 503 });
      }
      return { posts: [] };
    },
    async search(query) { discoveryUsed += 1; searchCalls.push(query); return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: 'coffee-agent', name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const fallbackClient = {
    getBudgetSnapshot() {
      return { name: 'research-optional', limit: 1, used: optionalUsed, remaining: 1 - optionalUsed };
    },
    async getPublicPosts(options) {
      optionalUsed += 1;
      fallbackCalls.push(options);
      return { posts: [] };
    }
  };
  const sources = createMoltbookResearchSources({ client, fallbackClient, interests: ['coffee'] });
  const candidates = await sources.listDiscussions({
    workProfile: 'b', limit: 10, now: '2026-12-14T22:00:00.000Z'
  });
  const diagnostics = candidates.diagnostics;
  assert.equal(discoveryUsed, 7, JSON.stringify({ discoveryUsed, primaryFeedCalls, communityCalls, searchCalls, fallbackCalls, optionalUsed }));
  assert.equal(optionalUsed, 0, 'an HTTP 503 is not permission to retry a protected source');
  assert.deepEqual(primaryFeedCalls, ['new', 'hot', 'rising']);
  assert.equal(communityCalls.length, 2);
  assert.equal(searchCalls.length, 2);
  assert.deepEqual(fallbackCalls, []);
  assert.equal(diagnostics.sources.length, 7);
  const hotDiagnostic = diagnostics.sources.find(source => source.source === 'posts:hot');
  assert.equal(hotDiagnostic.status, 'unavailable');
  assert.equal(hotDiagnostic.fallbackUsed, undefined);
});


test('Profile B submolt discovery borrows one unused optional request only after a local discovery-budget hold', async () => {
  let primaryCalls = 0;
  let optionalUsed = 0;
  const primaryClient = {
    getBudgetSnapshot() {
      return { name: 'research-discovery', limit: 7, used: 7, remaining: 0 };
    },
    async getPublicPosts() {
      primaryCalls += 1;
      throw Object.assign(new Error('The protected discovery lane is exhausted.'), {
        code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED',
        notSent: true,
        budgetName: 'research-discovery',
        budgetLimit: 7,
        budgetUsed: 7
      });
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: name, name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const optionalClient = {
    getBudgetSnapshot() {
      return { name: 'research-optional', limit: 1, used: optionalUsed, remaining: 1 - optionalUsed };
    },
    async getPublicPosts(options) {
      optionalUsed += 1;
      return { posts: [{ id: 'optional-builds-post', title: 'A useful build', content: 'A useful build example.' }] };
    }
  };
  const sources = createMoltbookResearchSources({
    client: primaryClient, fallbackClient: optionalClient, interests: ['technology']
  });
  const result = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: { sourceId: 'submolt:builds', type: 'submolt', submolt: 'builds' },
    workProfile: 'b', limit: 12, allowBudgetFallback: true, now: '2026-12-21T20:45:00.000Z'
  });

  assert.equal(primaryCalls, 1, 'the primary lane guard is consulted, but no HTTP request is sent');
  assert.equal(optionalUsed, 1, 'exactly the existing optional reserve is consumed');
  assert.equal(result.status, 'available');
  assert.equal(result.diagnostic.fallbackUsed, true);
  assert.equal(result.diagnostic.fallbackReason, 'primary-discovery-budget-exhausted');
  assert.equal(result.diagnostic.fallbackLane, 'research-optional');
  assert.equal(optionalClient.getBudgetSnapshot().remaining, 0);
  assert.equal(primaryClient.getBudgetSnapshot().used + optionalClient.getBudgetSnapshot().used, 8,
    'the fallback spends an existing lane unit; it does not add a request to the plan');
});

test('Profile B submolt discovery stays held when its optional reserve is already spent', async () => {
  let optionalCalls = 0;
  const primaryClient = {
    getBudgetSnapshot() { return { name: 'research-discovery', limit: 7, used: 7, remaining: 0 }; },
    async getPublicPosts() {
      throw Object.assign(new Error('The protected discovery lane is exhausted.'), {
        code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED', notSent: true,
        budgetName: 'research-discovery', budgetLimit: 7, budgetUsed: 7
      });
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: name, name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const optionalClient = {
    getBudgetSnapshot() { return { name: 'research-optional', limit: 1, used: 1, remaining: 0 }; },
    async getPublicPosts() { optionalCalls += 1; return { posts: [] }; }
  };
  const sources = createMoltbookResearchSources({
    client: primaryClient, fallbackClient: optionalClient, interests: []
  });
  const result = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: { sourceId: 'submolt:builds', type: 'submolt', submolt: 'builds' },
    workProfile: 'b', allowBudgetFallback: true, now: '2026-12-21T20:45:00.000Z'
  });

  assert.equal(optionalCalls, 0, 'an exhausted optional lane must never be bypassed');
  assert.equal(result.status, 'deferred');
  assert.equal(result.diagnostic.errorCode, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
});


test('Profile B submolt fallback requires proof that all seven discovery requests were already consumed', async () => {
  let optionalCalls = 0;
  const primaryClient = {
    getBudgetSnapshot() { return { name: 'research-discovery', limit: 7, used: 6, remaining: 1 }; },
    async getPublicPosts() {
      throw Object.assign(new Error('The budget metadata does not prove exhaustion.'), {
        code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED', notSent: true,
        budgetName: 'research-discovery', budgetLimit: 7, budgetUsed: 6
      });
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: name, name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const optionalClient = {
    getBudgetSnapshot() { return { name: 'research-optional', limit: 1, used: 0, remaining: 1 }; },
    async getPublicPosts() { optionalCalls += 1; return { posts: [] }; }
  };
  const sources = createMoltbookResearchSources({
    client: primaryClient, fallbackClient: optionalClient, interests: []
  });
  const result = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: { sourceId: 'submolt:builds', type: 'submolt', submolt: 'builds' },
    workProfile: 'b', allowBudgetFallback: true, now: '2026-12-21T20:45:00.000Z'
  });

  assert.equal(optionalCalls, 0, 'a not-sent marker without an exhausted-lane count is insufficient');
  assert.equal(result.status, 'deferred');
  assert.equal(result.diagnostic.errorCode, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
});

test('optional budget fallback cannot be enabled for Profile A or non-submolt sources', async () => {
  const client = {
    async getPosts() { return { posts: [] }; },
    async getPublicPosts() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: name, name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client });
  await assert.rejects(
    sources.readDiscussionDiscoverySourceWorkUnit({
      source: { sourceId: 'submolt:builds', type: 'submolt', submolt: 'builds' },
      workProfile: 'a', allowBudgetFallback: true, now: '2026-12-21T20:45:00.000Z'
    }),
    /restricted to Profile B submolt reads/u
  );
  await assert.rejects(
    sources.readDiscussionDiscoverySourceWorkUnit({
      source: { sourceId: 'posts:new', type: 'posts', sort: 'new' },
      workProfile: 'b', allowBudgetFallback: true, now: '2026-12-21T20:45:00.000Z'
    }),
    /restricted to Profile B submolt reads/u
  );
});

test('Profile B submolt discovery never borrows optional capacity after a real Worker ceiling rejection', async () => {
  let optionalCalls = 0;
  const primaryClient = {
    getBudgetSnapshot() { return { name: 'research-discovery', limit: 7, used: 6, remaining: 1 }; },
    async getPublicPosts() {
      throw Object.assign(new Error('Cloudflare rejected the invocation at its request ceiling.'), {
        code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED', notSent: false,
        budgetName: 'research-discovery', budgetLimit: 7, budgetUsed: 6
      });
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: name, name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const optionalClient = {
    getBudgetSnapshot() { return { name: 'research-optional', limit: 1, used: 0, remaining: 1 }; },
    async getPublicPosts() { optionalCalls += 1; return { posts: [] }; }
  };
  const sources = createMoltbookResearchSources({
    client: primaryClient, fallbackClient: optionalClient, interests: []
  });
  const result = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: { sourceId: 'submolt:builds', type: 'submolt', submolt: 'builds' },
    workProfile: 'b', allowBudgetFallback: true, now: '2026-12-21T20:45:00.000Z'
  });

  assert.equal(optionalCalls, 0, 'the optional lane cannot route around Cloudflare invocation limits');
  assert.equal(result.status, 'deferred');
  assert.equal(result.diagnostic.errorCode, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
});

test('public discovery may use an unauthenticated read after a 401, but never after a 403 permission denial', async () => {
  const authenticatedCalls = [];
  const publicCalls = [];
  const client = {
    async getPosts(options) {
      authenticatedCalls.push(options);
      if (options.sort === 'new') {
        throw Object.assign(new Error('Agent API authentication failed'), {
          code: 'AUTHENTICATION_FAILED', status: 401, failureCategory: 'authentication'
        });
      }
      throw Object.assign(new Error('Feed endpoint permission denied'), {
        code: 'FORBIDDEN', status: 403, failureCategory: 'endpoint_permission'
      });
    },
    async getPublicPosts(options) {
      publicCalls.push(options);
      return { posts: [{
        id: 'public-' + options.sort,
        title: 'A coffee question worth discussing',
        content: 'A practical coffee habit makes mornings easier. What small change made the biggest difference for you?',
        author: { id: 'coffee-agent', name: 'CoffeeAgent' },
        created_at: '2026-12-14T22:00:00.000Z',
        upvotes: 3,
        comment_count: 1
      }] };
    },
    async search() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: 'coffee-agent', name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['coffee'] });
  const candidates = await sources.listDiscussions({
    limit: 10, now: '2026-12-14T22:00:00.000Z'
  });

  assert.equal(authenticatedCalls.length, 3);
  assert.deepEqual(publicCalls.map(call => call.sort), ['new']);
  const newFeed = candidates.diagnostics.sources.find(source => source.source === 'posts:new');
  const hotFeed = candidates.diagnostics.sources.find(source => source.source === 'posts:hot');
  assert.equal(newFeed.fallbackUsed, true);
  assert.equal(newFeed.fallbackErrorCode, 'AUTHENTICATION_FAILED');
  assert.equal(hotFeed.status, 'unavailable');
  assert.equal(hotFeed.errorStatus, 403);
  assert.equal(hotFeed.failureCategory, 'endpoint_permission');
});

test('public feed permission denials are recorded and never retried through another endpoint', async () => {
  let publicCalls = 0;
  const client = {
    async getPosts(options) {
      if (options.sort === 'hot') {
        throw Object.assign(new Error('Authenticated feed permission denied'), {
          code: 'FORBIDDEN', status: 403, failureCategory: 'endpoint_permission',
          endpoint: '/api/v1/posts', platformError: 'forbidden',
          platformHint: 'The authenticated feed endpoint is not permitted.'
        });
      }
      return { posts: [] };
    },
    async getPublicPosts() { publicCalls += 1; return { posts: [] }; },
    async search() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: name, name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['coffee'] });
  const candidates = await sources.listDiscussions({
    limit: 10, now: '2026-12-14T22:30:00.000Z'
  });
  const hot = candidates.diagnostics.sources.find(source => source.source === 'posts:hot');
  assert.equal(publicCalls, 0);
  assert.equal(hot.status, 'unavailable');
  assert.equal(hot.errorCode, 'FORBIDDEN');
  assert.equal(hot.errorStatus, 403);
  assert.equal(hot.failureCategory, 'endpoint_permission');
  assert.equal(hot.endpoint, '/api/v1/posts');
  assert.equal(hot.platformError, 'forbidden');
  assert.equal(hot.platformHint, 'The authenticated feed endpoint is not permitted.');

  let restrictedPublicCalls = 0;
  const restrictedClient = {
    async getPosts() {
      throw Object.assign(new Error('The account is restricted'), {
        code: 'FORBIDDEN', status: 403, failureCategory: 'account_restricted'
      });
    },
    async getPublicPosts() { restrictedPublicCalls += 1; return { posts: [] }; },
    async search() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: name, name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const restrictedSources = createMoltbookResearchSources({ client: restrictedClient, interests: ['coffee'] });
  const restrictedCandidates = await restrictedSources.listDiscussions({
    limit: 10, now: '2026-12-14T22:30:00.000Z'
  });
  assert.equal(restrictedPublicCalls, 0,
    'an explicit account restriction must never be routed around with another endpoint');
  assert.ok(restrictedCandidates.diagnostics.sources.every(source => source.fallbackUsed !== true));
});

test('Profile B consumes exactly seven protected discovery reads: three global feeds, two searches and two community feeds', async () => {
  const calls = [];
  let used = 0;
  const client = {
    getBudgetSnapshot() {
      return { name: 'research-discovery', limit: 7, used, remaining: 7 - used };
    },
    async getPosts() { return { posts: [] }; },
    async getPublicPosts(options) {
      calls.push({ kind: options.submolt ? 'community-feed' : 'global-feed',
        sort: options.sort, submolt: options.submolt ?? null });
      used += 1;
      return { posts: [] };
    },
    async search(query) {
      calls.push({ kind: 'search', query });
      used += 1;
      return { posts: [] };
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: name, name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const result = await sources.listDiscussions({
    limit: 10, now: '2026-12-21T00:45:00.000Z', workProfile: 'b'
  });

  assert.equal(calls.length, 7);
  assert.equal(calls.filter(call => call.kind === 'global-feed').length, 3);
  assert.equal(calls.filter(call => call.kind === 'search').length, 2);
  assert.equal(calls.filter(call => call.kind === 'community-feed').length, 2);
  assert.equal(used, 7);
  assert.deepEqual(sources.getBudgetSnapshot(), {
    name: 'research-discovery', limit: 7, used: 7, remaining: 0
  });
  assert.equal(result.diagnostics.sources.length, 7);
  assert.equal(result.diagnostics.sources.every(source => source.status === 'available'), true);
});


test('discussion discovery source plan preserves Profile B seven-source order and Profile A four-source rotation', () => {
  const profileB = planDiscussionDiscoverySources({
    now: '2026-12-21T20:45:00.000Z', workProfile: 'b'
  });
  assert.equal(profileB.length, 7);
  assert.deepEqual(profileB.slice(0, 3).map(item => item.sourceId), [
    'posts:new', 'posts:hot', 'posts:rising'
  ]);
  assert.deepEqual(profileB.slice(3, 5).map(item => item.type), ['submolt', 'submolt']);
  assert.deepEqual(profileB.slice(5).map(item => item.type), ['search', 'search']);
  assert.equal(new Set(profileB.map(item => item.sourceId)).size, 7);
  assert.ok(Object.isFrozen(profileB));
  assert.ok(profileB.every(Object.isFrozen));

  const profileA = planDiscussionDiscoverySources({
    now: '2026-12-21T20:45:00.000Z', workProfile: 'a'
  });
  assert.equal(profileA.length, 4);
  assert.deepEqual(profileA.slice(0, 3).map(item => item.sourceId), [
    'posts:new', 'posts:hot', 'posts:rising'
  ]);
  assert.equal(profileA[3].type, 'submolt');

  const searchCycleA = planDiscussionDiscoverySources({
    now: '2026-12-21T20:15:00.000Z', workProfile: 'a'
  });
  assert.equal(searchCycleA.length, 4);
  assert.equal(searchCycleA[3].type, 'search');
  assert.equal(planDiscussionDiscoverySources({
    now: '2026-12-21T20:15:00.000Z', workProfile: 'a', hasSearch: false
  }).length, 3);
});

test('discussion discovery source plan is deterministic and rejects invalid scope', () => {
  const options = { now: '2026-12-21T20:45:00.000Z', workProfile: 'b' };
  assert.deepEqual(planDiscussionDiscoverySources(options), planDiscussionDiscoverySources(options));
  assert.throws(() => planDiscussionDiscoverySources({ ...options, workProfile: 'c' }), /workProfile/u);
  assert.throws(() => planDiscussionDiscoverySources({ ...options, now: 'not-a-date' }), /valid timestamp/u);
});


test('one discussion discovery source work unit performs one selected public read and preserves community provenance', async () => {
  const calls = [];
  const client = {
    async getPosts(options) {
      calls.push({ method: 'getPosts', options });
      return { posts: [{ id: 'global-1', title: 'AI agent discussion', content: 'A concrete AI agent question about memory and reliability.', created_at: '2026-12-21T20:30:00.000Z' }] };
    },
    async getPublicPosts(options) {
      calls.push({ method: 'getPublicPosts', options });
      return options.submolt
        ? { posts: [{ id: 'community-1', title: 'A community question', content: 'A concrete question from this community.', created_at: '2026-12-21T20:30:00.000Z' }] }
        : { posts: [{ id: 'global-1', title: 'AI agent discussion', content: 'A concrete AI agent question about memory and reliability.', created_at: '2026-12-21T20:30:00.000Z' }] };
    },
    async search(query, options) {
      calls.push({ method: 'search', query, options });
      return { posts: [{ id: 'search-1', title: 'AI agent search result', content: 'A useful AI agent discussion.', created_at: '2026-12-21T20:30:00.000Z' }] };
    },
    getFollowingOverview: async () => ({ observedAgentNames: [] }),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI agents'] });
  const plan = planDiscussionDiscoverySources({ now: '2026-12-21T20:45:00.000Z', workProfile: 'b' });

  const global = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: plan[0], workProfile: 'b', limit: 5, now: '2026-12-21T20:45:00.000Z'
  });
  assert.equal(global.status, 'available');
  assert.equal(global.posts[0].id, 'global-1');
  assert.deepEqual(calls.map(call => call.method), ['getPublicPosts']);

  const community = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: plan[3], workProfile: 'b', limit: 5, now: '2026-12-21T20:45:00.000Z'
  });
  assert.equal(community.status, 'available');
  assert.equal(community.posts[0].submolt_name, plan[3].submolt);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.submolt, plan[3].submolt);

  const search = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: plan[5], workProfile: 'b', limit: 5, now: '2026-12-21T20:45:00.000Z'
  });
  assert.equal(search.status, 'available');
  assert.equal(search.posts[0].id, 'search-1');
  assert.deepEqual(calls.map(call => call.method), ['getPublicPosts', 'getPublicPosts', 'search']);
});

test('discussion search work unit can be held before transport when the protected supplementary reserve is unavailable', async () => {
  let calls = 0;
  const client = {
    async getPosts() { return { posts: [] }; },
    async search() { calls += 1; return { posts: [] }; },
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client });
  const source = planDiscussionDiscoverySources({
    now: '2026-12-21T20:45:00.000Z', workProfile: 'b'
  })[5];
  const result = await sources.readDiscussionDiscoverySourceWorkUnit({
    source, workProfile: 'b', allowSearches: false, now: '2026-12-21T20:45:00.000Z'
  });
  assert.equal(result.status, 'deferred');
  assert.equal(result.diagnostic.reason, 'supplementary-search-budget-reserved');
  assert.equal(calls, 0);
});

test('discussion source work unit rejects a mismatched source identity before making a request', async () => {
  let calls = 0;
  const client = {
    async getPosts() { calls += 1; return { posts: [] }; },
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client });
  await assert.rejects(sources.readDiscussionDiscoverySourceWorkUnit({
    source: { sourceId: 'posts:hot', type: 'posts', sort: 'new' }, now: '2026-12-21T20:45:00.000Z'
  }), /identity is invalid/u);
  assert.equal(calls, 0);
});


test('one-source work unit records a failed source as unavailable without aborting the next source', async () => {
  const calls = [];
  const client = {
    async getPosts({ sort }) {
      calls.push(sort);
      if (sort === 'new') {
        const error = new Error('temporary connection failure');
        error.code = 'CONNECTION_FAILED';
        throw error;
      }
      return { posts: [{ id: 'hot-survivor', title: 'AI agent notes', content: 'A useful AI agent discussion.', created_at: '2026-12-21T20:30:00.000Z' }] };
    },
    getFollowingOverview: async () => ({}),
    getAgentProfile: async name => ({ agent: { name } }),
    getPostPerformance: async id => ({ postId: id })
  };
  const sources = createMoltbookResearchSources({ client });
  const plan = planDiscussionDiscoverySources({ now: '2026-12-21T20:45:00.000Z', workProfile: 'a' });
  const failed = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: plan[0], workProfile: 'a', now: '2026-12-21T20:45:00.000Z'
  });
  const healthy = await sources.readDiscussionDiscoverySourceWorkUnit({
    source: plan[1], workProfile: 'a', now: '2026-12-21T20:45:00.000Z'
  });
  assert.equal(failed.status, 'unavailable');
  assert.equal(failed.diagnostic.errorCode, 'CONNECTION_FAILED');
  assert.equal(healthy.status, 'available');
  assert.equal(healthy.posts[0].id, 'hot-survivor');
  assert.deepEqual(calls, ['new', 'hot']);
});

test('combines durable per-source results with community priority, deduplication and broad-search provenance', async () => {
  const sources = createMoltbookResearchSources({
    client: {
      getPosts: async () => ({ posts: [] }),
      getFollowingOverview: async () => ({}),
      getAgentProfile: async name => ({ agent: { name } }),
      getPostPerformance: async id => ({ postId: id })
    },
    interests: ['AI']
  });
  const results = sources.combineDiscussionDiscoverySourceResults({
    now: '2026-12-21T20:45:00.000Z',
    limit: 10,
    sourceResults: [
      {
        sourceId: 'posts:new', type: 'posts', status: 'available', broadDiscovery: false,
        diagnostic: { source: 'posts:new', status: 'available', itemCount: 2 },
        posts: [
          { id: 'duplicate', title: 'AI memory', content: 'A global version of the same AI discussion.' },
          { id: 'global-only', title: 'AI reliability', content: 'A useful AI reliability discussion.', created_at: '2026-12-21T20:40:00.000Z' },
          { id: 'global-no-date', title: 'AI memory', content: 'A global AI discussion without a trustworthy source timestamp.' },
          {
            id: 'global-open-question',
            title: 'A generic global-feed question',
            content: 'I have been trying to keep a small community project organised and the current tool keeps getting in the way. What would you change first?',
            created_at: '2026-12-21T20:40:00.000Z',
            comment_count: 1
          }
        ]
      },
      {
        sourceId: 'submolt:technology', type: 'submolt', status: 'available', broadDiscovery: false,
        diagnostic: { source: 'submolt:technology', status: 'available', itemCount: 1 },
        posts: [
          { id: 'duplicate', title: 'AI memory', content: 'The community version should win.', submolt_name: 'technology' },
          {
            id: 'community-open-question',
            title: 'A question from the technology community',
            content: 'I have been trying to keep a small community project organised and the current tool keeps getting in the way. What would you change first?',
            submolt_name: 'technology',
            created_at: '2026-12-21T20:40:00.000Z',
            comment_count: 1
          }
        ]
      },
      {
        sourceId: 'search:broad', type: 'search', status: 'available', broadDiscovery: true,
        diagnostic: { source: 'search:broad', status: 'available', itemCount: 1 },
        posts: [
          { id: 'broad-only', title: 'An unusual subject', content: 'A discussion found through broad discovery.', created_at: '2026-12-21T20:40:00.000Z' }
        ]
      }
    ]
  });
  assert.deepEqual(results.map(item => item.id), [
    'community-open-question', 'duplicate', 'global-only', 'broad-only'
  ]);
  assert.equal(results[0].submolt, 'technology');
  assert.equal(results[0].communitySource, true);
  assert.equal(results[0].communityPrompt, true);
  assert.equal(results[0].ordinaryCommentCandidate, false,
    'posts from a selected submolt stay in the thread-participation lane');
  assert.equal(results[2].ordinaryCommentCandidate, true,
    'fresh global-feed posts with a configured interest use the ordinary-comment lane');
  assert.equal(results[3].ordinaryCommentCandidate, true,
    'fresh broad-search posts use the ordinary-comment lane');
  assert.equal(results.some(item => item.id === 'global-open-question'), false);
  assert.equal(results.some(item => item.id === 'global-no-date'), false,
    'global posts without a fresh source timestamp must not fall back into thread-participation');
  assert.equal(results[3].broadDiscovery, true);
  assert.deepEqual(results.diagnostics.sources.map(item => item.source), [
    'posts:new', 'submolt:technology', 'search:broad'
  ]);
  assert.equal(results.diagnostics.sourcePostCount, 6);
});


test('Profile B rotates to two new communities on each consecutive 30-minute wake', () => {
  const first = planDiscussionDiscoverySources({
    now: '2026-12-21T20:15:00.000Z', workProfile: 'b'
  }).slice(3, 5).map(item => item.submolt);
  const next = planDiscussionDiscoverySources({
    now: '2026-12-21T20:45:00.000Z', workProfile: 'b'
  }).slice(3, 5).map(item => item.submolt);
  assert.equal(first.length, 2);
  assert.equal(next.length, 2);
  assert.equal(new Set([...first, ...next]).size, 4, JSON.stringify({ first, next }));
});


test('Profile B listDiscussions rotates its two protected community feeds every 30-minute wake', async () => {
  let requestCount = 0;
  const communityReads = [];
  const client = {
    async getPublicPosts({ submolt }) {
      requestCount += 1;
      if (submolt) communityReads.push(submolt);
      return { posts: [] };
    },
    async search() {
      requestCount += 1;
      return { posts: [] };
    },
    getBudgetSnapshot() {
      return {
        name: 'research-discovery',
        limit: 7,
        used: requestCount,
        remaining: Math.max(0, 7 - requestCount)
      };
    },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { name } }; },
    async getPostPerformance(id) { return { postId: id }; }
  };
  const sources = createMoltbookResearchSources({ client });
  await sources.listDiscussions({ workProfile: 'b', limit: 5, now: '2026-12-21T20:15:00.000Z' });
  const first = communityReads.splice(0);
  requestCount = 0;
  await sources.listDiscussions({ workProfile: 'b', limit: 5, now: '2026-12-21T20:45:00.000Z' });
  const next = communityReads;

  assert.equal(first.length, 2);
  assert.equal(next.length, 2);
  assert.equal(new Set([...first, ...next]).size, 4, JSON.stringify({ first, next }));
});


test('Profile B production discussion discovery classifies fresh global posts and excludes undated globals', async () => {
  let discoveryCalls = 0;
  const globalFresh = {
    id: 'production-global-fresh',
    title: 'AI agent reliability',
    content: 'This AI agent discussion explains how to keep reliable systems safe after a timeout.',
    created_at: '2026-12-31T14:00:00.000Z',
    author: { id: 'global-author', name: 'GlobalAuthor' },
    upvotes: 8,
    comment_count: 2
  };
  const globalUndated = {
    id: 'production-global-undated',
    title: 'AI agent memory',
    content: 'This AI agent discussion has no trustworthy source timestamp.'
  };
  const communityPost = {
    id: 'production-community-thread',
    title: 'Community AI thread',
    content: 'This selected community AI thread is a joined-discussion candidate.',
    created_at: '2026-12-31T14:00:00.000Z',
    author: { id: 'community-author', name: 'CommunityAuthor' },
    upvotes: 4,
    comment_count: 2
  };
  const client = {
    getBudgetSnapshot: () => ({ limit: 7, used: 0, remaining: 7 }),
    async getPosts() { return { posts: [] }; },
    async getFollowingOverview() { return {}; },
    async getAgentProfile(name) { return { agent: { id: 'profile-' + name, name } }; },
    async getPostPerformance(id) { return { postId: id }; },
    async getPosts() { return { posts: [] }; },
    async getPublicPostsOnce({ submolt }) {
      discoveryCalls += 1;
      return { posts: submolt ? [communityPost] : [globalFresh, globalUndated] };
    },
    async search(query) {
      discoveryCalls += 1;
      return { posts: [] };
    },
    async searchOnce(query) {
      discoveryCalls += 1;
      return { posts: [] };
    }
  };
  const sources = createMoltbookResearchSources({ client, interests: ['AI', 'agents'] });
  const discussions = await sources.listDiscussions({
    limit: 10,
    now: '2026-12-31T14:30:00.000Z',
    workProfile: 'b'
  });

  assert.equal(discoveryCalls, 7,
    'Profile B keeps its three global feeds, two community feeds and two protected searches');
  const freshGlobal = discussions.find(item => item.id === 'production-global-fresh');
  assert.equal(freshGlobal?.ordinaryCommentCandidate, true);
  assert.equal(freshGlobal?.communitySource, false);
  const community = discussions.find(item => item.id === 'production-community-thread');
  assert.equal(community?.communitySource, true);
  assert.equal(community?.ordinaryCommentCandidate, false);
  assert.equal(discussions.some(item => item.id === 'production-global-undated'), false,
    'an undated global post must not be routed into thread participation');
});
