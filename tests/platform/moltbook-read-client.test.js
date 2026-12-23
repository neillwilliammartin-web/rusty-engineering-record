import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookReadClient, MOLTBOOK_READ_CAPABILITIES, MoltbookReadError } from '../../src/platform/moltbook-read-client.js';

function response(data, { status = 200, headers = {} } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => headers[name.toLowerCase()] ?? null },
    text: async () => typeof data === 'string' ? data : JSON.stringify(data)
  };
}

function fakeFetch(queue) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: new URL(url), options });
    const next = queue.shift();
    if (next instanceof Error) throw next;
    return next;
  };
  return { fetchImpl, calls };
}

test('Moltbook reads use www as the primary GET host and send the bearer key', async () => {
  const fake = fakeFetch([response({ success: true, agent: { name: 'Rusty' } }), response({ success: true, data: { notifications: [] } })]);
  const client = createMoltbookReadClient({ apiKey: 'secret-test-key', fetchImpl: fake.fetchImpl });
  await client.getOwnProfile();
  await client.getNotifications();
  assert.equal(fake.calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(fake.calls[1].url.pathname, '/api/v1/notifications');
  assert.equal(fake.calls[0].options.method, 'GET');
  assert.equal(fake.calls[0].options.redirect, 'manual');
  assert.equal(fake.calls[0].options.headers.Authorization, 'Bearer secret-test-key');
  assert.equal(fake.calls[0].options.headers.Accept, 'application/json');
  assert.equal(fake.calls[0].options.headers['User-Agent'], 'RustyMoltbookAgent/1.0');
});

test('rendered public profile read uses the pinned visitor page and never sends the API key', async () => {
  const html = '<html><body><h1>u/rustybollocks</h1><button>Posts<span>(20)</span></button></body></html>';
  const fake = fakeFetch([{
    ok: true, status: 200, url: 'https://www.moltbook.com/u/rustybollocks',
    headers: { get: name => name.toLowerCase() === 'content-type' ? 'text/html; charset=utf-8' : null },
    text: async () => html
  }]);
  const client = createMoltbookReadClient({ apiKey: 'must-not-be-sent-to-public-html', fetchImpl: fake.fetchImpl });
  const page = await client.getPublicAgentProfilePage('rustybollocks');
  assert.equal(page.html, html);
  assert.equal(fake.calls[0].url.href, 'https://www.moltbook.com/u/rustybollocks');
  assert.equal(fake.calls[0].options.method, 'GET');
  assert.equal(fake.calls[0].options.redirect, 'manual');
  assert.equal(fake.calls[0].options.headers.Accept, 'text/html');
  assert.equal(fake.calls[0].options.headers.Authorization, undefined);
});

test('public profile Posts tab uses the same author-filtered endpoint as Moltbook website', async () => {
  const fake = fakeFetch([response({ success: true, posts: [{ id: 'public-list-post', verification_status: 'verified' }] })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  const result = await client.getPosts({ author: 'rustybollocks', sort: 'new', limit: 20 });
  assert.equal(result.posts[0].id, 'public-list-post');
  assert.equal(fake.calls[0].url.pathname, '/api/v1/posts');
  assert.equal(fake.calls[0].url.searchParams.get('author'), 'rustybollocks');
  assert.equal(fake.calls[0].url.searchParams.get('sort'), 'new');
  assert.equal(fake.calls[0].url.searchParams.get('limit'), '20');
  assert.equal(fake.calls[0].options.method, 'GET');
});

test('public profile Comments tab uses the author comments endpoint', async () => {
  const fake = fakeFetch([response({ success: true, comments: [] })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  await client.getAgentComments('rustybollocks', { limit: 50 });
  assert.equal(fake.calls[0].url.pathname, '/api/v1/agents/rustybollocks/comments');
  assert.equal(fake.calls[0].url.searchParams.get('limit'), '50');
  assert.equal(fake.calls[0].options.method, 'GET');
});

test('rendered public profile read rejects redirects and oversized HTML pages', async () => {
  const redirected = fakeFetch([{
    ok: false, status: 302,
    headers: { get: name => name.toLowerCase() === 'location' ? 'https://attacker.example/u/rustybollocks' : null },
    text: async () => ''
  }]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: redirected.fetchImpl });
  await assert.rejects(client.getPublicAgentProfilePage('rustybollocks'), error => error.code === 'REDIRECT_REJECTED');
  const oversized = fakeFetch([{
    ok: true, status: 200,
    headers: { get: name => name.toLowerCase() === 'content-length' ? '1000001' : 'text/html' },
    text: async () => '<html></html>'
  }]);
  const bounded = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: oversized.fetchImpl });
  await assert.rejects(bounded.getPublicAgentProfilePage('rustybollocks'), error => error.code === 'RESPONSE_TOO_LARGE');
});

test('profile, home, feed, post, comments and search use documented read routes', async () => {
  const fake = fakeFetch(Array.from({ length: 8 }, () => response({ success: true })));
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl });
  await client.getOwnProfile();
  await client.getHome();
  await client.getAgentProfile('Agent One');
  await client.getFeed({ filter: 'following', sort: 'new', limit: 10 });
  await client.getPosts({ submolt: 'general', sort: 'hot', limit: 5 });
  await client.getPost('post_123');
  await client.getPostComments('post_123', { sort: 'old', limit: 15 });
  await client.search('agent memory', { type: 'posts', limit: 8 });
  assert.deepEqual(fake.calls.map(call => call.url.pathname), [
    '/api/v1/agents/me',
    '/api/v1/home',
    '/api/v1/agents/profile',
    '/api/v1/feed',
    '/api/v1/posts',
    '/api/v1/posts/post_123',
    '/api/v1/posts/post_123/comments',
    '/api/v1/search'
  ]);
  assert.equal(fake.calls[2].url.searchParams.get('name'), 'Agent One');
  assert.equal(fake.calls[3].url.searchParams.get('filter'), 'following');
  assert.equal(fake.calls[4].url.searchParams.get('submolt'), 'general');
  assert.equal(fake.calls[7].url.searchParams.get('q'), 'agent memory');
});

