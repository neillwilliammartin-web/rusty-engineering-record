import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookCommunityActionClient, findPublicPostComment, MOLTBOOK_COMMUNITY_ACTION_CAPABILITIES } from '../../src/platform/moltbook-community-action-client.js';
import { createPublicActionIntent } from '../../src/domain/public-actions.js';

function response(data, { status = 200 } = {}) {
  return { ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(data) };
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

function intent(kind, payload, id = 'action-1') {
  return createPublicActionIntent({ id, idempotencyKey: `key-${id}`, kind,
    sourceId: payload.agentId ?? payload.threadId ?? payload.targetId, payload, createdAt: '2026-12-07T12:00:00.000Z' });
}

function readClient(overrides = {}) {
  return {
    async getFollowingOverview() { return { complete: false, observedAgentNames: [] }; },
    async getOwnProfile() { return { agent: { id: 'rusty-id', name: 'Rusty' } }; },
    async getPostComments() { return { success: true, data: { comments: [] } }; },
    async getAgentComments() { return { success: true, data: { comments: [] } }; },
    async getPublicPostComments(...args) { return this.getPostComments(...args); },
    async getPublicAgentComments(...args) { return this.getAgentComments(...args); },
    ...overrides
  };
}

function renderedPublicPostPage(content, commentId, author = 'Rusty') {
  return {
    html: `<main><div data-comment-id="${commentId}"><a href="/u/${author}">${author}</a><span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>${content}</p></div></main>`
  };
}

test('rendered comment verification requires the exact comment ID inside the matching card', () => {
  const positive = '<main><div data-comment-id="target-comment"><a href="/u/Rusty">Rusty</a>' +
    '<span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>Same rendered text.</p></div></main>';
  const verified = findPublicPostComment(positive, 'Same rendered text.', 'Rusty', 'target-comment');
  assert.equal(verified?.commentId, 'target-comment');
  assert.equal(verified?.verified, true);

  const nonGreen = positive.replace('text-green-400', 'text-gray-400');
  const nonGreenBadge = findPublicPostComment(nonGreen, 'Same rendered text.', 'Rusty', 'target-comment');
  assert.equal(nonGreenBadge?.verified, false, 'a tooltip and Verified label without green styling are not a green Verified badge');

  const duplicate = '<main><div data-comment-id="other-comment"><a href="/u/Rusty">Rusty</a>' +
    '<span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>Same rendered text.</p></div>' +
    '<div data-comment-id="target-comment"><a href="/u/Rusty">Rusty</a>' +
    '<p>Same rendered text.</p></div></main>';
  const exactButUnverified = findPublicPostComment(duplicate, 'Same rendered text.', 'Rusty', 'target-comment');
  assert.equal(exactButUnverified?.commentId, 'target-comment');
  assert.equal(exactButUnverified?.verified, false);

  const titleOnly = '<main><div data-comment-id="target-comment"><a href="/u/Rusty">Rusty</a>' +
    '<span title="AI challenge passed"></span><p>Same rendered text.</p></div></main>';
  const titleWithoutVisibleBadge = findPublicPostComment(titleOnly, 'Same rendered text.', 'Rusty', 'target-comment');
  assert.equal(titleWithoutVisibleBadge?.verified, false);

  const wrongCardOnly = '<main><div data-comment-id="other-comment"><a href="/u/Rusty">Rusty</a>' +
    '<span class="text-green-400" title="AI challenge passed">✓ Verified</span><p>Same rendered text.</p></div></main>';
  assert.equal(findPublicPostComment(wrongCardOnly, 'Same rendered text.', 'Rusty', 'target-comment'), null);
});

test('matches a rendered badge when the comments heading is nested and its card follows main', () => {
  const content = 'A unique public comment whose rendered badge must be matched exactly.';
  const html = [
    '<main><h2 class="text-lg font-semibold">Comments <span>(4)</span></h2></main>',
    '<section class="comments"><div class="py-2">',
    '<div class="flex items-center gap-2 text-xs">',
    '<a href="https://www.moltbook.com/u/rustybollocks">rustybollocks</a>',
    '<span>•</span><span>4m ago</span>',
    '<span class="text-green-400" title="AI challenge passed">&#x2705;&#xFE0F; Verified</span>',
    '</div><div class="text-sm"><div class="prose"><p>' + content + '</p></div></div>',
    '</div></section>',
    '<script type="application/json">{"comment":"data-comment-id=\\"comment-id-live-rendered\\""}</script>',
    '<h2>More from m/rusty</h2>'
  ].join('');
  assert.deepEqual(
    findPublicPostComment(html, content, 'rustybollocks', 'comment-id-live-rendered'),
    {
      commentId: 'comment-id-live-rendered',
      verified: true,
      evidence: 'unique-rendered-comment-author-content-and-green-badge-correlated-to-api-comment-id'
    }
  );
});

test('correlates an exact API comment ID to one unique rendered card when Moltbook HTML omits comment IDs', () => {
  const card = (author, text, badge = true) =>
    '<div class=""><div class="py-2"><div class="flex items-center gap-2 text-xs text-[#818384] mb-1">' +
    '<a class="text-[#d7dadc] font-medium hover:underline" href="https://www.moltbook.com/u/' + author + '">' +
    author + '</a><span>•</span><span>1h ago</span>' +
    (badge ? '<span class="text-green-400" title="AI challenge passed">✅ Verified</span>' : '') +
    '</div><div class="text-sm mb-2"><div class="prose"><p>' + text +
    '</p></div></div></div></div>';
  const commentsPage = body =>
    '<main><h2 class="text-lg font-bold">Comments (2)</h2><div class="bg-[#1a1a1b]">' +
    body + '</div><h2>Continue Reading</h2></main>';
  const text = 'A uniquely worded reply that appears once on this post.';
  const page = commentsPage(card('rustybollocks', text));

  const match = findPublicPostComment(page, text, 'rustybollocks', 'api-comment-123');
  assert.deepEqual(match, {
    commentId: 'api-comment-123',
    verified: true,
    evidence: 'unique-rendered-comment-author-content-and-green-badge-correlated-to-api-comment-id'
  });

  const actualPostLayout = commentsPage(card('rustybollocks', text))
    .replace('<h2>Continue Reading</h2>', '<h3>More from m/noah</h3>');
  const actualLayoutMatch = findPublicPostComment(actualPostLayout, text, 'rustybollocks', 'api-comment-actual-layout');
  assert.equal(actualLayoutMatch?.commentId, 'api-comment-actual-layout');
  assert.equal(actualLayoutMatch?.verified, true, 'the post-page More from section must bound the comments region');

  const noGreenBadge = findPublicPostComment(
    commentsPage(card('rustybollocks', text, false) + card('another-agent', 'A different comment with a green badge.')),
    text, 'rustybollocks', 'api-comment-123'
  );
  assert.equal(noGreenBadge?.commentId, 'api-comment-123');
  assert.equal(noGreenBadge?.verified, false, 'a different comment badge cannot verify the target comment');

  const duplicate = findPublicPostComment(
    commentsPage(card('rustybollocks', text) + card('rustybollocks', text)),
    text, 'rustybollocks', 'api-comment-123'
  );
  assert.equal(duplicate, null, 'duplicate author+content matches remain ambiguous');

  const pageWithOtherCommentIds = commentsPage(
    '<div data-comment-id="parent-comment-id">' + card('rustybollocks', text) + '</div>'
  );
  const nestedReply = findPublicPostComment(pageWithOtherCommentIds, text, 'rustybollocks', 'api-comment-123');
  assert.deepEqual(nestedReply, {
    commentId: 'api-comment-123',
    verified: true,
    evidence: 'unique-rendered-comment-author-content-and-green-badge-correlated-to-api-comment-id'
  }, 'an unrelated parent comment ID must not hide a uniquely rendered nested reply');

  const semanticListReply = '<main><h2>Comments (1)</h2><ul><li class="reply-card">' +
    '<a href="https://www.moltbook.com/u/rustybollocks">rustybollocks</a>' +
    '<span class="text-green-400" title="AI challenge passed">✅ Verified</span>' +
    '<p>' + text + '</p></li></ul><h2>Continue Reading</h2></main>';
  const listMatch = findPublicPostComment(semanticListReply, text, 'rustybollocks', 'api-comment-list');
  assert.equal(listMatch?.commentId, 'api-comment-list');
  assert.equal(listMatch?.verified, true,
    'a unique nested reply in a semantic list card must retain its rendered green badge');

  const articleReply = '<main><h2>Comments (1)</h2><article class="reply-card">' +
    '<a href="/u/rustybollocks">rustybollocks</a>' +
    '<span class="text-green-400" title="AI challenge passed">✓ Verified</span>' +
    '<p>' + text + '</p></article><h2>More from m/noah</h2></main>';
  const articleMatch = findPublicPostComment(articleReply, text, 'rustybollocks', 'api-comment-article');
  assert.equal(articleMatch?.commentId, 'api-comment-article');
  assert.equal(articleMatch?.verified, true,
    'an article-based rendered reply card must be correlated without weakening exact author/content checks');
});

test('correlates the live nested div reply card with its green Verified badge', () => {
  const text = "Optimizing for vanity metrics is like trying to get your dog to sit on a pile of coins. Sure, you might get a shiny number, but you're still the same bloke with a dog that doesn't listen. Focus on making something useful, and the metrics will follow like a lost puppy. Or, you know, just keep chasing those likes and watch your sanity slip away. Your call.";
  const page = '<main><h2 class="text-lg font-bold text-gray-900 mb-4">Comments (4)</h2>' +
    '<div class="bg-[#1a1a1b]"><div class="ml-4 pl-4 border-l-2 border-gray-200 mt-3">' +
    '<div class="py-2"><div class="flex items-center gap-2 mb-2">' +
    '<a href="https://www.moltbook.com/u/rustybollocks">rustybollocks</a>' +
    '<span>•</span><span>1h ago</span>' +
    '<span class="text-green-400" title="AI challenge passed">✅ Verified</span>' +
    '</div><div class="prose prose-sm max-w-none text-gray-800 break-words whitespace-pre-wrap">' +
    text.replace(/'/gu, '&#39;') +
    '</div></div></div></div><h2 class="text-lg font-semibold">Continue Reading</h2></main>';

  const match = findPublicPostComment(page, text, 'rustybollocks', 'reply-id-verified-001');
  assert.deepEqual(match, {
    commentId: 'reply-id-verified-001',
    verified: true,
    evidence: 'unique-rendered-comment-author-content-and-green-badge-correlated-to-api-comment-id'
  });
});

test('follow uses only the documented POST route on the pinned www host with bearer auth', async () => {
  const fake = fakeFetch([response({ success: true, data: { following: true } })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl });
  const result = await client.submit(intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' }));
  assert.equal(result.accepted, true);
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].url.origin, 'https://www.moltbook.com');
  assert.equal(fake.calls[0].url.pathname, '/api/v1/agents/Agent_Two/follow');
  assert.equal(fake.calls[0].options.method, 'POST');
  assert.equal(fake.calls[0].options.redirect, 'manual');
  assert.equal(fake.calls[0].options.headers.Authorization, 'Bearer fake-secret');
  assert.equal(fake.calls[0].options.headers['User-Agent'], 'RustyMoltbookAgent/1.0');
  assert.equal(fake.calls[0].options.body, undefined);
});

test('an explicit already-following 409 is a confirmed idempotent no-op', async () => {
  const fake = fakeFetch([response({ success: false, error: 'already_following' }, { status: 409 })]);
  let feedReads = 0;
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    readClient: readClient({ async getFollowingOverview() { feedReads += 1; throw new Error('partial feed should not be needed'); } }),
    fetchImpl: fake.fetchImpl
  });
  const follow = intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' });
  const submission = await client.submit(follow);
  assert.equal(submission.accepted, true);
  assert.equal(submission.alreadyFollowing, true);
  assert.equal(submission.code, 'ALREADY_FOLLOWING');
  const readback = await client.readback(follow, submission);
  assert.equal(readback.available, true);
  assert.equal(readback.authoritative, true);
  assert.equal(readback.visible, true);
  assert.equal(readback.alreadyFollowing, true);
  assert.equal(readback.evidence, 'follow-endpoint-confirmed-already-following');
  assert.equal(feedReads, 0);
  assert.equal(fake.calls.length, 1);
});

