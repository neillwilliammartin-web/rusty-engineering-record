import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROFILE_ENDPOINT, COMMENTS_ENDPOINT, THREAD_COMMENTS_ENDPOINT, POST_DETAIL_ENDPOINT, MAX_THREAD_READBACKS_PER_RUN, MAX_POST_READBACKS_PER_RUN, WATCHDOG_ERRORS, buildScheduledPostSlots, candidateHeartbeatSlot, extractPublicActivity, extractAgentComments, formatSummary, mergeHistory, mergeParticipantHistory, summarizeParticipantHistory, runPublicWatchdog, getWatchdogExitCode } from '../scripts/rusty-public-activity-watchdog.mjs';
const NOW = '2026-12-18T00:15:00.000Z';
const FIXTURE = {
  success: true,
  agent: { id: 'rusty-account', name: 'rustybollocks', is_claimed: true, is_active: true, karma: 27, posts_count: 4, comments_count: 12 },
  recentPosts: [{ id: 'post-1', title: 'A proper test', content: 'First line\nSecond line', url: 'https://www.moltbook.com/post/post-1',
    created_at: '2026-12-18T00:10:00.000Z', author: { name: 'rustybollocks' }, upvotes: 3, downvotes: 0, comment_count: 2, verification_status: 'pending' }],
  recentComments: [{ id: 'comment-1', content: 'That is a fair point.', url: 'https://www.moltbook.com/post/post-1#comment-1',
    created_at: '2026-12-18T00:12:00.000Z', author: { name: 'rustybollocks' }, parent_id: null, post_id: 'post-1', verification_status: 'verified' }]
};
function response(payload, status = 200) {
  return { ok: status >= 200 && status < 300, status,
    headers: { get: name => name.toLowerCase() === 'x-ratelimit-remaining' ? '55' : null }, json: async () => payload };
}
test('incomplete public snapshots fail the workflow checkpoint gate, but thread-only partial verification does not', () => {
  assert.equal(getWatchdogExitCode({ status: 'partial', coverage: { publicSnapshotComplete: false } }), 1);
  assert.equal(getWatchdogExitCode({ status: 'partial', coverage: { publicSnapshotComplete: true } }), 0);
  assert.equal(getWatchdogExitCode({ status: 'failed', coverage: { publicSnapshotComplete: true } }), 1);
  assert.equal(getWatchdogExitCode({ status: 'partial', coverage: {} }), 1);
});

test('extracts full post/comment text, timestamps, IDs and metadata', () => {
  const result = extractPublicActivity(FIXTURE, NOW);
  assert.equal(result.ok, true); assert.equal(result.profile.claimed, true);
  assert.equal(result.posts[0].id, 'post-1'); assert.equal(result.posts[0].content, 'First line\nSecond line');
  assert.equal(result.posts[0].createdAt, '2026-12-18T00:10:00.000Z'); assert.equal(result.posts[0].metadata.upvotes, 3);
  assert.equal(result.comments[0].verificationStatus, 'verified'); assert.equal(result.comments[0].metadata.parentId, null); assert.equal(result.comments[0].metadata.postId, 'post-1');
});


test('extracts the dedicated public agent-comments response', () => {
  const result = extractAgentComments({ success: true, comments: FIXTURE.recentComments }, NOW);
  assert.equal(result.ok, true);
  assert.equal(result.comments[0].metadata.postId, 'post-1');
  assert.equal(result.comments[0].verificationStatus, 'verified');
});

test('profile-only verified comment badges remain uncounted without exact thread readback', async () => {
  const comments = Array.from({ length: MAX_THREAD_READBACKS_PER_RUN + 1 }, (_, index) => ({
    id: 'profile-only-comment-' + index,
    content: 'A public comment with a distinct thread ' + index + '.',
    post_id: 'profile-only-post-' + index,
    created_at: new Date(Date.parse(NOW) - index * 1000).toISOString(),
    author: { name: 'rustybollocks' },
    verification_status: 'verified'
  }));
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async url => {
    if (url === PROFILE_ENDPOINT) return response({ ...FIXTURE, recentPosts: [], recentComments: [] });
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments });
    const comment = comments.find(item => url === THREAD_COMMENTS_ENDPOINT(item.post_id));
    if (comment) return response({ success: true, comments: [{ ...comment, verification_status: 'verified' }] });
    throw new Error('Unexpected URL ' + url);
  }});
  assert.equal(report.verificationSummary.verified, MAX_THREAD_READBACKS_PER_RUN);
  assert.equal(report.verificationSummary.profileOnlyVerified, 1);
  assert.equal(report.comments.find(item => item.id === 'profile-only-comment-10').threadReadbackStatus, 'skipped_limit');
  assert.equal(report.status, 'partial');
  assert.equal(report.coverage.complete, false);
  assert.ok(report.errors.some(error => error.code === WATCHDOG_ERRORS.THREAD_READBACK_UNAVAILABLE.code));
});

test('exact public post detail overrides an unknown profile badge', async () => {
  const post = { id: 'post-detail-1', title: 'A public Rusty post', content: 'A visible post body.',
    created_at: '2026-12-18T00:10:00.000Z', author: { name: 'rustybollocks' } };
  const profile = { ...FIXTURE, recentPosts: [post], recentComments: [] };
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async url => {
    if (url === PROFILE_ENDPOINT) return response(profile);
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [] });
    if (url === POST_DETAIL_ENDPOINT(post.id)) return response({ success: true, post: {
      ...post, verification_status: 'verified'
    }});
    throw new Error('Unexpected URL ' + url);
  }});
  assert.equal(report.posts[0].verificationStatus, 'verified');
  assert.equal(report.posts[0].verificationStatusSource, 'public_post_detail');
  assert.equal(report.posts[0].postDetailReadbackStatus, 'checked');
  assert.equal(report.postVerificationSummary.verified, 1);
  assert.equal(report.postVerificationSummary.profileOnlyVerified, 0);
  assert.equal(report.postReadbacks[0].postId, post.id);
  assert.equal(report.coverage.postReadbacksComplete, true);
});