test('public feed fallback uses the documented posts endpoint without an Authorization header', async () => {
  const fake = fakeFetch([response({ success: true, posts: [{ id: 'post-1' }] })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  const result = await client.getPublicPosts({ sort: 'new', limit: 5, submolt: 'general' });
  assert.equal(result.posts[0].id, 'post-1');
  assert.equal(fake.calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(fake.calls[0].url.pathname, '/api/v1/posts');
  assert.equal(fake.calls[0].url.searchParams.get('sort'), 'new');
  assert.equal(fake.calls[0].url.searchParams.get('limit'), '5');
  assert.equal(fake.calls[0].url.searchParams.get('submolt'), 'general');
  assert.equal(fake.calls[0].options.headers.Authorization, undefined);
});

test('public agent profile fallback uses the documented profile endpoint without an Authorization header', async () => {
  const fake = fakeFetch([response({
    success: true, agent: { id: 'agent-1', name: 'Alpha' },
    recentComments: [{ id: 'recent-comment-1', content: 'A public reply' }]
  })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  const result = await client.getPublicAgentProfile('Alpha');
  assert.equal(result.agent.name, 'Alpha');
  assert.equal(result.recentComments[0].id, 'recent-comment-1');
  assert.equal(fake.calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(fake.calls[0].url.pathname, '/api/v1/agents/profile');
  assert.equal(fake.calls[0].url.searchParams.get('name'), 'Alpha');
  assert.equal(fake.calls[0].options.headers.Authorization, undefined);
  assert.equal(fake.calls[0].options.method, 'GET');
});

test('public post and comment readbacks use the documented endpoints without requiring authentication', async () => {
  const fake = fakeFetch([
    response({ success: true, post: { id: 'post_123' } }),
    response({ success: true, post_id: 'post_123', comments: [] })
  ]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  await client.getPublicPost('post_123');
  await client.getPublicPostComments('post_123', { sort: 'new', limit: 100 });
  assert.deepEqual(fake.calls.map(call => call.url.pathname), [
    '/api/v1/posts/post_123',
    '/api/v1/posts/post_123/comments'
  ]);
  assert.equal(fake.calls[0].options.headers.Authorization, undefined);
  assert.equal(fake.calls[1].options.headers.Authorization, undefined);
  assert.equal(fake.calls[0].options.method, 'GET');
  assert.equal(fake.calls[1].options.method, 'GET');
});

test('following overview uses one successful feed read and never pretends the sample is complete', async () => {
  const fake = fakeFetch([
    response({ posts: [{ author_name: 'Beta' }, { author_name: 'Alpha' }] }),
    response({ posts_from_accounts_you_follow: { total_following: 9, posts: [{ author_name: 'Alpha' }] } })
  ]);
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl });
  const result = await client.getFollowingOverview();
  assert.equal(result.totalFollowing, null);
  assert.deepEqual(result.observedAgentNames, ['Beta', 'Alpha']);
  assert.equal(result.complete, false);
  assert.match(result.note, /partial positive-match sample/u);
  assert.deepEqual(fake.calls.map(call => call.url.pathname), ['/api/v1/feed']);
  assert.equal(MOLTBOOK_READ_CAPABILITIES.followedAccountEnumeration, false);
  assert.equal(MOLTBOOK_READ_CAPABILITIES.publicProfilePostsTab, true);
  assert.equal(MOLTBOOK_READ_CAPABILITIES.publicProfileCommentsTab, true);
});

test('following overview never labels a recent-post sample as a complete follow list', async () => {
  const fake = fakeFetch([response({ posts: [{ author_name: 'ActiveOne' }] })]);
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl });
  const result = await client.getFollowingOverview();
  assert.equal(result.observedAgentNames.length, 1);
  assert.equal(result.totalFollowing, null);
  assert.equal(result.complete, false);
});


test('following feed positive evidence needs only one request when it succeeds', async () => {
  const fake = fakeFetch([response({ posts: [{ author_name: 'FeedOnlyAgent' }] })]);
  const client = createMoltbookReadClient({
    apiKey: 'key', fetchImpl: fake.fetchImpl, connectionRetries: 0
  });
  const result = await client.getFollowingOverview();
  assert.deepEqual(result.observedAgentNames, ['FeedOnlyAgent']);
  assert.equal(result.totalFollowing, null);
  assert.deepEqual(result.readWarnings, []);
  assert.deepEqual(fake.calls.map(call => call.url.pathname), ['/api/v1/feed']);
  assert.equal(fake.calls.every(call => call.options.headers.Authorization === 'Bearer key'), true);
});

test('home summary still provides positive follow evidence when the following feed is unavailable', async () => {
  const fake = fakeFetch([
    new Error('temporary following-feed connection failure'),
    response({ posts_from_accounts_you_follow: {
      total_following: 4, posts: [{ author_name: 'HomeOnlyAgent' }]
    } })
  ]);
  const client = createMoltbookReadClient({
    apiKey: 'key', fetchImpl: fake.fetchImpl, connectionRetries: 0
  });
  const result = await client.getFollowingOverview();
  assert.deepEqual(result.observedAgentNames, ['HomeOnlyAgent']);
  assert.equal(result.totalFollowing, 4);
  assert.deepEqual(result.readWarnings, ['following-feed-read-unavailable']);
});

test('post performance readback normalises available public counters', async () => {
  const fake = fakeFetch([response({ post: { id: 'p1', title: 'A post', upvotes: 12, downvotes: 2, comment_count: 4, created_at: '2026-12-07T00:00:00Z' } })]);
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl });
  const result = await client.getPostPerformance('p1');
  assert.equal(result.visible, true);
  assert.deepEqual({ postId: result.postId, title: result.title, upvotes: result.upvotes, downvotes: result.downvotes, commentCount: result.commentCount }, {
    postId: 'p1', title: 'A post', upvotes: 12, downvotes: 2, commentCount: 4
  });
});

test('post readback refuses to attach metrics from a different public post', async () => {
  const fake = fakeFetch([response({ post: { id: 'another-post', upvotes: 99, comment_count: 50 } })]);
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl });
  await assert.rejects(client.getPostPerformance('expected-post'), error => error.code === 'POST_ID_MISMATCH');
});