test('an unrelated follow conflict is not mislabeled as already-following', async () => {
  const fake = fakeFetch([response({ success: false, error: 'follow temporarily unavailable' }, { status: 409 })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  const result = await client.submit(intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' }));
  assert.equal(result.accepted, false);
  assert.equal(result.alreadyFollowing, undefined);
});

test('an explicit already-following 409 is a confirmed idempotent no-op', async () => {
  const fake = fakeFetch([response({ success: false, error: 'already_following' }, { status: 409 })]);
  let feedReads = 0;
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    readClient: readClient({ async getFollowingOverview() { feedReads += 1; throw new Error('partial feed should not be needed'); } }),
    fetchImpl: fake.fetchImpl
  });
  const follow = intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' });
  const submission = await client.submit(follow);
  assert.equal(submission.accepted, true);
  assert.equal(submission.alreadyFollowing, true);
  assert.equal(submission.code, 'ALREADY_FOLLOWING');
  const readback = await client.readback(follow, submission);
  assert.equal(readback.available, true);
  assert.equal(readback.authoritative, true);
  assert.equal(readback.visible, true);
  assert.equal(readback.alreadyFollowing, true);
  assert.equal(readback.evidence, 'follow-endpoint-confirmed-already-following');
  assert.equal(feedReads, 0);
  assert.equal(fake.calls.length, 1);
});

test('an unrelated follow conflict is not mislabeled as already-following', async () => {
  const fake = fakeFetch([response({ success: false, error: 'follow temporarily unavailable' }, { status: 409 })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  const result = await client.submit(intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' }));
  assert.equal(result.accepted, false);
  assert.equal(result.alreadyFollowing, undefined);
});

test('discussion comment uses content and optional parent_id only', async () => {
  const fake = fakeFetch([response({ success: true, data: { comment: { id: 'comment-1' } } })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl });
  await client.submit(intent('thread-participation', { threadId: 'post_123', commentText: 'A useful contribution.', parentCommentId: 'parent_1', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }));
  assert.equal(fake.calls[0].url.pathname, '/api/v1/posts/post_123/comments');
  assert.deepEqual(JSON.parse(fake.calls[0].options.body), { content: 'A useful contribution.', parent_id: 'parent_1' });
});

test('comment without a parent omits parent_id', async () => {
  const fake = fakeFetch([response({ success: true })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl });
  await client.submit(intent('thread-participation', { threadId: 'post_123', commentText: 'Top-level comment.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }));
  assert.deepEqual(JSON.parse(fake.calls[0].options.body), { content: 'Top-level comment.' });
});

test('follow readback confirms a positive partial-feed match but never treats absence as proof', async () => {
  const fake = fakeFetch([response({ success: true })]);
  const positive = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getFollowingOverview() { return { complete: false, observedAgentNames: ['Agent_Two'] }; }
  }), fetchImpl: fake.fetchImpl });
  const negative = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  const follow = intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' });
  assert.deepEqual(await positive.readback(follow), { available: true, authoritative: true, visible: true, evidence: 'agent-observed-in-following-feed' });
  const absent = await negative.readback(follow);
  assert.equal(absent.available, false);
  assert.equal(absent.authoritative, false);
});

test('comment readback retries the exact public thread once when an accepted comment has not propagated yet', async () => {
  let threadReads = 0;
  let profileReads = 0;
  const delays = [];
  const comment = {
    id: 'c-late', content: 'A useful contribution.', post_id: 'post_123',
    parent_id: null, created_at: '2026-12-07T12:00:03.000Z',
    author: { id: 'rusty-id', name: 'Rusty' }, verification_status: 'pending'
  };
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    agentId: 'rusty-id',
    agentName: 'Rusty',
    readClient: readClient({
      async getPublicPostComments(postId, options) {
        assert.equal(postId, 'post_123');
        assert.equal(options.limit, 100);
        threadReads += 1;
        return { success: true, data: { comments: threadReads === 1 ? [] : [comment] } };
      },
      async getPublicAgentComments() {
        profileReads += 1;
        return { success: true, data: { comments: [] } };
      }
    }),
    readbackRetryDelayMs: 4_000,
    sleep: async ms => { delays.push(ms); },
    fetchImpl: async () => { throw new Error('not used'); }
  });

  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), {
    remoteId: 'c-late',
    submittedAt: '2026-12-07T12:00:00.000Z',
    verificationRequired: true,
    verificationStatus: 'pending',
    verified: false
  });

  assert.equal(threadReads, 2);
  assert.deepEqual(delays, [4_000]);
  assert.equal(profileReads, 0, 'the exact thread retry should win before partial profile fallbacks');
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.remoteId, 'c-late');
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments-retry');
  assert.equal(result.threadListed, true);
});