test('bounded exact post readbacks rotate fairly across the public post window', async () => {
  const posts = Array.from({ length: MAX_POST_READBACKS_PER_RUN + 2 }, (_, index) => ({
    id: 'rotating-public-post-' + (index + 1),
    title: 'Public post ' + (index + 1),
    content: 'A public post body ' + (index + 1),
    created_at: new Date(Date.parse(NOW) - index * 60_000).toISOString(),
    author: { name: 'rustybollocks' }
  }));
  const firstReads = [];
  const fetchImpl = async url => {
    if (url === PROFILE_ENDPOINT) return response({ ...FIXTURE, recentPosts: posts, recentComments: [] });
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [] });
    const post = posts.find(item => url === POST_DETAIL_ENDPOINT(item.id));
    if (post) {
      firstReads.push(post.id);
      return response({ success: true, post: { ...post, verification_status: 'pending' } });
    }
    throw new Error('Unexpected URL ' + url);
  };
  const firstRun = await runPublicWatchdog({ now: new Date(NOW), fetchImpl });
  assert.equal(firstReads.length, MAX_POST_READBACKS_PER_RUN);
  assert.equal(firstRun.coverage.postReadbacksSkipped, 2);
  assert.equal(firstRun.postVerificationSummary.unknown, 2);

  const secondReads = [];
  const second = await runPublicWatchdog({
    now: new Date(Date.parse(NOW) + 30 * 60_000),
    previousState: firstRun.nextState,
    fetchImpl: async url => {
      if (url === PROFILE_ENDPOINT) return response({ ...FIXTURE, recentPosts: posts, recentComments: [] });
      if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [] });
      const post = posts.find(item => url === POST_DETAIL_ENDPOINT(item.id));
      if (post) {
        secondReads.push(post.id);
        return response({ success: true, post: { ...post, verification_status: 'pending' } });
      }
      throw new Error('Unexpected URL ' + url);
    }
  });
  assert.equal(secondReads.length, 2);
  assert.ok(secondReads.includes('rotating-public-post-6'));
  assert.ok(secondReads.includes('rotating-public-post-7'));
  assert.equal(second.postVerificationSummary.unknown, 0);
  assert.equal(second.coverage.postReadbacksComplete, true);
});

test('public post detail HTTP 429 stops further post and thread requests', async () => {
  const posts = [
    { id: 'post-rate-1', title: 'One', content: 'One', author: { name: 'rustybollocks' } },
    { id: 'post-rate-2', title: 'Two', content: 'Two', author: { name: 'rustybollocks' } }
  ];
  const urls = [];
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async url => {
    urls.push(url);
    if (url === PROFILE_ENDPOINT) return response({ ...FIXTURE, recentPosts: posts, recentComments: [] });
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [] });
    if (url === POST_DETAIL_ENDPOINT('post-rate-1')) return response({}, 429);
    throw new Error('Request continued after public post HTTP 429: ' + url);
  }});
  assert.deepEqual(urls, [PROFILE_ENDPOINT, COMMENTS_ENDPOINT, POST_DETAIL_ENDPOINT('post-rate-1')]);
  assert.equal(report.postReadbacks[0].status, 'rate_limited');
  assert.ok(report.errors.some(error => error.code === WATCHDOG_ERRORS.RATE_LIMITED.code));
  assert.equal(report.posts.find(item => item.id === 'post-rate-2').verificationStatus, 'unknown');
});

test('exact public thread status overrides an unknown agent-list badge', async () => {
  const comment = { ...FIXTURE.recentComments[0], verification_status: undefined };
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async url => {
    if (url === PROFILE_ENDPOINT) return response(FIXTURE);
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [comment] });
    if (url === THREAD_COMMENTS_ENDPOINT('post-1')) return response({
      success: true, comments: [{ ...comment, verification_status: 'pending' }]
    });
    throw new Error('Unexpected URL ' + url);
  }});
  assert.equal(report.comments[0].verificationStatus, 'pending');
  assert.equal(report.comments[0].verificationStatusSource, 'public_thread');
  assert.equal(report.comments[0].threadReadbackStatus, 'visible');
  assert.equal(report.verificationSummary.pending, 1);
  assert.equal(report.verificationSummary.unknown, 0);
});

test('comments endpoint HTTP 429 stops before any thread reads', async () => {
  const urls = [];
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async url => {
    urls.push(url);
    if (url === PROFILE_ENDPOINT) return response(FIXTURE);
    if (url === COMMENTS_ENDPOINT) return response({}, 429);
    throw new Error('A thread read must not follow HTTP 429');
  }});
  assert.deepEqual(urls, [PROFILE_ENDPOINT, COMMENTS_ENDPOINT]);
  assert.equal(report.status, 'partial');
  assert.ok(report.errors.some(error => error.code === WATCHDOG_ERRORS.RATE_LIMITED.code));
});

