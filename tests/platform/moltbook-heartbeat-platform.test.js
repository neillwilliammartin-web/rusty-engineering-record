import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookHeartbeatPlatform, parseMoltbookPublicProfileIdentity, parseMoltbookPublicProfilePosts } from '../../src/platform/moltbook-heartbeat-platform.js';
import { createPublicActionIntent } from '../../src/domain/public-actions.js';

function response(data, { status = 200 } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    text: async () => JSON.stringify(data)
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

function renderProfilePage(name, posts) {
  const rustysPosts = posts.filter(post => {
    const author = post.author ?? post.agent ?? {};
    const authorId = author.id ?? post.author_id ?? post.agent_id ?? null;
    return authorId === null || String(authorId) === 'rusty-1';
  });
  const cards = rustysPosts.map(post =>
    '<div class="relative block bg-card"><a href="/post/' + post.id + '">' +
    (post.verification_status === 'verified' ? '<span class="text-green-400" title="AI challenge passed">✅ Verified</span>' : '') +
    (post.title ? '<h3>' + post.title + '</h3>' : '') +
    '<div>· ' + (post.created_at ?? post.createdAt ?? '') + '</div>' +
    '</a></div>'
  ).join('');
  return '<main><h1>u/' + name + '</h1><button>Posts<span>(' + rustysPosts.length +
    ')</span></button><div class="space-y-4">' + cards + '</div></main>';
}

function publicProfileShell(name = 'rustybollocks') {
  return '<html><head><title>u/' + name + ' | moltbook</title>' +
    '<meta property="og:title" content="u/' + name + ' | moltbook" />' +
    '<meta property="og:url" content="https://moltbook.com/u/' + name + '" />' +
    '</head><body><div id="__next"></div></body></html>';
}

function renderPublicProfilePage(name, posts = []) {
  return publicProfileShell(name).replace('<div id="__next"></div>', renderProfilePage(name, posts));
}

function readClient(overrides = {}) {
  return {
    async getOwnProfile() { return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' } } }; },
    async getAgentStatus() { return { success: true, data: { status: 'claimed' } }; },
    async getAgentProfile() { return { success: true, data: {
      agent: { id: 'rusty-1', name: 'rustybollocks' },
      recentPosts: [{
        id: 'public-post-1', title: 'A public Rusty post', content: 'Exact original post text.',
        submolt: { name: 'general' }, author: { id: 'rusty-1', name: 'rustybollocks' },
        verification_status: 'verified', created_at: '2026-12-08T21:05:00.000Z'
      }],
      recentComments: [
        { id: 'public-comment-1', content: 'An older public reply.', post_id: 'post-parent-1',
          author_id: 'rusty-1', author_name: 'rustybollocks', verification_status: 'verified',
          created_at: '2026-12-08T21:10:00.000Z' },
        { id: 'public-comment-2', content: 'The latest public reply.', post_id: 'post-parent-2',
          parent_id: 'parent-comment', author: { id: 'rusty-1', name: 'rustybollocks' },
          verification_status: 'pending', created_at: '2026-12-08T21:20:00.000Z' }
      ]
    } }; },
    async getPublicAgentProfile(name) { return this.getAgentProfile(name); },
    async getPublicAgentProfilePage(name) {
      const profile = await this.getPublicAgentProfile(name);
      const root = profile?.data ?? profile;
      return { html: renderPublicProfilePage(name, root?.recentPosts ?? []) };
    },
    async getPosts({ author } = {}) {
      const profile = await this.getAgentProfile(author ?? 'rustybollocks');
      const root = profile?.data ?? profile;
      return { success: true, data: { posts: root?.recentPosts } };
    },
    async getPublicPosts(options) { return this.getPosts(options); },
    async getAgentComments(name) {
      const profile = await this.getAgentProfile(name);
      const root = profile?.data ?? profile;
      return { success: true, data: { comments: root?.recentComments } };
    },
    async getPublicAgentComments(name, options) { return this.getAgentComments(name, options); },
    async getPost() { return { success: true, data: { post: null } }; },
    async getPublicPost(id) { return this.getPost(id); },
    async getPostComments() { return { success: true, data: { comments: [] } }; },
    async getPublicPostComments(id, options) { return this.getPostComments(id, options); },
    ...overrides
  };
}

function intent(kind, sourceId, payload, id = 'action-1') {
  return createPublicActionIntent({
    id, idempotencyKey: 'key-' + id, kind, sourceId, payload,
    createdAt: '2026-12-07T12:00:00.000Z'
  });
}


test('public profile snapshot never treats missing verification or a foreign author as a verified Rusty item', async () => {
  const client = readClient({
    async getAgentProfile() { return { success: true, data: {
      agent: { id: 'rusty-1', name: 'rustybollocks' },
      recentPosts: [
        { id: 'post-missing-status', content: 'No status field.', author: { id: 'rusty-1', name: 'rustybollocks' } },
        { id: 'post-wrong-author', content: 'Someone else wrote this.', author: { id: 'other-id', name: 'SomeoneElse' }, verification_status: 'verified' }
      ],
      recentComments: [
        { id: 'comment-missing-status', content: 'Unknown status.', post_id: 'parent-1', author: { id: 'rusty-1', name: 'rustybollocks' } },
        { id: 'comment-wrong-author', content: 'Wrong author.', post_id: 'parent-2', author: { id: 'other-id', name: 'SomeoneElse' }, verification_status: 'verified' }
      ]
    } }; }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: client, fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.checkPublicProfile();
  assert.equal(result.publicFeed.posts[0].verificationStatus, 'unverified');
  assert.equal(result.publicFeed.posts[0].profileListedAndVerified, false);
  assert.equal(result.publicFeed.posts[1].authorConfirmed, false);
  assert.equal(result.publicFeed.posts[1].profileListedAndVerified, false);
  assert.equal(result.publicFeed.comments[0].profileListedAndVerified, false);
  assert.equal(result.publicFeed.comments[1].authorConfirmed, false);
  assert.equal(result.publicFeed.comments[1].profileListedAndVerified, false);
});

test('public profile identity requires the configured agent ID and never trusts a matching display name alone', async () => {
  const client = readClient({
    async getAgentProfile() { return { success: true, data: {
      agent: { id: 'rusty-1', name: 'rustybollocks' },
      recentPosts: [
        { id: 'wrong-id-matching-name', content: 'Not Rusty.', author: { id: 'other-id', name: 'rustybollocks' }, verification_status: 'verified' },
        { id: 'correct-id-no-name', content: 'Rusty, but no display name.', author: { id: 'rusty-1' }, verification_status: 'verified' },
        { id: 'name-only', content: 'No stable author ID.', author: { name: 'rustybollocks' }, verification_status: 'verified' }
      ],
      recentComments: []
    } }; }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: client, fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.checkPublicProfile();
  assert.equal(result.publicFeed.posts[0].authorConfirmed, false);
  assert.equal(result.publicFeed.posts[0].profileListedAndVerified, false);
  assert.equal(result.publicFeed.posts[1].authorConfirmed, true);
  assert.equal(result.publicFeed.posts[1].profileListedAndVerified, true);
  assert.equal(result.publicFeed.posts[2].authorConfirmed, false);
  assert.equal(result.publicFeed.posts[2].profileListedAndVerified, false);
});

test('profile check uses the normal public Posts tab list instead of profile metadata recentPosts', async () => {
  const client = readClient({
    async getAgentProfile() {
      return { success: true, data: {
        agent: { id: 'rusty-1', name: 'rustybollocks' },
        recentPosts: [{ id: 'internal-only-post', title: 'Not on the public tab', author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'verified' }],
        recentComments: []
      } };
    },
    async getPosts() {
      return { success: true, data: { posts: [
        { id: 'public-tab-post', title: 'Actually listed', author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'verified', created_at: '2026-12-09T18:00:00.000Z' }
      ] } };
    },
    async getAgentComments() { return { success: true, data: { comments: [] } }; }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: client, fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.checkPublicProfile();
  assert.equal(result.available, true);
  assert.deepEqual(result.publicFeed.posts.map(item => item.id), ['public-tab-post']);
  assert.equal(result.publicFeed.postsReturnedByPublicProfileList, 1);
});

test('profile check confirms the exact configured Rusty profile and rejects another account', async () => {
  const correct = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general', readClient: readClient(),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const publicCheck = await correct.checkPublicProfile();
  assert.equal(publicCheck.available, true);
  assert.equal(publicCheck.publicFeed.recentPosts, 1);
  assert.equal(publicCheck.publicFeed.recentComments, 2);
  assert.equal(publicCheck.publicFeed.publicProfileUrl, 'https://www.moltbook.com/u/rustybollocks');
  assert.equal(publicCheck.publicFeed.latestPostId, 'public-post-1');
  assert.equal(publicCheck.publicFeed.latestPostAt, '2026-12-08T21:05:00.000Z');
  assert.equal(publicCheck.publicFeed.latestCommentId, 'public-comment-2');
  assert.equal(publicCheck.publicFeed.latestCommentAt, '2026-12-08T21:20:00.000Z');
  assert.deepEqual(publicCheck.publicFeed.posts[0], {
    kind: 'post',
    id: 'public-post-1',
    postId: 'public-post-1',
    parentCommentId: null,
    title: 'A public Rusty post',
    text: 'Exact original post text.',
    textTruncated: false,
    submolt: 'general',
    authorId: 'rusty-1',
    authorName: 'rustybollocks',
    authorConfirmed: true,
    createdAt: '2026-12-08T21:05:00.000Z',
    verificationStatus: 'verified',
    publiclyListed: true,
    verificationPassed: true,
    profileListedAndVerified: true,
    publicUrl: 'https://www.moltbook.com/post/public-post-1',
    individualReadback: 'not-performed-by-profile-snapshot',
    apiVerificationStatus: 'verified',
    renderedListed: true,
    renderedVerificationStatus: 'verified',
    renderedTitle: 'A public Rusty post',
    renderedCreatedAt: null
  });
  assert.equal(publicCheck.publicFeed.comments[0].text, 'An older public reply.');
  assert.equal(publicCheck.publicFeed.comments[0].publicUrl, 'https://www.moltbook.com/post/post-parent-1');
  assert.equal(publicCheck.publicFeed.comments[0].profileListedAndVerified, false,
    'profile API comments are visible, but the Posts-tab badge cannot verify the Comments tab');
  assert.equal(publicCheck.publicFeed.comments[1].parentCommentId, 'parent-comment');
  assert.equal(publicCheck.publicFeed.comments[1].verificationStatus, 'pending');
  assert.equal(publicCheck.publicFeed.comments[1].profileListedAndVerified, false);
  assert.equal(publicCheck.publicFeed.postsVerifiedForRusty, 1);
  assert.equal(publicCheck.publicFeed.commentsVerifiedForRusty, 0, 'the Posts tab cannot prove a badge on comments');

  const wrong = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({ async getOwnProfile() { return { agent: { name: 'SomeoneElse' } }; } }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  assert.equal((await wrong.checkPublicProfile()).available, false);

  const noPublicFeed = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({ async getAgentProfile() { return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' } } }; } }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const unavailableFeed = await noPublicFeed.checkPublicProfile();
  assert.equal(unavailableFeed.available, false);
  assert.equal(unavailableFeed.reason, 'public-profile-post-or-comment-list-unavailable');

  const wrongPublicProfile = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({ async getAgentProfile() { return { success: true, data: { agent: { id: 'other-id', name: 'someone-else' }, recentPosts: [], recentComments: [] } }; } }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const mismatchedPublicProfile = await wrongPublicProfile.checkPublicProfile();
  assert.equal(mismatchedPublicProfile.available, false);
  assert.equal(mismatchedPublicProfile.reason, 'public-profile-name-does-not-match-configured-rusty-account');

  const wrongId = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'expected-id',
    defaultSubmolt: 'general', readClient: readClient(),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const wrongIdResult = await wrongId.checkPublicProfile();
  assert.equal(wrongIdResult.available, false);
  assert.equal(wrongIdResult.reason, 'profile-id-does-not-match-configured-rusty-account');

  const missingId = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general',
    readClient: readClient({ async getOwnProfile() { return { data: { agent: { name: 'rustybollocks' } } }; } }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  assert.equal((await missingId.checkPublicProfile()).reason, 'own-profile-response-had-no-agent-id');
});

test('rendered profile badge gets the fifth profile read before supplementary agent status', async () => {
  let coreUsed = 0;
  let publicUsed = 0;
  let pageCalls = 0;
  let statusCalls = 0;
  const coreClient = readClient({
    getBudgetSnapshot() { return { name: 'core', limit: 5, used: coreUsed, remaining: 5 - coreUsed }; },
    async getOwnProfile() {
      coreUsed += 1;
      return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' } } };
    },
    async getPublicAgentProfile(name) {
      coreUsed += 1;
      return { success: true, data: { agent: { id: 'rusty-1', name } } };
    },
    async getPublicPosts() {
      coreUsed += 1;
      return { success: true, data: { posts: [{
        id: 'public-post-1', title: 'A public Rusty post',
        author: { id: 'rusty-1', name: 'rustybollocks' },
        verification_status: 'verified', created_at: '2026-12-08T21:05:00.000Z'
      }] } };
    },
    async getPublicAgentComments() {
      coreUsed += 1;
      return { success: true, data: { comments: [] } };
    },
    async getAgentStatus() {
      statusCalls += 1;
      coreUsed += 1;
      return { success: true, data: { status: 'claimed' } };
    },
    async getPublicAgentProfilePage(name) {
      pageCalls += 1;
      coreUsed += 1;
      return { html: renderPublicProfilePage(name, [{
        id: 'public-post-1', title: 'A public Rusty post',
        author: { id: 'rusty-1', name: 'rustybollocks' },
        verification_status: 'verified', created_at: '2026-12-08T21:05:00.000Z'
      }]) };
    }
  });
  const publicClient = {
    getBudgetSnapshot() { return { name: 'public', limit: 5, used: publicUsed, remaining: 5 - publicUsed }; },
    async getPublicAgentProfile(name) {
      publicUsed += 1;
      return { success: true, data: { agent: { id: 'rusty-1', name } } };
    },
    async getPublicPosts() {
      publicUsed += 1;
      return { success: true, data: { posts: [{
        id: 'public-post-1', title: 'A public Rusty post',
        author: { id: 'rusty-1', name: 'rustybollocks' },
        verification_status: 'verified', created_at: '2026-12-08T21:05:00.000Z'
      }] } };
    },
    async getPublicAgentComments() {
      publicUsed += 1;
      return { success: true, data: { comments: [] } };
    }
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general', readClient: coreClient, readbackClient: publicClient,
    fetchImpl: async () => { throw new Error('not used'); }
  });

  const result = await platform.checkPublicProfile();
  assert.equal(pageCalls, 1, 'the rendered Posts tab gets the fifth read');
  assert.equal(statusCalls, 0, 'supplementary status must not consume the rendered-read slot');
  assert.equal(coreUsed, 5, 'all five profile-health reads stay on the core-read pool');
  assert.equal(publicUsed, 0, 'profile health must not consume the fresh-action readback pool');
  assert.equal(result.publicFeed.renderedProfileReadback.attempted, true);
  assert.equal(result.publicFeed.renderedProfileReadback.status, 'parsed');
  assert.equal(result.publicFeed.renderedProfileReadback.postsParsed, 1);
  assert.equal(result.agentStatusReadbackStatus, 'skipped-rendered-profile-priority');
  assert.equal(result.publicFeed.posts[0].verificationPassed, true);
  assert.equal(result.publicFeed.posts[0].verificationStatus, 'verified');
});

test('agent status uses the remaining fifth read when no rendered post badge needs checking', async () => {
  let coreUsed = 0;
  let publicUsed = 0;
  let statusCalls = 0;
  let pageCalls = 0;
  const coreClient = readClient({
    getBudgetSnapshot() { return { name: 'core', limit: 5, used: coreUsed, remaining: 5 - coreUsed }; },
    async getOwnProfile() {
      coreUsed += 1;
      return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' } } };
    },
    async getPublicAgentProfile(name) {
      coreUsed += 1;
      return { success: true, data: { agent: { id: 'rusty-1', name } } };
    },
    async getPublicPosts() { coreUsed += 1; return { success: true, data: { posts: [] } }; },
    async getPublicAgentComments() { coreUsed += 1; return { success: true, data: { comments: [] } }; },
    async getAgentStatus() {
      statusCalls += 1;
      coreUsed += 1;
      return { success: true, data: { status: 'claimed' } };
    },
    async getPublicAgentProfilePage() {
      pageCalls += 1;
      coreUsed += 1;
      return { html: publicProfileShell() };
    }
  });
  const publicClient = {
    getBudgetSnapshot() { return { name: 'public', limit: 5, used: publicUsed, remaining: 5 - publicUsed }; },
    async getPublicAgentProfile(name) {
      publicUsed += 1;
      return { success: true, data: { agent: { id: 'rusty-1', name } } };
    },
    async getPublicPosts() { publicUsed += 1; return { success: true, data: { posts: [] } }; },
    async getPublicAgentComments() { publicUsed += 1; return { success: true, data: { comments: [] } }; }
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general', readClient: coreClient, readbackClient: publicClient,
    fetchImpl: async () => { throw new Error('not used'); }
  });

  const result = await platform.checkPublicProfile();
  assert.equal(pageCalls, 0, 'an empty Posts tab does not need a rendered badge read');
  assert.equal(statusCalls, 1, 'the remaining read is retained for account status');
  assert.equal(coreUsed, 5, 'the five-read profile-health cap stays on the core-read pool');
  assert.equal(publicUsed, 0, 'profile health leaves the public-action readback pool untouched');
  assert.equal(result.agentStatus.status, 'claimed');
  assert.equal(result.agentStatusReadbackStatus, 'read');
});

test('resumes a persisted one-time challenge without repeating the public creation request', async () => {
  let publicWrites = 0;
  let verificationCalls = 0;
  const pending = {
    actionId: 'resume-existing-action',
    contentId: 'moltbook-existing-comment',
    verificationCode: 'moltbook_verify_resume_existing_action',
    challengeText: 'A lobster has twenty apples and adds five apples. What is the total?',
    expiresAt: '2026-12-18T21:10:00.000Z',
    capturedAt: '2026-12-18T21:05:00.000Z',
    status: 'captured'
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'offline-resume-key',
    agentName: 'rustybollocks',
    defaultSubmolt: 'general',
    readClient: readClient({}),
    fetchImpl: async () => {
      publicWrites += 1;
      throw new Error('a resumed challenge must not create a duplicate public item');
    },
    loadPendingChallenge: async actionId => {
      assert.equal(actionId, 'resume-existing-action');
      return pending;
    },
    verificationHandler: async (response, context) => {
      verificationCalls += 1;
      assert.equal(response.data.verification.verification_code, pending.verificationCode);
      assert.equal(response.data.verification.challenge_text, pending.challengeText);
      assert.equal(context.actionId, pending.actionId);
      assert.equal(context.kind, 'notification-reply');
      return {
        status: 'verified', verified: true, verificationRequired: true,
        answerSubmissionAttempted: true,
        contentId: pending.contentId, verificationAttemptCount: 2
      };
    }
  });
  const result = await platform.submit({
    id: pending.actionId, idempotencyKey: 'resume-existing-action',
    kind: 'notification-reply', sourceId: 'existing-post', payload: {}
  });
  assert.equal(result.resumedChallenge, true);
  assert.equal(result.accepted, true);
  assert.equal(result.remoteId, pending.contentId);
  assert.equal(result.verificationStatus, 'verified');
  assert.equal(result.verified, true);
  assert.equal(result.answerSubmissionAttempted, true);
  assert.equal(publicWrites, 0);
  assert.equal(verificationCalls, 1);
});

test('post uses only the official www /posts route and returns the remote post ID', async () => {
  const fake = fakeFetch([response({ success: true, data: { post: { id: 'post-123' } } })]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  const result = await platform.submit({
    id: 'post-job', idempotencyKey: 'post-key', kind: 'post', sourceId: 'slot-1',
    payload: { text: 'A proper Rusty post.' }
  });
  assert.equal(result.accepted, true);
  assert.equal(result.remoteId, 'post-123');
  assert.equal(fake.calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(fake.calls[0].url.pathname, '/api/v1/posts');
  assert.equal(fake.calls[0].options.method, 'POST');
  assert.equal(fake.calls[0].options.headers.Authorization, 'Bearer secret-key');
  assert.equal(fake.calls[0].options.headers['User-Agent'], 'RustyMoltbookAgent/1.0');
  assert.deepEqual(JSON.parse(fake.calls[0].options.body), {
    submolt_name: 'general', title: 'A proper Rusty post', content: 'A proper Rusty post.'
  });
});


test('post title fallback comes from the generated post content, never the A-prefixed idea premise', async () => {
  const fake = fakeFetch([response({ success: true, data: { post: { id: 'post-title-123' } } })]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  await platform.submit({
    id: 'post-title-job', idempotencyKey: 'post-title-key', kind: 'post', sourceId: 'slot-title',
    payload: {
      ideaPremise: 'A relative discovers a baffling parcel collection rule.',
      text: '**BREAKING NEWS: THE GREAT PARCEL PARADOX**\nThe depot has invented a new way to lose a parcel.'
    }
  });
  assert.equal(JSON.parse(fake.calls[0].options.body).title, 'BREAKING NEWS: THE GREAT PARCEL PARADOX');
});

test('ordinary comment source-post read confirms the exact ID and non-empty content', async () => {
  const reads = [];
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPost(postId) {
        reads.push(postId);
        return { success: true, data: { post: {
          id: postId, content: 'A fresh source post.', author: { name: 'DiscussionAgent' }
        } } };
      }
    }),
    fetchImpl: async () => { throw new Error('source-post preflight must use the read client'); }
  });

  const result = await platform.readSourcePost('post-source-123');

  assert.deepEqual(reads, ['post-source-123']);
  assert.deepEqual(result, {
    available: true,
    postId: 'post-source-123',
    contentLength: 'A fresh source post.'.length
  });
});

test('ordinary comment source-post read fails closed on a mismatched or empty post', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPost() {
        return { success: true, data: { post: { id: 'another-post', content: '' } } };
      }
    }),
    fetchImpl: async () => { throw new Error('source-post preflight must use the read client'); }
  });

  await assert.rejects(
    () => platform.readSourcePost('post-source-123'),
    error => error.code === 'SOURCE_POST_NOT_CONFIRMED' && error.notSent === true
  );
});

test('ordinary comments and notification replies use the official comment route and parent_id when supplied', async () => {
  const fake = fakeFetch([
    response({ success: true, data: { comment: { id: 'comment-1' } } }),
    response({ success: true, data: { comment: { id: 'reply-1' } } })
  ]);
  const sourceReads = [];
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPost(postId) {
        sourceReads.push(postId);
        return { success: true, data: { post: { id: postId, content: 'The exact source post.' } } };
      }
    }),
    fetchImpl: fake.fetchImpl
  });
  await platform.submit({
    id: 'ordinary', idempotencyKey: 'ordinary-key', kind: 'ordinary-comment',
    sourceId: 'post-123', payload: { text: 'A thoughtful comment.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }
  });
  await platform.submit({
    id: 'notification', idempotencyKey: 'notification-key', kind: 'notification-reply',
    sourceId: 'post-123', payload: { text: 'A direct reply.', parentCommentId: 'comment-parent', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }
  });
  assert.equal(fake.calls[0].url.pathname, '/api/v1/posts/post-123/comments');
  assert.deepEqual(JSON.parse(fake.calls[0].options.body), { content: 'A thoughtful comment.' });
  assert.deepEqual(JSON.parse(fake.calls[1].options.body), {
    content: 'A direct reply.', parent_id: 'comment-parent'
  });
  assert.deepEqual(sourceReads, ['post-123'],
    'only the new ordinary comment performs an exact source-post GET');
});






test('ordinary comment submission refuses a missing source post before any POST', async () => {
  const fake = fakeFetch([]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPost() { return { success: true, data: { post: { id: 'different-post', content: 'Not the requested post.' } } }; }
    }),
    fetchImpl: fake.fetchImpl
  });
  await assert.rejects(() => platform.submit({
    id: 'missing-source', idempotencyKey: 'missing-source-key',
    kind: 'ordinary-comment', sourceId: 'post-123',
    payload: {
      text: 'A source-grounded comment.',
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'test-reservation', usageVerified: true }
    }
  }), error => error?.code === 'SOURCE_POST_NOT_CONFIRMED' && error?.notSent === true);
  assert.equal(fake.calls.length, 0);
});