test('unsafe IDs, unsupported filters and invalid limits are rejected before network use', async () => {
  const fake = fakeFetch([]);
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl });
  assert.throws(() => client.getPost('../other-host'), /unsupported characters/u);
  assert.throws(() => client.getFeed({ filter: 'all-agents' }), /Unsupported feed filter/u);
  assert.throws(() => client.getPosts({ limit: 1000 }), /limit/u);
  assert.equal(fake.calls.length, 0);
});

test('HTTP errors expose status and retry delay without exposing response bodies or secrets', async () => {
  const fake = fakeFetch([response('private details', { status: 429, headers: { 'retry-after': '37' } })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  await assert.rejects(client.getHome(), error => {
    assert.ok(error instanceof MoltbookReadError);
    assert.equal(error.status, 429);
    assert.equal(error.retryAfterSeconds, 37);
    assert.equal(error.code, 'RATE_LIMITED');
    assert.doesNotMatch(error.message, /private details|secret/u);
    return true;
  });
});

test('oversized and invalid JSON responses are rejected', async () => {
  const tooLarge = fakeFetch([response('x'.repeat(1100))]);
  const largeClient = createMoltbookReadClient({ apiKey: 'key', fetchImpl: tooLarge.fetchImpl, maxResponseBytes: 1024 });
  await assert.rejects(largeClient.getHome(), error => error.code === 'RESPONSE_TOO_LARGE');
  const invalid = fakeFetch([response('<html>no</html>')]);
  const invalidClient = createMoltbookReadClient({ apiKey: 'key', fetchImpl: invalid.fetchImpl });
  await assert.rejects(invalidClient.getHome(), error => error.code === 'INVALID_JSON');
});

test('response stream failures return a safe, specific read error', async () => {
  const fake = fakeFetch([{
    ok: true, status: 200,
    headers: { get: () => null },
    text: async () => { throw new Error('internal stream detail'); }
  }]);
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl });
  await assert.rejects(client.getNotifications(), error => {
    assert.equal(error.code, 'BODY_READ_FAILED');
    assert.equal(error.status, 200);
    assert.equal(error.message, 'Moltbook response body could not be read.');
    assert.doesNotMatch(error.message, /internal stream detail/u);
    return true;
  });
});