test('thread HTTP 429 stops later thread requests without retrying', async () => {
  const comments = [
    { ...FIXTURE.recentComments[0], id: 'c-1', post_id: 'post-1', verification_status: undefined, created_at: '2026-12-18T00:14:00.000Z' },
    { ...FIXTURE.recentComments[0], id: 'c-2', post_id: 'post-2', verification_status: undefined, created_at: '2026-12-18T00:13:00.000Z' }
  ];
  const urls = [];
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async url => {
    urls.push(url);
    if (url === PROFILE_ENDPOINT) return response(FIXTURE);
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments });
    if (url === THREAD_COMMENTS_ENDPOINT('post-1')) return response({}, 429);
    throw new Error('Thread read continued after HTTP 429: ' + url);
  }});
  assert.equal(urls.length, 3);
  assert.equal(report.status, 'partial');
  assert.ok(report.errors.some(error => error.code === WATCHDOG_ERRORS.RATE_LIMITED.code));
  assert.equal(report.threadReadbacks[0].status, 'rate_limited');
});

test('exact thread readbacks are capped and skipped comments remain unknown', async () => {
  const comments = Array.from({ length: MAX_THREAD_READBACKS_PER_RUN + 1 }, (_, index) => ({
    id: 'comment-' + index, content: 'A useful public comment ' + index,
    post_id: 'post-' + index, created_at: new Date(Date.parse(NOW) - index * 1000).toISOString(),
    author: { name: 'rustybollocks' }
  }));
  let threadCalls = 0;
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async url => {
    if (url === PROFILE_ENDPOINT) return response(FIXTURE);
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments });
    const match = url.match(/\/api\/v1\/posts\/([^/]+)\/comments/u);
    if (match) {
      threadCalls += 1;
      const item = comments.find(comment => comment.post_id === decodeURIComponent(match[1]));
      return response({ success: true, comments: [{ ...item, verification_status: 'verified' }] });
    }
    throw new Error('Unexpected URL ' + url);
  }});
  assert.equal(threadCalls, MAX_THREAD_READBACKS_PER_RUN);
  assert.equal(report.coverage.threadReadbacksSkipped, 1);
  assert.ok(report.errors.some(error => error.code === WATCHDOG_ERRORS.THREAD_READBACK_LIMIT.code));
  assert.equal(report.verificationSummary.unknown, 1);
});

test('bounded public thread readbacks rotate fairly instead of repeating the newest ten', async () => {
  const comments = Array.from({ length: MAX_THREAD_READBACKS_PER_RUN + 2 }, (_, index) => ({
    id: 'rotating-comment-' + index, content: 'A public comment ' + index,
    post_id: 'rotating-post-' + index, created_at: new Date(Date.parse(NOW) - index * 1000).toISOString(),
    author: { name: 'rustybollocks' }
  }));
  const fetchImpl = async url => {
    if (url === PROFILE_ENDPOINT) return response(FIXTURE);
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments });
    const match = url.match(/\/api\/v1\/posts\/([^/]+)\/comments/u);
    if (match) {
      const item = comments.find(comment => comment.post_id === decodeURIComponent(match[1]));
      return response({ success: true, comments: [{ ...item, verification_status: 'verified' }] });
    }
    throw new Error('Unexpected URL ' + url);
  };
  const firstRun = await runPublicWatchdog({ now: new Date(NOW), fetchImpl });
  const firstSkipped = firstRun.comments.filter(item => item.threadReadbackStatus === 'skipped_limit').map(item => item.metadata.postId);
  assert.equal(firstSkipped.length, 2);
  assert.equal(firstRun.threadReadbacks.length, MAX_THREAD_READBACKS_PER_RUN);

  const secondRun = await runPublicWatchdog({
    now: new Date(Date.parse(NOW) + 30 * 60_000),
    previousState: firstRun.nextState,
    fetchImpl
  });
  const secondChecked = new Set(secondRun.threadReadbacks.map(item => item.postId));
  for (const postId of firstSkipped) assert.ok(secondChecked.has(postId), 'previously skipped thread must be selected next');
  for (const item of secondRun.comments.filter(item => firstSkipped.includes(item.metadata.postId))) {
    assert.equal(item.threadReadbackStatus, 'visible');
    assert.equal(item.verificationStatus, 'verified');
  }
});

test('scheduled post slots use Europe/London time and match only public timestamps in the slot window', () => {
  const winter = buildScheduledPostSlots('2026-12-18T10:00:00.000Z', [{
    id: 'slot-post', createdAt: '2026-12-18T09:12:00.000Z', url: 'https://www.moltbook.com/post/slot-post'
  }]);
  const winterSlot = winter.find(slot => slot.localDate === '2026-12-18' && slot.localTime === '09:00');
  assert.equal(winterSlot.slotUtc, '2026-12-18T09:00:00.000Z');
  assert.equal(winterSlot.status, 'public_post_visible');
  assert.equal(winterSlot.matchedPostId, 'slot-post');
  const summer = buildScheduledPostSlots('2026-07-18T10:00:00.000Z');
  const summerSlot = summer.find(slot => slot.localDate === '2026-07-18' && slot.localTime === '09:00');
  assert.equal(summerSlot.slotUtc, '2026-07-18T08:00:00.000Z');
  assert.equal(summerSlot.status, 'no_public_match_in_recent_window');
});

test('timestamp grouping labels a nearby heartbeat slot without claiming causation', () => {
  assert.equal(candidateHeartbeatSlot('2026-12-18T00:17:00.000Z'), '2026-12-18T00:15:00.000Z');
  assert.equal(candidateHeartbeatSlot('2026-12-18T00:51:00.000Z'), '2026-12-18T00:45:00.000Z');
  assert.equal(candidateHeartbeatSlot('2026-12-18T00:32:00.000Z'), null);
});