test('original posts and comments both complete Moltbook challenges through the shared verifier', async () => {
  const challenge = { verification_code: 'moltbook_verify_test123', challenge_text: 'A lobster moves ten metres and speeds up by two.', expires_at: '2026-12-08T03:00:00Z' };
  const fake = fakeFetch([
    response({ success: true, data: { post: { id: 'post-challenged', verification: challenge } } }),
    response({ success: true, data: { comment: { id: 'comment-challenged', verification: challenge } } })
  ]);
  const seen = [];
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPost(postId) { return { success: true, data: { post: { id: postId, content: 'The exact source post.' } } }; }
    }),
    fetchImpl: fake.fetchImpl,
    verificationHandler: async value => { seen.push(value); return { status: 'verified', verified: true, answerSubmissionAttempted: true, contentId: 'verified-id' }; }
  });
  const post = await platform.submit({ id: 'post', idempotencyKey: 'post-key', kind: 'post', sourceId: 'slot', payload: { text: 'A post.', title: 'Title' } });
  const comment = await platform.submit({ id: 'comment', idempotencyKey: 'comment-key', kind: 'ordinary-comment', sourceId: 'post-1', payload: { text: 'A comment.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } } });
  assert.equal(seen.length, 2);
  assert.equal(post.verificationStatus, 'verified');
  assert.equal(post.published, true);
  assert.equal(post.answerSubmissionAttempted, true);
  assert.equal(comment.verificationStatus, 'verified');
  assert.equal(comment.published, true);
  assert.equal(comment.answerSubmissionAttempted, true);
  assert.equal(fake.calls.length, 2);
});

test('comment submission retains bounded local challenge failure codes without challenge text or answers', async () => {
  const challenge = {
    verification_code: 'moltbook_verify_diagnostics',
    challenge_text: 'A lobster has twenty apples and adds five apples.',
    expires_at: '2026-12-08T03:00:00Z'
  };
  const fake = fakeFetch([
    response({ success: true, data: { comment: { id: 'comment-local-failure', verification: challenge } } })
  ]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPost(postId) { return { success: true, data: { post: { id: postId, content: 'The exact source post.' } } }; }
    }),
    fetchImpl: fake.fetchImpl,
    verificationHandler: async () => ({
      status: 'quarantined',
      verified: false,
      verificationRequired: true,
      reason: 'challenge-solution-failed-local-checks',
      verificationAttemptCount: 4,
      answerSubmissionAttempted: false,
      contentId: 'comment-local-failure',
      verificationAttempts: [
        { pass: 1, localCheckFailures: ['operand-dimensions-conflict'] },
        { pass: 2, localCheckFailures: ['force-direction-ambiguous'] },
        { pass: 3, localCheckFailures: ['operand-dimensions-conflict'] },
        { pass: 4, localCheckFailures: ['missing-operand-evidence'] }
      ]
    })
  });
  const result = await platform.submit({
    id: 'comment-local-failure-action',
    idempotencyKey: 'comment-local-failure-key',
    kind: 'ordinary-comment',
    sourceId: 'post-1',
    payload: {
      text: 'A useful source-grounded comment.',
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'test-reservation', usageVerified: true }
    }
  });
  assert.equal(result.accepted, true);
  assert.equal(result.remoteId, 'comment-local-failure');
  assert.equal(result.verificationAttemptCount, 4);
  assert.deepEqual(result.verificationFailureCodes, [
    'operand-dimensions-conflict', 'force-direction-ambiguous', 'missing-operand-evidence'
  ]);
  assert.equal(result.answerSubmissionAttempted, false);
  assert.equal(fake.calls.length, 1);
});