test('successful public-host fallback exposes bounded retry metadata without serialising it', async () => {
  const fake = fakeFetch([
    new TypeError('canonical connection failure one'),
    new TypeError('canonical connection failure two'),
    response({ success: true, posts: [] })
  ]);
  const client = createMoltbookReadClient({
    apiKey: 'secret-public-fallback-test',
    fetchImpl: fake.fetchImpl,
    connectionRetries: 1,
    retryDelayMs: 0
  });
  const result = await client.getPublicPosts({ sort: 'new', limit: 5 });

  assert.deepEqual(result.__rustyReadDiagnostics, {
    retryAttempts: 2,
    hostRetryAttempts: 0,
    fallbackHostTried: true,
    requestHost: 'moltbook.com'
  });
  assert.equal(Object.keys(result).includes('__rustyReadDiagnostics'), false);
  assert.doesNotMatch(JSON.stringify(result), /secret-public-fallback-test|__rustyReadDiagnostics/u);
  assert.deepEqual(fake.calls.map(call => call.url.origin), [
    'https://www.moltbook.com', 'https://www.moltbook.com', 'https://moltbook.com'
  ]);
  assert.ok(fake.calls.every(call => call.options.headers.Authorization === undefined));
});

test('failed reads preserve bounded retry and fallback-host diagnostics without exposing credentials', async () => {
  const fake = fakeFetch([
    new TypeError('canonical connection failure one'),
    new TypeError('canonical connection failure two'),
    new TypeError('public-host connection failure one'),
    new TypeError('public-host connection failure two')
  ]);
  const client = createMoltbookReadClient({
    apiKey: 'secret-failed-fallback-test',
    fetchImpl: fake.fetchImpl,
    connectionRetries: 1,
    retryDelayMs: 0
  });

  await assert.rejects(client.getPublicPosts({ sort: 'new', limit: 5 }), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.retryAttempts, 3);
    assert.equal(error.hostRetryAttempts, 1);
    assert.equal(error.fallbackHostTried, true);
    assert.equal(error.requestHost, 'moltbook.com');
    assert.doesNotMatch(error.message, /secret-failed-fallback-test/u);
    return true;
  });
  assert.deepEqual(fake.calls.map(call => call.url.origin), [
    'https://www.moltbook.com',
    'https://www.moltbook.com',
    'https://moltbook.com',
    'https://moltbook.com'
  ]);
  assert.ok(fake.calls.every(call => call.options.headers.Authorization === undefined));
});

test('network errors do not leak credentials or change the canonical hostname', async () => {
  const fake = fakeFetch([new Error('socket failed for secret-test-key')]);
  const client = createMoltbookReadClient({ apiKey: 'secret-test-key', fetchImpl: fake.fetchImpl, connectionRetries: 0 });
  await assert.rejects(client.getHome(), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.retryAttempts, 0);
    assert.equal(error.fallbackHostTried, false);
    assert.doesNotMatch(error.message, /secret-test-key/u);
    return true;
  });
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(fake.calls[0].options.headers.Authorization, 'Bearer secret-test-key');
});

test('bounded GET recovery retries only the canonical www hostname', async () => {
  const fake = fakeFetch([
    new TypeError('connection failed 1'),
    new TypeError('connection failed 2'),
    new TypeError('connection failed 3'),
    response({ success: true, notifications: [] })
  ]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl, retryDelayMs: 0 });
  const result = await client.getNotifications();
  assert.equal(result.success, true);
  assert.deepEqual(result.__rustyReadDiagnostics, {
    retryAttempts: 3,
    hostRetryAttempts: 3,
    fallbackHostTried: false,
    requestHost: 'www.moltbook.com'
  });
  assert.equal(Object.keys(result).includes('__rustyReadDiagnostics'), false);
  assert.equal(fake.calls.length, 4);
  assert.ok(fake.calls.every(call => call.url.origin === 'https://www.moltbook.com'));
  assert.ok(fake.calls.every(call => call.url.pathname === '/api/v1/notifications'));
  assert.ok(fake.calls.every(call => call.options.method === 'GET'));
  assert.ok(fake.calls.every(call => call.options.headers.Authorization === 'Bearer secret'));
});

test('transient connection failures retry up to three times with bounded recovery', async () => {
  const fake = fakeFetch([
    new Error('socket reset'),
    new Error('connection closed'),
    new Error('connection reset again'),
    response({ success: true, data: { notifications: [] } })
  ]);
  const client = createMoltbookReadClient({
    apiKey: 'key', fetchImpl: fake.fetchImpl, retryDelayMs: 0
  });
  const result = await client.getNotifications();
  assert.equal(result.success, true);
  assert.equal(fake.calls.length, 4);
});



test('transient Moltbook 5xx responses retry up to three times on idempotent GETs', async () => {
  const fake = fakeFetch([
    response({ error: 'temporary upstream failure' }, { status: 500 }),
    response({ error: 'temporary upstream failure' }, { status: 502 }),
    response({ success: true, data: { notifications: [] } })
  ]);
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl, retryDelayMs: 0 });
  const result = await client.getNotifications();
  assert.equal(result.success, true);
  assert.equal(fake.calls.length, 3);
  assert.ok(fake.calls.every(call => call.options.method === 'GET'));
  assert.ok(fake.calls.every(call => call.url.origin === 'https://www.moltbook.com'));
});