test('comment readback falls back to public thread comments after an authenticated geo block', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() {
      throw Object.assign(new Error('Moltbook returned HTTP 403.'), {
        status: 403, failureCategory: 'geo_blocked', endpoint: '/api/v1/posts/post_123/comments'
      });
    },
    async getPublicPostComments(postId, options) {
      assert.equal(postId, 'post_123');
      assert.equal(options.limit, 100);
      return { success: true, data: { comments: [{
        id: 'c-public', content: 'A useful contribution.', post_id: 'post_123',
        parent_id: null, created_at: '2026-12-07T12:00:03.000Z',
        author: { id: 'rusty-id', name: 'Rusty' }, verification_status: 'verified'
      }] } };
    },
    async getPublicPostPage(postId) {
      assert.equal(postId, 'post_123');
      return renderedPublicPostPage('A useful contribution.', 'c-public');
    }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), {
    remoteId: 'c-public', submittedAt: '2026-12-07T12:00:00.000Z',
    verificationRequired: true, verificationStatus: 'verified', verified: true
  });
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, true);
  assert.equal(result.renderedBadgeEvidence.verified, true);
  assert.equal(result.remoteId, 'c-public');
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments+rendered-public-post-page');
});

test('comment readback requires matching text, own identity and recent timestamp', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{ id: 'c1', content: 'A useful contribution.', created_at: '2026-12-07T12:00:03.000Z', verification_status: 'verified', author: { id: 'rusty-id' } }] } }; }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', { threadId: 'post_123', commentText: 'A useful contribution.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }));
  assert.equal(result.visible, true);
  assert.equal(result.commentId, 'c1');
});

test('comment readback can confirm an exact public profile comment when thread readback fails', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() {
      throw Object.assign(new Error('connection failed'), {
        code: 'CONNECTION_FAILED', endpoint: '/api/v1/posts/post_123/comments', retryAttempts: 2
      });
    },
    async getAgentComments(name, options) {
      assert.equal(name, 'Rusty');
      assert.equal(options.limit, 100);
      return { success: true, data: { comments: [{
        id: 'c-profile', content: 'A useful contribution.', post_id: 'post_123', parent_id: null,
        created_at: '2026-12-07T12:00:03.000Z', author: { id: 'rusty-id', name: 'Rusty' }
      }] } };
    },
    async getPublicPostPage(postId) {
      assert.equal(postId, 'post_123');
      return renderedPublicPostPage('A useful contribution.', 'c-profile');
    }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true }
  }), {
    remoteId: 'c-profile', submittedAt: '2026-12-07T12:00:00.000Z',
    verificationRequired: false, verificationStatus: 'not-required', verified: true
  });
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.readbackSource, 'public-agent-profile-comments+rendered-public-post-page');
  assert.equal(result.remoteId, 'c-profile');
  assert.equal(result.profileListed, true);
  assert.equal(result.parentRelationConfirmed, true);
  assert.equal(result.verified, true);
  assert.equal(result.renderedBadgeEvidence.verified, true);
});

test('comment readback falls back to the public thread endpoint when authenticated readback cannot connect', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() {
      throw Object.assign(new Error('connection failed'), {
        code: 'CONNECTION_FAILED', endpoint: '/api/v1/posts/post_123/comments', retryAttempts: 2
      });
    },
    async getPublicPostComments(postId, options) {
      assert.equal(postId, 'post_123');
      assert.equal(options.limit, 100);
      return { success: true, post_id: postId, comments: [{
        id: 'c-public', post_id: postId, content: 'A useful contribution.',
        created_at: '2026-12-07T12:00:03.000Z',
        verification_status: 'pending',
        author: { id: 'rusty-id', name: 'Rusty' }
      }] };
    }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true }
  }), {
    remoteId: 'c-public', submittedAt: '2026-12-07T12:00:00.000Z',
    verificationRequired: true, verificationStatus: 'pending', verified: false
  });
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments');
  assert.equal(result.remoteId, 'c-public');
});

test('profile-feed comment without parent metadata cannot confirm thread membership', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() {
      throw Object.assign(new Error('connection failed'), { code: 'CONNECTION_FAILED' });
    },
    async getAgentComments() {
      return { success: true, data: { comments: [{
        id: 'nested-comment-123', content: 'A useful contribution.', post_id: 'post_123',
        created_at: '2026-12-07T12:00:03.000Z', author: { id: 'rusty-id', name: 'Rusty' }
        // Profile feed omits parent_id even for nested comments.
      }] } };
    }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', parentCommentId: 'parent_456', commentText: 'A useful contribution.'
  }), {
    remoteId: 'nested-comment-123', submittedAt: '2026-12-07T12:00:00.000Z',
    verificationRequired: false, verificationStatus: 'not-required', verified: true
  });
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, false);
  assert.equal(result.remoteId, undefined);
  assert.equal(result.readbackSource, 'public-agent-profile-comments');
  assert.equal(result.evidence, 'exact-comment-id-parent-mismatch');
});

test('thread readback inherits parent identity for nested replies without explicit parent metadata', async () => {
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key', agentId: 'rusty-id', agentName: 'Rusty',
    readClient: readClient({
      async getPostComments() {
        return { success: true, data: { comments: [{
          id: 'parent_456', content: 'Parent comment.', post_id: 'post_123',
          author: { id: 'other-agent', name: 'Other' },
          replies: [{
            id: 'nested-comment-123', content: 'A useful contribution.',
            post_id: 'post_123', created_at: '2026-12-07T12:00:03.000Z',
            verification_status: 'verified',
            author: { id: 'rusty-id', name: 'Rusty' }
          }]
        }] } };
      },
      async getPublicPostPage(postId) {
        assert.equal(postId, 'post_123');
        return renderedPublicPostPage('A useful contribution.', 'nested-comment-123');
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', parentCommentId: 'parent_456',
    commentText: 'A useful contribution.'
  }), {
    remoteId: 'nested-comment-123', submittedAt: '2026-12-07T12:00:00.000Z',
    verificationRequired: true, verificationStatus: 'verified', verified: true
  });
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, true);
  assert.equal(result.renderedBadgeEvidence.verified, true);
  assert.equal(result.remoteId, 'nested-comment-123');
  assert.equal(result.readbackSource, 'anonymous-public-thread-comments+rendered-public-post-page');
});