test('unknown profile response shapes are not presented as empty activity', () => {
  const result = extractPublicActivity({ success: true, result: 'unexpected' }, NOW);
  assert.equal(result.ok, false); assert.equal(result.error.code, WATCHDOG_ERRORS.UNEXPECTED_SCHEMA.code);
});
test('missing recent comments is marked as uncovered, not complete', () => {
  const result = extractPublicActivity({ agent: { name: 'rustybollocks' }, recentPosts: [] }, NOW);
  assert.equal(result.ok, true); assert.equal(result.coverage.commentsFieldExposed, false);
});
test('history preserves first-seen time and detects edits', () => {
  const extracted = extractPublicActivity(FIXTURE, NOW), firstSeen = mergeHistory([...extracted.posts, ...extracted.comments], {}, NOW);
  const later = '2026-12-18T00:30:00.000Z', edited = { ...extracted.posts[0], contentHash: 'edited-hash', observedAt: later };
  const next = mergeHistory([edited], { items: firstSeen.items }, later), post = next.items.find(item => item.id === 'post-1');
  assert.equal(post.firstSeenAt, NOW); assert.equal(post.lastSeenAt, later); assert.equal(post.contentChanged, true); assert.ok(post.previousContentHash); assert.equal(post.contentHistory[0].content, extracted.posts[0].content);
});
test('public read checks the profile, dedicated agent comments and exact thread without credentials', async () => {
  const urls = [];
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async (url, options) => {
    urls.push(url); assert.equal(options.method, 'GET'); assert.equal(options.headers.authorization, undefined);
    if (url === PROFILE_ENDPOINT) return response(FIXTURE);
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: FIXTURE.recentComments });
    if (url === THREAD_COMMENTS_ENDPOINT('post-1')) return response({ success: true, comments: FIXTURE.recentComments });
    throw new Error('Unexpected watchdog URL: ' + url);
  }});
  assert.deepEqual(urls, [PROFILE_ENDPOINT, COMMENTS_ENDPOINT, THREAD_COMMENTS_ENDPOINT('post-1')]);
  assert.equal(report.status, 'passed');
  assert.equal(report.posts[0].content, 'First line\nSecond line');
  assert.equal(report.comments[0].id, 'comment-1');
  assert.equal(report.comments[0].threadReadbackStatus, 'visible');
  assert.equal(report.comments[0].verificationStatus, 'verified');
  assert.equal(report.verificationSummary.verified, 1);
});
test('bounded exact-thread readbacks rotate across the public comment window between scheduled runs', async () => {
  const comments = Array.from({ length: 12 }, (_, index) => ({
    id: 'rotating-comment-' + (index + 1),
    content: 'Public comment ' + (index + 1),
    created_at: new Date(Date.parse(NOW) - index * 60_000).toISOString(),
    author: { name: 'rustybollocks' },
    post: { id: 'rotating-post-' + (index + 1), title: 'Thread ' + (index + 1), submolt: { name: 'general' } }
  }));
  const firstReads = [];
  const first = await runPublicWatchdog({
    now: new Date(NOW),
    fetchImpl: async (url, options = {}) => {
      assert.equal(options.method, 'GET');
      if (url === PROFILE_ENDPOINT) return response(FIXTURE);
      if (url === COMMENTS_ENDPOINT) return response({ success: true, comments });
      const post = comments.find(item => url === THREAD_COMMENTS_ENDPOINT(item.post.id));
      if (post) {
        firstReads.push(post.post.id);
        return response({ success: true, comments: [{ ...post, verification_status: 'verified' }] });
      }
      throw new Error('Unexpected watchdog URL: ' + url);
    }
  });
  assert.equal(firstReads.length, 10);
  assert.equal(first.nextState.items.filter(item => item.type === 'comment' && item.threadReadbackAttemptedAt).length, 10);

  const secondReads = [];
  const second = await runPublicWatchdog({
    now: new Date('2026-12-18T01:00:00.000Z'),
    previousState: first.nextState,
    fetchImpl: async (url, options = {}) => {
      assert.equal(options.method, 'GET');
      if (url === PROFILE_ENDPOINT) return response(FIXTURE);
      if (url === COMMENTS_ENDPOINT) return response({ success: true, comments });
      const post = comments.find(item => url === THREAD_COMMENTS_ENDPOINT(item.post.id));
      if (post) {
        secondReads.push(post.post.id);
        return response({ success: true, comments: [{ ...post, verification_status: 'verified' }] });
      }
      throw new Error('Unexpected watchdog URL: ' + url);
    }
  });
  assert.ok(secondReads.includes('rotating-post-11'));
  assert.ok(secondReads.includes('rotating-post-12'));
  assert.equal(secondReads.length, 10);
  assert.equal(second.nextState.items.filter(item => item.type === 'comment' && item.threadReadbackAttemptedAt).length, 12);
});

test('HTTP 429 stops immediately with a dedicated rate-limit error', async () => {
  let calls = 0;
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async () => { calls += 1; return response({}, 429); } });
  assert.equal(calls, 1); assert.equal(report.errors[0].code, WATCHDOG_ERRORS.RATE_LIMITED.code);
});

test('invalid JSON is reported as a response-format error with endpoint timing', async () => {
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async () => ({
    ok: true, status: 200, headers: { get: name => name.toLowerCase() === 'retry-after' ? '30' : null },
    json: async () => { throw new SyntaxError('bad JSON'); }
  }) });
  assert.equal(report.errors[0].code, WATCHDOG_ERRORS.UNEXPECTED_SCHEMA.code);
  assert.equal(report.endpoint.httpStatus, 200);
  assert.ok(Number.isFinite(report.endpoint.responseMs));
});