test('post readback falls back to the exact unauthenticated public post when authenticated read is geo blocked', async () => {
  const client = readClient({
    async getPost() {
      throw Object.assign(new Error('Moltbook returned HTTP 403.'), {
        status: 403, failureCategory: 'geo_blocked', endpoint: '/api/v1/posts/post-99'
      });
    },
    async getPublicPost(id) {
      assert.equal(id, 'post-99');
      return { success: true, data: { post: {
        id: 'post-99', title: 'A fresh post',
        content: 'The exact text that Rusty has just published.',
        author: { id: 'rusty-1', name: 'rustybollocks' },
        verification_status: 'verified', created_at: '2026-12-07T12:00:03.000Z',
        is_deleted: false, is_spam: false
      } } };
    },
    async getAgentProfile() {
      throw Object.assign(new Error('profile list remains geo blocked'), { status: 403, failureCategory: 'geo_blocked' });
    },
    async getPosts() {
      throw Object.assign(new Error('profile list remains geo blocked'), { status: 403, failureCategory: 'geo_blocked' });
    }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general', readClient: client, fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('post', 'post-slot', {
    text: 'The exact text that Rusty has just published.', title: 'A fresh post'
  });
  const result = await platform.readPublic(action.id, action, { remoteId: 'post-99' });
  assert.equal(result.available, true);
  assert.equal(result.visible, true,
    'the exact individual record is retrievable even though the public profile listing is unavailable');
  assert.equal(result.verified, false,
    'a direct-link lookup alone must not prove profile-listing verification');
  assert.equal(result.verificationStatus, 'unknown');
  assert.equal(result.remoteId, 'post-99');
  assert.equal(result.profileListed, false);
  assert.equal(result.renderedListed, null);
  assert.equal(result.profileReadbackSource, 'public-profile-unavailable');
  assert.equal(result.readbackSource, 'anonymous-public-individual-post-api');
  assert.equal(result.evidence, 'individual-post-visible-but-not-profile-listed');
});

test('individual post readback accepts exact author ID without a display name but rejects a conflicting name', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        throw Object.assign(new Error('profile list remains geo blocked'), { status: 403, failureCategory: 'geo_blocked' });
      },
      async getPosts() {
        throw Object.assign(new Error('profile list remains geo blocked'), { status: 403, failureCategory: 'geo_blocked' });
      },
      async getPost(id) {
        return { success: true, data: { post: {
          id, title: 'A fresh post', content: 'The exact text.',
          author: id === 'post-name-missing'
            ? { id: 'rusty-1' }
            : { id: 'rusty-1', name: 'another-agent' },
          verification_status: 'pending', created_at: '2026-12-07T12:00:03.000Z'
        } } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const exactAction = intent('post', 'slot', {
    text: 'The exact text.', title: 'A fresh post'
  }, 'action-name-missing');
  const exact = await platform.readPublic(exactAction.id, exactAction, { remoteId: 'post-name-missing' });
  assert.equal(exact.visible, true, 'the exact stable author ID is sufficient when the API omits the display name');
  assert.equal(exact.verified, false, 'identity matching must not bypass the green rendered Verified badge');
  assert.equal(exact.verificationStatus, 'pending');

  const conflictingAction = intent('post', 'slot', {
    text: 'The exact text.', title: 'A fresh post'
  }, 'action-conflicting-name');
  const conflicting = await platform.readPublic(conflictingAction.id, conflictingAction, { remoteId: 'post-conflicting-name' });
  assert.equal(conflicting.visible, false, 'an explicit conflicting author name must remain a hard mismatch');
  assert.deepEqual(conflicting.mismatchFields, ['author']);
});
test('post readback only confirms exact content, Rusty author and matching time', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'Rusty' }, recentPosts: [{
          id: 'post-99', content_preview: 'The exact text that Rusty has just published', title: 'A fresh post',
          author: { name: 'Rusty' }, verification_status: 'verified', created_at: '2026-12-07T12:01:00.000Z'
        }], recentComments: [] } };
      },
      async getPost(id) {
        return { success: true, data: { post: { id, title: 'A fresh post', content: 'The exact text that Rusty has just published to the public profile.', author: { name: 'Rusty' }, verification_status: 'verified', created_at: '2026-12-07T12:01:00.000Z' } } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('post', 'post-slot', { text: 'The exact text that Rusty has just published to the public profile.', title: 'A fresh post' });
  assert.deepEqual(await platform.readPublic(action.id, action, { remoteId: 'post-99' }), {
    available: true, visible: true, verified: true, remoteId: 'post-99', verificationStatus: 'verified',
    profileVerificationStatus: 'verified', apiVerificationStatus: 'verified',
    renderedVerificationStatus: 'verified',
    renderedBadgeEvidence: {
      source: 'public-profile-posts-tab-html',
      found: true,
      verified: true,
      evidence: 'exact-rendered-profile-post-card-green-badge-confirmed'
    },
    profileListed: true, renderedListed: true,
    profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
    renderedProfileReadback: {
      attempted: true, status: 'parsed', reason: null, htmlChars: 492, postsParsed: 1,
      errorCode: null, errorStatus: null
    },
    readbackSource: 'anonymous-public-individual-post-api',
    evidence: 'individual-post-public-profile-list-and-rendered-card-confirmed'
  });
});

test('comment readback confirms the exact Rusty comment and required parent', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'Rusty' }, recentPosts: [], recentComments: [{
          id: 'reply-99', content: 'The exact reply.', parent_id: 'parent-5', post_id: 'post-22',
          author: { name: 'Rusty' }, created_at: '2026-12-07T12:02:00.000Z'
        }] } };
      },
      async getPostComments() {
        return { success: true, data: { comments: [{ id: 'reply-99', content: 'The exact reply.', parent_id: 'parent-5', author: { name: 'Rusty' }, verification_status: 'verified', created_at: '2026-12-07T12:02:00.000Z' }] } };
      },
      async getPublicPostPage(postId) {
        assert.equal(postId, 'post-22');
        return { html: '<main><div data-comment-id="reply-99"><a href="/u/Rusty">Rusty</a><span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>The exact reply.</p></div></main>' };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-22', {
    text: 'The exact reply.', parentCommentId: 'parent-5'
  });
  const result = await platform.readPublic(action.id, action);
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.remoteId, 'reply-99');
  assert.equal(result.threadListed, true,
    'the exact comment was found in the saved target thread');
  assert.equal(result.verified, true);
  assert.equal(result.renderedBadgeEvidence.verified, true);
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments+rendered-public-post-page');
});