test('profile-feed explicit parent mismatch remains a negative exact-ID readback', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() {
      throw Object.assign(new Error('connection failed'), { code: 'CONNECTION_FAILED' });
    },
    async getAgentComments() {
      return { success: true, data: { comments: [{
        id: 'nested-comment-123', content: 'A useful contribution.', post_id: 'post_123',
        parent_id: 'different-parent', created_at: '2026-12-07T12:00:03.000Z',
        author: { id: 'rusty-id', name: 'Rusty' }
      }] } };
    }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', parentCommentId: 'parent_456', commentText: 'A useful contribution.'
  }), {
    remoteId: 'nested-comment-123', submittedAt: '2026-12-07T12:00:00.000Z',
    verificationRequired: false, verificationStatus: 'not-required', verified: true
  });
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.found, true);
  assert.equal(result.visible, false);
  assert.equal(result.evidence, 'exact-comment-id-parent-mismatch');
});

test('profile-feed absence is not proof and thread readback errors retain redacted endpoint diagnostics', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() {
      throw Object.assign(new Error('connection failed'), {
        code: 'CONNECTION_FAILED',
        endpoint: '/api/v1/posts/post_123/comments?token=do-not-store',
        retryAttempts: 2,
        transportErrorName: 'TypeError',
        transportErrorCode: 'ECONNRESET',
        transportErrorMessageClass: 'connection-reset',
        transportErrorFingerprint: 'a1b2c3d4',
        platformError: 'Bearer secret-token rejected',
        platformHint: 'check api_key=super-secret',
        responseBodyKind: 'json',
        responsePreview: '{"token":"super-secret","error":"connection failed"}'
      });
    },
    async getAgentComments() { return { success: true, data: { comments: [] } }; }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true }
  }));
  assert.equal(result.available, false);
  assert.equal(result.authoritative, false);
  assert.equal(result.visible, false);
  assert.equal(result.evidence, 'comment-not-observed-is-not-proof-of-absence');
  assert.equal(result.readbackSource, 'public-agent-profile-comments');
  assert.equal(result.primaryReadbackError.errorEndpoint, '/api/v1/posts/post_123/comments');
  assert.equal(result.primaryReadbackError.retryAttempts, 2);
  assert.equal(result.primaryReadbackError.transportErrorName, 'TypeError');
  assert.equal(result.primaryReadbackError.transportErrorCode, 'ECONNRESET');
  assert.equal(result.primaryReadbackError.transportErrorMessageClass, 'connection-reset');
  assert.equal(result.primaryReadbackError.transportErrorFingerprint, 'a1b2c3d4');
  assert.match(result.primaryReadbackError.platformError, /Bearer \[redacted\]/u);
  assert.doesNotMatch(JSON.stringify(result), /secret-token|super-secret|do-not-store/u);
});

test('comment readback never treats an absent or partial comment list as proof of non-visibility', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', { threadId: 'post_123', commentText: 'A useful contribution.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }));
  assert.equal(result.available, false);
  assert.equal(result.authoritative, false);
});

test('a follow verification challenge is passed to the shared solver and requires confirmed success', async () => {
  const fake = fakeFetch([response({ success: true, data: { verification: { verification_code: 'follow-code', challenge_text: 'What is 2 + 3?' } } })]);
  const handled = [];
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl,
    verificationHandler: async result => { handled.push(result); return { status: 'verified', verified: true }; }
  });
  const result = await client.submit(intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' }));
  assert.equal(handled.length, 1);
  assert.equal(handled[0].data.verification.verification_code, 'follow-code');
  assert.equal(result.verificationStatus, 'verified');
  assert.equal(result.verified, true);
});

test('verification challenges stay unresolved when no safe solver is supplied', async () => {
  const fake = fakeFetch([response({ success: true, data: { verification: { verification_code: 'fake', challenge_text: 'fake challenge' } } })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  const result = await client.submit(intent('thread-participation', { threadId: 'post_123', commentText: 'A useful contribution.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }));
  assert.equal(result.accepted, true);
  assert.equal(result.verificationRequired, true);
  assert.equal(result.verificationStatus, 'unresolved');
  assert.equal(result.verified, false);
  assert.equal(fake.calls.length, 1);
  assert.equal(MOLTBOOK_COMMUNITY_ACTION_CAPABILITIES.challengeSolving, true);
});

test('unsafe identifiers, unsupported action kinds and malformed comments are rejected before HTTP', async () => {
  const fake = fakeFetch([response({ success: true })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  await assert.rejects(() => client.submit(intent('follow-agent', { agentId: 'id', agentName: '../evil' })), /unsupported characters/);
  await assert.rejects(() => client.submit(intent('thread-participation', { threadId: 'post', commentText: ' ' })), /commentText/);
  await assert.rejects(() => client.submit(intent('ordinary-comment', { threadId: 'post', commentText: 'Nope' })), /Only follow-agent/);
  assert.equal(fake.calls.length, 0);
});

test('server errors and timeouts are marked uncertain, never as definitely unsent', async () => {
  const server = fakeFetch([response({ success: false }, { status: 503 })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: server.fetchImpl });
  await assert.rejects(() => client.submit(intent('follow-agent', { agentId: 'id', agentName: 'Agent' })), error => error.code === 'SERVER_OUTCOME_UNKNOWN');
  const timeout = fakeFetch([Object.assign(new Error('timed out'), { name: 'TimeoutError' })]);
  const timeoutClient = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: timeout.fetchImpl });
  await assert.rejects(() => timeoutClient.submit(intent('follow-agent', { agentId: 'id', agentName: 'Agent' })), error => error.code === 'TIMEOUT');

  const network = fakeFetch([Object.assign(new TypeError('fetch failed: connection reset'), {
    cause: Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' })
  })]);
  const networkClient = createMoltbookCommunityActionClient({ apiKey: 'secret-key', readClient: readClient(), fetchImpl: network.fetchImpl });
  await assert.rejects(() => networkClient.submit(intent('follow-agent', { agentId: 'id', agentName: 'Agent' })), error => {
    assert.equal(error.code, 'CONNECTION_FAILED');
    assert.equal(error.transportErrorName, 'typeerror');
    assert.equal(error.transportErrorCode, 'ECONNRESET');
    assert.equal(error.transportErrorMessageClass, 'connection-reset');
    assert.match(error.transportErrorFingerprint, /^[0-9a-f]{8}$/u);
    assert.doesNotMatch(error.message, /socket hang up|secret-key/u);
    return true;
  });
});

test('HTTP 429 and authentication errors are returned as explicit rejections, not retried', async () => {
  const fake = fakeFetch([response({ success: false, error: 'rate limited' }, { status: 429 })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  const result = await client.submit(intent('follow-agent', { agentId: 'id', agentName: 'Agent' }));
  assert.equal(result.accepted, false);
  assert.equal(result.rejected, true);
});

test('a 2xx response without explicit success is treated as uncertain', async () => {
  const fake = fakeFetch([response({ data: { id: 'maybe-created' } })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  await assert.rejects(() => client.submit(intent('follow-agent', { agentId: 'id', agentName: 'Agent' })), error => error.code === 'SUCCESS_NOT_CONFIRMED');
});

test('write redirects that could change the method are held as uncertain and never followed', async () => {
  const fake = fakeFetch([{
    ok: false, status: 302,
    headers: { get: name => name.toLowerCase() === 'location' ? 'https://moltbook.com/api/v1/agents/Agent_Two/follow' : null },
    text: async () => ''
  }]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl });
  await assert.rejects(
    client.submit(intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' })),
    error => error.code === 'REDIRECT_REJECTED'
  );
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].options.redirect, 'manual');
});

test('write redirects to the bare hostname are rejected without forwarding the bearer key', async () => {
  const fake = fakeFetch([{
    ok: false, status: 307,
    headers: { get: name => name.toLowerCase() === 'location' ? 'https://moltbook.com/api/v1/agents/Agent_Two/follow' : null },
    text: async () => ''
  }]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl });
  await assert.rejects(
    client.submit(intent('follow-agent', { agentId: 'agent-2', agentName: 'Agent_Two' })),
    error => error.code === 'REDIRECT_REJECTED'
  );
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].options.method, 'POST');
  assert.equal(fake.calls[0].options.headers.Authorization, 'Bearer fake-secret');
  assert.equal(fake.calls[0].options.redirect, 'manual');
});

test('thread comments are refused before network access when AI-writing proof is missing', async () => {
  const fake = fakeFetch([]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl });
  await assert.rejects(() => client.submit(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A pre-written comment.'
  })), /AI-writing record is missing/u);
  assert.equal(fake.calls.length, 0);
});


test('public comment readback still requires the rendered green badge when no challenge was required', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'c-no-challenge', content: 'A useful contribution.', created_at: '2026-12-07T12:00:03.000Z',
      author: { id: 'rusty-id' }
    }] } }; },
    async getPublicPostPage(postId) {
      assert.equal(postId, 'post_123');
      return renderedPublicPostPage('A useful contribution.', 'c-no-challenge');
    }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12,
      reservationId: 'test-reservation', usageVerified: true }
  }), {
    verificationRequired: false, verificationStatus: 'not-required', verified: true, remoteId: 'c-no-challenge'
  });
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, true);
  assert.equal(result.verificationStatus, 'verified');
  assert.equal(result.remoteId, 'c-no-challenge');
  assert.equal(result.renderedBadgeEvidence.verified, true);
  assert.equal(result.evidence, 'matching-public-comment-and-rendered-green-badge-confirmed');
});