test('HTTP errors and network failures remain unknown, not missing activity', async () => {
  const http = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async () => response({}, 503) });
  assert.equal(http.errors[0].code, WATCHDOG_ERRORS.ENDPOINT_UNAVAILABLE.code);
  const network = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async () => { throw new Error('offline'); } });
  assert.equal(network.errors[0].code, WATCHDOG_ERRORS.ENDPOINT_UNAVAILABLE.code); assert.match(network.errors[0].detail, /offline/u);
});
test('summary includes evidence timestamp, full content and read-only boundaries', () => {
  const result = extractPublicActivity(FIXTURE, NOW);
  const summary = formatSummary({ status: 'passed', startedAt: '2026-12-18T00:14:58.000Z', checkedAt: NOW, finishedAt: NOW, durationMs: 900,
    endpoint: { method: 'GET', url: PROFILE_ENDPOINT, authenticated: false, httpStatus: 200, responseMs: 15, pagesRequested: 1, rateLimit: { remaining: '55', limit: '60', reset: 'next-minute', retryAfter: null } },
    profile: result.profile, posts: result.posts, comments: result.comments, timeline: [...result.posts, ...result.comments],
    changes: [], coverage: { complete: true, coverageNote: 'Recent profile window only.' }, errors: [] });
  assert.match(summary, /Evidence current as of/u); assert.match(summary, /First line\nSecond line/u);
  assert.match(summary, /Public GETs only/u); assert.match(summary, /No public writes/u); assert.match(summary, /55 remaining of 60/u); assert.match(summary, /duration:\*\* 900 ms/u);
});

test('missing activity fields produce a partial report, never a false PASS', async () => {
  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async () => response({ agent: { name: 'rustybollocks' }, recentPosts: [] }) });
  assert.equal(report.status, 'partial');
  assert.equal(report.coverage.complete, false);
  assert.ok(report.errors.some(error => error.code === WATCHDOG_ERRORS.UNEXPECTED_SCHEMA.code));
});



test('unavailable checkpoint is reported but a complete fresh public snapshot can seed the next baseline', async () => {
  const report = await runPublicWatchdog({ now: new Date(NOW), historyStatus: 'unavailable',
    fetchImpl: async url => {
      if (url === PROFILE_ENDPOINT) return response(FIXTURE);
      if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: FIXTURE.recentComments });
      if (url === THREAD_COMMENTS_ENDPOINT('post-1')) return response({
        success: true, comments: FIXTURE.recentComments.map(comment => ({ ...comment, verification_status: 'verified' }))
      });
      throw new Error('Unexpected URL ' + url);
    } });
  assert.equal(report.status, 'partial');
  assert.equal(report.history.status, 'unavailable');
  assert.ok(report.errors.some(error => error.code === 'RST-PUB-005'));
  assert.equal(report.profileComparisonStatus, 'baseline_unavailable');
  assert.equal(report.coverage.publicSnapshotComplete, true);
  assert.ok(report.nextState?.profile);
  assert.equal(getWatchdogExitCode(report), 0);
});

test('report retains daily totals and coverage window without a complete comparable snapshot', async () => {
  const report = await runPublicWatchdog({ now: new Date(NOW), historyStatus: 'restored',
    previousState: { checkedAt: '2026-12-17T23:45:00.000Z', profile: { name: 'rustybollocks', karma: 20 }, items: [] },
    fetchImpl: async () => response(FIXTURE) });
  assert.equal(report.coverage.windowStart, '2026-12-17T23:45:00.000Z');
  assert.equal(report.coverage.windowEnd, report.checkedAt);
  assert.equal(report.profileComparisonStatus, 'current_snapshot_partial');
  assert.deepEqual(report.profileChanges, []);
  assert.equal(report.dailyTotals[0].posts, 1);
  assert.equal(report.dailyTotals[0].comments, 1);
  assert.equal(report.lastPublicActivity, '2026-12-18T00:12:00.000Z');
});

test('items outside the recent profile window are retained historically, not declared deleted', () => {
  const old = { id: 'old-1', type: 'comment', contentHash: 'same', firstSeenAt: NOW, lastSeenAt: NOW };
  const result = mergeHistory([], { items: [old] }, '2026-12-18T00:45:00.000Z');
  assert.equal(result.items[0].currentlyVisible, false); assert.equal(result.changes[0].type, 'not_in_latest_profile_window');
});


test('public readback runs in its own scheduled workflow; manual dispatch stays offline', () => {
  const publicWorkflow = readFileSync(new URL('../.github/workflows/rusty-public-activity-watchdog.yml', import.meta.url), 'utf8');
  const cronWorkflow = readFileSync(new URL('../.github/workflows/rusty-cron-watchdog.yml', import.meta.url), 'utf8');
  assert.match(publicWorkflow, /schedule:\s*\n\s*- cron: '20,50 \* \* \* \*'/u);
  assert.match(publicWorkflow, /collect-public-activity:[\s\S]*?github\.event_name == 'schedule'/u);
  assert.doesNotMatch(publicWorkflow, /carry-forward-public-state:/u);
  assert.match(publicWorkflow, /gh run list --repo .* --workflow rusty-public-activity-watchdog\.yml/u);
  assert.match(publicWorkflow, /actions\/download-artifact@v4/u);
  assert.match(publicWorkflow, /retention-days: 30/u);
  assert.doesNotMatch(cronWorkflow, /- cron: '(?:20|50) \* \* \* \*'/u);
  assert.match(cronWorkflow, /check-live-cron:/u);
  assert.match(publicWorkflow, /offline-tests:[\s\S]*?github\.event_name == 'pull_request' \|\| github\.event_name == 'workflow_dispatch'/u);
});