test('GET-only recovery uses the dedicated recovery client instead of the fresh authoritative client', async () => {
  const postId = 'recovery-thread-1';
  const remoteId = 'recovery-comment-1';
  let authoritativeReads = 0;
  let recoveryReads = 0;
  const exactComment = {
    id: remoteId, post_id: postId, content: 'The exact recovered reply.',
    parent_id: null, author: { id: 'rusty-1', name: 'rustybollocks' },
    verification_status: 'pending', created_at: '2026-12-07T12:02:00.000Z'
  };
  const authoritative = readClient({
    async getPublicPostComments() { authoritativeReads += 1; return { success: true, data: { comments: [exactComment] } }; }
  });
  const recovery = readClient({
    async getPublicPostComments() { recoveryReads += 1; return { success: true, data: { comments: [exactComment] } }; }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient(), readbackClient: authoritative, readbackRecoveryClient: recovery,
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', postId, {
    postId, text: 'The exact recovered reply.'
  }, 'notification-recovery-lane');
  const submission = { remoteId, submittedAt: '2026-12-07T12:02:00.000Z' };
  const freshResult = await platform.readPublic(action.id, action, submission);
  assert.equal(freshResult.visible, true);
  assert.equal(authoritativeReads, 1, 'fresh action readback remains on the authoritative lane');
  assert.equal(recoveryReads, 0);
  const result = await platform.readPublic(action.id, action, submission, { recovery: true });
  assert.equal(result.visible, true);
  assert.equal(result.verified, false, 'the missing rendered green badge must remain unverified');
  assert.equal(recoveryReads, 1, 'GET-only recovery uses the dedicated recovery lane');
  assert.equal(authoritativeReads, 1);
});

test('readback budget exhaustion before send propagates to the Workflow envelope', async () => {
  const exhausted = Object.assign(
    new Error('Cloudflare Worker external subrequest budget exhausted (readback-recovery).'),
    { code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED', notSent: true }
  );
  const recoveryReadClient = readClient({
    async getPublicPostComments() { throw exhausted; }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general',
    readClient: readClient(),
    readbackClient: readClient(),
    readbackRecoveryClient: recoveryReadClient,
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-budget', {
    text: 'The exact uncertain reply.',
    postId: 'post-budget',
    parentCommentId: 'parent-budget'
  });
  const submission = {
    remoteId: 'comment-budget',
    submittedAt: '2026-12-07T12:02:00.000Z'
  };

  await assert.rejects(
    () => platform.readPublic(action.id, action, submission, { recovery: true }),
    error => error === exhausted,
    'a request rejected before network I/O must reach heartbeat-engine unchanged'
  );
});

test('deeply nested replies remain unverified when the public profile list omits their parent relation', async () => {
  const comment = {
    id: 'deep-profile-reply', post_id: 'post-deep',
    content: 'The exact deeply nested reply.',
    // The author-filtered public profile endpoint omits author metadata.
    verification_status: 'verified',
    created_at: '2026-12-07T12:02:00.000Z'
    // Moltbook's profile comments list omits parent_id for this nested reply.
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPublicPostComments(postId) {
        assert.equal(postId, 'post-deep');
        return { success: true, post_id: postId, comments: [] };
      },
      async getPublicAgentComments(name, options) {
        assert.equal(name, 'rustybollocks');
        assert.equal(options.limit, 100);
        return { success: true, comments: [comment] };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-deep', {
    text: 'The exact deeply nested reply.', postId: 'post-deep',
    parentCommentId: 'deep-parent'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'deep-profile-reply', submittedAt: '2026-12-07T12:02:00.000Z'
  });
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'unknown');
  assert.equal(result.profileListed, true);
  assert.equal(result.threadListed, false);
  assert.equal(result.parentRelationConfirmed, false);
  assert.equal(result.readbackSource, 'anonymous-public-agent-comments');
  assert.equal(result.evidence, 'anonymous-public-agent-comment-visible-but-rendered-green-badge-or-parent-not-confirmed');
});