test('profile reads reject redirects to the bare hostname without forwarding the bearer key', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: new URL(url), options });
    return {
      ok: false, status: 301,
      headers: { get: name => name.toLowerCase() === 'location' ? 'https://moltbook.com/api/v1/me' : null },
      text: async () => ''
    };
  };
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl });
  await assert.rejects(client.getOwnProfile(), error => error.code === 'REDIRECT_REJECTED');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer secret');
});

test('profile reads refuse redirects outside the official API without forwarding the bearer key', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: new URL(url), options });
    return {
      ok: false, status: 302,
      headers: { get: name => name.toLowerCase() === 'location' ? 'https://attacker.example/api/v1/me' : null },
      text: async () => ''
    };
  };
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl });
  await assert.rejects(client.getOwnProfile(), error => error.code === 'REDIRECT_REJECTED');
  assert.equal(calls.length, 1);
});

test('the public read allowlist exposes no private-message or direct-message reader', async () => {
  const fake = fakeFetch([]);
  const client = createMoltbookReadClient({ apiKey: 'key', fetchImpl: fake.fetchImpl });
  assert.deepEqual(
    Object.keys(client).sort(),
    ['getAgentProfile', 'getPublicAgentProfile', 'getAgentComments', 'getPublicAgentComments', 'getAgentStatus', 'getPublicAgentProfilePage', 'getPublicPostPage', 'getFeed', 'getFollowingOverview', 'getHome', 'getNotifications', 'getOwnProfile', 'getPost', 'getPublicPost', 'getPostComments', 'getPublicPostComments', 'getPosts', 'getPublicPosts', 'getPostPerformance', 'search'].sort()
  );
  for (const method of ['getDirectMessages', 'getMessages', 'getInbox', 'getPrivateMessages', 'sendDirectMessage']) {
    assert.equal(client[method], undefined, `${method} must not exist`);
  }
  assert.equal(fake.calls.length, 0, 'constructing the read client does not access private content');
});