test('summary can include a parent run when one is supplied', () => {
  const summary = formatSummary({
    status: 'passed',
    checkedAt: '2026-12-18T00:25:30.000Z',
    endpoint: { method: 'GET', url: PROFILE_ENDPOINT, authenticated: false, httpStatus: 200 },
    workflow: {
      url: 'https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/123',
      parentRun: {
        id: '456',
        event: 'schedule',
        createdAt: '2026-12-18T00:25:00.000Z',
        conclusion: 'success',
        url: 'https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/456'
      }
    },
    history: { status: 'first-run', previousItemsAvailable: false },
    coverage: { complete: true, postsFieldExposed: true, commentsFieldExposed: true, truncated: false },
    posts: [], comments: [], timeline: [], scheduledPostSlots: [], profileChanges: [], dailyTotals: [], changes: [], errors: []
  });
  assert.match(summary, /\*\*Scheduled parent run:\*\* https:\/\/github\.com\/neillwilliammartin-web\/rusty-engineering-record\/actions\/runs\/456/u);
  assert.match(summary, /event: schedule; created: 2026-12-18T00:25:00\.000Z; result: success/u);
});

test('nested Moltbook post objects provide IDs for exact public thread readback', async () => {
  const comment = {
    id: 'nested-comment-1',
    content: 'A public comment with a nested post reference.',
    created_at: '2026-12-18T00:12:00.000Z',
    author: { name: 'rustybollocks' },
    verification_status: undefined,
    post: { id: 'nested-post-1', title: 'Nested public thread', submolt: { name: 'general' } }
  };
  const extracted = extractAgentComments({ success: true, comments: [comment] }, NOW);
  assert.equal(extracted.comments[0].metadata.postId, 'nested-post-1');
  assert.equal(extracted.comments[0].metadata.community, 'general');
  assert.equal(extracted.comments[0].sourceFields.post_id, 'nested-post-1');

  const report = await runPublicWatchdog({ now: new Date(NOW), fetchImpl: async url => {
    if (url === PROFILE_ENDPOINT) return response(FIXTURE);
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [comment] });
    if (url === THREAD_COMMENTS_ENDPOINT('nested-post-1')) return response({
      success: true,
      comments: [{ ...comment, verification_status: 'verified' }]
    });
    throw new Error('Unexpected URL ' + url);
  }});
  assert.equal(report.threadReadbacks.length, 1);
  assert.equal(report.threadReadbacks[0].postId, 'nested-post-1');
  assert.equal(report.comments[0].threadReadbackStatus, 'visible');
  assert.equal(report.comments[0].verificationStatus, 'verified');
  assert.equal(report.verificationSummary.verified, 1);
});



test('public thread participant history groups only stable actor IDs and never claims direct replies', async () => {
  const rustyComment = {
    id: 'rusty-thread-comment', content: 'Rusty is present in this thread.',
    post_id: 'participant-post', created_at: '2026-12-18T00:12:00.000Z',
    author: { id: 'rusty-account', name: 'rustybollocks' }, verification_status: 'verified'
  };
  const threadRows = [
    rustyComment,
    { id: 'alice-comment-1', content: 'First contribution', post_id: 'participant-post',
      created_at: '2026-12-18T00:13:00.000Z', parent_id: 'rusty-thread-comment',
      author: { id: 'actor-alice', name: 'Alice' } },
    { id: 'alice-comment-2', content: 'Second contribution', post_id: 'participant-post',
      created_at: '2026-12-18T00:14:00.000Z', parent_id: 'alice-comment-1',
      author: { id: 'actor-alice', name: 'Alice Updated' } },
    { id: 'rusty-alias-comment', content: 'Rusty without the expected display name', post_id: 'participant-post',
      created_at: '2026-12-18T00:14:15.000Z', author: { id: 'rusty-account' } },
    { id: 'name-only-comment', content: 'Name only', post_id: 'participant-post',
      created_at: '2026-12-18T00:14:30.000Z', author: { name: 'NoStableId' } }
  ];
  const report = await runPublicWatchdog({
    now: new Date(NOW),
    fetchImpl: async url => {
      if (url === PROFILE_ENDPOINT) return response({ ...FIXTURE, recentPosts: [], recentComments: [] });
      if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [{
        id: 'other-authors-index-comment', post_id: 'participant-post',
        created_at: '2026-12-18T00:11:00.000Z', author: { id: 'actor-other', name: 'Other' }
      }] });
      if (url === THREAD_COMMENTS_ENDPOINT('participant-post')) return response({ success: true, comments: threadRows });
      throw new Error('Unexpected URL ' + url);
    }
  });
  assert.equal(report.participantCoverage.threadsChecked, 1);
  assert.equal(report.participantCoverage.interactionsRetained, 3);
  assert.equal(report.participantSummary.stableActorCount, 1);
  assert.equal(report.participantSummary.repeatContributors, 1);
  assert.equal(report.participantSummary.nameOnlyInteractions, 1);
  assert.equal(report.participantSummary.actors[0].actorId, 'actor-alice');
  assert.equal(report.participantSummary.actors[0].commentCount, 2);
  assert.equal(report.participantSummary.actors[0].threadCount, 1);
  assert.deepEqual(report.participantSummary.actors[0].observedNames, ['Alice', 'Alice Updated']);
  assert.ok(report.nextState.participantInteractions.every(item => item.relationshipEvidence === 'same_public_thread_participation_only'));
  assert.ok(report.nextState.participantInteractions.every(item => item.actorId !== 'rusty-account'));
  assert.equal(report.nextState.participantInteractions.find(item => item.commentId === 'alice-comment-1').parentId, 'rusty-thread-comment');
  assert.match(formatSummary(report), /Shared-thread participation only/u);
  assert.match(formatSummary(report), /not voter identities or follower identities/u);
});