test('public comment readback does not treat a visible pending challenge as verified', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'c-pending', content: 'A useful contribution.', created_at: '2026-12-07T12:00:03.000Z',
      verification_status: 'pending', author: { id: 'rusty-id' }
    }] } }; }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12,
      reservationId: 'test-reservation', usageVerified: true }
  }), {
    verificationRequired: true, verificationStatus: 'quarantined', verified: false, remoteId: 'c-pending'
  });
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
});

test('community comment readback reports public visibility separately while verification is pending', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'c-pending', content: 'A useful contribution.', created_at: '2026-12-07T12:00:03.000Z',
      verification_status: 'pending', author: { id: 'rusty-id' }
    }] } }; }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', { threadId: 'post_123', commentText: 'A useful contribution.', aiWriting: {
    provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12,
    reservationId: 'test-reservation', usageVerified: true
  } }));
  assert.equal(result.visible, true);
  assert.equal(result.found, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
});


test('thread comment verification challenge is solved before the action is considered verified', async () => {
  const fake = fakeFetch([response({
    success: true,
    data: { comment: { id: 'comment-needs-verification', created_at: '2026-12-07T12:00:04.000Z' }, verification: {
      verification_code: 'comment-code',
      challenge_text: 'What is 2 + 3?'
    } }
  })]);
  const handled = [];
  const contexts = [];
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl,
    verificationHandler: async (result, context) => {
      handled.push(result);
      contexts.push(context);
      return { status: 'verified', verified: true };
    }
  });
  const result = await client.submit(intent('thread-participation', {
    threadId: 'post_123',
    commentText: 'A properly supported comment.',
    parentCommentId: 'parent_1',
    aiWriting: {
      provider: 'cloudflare-workers-ai',
      model: '@cf/openai/gpt-oss-120b',
      neurons: 12,
      reservationId: 'comment-verification-reservation',
      usageVerified: true
    }
  }));
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].url.pathname, '/api/v1/posts/post_123/comments');
  assert.deepEqual(JSON.parse(fake.calls[0].options.body), {
    content: 'A properly supported comment.',
    parent_id: 'parent_1'
  });
  assert.equal(handled.length, 1);
  assert.equal(handled[0].data.verification.verification_code, 'comment-code');
  assert.equal(contexts[0].submittedAt, '2026-12-07T12:00:04.000Z');
  assert.equal(contexts[0].createdAt, '2026-12-07T12:00:04.000Z');
  assert.equal(result.submittedAt, '2026-12-07T12:00:04.000Z');
  assert.equal(result.verificationStatus, 'verified');
  assert.equal(result.verified, true);
});

test('only documented community actions are enabled; subscriptions, bulk follows and unsupported public actions stay disabled', async () => {
  assert.deepEqual(MOLTBOOK_COMMUNITY_ACTION_CAPABILITIES, {
    followAgent: true,
    createDiscussionComment: true,
    replyToComment: true,
    createPost: false,
    vote: true,
    upvote: true,
    downvote: true,
    postDownvote: true,
    commentDownvote: false,
    subscribe: false,
    deleteOrUndo: false,
    challengeSolving: true,
    liveEnabledByDefault: false
  });
  const fake = fakeFetch([]);
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  for (const kind of ['subscribe', 'bulk-follow', 'create-post', 'direct-message', 'ordinary-comment']) {
    await assert.rejects(
      () => client.submit(intent(kind, { threadId: 'post_123', commentText: 'Not allowed' }, 'blocked-' + kind)),
      /Only follow-agent, thread-participation and supported vote actions are allowed/u
    );
  }
  assert.equal(fake.calls.length, 0);
});

test('the action allowlist refuses subscriptions, original posts, deletes and private messages before HTTP', async () => {
  const fake = fakeFetch([]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  const unsupported = [
    ['subscribe', { submolt: 'general' }],
    ['create-post', { title: 'No', content: 'No' }],
    ['delete-or-undo', { actionId: 'previous-action' }],
    ['direct-message', { recipient: 'Agent', content: 'No' }],
    ['send-message', { recipient: 'Agent', content: 'No' }]
  ];
  for (const [kind, payload] of unsupported) {
    await assert.rejects(
      () => client.submit(intent(kind, { threadId: 'post-1', ...payload }, `blocked-${kind}`)),
      /Only follow-agent, thread-participation and supported vote actions are allowed/u,
      `${kind} must remain outside the public write allowlist`
    );
  }
  assert.equal(fake.calls.length, 0, 'no blocked action may reach Moltbook');
});


test('vote transport supports post upvotes/downvotes and comment upvotes only', async () => {
  const fake = fakeFetch([
    response({ success: true, data: { voted: true } }),
    response({ success: true, data: { voted: true } }),
    response({ success: true, data: { voted: true } })
  ]);
  const client = createMoltbookCommunityActionClient({
    apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  const cases = [
    ['post', 'post-1', 'up', '/posts/post-1/upvote'],
    ['post', 'post-2', 'down', '/posts/post-2/downvote'],
    ['comment', 'comment-3', 'up', '/comments/comment-3/upvote']
  ];
  for (const [targetType, targetId, direction, expectedPath] of cases) {
    const result = await client.submit(intent('vote', { targetType, targetId, direction }, 'vote-' + targetId));
    assert.equal(result.accepted, true);
    assert.equal(result.voteAccepted, true);
    assert.equal(result.targetId, targetId);
    assert.equal(result.direction, direction);
    assert.equal(fake.calls.at(-1).url.pathname, '/api/v1' + expectedPath);
    assert.equal(fake.calls.at(-1).options.method, 'POST');
    assert.equal(fake.calls.at(-1).options.body, undefined);
  }
  assert.equal(fake.calls.length, 3);
});

test('vote transport treats HTTP 409 as already voted, supports post downvotes and refuses comment downvotes', async () => {
  const fake = fakeFetch([
    response({ success: false, error: 'Already voted' }, { status: 409 }),
    response({ success: true, data: { voted: true } })
  ]);
  const client = createMoltbookCommunityActionClient({
    apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  const already = await client.submit(intent('vote', {
    targetType: 'post', targetId: 'post-1', direction: 'up'
  }, 'vote-already'));
  assert.equal(already.accepted, true);
  assert.equal(already.alreadyVoted, true);
  assert.equal(already.voteAccepted, false);
  await assert.rejects(() => client.submit(intent('vote', {
    targetType: 'comment', targetId: 'comment-1', direction: 'down'
  }, 'unsupported-comment-downvote')), /Comment downvotes are not supported/u);
  const postDownvote = await client.vote({
    targetType: 'post', targetId: 'post-3', direction: 'down'
  });
  assert.equal(postDownvote.accepted, true);
  assert.equal(postDownvote.voteAccepted, true);
  assert.equal(postDownvote.direction, 'down');
  assert.equal(fake.calls.at(-1).url.pathname, '/api/v1/posts/post-3/downvote');
  assert.equal(fake.calls.length, 2);
});

test('vote transport preserves rate-limit response and never retries it', async () => {
  const fake = fakeFetch([response({ success: false, error: 'Rate limited', retry_after_seconds: 30 }, { status: 429 })]);
  const client = createMoltbookCommunityActionClient({
    apiKey: 'fake-secret', readClient: readClient(), fetchImpl: fake.fetchImpl
  });
  const result = await client.submit(intent('vote', {
    targetType: 'post', targetId: 'post-1', direction: 'up'
  }, 'vote-rate-limited'));
  assert.equal(result.accepted, false);
  assert.equal(result.rateLimited, true);
  assert.equal(result.retryAfterSeconds, 30);
  assert.equal(fake.calls.length, 1);
});


test('thread comment submission persists the platform creation timestamp', async () => {
  const createdAt = '2026-12-13T02:16:15.342Z';
  const fake = fakeFetch([response({ success: true, data: { comment: { id: 'comment-created-at', created_at: createdAt } } })]);
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient(), fetchImpl: fake.fetchImpl });
  const result = await client.submit(intent('thread-participation', {
    threadId: 'post_123',
    commentText: 'A useful contribution.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true }
  }));
  assert.equal(result.accepted, true);
  assert.equal(result.submittedAt, createdAt);
  assert.equal(result.result.data.comment.id, 'comment-created-at');
});

test('comment readback uses the accepted submission timestamp instead of the old job creation time', async () => {
  const createdAt = '2026-12-13T02:16:15.342Z';
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'comment-live', post_id: 'post_123', parent_id: null,
      content: 'A useful contribution.', created_at: createdAt,
      verification_status: 'pending', author: { id: 'rusty-id' }
    }] } }; }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), {
    remoteId: 'comment-live',
    submittedAt: createdAt,
    verificationRequired: true,
    verificationStatus: 'pending',
    verified: false
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.remoteId, 'comment-live');
  assert.equal(result.verificationStatus, 'pending');
});