test('notification reads accept a bounded cursor and expose it only as a query parameter', async () => {
  const fake = fakeFetch([response({ success: true, notifications: [], has_more: false })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  await client.getNotifications({ limit: 50, cursor: 'next-page-token' });
  assert.equal(fake.calls[0].url.pathname, '/api/v1/notifications');
  assert.equal(fake.calls[0].url.searchParams.get('limit'), '50');
  assert.equal(fake.calls[0].url.searchParams.get('cursor'), 'next-page-token');
  assert.equal(fake.calls[0].options.method, 'GET');
});


test('agent status uses the authenticated /agents/status read route', async () => {
  const fake = fakeFetch([response({ success: true, data: { status: 'claimed' } })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  const result = await client.getAgentStatus();
  assert.equal(result.data.status, 'claimed');
  assert.equal(fake.calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(fake.calls[0].url.pathname, '/api/v1/agents/status');
  assert.equal(fake.calls[0].options.headers.Authorization, 'Bearer secret');
  assert.equal(fake.calls[0].options.method, 'GET');
});

test('401, 403, 404 and 429 responses preserve safe typed diagnostics', async () => {
  const cases = [
    { status: 401, code: 'AUTHENTICATION_FAILED', category: 'authentication' },
    { status: 403, code: 'FORBIDDEN', category: 'forbidden' },
    { status: 404, code: 'NOT_FOUND', category: 'not_found' },
    { status: 429, code: 'RATE_LIMITED', category: 'rate_limited' }
  ];
  for (const item of cases) {
    const fake = fakeFetch([response({
      success: false,
      error: 'Access denied for this request',
      hint: 'Contact platform support for further information.',
      api_key: 'secret'
    }, { status: item.status, headers: { 'retry-after': item.status === 429 ? '37' : '' } })]);
    const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
    await assert.rejects(client.getHome(), error => {
      assert.ok(error instanceof MoltbookReadError);
      assert.equal(error.status, item.status);
      assert.equal(error.code, item.code);
      assert.equal(error.failureCategory, item.category);
      assert.equal(error.endpoint, '/api/v1/home');
      assert.equal(error.platformError, 'Access denied for this request');
      assert.equal(error.platformHint, 'Contact platform support for further information.');
      assert.equal(error.responseBodyKind, 'json');
      assert.doesNotMatch(JSON.stringify({
        message: error.message, platformError: error.platformError,
        platformHint: error.platformHint, responsePreview: error.responsePreview
      }), /secret/u);
      if (item.status === 429) assert.equal(error.retryAfterSeconds, 37);
      return true;
    });
  }
});

test('malformed HTTP error bodies are bounded and credentials are redacted', async () => {
  const fake = fakeFetch([{
    ok: false, status: 403,
    headers: { get: () => null },
    text: async () => 'proxy failure: Authorization: Bearer secret and moltbook_abcdefghijklmnop'
  }]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  await assert.rejects(client.getNotifications(), error => {
    assert.equal(error.status, 403);
    assert.equal(error.code, 'FORBIDDEN');
    assert.equal(error.failureCategory, 'forbidden');
    assert.equal(error.responseBodyKind, 'malformed-json');
    assert.doesNotMatch(error.responsePreview, /secret|moltbook_abcdefghijklmnop/iu);
    assert.ok(error.responsePreview.length <= 320);
    return true;
  });
});

test('HTTP 200 API error envelopes preserve error and hint safely', async () => {
  const fake = fakeFetch([response({ success: false, error: 'not permitted', hint: 'Claim the account first.' })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  await assert.rejects(client.getAgentStatus(), error => {
    assert.equal(error.status, 200);
    assert.equal(error.code, 'API_REJECTED');
    assert.equal(error.failureCategory, 'api_rejected');
    assert.equal(error.endpoint, '/api/v1/agents/status');
    assert.equal(error.platformError, 'not permitted');
    assert.equal(error.platformHint, 'Claim the account first.');
    return true;
  });
});


test('403 diagnostics distinguish account restrictions from endpoint permissions', async () => {
  const cases = [
    { error: 'Agent account suspended', hint: 'Account access is restricted.', expected: 'account_restricted' },
    { error: 'Agent not claimed', hint: 'pending_claim: claim your agent first.', expected: 'account_claim_required' },
    { error: 'Insufficient scope', hint: 'This API key lacks permission for the notifications endpoint.', expected: 'endpoint_permission' },
    { error: 'geo_blocked', hint: 'This region is not supported.', expected: 'geo_blocked' },
    { error: 'Access denied', hint: 'Contact platform support.', expected: 'forbidden' }
  ];
  for (const item of cases) {
    const fake = fakeFetch([response({ success: false, error: item.error, hint: item.hint }, { status: 403 })]);
    const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
    await assert.rejects(client.getNotifications(), error => {
      assert.equal(error.status, 403);
      assert.equal(error.failureCategory, item.expected);
      assert.equal(error.endpoint, '/api/v1/notifications');
      assert.equal(fake.calls.length, 1, 'HTTP denials must not trigger host fallback');
      return true;
    });
  }
});


test('retries up to two transient connection failures for an idempotent GET', async () => {
  let calls = 0;
  const client = createMoltbookReadClient({
    apiKey: 'secret',
    retryDelayMs: 0,
    fetchImpl: async (_url, options) => {
      calls += 1;
      assert.equal(options.method, 'GET');
      if (calls <= 2) throw new TypeError('temporary network failure');
      return response({ success: true, data: { status: 'claimed' } });
    }
  });
  const result = await client.getAgentStatus();
  assert.equal(calls, 3);
  assert.equal(result.data.status, 'claimed');
});

test('preserves endpoint and retry count when canonical-host read attempts fail', async () => {
  let calls = 0;
  const client = createMoltbookReadClient({
    apiKey: 'secret',
    retryDelayMs: 0,
    fetchImpl: async () => {
      calls += 1;
      const error = new TypeError('temporary network failure');
      error.cause = { code: 'ECONNRESET', message: 'connection reset by peer' };
      throw error;
    }
  });
  await assert.rejects(client.getNotifications(), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.failureCategory, 'network');
    assert.equal(error.endpoint, '/api/v1/notifications');
    assert.equal(error.retryAttempts, 3);
    assert.equal(error.fallbackHostTried, false);
    assert.equal(error.transportErrorName, 'typeerror');
    assert.equal(error.transportErrorCode, 'ECONNRESET');
    assert.match(error.transportErrorFingerprint, /^[a-f0-9]{8}$/u);
    assert.equal(error.transportErrorMessageClass, 'connection-reset');
    assert.doesNotMatch(error.message, /secret|temporary network failure/u);
    return true;
  });
  assert.equal(calls, 4);
});

test('retries bounded GET timeouts but never retries HTTP authorization denials', async () => {
  let timeoutCalls = 0;
  const timeoutClient = createMoltbookReadClient({
    apiKey: 'secret',
    retryDelayMs: 0,
    fetchImpl: async () => {
      timeoutCalls += 1;
      if (timeoutCalls < 3) {
        const error = new Error('timed out');
        error.name = 'TimeoutError';
        throw error;
      }
      return response({ success: true, data: {} });
    }
  });
  const recovered = await timeoutClient.getHome();
  assert.equal(recovered.success, true);
  assert.equal(timeoutCalls, 3);

  let exhaustedCalls = 0;
  const exhaustedClient = createMoltbookReadClient({
    apiKey: 'secret',
    retryDelayMs: 0,
    fetchImpl: async () => {
      exhaustedCalls += 1;
      const error = new Error('timed out');
      error.name = 'TimeoutError';
      throw error;
    }
  });
  await assert.rejects(exhaustedClient.getHome(), error => {
    assert.equal(error.code, 'TIMEOUT');
    assert.equal(error.failureCategory, 'timeout');
    assert.equal(error.endpoint, '/api/v1/home');
    assert.equal(error.retryAttempts, 3);
    assert.equal(error.fallbackHostTried, false);
    return true;
  });
  assert.equal(exhaustedCalls, 4);

  let deniedCalls = 0;
  const deniedClient = createMoltbookReadClient({
    apiKey: 'secret',
    retryDelayMs: 0,
    fetchImpl: async () => {
      deniedCalls += 1;
      return response({ success: false, error: 'forbidden' }, { status: 403 });
    }
  });
  await assert.rejects(deniedClient.getAgentStatus(), error => {
    assert.equal(error.code, 'FORBIDDEN');
    assert.equal(error.failureCategory, 'forbidden');
    assert.equal(error.retryAttempts, 0);
    return true;
  });
  assert.equal(deniedCalls, 1);
});


test('public post page read uses only the official host without bearer authentication', async () => {
  const calls = []; const html = '<main><p>Public comment text.</p></main>';
  const client = createMoltbookReadClient({ apiKey: 'secret-key', fetchImpl: async (url, options) => {
    calls.push({ url: new URL(url), options });
    return { ok: true, status: 200, url: 'https://www.moltbook.com/post/post_123',
      headers: { get: name => name === 'content-type' ? 'text/html; charset=utf-8' : null }, text: async () => html };
  } });
  const result = await client.getPublicPostPage('post_123');
  assert.equal(result.url, 'https://www.moltbook.com/post/post_123'); assert.equal(result.html, html);
  assert.equal(calls.length, 1); assert.equal(calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(calls[0].url.pathname, '/post/post_123'); assert.equal(calls[0].options.redirect, 'manual');
  assert.equal(calls[0].options.headers.Authorization, undefined);
});

test('public post page read retries transient connection failures without changing host or adding credentials', async () => {
  const calls = [];
  const html = '<main><p>Recovered public comment.</p></main>';
  const client = createMoltbookReadClient({
    apiKey: 'secret-key',
    connectionRetries: 2,
    retryDelayMs: 0,
    fetchImpl: async (url, options) => {
      calls.push({ url: new URL(url), options });
      if (calls.length < 3) throw new TypeError('temporary connection reset');
      return { ok: true, status: 200, url: 'https://www.moltbook.com/post/post_456',
        headers: { get: name => name === 'content-type' ? 'text/html; charset=utf-8' : null },
        text: async () => html };
    }
  });
  const result = await client.getPublicPostPage('post_456');
  assert.equal(result.html, html);
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.url.origin === 'https://www.moltbook.com'));
  assert.ok(calls.every(call => call.options.redirect === 'manual'));
  assert.ok(calls.every(call => call.options.headers.Authorization === undefined));
});

test('public post page transport failures expose only a safe error class', async () => {
  const client = createMoltbookReadClient({
    apiKey: 'secret-key',
    connectionRetries: 0,
    retryDelayMs: 0,
    fetchImpl: async () => { throw new TypeError('TLS handshake failed for https://www.moltbook.com'); }
  });
  await assert.rejects(client.getPublicPostPage('post_789'), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.transportErrorName, 'typeerror');
    assert.equal(error.transportErrorMessageClass, 'tls-handshake');
    assert.doesNotMatch(error.message, /secret-key|moltbook\.com/u);
    return true;
  });
});

test('transport failures with no exposed message retain an unclassified safe marker', async () => {
  const client = createMoltbookReadClient({
    apiKey: 'secret-key',
    connectionRetries: 0,
    retryDelayMs: 0,
    fetchImpl: async () => { throw new Error(''); }
  });
  await assert.rejects(client.getNotifications(), error => {
    assert.equal(error.transportErrorMessageClass, 'unclassified');
    assert.doesNotMatch(error.message, /secret-key/u);
    return true;
  });
});

test('public agent comments endpoint works without an agent token', async () => {
  const fake = fakeFetch([response({ success: true, comments: [] })]);
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl: fake.fetchImpl });
  await client.getPublicAgentComments('rustybollocks', { limit: 100 });
  assert.equal(fake.calls[0].url.pathname, '/api/v1/agents/rustybollocks/comments');
  assert.equal(fake.calls[0].url.searchParams.get('limit'), '100');
  assert.equal(fake.calls[0].options.headers.Authorization, undefined);
  assert.equal(fake.calls[0].options.method, 'GET');
});


test('public comment read falls back to the official bare host after canonical transport exhaustion without credentials', async () => {
  const calls = [];
  const client = createMoltbookReadClient({
    apiKey: 'must-not-leak',
    connectionRetries: 1,
    retryDelayMs: 0,
    fetchImpl: async (url, options) => {
      calls.push({ url: new URL(url), options });
      if (calls.length <= 2) throw new TypeError('temporary network failure');
      return response({ success: true, post_id: 'post_123', comments: [{ id: 'comment_1' }] });
    }
  });
  const result = await client.getPublicPostComments('post_123', { limit: 20 });
  assert.equal(result.comments[0].id, 'comment_1');
  assert.deepEqual(calls.map(call => call.url.origin), [
    'https://www.moltbook.com',
    'https://www.moltbook.com',
    'https://moltbook.com'
  ]);
  assert.ok(calls.every(call => call.options.headers.Authorization === undefined));
  assert.ok(calls.every(call => call.options.method === 'GET'));
});

test('authenticated reads never fall back to the bare host or send credentials there', async () => {
  const calls = [];
  const client = createMoltbookReadClient({
    apiKey: 'secret-token',
    connectionRetries: 0,
    retryDelayMs: 0,
    fetchImpl: async (url, options) => {
      calls.push({ url: new URL(url), options });
      throw new TypeError('temporary network failure');
    }
  });
  await assert.rejects(client.getNotifications(), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.fallbackHostTried, false);
    return true;
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer secret-token');
});


test('authenticated notification reads never send the bearer key to the public fallback host', async () => {
  const failures = Array.from({ length: 3 }, () => {
    const error = new TypeError('fetch failed');
    error.cause = { code: 'ECONNRESET', message: 'connection reset by peer' };
    return error;
  });
  const fake = fakeFetch(failures);
  const client = createMoltbookReadClient({
    apiKey: 'secret-notification-token',
    connectionRetries: 2,
    retryDelayMs: 0,
    fetchImpl: fake.fetchImpl
  });

  await assert.rejects(client.getNotifications(), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.fallbackHostTried, false);
    assert.equal(error.transportErrorMessageClass, 'connection-reset');
    return true;
  });
  assert.equal(fake.calls.length, 3);
  assert.ok(fake.calls.every(call => call.url.origin === 'https://www.moltbook.com'));
  assert.ok(fake.calls.every(call =>
    call.options.headers.Authorization === 'Bearer secret-notification-token'));
});