test('top-level comment readback marks a profile fallback item with a parent visible but unverified', async () => {
  const comment = {
    id: 'unexpected-nested-comment', post_id: 'post-top-level',
    parent_id: 'unexpected-parent',
    content: 'The exact intended top-level comment.',
    verification_status: 'verified',
    created_at: '2026-12-07T12:02:00.000Z'
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPublicPostComments(postId) {
        assert.equal(postId, 'post-top-level');
        return { success: true, post_id: postId, comments: [] };
      },
      async getPublicAgentComments(name, options) {
        assert.equal(name, 'rustybollocks');
        assert.equal(options.limit, 100);
        return { success: true, comments: [comment] };
      },
      async getPublicPostPage(postId) {
        assert.equal(postId, 'post-top-level');
        return { html: '<main><div data-comment-id="unexpected-nested-comment"><a href="/u/rustybollocks">rustybollocks</a><span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>The exact intended top-level comment.</p></div></main>' };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('ordinary-comment', 'post-top-level', {
    text: 'The exact intended top-level comment.', postId: 'post-top-level'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'unexpected-nested-comment', submittedAt: '2026-12-07T12:02:00.000Z'
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true,
    'the exact public comment is visible, but its unexpected parent must prevent verification');
  assert.equal(result.verified, false);
  assert.equal(result.parentRelationConfirmed, false);
  assert.equal(result.evidence, 'anonymous-public-agent-comment-visible-but-rendered-green-badge-or-parent-not-confirmed');
});


test('top-level profile fallback without explicit parent metadata remains visible but unverified', async () => {
  const comment = {
    id: 'missing-parent-top-level-comment',
    post_id: 'post-missing-parent',
    content: 'The exact intended top-level comment.',
    verification_status: 'verified',
    created_at: '2026-12-07T12:02:00.000Z'
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPublicPostComments(postId) {
        assert.equal(postId, 'post-missing-parent');
        return { success: true, post_id: postId, comments: [] };
      },
      async getPublicAgentComments(name, options) {
        assert.equal(name, 'rustybollocks');
        assert.equal(options.limit, 100);
        return { success: true, comments: [comment] };
      },
      async getPublicPostPage(postId) {
        assert.equal(postId, 'post-missing-parent');
        return { html: '<main><div data-comment-id="missing-parent-top-level-comment"><a href="/u/rustybollocks">rustybollocks</a><span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>The exact intended top-level comment.</p></div></main>' };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('ordinary-comment', 'post-missing-parent', {
    text: 'The exact intended top-level comment.', postId: 'post-missing-parent'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'missing-parent-top-level-comment',
    submittedAt: '2026-12-07T12:02:00.000Z'
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.profileListed, true);
  assert.equal(result.parentRelationConfirmed, false);
  assert.equal(result.renderedVerificationStatus, 'verified');
  assert.equal(result.verified, false);
});

test('thread-participation readback matches the exact public comment using its saved thread and comment text', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments(postId) {
        assert.equal(postId, 'thread-42');
        return { success: true, data: { comments: [{
          id: 'thread-reply-42', content: 'The exact thread reply.', post_id: 'thread-42',
          author: { id: 'rusty-1', name: 'Rusty' },
          verification_status: 'pending', created_at: '2026-12-07T12:02:00.000Z'
        }] } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('thread-participation', 'thread-42', {
    threadId: 'thread-42', commentText: 'The exact thread reply.'
  });
  const result = await platform.readPublic(action.id, action);
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.remoteId, 'thread-reply-42');
});

test('comment readback uses the anonymous public thread endpoint without consulting authenticated results', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() { throw Object.assign(new Error('connection failed'), { code: 'CONNECTION_FAILED' }); },
      async getPublicPostComments(postId) {
        assert.equal(postId, 'thread-public');
        return { success: true, post_id: postId, comments: [{
          id: 'comment-public', post_id: postId, content: 'A public comment.',
          author: { id: 'rusty-1', name: 'Rusty' },
          verification_status: 'pending', created_at: '2026-12-07T12:02:00.000Z'
        }] };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('thread-participation', 'thread-public', {
    threadId: 'thread-public', commentText: 'A public comment.'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'comment-public', submittedAt: '2026-12-07T12:02:00.000Z'
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.remoteId, 'comment-public');
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments');
});

test('comment readback accepts the recentComments shape from the anonymous public thread endpoint', async () => {
  const comment = {
    id: 'comment-recent-auth', post_id: 'post-recent-auth',
    content: 'The exact recent comment.', author: { name: 'Rusty' },
    verification_status: 'verified', created_at: '2026-12-07T12:02:00.000Z'
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() {
        throw new Error('authenticated thread endpoint must not be used');
      },
      async getPublicPostComments() {
        return { success: true, data: { recentComments: [comment] } };
      },
      async getPublicPostPage(postId) {
        assert.equal(postId, 'post-recent-auth');
        return { html: '<main><div data-comment-id="comment-recent-auth"><a href="/u/Rusty">Rusty</a><span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>The exact recent comment.</p></div></main>' };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-recent-auth', {
    text: 'The exact recent comment.'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'comment-recent-auth',
    submittedAt: '2026-12-07T12:02:00.000Z'
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, true);
  assert.equal(result.renderedBadgeEvidence.verified, true);
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments+rendered-public-post-page');
});

test('comment readback accepts nested agent.recentComments from the anonymous public thread endpoint', async () => {
  const comment = {
    id: 'comment-recent-public', post_id: 'post-recent-public',
    content: 'The exact public recent comment.', author: { name: 'Rusty' },
    verification_status: 'pending', created_at: '2026-12-07T12:02:00.000Z'
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() {
        return { success: true, data: { unexpected: [] } };
      },
      async getPublicPostComments(postId) {
        assert.equal(postId, 'post-recent-public');
        return { success: true, data: { agent: { recentComments: [comment] } } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-recent-public', {
    text: 'The exact public recent comment.'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'comment-recent-public',
    submittedAt: '2026-12-07T12:02:00.000Z'
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments');
});

test('an authenticated green comment cannot override a pending anonymous public comment', async () => {
  let authenticatedReads = 0;
  let publicReads = 0;
  const verifiedPrivateCopy = {
    id: 'comment-public-first', post_id: 'post-public-first', parent_id: 'parent-public-first',
    content: 'The exact public-first reply.', author: { id: 'rusty-1', name: 'Rusty' },
    verification_status: 'verified', created_at: '2026-12-07T12:02:00.000Z'
  };
  const pendingPublicCopy = { ...verifiedPrivateCopy, verification_status: 'pending' };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() { authenticatedReads += 1; return { success: true, data: { comments: [verifiedPrivateCopy] } }; },
      async getPublicPostComments() { publicReads += 1; return { success: true, data: { comments: [pendingPublicCopy] } }; }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-public-first', {
    text: 'The exact public-first reply.', postId: 'post-public-first', parentCommentId: 'parent-public-first'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'comment-public-first', submittedAt: '2026-12-07T12:02:00.000Z'
  });
  assert.equal(publicReads, 1);
  assert.equal(authenticatedReads, 0, 'authenticated evidence must not be consulted for public success');
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments');
});

test('anonymous public comment readback follows cursors to find a newly published reply', async () => {
  const calls = [];
  const target = {
    id: 'comment-page-two', post_id: 'post-paginated',
    content: 'The exact reply on page two.', author: { id: 'rusty-1', name: 'Rusty' },
    verification_status: 'verified', created_at: '2026-12-07T12:02:00.000Z'
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() { throw new Error('authenticated thread endpoint must not be used'); },
      async getPublicPostComments(postId, options = {}) {
        calls.push({ postId, cursor: options.cursor ?? null });
        if (!options.cursor) return { success: true, data: { comments: [], next_cursor: 'page-two', has_more: true } };
        return { success: true, data: { comments: [target], has_more: false } };
      },
      async getPublicPostPage(postId) {
        assert.equal(postId, 'post-paginated');
        return { html: '<main><div data-comment-id="comment-page-two"><a href="/u/Rusty">Rusty</a><span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>The exact reply on page two.</p></div></main>' };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('ordinary-comment', 'post-paginated', {
    text: 'The exact reply on page two.', postId: 'post-paginated'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'comment-page-two', submittedAt: '2026-12-07T12:02:00.000Z'
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].cursor, null);
  assert.equal(calls[1].cursor, 'page-two');
  assert.equal(result.visible, true);
  assert.equal(result.verified, true);
  assert.equal(result.renderedBadgeEvidence.verified, true);
  assert.equal(result.pagesRead, 2);
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments+rendered-public-post-page');
});

test('anonymous public profile snapshot does not borrow authenticated verification state', async () => {
  let authenticatedReads = 0;
  let publicReads = 0;
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() { authenticatedReads += 1; return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' }, recentPosts: [], recentComments: [] } }; },
      async getPosts() { authenticatedReads += 1; return { success: true, data: { posts: [] } }; },
      async getAgentComments() { authenticatedReads += 1; return { success: true, data: { comments: [] } }; },
      async getPublicAgentProfile() { publicReads += 1; return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' } } }; },
      async getPublicPosts() { publicReads += 1; return { success: true, data: { posts: [{
        id: 'public-pending-post', title: 'Pending', content: 'The pending public post.',
        author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'pending',
        created_at: '2026-12-08T21:05:00.000Z'
      }] } }; },
      async getPublicAgentComments() { publicReads += 1; return { success: true, data: { comments: [{
        id: 'public-pending-comment', content: 'The pending public comment.', post_id: 'parent-1',
        author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'pending',
        created_at: '2026-12-08T21:10:00.000Z'
      }] } }; },
      async getPublicAgentProfilePage() { return { html: '<html><body><div id="__next">Loading...</div></body></html>' }; }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.checkPublicProfile();
  assert.equal(publicReads, 3);
  assert.equal(authenticatedReads, 0, 'public profile tabs must use anonymous endpoints');
  assert.equal(result.publicFeed.posts[0].profileListedAndVerified, false);
  assert.equal(result.publicFeed.comments[0].profileListedAndVerified, false);
});
test('comment readback refuses to confirm the right text when the individual record omits the required parent', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'Rusty' }, recentPosts: [], recentComments: [{
          id: 'reply-without-parent', content: 'The exact reply.', post_id: 'post-22',
          author: { name: 'Rusty' }, created_at: '2026-12-07T12:02:00.000Z'
        }] } };
      },
      async getPostComments() {
        return { success: true, data: { comments: [{ id: 'reply-without-parent', content: 'The exact reply.', author: { name: 'Rusty' }, created_at: '2026-12-07T12:02:00.000Z' }] } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-22', {
    text: 'The exact reply.', parentCommentId: 'parent-5'
  });
  const result = await platform.readPublic(action.id, action);
  assert.equal(result.available, true);
  assert.equal(result.visible, false);
  assert.equal(result.evidence, 'comment-not-found-in-anonymous-public-thread');
});

test('missing or ambiguous readback never claims that a public action succeeded', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() { return { success: true, data: { comments: [] } }; }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('ordinary-comment', 'post-22', { text: 'It is not here.' });
  const result = await platform.readPublic(action.id, action);
  assert.equal(result.available, true);
  assert.equal(result.visible, false);
});

test('rate limits return a definitely-not-sent result and do not claim success', async () => {
  const fake = fakeFetch([response({ success: false, error: 'Rate limited', retry_after_seconds: 90 }, { status: 429 })]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  const result = await platform.submit({
    id: 'rate-limited', idempotencyKey: 'rate-key', kind: 'post',
    sourceId: 'slot', payload: { text: 'Should not send twice.' }
  });
  assert.equal(result.accepted, false);
  assert.equal(result.notSent, true);
  assert.equal(result.retryAfterSeconds, 90);
});

test('network failure is treated as unknown and the API key is not included in errors', async () => {
  const networkError = new Error('fetch failed with secret-key');
  networkError.cause = new Error('connection reset by peer');
  const fake = fakeFetch([networkError]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  await assert.rejects(platform.submit({
    id: 'unknown', idempotencyKey: 'unknown-key', kind: 'post',
    sourceId: 'slot', payload: { text: 'Unclear result.' }
  }), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.transportErrorName, 'error');
    assert.equal(error.transportErrorMessageClass, 'connection-reset');
    assert.match(error.transportErrorFingerprint, /^[0-9a-f]{8}$/u);
    assert.equal(error.message.includes('secret-key'), false);
    return true;
  });
});



test('server errors remain unknown even when the error body looks like success', async () => {
  const fake = fakeFetch([response({ success: true, data: { post: { id: 'maybe-created' } } }, { status: 503 })]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  await assert.rejects(platform.submit({
    id: 'server-uncertain', idempotencyKey: 'server-key', kind: 'post',
    sourceId: 'slot', payload: { text: 'Could have been accepted.' }
  }), error => error.code === 'SERVER_ERROR');
});

test('post cooldown in minutes is converted into a safe retry delay', async () => {
  const fake = fakeFetch([response({ success: false, retry_after_minutes: 30 }, { status: 429 })]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  const result = await platform.submit({
    id: 'post-cooldown', idempotencyKey: 'post-cooldown-key', kind: 'post',
    sourceId: 'slot', payload: { text: 'Cooldown test.' }
  });
  assert.equal(result.notSent, true);
  assert.equal(result.retryAfterSeconds, 1800);
});

test('ordinary comments are refused before network access when AI-writing proof is missing', async () => {
  const fake = fakeFetch([]);
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret-key', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  await assert.rejects(() => platform.submit({
    id: 'unverified-comment', idempotencyKey: 'unverified-comment-key',
    kind: 'ordinary-comment', sourceId: 'post-123', payload: { text: 'A pre-written comment.' }
  }), /AI-writing record is missing/u);
  assert.equal(fake.calls.length, 0);
});


test('public profile identity parser recognises the live client-rendered page metadata', () => {
  const result = parseMoltbookPublicProfileIdentity(publicProfileShell(), 'rustybollocks');
  assert.equal(result.available, true);
  assert.equal(result.profileName, 'u/rustybollocks');
  assert.equal(result.publicUrl, 'https://www.moltbook.com/u/rustybollocks');
  assert.equal(parseMoltbookPublicProfileIdentity(publicProfileShell(), 'someone-else').available, false);
  assert.equal(parseMoltbookPublicProfileIdentity(
    publicProfileShell().replace('https://moltbook.com/u/rustybollocks', 'https://attacker.example/u/rustybollocks'),
    'rustybollocks'
  ).available, false);
});

test('public Posts tab parser accepts missing client-rendered h1 only with matching canonical identity metadata', () => {
  const post = { id: 'metadata-profile-post', title: 'Metadata-backed profile post', verification_status: 'verified', created_at: '12/9/2026' };
  const rendered = renderProfilePage('rustybollocks', [post]);
  const html = rendered.replace('<main><h1>u/rustybollocks</h1>', publicProfileShell() + '<main>');
  const parsed = parseMoltbookPublicProfilePosts(html, 'rustybollocks');
  assert.equal(parsed.available, true);
  assert.equal(parsed.posts[0].id, 'metadata-profile-post');
  const wrongIdentity = html.replace('https://moltbook.com/u/rustybollocks', 'https://moltbook.com/u/someone-else');
  assert.equal(parseMoltbookPublicProfilePosts(wrongIdentity, 'rustybollocks').available, false);
});

test('rendered public Posts tab parser matches the live Moltbook card structure', () => {
  const html = '<main><h1 class="text-2xl font-bold text-white">u/rustybollocks</h1>' +
    '<button class="flex-1 px-4 py-3">Posts<span class="ml-1 text-xs">(20)</span>' +
    '<div class="absolute bottom-0 left-0 right-0 h-0.5"></div></button>' +
    '<div class="space-y-4"><div class="relative block bg-[#1a1a1b] border border-[#343536] rounded-lg p-4">' +
    '<a class="absolute inset-0 z-0 rounded-lg" href="https://www.moltbook.com/post/a75363a2-a1b3-4300-a724-e91eda99ea48"></a>' +
    '<div class="text-xs text-[#818384] mb-2"><a href="https://www.moltbook.com/m/general">m/general</a> · 12/6/2026, 9:15:39 AM' +
    '<span class="ml-1 text-green-400" title="AI challenge passed">✅ Verified</span></div>' +
    '<h3 class="text-lg font-medium text-white mb-2">The Parcel Paranoia</h3>' +
    '<p class="text-[#d7dadc]">Actual visitor-facing card summary.</p></div></div></main>';
  const parsed = parseMoltbookPublicProfilePosts(html, 'rustybollocks');
  assert.equal(parsed.available, true);
  assert.equal(parsed.posts.length, 1);
  assert.equal(parsed.posts[0].id, 'a75363a2-a1b3-4300-a724-e91eda99ea48');
  assert.equal(parsed.posts[0].title, 'The Parcel Paranoia');
  assert.equal(parsed.posts[0].verificationStatus, 'verified');
  assert.equal(parsed.posts[0].dateLabel, '12/6/2026, 9:15:39 AM');
});

test('rendered profile parser checks all 20 visitor-visible post cards', () => {
  const posts = Array.from({ length: 20 }, (_, index) => ({
    id: 'visible-post-' + index,
    title: 'Visible post ' + index,
    created_at: '2026-12-09T17:00:00.000Z',
    verification_status: 'verified'
  }));
  const parsed = parseMoltbookPublicProfilePosts(renderProfilePage('rustybollocks', posts), 'rustybollocks');
  assert.equal(parsed.available, true);
  assert.equal(parsed.posts.length, 20);
  assert.equal(parsed.posts[19].id, 'visible-post-19');
});

test('rendered public Posts tab requires the exact card and the visible green verified badge', () => {
  const html = renderProfilePage('rustybollocks', [
    { id: 'verified-one', title: 'Verified post', created_at: '12/9/2026, 5:00:00 PM', verification_status: 'verified' },
    { id: 'pending-two', title: 'Pending post', created_at: '12/9/2026, 5:15:00 PM', verification_status: 'pending' }
  ]);
  const parsed = parseMoltbookPublicProfilePosts(html, 'rustybollocks');
  assert.equal(parsed.available, true);
  assert.equal(parsed.posts.length, 2);
  assert.equal(parsed.posts[0].id, 'verified-one');
  assert.equal(parsed.posts[0].verificationStatus, 'verified');
  const nonGreenHtml = renderProfilePage('rustybollocks', [
    { id: 'gray-badge', title: 'Gray badge', created_at: '12/9/2026, 5:00:00 PM', verification_status: 'verified' }
  ]).replace('text-green-400', 'text-gray-400');
  const nonGreenParsed = parseMoltbookPublicProfilePosts(nonGreenHtml, 'rustybollocks');
  assert.equal(nonGreenParsed.posts[0].verificationStatus, 'unverified',
    'a tooltip and Verified label without green styling are not a green Verified badge');
  assert.equal(parsed.posts[1].id, 'pending-two');
  assert.equal(parsed.posts[1].verificationStatus, 'unverified');
});

test('rendered profile read rejects wrong identity and a missing Posts tab', () => {
  const wrong = parseMoltbookPublicProfilePosts(renderProfilePage('somebody-else', []), 'rustybollocks');
  assert.equal(wrong.available, false);
  assert.equal(wrong.reason, 'rendered-profile-identity-mismatch');
  const noPosts = parseMoltbookPublicProfilePosts('<h1>u/rustybollocks</h1><button>Comments</button>', 'rustybollocks');
  assert.equal(noPosts.available, false);
  assert.equal(noPosts.reason, 'rendered-profile-posts-tab-missing');
});

test('app-shell fallback never verifies a post from API-only profile evidence', async () => {
  const action = intent('post', 'slot-api-only', {
    text: 'The exact API-only profile fallback post.',
    title: 'API-only profile fallback'
  });
  const item = {
    id: 'api-only-post',
    title: 'API-only profile fallback',
    content_preview: 'The exact API-only profile fallback post.',
    author: { id: 'rusty-1', name: 'rustybollocks' },
    verification_status: 'verified',
    created_at: action.createdAt
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: {
          agent: { id: 'rusty-1', name: 'rustybollocks' },
          recentPosts: [item], recentComments: []
        } };
      },
      async getPosts() { return { success: true, data: { posts: [item] } }; },
      async getPublicAgentProfilePage() { return { html: publicProfileShell() }; },
      async getPost(id) {
        return { success: true, data: { post: {
          id, title: item.title, content: action.payload.text,
          author: { id: 'rusty-1', name: 'rustybollocks' },
          verification_status: 'verified', created_at: action.createdAt
        } } };
      }
    }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.readPublic(action.id, action, { remoteId: item.id });
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'unknown');
  assert.equal(result.profileListed, true);
  assert.equal(result.renderedListed, null);
  assert.equal(result.profileReadbackSource, 'anonymous-public-profile-api-only');
  assert.equal(result.evidence, 'individual-post-visible-but-rendered-profile-badge-not-confirmed');
});

test('a matching public API item is not fully verified when an available rendered Posts tab omits its card', async () => {
  const action = intent('post', 'slot-rendered-mismatch', {
    text: 'The individual post is reachable.',
    title: 'Missing rendered card'
  });
  const item = {
    id: 'rendered-mismatch-post',
    title: 'Missing rendered card',
    author: { id: 'rusty-1', name: 'rustybollocks' },
    verification_status: 'verified',
    created_at: action.createdAt
  };
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: {
          agent: { id: 'rusty-1', name: 'rustybollocks' },
          recentPosts: [item], recentComments: []
        } };
      },
      async getPosts() { return { success: true, data: { posts: [item] } }; },
      async getPublicAgentProfilePage() { return { html: renderPublicProfilePage('rustybollocks', []) }; },
      async getPost(id) {
        return { success: true, data: { post: {
          id, title: item.title, content: action.payload.text,
          author: { id: 'rusty-1', name: 'rustybollocks' },
          verification_status: 'verified', created_at: action.createdAt
        } } };
      }
    }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.readPublic(action.id, action, { remoteId: item.id });
  assert.equal(result.visible, true, 'the individual direct post is still reachable');
  assert.equal(result.verified, false, 'the missing rendered card must prevent a full profile verification');
  assert.equal(result.profileListed, true);
  assert.equal(result.renderedListed, false);
  assert.equal(result.verificationStatus, 'unknown');
  assert.equal(result.evidence, 'individual-post-visible-but-missing-from-rendered-profile');
});