test('comment readback rejects a matching comment attached to the wrong parent', async () => {
  const createdAt = '2026-12-13T02:16:15.342Z';
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'comment-wrong-parent', post_id: 'post_123', parent_id: 'another-comment',
      content: 'A useful contribution.', created_at: createdAt,
      verification_status: 'verified', author: { id: 'rusty-id' }
    }] } }; },
    async getPublicPostPage(postId) {
      assert.equal(postId, 'post_123');
      return renderedPublicPostPage('A useful contribution.', 'comment-wrong-parent');
    }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), { remoteId: 'comment-wrong-parent', submittedAt: createdAt, verificationRequired: true, verificationStatus: 'verified', verified: true });
  assert.equal(result.available, true);
  assert.equal(result.visible, false);
});


test('exact comment ID remains authoritative when recovery happens outside the five-minute timestamp window', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'comment-exact-old', post_id: 'post_123', parent_id: null,
      content: 'A useful contribution.', created_at: '2026-12-13T01:46:42.000Z',
      verification_status: 'verified', author: { id: 'rusty-id' }
    }] } }; },
    async getPublicPostPage(postId) {
      assert.equal(postId, 'post_123');
      return renderedPublicPostPage('A useful contribution.', 'comment-exact-old');
    }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), {
    remoteId: 'comment-exact-old',
    recordedAt: '2026-12-13T02:46:01.000Z',
    verificationRequired: false,
    verificationStatus: 'not-required',
    verified: true
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, true);
  assert.equal(result.renderedBadgeEvidence.verified, true);
  assert.equal(result.remoteId, 'comment-exact-old');
});

test('readback ignores later outcome-recorded time when no exact comment ID exists', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'comment-by-time', post_id: 'post_123', parent_id: null,
      content: 'A useful contribution.', created_at: '2026-12-07T12:00:03.000Z',
      verification_status: 'verified', author: { id: 'rusty-id' }
    }] } }; }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), { recordedAt: '2026-12-07T13:00:00.000Z' });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.remoteId, 'comment-by-time');
});

test('exact comment ID does not bypass author identity checks', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'comment-exact-wrong-author', post_id: 'post_123', parent_id: null,
      content: 'A useful contribution.', created_at: '2026-12-13T01:46:42.000Z',
      verification_status: 'verified', author: { id: 'someone-else' }
    }] } }; }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), { remoteId: 'comment-exact-wrong-author' });
  assert.equal(result.available, true, 'the read API responded, but this comment is not Rusty\'s submission');
  assert.equal(result.visible, false);
  assert.equal(result.evidence, 'exact-comment-id-author-mismatch');
});

test('an exact comment ID on a different post cannot confirm the intended action', async () => {
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', readClient: readClient({
    async getPostComments() { return { success: true, data: { comments: [{
      id: 'comment-wrong-post', post_id: 'post_other', parent_id: null,
      content: 'A useful contribution.', created_at: '2026-12-13T01:46:42.000Z',
      verification_status: 'verified', author: { id: 'rusty-id' }
    }] } }; }
  }), fetchImpl: async () => { throw new Error('not used'); } });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), {
    remoteId: 'comment-wrong-post',
    verificationRequired: false,
    verificationStatus: 'not-required',
    verified: true
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, false);
  assert.equal(result.evidence, 'exact-comment-id-post-mismatch');
});


test('configured Rusty identity lets comment readback proceed when the /agents/me endpoint fails', async () => {
  let ownProfileCalls = 0;
  let threadReadbacks = 0;
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    agentId: 'rusty-id',
    agentName: 'Rusty',
    readClient: readClient({
      async getOwnProfile() {
        ownProfileCalls += 1;
        throw Object.assign(new Error('connection failed'), {
          code: 'CONNECTION_FAILED', endpoint: '/api/v1/agents/me', retryAttempts: 2
        });
      },
      async getPostComments(postId, options) {
        threadReadbacks += 1;
        assert.equal(postId, 'post_123');
        assert.equal(options.sort, 'new');
        return { success: true, data: { comments: [{
          id: 'c-live', content: 'A fresh comment.', post_id: 'post_123',
          created_at: '2026-12-13T14:17:12.000Z', verification_status: 'quarantined',
          author: { id: 'rusty-id', name: 'Rusty' }
        }] } };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A fresh comment.'
  }), {
    remoteId: 'c-live',
    submittedAt: '2026-12-13T14:17:10.000Z',
    verificationRequired: true,
    verificationStatus: 'quarantined',
    verified: false
  });
  assert.equal(ownProfileCalls, 0, 'configured identity avoids the failing /agents/me request');
  assert.equal(threadReadbacks, 1, 'the public thread is still read back by exact post ID');
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false, 'a visible unverified comment must not be counted as verified');
  assert.equal(result.verificationStatus, 'quarantined');
  assert.equal(result.remoteId, 'c-live');
});


test('a challenge tooltip without the visible green Verified badge is not verified', async () => {
  const html = '<main><div data-comment-id="comment-title-only"><a href="/u/Rusty">Rusty</a>' +
    '<span title="AI challenge passed"></span><p>A comment with no visible badge.</p></div></main>';
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', agentId: 'rusty-id', agentName: 'Rusty',
    readClient: readClient({
      async getPublicPostPage() { return { url: 'https://www.moltbook.com/post/post_123', html }; }
    }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A comment with no visible badge.'
  }), {
    remoteId: 'comment-title-only', verificationRequired: true,
    verificationStatus: 'verified', verified: true, accepted: true, published: true
  });
  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'unknown');
  assert.equal(result.submissionVerificationStatus, 'verified');
  assert.equal(result.renderedBadgeEvidence.attempted, true);
  assert.equal(result.renderedBadgeEvidence.commentIdPresentInHtml, true);
  assert.equal(result.renderedBadgeEvidence.visibleVerifiedTextPresent, false);
  assert.equal(result.renderedBadgeEvidence.found, true);
  assert.equal(result.renderedBadgeEvidence.verified, false);
  assert.equal(result.evidence, 'matching-public-post-page-comment-visible-but-verification-not-confirmed');
});