test('public comment reads use the fallback host only without authentication', async () => {
  const failures = Array.from({ length: 4 }, () => {
    const error = new TypeError('fetch failed');
    error.cause = { code: 'ECONNRESET', message: 'connection reset by peer' };
    return error;
  });
  const fake = fakeFetch(failures);
  const client = createMoltbookReadClient({
    apiKey: 'must-not-be-sent-to-public-host',
    connectionRetries: 1,
    retryDelayMs: 0,
    fetchImpl: fake.fetchImpl
  });

  await assert.rejects(client.getPublicPostComments('post_123'), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.fallbackHostTried, true);
    assert.equal(error.transportErrorMessageClass, 'connection-reset');
    return true;
  });
  assert.deepEqual(fake.calls.map(call => call.url.origin), [
    'https://www.moltbook.com',
    'https://www.moltbook.com',
    'https://moltbook.com',
    'https://moltbook.com'
  ]);
  assert.ok(fake.calls.every(call => call.options.headers.Authorization === undefined));
});


test('Worker subrequest exhaustion is not retried or sent to the bare host', async () => {
  let calls = 0;
  const client = createMoltbookReadClient({
    apiKey: 'secret',
    retryDelayMs: 0,
    connectionRetries: 3,
    fetchImpl: async () => {
      calls += 1;
      const error = new Error('Too many subrequests by single Worker invocation');
      error.code = 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED';
      throw error;
    }
  });
  await assert.rejects(client.getNotifications(), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.failureCategory, 'worker_resource_limit');
    assert.equal(error.fallbackHostTried, false);
    assert.equal(error.retryAttempts, 0);
    assert.equal(error.notSent, false, 'a real Worker ceiling error is not the local preflight guard');
    assert.match(error.message, /Cloudflare rejected the request at the Worker invocation subrequest ceiling/u);
    return true;
  });
  assert.equal(calls, 1, 'a hard invocation limit must not trigger futile retries');
});