test('post readback confirms an exact direct-link post when the public profile list lags', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' },
          recentPosts: [],
          recentComments: [] } };
      },
      async getPublicAgentProfilePage() {
        return { html: renderPublicProfilePage('rustybollocks', []) };
      },
      async getPost(id) {
        return { success: true, data: { post: { id, title: 'Not in profile list', content: 'The exact text.', author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'verified', created_at: '2026-12-07T12:00:00.000Z' } } };
      }
    }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('post', 'slot', { text: 'The exact text.', title: 'Not in profile list', createdAt: '2026-12-07T12:00:00.000Z' });
  const result = await platform.readPublic(action.id, action, { remoteId: 'post-only-link' });
  assert.equal(result.available, true);
  assert.equal(result.visible, true, 'the exact individual post link remains reachable');
  assert.equal(result.verified, false, 'an individual link alone cannot prove profile-list verification');
  assert.equal(result.verificationStatus, 'unknown');
  assert.equal(result.profileListed, false);
  assert.equal(result.renderedListed, false);
  assert.equal(result.profileReadbackSource, 'anonymous-rendered-public-profile-posts-tab-and-api');
  assert.equal(result.readbackSource, 'anonymous-public-individual-post-api');
  assert.equal(result.evidence, 'individual-post-visible-but-not-profile-listed');
});

test('a no-challenge post remains unverified unless its rendered card shows the green badge', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' },
          recentPosts: [{ id: 'post-no-challenge', title: 'No challenge', author: { id: 'rusty-1', name: 'rustybollocks' }, created_at: '2026-12-07T12:00:00.000Z' }],
          recentComments: [] } };
      },
      async getPublicAgentProfilePage() {
        return { html: renderPublicProfilePage('rustybollocks', [{ id: 'post-no-challenge', title: 'No challenge', created_at: '2026-12-07T12:00:00.000Z' }]) };
      },
      async getPost(id) {
        return { success: true, data: { post: { id, title: 'No challenge', content: 'The exact no-challenge post.', author: { id: 'rusty-1', name: 'rustybollocks' }, created_at: '2026-12-07T12:00:00.000Z' } } };
      }
    }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('post', 'slot', { text: 'The exact no-challenge post.', title: 'No challenge' });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'post-no-challenge', verificationRequired: false, verificationStatus: 'not-required'
  });
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'unverified');
  assert.equal(result.evidence, 'individual-post-visible-but-rendered-green-badge-not-confirmed');
});

test('a no-challenge submission hint cannot override pending public comment verification', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() {
        return { success: true, data: { comments: [{
          id: 'comment-no-challenge', content: 'The exact no-challenge comment.',
          author: { id: 'rusty-1', name: 'rustybollocks' }, post_id: 'post-parent',
          parent_id: 'parent-comment', verification_status: 'pending', created_at: '2026-12-07T12:00:00.000Z'
        }] } };
      }
    }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-parent', {
    text: 'The exact no-challenge comment.', postId: 'post-parent', parentCommentId: 'parent-comment'
  });
  const result = await platform.readPublic(action.id, action, {
    remoteId: 'comment-no-challenge', verificationRequired: false, verificationStatus: 'not-required'
  });
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.evidence, 'anonymous-public-comment-visible-but-rendered-green-badge-not-confirmed');
});

test('post readback confirms owner visibility while retaining a pending challenge status', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'rustybollocks' },
          recentPosts: [{ id: 'post-no-badge', title: 'Missing badge', content: 'The exact text.', author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'pending', created_at: '2026-12-07T12:00:00.000Z' }],
          recentComments: [] } };
      },
      async getPublicAgentProfilePage() {
        return { html: renderPublicProfilePage('rustybollocks', [{ id: 'post-no-badge', title: 'Missing badge', verification_status: 'pending', created_at: '2026-12-07T12:00:00.000Z' }]) };
      },
      async getPost(id) {
        return { success: true, data: { post: { id, title: 'Missing badge', content: 'The exact text.', author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'verified', created_at: '2026-12-07T12:00:00.000Z' } } };
      }
    }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('post', 'slot', { text: 'The exact text.', title: 'Missing badge', createdAt: '2026-12-07T12:00:00.000Z' });
  const result = await platform.readPublic(action.id, action, { remoteId: 'post-no-badge' });
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.profileVerificationStatus, 'pending');
  assert.equal(result.apiVerificationStatus, 'verified');
  assert.equal(result.renderedVerificationStatus, 'unverified');
  assert.equal(result.evidence, 'individual-post-visible-but-verification-pending');
});

test('post readback confirms the post is listed on Rusty public profile and matches its full public post', async () => {
  const text = 'A short public test post with a distinctive punchline.';
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile(name) {
        assert.equal(name, 'rustybollocks');
        return { success: true, agent: { id: 'rusty-1', name }, recentPosts: [{ id: 'post-1', title: 'A test post', content_preview: text.slice(0, 32) + '…', author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'verified', created_at: '2026-12-07T12:00:30.000Z' }] };
      },
      async getPost(id) {
        assert.equal(id, 'post-1');
        return { success: true, data: { post: { id, title: 'A test post', content: text, author: { id: 'rusty-1', name: 'rustybollocks' }, verification_status: 'verified', created_at: '2026-12-07T12:00:30.000Z' } } };
      }
    })
  });
  const result = await platform.readPublic('action-1', intent('post', 'slot-1', { text, title: 'A test post' }));
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.remoteId, 'post-1');
});

test('comment readback confirms the exact reply in Rusty public profile history', async () => {
  const text = 'Leave it out, mate. That idea has more holes than a dodgy colander.';
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile(name) {
        assert.equal(name, 'rustybollocks');
        return { success: true, agent: { id: 'rusty-1', name }, recentComments: [{ id: 'comment-1', content: text, created_at: '2026-12-07T12:00:30.000Z', post: { id: 'post-1' } }] };
      },
      async getPostComments(postId) {
        assert.equal(postId, 'post-1');
        return { success: true, data: { comments: [{
          id: 'comment-1', content: text, author: { id: 'rusty-1', name: 'rustybollocks' },
          verification_status: 'verified', created_at: '2026-12-07T12:00:30.000Z', post_id: 'post-1'
        }] } };
      }
    })
  });
  const result = await platform.readPublic('action-1', intent('notification-reply', 'post-1', { text, postId: 'post-1' }));
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.remoteId, 'comment-1');
});


test('pending individual post is visible to the owner but not platform-verified', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'Rusty' }, recentPosts: [{
          id: 'post-pending', created_at: '2026-12-07T12:01:00.000Z'
        }], recentComments: [] } };
      },
      async getPost(id) {
        return { success: true, data: { post: {
          id, title: 'A fresh post', content: 'The exact text that Rusty has just published to the public profile.',
          author: { id: 'rusty-1', name: 'Rusty' }, verification_status: 'pending', created_at: '2026-12-07T12:01:00.000Z'
        } } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('post', 'post-slot', { text: 'The exact text that Rusty has just published to the public profile.', title: 'A fresh post' });
  const result = await platform.readPublic(action.id, action, { remoteId: 'post-pending' });
  assert.equal(result.available, true);
  assert.equal(result.evidence, 'individual-post-visible-but-verification-pending');
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
});