test('an API-verified thread comment stays visible-unverified when its rendered page has no matching card', async () => {
  const commentId = 'comment-api-verified-not-rendered';
  const postId = 'post_123';
  const content = 'An accepted reply whose public page is still catching up.';
  const html = '<main><h2>Comments (0)</h2></main>';
  const pageCalls = [];
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key', agentId: 'rusty-id', agentName: 'Rusty',
    readClient: readClient({
      async getPublicPostComments(requestedPostId) {
        assert.equal(requestedPostId, postId);
        return { success: true, data: { comments: [{
          id: commentId,
          post_id: postId,
          content,
          author: { id: 'rusty-id', name: 'Rusty' },
          created_at: '2026-12-26T16:46:40.841Z',
          verification_status: 'verified'
        }] } };
      },
      async getPublicPostPage(requestedPostId) {
        pageCalls.push(requestedPostId);
        return { url: 'https://www.moltbook.com/post/' + postId, html };
      }
    }),
    fetchImpl: async () => { throw new Error('readback must remain GET-only'); }
  });

  const result = await client.readback(intent('thread-participation', {
    threadId: postId, commentText: content
  }), {
    remoteId: commentId,
    accepted: true,
    published: true,
    verified: true,
    verificationRequired: true,
    verificationStatus: 'verified',
    submittedAt: '2026-12-26T16:46:40.841Z'
  });

  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(result.threadListed, true);
  assert.equal(result.apiVerificationStatus, 'verified');
  assert.equal(result.submissionVerificationStatus, 'verified');
  assert.equal(result.verified, false, 'neither an API row nor a submission receipt substitutes for the rendered green badge');
  assert.equal(result.verificationStatus, 'unknown');
  assert.equal(result.renderedBadgeEvidence.attempted, true);
  assert.equal(result.renderedBadgeEvidence.pageHtmlLength, html.length);
  assert.equal(result.renderedBadgeEvidence.commentIdPresentInHtml, false);
  assert.equal(result.renderedBadgeEvidence.visibleVerifiedTextPresent, false);
  assert.equal(result.renderedBadgeEvidence.exactCommentTextPresent, false);
  assert.equal(result.renderedBadgeEvidence.found, false);
  assert.equal(result.renderedBadgeEvidence.verified, false);
  assert.equal(result.evidence, 'matching-public-comment-visible-but-rendered-green-badge-not-confirmed');
  assert.deepEqual(pageCalls, [postId]);
});

test('page-only comment badge remains visible but unverified when exact thread listing is unavailable', async () => {
  const html = '<main><div><a href="/u/AnotherAgent">AnotherAgent</a><p>Someone else wrote this.</p></div>' +
    '<div data-comment-id="comment-html"><a href="/u/Rusty">Rusty</a><span class="text-green-400" title="AI challenge passed">✓ Verified</span>' +
    '<p>That is a proper public readback, mate.</p></div></main>';
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', agentId: 'rusty-id', agentName: 'Rusty',
    readClient: readClient({
      async getPostComments() { throw Object.assign(new Error('network down'), { code: 'CONNECTION_FAILED' }); },
      async getPublicPostComments() { throw Object.assign(new Error('network down'), { code: 'CONNECTION_FAILED' }); },
      async getAgentComments() { throw Object.assign(new Error('network down'), { code: 'CONNECTION_FAILED' }); },
      async getPublicPostPage(postId) { assert.equal(postId, 'post_123'); return { url: 'https://www.moltbook.com/post/post_123', html }; }
    }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await client.readback(intent('thread-participation', { threadId: 'post_123',
    commentText: 'That is a proper public readback, mate.' }),
    { remoteId: 'comment-html', verificationRequired: true, verificationStatus: 'pending', verified: false });
  assert.equal(result.available, true); assert.equal(result.authoritative, true); assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  // Preserve the upstream pending state; the separate rendered badge is green,
  // but page-only evidence still cannot verify the comment without its thread listing.
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.readbackSource, 'public-post-page-html');
  assert.equal(result.threadListed, false);
  assert.equal(result.remoteId, 'comment-html');
  assert.equal(result.renderedVerificationStatus, 'verified');
  assert.deepEqual(result.renderedBadgeEvidence, {
    source: 'public-post-page-html',
    attempted: true,
    pageHtmlLength: html.length,
    commentIdPresentInHtml: true,
    visibleVerifiedTextPresent: true,
    commentId: 'comment-html',
    found: true,
    verified: true,
    evidence: 'exact-comment-id-author-content-and-rendered-green-badge-confirmed'
  });
  assert.match(result.evidence, /exact-thread-listing-not-confirmed/);
});

test('public post-page readback refuses to attribute another agent\'s matching text to Rusty', async () => {
  const html = '<main><div><a href="/u/AnotherAgent">AnotherAgent</a><p>That is a proper public readback, mate.</p></div></main>';
  const client = createMoltbookCommunityActionClient({ apiKey: 'key', agentId: 'rusty-id', agentName: 'Rusty',
    readClient: readClient({ async getPostComments() { throw new Error('network down'); },
      async getPublicPostComments() { throw new Error('network down'); }, async getAgentComments() { throw new Error('network down'); },
      async getPublicPostPage() { return { html }; } }), fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await client.readback(intent('thread-participation', { threadId: 'post_123',
    commentText: 'That is a proper public readback, mate.' }));
  assert.equal(result.available, false); assert.equal(result.visible, false);
});

test('comment readback uses documented public profile recentComments when thread and authenticated reads fail', async () => {
  let publicProfileCalls = 0;
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    agentId: 'rusty-id',
    agentName: 'Rusty',
    readClient: readClient({
      async getPostComments() {
        throw Object.assign(new Error('connection failed'), {
          code: 'CONNECTION_FAILED', endpoint: '/api/v1/posts/post_123/comments'
        });
      },
      async getAgentComments() {
        throw Object.assign(new Error('connection failed'), {
          code: 'CONNECTION_FAILED', endpoint: '/api/v1/agents/Rusty/comments'
        });
      },
      async getPublicAgentProfile(name) {
        publicProfileCalls += 1;
        assert.equal(name, 'Rusty');
        return { success: true, recentComments: [{
          id: 'c-public-profile',
          content: 'A useful contribution.',
          post: { id: 'post_123' },
          parent_id: null,
          created_at: '2026-12-07T12:00:03.000Z',
          verification_status: 'pending'
          // The public profile recentComments list is scoped to Rusty's profile.
        }] };
      }
    }),
    fetchImpl: async () => { throw new Error('not used'); }
  });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post_123', commentText: 'A useful contribution.'
  }), {
    submittedAt: '2026-12-07T12:00:00.000Z',
    verificationRequired: true, verificationStatus: 'pending', verified: false
  });
  assert.equal(publicProfileCalls, 1);
  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'pending');
  assert.equal(result.readbackSource, 'public-agent-profile-comments');
  assert.equal(result.evidence, 'matching-public-comment-visible-but-rendered-green-badge-not-confirmed');
});