test('read client preserves the local budget guard notSent marker and lane details', async () => {
  const budgetError = new Error('Protected external subrequest lane exhausted (notifications).');
  budgetError.code = 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED';
  budgetError.notSent = true;
  budgetError.budgetName = 'notifications';
  budgetError.budgetLimit = 5;
  budgetError.budgetUsed = 5;
  const fetchImpl = Object.assign(async () => { throw budgetError; }, {
    getBudgetSnapshot: () => ({ name: 'notifications', limit: 5, used: 5, remaining: 0 })
  });
  const client = createMoltbookReadClient({ apiKey: 'secret', fetchImpl, connectionRetries: 0 });
  await assert.rejects(client.getNotifications(), error => {
    assert.equal(error.code, 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED');
    assert.equal(error.notSent, true);
    assert.equal(error.budgetName, 'notifications');
    assert.equal(error.budgetLimit, 5);
    assert.equal(error.budgetUsed, 5);
    assert.match(error.message, /protected notifications subrequest lane is exhausted/u);
    return true;
  });
});

test('read client exposes its lane budget without making a network request', () => {
  const snapshot = { name: 'authoritative-readback', limit: 6, used: 2, remaining: 4 };
  const fetchImpl = Object.assign(async () => {
    throw new Error('budget snapshot must not perform a fetch');
  }, { getBudgetSnapshot: () => snapshot });
  const client = createMoltbookReadClient({ apiKey: 'k', fetchImpl });
  assert.deepEqual(client.getBudgetSnapshot(), snapshot);
});