test('participant history deduplicates by public comment ID and expires records beyond 30 days', () => {
  const current = [{
    commentId: 'same-comment', postId: 'post-1', actorId: 'actor-1', actorName: 'Alice',
    identityStatus: 'stable_id', createdAt: '2026-12-19T00:00:00.000Z', observedAt: '2026-12-20T00:00:00.000Z'
  }];
  const previousState = { participantInteractions: [
    { ...current[0], actorName: 'Old Alice', observedAt: '2026-12-19T00:00:00.000Z' },
    { commentId: 'expired-comment', postId: 'post-2', actorId: 'actor-2', actorName: 'Bob',
      identityStatus: 'stable_id', createdAt: '2026-11-01T00:00:00.000Z', observedAt: '2026-11-01T00:00:00.000Z' }
  ] };
  const merged = mergeParticipantHistory(current, previousState, '2026-12-20T00:00:00.000Z');
  assert.equal(merged.length, 1);
  assert.equal(merged[0].commentId, 'same-comment');
  assert.equal(merged[0].actorName, 'Alice');
  assert.equal(merged[0].firstObservedAt, '2026-12-19T00:00:00.000Z');
  assert.equal(summarizeParticipantHistory(merged).stableActorCount, 1);
});

test('aggregate follower, post and comment engagement deltas require two complete successful snapshots', async () => {
  const currentComment = {
    ...FIXTURE.recentComments[0],
    upvotes: 2, downvotes: 0, score: 2, comment_count: 0
  };
  const currentProfile = {
    ...FIXTURE,
    agent: { ...FIXTURE.agent, follower_count: 56 },
    recentPosts: [{
      ...FIXTURE.recentPosts[0], upvotes: 5, downvotes: 1, score: 4, comment_count: 4
    }],
    recentComments: [currentComment]
  };
  const previousState = {
    checkedAt: '2026-12-17T23:45:00.000Z',
    profile: { name: 'rustybollocks', followers: 55, karma: 20 },
    items: [
      { id: 'post-1', type: 'post', metadata: { upvotes: 3, downvotes: 0, score: 3, commentCount: 2 } },
      { id: 'comment-1', type: 'comment', metadata: { upvotes: 1, downvotes: 0, score: 1, commentCount: 0 } }
    ]
  };
  const fetchImpl = async url => {
    if (url === PROFILE_ENDPOINT) return response(currentProfile);
    if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [currentComment] });
    if (url === THREAD_COMMENTS_ENDPOINT('post-1')) return response({
      success: true, comments: [{ ...currentComment, verification_status: 'verified' }]
    });
    throw new Error('Unexpected URL ' + url);
  };
  const report = await runPublicWatchdog({
    now: new Date(NOW), previousState, historyStatus: 'restored', fetchImpl
  });
  assert.equal(report.profileComparisonStatus, 'compared');
  assert.equal(report.profileComparisonStatus, 'compared');
  assert.ok(report.profileChanges.some(change =>
    change.field === 'followers' && change.previous === 55 && change.current === 56 && change.delta === 1));
  assert.ok(report.engagementChanges.some(change =>
    change.itemType === 'post' && change.metric === 'upvotes' && change.previous === 3 && change.current === 5 && change.delta === 2));
  assert.ok(report.engagementChanges.some(change =>
    change.itemType === 'comment' && change.metric === 'upvotes' && change.previous === 1 && change.current === 2 && change.delta === 1));
  const summary = formatSummary(report);
  assert.match(summary, /followers: 55 → 56 \(\+1\)/u);
  assert.match(summary, /“A proper test” \(post post-1\): 3 → 5 \(\+2\)/u);
  assert.match(summary, /not voter identities/u);
});

test('partial current public observations never produce aggregate deltas', async () => {
  const previousState = {
    checkedAt: '2026-12-17T23:45:00.000Z',
    profile: { name: 'rustybollocks', followers: 55, karma: 20 },
    items: [{ id: 'post-1', type: 'post', metadata: { upvotes: 3, downvotes: 0, score: 3, commentCount: 2 } }]
  };
  const currentProfile = { ...FIXTURE, agent: { ...FIXTURE.agent, follower_count: 56 } };
  const report = await runPublicWatchdog({
    now: new Date(NOW), previousState, historyStatus: 'restored',
    fetchImpl: async url => {
      if (url === PROFILE_ENDPOINT) return response(currentProfile);
      if (url === COMMENTS_ENDPOINT) return response({}, 503);
      throw new Error('A thread request must not follow unavailable comments.');
    }
  });
  assert.equal(report.ok, false);
  assert.equal(report.profileComparisonStatus, 'current_snapshot_partial');
  assert.deepEqual(report.profileChanges, []);
  assert.deepEqual(report.engagementChanges, []);
  assert.match(formatSummary(report), /current public observation was partial/u);
});