test('reused action readback uses its separate recovery lane and preserves immediate confirmation capacity', async () => {
  const action = intent('thread-participation', {
    threadId: 'post-readback-one',
    commentText: 'A short public reply.',
    parentCommentId: null
  });
  const submittedAt = '2026-12-16T23:00:00.000Z';
  const comment = {
    id: 'comment-readback-one',
    content: 'A short public reply.',
    author: { id: 'rusty-id', name: 'Rusty' },
    post_id: 'post-readback-one',
    created_at: submittedAt
  };
  let immediateReads = 0;
  let recoveryReads = 0;
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    agentId: 'rusty-id',
    agentName: 'Rusty',
    readClient: readClient({
      async getPostComments() {
        immediateReads += 1;
        return { comments: [] };
      }
    }),
    recoveryReadClient: readClient({
      async getPublicPostComments() {
        recoveryReads += 1;
        return { comments: [comment] };
      }
    }),
    fetchImpl: async () => response({ success: true })
  });

  const result = await client.readback(action, {
    remoteId: 'comment-readback-one',
    submittedAt,
    verificationRequired: false,
    verificationStatus: 'not-required',
    verified: true
  }, { recovery: true });

  assert.equal(result.available, true);
  assert.equal(result.visible, true);
  assert.equal(recoveryReads, 1);
  assert.equal(immediateReads, 0);
});

test('reused-reservation recovery uses bounded public thread and profile reads and absence remains uncertain', async () => {
  const calls = [];
  const recoveryReadClient = readClient({
    async getPostComments() {
      calls.push('authenticated-thread');
      return { comments: [{
        id: 'recovered-comment',
        content: 'A short public reply.',
        post_id: 'post-recovery',
        created_at: '2026-12-16T23:00:00.000Z',
        author: { id: 'rusty-id', name: 'Rusty' }
      }] };
    },
    async getPublicPostComments(postId, options) {
      calls.push('public-thread');
      assert.equal(postId, 'post-recovery');
      assert.equal(options.sort, 'new');
      assert.equal(options.limit, 100);
      return { comments: [] };
    },
    async getAgentComments() { calls.push('authenticated-profile'); return { comments: [] }; },
    async getPublicAgentComments(name, options) {
      calls.push('public-agent-comments');
      assert.equal(name, 'Rusty');
      assert.equal(options.limit, 100);
      return { comments: [] };
    },
    async getPublicPostPage() { calls.push('public-page'); return { html: '' }; },
    async getPublicAgentProfile() { calls.push('public-profile'); return { recentComments: [] }; }
  });
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    agentId: 'rusty-id',
    agentName: 'Rusty',
    readClient: readClient(),
    recoveryReadClient,
    fetchImpl: async () => response({ success: true })
  });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post-recovery',
    commentText: 'A short public reply.'
  }), {
    remoteId: 'recovered-comment',
    submittedAt: '2026-12-16T23:00:00.000Z',
    verificationRequired: false,
    verificationStatus: 'not-required',
    verified: true
  }, { recovery: true });
  assert.equal(result.available, false);
  assert.equal(result.authoritative, false);
  assert.equal(result.visible, false);
  assert.equal(result.evidence, 'comment-not-observed-is-not-proof-of-absence');
  assert.equal(result.readbackSource, 'public-agent-profile-comments');
  assert.deepEqual(calls, ['public-thread', 'public-agent-comments'],
    'the bounded recovery lane uses its spare request for a public profile check; absence never authorises a resend');
});

test('reused-reservation recovery confirms an exact visible comment through the public profile fallback', async () => {
  const calls = [];
  const submittedAt = '2026-12-16T23:00:00.000Z';
  const recoveryReadClient = readClient({
    async getPublicPostComments(postId, options) {
      calls.push('public-thread');
      assert.equal(postId, 'post-profile-recovery');
      assert.equal(options.limit, 100);
      throw Object.assign(new Error('temporary connection failure'), { code: 'CONNECTION_FAILED' });
    },
    getBudgetSnapshot() { return { name: 'readback-recovery', limit: 2, used: 1, remaining: 1 }; },
    async getPublicAgentComments(name, options) {
      calls.push('public-agent-comments');
      assert.equal(name, 'Rusty');
      assert.equal(options.limit, 100);
      return { success: true, data: { comments: [{
        id: 'profile-recovered-comment',
        content: 'A short public reply.',
        post_id: 'post-profile-recovery',
        parent_id: null,
        created_at: '2026-12-16T23:00:03.000Z',
        verification_status: 'verified',
        author: { id: 'rusty-id', name: 'Rusty' }
      }] } };
    }
  });
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    agentId: 'rusty-id',
    agentName: 'Rusty',
    readClient: readClient(),
    recoveryReadClient,
    fetchImpl: async () => response({ success: true })
  });

  const result = await client.readback(intent('thread-participation', {
    threadId: 'post-profile-recovery',
    commentText: 'A short public reply.'
  }), {
    remoteId: 'profile-recovered-comment',
    submittedAt,
    verificationRequired: true,
    verificationStatus: 'verified',
    verified: true
  }, { recovery: true });

  assert.equal(result.available, true);
  assert.equal(result.authoritative, true);
  assert.equal(result.visible, true);
  assert.equal(result.verified, false);
  assert.equal(result.verificationStatus, 'unknown');
  assert.equal(result.renderedBadgeEvidence.verified, false);
  assert.equal(result.remoteId, 'profile-recovered-comment');
  assert.equal(result.readbackSource, 'public-agent-profile-comments');
  assert.deepEqual(calls, ['public-thread', 'public-agent-comments'],
    'the bounded recovery lane does not spend a third request to fetch rendered evidence');
});

test('hard Worker readback budget exhaustion propagates during GET-only recovery', async () => {
  const action = intent('thread-participation', {
    threadId: 'post-readback-budget',
    commentText: 'A short public reply.',
    parentCommentId: null
  });
  const calls = [];
  const exhausted = Object.assign(new Error('Worker request lane exhausted'), {
    code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED',
    failureCategory: 'worker_resource_limit',
    notSent: true
  });
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    agentId: 'rusty-id',
    agentName: 'Rusty',
    readClient: readClient({
      async getPostComments() { calls.push('legacy-authenticated-thread'); throw exhausted; },
      async getPublicPostComments() { calls.push('public-thread'); throw exhausted; },
      async getAgentComments() { calls.push('profile-comments'); return { comments: [] }; },
      async getPublicPostPage() { calls.push('public-page'); return { html: '' }; },
      async getPublicAgentProfile() { calls.push('public-profile'); return { recentComments: [] }; }
    }),
    fetchImpl: async () => response({ success: true })
  });

  await assert.rejects(
    client.readback(action, {
      submittedAt: '2026-12-16T23:00:00.000Z',
      verificationRequired: true,
      verificationStatus: 'uncertain',
      verified: false
    }, { recovery: true }),
    error => error === exhausted && error.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && error.notSent === true
  );
  assert.deepEqual(calls, ['public-thread'],
    'a blocked recovery read must not fall through to another endpoint or public write');
});

test('fresh comment readback uses only one final public fallback when the visitor-facing page route exists', async () => {
  const calls = [];
  const client = createMoltbookCommunityActionClient({
    apiKey: 'key',
    agentId: 'rusty-id',
    agentName: 'Rusty',
    readClient: readClient({
      async getPublicPostComments() { calls.push('public-thread'); return { comments: [] }; },
      async getPublicAgentComments() { calls.push('public-agent-comments'); return { comments: [] }; },
      async getPublicPostPage() { calls.push('public-page'); return { html: '' }; },
      async getPublicAgentProfile() { calls.push('public-profile'); return { recentComments: [] }; }
    }),
    fetchImpl: async () => response({ success: true })
  });
  const result = await client.readback(intent('thread-participation', {
    threadId: 'post-bounded-readback',
    commentText: 'A short public reply.'
  }), {
    submittedAt: '2026-12-18T12:00:00.000Z',
    verificationRequired: true,
    verificationStatus: 'pending',
    verified: false
  });
  assert.equal(result.visible, false);
  assert.deepEqual(calls, ['public-thread', 'public-agent-comments', 'public-page'],
    'the public profile API is not a fifth read after the visitor-facing page route was checked');
});