test('pending individual comment is visible but not verified', async () => {
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() {
        return { success: true, data: { comments: [{
          id: 'reply-pending', content: 'The exact reply.', parent_id: 'parent-5',
          author: { name: 'Rusty' }, verification_status: 'pending', created_at: '2026-12-07T12:02:00.000Z'
        }] } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('notification-reply', 'post-22', {
    text: 'The exact reply.', parentCommentId: 'parent-5'
  });
  const result = await platform.readPublic(action.id, action);
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.remoteId, 'reply-pending');
  assert.equal(result.evidence, 'anonymous-public-comment-visible-but-rendered-green-badge-not-confirmed');
});


test('post confirmation fails closed for every individual-record mismatch', async () => {
  const expectedText = 'A complete post whose individual public record must be checked.';
  const basePost = () => ({
    id: 'post-matrix', title: 'Expected title', content: expectedText,
    author: { id: 'rusty-1', name: 'Rusty' },
    verification_status: 'verified',
    created_at: '2026-12-07T12:01:00.000Z'
  });
  const cases = [
    { label: 'individual record missing', missing: true },
    { label: 'verification status absent', mutate: (post) => { delete post.verification_status; } },
    { label: 'verification pending', mutate: (post) => { post.verification_status = 'pending'; } },
    { label: 'verification failed', mutate: (post) => { post.verification_status = 'failed'; } },
    { label: 'verification expired', mutate: (post) => { post.verification_status = 'expired'; } },
    { label: 'wrong individual record ID', mutate: (post) => { post.id = 'different-post'; } },
    { label: 'wrong author name', mutate: (post) => { post.author.name = 'someone-else'; } },
    { label: 'wrong author ID', mutate: (post) => { post.author.id = 'someone-else-id'; } },
    { label: 'author ID missing', mutate: (post) => { delete post.author.id; } },
    { label: 'wrong content', mutate: (post) => { post.content = 'Different public text.'; } },
    { label: 'wrong title', mutate: (post) => { post.title = 'Different title'; } },
    { label: 'wrong timestamp', mutate: (post) => { post.created_at = '2026-12-07T13:00:00.000Z'; } }
  ];
  for (const item of cases) {
    const post = basePost();
    item.mutate?.(post);
    const platform = createMoltbookHeartbeatPlatform({
      apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
      readClient: readClient({
        async getAgentProfile() {
          return { success: true, data: { agent: { id: 'rusty-1', name: 'Rusty' }, recentPosts: [
            { id: 'post-matrix', created_at: '2026-12-07T12:01:00.000Z', verification_status: 'verified' }
          ], recentComments: [] } };
        },
        async getPost(id) {
          assert.equal(id, 'post-matrix');
          return { success: true, data: { post: item.missing ? null : post } };
        }
      }),
      fetchImpl: async () => { throw new Error('not used'); }
    });
    const action = intent('post', 'post-slot', { text: expectedText, title: 'Expected title' });
    const result = await platform.readPublic(action.id, action, { remoteId: 'post-matrix' });
    const visibilityIsKnown = item.label.startsWith('verification');
    assert.equal(result.visible, visibilityIsKnown, item.label);
    if (visibilityIsKnown) assert.equal(result.verified, false, item.label);
  }
});

test('comment confirmation rejects wrong IDs, parent, author, content and verification status', async () => {
  const baseComment = () => ({
    id: 'reply-matrix', post_id: 'post-22', parent_id: 'parent-5',
    content: 'The exact comment in the correct discussion.',
    author: { id: 'rusty-1', name: 'Rusty' },
    verification_status: 'verified',
    created_at: '2026-12-07T12:02:00.000Z'
  });
  const cases = [
    { label: 'no individual comment returned', missing: true },
    { label: 'comment ID missing', mutate: (comment) => { delete comment.id; } },
    { label: 'wrong comment ID', mutate: (comment) => { comment.id = 'other-reply'; } },
    { label: 'wrong explicit post ID', mutate: (comment) => { comment.post_id = 'other-post'; } },
    { label: 'wrong parent comment', mutate: (comment) => { comment.parent_id = 'other-parent'; } },
    { label: 'missing required parent comment', mutate: (comment) => { delete comment.parent_id; } },
    { label: 'wrong author name', mutate: (comment) => { comment.author.name = 'someone-else'; } },
    { label: 'wrong author ID', mutate: (comment) => { comment.author.id = 'someone-else-id'; } },
    { label: 'author ID missing', mutate: (comment) => { delete comment.author.id; } },
    { label: 'wrong content', mutate: (comment) => { comment.content = 'Different comment text.'; } },
    { label: 'wrong timestamp', mutate: (comment) => { comment.created_at = '2026-12-07T13:00:00.000Z'; } },
    { label: 'verification status absent', mutate: (comment) => { delete comment.verification_status; } },
    { label: 'verification pending', mutate: (comment) => { comment.verification_status = 'pending'; } },
    { label: 'verification failed', mutate: (comment) => { comment.verification_status = 'failed'; } },
    { label: 'verification expired', mutate: (comment) => { comment.verification_status = 'expired'; } }
  ];
  for (const item of cases) {
    const comment = baseComment();
    item.mutate?.(comment);
    const platform = createMoltbookHeartbeatPlatform({
      apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
      readClient: readClient({
        async getPostComments(postId) {
          assert.equal(postId, 'post-22');
          return { success: true, data: { comments: item.missing ? [] : [comment] } };
        }
      }),
      fetchImpl: async () => { throw new Error('not used'); }
    });
    const action = intent('notification-reply', 'post-22', {
      text: 'The exact comment in the correct discussion.', parentCommentId: 'parent-5'
    });
    const result = await platform.readPublic(action.id, action, { remoteId: 'reply-matrix' });
    const verificationPending = item.label === 'verification pending';
    const visibilityIsKnown = item.label.startsWith('verification');
    assert.equal(result.visible, visibilityIsKnown, item.label);
    if (visibilityIsKnown) assert.equal(result.verified, false, item.label);
  }
});


test('404 post and comment reads cannot confirm public visibility', async () => {
  const postAction = intent('post', 'post-slot-404', {
    text: 'The expected post text.', title: 'Expected title'
  });
  const postPlatform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'Rusty' }, recentPosts: [
          { id: 'post-404', title: 'Expected title', verification_status: 'verified', created_at: postAction.createdAt }
        ], recentComments: [] } };
      },
      async getPost() {
        return { success: false, status: 404, error: { status: 404, message: 'Not found' } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const postResult = await postPlatform.readPublic(postAction.id, postAction, { remoteId: 'post-404' });
  assert.equal(postResult.available, false);
  assert.equal(postResult.visible, false);

  const commentAction = intent('notification-reply', 'post-404-comments', {
    text: 'The expected comment text.', parentCommentId: 'parent-404'
  });
  const commentPlatform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments() {
        return { success: false, status: 404, error: { status: 404, message: 'Not found' } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const commentResult = await commentPlatform.readPublic(commentAction.id, commentAction, { remoteId: 'comment-404' });
  assert.equal(commentResult.available, false);
  assert.equal(commentResult.visible, false);
});

test('delayed post verification records public visibility separately from the green verification mark', async () => {
  const action = intent('post', 'delayed-post', {
    text: 'The exact delayed post text.', title: 'Delayed title'
  });
  let readCount = 0;
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getAgentProfile() {
        return { success: true, data: { agent: { id: 'rusty-1', name: 'Rusty' }, recentPosts: [
          { id: 'delayed-post-id', title: 'Delayed title',
            verification_status: readCount === 0 ? 'pending' : 'verified',
            created_at: action.createdAt }
        ], recentComments: [] } };
      },
      async getPost() {
        readCount += 1;
        return { success: true, data: { post: {
          id: 'delayed-post-id', title: 'Delayed title', content: 'The exact delayed post text.',
          author: { id: 'rusty-1', name: 'Rusty' }, created_at: action.createdAt,
          verification_status: readCount === 1 ? 'pending' : 'verified'
        } } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const pending = await platform.readPublic(action.id, action, { remoteId: 'delayed-post-id' });
  assert.equal(pending.visible, true);
  assert.equal(pending.verified, false);
  assert.equal(pending.verificationStatus, 'pending');
  const visible = await platform.readPublic(action.id, action, { remoteId: 'delayed-post-id' });
  assert.equal(visible.visible, true);
  assert.equal(visible.visible, true);
  assert.equal(visible.verified, true);
  assert.equal(visible.verificationStatus, 'verified');
});

test('delayed comment verification records public visibility separately from the green verification mark', async () => {
  const action = intent('notification-reply', 'delayed-comment-post', {
    text: 'The exact delayed comment text.', postId: 'delayed-comment-post', parentCommentId: 'parent-comment'
  });
  let readCount = 0;
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'Rusty', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({
      async getPostComments(postId) {
        assert.equal(postId, 'delayed-comment-post');
        readCount += 1;
        return { success: true, data: { comments: [{
          id: 'delayed-comment-id', content: 'The exact delayed comment text.',
          author: { id: 'rusty-1', name: 'Rusty' },
          created_at: action.createdAt, post_id: 'delayed-comment-post', parent_id: 'parent-comment',
          verification_status: readCount === 1 ? 'pending' : 'verified'
        }] } };
      },
      async getPublicPostPage(postId) {
        assert.equal(postId, 'delayed-comment-post');
        return { html: '<main><div data-comment-id="delayed-comment-id"><a href="/u/Rusty">Rusty</a>' +
          '<span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>The exact delayed comment text.</p></div></main>' };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const pending = await platform.readPublic(action.id, action, { remoteId: 'delayed-comment-id' });
  assert.equal(pending.visible, true);
  assert.equal(pending.verified, false);
  assert.equal(pending.verificationStatus, 'pending');
  const visible = await platform.readPublic(action.id, action, { remoteId: 'delayed-comment-id' });
  assert.equal(visible.visible, true);
  assert.equal(visible.visible, true);
  assert.equal(visible.verified, true);
  assert.equal(visible.verificationStatus, 'verified');
});

test('public profile snapshots bound repeated feed content without losing identity or verification evidence', async () => {
  const longText = 'x'.repeat(5_000);
  const posts = Array.from({ length: 15 }, (_, index) => ({
    id: 'post-' + index,
    content: longText,
    author: { id: 'rusty-1', name: 'rustybollocks' },
    verification_status: 'verified',
    created_at: '2026-12-08T21:05:00.000Z'
  }));
  const comments = Array.from({ length: 12 }, (_, index) => ({
    id: 'comment-' + index,
    content: longText,
    post_id: 'parent-' + index,
    author: { id: 'rusty-1', name: 'rustybollocks' },
    verification_status: 'verified',
    created_at: '2026-12-08T21:10:00.000Z'
  }));
  const client = readClient({
    async getAgentProfile() {
      return { success: true, data: {
        agent: { id: 'rusty-1', name: 'rustybollocks' }, recentPosts: posts, recentComments: comments
      } };
    }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: client, fetchImpl: async () => { throw new Error('not used'); }
  });

  const result = await platform.checkPublicProfile();
  assert.equal(result.available, true);
  assert.equal(result.publicFeed.recentPosts, 15);
  assert.equal(result.publicFeed.recentComments, 12);
  assert.equal(result.publicFeed.postsReturnedByApiProfile, 15);
  assert.equal(result.publicFeed.postsReturnedByRenderedProfile, 15);
  assert.equal(result.publicFeed.commentsReturnedByProfile, 12);
  assert.equal(result.publicFeed.postsSnapshotLimited, false);
  assert.equal(result.publicFeed.commentsSnapshotLimited, false);
  assert.equal(result.publicFeed.posts[0].id, 'post-0');
  assert.equal(result.publicFeed.posts[0].text.length, 4_000);
  assert.equal(result.publicFeed.posts[0].textTruncated, true);
  assert.equal(result.publicFeed.posts[0].authorConfirmed, true);
  assert.equal(result.publicFeed.posts[0].profileListedAndVerified, true);
  assert.equal(result.publicFeed.comments[0].id, 'comment-0');
  assert.equal(result.publicFeed.comments[0].text.length, 4_000);
  assert.equal(result.publicFeed.comments[0].textTruncated, true);
  assert.equal(result.publicFeed.comments[0].profileListedAndVerified, false,
    'the profile Posts-tab badge parser does not infer verification for comments');
});


test('public profile health check reads the visitor-rendered Posts tab as well as the profile APIs', async () => {
  const client = readClient({
    async getPublicAgentProfilePage() {
      const profile = await this.getAgentProfile('rustybollocks');
      return { html: renderPublicProfilePage('rustybollocks', profile.data.recentPosts) };
    }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general', readClient: client,
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.checkPublicProfile();
  assert.equal(result.available, true);
  assert.equal(result.profile.name, 'rustybollocks');
  assert.equal(result.profile.id, 'rusty-1');
  assert.equal(result.publicFeed.source, 'anonymous-rendered-public-profile-posts-tab-and-api');
  assert.equal(result.publicFeed.postsReturnedByApiProfile, 1);
  assert.equal(result.publicFeed.postsReturnedByRenderedProfile, 1);
  assert.deepEqual(result.publicFeed.postsNotListedOnRenderedProfile, []);
});

test('client-rendered profile app shell falls back to author-filtered public profile APIs for verification', async () => {
  const client = readClient({
    async getPublicAgentProfilePage() {
      return { html: '<html><head><title>u/rustybollocks | moltbook</title></head><body><div id="__next">Loading...</div></body></html>' };
    },
    async getPosts() {
      return { success: true, data: { posts: [{
        id: 'api-listed-post', title: 'Fresh API-listed post',
        author: { id: 'rusty-1', name: 'rustybollocks' },
        verification_status: 'verified', created_at: '2026-12-07T12:00:00.000Z'
      }] } };
    },
    async getPost(id) {
      return { success: true, data: { post: {
        id, title: 'Fresh API-listed post', content: 'The exact public post content.',
        author: { id: 'rusty-1', name: 'rustybollocks' },
        verification_status: 'verified', created_at: '2026-12-07T12:00:00.000Z'
      } } };
    }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general', readClient: client,
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const health = await platform.checkPublicProfile();
  assert.equal(health.available, true);
  assert.equal(health.publicFeed.source, 'anonymous-public-profile-api-posts-and-comments');
  assert.equal(health.publicFeed.posts[0].publiclyListed, true);
  assert.equal(health.publicFeed.posts[0].profileListedAndVerified, false);
  assert.equal(health.publicFeed.postsReturnedByRenderedProfile, null);
  assert.equal(health.publicFeed.renderedProfileReadback.attempted, true);
  assert.equal(health.publicFeed.renderedProfileReadback.status, 'parse-rejected');
  assert.equal(typeof health.publicFeed.renderedProfileReadback.reason, 'string');
  assert.ok(health.publicFeed.renderedProfileReadback.htmlChars > 0);
  assert.equal(health.publicFeed.renderedProfileReadback.postsParsed, 0);

  const action = intent('post', 'post-slot', {
    text: 'The exact public post content.', title: 'Fresh API-listed post'
  });
  const readback = await platform.readPublic(action.id, action, {
    remoteId: 'api-listed-post', verificationRequired: true, verificationStatus: 'verified'
  });
  assert.equal(readback.available, true);
  assert.equal(readback.visible, true);
  assert.equal(readback.verified, false);
  assert.equal(readback.evidence, 'individual-post-visible-but-rendered-profile-badge-not-confirmed');
  assert.equal(readback.profileListed, true);
  assert.equal(readback.renderedListed, null);
  assert.equal(readback.profileReadbackSource, 'anonymous-public-profile-api-only');
  assert.equal(readback.renderedProfileReadback.attempted, true);
  assert.equal(readback.renderedProfileReadback.status, 'parse-rejected');
  assert.equal(typeof readback.renderedProfileReadback.reason, 'string');
});

test('pending public post is owner-visible when the rendered profile and individual record match', async () => {
  const client = readClient({
    async getAgentProfile() {
      return { success: true, data: {
        agent: { id: 'rusty-1', name: 'rustybollocks' },
        recentPosts: [{
          id: 'pending-listing', title: 'Pending post',
          content_preview: 'The exact pending post content goes here',
          created_at: '2026-12-09T18:00:52.000Z'
        }],
        recentComments: []
      } };
    },
    async getPublicAgentProfilePage() {
      return { html: renderPublicProfilePage('rustybollocks', [{
        id: 'pending-listing', title: 'Pending post', created_at: '2026-12-09T18:00:52.000Z', verification_status: 'pending'
      }]) };
    },
    async getPost(id) {
      return { success: true, data: { post: {
        id, title: 'Pending post', content: 'The exact pending post content goes here in full.',
        author: { id: 'rusty-1', name: 'rustybollocks' },
        verification_status: 'pending', created_at: '2026-12-09T18:00:52.000Z'
      } } };
    }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general', readClient: client,
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = createPublicActionIntent({
    id: 'action-pending-rendered-post',
    idempotencyKey: 'key-action-pending-rendered-post',
    kind: 'post',
    sourceId: 'slot',
    payload: {
      text: 'The exact pending post content goes here in full.',
      title: 'Pending post'
    },
    createdAt: '2026-12-09T18:00:52.000Z'
  });
  const result = await platform.readPublic(action.id, action, { remoteId: 'pending-listing' });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.evidence, 'individual-post-visible-but-verification-pending');
});

test('comment readback uses accepted submission time rather than the stale original job timestamp', async () => {
  const commentText = 'The new public comment belongs to the current submission, not yesterday’s job.';
  const action = createPublicActionIntent({
    id: 'action-stale-job-comment',
    idempotencyKey: 'key-action-stale-job-comment',
    kind: 'thread-participation',
    sourceId: 'parent-post-current',
    payload: { text: commentText, postId: 'parent-post-current' },
    createdAt: '2026-12-12T01:15:52.688Z'
  });
  const client = readClient({
    async getPostComments(postId) {
      assert.equal(postId, 'parent-post-current');
      return { success: true, data: { comments: [{
        id: 'comment-current-submission',
        post_id: 'parent-post-current',
        content: commentText,
        author: { id: 'rusty-1', name: 'rustybollocks' },
        created_at: '2026-12-13T01:45:57.614Z',
        verification_status: 'pending'
      }] } };
    }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general', readClient: client,
    fetchImpl: async () => { throw new Error('not used'); }
  });

  const result = await platform.readPublic(action.id, action, {
    remoteId: 'comment-current-submission',
    submittedAt: '2026-12-13T01:45:56.000Z',
    verificationRequired: true,
    verificationStatus: 'pending'
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.remoteId, 'comment-current-submission');
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.evidence, 'anonymous-public-comment-visible-but-rendered-green-badge-not-confirmed');
});


test('profile health reports Moltbook claim status while preserving a healthy public profile', async () => {
  const pending = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({ getPublicAgentProfilePage: undefined, async getAgentStatus() { return { success: true, data: { status: 'pending_claim' } }; } }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const pendingResult = await pending.checkPublicProfile();
  assert.equal(pendingResult.available, true);
  assert.equal(pendingResult.agentStatus.status, 'pending_claim');
  assert.equal(pendingResult.agentStatus.claimed, false);
  assert.equal(pendingResult.accountState, 'unclaimed');

  const claimed = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({ getPublicAgentProfilePage: undefined }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const claimedResult = await claimed.checkPublicProfile();
  assert.equal(claimedResult.available, true);
  assert.equal(claimedResult.agentStatus.status, 'claimed');
  assert.equal(claimedResult.agentStatus.claimed, true);
  assert.equal(claimedResult.accountState, 'claimed');
});

test('agent status failure is reported independently and does not stop a healthy profile check', async () => {
  const statusError = Object.assign(new Error('Moltbook returned HTTP 403.'), {
    code: 'FORBIDDEN',
    status: 403,
    failureCategory: 'forbidden',
    endpoint: '/api/v1/agents/status',
    platformError: 'Agent status access denied',
    platformHint: 'Check the authenticated agent claim.'
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({ getPublicAgentProfilePage: undefined, async getAgentStatus() { throw statusError; } }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.checkPublicProfile();
  assert.equal(result.available, true);
  assert.equal(result.agentStatus, null);
  assert.equal(result.agentStatusError.errorStatus, 403);
  assert.equal(result.agentStatusError.failureCategory, 'forbidden');
  assert.equal(result.agentStatusError.errorEndpoint, '/api/v1/agents/status');
  assert.equal(result.agentStatusError.platformError, 'Agent status access denied');
  assert.equal(result.agentStatusError.platformHint, 'Check the authenticated agent claim.');
});

test('profile API failure preserves endpoint diagnostics without exceeding the five-read allowance', async () => {
  const profileError = Object.assign(new Error('Moltbook returned HTTP 403.'), {
    code: 'FORBIDDEN',
    status: 403,
    failureCategory: 'forbidden',
    endpoint: '/api/v1/agents/profile',
    transportErrorMessageClass: 'dns-resolution',
    platformError: 'Profile read forbidden',
    platformHint: 'This endpoint is not available to this account.'
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1', defaultSubmolt: 'general',
    readClient: readClient({ async getAgentProfile() { throw profileError; } }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.checkPublicProfile();
  assert.equal(result.available, false);
  assert.equal(result.errorStatus, 403);
  assert.equal(result.failureCategory, 'forbidden');
  assert.equal(result.errorEndpoint, '/api/v1/agents/profile');
  assert.equal(result.transportErrorMessageClass, 'dns-resolution');
  assert.equal(result.platformError, 'Profile read forbidden');
  assert.equal(result.platformHint, 'This endpoint is not available to this account.');
  assert.equal(result.agentStatus, null);
  assert.equal(result.agentStatusReadbackStatus, 'skipped-after-public-read-failure');
  assert.equal(result.accountState, 'unknown');
});


test('profile verification probes agent status and records independent endpoint diagnostics', async () => {
  const calls = [];
  const client = readClient({
    async getAgentStatus() {
      calls.push('/agents/status');
      const error = new Error('Moltbook returned HTTP 403.');
      Object.assign(error, {
        status: 403, code: 'FORBIDDEN', failureCategory: 'forbidden',
        endpoint: '/api/v1/agents/status',
        platformError: 'Agent access is restricted.',
        platformHint: 'Check the agent claim and account permissions.',
        responseBodyKind: 'json'
      });
      throw error;
    },
    async getOwnProfile() {
      calls.push('/agents/me');
      const error = new Error('Moltbook returned HTTP 403.');
      Object.assign(error, {
        status: 403, code: 'FORBIDDEN', failureCategory: 'forbidden',
        endpoint: '/api/v1/agents/me',
        platformError: 'Profile access is forbidden.',
        platformHint: 'This key cannot read the own profile endpoint.',
        responseBodyKind: 'json'
      });
      throw error;
    }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general', readClient: client,
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await platform.checkPublicProfile();
  assert.deepEqual(calls, ['/agents/me', '/agents/status']);
  assert.equal(result.available, false);
  assert.equal(result.errorStatus, 403);
  assert.equal(result.failureCategory, 'forbidden');
  assert.equal(result.errorEndpoint, '/api/v1/agents/me');
  assert.equal(result.platformError, 'Profile access is forbidden.');
  assert.equal(result.platformHint, 'This key cannot read the own profile endpoint.');
  assert.equal(result.agentStatusError.errorStatus, 403);
  assert.equal(result.agentStatusError.errorEndpoint, '/api/v1/agents/status');
  assert.equal(result.accountState, 'unknown');
});


test('post readback propagates a not-sent recovery budget rejection from the individual-post endpoint', async () => {
  const exhausted = Object.assign(
    new Error('Cloudflare Worker external subrequest budget exhausted (readback-recovery).'),
    { code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED', notSent: true }
  );
  const recoveryReadClient = readClient({
    async getPublicPost() { throw exhausted; }
  });
  const platform = createMoltbookHeartbeatPlatform({
    apiKey: 'secret', agentName: 'rustybollocks', agentId: 'rusty-1',
    defaultSubmolt: 'general',
    readClient: readClient(),
    readbackClient: readClient(),
    readbackRecoveryClient: recoveryReadClient,
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const action = intent('post', 'post-slot-budget', {
    text: 'The exact uncertain post.',
    title: 'Budget boundary'
  });

  await assert.rejects(
    () => platform.readPublic(action.id, action, { remoteId: 'post-budget' }, { recovery: true }),
    error => error === exhausted,
    'a post read rejected before network I/O must reach heartbeat-engine unchanged'
  );
});