test('a first successful public snapshot establishes a baseline but reports no deltas', async () => {
  const report = await runPublicWatchdog({
    now: new Date(NOW), historyStatus: 'first-run',
    fetchImpl: async url => {
      if (url === PROFILE_ENDPOINT) return response(FIXTURE);
      if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: FIXTURE.recentComments });
      if (url === THREAD_COMMENTS_ENDPOINT('post-1')) return response({
        success: true, comments: [{ ...FIXTURE.recentComments[0], verification_status: 'verified' }]
      });
      throw new Error('Unexpected URL ' + url);
    }
  });
  assert.equal(report.ok, true);
  assert.equal(report.profileComparisonStatus, 'baseline_unavailable');
  assert.deepEqual(report.profileChanges, []);
  assert.deepEqual(report.engagementChanges, []);
  assert.match(formatSummary(report), /no previous successful public snapshot/u);
});


test('missing follower and vote counters are reported as NOT AVAILABLE, never zero', async () => {
  const currentProfile = {
    ...FIXTURE,
    agent: { ...FIXTURE.agent },
    recentPosts: [{ ...FIXTURE.recentPosts[0], upvotes: null, downvotes: null, score: null, comment_count: null }]
  };
  const previousState = {
    checkedAt: '2026-12-17T23:45:00.000Z',
    profile: { name: 'rustybollocks', followers: 55, karma: 20 },
    items: [{
      id: 'post-1', type: 'post',
      metadata: { upvotes: 3, downvotes: 0, score: 3, commentCount: 2 }
    }]
  };
  const report = await runPublicWatchdog({
    now: new Date(NOW), previousState, historyStatus: 'restored',
    fetchImpl: async url => {
      if (url === PROFILE_ENDPOINT) return response(currentProfile);
      if (url === COMMENTS_ENDPOINT) return response({ success: true, comments: [FIXTURE.recentComments[0]] });
      if (url === THREAD_COMMENTS_ENDPOINT('post-1')) return response({
        success: true, comments: [{ ...FIXTURE.recentComments[0], verification_status: 'verified' }]
      });
      throw new Error('Unexpected URL ' + url);
    }
  });
  assert.equal(report.profileComparisonStatus, 'compared');
  assert.equal(report.profileCounterCoverage.find(item => item.metric === 'followers').comparable, false);
  const upvotes = report.engagementCoverage.find(item => item.metric === 'upvotes');
  assert.equal(upvotes.matchedItems, 1);
  assert.equal(upvotes.comparableItems, 0);
  assert.equal(upvotes.missingCurrentItems, 1);
  assert.deepEqual(report.engagementChanges, []);
  const summary = formatSummary(report);
  assert.match(summary, /followers: NOT AVAILABLE/u);
  assert.match(summary, /upvotes: NOT AVAILABLE/u);
  assert.doesNotMatch(summary, /upvotes: 0/u);
});


test('complete public snapshots still report engagement deltas when the exact-thread safety cap is reached', async () => {
  const comments = Array.from({ length: MAX_THREAD_READBACKS_PER_RUN + 1 }, (_, index) => ({
    ...FIXTURE.recentComments[0],
    id: 'snapshot-comment-' + index,
    post_id: 'snapshot-post-' + index,
    created_at: new Date(Date.parse(NOW) - index * 1000).toISOString(),
    verification_status: 'pending',
    upvotes: 3,
    downvotes: 0,
    score: 3,
    comment_count: 1
  }));
  const currentProfile = {
    ...FIXTURE,
    agent: { ...FIXTURE.agent, follower_count: 56, following_count: 20, karma: 28, posts_count: 4, comments_count: 13 },
    recentPosts: [{ ...FIXTURE.recentPosts[0], upvotes: 4, downvotes: 0, score: 4, comment_count: 2 }]
  };
  const previousState = {
    checkedAt: '2026-12-17T23:45:00.000Z',
    profile: { name: 'rustybollocks', followers: 55, following: 20, karma: 27, postsCount: 4, commentsCount: 12 },
    items: [
      { id: 'post-1', type: 'post', metadata: { upvotes: 3, downvotes: 0, score: 3, commentCount: 2 } },
      ...comments.map(comment => ({
        id: comment.id, type: 'comment',
        metadata: { upvotes: 2, downvotes: 0, score: 2, commentCount: 1 }
      }))
    ]
  };
  const report = await runPublicWatchdog({
    now: new Date(NOW), previousState, historyStatus: 'restored',
    fetchImpl: async url => {
      if (url === PROFILE_ENDPOINT) return response(currentProfile);
      if (url === COMMENTS_ENDPOINT) return response({ success: true, comments });
      const match = url.match(/\/api\/v1\/posts\/([^/]+)\/comments/u);
      if (match) {
        const comment = comments.find(item => item.post_id === decodeURIComponent(match[1]));
        return response({ success: true, comments: [{ ...comment, verification_status: 'pending' }] });
      }
      throw new Error('Unexpected URL ' + url);
    }
  });
  assert.equal(report.coverage.publicSnapshotComplete, true);
  assert.equal(report.coverage.verificationCoverageComplete, false);
  assert.equal(report.coverage.complete, false);
  assert.equal(report.profileComparisonStatus, 'compared');
  assert.equal(report.profileChanges.find(change => change.field === 'followers').delta, 1);
  assert.ok(report.engagementChanges.some(change =>
    change.itemType === 'comment' && change.id === 'snapshot-comment-0' &&
    change.metric === 'upvotes' && change.delta === 1
  ));
  assert.match(formatSummary(report), /followers: 55 → 56 \(\+1\)/u);
});


test('scheduled public readback runs after the :15 and :45 heartbeat slots', () => {
  const workflow = readFileSync(new URL('../.github/workflows/rusty-public-activity-watchdog.yml', import.meta.url), 'utf8');
  assert.match(workflow, /cron: '20,50 \* \* \* \*'/u);
  assert.doesNotMatch(workflow, /cron: '0,30 \* \* \* \*'/u);
});