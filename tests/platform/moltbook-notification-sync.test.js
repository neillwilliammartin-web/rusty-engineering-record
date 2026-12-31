import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookNotificationSynchronizer } from '../../src/platform/moltbook-notification-sync.js';
import { inspectNotificationReplyQueue, classifyNotificationInboxPage, commitNotificationInboxPageWorkUnit, commitNotificationPostCommentPageWorkUnit, persistNotificationCommentWorkUnit, persistNotificationInboxItemWorkUnit, processNotificationCommentWorkUnit, readNotificationInboxPageWorkUnit, readNotificationPostWorkUnit, selectNotificationCommentWorkUnit, selectNotificationPostCommentWorkUnit, planNotificationPostQueueWorkUnit, selectNotificationPostWorkUnit } from '../../src/platform/moltbook-notification-sync.js';
import { createJob } from '../../src/domain/jobs.js';

test('notification reply queue snapshot counts active jobs and excludes held/readback-only work', () => {
  const make = (id, state, reason = null) => ({
    id: 'notification-' + id,
    replyJobId: id,
    linkedReplyJob: {
      id, kind: 'notification-reply', state, reason,
      payload: { notificationId: 'notification-' + id }
    }
  });
  const records = [
    make('queued', 'queued'),
    make('deferred', 'deferred'),
    make('running', 'running'),
    make('held', 'held'),
    make('readback-only', 'deferred', 'public-readback-not-confirmed'),
    make('completed', 'completed'),
    make('failed', 'failed')
  ];
  assert.deepEqual(inspectNotificationReplyQueue(records, { joined: true }), {
    available: true, pending: 2, outstanding: 3, held: 1
  });
  assert.equal(inspectNotificationReplyQueue(records).available, false,
    'an unproven non-joined notification list must not authorise drafting');
  assert.equal(inspectNotificationReplyQueue(records, { joined: false }).available, false);
  assert.equal(inspectNotificationReplyQueue([
    { id: 'orphan-notification', replyJobId: 'orphan', linkedReplyJob: null }
  ], { joined: true }).available, false, 'an unresolved saved job pointer must fail closed');
  assert.equal(inspectNotificationReplyQueue([
    { id: 'malformed-notification', replyJobId: '', linkedReplyJob: null }
  ], { joined: true }).available, false, 'a malformed empty job pointer must fail closed');
  assert.equal(inspectNotificationReplyQueue([
    { id: 'missing-join-notification', replyJobId: null }
  ], { joined: true }).available, false, 'a missing joined-job field must fail closed');
  assert.equal(inspectNotificationReplyQueue([
    { id: 'mismatched-notification', replyJobId: 'mismatched', linkedReplyJob: {
      id: 'mismatched', kind: 'notification-reply', state: 'queued',
      payload: { notificationId: 'another-notification' }
    } }
  ], { joined: true }).available, false, 'a mismatched notification/job join must fail closed');
  assert.equal(inspectNotificationReplyQueue(records, { joined: true, readFailed: true }).available, false);
  assert.equal(inspectNotificationReplyQueue(Array(500).fill({ id: 'truncated', replyJobId: null, linkedReplyJob: null }), { joined: true }).available, false,
    'a possibly truncated pending-notification snapshot must not authorise new drafting');
});

test('notification post queue prioritises home activity and interleaves durable retries', () => {
  const result = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T22:45:00.000Z',
    limit: 6,
    lastPostId: null,
    homeActivityRows: [{
      postId: 'post-home', newNotificationCount: 2, latestAt: '2026-12-21T22:40:00.000Z'
    }],
    pendingNotifications: [
      { postId: 'post-old', commentId: 'comment-old', eventType: 'comment_reply', receivedAt: '2026-12-21T22:40:00.000Z' },
      { postId: 'post-new', commentId: 'comment-new', eventType: 'comment_reply', receivedAt: '2026-12-21T22:41:00.000Z' }
    ],
    retryStates: [{ postId: 'post-retry', cursor: 'cursor-2', processedCommentIds: ['comment-done'], retry: true }],
    currentPagePostIds: ['post-old', 'post-new']
  });
  assert.deepEqual(result.posts.map(item => item.postId), ['post-home', 'post-old', 'post-new', 'post-retry']);
  assert.equal(result.posts[0].homeReportedCount, 2);
  assert.equal(result.posts[0].isPrioritizedRetry, false,
    'home activity is priority forward-scan work, not a retry that can pin the cursor');
  assert.equal(result.posts[1].isPrioritizedRetry, false);
  assert.equal(result.posts[2].isPrioritizedRetry, false);
  assert.equal(result.posts[3].isPrioritizedRetry, true);
  assert.deepEqual(result.posts[2].postNotifiedCommentIds, ['comment-new']);
  assert.equal(result.posts[3].pageCursor, 'cursor-2');
  assert.deepEqual(result.posts[3].processedCommentIds, ['comment-done']);
  assert.equal(result.hasMore, false);
  assert.equal(result.nextScanCursor, 'post-new',
    'the forward scan cursor must advance through completed home/current-page work but not durable retries');
});

test('current inbox page excludes posts already passed by the scan cursor but retains explicit retries', () => {
  const result = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T23:15:00.000Z',
    lastPostId: 'post-completed',
    lastPostPageCursor: null,
    lastPostPagePostIds: ['post-completed', 'post-pending', 'post-retry'],
    limit: 3,
    pendingNotifications: [
      { postId: 'post-pending', commentId: 'comment-next', receivedAt: '2026-12-21T22:41:00.000Z' }
    ],
    retryStates: [
      { postId: 'post-retry', cursor: 'cursor-next', processedCommentIds: ['comment-before'], retry: true }
    ],
    currentPagePostIds: ['post-completed', 'post-pending', 'post-retry']
  });
  assert.ok(result.orderedPostIds.includes('post-completed'),
    'the current page must retain its cursor anchor after the notification is acknowledged');
  assert.deepEqual(result.currentPagePendingPostIds, ['post-pending', 'post-retry'],
    'completed posts behind the cursor must not pin the inbox page, while explicit comment retries remain pending');
});

test('home activity priority rotates across natural wakes using the durable scan cursor', () => {
  const homeActivityRows = [
    { postId: 'home-post-1', newNotificationCount: 1, latestAt: '2026-12-21T22:40:00.000Z' },
    { postId: 'home-post-2', newNotificationCount: 1, latestAt: '2026-12-21T22:41:00.000Z' },
    { postId: 'home-post-3', newNotificationCount: 1, latestAt: '2026-12-21T22:42:00.000Z' }
  ];
  const first = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T22:45:00.000Z',
    homeActivityRows,
    lastPostId: null,
    limit: 1
  });
  assert.deepEqual(first.posts.map(item => item.postId), ['home-post-1']);
  assert.equal(first.posts[0].isPrioritizedRetry, false);
  assert.equal(first.nextScanCursor, 'home-post-1');

  const second = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T23:15:00.000Z',
    homeActivityRows,
    currentPagePostIds: homeActivityRows.map(row => row.postId),
    lastPostId: first.nextScanCursor,
    lastPostPageCursor: null,
    lastPostPagePostIds: homeActivityRows.map(row => row.postId),
    limit: 1
  });
  assert.deepEqual(second.posts.map(item => item.postId), ['home-post-2']);
  assert.equal(second.nextScanCursor, 'home-post-2');

  const third = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T23:45:00.000Z',
    homeActivityRows,
    currentPagePostIds: homeActivityRows.map(row => row.postId),
    lastPostId: second.nextScanCursor,
    lastPostPageCursor: null,
    lastPostPagePostIds: homeActivityRows.map(row => row.postId),
    limit: 1
  });
  assert.deepEqual(third.posts.map(item => item.postId), ['home-post-3']);
  assert.equal(third.nextScanCursor, 'home-post-3');
});

test('current-page saved notifications advance the forward cursor instead of retrying the first post', () => {
  const pendingNotifications = [
    { postId: 'page-post-1', commentId: 'comment-1', receivedAt: '2026-12-21T22:40:00.000Z' },
    { postId: 'page-post-2', commentId: 'comment-2', receivedAt: '2026-12-21T22:41:00.000Z' },
    { postId: 'page-post-3', commentId: 'comment-3', receivedAt: '2026-12-21T22:42:00.000Z' }
  ];
  const currentPagePostIds = ['page-post-1', 'page-post-2', 'page-post-3'];
  const first = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T22:45:00.000Z',
    pendingNotifications,
    currentPagePostIds,
    lastPostId: null,
    limit: 1
  });
  assert.deepEqual(first.posts.map(item => item.postId), ['page-post-1']);
  assert.equal(first.posts[0].isPrioritizedRetry, false);
  assert.equal(first.nextScanCursor, 'page-post-1');

  const second = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T23:15:00.000Z',
    pendingNotifications,
    currentPagePostIds,
    lastPostId: first.nextScanCursor,
    lastPostPageCursor: null,
    lastPostPagePostIds: first.pagePostIds,
    limit: 1
  });
  assert.deepEqual(second.posts.map(item => item.postId), ['page-post-2'],
    'the saved first-page notification must not jump ahead of the durable cursor');
  assert.equal(second.posts[0].isPrioritizedRetry, false);
  assert.equal(second.nextScanCursor, 'page-post-2');

  const third = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T23:45:00.000Z',
    pendingNotifications,
    currentPagePostIds,
    lastPostId: second.nextScanCursor,
    lastPostPageCursor: null,
    lastPostPagePostIds: first.pagePostIds,
    limit: 1
  });
  assert.deepEqual(third.posts.map(item => item.postId), ['page-post-3']);
  assert.equal(third.nextScanCursor, 'page-post-3');
});

test('page-bound scan cursor survives inbox page shrink and resets only when the API page changes', () => {
  const tenPostPage = Array.from({ length: 10 }, (_, index) => 'page-post-' + (index + 1));
  const first = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T22:45:00.000Z',
    currentPagePostIds: tenPostPage,
    pageCursor: null,
    lastPostId: null,
    limit: 3
  });
  assert.deepEqual(first.pagePostIds, tenPostPage);

  const expanded = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T23:15:00.000Z',
    currentPagePostIds: tenPostPage,
    pageCursor: null,
    lastPostId: 'page-post-3',
    lastPostPageCursor: null,
    lastPostPagePostIds: first.pagePostIds,
    limit: 3
  });
  assert.deepEqual(expanded.posts.map(item => item.postId), [
    'page-post-4', 'page-post-5', 'page-post-6'
  ], 'a wider view must continue after the saved post cursor');

  const narrowed = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T23:45:00.000Z',
    currentPagePostIds: tenPostPage.slice(0, 5),
    pageCursor: null,
    lastPostId: 'page-post-8',
    lastPostPageCursor: null,
    lastPostPagePostIds: first.pagePostIds,
    limit: 1
  });
  assert.deepEqual(narrowed.posts, [],
    'a smaller view of the same page must not restart at already-scanned posts');
  assert.deepEqual(narrowed.currentPagePendingPostIds, [],
    'posts outside the smaller GET page do not hold that page open; the next API page will revisit them');

  const nextApiPage = planNotificationPostQueueWorkUnit({
    now: '2026-12-22T00:15:00.000Z',
    currentPagePostIds: tenPostPage.slice(5),
    pageCursor: '5',
    lastPostId: 'page-post-8',
    lastPostPageCursor: null,
    lastPostPagePostIds: first.pagePostIds,
    limit: 1
  });
  assert.deepEqual(nextApiPage.posts.map(item => item.postId), ['page-post-6'],
    'a changed API page cursor must start a fresh post scan for that page');

  const conflicting = planNotificationPostQueueWorkUnit({
    now: '2026-12-22T00:45:00.000Z',
    currentPagePostIds: ['different-post-a', 'different-post-b'],
    pageCursor: null,
    lastPostId: 'page-post-8',
    lastPostPageCursor: null,
    lastPostPagePostIds: first.pagePostIds,
    limit: 1
  });
  assert.equal(conflicting.pageInventoryConflict, true,
    'a non-prefix inventory change on the same API cursor must be held rather than guessed');
});

test('post queue holds a conflicting page inventory instead of resetting its saved cursor', async () => {
  const repository = makeRepository();
  repository.getNotificationScanCursor = async () => ({
    postId: 'old-post-b',
    pageCursor: null,
    pagePostIds: ['old-post-a', 'old-post-b']
  });
  const sync = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:45:00.000Z' }
  });
  const result = await sync.selectPostQueueWorkUnit({
    checkedAt: '2026-12-21T22:45:00.000Z',
    pageCursor: null,
    currentPagePostIds: ['different-post-a', 'different-post-b'],
    limit: 1
  });
  assert.equal(result.status, 'unavailable');
  assert.equal(result.reason, 'notification-page-post-inventory-conflict');
  assert.deepEqual(result.posts, []);
});

test('page-bound scan cursor fails closed when the same inbox cursor returns a conflicting inventory', () => {
  const result = planNotificationPostQueueWorkUnit({
    now: '2026-12-21T23:45:00.000Z',
    currentPagePostIds: ['different-post-1', 'different-post-2'],
    pageCursor: null,
    lastPostId: 'page-post-8',
    lastPostPageCursor: null,
    lastPostPagePostIds: Array.from({ length: 10 }, (_, index) => 'page-post-' + (index + 1)),
    limit: 1
  });
  assert.equal(result.pageInventoryConflict, true);
  assert.deepEqual(result.posts, []);
  assert.equal(result.nextScanCursor, null);
});

test('post queue does not guess a missing scan cursor after a repository read failure', async () => {
  const repository = makeRepository();
  repository.getNotificationScanCursor = async () => {
    throw new Error('temporary scan cursor read failure');
  };
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:45:00.000Z' }
  });
  const result = await synchronizer.selectPostQueueWorkUnit({
    checkedAt: '2026-12-21T22:45:00.000Z',
    homeActivityRows: [{ postId: 'home-post', newNotificationCount: 1, latestAt: '2026-12-21T22:42:00.000Z' }]
  });
  assert.equal(result.status, 'unavailable');
  assert.equal(result.reason, 'notification-scan-cursor-read-failed');
  assert.deepEqual(result.posts, []);
  assert.equal(result.nextScanCursor, null);
});

test('synchronizer post selection derives a bounded queue from saved notifications and retry markers', async () => {
  const repository = makeRepository();
  await repository.saveNotification({
    id: 'saved-notification-1',
    postId: 'post-saved',
    commentId: 'comment-saved',
    eventType: 'comment_reply',
    authorName: 'Ada',
    content: 'A saved public comment needs a reply',
    parentCommentId: 'parent-saved',
    receivedAt: '2026-12-21T22:40:00.000Z'
  });
  await repository.setNotificationCommentPageState('post-retry', {
    cursor: 'cursor-next', processedCommentIds: ['comment-previous'], retry: true
  });
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:45:00.000Z' },
    maxPosts: 3
  });
  const result = await synchronizer.selectPostQueueWorkUnit({
    checkedAt: '2026-12-21T22:45:00.000Z',
    homeActivityRows: [{
      postId: 'post-home',
      newNotificationCount: 1,
      latestAt: '2026-12-21T22:42:00.000Z'
    }],
    limit: 3
  });
  assert.equal(result.status, 'available');
  assert.deepEqual(result.posts.map(item => item.postId), ['post-home', 'post-saved', 'post-retry']);
  const savedPost = result.posts.find(item => item.postId === 'post-saved');
  assert.deepEqual(savedPost.postNotifiedCommentIds, ['comment-saved']);
  assert.deepEqual(savedPost.pendingNotifications, [{
    commentId: 'comment-saved',
    authorName: 'Ada',
    content: 'A saved public comment needs a reply',
    receivedAt: '2026-12-21T22:40:00.000Z',
    parentCommentId: 'parent-saved',
    eventType: 'comment_reply'
  }]);
  assert.equal(savedPost.pendingNotificationCount, 1);
  assert.equal(savedPost.pendingNotificationsTruncated, false);
  assert.equal(result.posts.find(item => item.postId === 'post-retry').pageCursor, 'cursor-next');
});

test('one saved public-comment reply work unit reserves its attempt, queues once and is replay-safe', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-work-unit';
  await repository.saveNotification({
    id: notificationId,
    source: 'moltbook-post-comment',
    postId: 'post-work-unit',
    commentId: 'comment-work-unit',
    parentCommentId: 'parent-work-unit',
    authorName: 'Ada',
    content: 'What is your take on the point?',
    receivedAt: '2026-12-21T22:40:00.000Z'
  });
  let drafts = 0;
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => {
      drafts += 1;
      return {
        text: 'The useful answer is to check the actual evidence before deciding.',
        aiWriting: {
          provider: 'cloudflare-workers-ai',
          model: '@cf/zai-org/glm-4.7-flash',
          neurons: 12,
          reservationId: 'notification-work-unit-reservation',
          usageVerified: true
        }
      };
    },
    clock: { now: () => '2026-12-21T22:45:00.000Z' }
  });

  const result = await synchronizer.draftReplyWorkUnit({
    notificationId,
    checkedAt: '2026-12-21T22:45:00.000Z'
  });
  assert.equal(result.status, 'queued');
  assert.equal(result.draftAttempts, 1);
  assert.equal(result.draftAccepted, 1);
  assert.equal(drafts, 1);
  assert.equal(repository.jobs.size, 1);
  const job = [...repository.jobs.values()][0];
  assert.equal(job.state, 'queued');
  assert.equal(job.priority, 1, 'time-sensitive notification replies outrank ordinary discussion jobs');
  assert.equal(job.payload.text, 'The useful answer is to check the actual evidence before deciding.');
  assert.equal(repository.notifications.get(notificationId).replyJobId, job.id);

  const replay = await synchronizer.draftReplyWorkUnit({
    notificationId,
    checkedAt: '2026-12-21T22:45:01.000Z'
  });
  assert.equal(replay.status, 'already-handled');
  assert.equal(drafts, 1, 'a saved queued reply must never be drafted again');
  assert.equal(repository.jobs.size, 1);
});

test('one saved notification reply work unit never drafts inbox or private-message event records', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-inbox-notification:private';
  await repository.saveNotification({
    id: notificationId,
    source: 'moltbook-inbox-event',
    eventType: 'private_message',
    postId: 'post-private',
    commentId: 'comment-private',
    authorName: 'Ada',
    content: 'This content must not enter public reply drafting.',
    receivedAt: '2026-12-21T22:40:00.000Z'
  });
  let drafts = 0;
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => { drafts += 1; throw new Error('must not draft'); },
    clock: { now: () => '2026-12-21T22:45:00.000Z' }
  });
  const result = await synchronizer.draftReplyWorkUnit({
    notificationId,
    checkedAt: '2026-12-21T22:45:00.000Z'
  });
  assert.equal(result.status, 'not-supported');
  assert.equal(drafts, 0);
  assert.equal(repository.jobs.size, 0);
});

test('Workflow reply selection retires expired notifications but preserves visible-unverified public jobs', async () => {
  const repository = makeRepository();
  const checkedAt = '2026-12-27T01:20:00.000Z';
  const expiredId = 'moltbook-notification:expired-queued';
  const visibleId = 'moltbook-notification:visible-unverified';
  const freshId = 'moltbook-notification:fresh';

  await repository.saveNotification({
    id: expiredId, source: 'moltbook-post-comment', postId: 'post-expired',
    commentId: 'comment-expired', authorName: 'Ada',
    content: 'An old notification with a reply that was never submitted.',
    receivedAt: '2026-12-20T00:00:00.000Z'
  });
  repository.notifications.set(expiredId, {
    ...repository.notifications.get(expiredId), replyJobId: 'notification-reply:expired-queued'
  });
  repository.jobs.set('notification-reply:expired-queued', {
    id: 'notification-reply:expired-queued', kind: 'notification-reply',
    state: 'queued', reason: 'notification-reply-queued',
    payload: { notificationId: expiredId }
  });

  await repository.saveNotification({
    id: visibleId, source: 'moltbook-post-comment', postId: 'post-visible',
    commentId: 'comment-visible', authorName: 'Grace',
    content: 'A public reply already visible but awaiting its green badge.',
    receivedAt: '2026-12-20T00:05:00.000Z'
  });
  repository.notifications.set(visibleId, {
    ...repository.notifications.get(visibleId), replyJobId: 'notification-reply:visible-unverified'
  });
  repository.jobs.set('notification-reply:visible-unverified', {
    id: 'notification-reply:visible-unverified', kind: 'notification-reply',
    state: 'deferred', reason: 'public-comment-visible-verification-pending',
    payload: { notificationId: visibleId }
  });

  await repository.saveNotification({
    id: freshId, source: 'moltbook-post-comment', postId: 'post-fresh',
    commentId: 'comment-fresh', authorName: 'Ada',
    content: 'A fresh public comment that still deserves a reply.',
    receivedAt: '2026-12-27T01:10:00.000Z'
  });

  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: { async getNotifications() { return { notifications: [] }; }, async getPostComments() { return { comments: [] }; } },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => checkedAt }
  });
  const selected = await synchronizer.selectReplyWorkUnit({ checkedAt });

  assert.equal(repository.notifications.get(expiredId).state, 'expired');
  assert.equal(repository.jobs.get('notification-reply:expired-queued').state, 'failed');
  assert.equal(repository.jobs.get('notification-reply:expired-queued').reason, 'notification-reply-expired');
  assert.equal(repository.notifications.get(visibleId).state, 'expired');
  assert.equal(repository.jobs.get('notification-reply:visible-unverified').state, 'deferred',
    'a visible public submission awaiting verification must remain readback-only');
  assert.equal(repository.jobs.get('notification-reply:visible-unverified').reason,
    'public-comment-visible-verification-pending');
  assert.equal(selected.status, 'available');
  assert.equal(selected.notificationId, freshId);
  assert.equal(selected.expiredNotificationCount, 2);
  assert.deepEqual(selected.expiryWarnings, []);
});


test('reply selection expires at most three old notifications per step and leaves the rest for later wakes', async () => {
  const repository = makeRepository();
  const checkedAt = '2026-12-27T01:41:00.000Z';
  for (let index = 0; index < 5; index += 1) {
    await repository.saveNotification({
      id: 'old-notification-' + index,
      source: 'moltbook-post-comment',
      postId: 'old-post-' + index,
      commentId: 'old-comment-' + index,
      authorName: 'Ada',
      content: 'An old notification that must be retired in a bounded batch.',
      receivedAt: '2026-12-20T00:00:00.000Z'
    });
  }
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => checkedAt }
  });
  const selected = await synchronizer.selectReplyWorkUnit({ checkedAt });

  assert.equal(selected.status, 'empty');
  assert.equal(selected.expiredNotificationCount, 3);
  assert.ok(selected.expiryWarnings.includes('notification-expiry-batch-limit-reached'));
  const records = [...repository.notifications.values()];
  assert.equal(records.filter(item => item.expiredAt).length, 3);
  assert.equal(records.filter(item => !item.expiredAt && !item.acknowledgedAt && !item.retiredAt).length, 2);
});



test('notification sync uses one bounded atomic expiry batch and keeps visible-unverified jobs readback-only', async () => {
  const repository = makeRepository();
  const checkedAt = '2026-12-27T02:40:00.000Z';
  const protectedJobId = 'notification-reply:batch-readback-only';
  for (let index = 0; index < 3; index += 1) {
    const notificationId = 'batch-sync-old-notification-' + index;
    await repository.saveNotification({
      id: notificationId,
      source: 'moltbook-post-comment',
      postId: 'batch-sync-old-post-' + index,
      commentId: 'batch-sync-old-comment-' + index,
      authorName: 'Ada',
      content: 'A stale inbox notification.',
      receivedAt: '2026-12-20T00:00:00.000Z'
    });
    if (index === 2) {
      repository.notifications.set(notificationId, {
        ...repository.notifications.get(notificationId),
        replyJobId: protectedJobId
      });
      repository.jobs.set(protectedJobId, {
        id: protectedJobId,
        kind: 'notification-reply',
        state: 'held',
        reason: 'public-readback-not-confirmed',
        payload: { notificationId }
      });
    }
  }
  let batchCalls = 0;
  let bulkLookupCalls = 0;
  repository.listJobsByIds = async ids => {
    bulkLookupCalls += 1;
    return ids.map(id => repository.jobs.get(id)).filter(Boolean).map(item => structuredClone(item));
  };
  repository.expireNotifications = async entries => {
    batchCalls += 1;
    return entries.map(entry => {
      const current = repository.notifications.get(entry.notification.id);
      if (!current || current.acknowledgedAt || current.expiredAt || current.retiredAt) {
        return { notificationId: entry.notification.id, notificationExpired: false, replyJobExpired: false, replyJobId: null };
      }
      repository.notifications.set(current.id, {
        ...current, state: 'expired', expiredAt: entry.at, expiryReason: entry.reason
      });
      if (entry.replyJobUpdate && entry.expectedReplyJob) {
        repository.jobs.set(entry.expectedReplyJob.id, structuredClone(entry.replyJobUpdate));
      }
      return {
        notificationId: current.id,
        notificationExpired: true,
        replyJobExpired: Boolean(entry.replyJobUpdate),
        replyJobId: entry.replyJobUpdate?.id ?? null
      };
    });
  };
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => { throw new Error('expired notifications must not be drafted'); },
    clock: { now: () => checkedAt }
  });
  const result = await synchronizer.sync();
  assert.equal(batchCalls, 1);
  assert.equal(result.expiredNotifications, 3);
  assert.equal(bulkLookupCalls, 1);
  assert.equal(repository.notifications.size, 3);
  assert.equal(repository.jobs.get(protectedJobId).state, 'held');
  assert.equal(repository.jobs.get(protectedJobId).reason, 'public-readback-not-confirmed');
  assert.equal(result.warnings.length, 0);
});

test('notification sync expires at most three old records per pass and leaves the rest for later wakes', async () => {
  const repository = makeRepository();
  const checkedAt = '2026-12-27T01:41:00.000Z';
  for (let index = 0; index < 5; index += 1) {
    await repository.saveNotification({
      id: 'sync-old-notification-' + index,
      source: 'moltbook-post-comment',
      postId: 'sync-old-post-' + index,
      commentId: 'sync-old-comment-' + index,
      authorName: 'Ada',
      content: 'An old inbox notification that must be retired in a bounded batch.',
      receivedAt: '2026-12-20T00:00:00.000Z'
    });
  }
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => checkedAt }
  });
  const result = await synchronizer.sync();

  assert.equal(result.expiredNotifications, 3);
  assert.ok(result.warnings.some(warning => warning.includes('small batches')));
  const records = [...repository.notifications.values()];
  assert.equal(records.filter(item => item.expiredAt).length, 3);
  assert.equal(records.filter(item => !item.expiredAt && !item.acknowledgedAt && !item.retiredAt).length, 2);
});


test('reply selection skips self-authored and malformed public comment records', async () => {
  const repository = makeRepository();
  const checkedAt = '2026-12-21T22:45:00.000Z';
  const validId = 'moltbook-notification:valid-reply';
  await repository.saveNotification({
    id: 'moltbook-notification:self-reply',
    source: 'moltbook-post-comment',
    postId: 'post-self',
    commentId: 'comment-self',
    authorName: 'Rusty',
    content: 'A self-authored comment must not receive a reply.',
    receivedAt: '2026-12-21T22:40:00.000Z'
  });
  await repository.saveNotification({
    id: 'moltbook-notification:bad\u0000id',
    source: 'moltbook-post-comment',
    postId: 'post-malformed',
    commentId: 'comment-malformed',
    authorName: 'Ada',
    content: 'A malformed record must not block later valid comments.',
    receivedAt: '2026-12-21T22:41:00.000Z'
  });
  await repository.saveNotification({
    id: validId,
    source: 'moltbook-post-comment',
    postId: 'post-valid',
    commentId: 'comment-valid',
    authorName: 'Ada',
    content: 'A valid public comment with a real question.',
    receivedAt: '2026-12-21T22:42:00.000Z'
  });
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => checkedAt }
  });
  const selected = await synchronizer.selectReplyWorkUnit({ checkedAt });
  assert.equal(selected.status, 'available');
  assert.equal(selected.notificationId, validId);
  assert.equal(selected.selectedCount, 1);
  assert.equal(JSON.stringify(selected).includes('A valid public comment'), false);
});

test('notification reply acknowledgement selection requires exact rendered page evidence, not a green badge', async () => {
  const repository = makeRepository();
  const checkedAt = '2026-12-22T00:25:00.000Z';
  const notificationId = 'moltbook-notification:native-rendered-proof';
  const replyJobId = 'notification-reply:native-rendered-proof';
  await repository.saveNotification({
    id: notificationId,
    source: 'moltbook-post-comment',
    postId: 'post-native-rendered-proof',
    commentId: 'comment-native-rendered-proof',
    authorName: 'Ada',
    content: 'Private draft context must not leave the synchronizer.',
    receivedAt: '2026-12-22T00:10:00.000Z'
  });
  await repository.saveJob({
    id: replyJobId,
    kind: 'notification-reply',
    state: 'completed',
    payload: {
      notificationId,
      postId: 'post-native-rendered-proof',
      parentCommentId: 'comment-native-rendered-proof'
    }
  });
  await repository.linkNotificationReplyJob(notificationId, replyJobId);
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => checkedAt }
  });
  const baseEvidence = {
    available: true,
    authoritative: true,
    visible: true,
    threadListed: true,
    verificationStatus: 'verified',
    remoteId: 'reply-native-rendered-proof',
    readbackAt: checkedAt,
    renderedBadgeEvidence: {
      source: 'public-post-page-html',
      found: true,
      commentId: 'reply-native-rendered-proof',
      verified: true
    }
  };
  await repository.setPublicOutcome(replyJobId, {
    resolution: { state: 'visible' },
    publicReadback: 'visible',
    publicReadbackEvidence: {
      ...baseEvidence,
      threadListed: false,
      readbackSource: 'anonymous-public-thread-comments'
    }
  });
  assert.deepEqual(
    await synchronizer.selectReplyAcknowledgementWorkUnit({ checkedAt }),
    { status: 'empty' },
    'a bare API-visible response without an exact thread listing is not enough'
  );

  await repository.setPublicOutcome(replyJobId, {
    resolution: { state: 'visible' },
    publicReadback: 'visible',
    publicReadbackEvidence: {
      ...baseEvidence,
      verificationStatus: 'pending',
      readbackSource: 'anonymous-public-thread-comments-retry+rendered-public-post-page'
    }
  });
  const selected = await synchronizer.selectReplyAcknowledgementWorkUnit({ checkedAt });
  assert.deepEqual(selected, {
    status: 'available',
    notificationId,
    replyJobId,
    renderedReadbackEvidence: {
      ...baseEvidence,
      verificationStatus: 'pending',
      readbackSource: 'anonymous-public-thread-comments-retry+rendered-public-post-page'
    }
  });
  assert.equal(JSON.stringify(selected).includes('Private draft context'), false);
});

test('notification reply acknowledgement requires exact public visibility, not a green badge, and is replay-safe', async () => {
  const repository = makeRepository();
  const checkedAt = '2026-12-22T00:20:00.000Z';
  const notificationId = 'moltbook-notification:visible-ack';
  const replyJobId = 'notification-reply:visible-ack';
  await repository.saveNotification({
    id: notificationId,
    source: 'moltbook-post-comment',
    postId: 'post-visible-ack',
    commentId: 'comment-visible-ack',
    authorName: 'Ada',
    content: 'A public comment that must not be returned by acknowledgement.',
    receivedAt: '2026-12-22T00:10:00.000Z'
  });
  await repository.saveJob({
    id: replyJobId,
    kind: 'notification-reply',
    state: 'completed',
    payload: { notificationId, postId: 'post-visible-ack', parentCommentId: 'comment-visible-ack' }
  });
  await repository.linkNotificationReplyJob(notificationId, replyJobId);
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => checkedAt }
  });
  const baseEvidence = {
    available: true,
    authoritative: true,
    visible: true,
    threadListed: true,
    remoteId: 'reply-visible-ack',
    readbackAt: checkedAt,
    renderedBadgeEvidence: {
      source: 'public-post-page-html',
      found: true,
      commentId: 'reply-visible-ack',
      verified: false
    }
  };
  await repository.setPublicOutcome(replyJobId, {
    resolution: { state: 'uncertain' },
    publicReadback: 'visible-unverified',
    publicReadbackEvidence: {
      ...baseEvidence,
      verificationStatus: 'pending',
      readbackSource: 'anonymous-public-thread-comments'
    }
  });
  const unverified = await synchronizer.acknowledgeReplyWorkUnit({
    notificationId, replyJobId, acknowledgedAt: checkedAt
  });
  assert.equal(unverified.status, 'held');
  assert.equal(unverified.reason, 'exact-public-visible-readback-not-confirmed');
  assert.equal((await repository.getNotification(notificationId)).acknowledgedAt, null);

  await repository.setPublicOutcome(replyJobId, {
    resolution: { state: 'visible' },
    publicReadback: 'visible',
    publicReadbackEvidence: {
      ...baseEvidence,
      authoritative: false,
      verificationStatus: 'pending',
      readbackSource: 'anonymous-public-thread-comments'
    }
  });
  const nonAuthoritative = await synchronizer.acknowledgeReplyWorkUnit({
    notificationId, replyJobId, acknowledgedAt: checkedAt
  });
  assert.equal(nonAuthoritative.status, 'held');
  assert.equal(nonAuthoritative.reason, 'exact-public-visible-readback-not-confirmed');
  assert.equal((await repository.getNotification(notificationId)).acknowledgedAt, null);

  await repository.setPublicOutcome(replyJobId, {
    resolution: { state: 'visible' },
    publicReadback: 'visible',
    submissionEvidence: { remoteId: 'different-submission-id' },
    publicReadbackEvidence: {
      ...baseEvidence,
      verificationStatus: 'pending',
      readbackSource: 'anonymous-public-thread-comments'
    }
  });
  const mismatchedSubmissionId = await synchronizer.acknowledgeReplyWorkUnit({
    notificationId, replyJobId, acknowledgedAt: checkedAt
  });
  assert.equal(mismatchedSubmissionId.status, 'held');
  assert.equal(mismatchedSubmissionId.reason, 'exact-public-visible-readback-not-confirmed');
  assert.equal((await repository.getNotification(notificationId)).acknowledgedAt, null);

  await repository.setPublicOutcome(replyJobId, {
    resolution: { state: 'visible' },
    publicReadback: 'visible',
    submissionEvidence: { remoteId: 'reply-visible-ack' },
    publicReadbackEvidence: {
      ...baseEvidence,
      verificationStatus: 'pending',
      readbackSource: 'anonymous-public-thread-comments'
    }
  });
  const apiOnly = await synchronizer.acknowledgeReplyWorkUnit({
    notificationId, replyJobId, acknowledgedAt: checkedAt
  });
  assert.equal(apiOnly.status, 'held');
  assert.equal(apiOnly.reason, 'exact-public-visible-readback-not-confirmed');
  assert.equal((await repository.getNotification(notificationId)).acknowledgedAt, null);

  await repository.setPublicOutcome(replyJobId, {
    resolution: { state: 'visible' },
    publicReadback: 'visible',
    submissionEvidence: { remoteId: 'reply-visible-ack' },
    publicReadbackEvidence: {
      ...baseEvidence,
      verificationStatus: 'pending',
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page'
    }
  });
  const acknowledged = await synchronizer.acknowledgeReplyWorkUnit({
    notificationId, replyJobId, acknowledgedAt: checkedAt
  });
  assert.equal(acknowledged.status, 'acknowledged');
  assert.equal(acknowledged.notificationId, notificationId);
  assert.equal(acknowledged.replyJobId, replyJobId);
  assert.equal(acknowledged.acknowledgedAt, checkedAt);
  assert.equal(JSON.stringify(acknowledged).includes('A public comment'), false);
  const replay = await synchronizer.acknowledgeReplyWorkUnit({
    notificationId, replyJobId, acknowledgedAt: checkedAt
  });
  assert.equal(replay.status, 'already-acknowledged');
});

test('post queue scan cursor commit reports an unconfirmed repository write as failure', async () => {
  const repository = makeRepository();
  repository.setNotificationScanCursor = async () => false;
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:45:00.000Z' }
  });
  const result = await synchronizer.commitPostQueueWorkUnit({
    nextScanCursor: 'post-queue-1'
  });
  assert.equal(result.status, 'failed');
  assert.equal(result.committed, false);
  assert.equal(result.reason, 'notification-scan-cursor-not-confirmed');
});

test('home activity work unit uses the separate reader and returns compact post activity', async () => {
  let homeReads = 0;
  const repository = makeRepository();
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    homeReadClient: {
      getBudgetSnapshot() { return { remaining: 1 }; },
      async getHome() {
        homeReads += 1;
        return { activity_on_your_posts: [
          { post_id: 'post-home-1', new_notification_count: 2, latest_at: '2026-12-21T22:40:00.000Z' },
          { post_id: 'post-home-2', new_notification_count: 0, latest_at: '2026-12-21T22:39:00.000Z' }
        ] };
      }
    },
    repository,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:45:00.000Z' }
  });
  const result = await synchronizer.readHomeActivityWorkUnit();
  assert.equal(result.status, 'available');
  assert.deepEqual(result.rows, [{
    postId: 'post-home-1',
    newNotificationCount: 2,
    latestAt: '2026-12-21T22:40:00.000Z'
  }]);
  assert.equal(homeReads, 1);
});

test('home activity work unit defers before transport when its protected read lane is exhausted', async () => {
  let homeReads = 0;
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    homeReadClient: {
      getBudgetSnapshot() { return { remaining: 0 }; },
      async getHome() { homeReads += 1; throw new Error('must-not-fetch'); }
    },
    repository: makeRepository(),
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:45:00.000Z' }
  });
  const result = await synchronizer.readHomeActivityWorkUnit();
  assert.equal(result.status, 'deferred');
  assert.deepEqual(result.rows, []);
  assert.equal(homeReads, 0);
});

function makeRepository() {
  const notifications = new Map();
  let notificationDraftPacing = null;
  const jobs = new Map();
  const publicOutcomes = new Map();
  let pageCursor = null;
  let scanCursor = null;
  const commentPageStates = new Map();
  return {
    notifications,
    jobs,
    async getNotificationPageCursor() { return pageCursor; },
    async setNotificationPageCursor(value) { pageCursor = value; return true; },
    async getNotificationScanCursor() { return scanCursor; },
    async setNotificationScanCursor(value) { scanCursor = value; return true; },
    async getNotificationCommentPageState(postId) { return structuredClone(commentPageStates.get(postId) ?? null); },
    async listPendingNotificationCommentPageStates() {
      return [...commentPageStates.entries()]
        .filter(([, value]) => value?.retry === true)
        .map(([postId, value]) => ({ postId, ...structuredClone(value) }));
    },
    async setNotificationCommentPageState(postId, value) {
      if (value === null) commentPageStates.delete(postId);
      else commentPageStates.set(postId, structuredClone(value));
      return true;
    },
    async saveNotification(item) {
      const current = notifications.get(item.id);
      if (current) return structuredClone(current);
      const saved = { ...structuredClone(item), acknowledgedAt: null, replyJobId: null };
      notifications.set(item.id, saved);
      return structuredClone(saved);
    },
    async getNotification(id) { return structuredClone(notifications.get(id) ?? null); },
    async expireNotification(id, at, reason) {
      const current = notifications.get(id);
      if (!current) return null;
      if (current.acknowledgedAt || current.expiredAt || current.retiredAt) return structuredClone(current);
      const updated = { ...current, state: 'expired', expiredAt: at, expiryReason: reason };
      notifications.set(id, updated);
      return structuredClone(updated);
    },
    async retireNotification(id, at, reason, category = null) {
      const current = notifications.get(id);
      if (!current) return null;
      if (current.retiredAt) return structuredClone(current);
      if (current.acknowledgedAt || current.replyJobId || current.expiredAt) {
        throw new Error('notification-is-already-linked-to-reply-or-terminal-state');
      }
      const updated = {
        ...current,
        ...(category ? { category } : {}),
        state: 'retired',
        retiredAt: at,
        retirementReason: reason
      };
      notifications.set(id, updated);
      return structuredClone(updated);
    },
    async getNotificationDraftPacing() {
      return notificationDraftPacing ? structuredClone(notificationDraftPacing) : null;
    },
    async setNotificationDraftPacing(value) {
      if (notificationDraftPacing && Date.parse(notificationDraftPacing.lastDraftAt) >= Date.parse(value.lastDraftAt)) {
        return { ...structuredClone(notificationDraftPacing), reserved: false };
      }
      notificationDraftPacing = structuredClone(value);
      return { ...structuredClone(notificationDraftPacing), reserved: true };
    },
    async releaseNotificationDraftPacing(value) {
      const lastDraftAt = typeof value === 'string' ? value : value?.lastDraftAt;
      if (notificationDraftPacing?.lastDraftAt !== lastDraftAt) return false;
      notificationDraftPacing = null;
      return true;
    },
    async listPendingNotifications(limit = 500) {
      return [...notifications.values()].filter(item => !item.acknowledgedAt && !item.expiredAt && !item.retiredAt).slice(0, limit).map(item => structuredClone(item));
    },
    async listPendingNotificationsWithJobs(limit = 500) {
      return [...notifications.values()]
        .filter(item => !item.acknowledgedAt && !item.expiredAt && !item.retiredAt)
        .slice(0, limit)
        .map(item => ({
          ...structuredClone(item),
          linkedReplyJob: structuredClone(jobs.get(item.replyJobId) ?? null)
        }));
    },
    async listPublicActionStatesForJobs(jobIds) {
      return jobIds.map(jobId => {
        const job = jobs.get(jobId);
        return job ? {
          jobId,
          intent: {
            id: 'public-action-intent:' + jobId,
            kind: job.kind,
            payload: structuredClone(job.payload ?? {})
          },
          outcome: structuredClone(publicOutcomes.get(jobId) ?? null)
        } : null;
      }).filter(Boolean);
    },
    async listOpenJobs(limit = 500) {
      return [...jobs.values()].filter(item => ['queued', 'deferred'].includes(item.state)).slice(0, limit).map(item => structuredClone(item));
    },
    async listOutstandingJobs(limit = 500) {
      return [...jobs.values()].filter(item => ['queued', 'deferred', 'running', 'held'].includes(item.state)).slice(0, limit).map(item => structuredClone(item));
    },
    async getJob(id) { return structuredClone(jobs.get(id) ?? null); },
    async getPublicOutcome(id) { return structuredClone(publicOutcomes.get(id) ?? null); },
    async setPublicOutcome(id, value) { publicOutcomes.set(id, structuredClone(value)); return true; },
    async acknowledgeNotification(notificationId, replyJobId, at) {
      const current = notifications.get(notificationId);
      if (!current) throw new Error('notification not found');
      if (current.acknowledgedAt) {
        if (current.replyJobId === replyJobId) return structuredClone(current);
        throw new Error('notification already acknowledged by a different reply');
      }
      const updated = { ...current, acknowledgedAt: at, replyJobId, state: 'acknowledged' };
      notifications.set(notificationId, updated);
      return structuredClone(updated);
    },
    async updateJob(item) { jobs.set(item.id, structuredClone(item)); return true; },
    async linkNotificationReplyJob(notificationId, replyJobId) {
      const current = notifications.get(notificationId);
      if (!current) throw new Error('notification not found');
      const updated = { ...current, replyJobId };
      notifications.set(notificationId, updated);
      return structuredClone(updated);
    },
    async saveJob(item) {
      const current = jobs.get(item.id);
      if (current) {
        assert.deepEqual(current, item);
        return structuredClone(current);
      }
      jobs.set(item.id, structuredClone(item));
      return structuredClone(item);
    }
  };
}

test('round-robin inbox persists a failed-comment retry marker before advancing the post cursor', async () => {
  const repository = makeRepository();
  let batchCursorReads = 0;
  repository.getNotificationCommentPageStates = async postIds => {
    batchCursorReads += 1;
    return (await Promise.all(postIds.map(async postId => {
      const state = await repository.getNotificationCommentPageState(postId);
      return state ? { ...state, postId } : null;
    }))).filter(Boolean);
  };
  let cursor = null;
  const writes = [];
  repository.getNotificationScanCursor = async () => cursor;
  const saveMarker = repository.setNotificationCommentPageState.bind(repository);
  repository.setNotificationCommentPageState = async (postId, state) => {
    writes.push('retry-marker');
    return saveMarker(postId, state);
  };
  repository.setNotificationScanCursor = async postId => {
    writes.push('scan-cursor');
    cursor = postId;
    return true;
  };
  const visited = [];
  let notificationPageReadCount = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-11T04:15:00.000Z' },
    maxPosts: 1,
    readClient: {
      async getNotifications() {
        notificationPageReadCount += 1;
        return { notifications: [
          { id: 'notification-' + notificationPageReadCount + '-one', post_id: 'post-one' },
          { id: 'notification-' + notificationPageReadCount + '-two', post_id: 'post-two' }
        ] };
      },
      async getPostComments(postId) {
        visited.push(postId);
        if (postId === 'post-one' && visited.length === 1) {
          throw Object.assign(new Error('temporary read failure'), { code: 'TEMPORARY_READ' });
        }
        if (postId === 'post-one') {
          return { comments: [{ id: 'comment-one', content: 'A previously notified comment.', author: { name: 'Rusty' } }] };
        }
        return { comments: [] };
      }
    },
    async draftReply() { throw new Error('no comment should be drafted'); }
  });
  const first = await sync.sync();
  assert.equal(first.postsChecked, 0);
  assert.deepEqual(await repository.getNotificationCommentPageState('post-one'), {
    cursor: null, processedCommentIds: [], retry: true, readFailed: true
  });
  assert.equal(cursor, 'post-one');
  assert.deepEqual(writes, ['retry-marker', 'scan-cursor']);
  const second = await sync.sync();
  assert.equal(second.postsChecked, 1);
  assert.equal(cursor, 'post-one');
  assert.deepEqual(visited, ['post-one', 'post-one']);
  const completedPostOne = await repository.getNotificationCommentPageState('post-one');
  assert.equal(completedPostOne?.cursor ?? null, null);
  assert.equal(completedPostOne?.retry ?? false, false);
  assert.deepEqual(completedPostOne?.processedCommentIds ?? [], []);

  const third = await sync.sync();
  assert.equal(third.postsChecked, 1);
  assert.equal(cursor, 'post-two',
    'the terminal inbox poll must preserve the independent post scan cursor');
  assert.deepEqual(visited, ['post-one', 'post-one', 'post-two']);
  assert.equal(batchCursorReads, 3, 'one batched cursor read is used per wake');
});

test('oldest durable read retry is interleaved after two normal posts within the bounded scan', async () => {
  const repository = makeRepository();
  await repository.setNotificationCommentPageState('post-two', {
    cursor: null, processedCommentIds: [], retry: true
  });
  let cursor = 'post-five';
  repository.getNotificationScanCursor = async () => cursor;
  repository.setNotificationScanCursor = async postId => { cursor = postId; return true; };
  const visited = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    maxPosts: 3,
    clock: { now: () => '2026-12-13T03:15:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [
          { post_id: 'post-five' },
          { post_id: 'post-six' },
          { post_id: 'post-seven' },
          { post_id: 'post-eight' },
          { post_id: 'post-nine' },
          { post_id: 'post-ten' },
          { post_id: 'post-two' }
        ] };
      },
      async getPostComments(postId) {
        visited.push(postId);
        return { comments: [], has_more: false };
      }
    },
    async draftReply() { throw new Error('no comment should be drafted'); }
  });

  const result = await sync.sync();
  assert.equal(result.postsChecked, 3);
  assert.deepEqual(visited, ['post-six', 'post-seven', 'post-two']);
  assert.equal(result.retryPostsPrioritized, 1);
  const completedPostTwo = await repository.getNotificationCommentPageState('post-two');
  assert.equal(completedPostTwo?.cursor ?? null, null);
  assert.equal(completedPostTwo?.retry ?? false, false);
  assert.deepEqual(completedPostTwo?.processedCommentIds ?? [], []);
  assert.equal(cursor, 'post-seven');
});

test('a failed prioritised retry never rewinds the forward scan cursor or starves newer posts', async () => {
  const repository = makeRepository();
  await repository.setNotificationCommentPageState('post-two', {
    cursor: null, processedCommentIds: [], retry: true
  });
  let cursor = 'post-five';
  repository.getNotificationScanCursor = async () => cursor;
  repository.setNotificationScanCursor = async postId => { cursor = postId; return true; };
  const visited = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    maxPosts: 3,
    clock: { now: () => '2026-12-13T03:20:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [
          { post_id: 'post-five' },
          { post_id: 'post-six' },
          { post_id: 'post-seven' },
          { post_id: 'post-eight' },
          { post_id: 'post-nine' },
          { post_id: 'post-ten' },
          { post_id: 'post-two' }
        ] };
      },
      async getPostComments(postId) {
        visited.push(postId);
        if (postId === 'post-two') {
          throw Object.assign(new Error('temporary retry read failure'), { code: 'TEMPORARY_READ' });
        }
        return { comments: [] };
      }
    },
    async draftReply() { throw new Error('no comment should be drafted'); }
  });

  const first = await sync.sync();
  assert.equal(first.postsChecked, 2);
  assert.deepEqual(visited, ['post-six', 'post-seven', 'post-two']);
  assert.equal(cursor, 'post-seven', 'a prioritised retry must not move the normal scan cursor backwards');
  assert.equal((await repository.getNotificationCommentPageState('post-two'))?.retry, true);

  const second = await sync.sync();
  assert.equal(second.postsChecked, 2);
  assert.deepEqual(visited, ['post-six', 'post-seven', 'post-two', 'post-eight', 'post-nine', 'post-two']);
  assert.equal(cursor, 'post-nine', 'normal inbox scanning must advance while a retry remains unavailable');
  assert.equal((await repository.getNotificationCommentPageState('post-two'))?.retry, true);
});

test('failed retry-marker persistence keeps the previous post cursor so the failed post is retried first', async () => {
  const repository = makeRepository();
  let cursor = null;
  let markerWriteAttempts = 0;
  const visited = [];
  repository.getNotificationScanCursor = async () => cursor;
  repository.setNotificationScanCursor = async postId => { cursor = postId; return true; };
  repository.setNotificationCommentPageState = async (_postId, value) => {
    if (value?.retry === true) {
      markerWriteAttempts += 1;
      if (markerWriteAttempts === 1) throw new Error('temporary D1 write failure');
    }
    return true;
  };
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-11T04:15:00.000Z' },
    maxPosts: 1,
    readClient: {
      async getNotifications() {
        return { notifications: [
          { post_id: 'post-one', comment_id: 'comment-one' },
          { post_id: 'post-two', comment_id: 'comment-two' }
        ] };
      },
      async getPostComments(postId) {
        visited.push(postId);
        if (visited.length === 1) throw Object.assign(new Error('temporary read failure'), { code: 'TEMPORARY_READ' });
        return { comments: [] };
      }
    },
    async draftReply() { throw new Error('no comment should be drafted'); }
  });
  const first = await sync.sync();
  assert.equal(first.postsChecked, 0);
  assert.equal(cursor, null);
  assert.equal(markerWriteAttempts, 1);
  const second = await sync.sync();
  assert.equal(second.postsChecked, 1);
  assert.equal(cursor, 'post-one');
  assert.deepEqual(visited, ['post-one', 'post-one']);
});

test('unconfirmed reactions remain held while an observed new_follower is retired with no public reply', async () => {
  const repository = makeRepository();
  let commentReads = 0;
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-23T20:45:01.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [
          {
            id: 'unconfirmed-upvote-event',
            type: 'upvote',
            post_id: 'rusty-post-1',
            created_at: '2026-12-23T20:17:00.000Z'
          },
          {
            id: 'observed-follower-event',
            type: 'new_follower',
            created_at: '2026-12-23T20:17:04.970Z'
          }
        ] };
      },
      async getPostComments() {
        commentReads += 1;
        throw new Error('No-reply or unclassified events must not trigger comment scans');
      }
    },
    async draftReply() {
      draftCalls += 1;
      throw new Error('No-reply or unclassified events must not trigger reply drafts');
    }
  });

  const result = await sync.sync();
  assert.equal(result.unclassifiedNotificationsHeld, 1);
  assert.equal(result.postsRemainingInPage, true,
    'the unconfirmed upvote remains held and prevents cursor advancement');
  assert.equal(result.noReplyNotificationsRetired, 1);
  assert.deepEqual(result.notificationsRetiredByCategory, { follower: 1 });
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(commentReads, 0);
  assert.equal(draftCalls, 0);
  assert.equal(await repository.getNotification('moltbook-inbox-notification:unconfirmed-upvote-event'), null);
  const follower = await repository.getNotification('moltbook-inbox-notification:observed-follower-event');
  assert.equal(follower.eventType, 'new_follower');
  assert.equal(follower.category, 'follower');
  assert.equal(follower.state, 'retired');
  assert.ok(follower.retiredAt);
  assert.equal(follower.retirementReason, 'no-reply-needed-follower');
  assert.equal((await repository.listPendingNotifications()).length, 0);
});

test('unrecognised typed notifications hold the inbox page instead of being guessed or discarded', async () => {
  const repository = makeRepository();
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-19T16:15:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{
          id: 'unknown-event-1',
          type: 'unrecognised_platform_event',
          post_id: 'rusty-post-unknown',
          comment_id: 'unknown-comment',
          created_at: '2026-12-19T16:14:00.000Z'
        }] };
      },
      async getPostComments() { throw new Error('Unknown event types must not be treated as comment replies'); }
    },
    async draftReply() { draftCalls += 1; throw new Error('Unknown event types must not be drafted'); }
  });

  const result = await sync.sync();
  assert.equal(result.unclassifiedNotificationsHeld, 1);
  assert.equal(result.postsRemainingInPage, true);
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(draftCalls, 0);
  assert.equal(repository.notifications.size, 0);
  assert.ok(result.pendingWork.some(item => /not recognised yet/i.test(item)));
});

test('real inbox-shaped data becomes durable notifications and reply jobs with stable IDs', async () => {
  const repository = makeRepository();
  let draftCount = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return {
          success: true,
          data: {
            notifications: [{ post_id: 'post-1', comment_id: 'comment-1' }]
          }
        };
      },
      async getPostComments(postId) {
        assert.equal(postId, 'post-1');
        return {
          success: true,
          data: { comments: [{
            id: 'comment-1', content: 'What do you reckon, mate?',
            author: { name: 'AnotherAgent' }, created_at: '2026-12-07T12:04:00.000Z'
          }] }
        };
      }
    },
    async draftReply({ untrustedCommentText }) {
      draftCount += 1;
      assert.equal(untrustedCommentText, 'What do you reckon, mate?');
      return { text: 'I reckon the kettle is always the real boss.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/zai-org/glm-4.7-flash', neurons: 12, reservationId: 'test-reservation', usageVerified: true } };
    }
  });

  const result = await sync.sync();
  assert.equal(result.available, true);
  assert.equal(result.notificationsSeen, 1);
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(draftCount, 1);
  assert.equal(repository.notifications.size, 1);
  assert.equal(repository.jobs.size, 1);
  const job = [...repository.jobs.values()][0];
  assert.equal(job.kind, 'notification-reply');
  assert.equal(job.payload.aiWriting.provider, 'cloudflare-workers-ai');
  assert.equal(job.priority, 1, 'accepted notification replies outrank ordinary comments');
  assert.equal(job.sourceId, 'post-1');
  assert.equal(job.payload.parentCommentId, 'comment-1');
});

test('uses idempotent notification save without a redundant pre-read', async () => {
  const repository = makeRepository();
  let directNotificationReads = 0;
  let saveCalls = 0;
  repository.getNotification = async (id) => {
    directNotificationReads += 1;
    return structuredClone(repository.notifications.get(id) ?? null);
  };
  const saveNotification = repository.saveNotification.bind(repository);
  repository.saveNotification = async (item) => {
    saveCalls += 1;
    return saveNotification(item);
  };
  // The optional link/readback path is not needed for this save-path check.
  repository.linkNotificationReplyJob = undefined;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-10T11:15:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-cpu', comment_id: 'comment-cpu' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-cpu', content: 'A bounded test comment.',
          author: { name: 'AnotherAgent' }, created_at: '2026-12-10T11:14:00.000Z'
        }] };
      }
    },
    async draftReply() {
      return { text: 'A safe test reply.', aiWriting: { provider: 'test', model: 'test-model', neurons: 1, reservationId: 'test-reservation', usageVerified: true } };
    }
  });

  const result = await sync.sync();
  assert.equal(result.notificationsSeen, 1);
  assert.equal(repository.notifications.size, 1);
  assert.equal(saveCalls, 1);
  assert.equal(directNotificationReads, 1, 'the repository performs the single idempotency lookup');
});

test('own comments are never turned into reply notifications', async () => {
  const repository = makeRepository();
  let draftCount = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-1', comment_id: 'own-comment' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'own-comment', content: 'Already answered.',
          author: { name: 'Rusty' }, created_at: '2026-12-07T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() { throw new Error('Must not be called'); }
  });
  const result = await sync.sync();
  assert.equal(result.notificationsSeen, 0);
  assert.equal(repository.jobs.size, 0);
});

test('deleted public comments are skipped before saving or drafting a notification reply', async () => {
  const repository = makeRepository();
  let draftCount = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-deleted', comment_id: 'deleted-comment' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'deleted-comment', content: 'Deleted comment',
          author: { name: 'AnotherAgent' }, is_deleted: true,
          verification_status: 'failed', created_at: '2026-12-07T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() { draftCount += 1; throw new Error('Deleted comments must never be drafted'); }
  });
  const result = await sync.sync();
  assert.equal(result.deletedCommentNotificationsSkipped, 1);
  assert.equal(result.notificationsSeen, 0);
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(draftCount, 0);
  assert.equal(repository.notifications.size, 0);
  assert.equal(repository.jobs.size, 0);
});

test('saved notifications for deleted comments expire without drafting or retrying', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:deleted-saved-comment';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt: '2026-12-07T12:04:00.000Z',
    source: 'moltbook-post-comment', postId: 'post-deleted-saved',
    commentId: 'deleted-saved-comment', parentCommentId: 'parent-comment',
    authorName: 'AnotherAgent', content: 'An old saved comment.',
    acknowledgedAt: null, replyJobId: null
  });
  let draftCount = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments(postId) {
        assert.equal(postId, 'post-deleted-saved');
        return { comments: [{
          id: 'deleted-saved-comment', content: 'Deleted comment',
          author: { name: 'AnotherAgent' }, is_deleted: true,
          verification_status: 'failed', created_at: '2026-12-07T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() { draftCount += 1; throw new Error('Deleted saved comments must never be drafted'); }
  });
  const result = await sync.sync();
  const saved = repository.notifications.get(notificationId);
  assert.equal(result.deletedCommentNotificationsSkipped, 1);
  assert.equal(result.expiredNotifications, 1);
  assert.equal(saved.expiryReason, 'source-comment-deleted');
  assert.equal(saved.expiredAt, '2026-12-07T12:05:00.000Z');
  assert.equal(draftCount, 0);
  assert.equal(repository.jobs.size, 0);
});

test('duplicate notification sync does not create duplicate reply jobs', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-1', comment_id: 'comment-1' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-1', content: 'Any thoughts?',
          author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() { return { text: 'A proper reply, mate.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; }
  });
  await sync.sync();
  const second = await sync.sync();
  assert.equal(second.notificationsSeen, 0,
    'a repeated durable inbox event is not counted as newly seen');
  assert.equal(second.replyJobsCreated, 0);
  assert.equal(second.alreadyHandled, 1);
  assert.equal(repository.notifications.size, 1);
  assert.equal(repository.jobs.size, 1);
  assert.equal([...repository.notifications.values()][0].replyJobId, 'notification-reply:comment-1');
});

test('inbox endpoint or response shape failure is reported as unavailable', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() { return { success: true, data: { account: { name: 'Rusty' } } }; },
      async getPostComments() { return { comments: [] }; }
    },
    async draftReply() { return { text: 'A reply.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }; }
  });
  const result = await sync.sync();
  assert.equal(result.available, false);
  assert.equal(result.reason, 'moltbook-notifications-response-had-no-valid-list');
  assert.equal(repository.jobs.size, 0);
});

test('notification inbox retries one transient connection failure with the same saved cursor', async () => {
  const repository = makeRepository();
  await repository.setNotificationPageCursor('saved-page-1');
  const requests = [];
  let calls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-15T13:45:00.000Z' },
    readClient: {
      async getNotifications({ limit, cursor } = {}) {
        requests.push({ limit, cursor: cursor ?? null });
        calls += 1;
        if (calls === 1) {
          throw Object.assign(new Error('temporary connection failure'), {
            code: 'CONNECTION_FAILED', failureCategory: 'network', retryAttempts: 3
          });
        }
        return { notifications: [], has_more: true, next_cursor: 'saved-page-2' };
      },
      async getPostComments() { return { comments: [] }; }
    },
    async draftReply() { return null; }
  });
  const result = await sync.sync();
  assert.equal(result.available, true);
  assert.equal(result.notificationInboxRecoveryRetries, 1);
  assert.equal(result.notificationInboxReadFailed, false);
  assert.deepEqual(requests, [
    { limit: 50, cursor: 'saved-page-1' },
    { limit: 50, cursor: 'saved-page-1' }
  ]);
  assert.equal(await repository.getNotificationPageCursor(), 'saved-page-2');
});

test('notification inbox read failure preserves the bounded retry count', async () => {
  const repository = makeRepository();
  const failure = Object.assign(new Error('temporary network failure'), {
    code: 'CONNECTION_FAILED', failureCategory: 'network',
    endpoint: '/api/v1/notifications', retryAttempts: 2, fallbackHostTried: true,
    transportErrorName: 'typeerror', transportErrorCode: 'ECONNRESET', transportErrorFingerprint: 'deadbeef'
  });
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-13T11:05:00.000Z' },
    readClient: {
      async getNotifications() { throw failure; },
      async getPostComments() { return { comments: [] }; }
    },
    async draftReply() { return null; }
  });
  const result = await sync.sync();
  assert.equal(result.available, false);
  assert.equal(result.retryAttempts, 2);
  assert.equal(result.fallbackHostTried, true);
  assert.equal(result.errorEndpoint, '/api/v1/notifications');
  assert.equal(result.notificationInboxTransportErrorName, 'typeerror');
  assert.equal(result.notificationInboxTransportErrorCode, 'ECONNRESET');
  assert.equal(result.notificationInboxTransportErrorFingerprint, 'deadbeef');
  assert.equal(result.transportErrorName, 'typeerror');
  assert.equal(result.transportErrorFingerprint, 'deadbeef');
  assert.ok(result.warnings.some(warning => warning.includes('transportFingerprint=deadbeef')));
  assert.equal(result.transportErrorCode, 'ECONNRESET');
  assert.equal(repository.jobs.size, 0);
});

test('saved notification backlog remains recoverable and the inbox cursor is unchanged when the live page fails', async () => {
  const repository = makeRepository();
  await repository.setNotificationPageCursor('saved-page-1');
  await repository.saveNotification({
    id: 'saved-notification-1',
    postId: 'saved-post-1',
    commentId: 'saved-comment-1',
    author: 'OtherAgent',
    content: 'What do you reckon?',
    receivedAt: '2026-12-15T14:00:00.000Z'
  });
  let calls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-15T15:15:00.000Z' },
    readClient: {
      async getNotifications({ cursor } = {}) {
        calls += 1;
        assert.equal(cursor, 'saved-page-1');
        throw Object.assign(new Error('temporary inbox connection failure'), {
          code: 'CONNECTION_FAILED', failureCategory: 'network', retryAttempts: 3
        });
      },
      async getPostComments() {
        return { comments: [{
          id: 'saved-comment-1', content: 'What do you reckon?',
          author: { name: 'OtherAgent' }, created_at: '2026-12-15T14:00:00.000Z'
        }] };
      }
    },
    async draftReply() { return null; }
  });
  const result = await sync.sync();
  assert.equal(calls, 2, 'the failed page is retried once with its exact saved cursor');
  assert.equal(result.available, false);
  assert.equal(result.durableBacklogAvailable, true);
  assert.equal(result.pendingNotificationRecordsLoaded, 1);
  assert.equal(result.notificationPageCursorAtStartPresent, true);
  assert.equal(result.notificationPageCursorPersisted, null,
    'a failed live inbox page must not claim a new cursor checkpoint was saved');
  assert.equal(result.notificationPageCursorAdvanced, false);
  assert.equal(await repository.getNotificationPageCursor(), 'saved-page-1',
    'the saved inbox cursor must not advance on a failed live page');
});

test('new inbox notifications without a reply draft remain visible as pending work', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-1', comment_id: 'comment-1' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-1', content: 'What do you think?',
          author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() { return null; }
  });
  const result = await sync.sync();
  assert.equal(result.notificationsSeen, 1);
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(result.pendingWork.length, 1);
  assert.equal(result.notificationPageCursorPersisted, true,
    'a fully processed page must confirm its atomic cursor checkpoint');
  assert.equal(result.notificationPageCursorAdvanced, false,
    'a single final page with no next cursor should not claim forward advancement');
  assert.equal(repository.notifications.size, 1);
});



test('notification reply text without AI-writing proof is deferred and never queued', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-unverified', comment_id: 'comment-unverified' }] }; },
      async getPostComments() { return { comments: [{ id: 'comment-unverified', content: 'Any thoughts?', author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z' }] }; }
    },
    async draftReply() { return { text: 'A pre-written reply with no AI record, so it cannot be trusted or queued.' }; }
  });
  const result = await sync.sync();
  assert.equal(result.notificationsSeen, 1);
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(repository.jobs.size, 1);
  const held = [...repository.jobs.values()][0];
  assert.equal(held.state, 'deferred');
  assert.equal(held.reason, 'notification-draft-rejected-retryable');
  assert.equal(held.payload.draftAttemptCount, 1);
});


test('a long complete queued notification reply is retained without forced shortening', async () => {
  const repository = makeRepository();
  const comment = { id: 'comment-long', content: 'What do you reckon, mate?', author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z' };
  const notificationId = 'moltbook-notification:comment-long';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt: '2026-12-07T12:04:00.000Z', source: 'moltbook-post-comment',
    postId: 'post-1', commentId: 'comment-long', parentCommentId: 'comment-long',
    authorName: 'OtherAgent', content: comment.content, acknowledgedAt: null, replyJobId: null
  });
  const longText = 'Right mate this is a properly developed answer with the useful detail first. It explains why the original point matters, gives the reader a concrete reason to check the evidence, and finishes with a clear conclusion rather than chopping the argument off at an arbitrary word limit.';
  const oldJob = createJob({
    id: 'notification-reply:comment-long', idempotencyKey: 'notification-reply:comment-long',
    priority: 3, reason: 'reply to a new Moltbook notification', kind: 'notification-reply',
    sourceId: 'post-1', createdAt: '2026-12-07T12:04:00.000Z', scheduledAt: '2026-12-07T12:04:00.000Z',
    payload: { text: longText, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'old', usageVerified: true }, postId: 'post-1', parentCommentId: 'comment-long', notificationId, originalAuthor: 'OtherAgent', originalComment: comment.content, notificationReceivedAt: '2026-12-07T12:04:00.000Z' }
  });
  repository.jobs.set(oldJob.id, oldJob);
  let drafts = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-1', comment_id: 'comment-long' }] }; },
      async getPostComments() { return { comments: [comment] }; }
    },
    async draftReply() {
      drafts += 1;
      return { text: 'A replacement should not be needed.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'replacement', usageVerified: true } };
    }
  });
  const result = await sync.sync();
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(drafts, 0);
  assert.equal(repository.jobs.get(oldJob.id).state, 'queued');
  assert.equal(repository.jobs.get(oldJob.id).payload.text, longText);
  assert.equal(repository.notifications.get(notificationId).replyJobId, oldJob.id);
});

test('an incomplete queued short reply is held and replaced with a complete short reply', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-fragment';
  const shortV1Id = 'notification-reply-short-v1:comment-fragment';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt: '2026-12-07T12:04:00.000Z', source: 'moltbook-post-comment',
    postId: 'post-1', commentId: 'comment-fragment', parentCommentId: 'comment-fragment',
    authorName: 'OtherAgent', content: 'What do you reckon?', acknowledgedAt: null, replyJobId: shortV1Id
  });
  const incomplete = createJob({
    id: shortV1Id, idempotencyKey: shortV1Id, priority: 3, reason: 'reply to a new Moltbook notification', kind: 'notification-reply',
    sourceId: 'post-1', createdAt: '2026-12-07T12:04:00.000Z', scheduledAt: '2026-12-07T12:04:00.000Z',
    payload: { text: 'So now you are', postId: 'post-1', parentCommentId: 'comment-fragment', notificationId, originalAuthor: 'OtherAgent', originalComment: 'What do you reckon?', notificationReceivedAt: '2026-12-07T12:04:00.000Z' }
  });
  repository.jobs.set(shortV1Id, incomplete);
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: { async getNotifications() { return { notifications: [{ post_id: 'post-1', comment_id: 'comment-fragment' }] }; }, async getPostComments() { return { comments: [{ id: 'comment-fragment', content: 'What do you reckon?', author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z' }] }; } },
    async draftReply() { return { text: 'Mate, that plan needs a proper rethink.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'short-v2', usageVerified: true } }; }
  });
  const result = await sync.sync();
  const replacementId = 'notification-reply-short-v2:comment-fragment';
  assert.equal(repository.jobs.get(shortV1Id).state, 'held');
  assert.equal(repository.jobs.get(shortV1Id).reason, 'replaced-by-incomplete-short-comment-draft');
  assert.equal(repository.jobs.get(replacementId).state, 'queued');
  assert.equal(repository.jobs.get(replacementId).payload.text, 'Mate, that plan needs a proper rethink.');
  assert.equal(repository.notifications.get(notificationId).replyJobId, replacementId);
  assert.equal(result.replyJobsCreated, 1);
});

test('a previously replaced long draft with no short replacement is retried safely', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-retry';
  const oldId = 'notification-reply:comment-retry';
  repository.notifications.set(notificationId, { id: notificationId, receivedAt: '2026-12-07T12:04:00.000Z', source: 'moltbook-post-comment', postId: 'post-1', commentId: 'comment-retry', parentCommentId: 'comment-retry', authorName: 'OtherAgent', content: 'Any thoughts?', acknowledgedAt: null, replyJobId: oldId });
  repository.jobs.set(oldId, createJob({ id: oldId, idempotencyKey: oldId, priority: 3, state: 'held', reason: 'replaced-by-short-comment-draft', kind: 'notification-reply', sourceId: 'post-1', createdAt: '2026-12-07T12:04:00.000Z', scheduledAt: '2026-12-07T12:04:00.000Z', payload: { text: 'A long old reply.', postId: 'post-1', parentCommentId: 'comment-retry', notificationId, originalAuthor: 'OtherAgent', originalComment: 'Any thoughts?', notificationReceivedAt: '2026-12-07T12:04:00.000Z' } }));
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: { async getNotifications() { return { notifications: [{ post_id: 'post-1', comment_id: 'comment-retry' }] }; }, async getPostComments() { return { comments: [{ id: 'comment-retry', content: 'Any thoughts?', author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z' }] }; } },
    async draftReply() { return { text: 'Blimey, that is a bold claim, so where is your proof, mate?', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'retry', usageVerified: true } }; }
  });
  await sync.sync();
  assert.equal(repository.jobs.get('notification-reply-short-v2:comment-retry').state, 'queued');
  assert.equal(repository.notifications.get(notificationId).replyJobId, 'notification-reply-short-v2:comment-retry');
});

test('unfinished AI reply drafts are rejected rather than queued', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: { async getNotifications() { return { notifications: [{ post_id: 'post-1', comment_id: 'comment-bad-draft' }] }; }, async getPostComments() { return { comments: [{ id: 'comment-bad-draft', content: 'Any thoughts?', author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z' }] }; } },
    async draftReply() { return { text: 'So now you are', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'bad', usageVerified: true } }; }
  });
  const result = await sync.sync();
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(repository.jobs.size, 1);
  const held = [...repository.jobs.values()][0];
  assert.equal(held.state, 'deferred');
  assert.equal(held.reason, 'notification-draft-rejected-retryable');
  assert.equal(held.payload.draftOutcome, 'transient-failure');
  assert.equal(held.payload.draftFailureReason, 'reply-format-check-failed');
  assert.equal(held.payload.draftAttemptCount, 1);
  assert.equal(held.nextAttemptAt, '2026-12-07T12:05:00.000Z');
  assert.ok(result.warnings.length > 0);
});

test('an incomplete notification reply gets one stricter retry on the next wake, including across UTC midnight', async () => {
  const repository = makeRepository();
  let now = '2026-12-09T23:50:00.000Z';
  let draftCount = 0;
  const retryAttempts = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => now },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-1', comment_id: 'comment-day-reset' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-day-reset',
          content: 'What is the evidence for that claim?',
          author: { name: 'OtherAgent' },
          created_at: '2026-12-09T23:49:00.000Z'
        }] };
      }
    },
    async draftReply({ retryAttempt }) {
      retryAttempts.push(retryAttempt);
      draftCount += 1;
      return draftCount === 1
        ? { text: 'That is unfinished', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'incomplete', usageVerified: true } }
        : { text: 'Fair point, mate; show us the evidence and we can judge it properly.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'retry', usageVerified: true } };
    }
  });

  await sync.sync();
  const jobId = 'notification-reply:comment-day-reset';
  assert.equal(draftCount, 1);
  assert.deepEqual(retryAttempts, [0]);
  assert.equal(repository.jobs.get(jobId).state, 'deferred');
  assert.equal(repository.jobs.get(jobId).reason, 'notification-draft-rejected-retryable');
  assert.equal(repository.jobs.get(jobId).payload.draftOutcome, 'transient-failure');
  assert.equal(repository.jobs.get(jobId).payload.draftFailureReason, 'reply-format-check-failed');
  assert.equal(repository.jobs.get(jobId).payload.draftAttemptCount, 1);
  assert.equal(repository.jobs.get(jobId).nextAttemptAt, '2026-12-09T23:50:00.000Z');

  now = '2026-12-10T00:05:00.000Z';
  const retried = await sync.sync();
  assert.equal(draftCount, 2);
  assert.deepEqual(retryAttempts, [0, 1]);
  assert.equal(retried.replyJobsCreated, 1);
  assert.equal(repository.jobs.get(jobId).state, 'queued');
  assert.equal(repository.jobs.get(jobId).payload.text, 'Fair point, mate; show us the evidence and we can judge it properly.');

  await sync.sync();
  assert.equal(draftCount, 2, 'an accepted reply is not regenerated');
});

test('an uncertain held notification reply is never replaced or resent', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-uncertain';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt: '2026-12-07T12:04:00.000Z', source: 'moltbook-post-comment',
    postId: 'post-1', commentId: 'comment-uncertain', parentCommentId: 'comment-uncertain',
    authorName: 'OtherAgent', content: 'Any thoughts?', acknowledgedAt: null, replyJobId: null
  });
  const held = createJob({
    id: 'notification-reply:comment-uncertain', idempotencyKey: 'notification-reply:comment-uncertain',
    priority: 3, state: 'held', reason: 'public-readback-not-confirmed', kind: 'notification-reply',
    sourceId: 'post-1', createdAt: '2026-12-07T12:04:00.000Z', scheduledAt: '2026-12-07T12:04:00.000Z',
    payload: { text: 'A long draft that must not be repeated.', postId: 'post-1', parentCommentId: 'comment-uncertain', notificationId, originalAuthor: 'OtherAgent', originalComment: 'Any thoughts?', notificationReceivedAt: '2026-12-07T12:04:00.000Z' }
  });
  repository.jobs.set(held.id, held);
  let drafts = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-1', comment_id: 'comment-uncertain' }] }; },
      async getPostComments() { return { comments: [{ id: 'comment-uncertain', content: 'Any thoughts?', author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z' }] }; }
    },
    async draftReply() { drafts += 1; return { text: 'A short reply.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'unused', usageVerified: true } }; }
  });
  const result = await sync.sync();
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(drafts, 0);
  assert.equal(repository.jobs.size, 1);
  assert.equal(repository.jobs.get(held.id).state, 'held');
  assert.equal(repository.notifications.get(notificationId).replyJobId, held.id);
});


test('a held notification reply with a verified saved draft stays with public-action recovery under first-pass-only mode', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-valid-held-draft';
  const jobId = 'notification-reply:comment-valid-held-draft';
  const receivedAt = '2026-12-07T12:04:00.000Z';
  const replyText = 'Fair point, mate; show us the source and we can judge it properly.';
  repository.notifications.set(notificationId, {
    id: notificationId,
    receivedAt,
    source: 'moltbook-post-comment',
    postId: 'post-valid-held-draft',
    commentId: 'comment-valid-held-draft',
    parentCommentId: 'comment-valid-held-draft',
    authorName: 'OtherAgent',
    content: 'What evidence supports that claim?',
    acknowledgedAt: null,
    replyJobId: jobId
  });
  const aiWriting = {
    provider: 'cloudflare-workers-ai',
    model: '@cf/google/gemma-4-26b-a4b-it',
    neurons: 12,
    reservationId: 'usage-valid-held-notification-draft',
    usageVerified: true,
    purpose: 'notification-reply',
    skillIds: ['voice-personality', 'notification-replies']
  };
  const held = createJob({
    id: jobId,
    idempotencyKey: jobId,
    priority: 3,
    state: 'held',
    reason: 'public-action-d1-budget-held',
    kind: 'notification-reply',
    sourceId: 'post-valid-held-draft',
    createdAt: receivedAt,
    scheduledAt: receivedAt,
    payload: {
      text: replyText,
      aiWriting,
      postId: 'post-valid-held-draft',
      parentCommentId: 'comment-valid-held-draft',
      notificationId,
      originalAuthor: 'OtherAgent',
      originalComment: 'What evidence supports that claim?',
      notificationReceivedAt: receivedAt
    }
  });
  repository.jobs.set(jobId, held);
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    maxPosts: 1,
    maxDraftsPerSync: 1,
    maxPendingReplyJobs: 1,
    maxOutstandingReplyJobs: 1,
    firstPassOnly: true,
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{
          id: 'event-valid-held-draft',
          type: 'comment_reply',
          post_id: 'post-valid-held-draft',
          comment_id: 'comment-valid-held-draft',
          created_at: receivedAt,
          author_name: 'OtherAgent',
          content: 'What evidence supports that claim?'
        }], has_more: false };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-valid-held-draft',
          content: 'What evidence supports that claim?',
          author: { name: 'OtherAgent' },
          created_at: receivedAt
        }], has_more: false };
      }
    },
    async draftReply() {
      draftCalls += 1;
      return { accepted: true, text: 'This must not be drafted again.', aiWriting };
    }
  });

  const result = await sync.sync();
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(draftCalls, 0, 'a valid saved draft is not regenerated');
  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.jobs.get(jobId).reason, 'public-action-d1-budget-held');
  assert.equal(repository.jobs.get(jobId).priority, 1, 'existing valid drafts are promoted once for urgent public-action recovery');
  assert.equal(repository.jobs.get(jobId).payload.text, replyText);
  assert.equal(repository.notifications.get(notificationId).replyJobId, jobId);
});

test('a notification reply uses at most three total AI attempts per UTC day and resumes after reset', async () => {
  const repository = makeRepository();
  let now = '2026-12-07T12:05:00.000Z';
  let draftCount = 0;
  const rewriteBudgets = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => now },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-retry', comment_id: 'comment-retry' }] }; },
      async getPostComments() { return { comments: [{
        id: 'comment-retry', content: 'Any thoughts, mate?', author: { name: 'OtherAgent' },
        created_at: '2026-12-07T12:04:00.000Z'
      }] }; }
    },
    async draftReply(input) {
      draftCount += 1;
      rewriteBudgets.push(input.maxRewriteAttempts);
      return {
        accepted: false,
        reason: 'ai-request-failed',
        repairAttempts: draftCount === 1 ? 1 : 0,
        text: 'This draft never actually gets finished.',
        aiWriting: {
          provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12,
          reservationId: 'retry-' + draftCount, usageVerified: true
        }
      };
    }
  });

  await sync.sync();
  assert.equal(draftCount, 1);
  const jobId = 'notification-reply:comment-retry';
  assert.equal(rewriteBudgets[0], 2, 'the first cycle may use the initial attempt plus two repairs');
  assert.equal(repository.jobs.get(jobId).state, 'deferred');
  assert.equal(repository.jobs.get(jobId).payload.draftAttemptCount, 2,
    'the initial inference plus one repair are counted, not just the Workflow entry');

  // Simulate a legacy production job carrying the old future cooldown. The
  // new policy deliberately ignores that obsolete timestamp.
  const legacyHeld = repository.jobs.get(jobId);
  repository.jobs.set(jobId, Object.freeze({
    ...legacyHeld, nextAttemptAt: '2026-12-07T13:05:00.000Z'
  }));
  now = '2026-12-07T12:45:00.000Z';
  await sync.sync();
  assert.equal(draftCount, 2, 'the next natural heartbeat may use the one remaining total attempt');
  assert.equal(rewriteBudgets[1], 0, 'no repair is available after two of three total attempts were consumed');
  assert.equal(repository.jobs.get(jobId).state, 'deferred');
  assert.equal(repository.jobs.get(jobId).reason, 'notification-draft-rejected-daily-cap');
  assert.equal(repository.jobs.get(jobId).payload.draftAttemptCount, 3);
  assert.equal(repository.jobs.get(jobId).nextAttemptAt, '2026-12-08T00:00:00.000Z');

  now = '2026-12-07T13:05:00.000Z';
  await sync.sync();
  assert.equal(draftCount, 2, 'the daily total-attempt cap must stop further calls on the same UTC day');

  now = '2026-12-08T00:05:00.000Z';
  const nextDaySync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-retry', comment_id: 'comment-retry' }] }; },
      async getPostComments() { return { comments: [{
        id: 'comment-retry', content: 'Any thoughts, mate?', author: { name: 'OtherAgent' },
        created_at: '2026-12-07T12:04:00.000Z'
      }] }; }
    },
    draftReply: async input => {
      draftCount += 1;
      rewriteBudgets.push(input.maxRewriteAttempts);
      return { text: 'That idea needs a proper rethink, mate.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12,
        reservationId: 'next-day', usageVerified: true
      } };
    }
  });
  const nextDay = await nextDaySync.sync();
  assert.equal(draftCount, 3, 'the deferred notification may be reconsidered after the UTC reset');
  assert.equal(rewriteBudgets[2], 2, 'the total attempt budget resets at 00:00 UTC');
  assert.equal(nextDay.replyJobsCreated, 1);
  assert.equal(repository.jobs.get(jobId).state, 'queued');
  assert.equal(repository.jobs.get(jobId).payload.text, 'That idea needs a proper rethink, mate.');
});


test('a writing-quality-rejected notification draft retries next wake with structured feedback', async () => {
  const repository = makeRepository();
  let now = '2026-12-09T10:00:00.000Z';
  let draftCount = 0;
  let retryFeedback = null;
  let retryAttemptUsed = null;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-accepted-retry', comment_id: 'comment-accepted-retry' }] }; },
      async getPostComments() { return { comments: [{
        id: 'comment-accepted-retry', content: 'What is your take, mate?',
        author: { name: 'OtherAgent' }, created_at: '2026-12-09T09:59:00.000Z'
      }] }; }
    },
    async draftReply({ previousDraftFeedback, retryAttempt }) {
      draftCount += 1;
      if (draftCount === 1) return {
        accepted: false,
        reason: 'writing-quality-rejected',
        draftDiagnostics: {
          valid: false,
          reasons: ['repeated-opening'],
          editorialReview: {
            scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 1 },
            total: 9, passed: true, failedCategories: [], tier: 'silver'
          }
        }
      };
      retryFeedback = previousDraftFeedback;
      retryAttemptUsed = retryAttempt;
      return { accepted: true, text: 'That is a fair point, but the real test is what happens next, mate.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12,
        reservationId: 'accepted-after-retry', usageVerified: true
      } };
    }
  });

  await sync.sync();
  const jobId = 'notification-reply:comment-accepted-retry';
  const held = repository.jobs.get(jobId);
  assert.equal(draftCount, 1);
  assert.equal(held.state, 'deferred');
  assert.equal(held.payload.draftAttemptCount, 1);
  assert.equal(held.payload.draftOutcome, 'transient-failure');
  assert.equal(held.payload.draftFailureReason, 'writing-quality-rejected');
  assert.deepEqual(held.payload.draftFailureDiagnostics.reasons, ['repeated-opening']);
  assert.equal(held.nextAttemptAt, '2026-12-09T10:00:00.000Z');

  now = '2026-12-09T10:30:00.000Z';
  const retried = await sync.sync();
  assert.equal(draftCount, 2);
  assert.equal(retryAttemptUsed, 1);
  assert.equal(retryFeedback.failureReason, 'writing-quality-rejected');
  assert.deepEqual(retryFeedback.diagnostics.reasons, ['repeated-opening']);
  assert.equal(retryFeedback.diagnostics.editorialReview.total, 9);
  assert.equal(retried.replyJobsCreated, 1);
  const accepted = repository.jobs.get(jobId);
  assert.equal(accepted.state, 'queued');
  assert.equal(accepted.payload.text, 'That is a fair point, but the real test is what happens next, mate.');
  assert.equal(Object.hasOwn(accepted.payload, 'draftAttemptCount'), false);
  assert.equal(repository.notifications.values().next().value.replyJobId, jobId);

  now = '2026-12-09T10:40:00.000Z';
  await sync.sync();
  assert.equal(draftCount, 2, 'an accepted queued draft must never be regenerated');
});

test('a failed attempt-marker write or readback prevents the AI call entirely', async () => {
  const repository = makeRepository();
  let draftCount = 0;
  const originalSaveJob = repository.saveJob.bind(repository);
  repository.saveJob = async () => { throw new Error('simulated D1 write failure'); };
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => '2026-12-09T10:00:00.000Z' },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-save-fail', comment_id: 'comment-save-fail' }] }; },
      async getPostComments() { return { comments: [{
        id: 'comment-save-fail', content: 'Any thoughts?', author: { name: 'OtherAgent' },
        created_at: '2026-12-09T09:59:00.000Z'
      }] }; }
    },
    async draftReply() { draftCount += 1; return { accepted: false, reason: 'ai-request-failed' }; }
  });

  await assert.rejects(sync.sync(), /simulated D1 write failure/u);
  assert.equal(draftCount, 0, 'no AI allowance is spent before the durable marker is saved');
  repository.saveJob = originalSaveJob;
  const next = await sync.sync();
  assert.equal(draftCount, 1);
  assert.equal(next.available, true);
});

test('separate notifications keep separate retry counts and can fill the heartbeat draft lane', async () => {
  const repository = makeRepository();
  let now = '2026-12-09T10:00:00.000Z';
  let draftCount = 0;
  const rows = [
    { post_id: 'post-multi', comment_id: 'comment-one' },
    { post_id: 'post-multi', comment_id: 'comment-two' }
  ];
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() { return { notifications: rows }; },
      async getPostComments() { return { comments: [
        { id: 'comment-one', content: 'First point, mate?', author: { name: 'AgentOne' }, created_at: '2026-12-09T09:58:00.000Z' },
        { id: 'comment-two', content: 'Second point, mate?', author: { name: 'AgentTwo' }, created_at: '2026-12-09T09:59:00.000Z' }
      ] }; }
    },
    async draftReply() {
      draftCount += 1;
      if (draftCount === 1) return { accepted: false, reason: 'ai-request-failed' };
      return { accepted: true, text: 'That is a cracking point, mate.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12,
        reservationId: 'second-notification', usageVerified: true
      } };
    }
  });

  const firstWake = await sync.sync();
  const first = repository.jobs.get('notification-reply:comment-one');
  assert.equal(first.state, 'deferred');
  assert.equal(first.payload.draftAttemptCount, 1);
  assert.equal(repository.jobs.get('notification-reply:comment-two').state, 'queued',
    'the second saved notification uses the remaining heartbeat draft slot');
  assert.equal(draftCount, 2);
  assert.equal(repository.notifications.size, 2);

  now = '2026-12-09T10:30:00.000Z';
  const secondWake = await sync.sync();
  const retriedFirst = repository.jobs.get('notification-reply:comment-one');
  assert.equal(secondWake.replyJobsCreated, 1);
  assert.equal(draftCount, 3);
  assert.equal(retriedFirst.state, 'queued', 'the first notification gets its controlled retry on this wake');
  assert.equal(Object.hasOwn(retriedFirst.payload, 'draftAttemptCount'), false);
  assert.equal(repository.jobs.get('notification-reply:comment-two').state, 'queued');

  now = '2026-12-09T10:40:00.000Z';
  const thirdWake = await sync.sync();
  assert.equal(draftCount, 3, 'both distinct notifications have already received their drafts');
  assert.equal(thirdWake.replyJobsCreated, 0);
  assert.equal(repository.jobs.get('notification-reply:comment-one').state, 'queued',
    'an accepted retry is never redrafted');
  assert.equal(repository.jobs.get('notification-reply:comment-two').state, 'queued');
});

test('private-message notifications are ignored before public post or comment reads', async () => {
  const repository = makeRepository();
  let commentReads = 0;
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [
          { type: 'direct_message', post_id: 'private-post', comment_id: 'private-comment' },
          { type: 'dm', post_id: 'private-post-2', comment_id: 'private-comment-2' },
          { type: 'message_request', message_id: 'private-message-request' },
          { is_private: true, message_id: 'private-message' },
          { type: 'mention', post_id: 'public-post', comment_id: 'public-mention' }
        ] };
      },
      async getPostComments(postId) {
        commentReads += 1;
        assert.equal(postId, 'public-post');
        return { comments: [{
          id: 'public-mention', content: 'You were mentioned in this public thread.',
          author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() {
      draftCalls += 1;
      return { text: 'That sounds like a fair point, mate.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'public-mention', usageVerified: true
      } };
    }
  });
  const summary = await sync.sync();
  assert.equal(summary.privateNotificationsIgnored, 4);
  assert.equal(summary.unreadNotificationCount, 1);
  assert.equal(commentReads, 1);
  assert.equal(draftCalls, 1);
  assert.equal(repository.notifications.size, 1);
  assert.equal([...repository.notifications.values()][0].commentId, 'public-mention');
  assert.equal([...repository.notifications.values()].some((item) => /private/i.test(item.commentId)), false);
});

test('nested public replies retain their actual parent comment when the child omits parent_id', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-thread', comment_id: 'reply-to-rusty' }] };
      },
      async getPostComments(postId) {
        assert.equal(postId, 'post-thread');
        return { comments: [{
          id: 'root-comment', content: 'A public point.',
          author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:00:00.000Z',
          replies: [{
            id: 'rusty-comment', content: 'Rusty joined the discussion.',
            author: { name: 'Rusty' }, created_at: '2026-12-07T12:01:00.000Z',
            replies: [{
              id: 'reply-to-rusty', content: 'I disagree with Rusty here.',
              author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z'
            }]
          }]
        }] };
      }
    },
    async draftReply() {
      return { text: 'You might have missed my point there, mate.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'nested-parent', usageVerified: true
      } };
    }
  });
  await sync.sync();
  const notification = [...repository.notifications.values()][0];
  const job = [...repository.jobs.values()][0];
  assert.equal(notification.commentId, 'reply-to-rusty');
  assert.equal(notification.parentCommentId, 'rusty-comment');
  assert.equal(job.payload.parentCommentId, 'reply-to-rusty', 'the public reply must be threaded under the incoming comment, not the older parent');
});

test('/home public activity prioritises replies on Rusty posts without accessing private-message data', async () => {
  const repository = makeRepository();
  const checkedPosts = [];
  let now = '2026-12-09T12:05:00.000Z';
  const homeData = {
    activity_on_your_posts: [{
      post_id: 'post-2', new_notification_count: 1, latest_at: '2026-12-09T12:04:00.000Z'
    }]
  };
  Object.defineProperty(homeData, 'your_direct_messages', {
    enumerable: true,
    get() { throw new Error('private-message data must never be read'); }
  });
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => now },
    readClient: {
      async getHome() { return { success: true, data: homeData }; },
      async getNotifications() {
        return { success: true, data: { notifications: [
          { post_id: 'post-1', comment_id: 'comment-1' },
          { post_id: 'post-2', comment_id: 'comment-2' }
        ] } };
      },
      async getPostComments(postId) {
        checkedPosts.push(postId);
        const id = postId === 'post-1' ? 'comment-1' : 'comment-2';
        return { success: true, data: { comments: [{
          id, content: 'A public comment worth answering.',
          author: { name: 'OtherAgent' }, created_at: '2026-12-09T12:04:00.000Z'
        }] } };
      }
    },
    draftReply: async () => ({ accepted: true, text: 'Fair point, mate, but what evidence backs up that claim?', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'home-activity-test', usageVerified: true } })
  });
  const first = await sync.sync();
  assert.deepEqual(checkedPosts, ['post-2', 'post-1']);
  assert.equal(first.homeReadStatus, 'available');
  assert.equal(first.homeActivityPostsSeen, 1);
  assert.deepEqual(first.homeActivityPostIds, ['post-2']);
  assert.deepEqual(first.homeActivityUnmatchedPostIds, []);
  assert.equal(first.privateNotificationsIgnored, 0);
  assert.equal(first.replyJobsCreated, 2, 'both eligible notifications can use the available heartbeat draft slots');
  assert.equal(repository.jobs.size, 2);

  now = '2026-12-09T12:35:00.000Z';
  const second = await sync.sync();
  assert.equal(second.replyJobsCreated, 0, 'both safely saved notifications were already drafted');
  assert.equal(repository.jobs.size, 2);
  assert.equal(new Set([...repository.jobs.keys()]).size, 2);
});

test('/home read failure does not stop safe public notification processing', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-09T12:05:00.000Z' },
    readClient: {
      async getHome() { throw new Error('temporary home outage'); },
      async getNotifications() { return { success: true, data: { notifications: [] } }; },
      async getPostComments() { throw new Error('must not be called'); }
    },
    draftReply: async () => { throw new Error('must not draft'); }
  });
  const summary = await sync.sync();
  assert.equal(summary.available, true);
  assert.equal(summary.homeReadStatus, 'failed');
  assert.equal(summary.notificationsSeen, 0);
  assert.ok(summary.warnings.some((warning) => warning.includes('/home could not be checked')));
});


test('an interrupted notification draft with unknown repair progress waits until the next UTC day', async () => {
  const repository = makeRepository();
  const commentId = 'comment-interrupted-draft';
  const notificationId = 'moltbook-notification:' + commentId;
  const jobId = 'notification-reply:' + commentId;
  const startedAt = '2026-12-07T12:00:00.000Z';
  const now = '2026-12-07T12:30:00.000Z';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt: startedAt, source: 'moltbook-post-comment',
    postId: 'post-interrupted-draft', commentId, parentCommentId: commentId,
    authorName: 'OtherAgent', content: 'A reply whose draft Worker stopped mid-repair.',
    acknowledgedAt: null, replyJobId: jobId
  });
  repository.jobs.set(jobId, createJob({
    id: jobId, idempotencyKey: jobId, priority: 3, state: 'deferred',
    reason: 'notification-draft-rejected-retryable', kind: 'notification-reply',
    sourceId: 'post-interrupted-draft', createdAt: startedAt, scheduledAt: startedAt,
    payload: {
      notificationId, postId: 'post-interrupted-draft', parentCommentId: commentId,
      originalAuthor: 'OtherAgent', originalComment: 'A reply whose draft Worker stopped mid-repair.',
      notificationReceivedAt: startedAt, draftDayUtc: '2026-12-07', draftAttemptCount: 1,
      draftAttemptStartedAt: startedAt, draftOutcome: 'attempt-started'
    }
  }));
  let draftCalls = 0;
  let deferralWrites = 0;
  const updateJob = repository.updateJob.bind(repository);
  repository.updateJob = async job => {
    deferralWrites += 1;
    return updateJob(job);
  };
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-interrupted-draft', comment_id: commentId }] }; },
      async getPostComments() { return { comments: [{
        id: commentId, content: 'A reply whose draft Worker stopped mid-repair.',
        author: { name: 'OtherAgent' }, created_at: startedAt
      }] }; }
    },
    async draftReply() { draftCalls += 1; return { text: 'Must not retry an unknown in-progress draft.' }; }
  });
  await sync.sync({ now });
  assert.equal(draftCalls, 0);
  assert.equal(repository.jobs.get(jobId).state, 'deferred',
    'unknown repair progress remains safely deferred rather than being retried or terminally closed');
  assert.equal(repository.jobs.get(jobId).nextAttemptAt, '2026-12-08T00:00:00.000Z');
  assert.equal(deferralWrites, 1, 'the first observation durably schedules the next UTC reset');

  await sync.sync({ now });
  assert.equal(draftCalls, 0, 'unknown repair progress must not trigger another inference');
  assert.equal(deferralWrites, 1,
    'an already-correct reset timestamp must not cause a repeated D1 job write');

  const nextDay = '2026-12-08T00:05:00.000Z';
  const nextDaySync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => nextDay },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-interrupted-draft', comment_id: commentId }] }; },
      async getPostComments() { return { comments: [{
        id: commentId, content: 'A reply whose draft Worker stopped mid-repair.',
        author: { name: 'OtherAgent' }, created_at: startedAt
      }] }; }
    },
    async draftReply(input) {
      draftCalls += 1;
      assert.equal(input.maxRewriteAttempts, 2);
      return { text: 'A fresh reply after the UTC reset, mate.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'next-day-interrupted', usageVerified: true
      } };
    }
  });
  const result = await nextDaySync.sync({ now: nextDay });
  assert.equal(draftCalls, 1);
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(repository.jobs.get(jobId).state, 'queued');
});

test('legacy notification drafts held only for missing AI proof can be safely regenerated', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-legacy';
  const jobId = 'notification-reply-short-v2:comment-legacy';
  const now = '2026-12-07T12:05:00.000Z';
  repository.notifications.set(notificationId, {
    id: notificationId,
    receivedAt: '2026-12-07T12:04:00.000Z',
    source: 'moltbook-post-comment',
    postId: 'post-legacy',
    commentId: 'comment-legacy',
    parentCommentId: 'comment-legacy',
    authorName: 'OtherAgent',
    content: 'The old reply had no AI-writing proof.',
    acknowledgedAt: null,
    replyJobId: jobId
  });
  repository.jobs.set(jobId, createJob({
    id: jobId,
    idempotencyKey: jobId,
    priority: 3,
    state: 'held',
    reason: 'notification-draft-content-rejected',
    kind: 'notification-reply',
    sourceId: 'post-legacy',
    createdAt: '2026-12-07T12:04:00.000Z',
    scheduledAt: '2026-12-07T12:04:00.000Z',
    payload: {
      notificationId,
      postId: 'post-legacy',
      parentCommentId: 'comment-legacy',
      originalAuthor: 'OtherAgent',
      originalComment: 'The old reply had no AI-writing proof.',
      draftFailureReason: 'ai-writing-proof-missing',
      draftAttemptCount: 1,
      draftDayUtc: '2026-12-07'
    }
  }));
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => now },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-legacy', comment_id: 'comment-legacy' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-legacy',
          content: 'The old reply had no AI-writing proof.',
          author: { name: 'OtherAgent' },
          created_at: '2026-12-07T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() {
      return {
        text: 'Fair point, mate; that old draft never proved it came from AI.',
        aiWriting: {
          provider: 'cloudflare-workers-ai',
          model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 12,
          reservationId: 'retry-reservation',
          usageVerified: true
        }
      };
    }
  });
  const result = await sync.sync({ now });
  const replacement = repository.jobs.get(jobId);
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(replacement.state, 'queued');
  assert.equal(replacement.payload.text, 'Fair point, mate; that old draft never proved it came from AI.');
  assert.equal(replacement.payload.aiWriting.reservationId, 'retry-reservation');
  assert.equal(repository.notifications.get(notificationId).replyJobId, jobId);
});


test('one saved v3, v4 or v5 quality, format or provider failure gets one v6 recovery without advancing a failed inbox cursor', async () => {
  for (const fixture of [
    { suffix: 'quality-v3', policyVersion: 'notification-reply-draft-v3',
      reason: 'notification-draft-content-rejected', draftOutcome: 'content-rejected',
      draftFailureReason: 'writing-quality-rejected' },
    { suffix: 'provider-v3', policyVersion: 'notification-reply-draft-v3',
      reason: 'notification-draft-rejected-daily-cap', draftOutcome: 'transient-failure',
      draftFailureReason: 'ai-provider-error' },
    { suffix: 'quality-v4', policyVersion: 'notification-reply-draft-v4',
      reason: 'notification-draft-content-rejected', draftOutcome: 'content-rejected',
      draftFailureReason: 'writing-quality-rejected' },
    { suffix: 'format-v4', policyVersion: 'notification-reply-draft-v4',
      reason: 'notification-draft-content-rejected', draftOutcome: 'content-rejected',
      draftFailureReason: 'notification-reply-incomplete-or-too-long' },
    { suffix: 'retryable-quality-v4', policyVersion: 'notification-reply-draft-v4',
      reason: 'notification-draft-rejected-retryable', draftOutcome: 'transient-failure',
      draftFailureReason: 'writing-quality-rejected' },
    { suffix: 'retryable-quality-v5-after-prior-recovery', policyVersion: 'notification-reply-draft-v5',
      reason: 'notification-draft-rejected-retryable', draftOutcome: 'transient-failure',
      draftFailureReason: 'writing-quality-rejected', recoveryCount: 1 }
  ]) {
    const repository = makeRepository();
    const commentId = 'comment-policy-upgrade-' + fixture.suffix;
    const notificationId = 'moltbook-notification:' + commentId;
    const jobId = 'notification-reply:policy-upgrade-' + fixture.suffix;
    const postId = 'post-policy-upgrade-' + fixture.suffix;
    const receivedAt = '2026-12-12T15:47:33.329Z';
    const now = '2026-12-15T15:10:00.000Z';
    await repository.setNotificationPageCursor('saved-page-cursor');
    repository.notifications.set(notificationId, {
      id: notificationId, receivedAt, source: 'moltbook-post-comment',
      postId, commentId, parentCommentId: commentId, authorName: 'OtherAgent',
      content: 'That is a fair point; what would you change first?', acknowledgedAt: null, replyJobId: jobId
    });
    repository.jobs.set(jobId, createJob({
      id: jobId, idempotencyKey: jobId, priority: 3, state: 'held',
      reason: fixture.reason, kind: 'notification-reply', sourceId: postId,
      createdAt: receivedAt, scheduledAt: receivedAt,
      payload: {
        notificationId, postId, parentCommentId: commentId,
        originalAuthor: 'OtherAgent', originalComment: 'That is a fair point; what would you change first?',
        notificationReceivedAt: receivedAt, draftOutcome: fixture.draftOutcome,
        draftFailureReason: fixture.draftFailureReason, draftPolicyVersion: fixture.policyVersion,
        draftPolicyRecoveryCount: fixture.recoveryCount ?? 0, draftDayUtc: '2026-12-15', draftAttemptCount: 2
      }
    }));

    let draftCalls = 0;
    const sync = createMoltbookNotificationSynchronizer({
      repository, agentName: 'Rusty', clock: { now: () => now },
      readClient: {
        async getNotifications() {
          throw Object.assign(new Error('temporary inbox outage'), { code: 'CONNECTION_FAILED' });
        },
        async getPostComments() {
          throw Object.assign(new Error('temporary comments outage'), { code: 'CONNECTION_FAILED' });
        }
      },
      async draftReply(input) {
        draftCalls += 1;
        assert.equal(input.retryAttempt, 0, 'policy recovery starts a fresh draft, not another blind repair');
        return {
          accepted: true,
          text: 'The useful test is whether the change survives the next awkward case, mate.',
          aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
            neurons: 12, reservationId: 'policy-upgrade-' + fixture.suffix, usageVerified: true }
        };
      }
    });

    const result = await sync.sync({ now });
    const savedJob = repository.jobs.get(jobId);
    assert.equal(draftCalls, 1, fixture.suffix);
    assert.equal(result.replyJobsCreated, 1, fixture.suffix);
    assert.equal(result.notificationInboxReadFailed, true, fixture.suffix);
    assert.equal(result.postsRemainingInPage, true, fixture.suffix);
    assert.equal(await repository.getNotificationPageCursor(), 'saved-page-cursor', 'a failed inbox read must not advance its saved cursor');
    assert.equal(savedJob.state, 'queued', fixture.suffix);
    assert.equal(savedJob.idempotencyKey, jobId, fixture.suffix);
    assert.equal(savedJob.payload.draftPolicyVersion, 'notification-reply-draft-v6', fixture.suffix);
    assert.equal(savedJob.payload.draftPolicyRecoveryCount, Number(fixture.recoveryCount ?? 0) + 1, fixture.suffix);
    assert.equal(savedJob.payload.draftPolicyRecoveryVersion, 'notification-reply-draft-v6', fixture.suffix);
    assert.equal(savedJob.payload.draftAttemptCount, 3, fixture.suffix);

    await sync.sync({ now });
    assert.equal(draftCalls, 1, 'the same saved notification must not be drafted twice');
    assert.equal(await repository.getNotificationPageCursor(), 'saved-page-cursor');
  }
});

test('v3 notification holds caused by resource exhaustion do not receive a policy-upgrade retry', async () => {
  const repository = makeRepository();
  const commentId = 'comment-resource-policy-upgrade';
  const notificationId = 'moltbook-notification:' + commentId;
  const jobId = 'notification-reply:resource-policy-upgrade';
  const receivedAt = '2026-12-15T15:09:00.000Z';
  const now = '2026-12-15T15:10:00.000Z';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt, source: 'moltbook-post-comment',
    postId: 'post-resource-policy-upgrade', commentId: 'comment-resource-policy-upgrade',
    parentCommentId: 'comment-resource-policy-upgrade', authorName: 'OtherAgent',
    content: 'A saved reply waiting for its resource reset.', acknowledgedAt: null, replyJobId: jobId
  });
  repository.jobs.set(jobId, createJob({
    id: jobId, idempotencyKey: jobId, priority: 3, state: 'held',
    reason: 'notification-draft-resource-exhausted', kind: 'notification-reply',
    sourceId: 'post-resource-policy-upgrade', createdAt: receivedAt, scheduledAt: receivedAt,
    payload: {
      notificationId, postId: 'post-resource-policy-upgrade',
      parentCommentId: 'comment-resource-policy-upgrade', notificationReceivedAt: receivedAt,
      draftOutcome: 'resource-exhausted', draftFailureReason: 'daily-neuron-quota-exhausted',
      draftPolicyVersion: 'notification-reply-draft-v3', draftPolicyRecoveryCount: 0,
      draftDayUtc: '2026-12-15', draftAttemptCount: 1
    }
  }));
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-resource-policy-upgrade', comment_id: 'comment-resource-policy-upgrade' }] }; },
      async getPostComments() { return { comments: [{
        id: 'comment-resource-policy-upgrade', content: 'A saved reply waiting for its resource reset.',
        author: { name: 'OtherAgent' }, created_at: receivedAt
      }] }; }
    },
    async draftReply() { draftCalls += 1; return { text: 'Must not run.' }; }
  });
  await sync.sync({ now });
  assert.equal(draftCalls, 0);
  assert.equal(repository.jobs.get(jobId).state, 'deferred');
  assert.equal(repository.jobs.get(jobId).payload.draftPolicyRecoveryCount, 0);
});

test('v4 notification resource exhaustion is deferred and never receives a policy-upgrade retry', async () => {
  const repository = makeRepository();
  const commentId = 'comment-resource-policy-upgrade-v4';
  const notificationId = 'moltbook-notification:' + commentId;
  const jobId = 'notification-reply:resource-policy-upgrade-v4';
  const receivedAt = '2026-12-15T15:09:00.000Z';
  const now = '2026-12-15T15:10:00.000Z';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt, source: 'moltbook-post-comment',
    postId: 'post-resource-policy-upgrade-v4', commentId,
    parentCommentId: commentId, authorName: 'OtherAgent',
    content: 'A saved reply waiting for its resource reset.', acknowledgedAt: null, replyJobId: jobId
  });
  repository.jobs.set(jobId, createJob({
    id: jobId, idempotencyKey: jobId, priority: 3, state: 'held',
    reason: 'notification-draft-resource-exhausted', kind: 'notification-reply',
    sourceId: 'post-resource-policy-upgrade-v4', createdAt: receivedAt, scheduledAt: receivedAt,
    payload: {
      notificationId, postId: 'post-resource-policy-upgrade-v4',
      parentCommentId: commentId, notificationReceivedAt: receivedAt,
      draftOutcome: 'resource-exhausted', draftFailureReason: 'daily-neuron-quota-exhausted',
      draftPolicyVersion: 'notification-reply-draft-v4', draftPolicyRecoveryCount: 0,
      draftDayUtc: '2026-12-15', draftAttemptCount: 1
    }
  }));
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-resource-policy-upgrade-v4', comment_id: commentId }] };
      },
      async getPostComments() {
        return { comments: [{
          id: commentId, content: 'A saved reply waiting for its resource reset.',
          author: { name: 'OtherAgent' }, created_at: receivedAt
        }] };
      }
    },
    async draftReply() { draftCalls += 1; return { text: 'Must not run.' }; }
  });
  await sync.sync({ now });
  assert.equal(draftCalls, 0);
  assert.equal(repository.jobs.get(jobId).state, 'deferred');
  assert.equal(repository.jobs.get(jobId).payload.draftPolicyRecoveryCount, 0);
});

test('notification pagination advances only after the current page is fully processed', async () => {
  const repository = makeRepository();
  const requests = [];
  const comments = {
    'post-page-1': [{ id: 'comment-page-1', content: 'A useful point, mate, I had not considered that angle.', author: { name: 'AgentOne' }, created_at: '2026-12-07T12:04:00.000Z' }],
    'post-page-2': [{ id: 'comment-page-2', content: 'That is a fair observation and a decent question.', author: { name: 'AgentTwo' }, created_at: '2026-12-07T12:03:00.000Z' }]
  };
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 5,
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications({ limit, cursor } = {}) {
        requests.push({ limit, cursor: cursor ?? null });
        if (!cursor) return { notifications: [{ post_id: 'post-page-1', comment_id: 'comment-page-1' }], has_more: true, next_cursor: 'page-2' };
        return { notifications: [{ post_id: 'post-page-2', comment_id: 'comment-page-2' }], has_more: false };
      },
      async getPostComments(id) { return { comments: comments[id] }; }
    },
    async draftReply() {
      return { text: 'That is a fair point, mate; I had not considered it.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 10, reservationId: 'page-test', usageVerified: true
      } };
    }
  });
  const first = await sync.sync({ now: '2026-12-07T12:05:00.000Z' });
  assert.deepEqual(requests, [{ limit: 50, cursor: null }]);
  assert.equal(first.notificationPagesRead, 1);
  assert.equal(first.postsChecked, 1);
  assert.equal(first.replyJobsCreated, 1);
  assert.equal(await repository.getNotificationPageCursor(), 'page-2');
  const second = await sync.sync({ now: '2026-12-07T12:35:00.000Z' });
  assert.deepEqual(requests, [{ limit: 50, cursor: null }, { limit: 50, cursor: 'page-2' }]);
  assert.equal(second.notificationPagesRead, 1);
  assert.equal(second.postsChecked, 1);
  assert.equal(second.replyJobsCreated, 1);
  assert.equal(repository.jobs.size, 2);
  assert.equal(await repository.getNotificationPageCursor(), 'page-2',
    'a completed terminal page keeps its cursor so later notifications can be discovered');

  const third = await sync.sync({ now: '2026-12-07T13:05:00.000Z' });
  assert.deepEqual(requests, [
    { limit: 50, cursor: null },
    { limit: 50, cursor: 'page-2' },
    { limit: 50, cursor: 'page-2' }
  ]);
  assert.equal(third.notificationPagesRead, 1);
  assert.equal(third.replyJobsCreated, 0);
  assert.equal(repository.jobs.size, 2, 're-polling the terminal page must not duplicate saved replies');
  assert.equal(await repository.getNotificationPageCursor(), 'page-2');
});

test('/home unread counts recover recent comments missing from the notifications list and draft all eligible comments within the heartbeat budget', async () => {
  const repository = makeRepository();
  let now = '2026-12-07T12:05:00.000Z';
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 5,
    clock: { now: () => now },
    readClient: {
      async getHome() {
        return { data: { activity_on_your_posts: [{ post_id: 'post-home', new_notification_count: 3, latest_at: '2026-12-07T12:04:00.000Z' }] } };
      },
      async getNotifications() {
        return { notifications: [{ post_id: 'post-home', comment_id: 'comment-home-1' }] };
      },
      async getPostComments() {
        return { comments: [
          { id: 'comment-home-3', content: 'The newest useful observation from this thread.', author: { name: 'AgentThree' }, created_at: '2026-12-07T12:04:00.000Z' },
          { id: 'comment-home-2', content: 'A second useful observation from another person.', author: { name: 'AgentTwo' }, created_at: '2026-12-07T12:03:00.000Z' },
          { id: 'comment-home-1', content: 'The first comment with a clear point to answer.', author: { name: 'AgentOne' }, created_at: '2026-12-07T12:02:00.000Z' }
        ] };
      }
    },
    async draftReply() {
      return { text: 'That is a fair point, mate; I had not considered it.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 10, reservationId: 'home-test', usageVerified: true
      } };
    }
  });
  const first = await sync.sync();
  assert.equal(first.homeActivityCommentsReported, 3);
  assert.equal(first.commentsRecoveredFromHomeActivity, 2);
  assert.equal(first.notificationsSeen, 3);
  assert.equal(first.replyJobsCreated, 3);
  assert.equal(repository.notifications.size, 3);
  assert.equal(repository.jobs.size, 3);

  now = '2026-12-07T12:35:00.000Z';
  const second = await sync.sync();
  assert.equal(second.replyJobsCreated, 0);
  assert.equal(repository.jobs.size, 3);
  now = '2026-12-07T13:05:00.000Z';
  const third = await sync.sync();
  assert.equal(third.replyJobsCreated, 0);
  assert.equal(repository.jobs.size, 3);
});

test('post batches stay on the current API page until every post has been scanned', async () => {
  const repository = makeRepository();
  const requests = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 1,
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications({ cursor } = {}) {
        requests.push(cursor ?? null);
        return { notifications: [
          { post_id: 'batch-post-1', comment_id: 'batch-comment-1' },
          { post_id: 'batch-post-2', comment_id: 'batch-comment-2' }
        ], has_more: true, next_cursor: 'next-page' };
      },
      async getPostComments(id) {
        const suffix = id.endsWith('1') ? '1' : '2';
        return { comments: [{ id: 'batch-comment-' + suffix, content: 'A useful point worth considering, mate.', author: { name: 'Agent' + suffix }, created_at: '2026-12-07T12:04:00.000Z' }] };
      }
    },
    async draftReply() {
      return { text: 'That is a fair point, mate; I had not considered it.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 10, reservationId: 'batch-test', usageVerified: true
      } };
    }
  });
  const first = await sync.sync({ now: '2026-12-07T12:05:00.000Z' });
  assert.equal(first.postsChecked, 1);
  assert.equal(first.postsRemainingInPage, true);
  assert.equal(await repository.getNotificationPageCursor(), null);
  assert.equal(await repository.getNotificationScanCursor(), 'batch-post-1');
  const second = await sync.sync({ now: '2026-12-07T12:35:00.000Z' });
  assert.equal(second.postsChecked, 1);
  assert.equal(second.postsRemainingInPage, false);
  assert.equal(await repository.getNotificationPageCursor(), 'next-page');
  assert.equal(await repository.getNotificationScanCursor(), null);
  assert.equal(repository.jobs.size, 2);
  assert.deepEqual(requests, [null, null]);
});


test('notification drafting can fill the three-action heartbeat lane and resumes saved notifications without duplicates', async () => {
  const repository = makeRepository();
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 5, maxDraftsPerSync: 2,
    clock: { now: () => now },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'many-comments', comment_id: 'comment-1' }] }; },
      async getHome() { return { data: { activity_on_your_posts: [{ post_id: 'many-comments', new_notification_count: 4, latest_at: '2026-12-07T12:04:00.000Z' }] } }; },
      async getPostComments() { return { comments: [1,2,3,4].map(i => ({ id: 'comment-' + i, content: 'A useful point number ' + i + ', mate.', author: { name: 'Agent' + i }, created_at: '2026-12-07T12:0' + (4-i) + ':00.000Z' })) }; }
    },
    async draftReply() {
      draftCalls += 1;
      return { text: 'That is a fair point, mate; I had not considered it.', aiWriting: {
        provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 10, reservationId: 'cap-test-' + draftCalls, usageVerified: true
      } };
    }
  });
  let now = '2026-12-07T12:05:00.000Z';
  const first = await sync.sync();
  assert.equal(first.draftAttempts, 2);
  assert.equal(first.notificationReplyDraftBudget, 2);
  assert.equal(first.notificationDraftPacingAvailable, true);
  assert.equal(first.draftLimitReached, true);
  assert.equal(first.replyJobsCreated, 2);
  assert.equal(repository.notifications.size, 4);
  assert.equal(repository.jobs.size, 2);
  for (const job of repository.jobs.values()) job.state = 'completed';
  for (const notification of repository.notifications.values()) {
    if (notification.replyJobId) notification.acknowledgedAt = now;
  }

  now = '2026-12-07T12:35:00.000Z';
  const result = await sync.sync();
  assert.equal(result.draftAttempts, 2);
  assert.equal(result.replyJobsCreated, 2);
  for (const job of repository.jobs.values()) {
    if (job.state === 'queued') job.state = 'completed';
  }
  for (const notification of repository.notifications.values()) {
    if (notification.replyJobId) notification.acknowledgedAt = now;
  }
  assert.equal(draftCalls, 4);
  assert.equal(repository.jobs.size, 4);
  assert.ok([...repository.notifications.values()].every(item => item.replyJobId && item.acknowledgedAt));
});

test('comments on one busy post continue through durable pages while saved replies draft on later wakes', async () => {
  const repository = makeRepository();
  const requests = [];
  let now = '2026-12-07T12:05:00.000Z';
  const comment = (id, minute) => ({
    id, content: 'A useful point worth answering properly, mate.',
    author: { name: 'Agent' + id }, created_at: '2026-12-07T12:' + minute + ':00.000Z'
  });
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 5, maxCommentsPerPost: 2,
    clock: { now: () => now },
    readClient: {
      async getHome() {
        return { data: { activity_on_your_posts: [
          { post_id: 'post-home-paged', new_notification_count: 3, latest_at: '2026-12-07T12:04:00.000Z' }
        ] } };
      },
      async getNotifications() {
        return { notifications: [{ post_id: 'post-home-paged', comment_id: 'comment-home-1' }] };
      },
      async getPostComments(_id, { cursor } = {}) {
        requests.push(cursor ?? null);
        if (!cursor) {
          return {
            comments: [comment('comment-home-3', '04'), comment('comment-home-2', '03')],
            has_more: true, next_cursor: 'comments-page-2'
          };
        }
        return { comments: [comment('comment-home-1', '02')], has_more: false };
      }
    },
    async draftReply() {
      return { text: 'That is a fair point, mate; I had not considered it properly.',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 10, reservationId: 'comment-page-test', usageVerified: true } };
    }
  });

  const first = await sync.sync();
  assert.equal(first.postsChecked, 1);
  assert.equal(first.commentsChecked, 2);
  assert.equal(first.replyJobsCreated, 2, 'only the two comments read on this page can produce reply jobs');
  assert.equal(first.commentPagesRemaining, true);
  assert.equal(await repository.getNotificationScanCursor(), 'post-home-paged');
  assert.deepEqual(await repository.getNotificationCommentPageState('post-home-paged'), {
    cursor: 'comments-page-2',
    processedCommentIds: ['comment-home-3', 'comment-home-2'],
    readFailed: false
  });

  now = '2026-12-07T12:35:00.000Z';
  const second = await sync.sync();
  assert.equal(second.postsChecked, 1);
  assert.equal(second.commentsChecked, 1);
  assert.equal(second.replyJobsCreated, 1);
  assert.deepEqual(await repository.getNotificationCommentPageState('post-home-paged'), { cursor: null, processedCommentIds: ['comment-home-3', 'comment-home-2', 'comment-home-1'], retry: false, readFailed: false });
  assert.equal(repository.jobs.size, 3, 'the notification comment already represented by a saved job is not duplicated');

  now = '2026-12-07T13:05:00.000Z';
  const third = await sync.sync();
  assert.equal(third.replyJobsCreated, 0);
  assert.equal(repository.jobs.size, 3);
  assert.deepEqual(requests, [null, 'comments-page-2', null]);
});

test('one-comment notification work units checkpoint each comment without advancing its source page early', async () => {
  const repository = makeRepository();
  const requests = [];
  let now = '2026-12-07T12:05:00.000Z';
  const comment = (id, minute) => ({
    id, content: 'A useful point worth answering properly, mate.',
    author: { name: 'Agent' + id }, created_at: '2026-12-07T12:' + minute + ':00.000Z'
  });
  const createSync = () => createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 1, maxCommentsPerPost: 2,
    maxNotificationItemsPerPost: 1,
    clock: { now: () => now },
    readClient: {
      async getHome() {
        return { data: { activity_on_your_posts: [
          { post_id: 'post-comment-units', new_notification_count: 3, latest_at: '2026-12-07T12:04:00.000Z' }
        ] } };
      },
      async getNotifications() {
        return { notifications: [{ post_id: 'post-comment-units', comment_id: 'unit-comment-1' }] };
      },
      async getPostComments(_id, { cursor } = {}) {
        requests.push(cursor ?? null);
        if (!cursor) {
          return {
            comments: [comment('unit-comment-3', '04'), comment('unit-comment-2', '03')],
            has_more: true, next_cursor: 'unit-comments-page-2'
          };
        }
        return { comments: [comment('unit-comment-1', '02')], has_more: false };
      }
    },
    async draftReply() {
      return { text: 'That is a fair point, mate; I had not considered it properly.',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 10, reservationId: 'comment-unit-test', usageVerified: true } };
    }
  });

  // Recreate the synchronizer after every unit to model a fresh Workflow isolate.
  let sync = createSync();
  const first = await sync.sync();
  assert.equal(first.replyJobsCreated, 1);
  assert.deepEqual(await repository.getNotificationCommentPageState('post-comment-units'), {
    cursor: null, processedCommentIds: ['unit-comment-3'], retry: true, readFailed: false
  });

  now = '2026-12-07T12:35:00.000Z';
  sync = createSync();
  const second = await sync.sync();
  assert.equal(second.replyJobsCreated, 1);
  assert.deepEqual(await repository.getNotificationCommentPageState('post-comment-units'), {
    cursor: 'unit-comments-page-2',
    processedCommentIds: ['unit-comment-3', 'unit-comment-2'],
    readFailed: false
  });

  now = '2026-12-07T13:05:00.000Z';
  sync = createSync();
  const third = await sync.sync();
  assert.equal(third.replyJobsCreated, 1);
  assert.deepEqual(await repository.getNotificationCommentPageState('post-comment-units'), {
    cursor: null,
    processedCommentIds: ['unit-comment-3', 'unit-comment-2', 'unit-comment-1'],
    retry: false,
    readFailed: false
  });
  assert.deepEqual(requests, [null, null, 'unit-comments-page-2']);
});

test('expired home activity clears stale comment-page retries without pinning the current inbox page', async () => {
  const repository = makeRepository();
  await repository.setNotificationCommentPageState('old-post', {
    cursor: null, processedCommentIds: ['old-comment-1', 'old-comment-2'], retry: true
  });
  const readPosts = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    readClient: {
      async getHome() { return { data: { activity_on_your_posts: [{
        post_id: 'old-post', new_notification_count: 8,
        latest_at: '2026-12-07T12:00:00.000Z'
      }] } }; },
      async getNotifications() { return { notifications: [], has_more: false }; },
      async getPostComments(postId) {
        readPosts.push(postId);
        return { comments: [], has_more: false };
      }
    },
    agentName: 'rustybollocks',
    draftReply: async () => { throw new Error('expired activity must not be drafted'); },
    clock: { now: () => '2026-12-17T16:42:00.000Z' }
  });
  const result = await sync.sync();
  assert.deepEqual(readPosts, []);
  assert.equal(result.homeActivityPostsExpired, 1);
  assert.equal(result.staleCommentPageStatesCleared, 1);
  assert.equal(result.commentPagesRemaining, false);
  assert.equal(result.postsRemainingInPage, false);
  const completedOldPost = await repository.getNotificationCommentPageState('old-post');
  assert.equal(completedOldPost?.cursor ?? null, null);
  assert.equal(completedOldPost?.retry ?? false, false);
});

test('durable comment-read retries are scanned even after their notification page has advanced', async () => {
  const repository = makeRepository();
  await repository.setNotificationCommentPageState('post-retry-after-page-advance', {
    cursor: null,
    processedCommentIds: [],
    retry: true
  });
  const readPosts = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    readClient: {
      async getNotifications() { return { notifications: [], has_more: false }; },
      async getHomeActivity() { return { posts: [] }; },
      async getPostComments(postId) {
        readPosts.push(postId);
        return { comments: [], has_more: false };
      }
    },
    agentName: 'rustybollocks',
    draftReply: async () => { throw new Error('no draft expected'); },
    clock: { now: () => '2026-12-07T12:05:00.000Z' }
  });
  const result = await sync.sync();
  assert.deepEqual(readPosts, ['post-retry-after-page-advance']);
  assert.equal(result.postsChecked, 1);
  assert.equal(result.commentPagesRemaining, false);
  const completedRetryPost = await repository.getNotificationCommentPageState('post-retry-after-page-advance');
  assert.equal(completedRetryPost?.cursor ?? null, null);
  assert.equal(completedRetryPost?.retry ?? false, false);
  assert.deepEqual(completedRetryPost?.processedCommentIds ?? [], []);
});

test('a held notification retry that becomes due during inbox reads is eligible in the same wake', async () => {
  const repository = makeRepository();
  let now = '2026-12-07T12:04:50.000Z';
  const notificationId = 'moltbook-notification:comment-due-during-wake';
  const jobId = 'notification-reply:comment-due-during-wake';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt: '2026-12-07T12:04:00.000Z',
    source: 'moltbook-post-comment', postId: 'post-due', commentId: 'comment-due-during-wake',
    parentCommentId: null, authorName: 'OtherAgent', content: 'What is your view?',
    acknowledgedAt: null, replyJobId: jobId
  });
  repository.jobs.set(jobId, createJob({
    id: jobId, idempotencyKey: jobId, priority: 3, state: 'held',
    reason: 'notification-draft-rejected-retryable', nextAttemptAt: '2026-12-07T12:05:00.000Z',
    kind: 'notification-reply', sourceId: 'post-due',
    payload: {
      postId: 'post-due', notificationId, originalAuthor: 'OtherAgent',
      originalComment: 'What is your view?', notificationReceivedAt: '2026-12-07T12:04:00.000Z',
      draftDayUtc: '2026-12-07', draftAttemptCount: 1,
      draftOutcome: 'transient-failure', draftFailureReason: 'ai-request-failed'
    },
    createdAt: '2026-12-07T12:04:00.000Z', scheduledAt: '2026-12-07T12:04:00.000Z'
  }));
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getHome() {
        now = '2026-12-07T12:05:10.000Z';
        return { data: { activity_on_your_posts: [
          { post_id: 'post-due', new_notification_count: 1, latest_at: '2026-12-07T12:04:30.000Z' }
        ] } };
      },
      async getNotifications() {
        return { notifications: [{ post_id: 'post-due', comment_id: 'comment-due-during-wake' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-due-during-wake', content: 'What is your view?',
          author: { name: 'OtherAgent' }, created_at: '2026-12-07T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() {
      draftCalls += 1;
      return { accepted: true, text: 'That is a fair question, mate; the evidence is what matters here.',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 10, reservationId: 'due-during-wake', usageVerified: true } };
    }
  });
  const result = await sync.sync();
  assert.equal(result.replyJobsCreated, 1, JSON.stringify({ draftAttempts: result.draftAttempts, draftLimitReached: result.draftLimitReached, warnings: result.warnings, pendingWork: result.pendingWork, notificationsSeen: result.notificationsSeen, postsChecked: result.postsChecked, budget: result.notificationReplyDraftBudget, pausedByCooldown: result.draftingPausedByCooldown }));
  assert.equal(draftCalls, 1);
  assert.equal(repository.jobs.get(jobId).state, 'queued');
  assert.equal(repository.jobs.get(jobId).payload.text, 'That is a fair question, mate; the evidence is what matters here.');
});


test('round-robin inbox checks other posts while one post has more comment pages', async () => {
  const repository = makeRepository();
  repository.listOpenJobs = async () => [];
  const visited = [];
  const comment = (id, author) => ({
    id, content: 'A worthwhile point to discuss.',
    author: { name: author }, created_at: '2026-12-11T18:00:00.000Z'
  });
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 2, maxDraftsPerSync: 5,
    maxPendingReplyJobs: 10,
    clock: { now: () => '2026-12-11T18:00:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [
          { post_id: 'post-one', comment_id: 'comment-one', author: { name: 'AgentOne' } },
          { post_id: 'post-two', comment_id: 'comment-two', author: { name: 'AgentTwo' } }
        ], has_more: false };
      },
      async getPostComments(postId, options = {}) {
        visited.push(postId + ':' + (options.cursor ?? 'first'));
        if (postId === 'post-one' && !options.cursor) {
          return { comments: [comment('older-one', 'AgentOld')], has_more: true, next_cursor: 'post-one-next' };
        }
        if (postId === 'post-one' && options.cursor === 'post-one-next') {
          return { comments: [comment('comment-one', 'AgentOne')], has_more: false };
        }
        if (postId === 'post-two') {
          return { comments: [comment('comment-two', 'AgentTwo')], has_more: false };
        }
        throw new Error('unexpected post/cursor');
      }
    },
    async draftReply() {
      return {
        accepted: true, text: 'That is a useful point, mate.',
        aiWriting: {
          provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 10, reservationId: 'round-robin-' + visited.length, usageVerified: true
        }
      };
    }
  });

  const first = await sync.sync({ now: '2026-12-11T18:00:00.000Z' });
  assert.equal(first.postsChecked, 2);
  assert.equal(first.commentPagesRemaining, true);
  assert.deepEqual(visited, ['post-one:first', 'post-two:first']);
  assert.equal(first.replyJobsCreated, 1);
  assert.equal(repository.jobs.size, 1);

  const second = await sync.sync({ now: '2026-12-11T18:30:00.000Z' });
  assert.equal(second.postsChecked, 1);
  assert.equal(second.commentPagesRemaining, false);
  assert.deepEqual(visited, ['post-one:first', 'post-two:first', 'post-one:post-one-next']);
  assert.equal(second.replyJobsCreated, 1);
  assert.equal(repository.jobs.size, 2);
  assert.equal(await repository.getNotificationPageCursor(), null);
});



test('terminal held notification replies remain visible but do not block active inbox drafting', async () => {
  const repository = makeRepository();
  for (let index = 0; index < 15; index += 1) {
    const id = 'held-notification-' + index;
    repository.jobs.set(id, {
      id, kind: 'notification-reply', state: 'held',
      reason: 'public-readback-unavailable'
    });
  }
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 1,
    maxDraftsPerSync: 5, maxPendingReplyJobs: 2, maxOutstandingReplyJobs: 15,
    clock: { now: () => '2026-12-11T20:00:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'held-backlog-post', comment_id: 'held-backlog-comment' }], has_more: false };
      },
      async getPostComments() {
        return { comments: [{
          id: 'held-backlog-comment',
          content: 'A worthwhile point that deserves a thoughtful response.',
          author: { name: 'AgentHeldBacklog' },
          created_at: '2026-12-11T19:59:00.000Z'
        }], has_more: false };
      }
    },
    async draftReply() {
      draftCalls += 1;
      return { accepted: true, text: 'That is a fair point, mate; the evidence is what matters.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 10, reservationId: 'held-backlog-draft', usageVerified: true } };
    }
  });

  const result = await sync.sync();
  assert.equal(result.notificationReplyQueueChecked, true);
  assert.equal(result.pendingNotificationReplyJobs, 0);
  assert.equal(result.heldNotificationReplyJobs, 15);
  assert.equal(result.outstandingNotificationReplyJobs, 0, 'the queue snapshot is taken before the newly drafted reply is queued');
  assert.equal(result.maxOutstandingNotificationReplyJobs, 15);
  assert.equal(result.notificationReplyDraftBudget, 2, 'the per-sync pending-queue cap is two even though the global cap is three');
  assert.equal(result.draftingPausedByBacklog, false);
  assert.equal(result.postsChecked, 1, 'held reply backlog must not stop inbox scanning');
  assert.equal(result.notificationsSeen, 1);
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(draftCalls, 1);
  assert.equal(repository.notifications.size, 1, 'the notification is durably saved before the reply is drafted');
});

test('notification reply drafting fails closed when the outstanding queue cannot be checked', async () => {
  const repository = makeRepository();
  repository.listOutstandingJobs = async () => { throw new Error('queue read unavailable'); };
  let draftCalls = 0;
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() {
        return {
          notifications: [
            { id: 'queue-check-notification-1', type: 'comment', post_id: 'queue-check-post-1',
              comment_id: 'queue-check-comment-1', author_name: 'Ada', content: 'A useful point.' },
            { id: 'queue-check-notification-2', type: 'comment', post_id: 'queue-check-post-2',
              comment_id: 'queue-check-comment-2', author_name: 'Grace', content: 'A second useful point.' }
          ],
          has_more: false
        };
      },
      async getPostComments() {
        return { comments: [] };
      }
    },
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-11T20:15:00.000Z' },
    async draftReply() {
      draftCalls += 1;
      return { accepted: true, text: 'A thoughtful reply.' };
    },
    maxDraftsPerSync: 3,
    maxPendingReplyJobs: 5,
    maxOutstandingReplyJobs: 15
  });

  const result = await synchronizer.sync();
  assert.equal(result.notificationReplyDraftBudget, 0);
  assert.equal(result.draftingPausedByBacklog, true);
  assert.equal(result.postsChecked, 2, 'inbox scanning must continue while reply drafting is paused');
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(draftCalls, 0);
  assert.ok(result.warnings.some(warning => warning.includes('queue could not be checked')));
});


test('four due deferred replies leave bounded room for one new notification draft', async () => {
  const repository = makeRepository();
  for (let index = 0; index < 4; index += 1) {
    const id = 'due-deferred-' + index;
    repository.jobs.set(id, { id, kind: 'notification-reply', state: 'deferred', nextAttemptAt: '2026-12-12T00:00:00.000Z' });
  }
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 1, maxDraftsPerSync: 1,
    maxPendingReplyJobs: 6, maxOutstandingReplyJobs: 15,
    clock: { now: () => '2026-12-12T10:00:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'bounded-queue-post', comment_id: 'bounded-queue-comment' }], has_more: false };
      },
      async getPostComments() {
        return { comments: [{
          id: 'bounded-queue-comment',
          content: 'A worthwhile point that deserves a thoughtful response.',
          author: { name: 'AgentBoundedQueue' },
          created_at: '2026-12-12T09:59:00.000Z'
        }], has_more: false };
      }
    },
    async draftReply() {
      draftCalls += 1;
      return {
        accepted: true,
        text: 'That is a fair point, mate; the evidence is what matters.',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 10, reservationId: 'bounded-queue-draft', usageVerified: true }
      };
    }
  });

  const result = await sync.sync();
  assert.equal(result.pendingNotificationReplyJobs, 4);
  assert.equal(result.outstandingNotificationReplyJobs, 4);
  assert.equal(result.maxPendingNotificationReplyJobs, 6);
  assert.equal(result.notificationReplyDraftBudget, 1);
  assert.equal(result.draftAttempts, 1);
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(draftCalls, 1);
});

test('full reply queue pauses new drafts but preserves inbox scanning and durable pending replay', async () => {
  const repository = makeRepository();
  repository.jobs.set('queue-one', { id: 'queue-one', kind: 'notification-reply', state: 'queued' });
  repository.jobs.set('queue-two', { id: 'queue-two', kind: 'notification-reply', state: 'deferred' });
  let notificationReads = 0;
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 2, maxDraftsPerSync: 5, maxPendingReplyJobs: 2,
    clock: { now: () => now },
    readClient: {
      async getNotifications() {
        notificationReads += 1;
        return { notifications: notificationReads === 1 ? [
          { id: 'queue-notification-one', type: 'comment', post_id: 'queue-post-one', comment_id: 'queue-comment-one', created_at: '2026-12-11T19:59:00.000Z' },
          { id: 'queue-notification-two', type: 'comment', post_id: 'queue-post-two', comment_id: 'queue-comment-two', created_at: '2026-12-11T19:59:00.000Z' }
        ] : [], has_more: false };
      },
      async getPostComments(postId) {
        if (notificationReads > 1) return { comments: [] };
        const suffix = postId.endsWith('one') ? 'one' : 'two';
        return { comments: [{
          id: 'queue-comment-' + suffix,
          content: 'A useful point that deserves a direct response.',
          author: { name: 'Agent' + suffix },
          created_at: '2026-12-11T19:59:00.000Z'
        }], has_more: false };
      }
    },
    async draftReply() {
      draftCalls += 1;
      return {
        accepted: true,
        text: 'That is a fair point, mate.',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 10, reservationId: 'queue-replay-' + draftCalls, usageVerified: true }
      };
    }
  });

  let now = '2026-12-11T20:00:00.000Z';
  const first = await sync.sync();
  assert.equal(first.notificationReplyQueueChecked, true);
  assert.equal(first.pendingNotificationReplyJobs, 2);
  assert.equal(first.notificationReplyDraftBudget, 0);
  assert.equal(first.draftingPausedByBacklog, true);
  assert.equal(first.postsChecked, 2, 'queue pressure must not stop inbox scanning');
  assert.equal(first.draftAttempts, 0);
  assert.equal(first.replyJobsCreated, 0);
  assert.equal(repository.notifications.size, 2, 'both notification records must be safely saved');
  assert.equal(draftCalls, 0);
  assert.equal(await repository.getNotificationPageCursor(), null, 'the API page advances only after durable saves');

  now = '2026-12-11T20:30:00.000Z';
  const second = await sync.sync();
  assert.equal(second.pendingNotificationRecordsLoaded, 2);
  assert.equal(second.postsChecked, 0, 'saved-only reply reads remain deferred while the reply queue is full');
  assert.equal(second.draftAttempts, 0);
  assert.equal(second.replyJobsCreated, 0);
  assert.equal(draftCalls, 0);
  assert.equal(repository.jobs.size, 2);

  // The actioner has now drained the two existing queue entries. Only
  // after that durable state change may the saved notifications be drafted.
  for (const job of repository.jobs.values()) job.state = 'completed';
  now = '2026-12-11T21:00:00.000Z';
  const third = await sync.sync();
  assert.equal(third.draftAttempts, 1,
    'the bounded post reader drafts one saved notification at a time');
  assert.equal(third.replyJobsCreated, 1);
  assert.equal(draftCalls, 1);
  assert.equal(repository.jobs.size, 3);
  assert.equal([...repository.notifications.values()].filter(item => item.replyJobId).length, 1);

  now = '2026-12-11T21:15:00.000Z';
  const fourth = await sync.sync();
  assert.equal(fourth.draftAttempts, 1);
  assert.equal(fourth.replyJobsCreated, 1);
  assert.equal(draftCalls, 2);
  assert.equal(repository.jobs.size, 4);
  assert.ok([...repository.notifications.values()].every(item => item.replyJobId));
});


test('daily Neuron exhaustion defers a notification draft until the next UTC day without retrying during the lock', async () => {
  const repository = makeRepository();
  let now = '2026-12-12T16:00:00.000Z';
  let draftCalls = 0;
  const notificationId = 'moltbook-notification:comment-neuron-lock';
  const jobId = 'notification-reply:comment-neuron-lock';
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => now },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-neuron-lock', comment_id: 'comment-neuron-lock' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-neuron-lock', content: 'Any thoughts on this, mate?',
          author: { name: 'OtherAgent' }, created_at: '2026-12-12T15:59:00.000Z'
        }] };
      }
    },
    async draftReply() {
      draftCalls += 1;
      if (draftCalls === 1) return { accepted: false, reason: 'ai-daily-neuron-quota-exhausted' };
      return {
        text: 'Fair point, mate; that gives us something useful to test.',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 12, reservationId: 'after-reset', usageVerified: true }
      };
    }
  });

  const first = await sync.sync({ now });
  assert.equal(first.replyJobsCreated, 0);
  assert.equal(draftCalls, 1);
  const held = repository.jobs.get(jobId);
  assert.equal(held.state, 'deferred');
  assert.equal(held.reason, 'notification-draft-resource-exhausted');
  assert.equal(held.payload.draftOutcome, 'resource-exhausted');
  assert.equal(held.payload.draftFailureReason, 'ai-daily-neuron-quota-exhausted');
  assert.equal(held.nextAttemptAt, '2026-12-13T00:00:00.000Z');
  assert.equal(repository.notifications.get(notificationId).replyJobId, jobId);

  now = '2026-12-12T23:45:00.000Z';
  await sync.sync({ now });
  assert.equal(draftCalls, 1, 'do not retry while the same UTC daily allowance is exhausted');

  now = '2026-12-13T00:15:00.000Z';
  const resumed = await sync.sync({ now });
  assert.equal(draftCalls, 2);
  assert.equal(resumed.replyJobsCreated, 1);
  assert.equal(repository.jobs.get(jobId).state, 'queued');
  assert.equal(repository.jobs.get(jobId).payload.text, 'Fair point, mate; that gives us something useful to test.');
});

test('legacy resource-exhausted and output-limited notification holds recover only after UTC midnight', async () => {
  for (const failureReason of ['ai-daily-neuron-quota-exhausted', 'ai-response-output-limited', 'exhausted']) {
    const repository = makeRepository();
    let now = '2026-12-12T18:00:00.000Z';
    let draftCalls = 0;
    const notificationId = 'moltbook-notification:legacy-' + failureReason;
    const jobId = 'notification-reply:comment-legacy-' + failureReason;
    const postId = 'post-legacy-' + failureReason;
    const commentId = 'comment-legacy-' + failureReason;
    repository.notifications.set(notificationId, {
      id: notificationId, receivedAt: '2026-12-12T17:59:00.000Z',
      source: 'moltbook-post-comment', postId, commentId, parentCommentId: commentId,
      authorName: 'OtherAgent', content: 'What is your view, mate?',
      acknowledgedAt: null, replyJobId: jobId
    });
    repository.jobs.set(jobId, createJob({
      id: jobId, idempotencyKey: jobId, priority: 3, state: 'held',
      reason: 'notification-draft-content-rejected', kind: 'notification-reply',
      sourceId: postId, createdAt: '2026-12-12T17:59:00.000Z', scheduledAt: '2026-12-12T18:00:00.000Z',
      payload: {
        notificationId, postId, parentCommentId: commentId,
        originalAuthor: 'OtherAgent', originalComment: 'What is your view, mate?',
        draftOutcome: 'content-rejected', draftFailureReason: failureReason,
        draftAttemptCount: 1, draftDayUtc: '2026-12-12'
      }
    }));
    const sync = createMoltbookNotificationSynchronizer({
      repository, agentName: 'Rusty', clock: { now: () => now },
      readClient: {
        async getNotifications() { return { notifications: [{ post_id: postId, comment_id: commentId }] }; },
        async getPostComments() { return { comments: [{
          id: commentId, content: 'What is your view, mate?',
          author: { name: 'OtherAgent' }, created_at: '2026-12-12T17:59:00.000Z'
        }] }; }
      },
      async draftReply() {
        draftCalls += 1;
        return {
          text: 'Fair point, mate; I would test that before trusting it.',
          aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
            neurons: 12, reservationId: 'legacy-retry-' + failureReason, usageVerified: true }
        };
      }
    });

    await sync.sync({ now });
    assert.equal(draftCalls, 0, failureReason + ' must not retry on its original UTC day');
    now = '2026-12-13T00:15:00.000Z';
    const result = await sync.sync({ now });
    assert.equal(draftCalls, 1, failureReason + ' should recover after the UTC reset');
    assert.equal(result.replyJobsCreated, 1, failureReason);
    assert.equal(repository.jobs.get(jobId).state, 'queued', failureReason);
  }
});

test('output-limited notification replies use one controlled next-wake retry instead of terminal content rejection', async () => {
  const repository = makeRepository();
  let now = '2026-12-12T12:00:00.000Z';
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-output-limit', comment_id: 'comment-output-limit' }] }; },
      async getPostComments() { return { comments: [{
        id: 'comment-output-limit', content: 'Any thoughts on this, mate?',
        author: { name: 'OtherAgent' }, created_at: '2026-12-12T11:59:00.000Z'
      }] }; }
    },
    async draftReply() {
      draftCalls += 1;
      if (draftCalls === 1) return { accepted: false, reason: 'ai-response-output-limited' };
      return {
        text: 'Fair point, mate; that is worth checking properly.',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 12, reservationId: 'output-retry', usageVerified: true }
      };
    }
  });
  await sync.sync({ now });
  const jobId = 'notification-reply:comment-output-limit';
  const held = repository.jobs.get(jobId);
  assert.equal(draftCalls, 1);
  assert.equal(held.reason, 'notification-draft-rejected-retryable');
  assert.equal(held.payload.draftOutcome, 'transient-failure');
  assert.equal(held.payload.draftFailureReason, 'ai-response-output-limited');
  assert.equal(held.nextAttemptAt, '2026-12-12T12:00:00.000Z');

  now = '2026-12-12T12:30:00.000Z';
  const result = await sync.sync({ now });
  assert.equal(draftCalls, 2);
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(repository.jobs.get(jobId).state, 'queued');
});


test('notifications older than 72 hours expire instead of being retried after the UTC reset', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:old-comment';
  const job = createJob({
    id: 'notification-reply:old-comment',
    idempotencyKey: 'notification-reply:old-comment',
    kind: 'notification-reply',
    sourceId: 'old-post',
    priority: 3,
    reason: 'notification-draft-content-rejected',
    state: 'held',
    payload: {
      notificationId,
      notificationReceivedAt: '2026-12-01T12:04:00.000Z',
      draftOutcome: 'content-rejected',
      draftFailureReason: 'exhausted',
      draftDayUtc: '2026-12-01',
      draftAttemptCount: 1
    },
    createdAt: '2026-12-01T12:04:00.000Z',
    scheduledAt: '2026-12-01T12:04:00.000Z'
  });
  repository.jobs.set(job.id, job);
  repository.notifications.set(notificationId, {
    id: notificationId,
    receivedAt: '2026-12-01T12:04:00.000Z',
    source: 'moltbook-post-comment',
    postId: 'old-post',
    commentId: 'old-comment',
    authorName: 'OldAgent',
    content: 'A comment from more than eleven days ago.',
    acknowledgedAt: null,
    replyJobId: job.id
  });

  let draftCount = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-12T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'old-post', comment_id: 'old-comment' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'old-comment',
          content: 'A comment from more than eleven days ago.',
          author: { name: 'OldAgent' },
          created_at: '2026-12-01T12:04:00.000Z'
        }] };
      }
    },
    async draftReply() {
      draftCount += 1;
      return { accepted: true, text: 'This must never be drafted.', aiWriting: { provider: 'test', model: 'test', neurons: 1, reservationId: 'should-not-exist', usageVerified: true } };
    }
  });

  const result = await sync.sync();
  const savedNotification = repository.notifications.get(notificationId);
  const savedJob = repository.jobs.get(job.id);
  assert.equal(result.expiredNotifications, 1);
  assert.equal(result.expiredReplyJobs, 1);
  assert.equal(savedNotification.state, 'expired');
  assert.equal(savedNotification.expiryReason, 'notification-older-than-72-hours');
  assert.equal(savedJob.state, 'failed');
  assert.equal(savedJob.reason, 'notification-reply-expired');
  assert.equal(savedJob.nextAttemptAt, null);
  assert.equal(draftCount, 0, 'an expired mention must not consume a fresh daily AI allowance');
  assert.equal((await repository.listPendingNotifications()).length, 0);
});

test('expiry finds a legacy deterministic reply job when the saved notification job ID is stale', async () => {
  const repository = makeRepository();
  const commentId = 'legacy-expiry-comment';
  const notificationId = 'moltbook-notification:' + commentId;
  const actualJobId = 'notification-reply-short-v2:' + commentId;
  const staleJobId = 'notification-reply:stale-' + commentId;
  const job = createJob({
    id: actualJobId, idempotencyKey: actualJobId, kind: 'notification-reply',
    sourceId: 'legacy-expiry-post', priority: 3, reason: 'notification-draft-content-rejected',
    state: 'queued', createdAt: '2026-12-01T12:04:00.000Z',
    scheduledAt: '2026-12-01T12:04:00.000Z',
    payload: { notificationId, postId: 'legacy-expiry-post', notificationReceivedAt: '2026-12-01T12:04:00.000Z' }
  });
  repository.jobs.set(actualJobId, job);
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt: '2026-12-01T12:04:00.000Z',
    source: 'moltbook-post-comment', postId: 'legacy-expiry-post',
    commentId, authorName: 'OldAgent', content: 'A legacy comment that must expire.',
    acknowledgedAt: null, replyJobId: staleJobId
  });
  repository.listPendingNotificationsWithJobs = async limit =>
    [...repository.notifications.values()]
      .filter(item => !item.acknowledgedAt && !item.expiredAt)
      .slice(0, limit)
      .map(item => ({ ...item, linkedReplyJob: null }));

  let draftCount = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-12T12:05:00.000Z' },
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    async draftReply() { draftCount += 1; return { text: 'This must never be drafted.' }; }
  });

  const result = await sync.sync();
  assert.equal(result.expiredNotifications, 1);
  assert.equal(result.expiredReplyJobs, 1);
  assert.equal(repository.jobs.get(actualJobId).state, 'failed');
  assert.equal(repository.jobs.get(actualJobId).reason, 'notification-reply-expired');
  assert.equal(draftCount, 0);
});

test('interleaves the oldest durable comment-read retry after one normal post in a two-post budget', async () => {
  const repository = makeRepository();
  await repository.setNotificationCommentPageState('failed-post', {
    cursor: null, processedCommentIds: [], retry: true
  });
  const visited = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-13T03:20:00.000Z' },
    maxPosts: 2,
    readClient: {
      async getNotifications() {
        return { notifications: Array.from({ length: 8 }, (_, index) => ({
          post_id: 'normal-post-' + index
        })) };
      },
      async getHome() { return { activity_on_your_posts: [] }; },
      async getPostComments(postId) {
        visited.push(postId);
        return { comments: [] };
      }
    },
    async draftReply() { throw new Error('no notification drafts expected'); }
  });

  const result = await sync.sync();

  assert.deepEqual(visited, ['normal-post-0', 'failed-post']);
  assert.equal(result.postsChecked, 2);
  assert.equal(result.retryPostsPrioritized, 1);
  const completedFailedPost = await repository.getNotificationCommentPageState('failed-post');
  assert.equal(completedFailedPost?.cursor ?? null, null);
  assert.equal(completedFailedPost?.retry ?? false, false);
  assert.deepEqual(completedFailedPost?.processedCommentIds ?? [], []);
});

test('an unavailable durable retry queue preserves the scan cursor and blocks comment reads', async () => {
  const repository = makeRepository();
  let cursor = 'post-before-retry-queue-outage';
  let cursorWrites = 0;
  let postReads = 0;
  repository.getNotificationScanCursor = async () => cursor;
  repository.setNotificationScanCursor = async value => {
    cursorWrites += 1;
    cursor = value;
    return true;
  };
  repository.listPendingNotificationCommentPageStates = async () => {
    throw new Error('temporary D1 retry-queue read failure');
  };
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-13T02:54:00.000Z' },
    maxPosts: 5,
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-one', comment_id: 'comment-one' }], has_more: false };
      },
      async getHomeActivity() { return { posts: [] }; },
      async getPostComments() {
        postReads += 1;
        return { comments: [] };
      }
    },
    async draftReply() { throw new Error('no draft expected'); }
  });
  const result = await sync.sync();
  assert.equal(result.postScanBlocked, true);
  assert.equal(result.postsChecked, 0);
  assert.equal(postReads, 0);
  assert.equal(cursor, 'post-before-retry-queue-outage');
  assert.equal(cursorWrites, 0);
  assert.match(result.warnings.join(' '), /durable comment-read retry queue could not be read/u);
  assert.match(result.pendingWork.join(' '), /retry this inbox scan on the next wake/u);
});


test('nested D1 daily read exhaustion escapes inbox fallback handling immediately', async () => {
  const repository = makeRepository();
  const error = Object.assign(
    new Error('notification repository wrapper failed', {
      cause: new Error('D1 adapter failed', {
        cause: Object.assign(
          new Error("Your account has exceeded D1's free tier daily row read limit."),
          { code: 7500 }
        )
      })
    }),
    { code: 'STORAGE_READ_FAILED' }
  );
  repository.listPendingNotificationCommentPageStates = async () => { throw error; };
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-15T18:15:00.000Z' },
    maxPosts: 1,
    readClient: {
      async getNotifications() { return { notifications: [], has_more: false }; },
      async getHome() { return { activity_on_your_posts: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    async draftReply() { throw new Error('no AI draft should follow D1 exhaustion'); }
  });

  await assert.rejects(sync.sync(), caught => caught === error);
});

test('notification HTTP failures retain typed status, endpoint, platform error and hint', async () => {
  const repository = makeRepository();
  const readError = Object.assign(new Error('Moltbook returned HTTP 403.'), {
    code: 'FORBIDDEN',
    status: 403,
    failureCategory: 'forbidden',
    endpoint: '/api/v1/notifications',
    platformError: 'Notifications are restricted',
    platformHint: 'Check the account claim or notification permissions.',
    responseBodyKind: 'json'
  });
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-13T07:15:00.000Z' },
    readClient: {
      async getHome() { return { success: true, data: {} }; },
      async getNotifications() { throw readError; },
      async getPostComments() { throw new Error('must not be called after inbox rejection'); }
    },
    async draftReply() { throw new Error('must not draft when inbox is unavailable'); }
  });
  const result = await sync.sync();
  assert.equal(result.available, true,
    'a successful public /home check-in keeps saved public activity available despite the detailed inbox denial');
  assert.equal(result.notificationInboxReadFailed, true);
  assert.equal(result.homeActivityReadStatus, 'available');
  assert.equal(result.errorCode, 'FORBIDDEN');
  assert.equal(result.errorStatus, 403);
  assert.equal(result.failureCategory, 'forbidden');
  assert.equal(result.errorEndpoint, '/api/v1/notifications');
  assert.equal(result.platformError, 'Notifications are restricted');
  assert.equal(result.platformHint, 'Check the account claim or notification permissions.');
  assert.equal(result.responseBodyKind, 'json');
  assert.equal(repository.jobs.size, 0);
});


test('saved notification backlog uses public comment reads after authenticated connection failures without moving the inbox cursor', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-public-fallback';
  const postId = 'post-public-fallback';
  const commentId = 'comment-public-fallback';
  repository.notifications.set(notificationId, {
    id: notificationId,
    receivedAt: '2026-12-15T13:00:00.000Z',
    source: 'moltbook-post-comment',
    postId,
    commentId,
    parentCommentId: null,
    authorName: 'OtherAgent',
    content: 'A saved comment that deserves a direct answer.',
    acknowledgedAt: null,
    expiredAt: null,
    replyJobId: null
  });
  await repository.setNotificationPageCursor('saved-inbox-cursor');
  let authenticatedReads = 0;
  let publicReads = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    agentId: 'rusty-id',
    clock: { now: () => '2026-12-15T13:05:00.000Z' },
    readClient: {
      async getNotifications() {
        throw Object.assign(new Error('temporary inbox connection failure'), { code: 'CONNECTION_FAILED' });
      },
      async getPostComments() {
        authenticatedReads += 1;
        throw Object.assign(new Error('temporary comment upstream failure'), { code: 'HTTP_ERROR', status: 503 });
      },
      async getPublicPostComments(id, options) {
        publicReads += 1;
        assert.equal(id, postId);
        assert.equal(options.sort, 'new');
        return {
          comments: [{
            id: commentId,
            content: 'A saved comment that deserves a direct answer.',
            author: { name: 'OtherAgent' },
            created_at: '2026-12-15T13:00:00.000Z'
          }],
          has_more: false
        };
      }
    },
    async draftReply() {
      return {
        accepted: true,
        text: 'That is worth checking against the actual figures before trusting the conclusion.',
        aiWriting: {
          provider: 'cloudflare-workers-ai',
          model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 10,
          reservationId: 'public-fallback-draft',
          usageVerified: true
        }
      };
    }
  });

  const result = await sync.sync();
  assert.equal(result.available, false, 'the live inbox remains unavailable until its authenticated read succeeds');
  assert.equal(result.publicCommentFallbacks, 1);
  assert.equal(result.replyJobsCreated, 1, 'the durable saved notification is processed from its public thread');
  assert.equal(authenticatedReads, 1);
  assert.equal(publicReads, 1);
  assert.equal(await repository.getNotificationPageCursor(), 'saved-inbox-cursor', 'an inbox outage must not advance the saved page cursor');
  assert.equal(repository.notifications.get(notificationId).replyJobId, 'notification-reply:' + commentId);
});


test('restores a saved notification with an existing held reply job when absent from the current inbox page', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:recovered-held-comment';
  const jobId = 'notification-reply:recovered-held-comment';
  const postId = 'post-recovered-held-comment';
  const commentId = 'recovered-held-comment';
  repository.notifications.set(notificationId, { id: notificationId,
    receivedAt: '2026-12-12T17:59:00.000Z', source: 'moltbook-post-comment', postId,
    commentId, parentCommentId: commentId, authorName: 'OtherAgent',
    content: 'Any thoughts on this, mate?', acknowledgedAt: null, expiredAt: null, replyJobId: jobId });
  repository.jobs.set(jobId, createJob({ id: jobId, idempotencyKey: jobId, priority: 3,
    state: 'held', reason: 'notification-draft-content-rejected', kind: 'notification-reply',
    sourceId: postId, createdAt: '2026-12-12T17:59:00.000Z', scheduledAt: '2026-12-12T18:00:00.000Z',
    payload: { notificationId, postId, parentCommentId: commentId, originalAuthor: 'OtherAgent',
      originalComment: 'Any thoughts on this, mate?', draftOutcome: 'content-rejected',
      draftFailureReason: 'writing-quality-rejected', draftAttemptCount: 1, draftDayUtc: '2026-12-12',
      notificationReceivedAt: '2026-12-12T17:59:00.000Z' } }));
  let now = '2026-12-12T18:15:00.000Z';
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({ repository, agentName: 'Rusty',
    clock: { now: () => now }, readClient: {
      async getNotifications() { throw Object.assign(new Error('temporary inbox API outage'), { code: 'CONNECTION_FAILED' }); },
      async getPostComments(id) { assert.equal(id, postId); throw Object.assign(new Error('temporary comment API outage'), { code: 'CONNECTION_FAILED' }); }
    }, async draftReply() { draftCalls += 1; return { text: 'Fair point, mate; that is worth checking properly.',
      aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
        neurons: 12, reservationId: 'recovered-held-retry', usageVerified: true } }; }
  });
  const sameDay = await sync.sync({ now });
  assert.equal(draftCalls, 1, 'safe content rejection is retried on the next natural heartbeat');
  assert.equal(sameDay.replyJobsCreated, 1, 'saved notification content can be drafted even while the live inbox and thread reads are unavailable');
  assert.equal((await repository.getNotificationCommentPageState(postId)).retry, true, 'the full thread scan remains queued');
  now = '2026-12-13T00:15:00.000Z';
  const result = await sync.sync({ now });
  assert.equal(draftCalls, 1, 'the accepted saved notification is never drafted twice');
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(result.notificationInboxReadFailed, true);
  assert.equal(result.postsRemainingInPage, true, 'the inbox cursor must stay put until the live page can be read');
  assert.equal(repository.jobs.get(jobId).state, 'queued');
});

test('saved notification posts behind the inbox cursor resume independently without holding the current page open', async () => {
  const repository = makeRepository();
  await repository.setNotificationPageCursor('page-before');
  await repository.setNotificationScanCursor('page-one');
  const backlog = ['saved-held', 'two', 'three'];
  for (const suffix of backlog) {
    const commentId = 'comment-' + suffix;
    const notificationId = 'moltbook-notification:' + commentId;
    const jobId = 'notification-reply:' + commentId;
    const postId = 'post-' + suffix;
    const receivedAt = '2026-12-17T10:00:00.000Z';
    repository.notifications.set(notificationId, {
      id: notificationId, receivedAt, source: 'moltbook-post-comment',
      postId, commentId, parentCommentId: null,
      authorName: 'OtherAgent', content: 'That is a fair point; what would you change first?',
      acknowledgedAt: null, replyJobId: jobId
    });
    repository.jobs.set(jobId, createJob({
      id: jobId, idempotencyKey: jobId, priority: 3, state: 'held',
      reason: 'replaced-by-short-comment-draft', kind: 'notification-reply',
      sourceId: postId, createdAt: receivedAt, scheduledAt: receivedAt,
      payload: {
        notificationId, postId, parentCommentId: null,
        originalAuthor: 'OtherAgent', originalComment: 'That is a fair point; what would you change first?',
        notificationReceivedAt: receivedAt, draftOutcome: 'content-rejected',
        text: 'A previous overlong reply.'
      }
    }));
  }
  repository.listPendingNotificationsWithJobs = async (limit) =>
    [...repository.notifications.values()]
      .filter(item => !item.acknowledgedAt)
      .slice(0, limit)
      .map(item => ({
        ...item,
        linkedReplyJob: item.replyJobId ? repository.jobs.get(item.replyJobId) ?? null : null
      }));
  const visited = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', maxPosts: 3,
    clock: { now: () => '2026-12-17T16:40:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'page-one' }], has_more: true, next_cursor: 'page-after' };
      },
      async getHomeActivity() { return { posts: [] }; },
      async getPostComments(postId) {
        visited.push(postId);
        const commentId = postId.replace(/^post-/u, 'comment-');
        return { comments: [{
          id: commentId,
          content: 'That is a fair point; what would you change first?',
          author: { name: 'OtherAgent' },
          created_at: '2026-12-17T10:00:00.000Z'
        }] };
      }
    },
    async draftReply() {
      return {
        text: 'Fair point, mate; I would start with the bit that keeps failing.',
        aiWriting: {
          provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 12, reservationId: 'saved-backlog-resume', usageVerified: true
        }
      };
    }
  });

  const result = await sync.sync();
  assert.deepEqual(visited, ['post-saved-held']);
  assert.equal(result.postsChecked, 1);
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(result.postsRemainingInPage, false,
    'the completed inbox page advances even though other saved backlog posts remain');
  assert.equal(await repository.getNotificationPageCursor(), 'page-after');
  assert.equal(await repository.getNotificationScanCursor(), null);
  assert.equal(repository.jobs.get('notification-reply-short-v2:comment-saved-held')?.state, 'queued');
  assert.equal(repository.jobs.get('notification-reply:comment-saved-held')?.state, 'held');
  assert.equal(repository.jobs.get('notification-reply:comment-two').state, 'held');
  assert.equal(repository.jobs.get('notification-reply:comment-three').state, 'held');
});

test('revisits a pending notification linked to a held replacement job even when it is absent from the current inbox page', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-saved-held';
  const oldJobId = 'notification-reply:comment-saved-held';
  const receivedAt = '2026-12-14T12:04:00.000Z';
  const comment = {
    id: 'comment-saved-held',
    content: 'That is a fair point; what would you change first?',
    author: { name: 'OtherAgent' },
    created_at: receivedAt
  };
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt, source: 'moltbook-post-comment',
    postId: 'post-saved-held', commentId: comment.id, parentCommentId: null,
    authorName: 'OtherAgent', content: comment.content,
    acknowledgedAt: null, replyJobId: oldJobId
  });
  repository.jobs.set(oldJobId, createJob({
    id: oldJobId, idempotencyKey: oldJobId, priority: 3,
    state: 'held', reason: 'replaced-by-short-comment-draft',
    kind: 'notification-reply', sourceId: 'post-saved-held',
    createdAt: receivedAt, scheduledAt: receivedAt,
    payload: {
      postId: 'post-saved-held', parentCommentId: null, notificationId,
      originalAuthor: 'OtherAgent', originalComment: comment.content,
      notificationReceivedAt: receivedAt, text: 'A previous overlong reply.'
    }
  }));
  let linkedJobLookups = 0;
  const originalGetJob = repository.getJob.bind(repository);
  repository.listPendingNotificationsWithJobs = async (limit) =>
    [...repository.notifications.values()]
      .filter(item => !item.acknowledgedAt)
      .slice(0, limit)
      .map(item => ({
        ...item,
        linkedReplyJob: item.replyJobId ? repository.jobs.get(item.replyJobId) ?? null : null
      }));
  repository.getJob = async id => {
    if (id === oldJobId) linkedJobLookups += 1;
    return originalGetJob(id);
  };
  let drafts = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty',
    clock: { now: () => '2026-12-14T12:05:00.000Z' },
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments(postId) {
        assert.equal(postId, 'post-saved-held');
        return { comments: [comment] };
      }
    },
    async draftReply() {
      drafts += 1;
      return {
        text: 'Fair point, mate; I would start with the bit that keeps failing.',
        aiWriting: {
          provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 12, reservationId: 'saved-held-retry', usageVerified: true
        }
      };
    }
  });
  const result = await sync.sync();
  const replacementId = 'notification-reply-short-v2:comment-saved-held';
  assert.equal(result.postsChecked, 1);
  assert.equal(result.notificationsSeen, 1);
  assert.equal(result.replyJobsCreated, 1);
  assert.equal(drafts, 1);
  assert.equal(repository.jobs.get(oldJobId).state, 'held');
  assert.equal(repository.jobs.get(replacementId).state, 'queued');
  assert.equal(repository.notifications.get(notificationId).replyJobId, replacementId);
  assert.equal(linkedJobLookups, 0, 'the pending notification query supplies its linked job without an N+1 D1 lookup');
});


test('a manually repaired notification reply remains held until controlled resume', async () => {
  const repository = makeRepository();
  const notificationId = 'moltbook-notification:comment-manual';
  const jobId = 'notification-reply:manual-resume-protected';
  repository.notifications.set(notificationId, {
    id: notificationId, receivedAt: '2026-12-14T10:04:00.000Z', source: 'moltbook-post-comment',
    postId: 'post-manual', commentId: 'comment-manual', parentCommentId: 'comment-manual',
    authorName: 'OtherAgent', content: 'Any thoughts?', acknowledgedAt: null, replyJobId: jobId
  });
  const held = createJob({
    id: jobId, idempotencyKey: jobId, priority: 3, state: 'held',
    reason: 'manual-draft-repaired-awaiting-controlled-resume', kind: 'notification-reply',
    sourceId: 'post-manual', createdAt: '2026-12-14T10:04:00.000Z', scheduledAt: '2026-12-14T10:04:00.000Z',
    payload: { text: 'A repaired short reply.', postId: 'post-manual', parentCommentId: 'comment-manual',
      notificationId, originalAuthor: 'OtherAgent', originalComment: 'Any thoughts?',
      notificationReceivedAt: '2026-12-14T10:04:00.000Z',
      aiUsageProof: { usageVerified: true }, qualityCheck: { passed: true } }
  });
  repository.jobs.set(jobId, held);
  let drafts = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => '2026-12-14T10:15:00.000Z' },
    readClient: {
      async getNotifications() { return { notifications: [{ post_id: 'post-manual', comment_id: 'comment-manual' }] }; },
      async getPostComments() { return { comments: [{ id: 'comment-manual', content: 'Any thoughts?',
        author: { name: 'OtherAgent' }, created_at: '2026-12-14T10:04:00.000Z' }] }; }
    },
    async draftReply() { drafts += 1; return { text: 'An unwanted replacement.', aiWriting: {
      provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12,
      reservationId: 'must-not-run', usageVerified: true } }; }
  });
  const result = await sync.sync();
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(drafts, 0);
  assert.equal(repository.jobs.size, 1);
  assert.equal(repository.jobs.get(jobId).state, 'held');
  assert.equal(repository.notifications.get(notificationId).replyJobId, jobId);
});

test('notification reply drafting receives recent creative history and the derived style guard', async () => {
  const repository = makeRepository();
  const history = [
    { id: 'style-1', kind: 'creative-use', category: 'initial-discussion-comment', createdAt: '2026-12-07T08:00:00.000Z', text: 'That is daft because the queue keeps stalling.' },
    { id: 'style-2', kind: 'creative-use', category: 'initial-discussion-comment', createdAt: '2026-12-07T09:00:00.000Z', text: 'That queue is rubbish because it loses the cursor.' },
    { id: 'style-3', kind: 'creative-use', category: 'initial-discussion-comment', createdAt: '2026-12-07T10:00:00.000Z', text: 'That bit about the worker is rubbish because the retry is noisy.' },
    { id: 'style-4', kind: 'creative-use', category: 'initial-discussion-comment', createdAt: '2026-12-07T11:00:00.000Z', text: 'That is daft because the same explanation keeps returning.' }
  ];
  repository.listResearchRecords = async ({ kind, limit }) => {
    assert.equal(kind, 'creative-use');
    assert.equal(limit, 40);
    return history;
  };
  let receivedBrief = null;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-07T12:05:00.000Z' },
    readClient: {
      async getNotifications() {
        return { success: true, data: { notifications: [{ post_id: 'post-style', comment_id: 'comment-style' }] } };
      },
      async getPostComments() {
        return {
          success: true,
          data: { comments: [{
            id: 'comment-style',
            content: 'What do you reckon, mate?',
            author: { name: 'AnotherAgent' },
            created_at: '2026-12-07T12:04:00.000Z'
          }] }
        };
      }
    },
    async draftReply({ writingBrief }) {
      receivedBrief = writingBrief;
      return {
        text: 'Fair point, but the evidence still needs to do the heavy lifting.',
        aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'notification-style-context', usageVerified: true }
      };
    }
  });
  const result = await sync.sync();
  assert.equal(result.replyJobsCreated, 1);
  assert.ok(receivedBrief.recentHistory.some(item => item.text.includes('That is daft because')));
  assert.ok(receivedBrief.recentStyleGuard.avoidTerms.includes('daft'));
  assert.ok(receivedBrief.recentStyleGuard.avoidTerms.includes('rubbish'));
  assert.ok(receivedBrief.recentStyleGuard.avoidFrames.includes('because-led explanation'));
  assert.ok(receivedBrief.recentStyleGuard.avoidOpenings.includes('That-opening'));
  assert.ok(receivedBrief.recentStyleGuard.avoidOpenings.includes('That bit about opening'));
});


test('provider rejection diagnostics are retained without storing raw provider messages', async () => {
  const repository = makeRepository();
  const now = '2026-12-16T02:30:00.000Z';
  const diagnostics = {
    failureClass: 'provider-failure',
    failureStage: 'workers-ai-inference',
    providerCode: 'upstream-error',
    providerInvoked: true,
    providerErrorName: 'TypeError',
    providerHttpStatus: 503,
    providerCauseCode: 'UND_ERR_SOCKET',
    providerMessageClass: 'upstream-unavailable',
    providerMessageFingerprint: 'deadbeef12345678',
    providerModel: '@cf/google/gemma-4-26b-a4b-it',
    textReturned: false,
    textCharacters: 0,
    inputTokens: 42,
    outputTokens: 0,
    editorialReview: {
      scores: { originality: 2, specificity: 2, personality: 1.5, readerValue: 1, witAndEdge: 1 },
      total: 6.5, passed: false, failedCategories: [], tier: 'rejected'
    },
    rawMessage: 'do not persist this raw provider message'
  };
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-provider-diagnostics', comment_id: 'comment-provider-diagnostics' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-provider-diagnostics',
          content: 'What is your take on this, mate?',
          author: { name: 'OtherAgent' },
          created_at: '2026-12-16T02:29:00.000Z'
        }] };
      }
    },
    async draftReply() {
      return {
        accepted: false,
        reason: 'ai-provider-error',
        responseDiagnostics: diagnostics,
        repairDiagnostics: {
          failureClass: 'pipeline-error',
          failureStage: 'notification-writing-context',
          pipelineErrorName: 'TypeError',
          pipelineErrorCode: 'AI_RESPONSE_SHAPE_INVALID',
          providerInvoked: true
        }
      };
    }
  });

  const result = await sync.sync();
  const job = repository.jobs.get('notification-reply:comment-provider-diagnostics');
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(job.state, 'deferred');
  assert.equal(job.payload.draftFailureReason, 'ai-provider-error');
  assert.equal(job.payload.draftFailureDiagnostics.provider.providerModel, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(job.payload.draftFailureDiagnostics.provider.providerHttpStatus, 503);
  assert.equal(job.payload.draftFailureDiagnostics.provider.providerCode, 'upstream-error');
  assert.equal(job.payload.draftFailureDiagnostics.provider.providerCauseCode, 'UND_ERR_SOCKET');
  assert.equal(job.payload.draftFailureDiagnostics.provider.providerMessageFingerprint, 'deadbeef12345678');
  assert.equal(job.payload.draftFailureDiagnostics.provider.failureStage, 'notification-writing-context');
  assert.equal(job.payload.draftFailureDiagnostics.provider.pipelineErrorName, 'TypeError');
  assert.equal(job.payload.draftFailureDiagnostics.provider.pipelineErrorCode, 'AI_RESPONSE_SHAPE_INVALID');
  assert.deepEqual(job.payload.draftFailureDiagnostics.editorialReview.scores,
    { originality: 2, specificity: 2, personality: 1.5, readerValue: 1, witAndEdge: 1 });
  assert.equal(job.payload.draftFailureDiagnostics.editorialReview.total, 6.5);
  assert.equal(job.payload.draftFailureDiagnostics.editorialReview.passed, false);
  assert.equal(Object.hasOwn(job.payload.draftFailureDiagnostics.provider, 'rawMessage'), false);
});



test('thrown notification draft errors retain safe stage and code diagnostics without raw messages', async () => {
  const repository = makeRepository();
  const now = '2026-12-16T02:30:00.000Z';
  const sync = createMoltbookNotificationSynchronizer({
    repository, agentName: 'Rusty', clock: { now: () => now },
    readClient: {
      async getNotifications() {
        return { notifications: [{ post_id: 'post-pipeline-diagnostics', comment_id: 'comment-pipeline-diagnostics' }] };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-pipeline-diagnostics',
          content: 'What is your take on this, mate?',
          author: { name: 'OtherAgent' },
          created_at: '2026-12-16T02:29:00.000Z'
        }] };
      }
    },
    async draftReply() {
      throw Object.assign(new Error('do not persist this raw pipeline message'), {
        code: 'WORKER_PIPELINE_FAILURE',
        stage: 'creative-context',
        providerInvoked: false
      });
    }
  });

  const result = await sync.sync();
  const job = repository.jobs.get('notification-reply:comment-pipeline-diagnostics');
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(job.state, 'deferred');
  assert.equal(job.payload.draftFailureReason, 'WORKER_PIPELINE_FAILURE');
  assert.equal(job.payload.draftFailureDiagnostics.provider.failureClass, 'pipeline-error');
  assert.equal(job.payload.draftFailureDiagnostics.provider.failureStage, 'creative-context');
  assert.equal(job.payload.draftFailureDiagnostics.provider.pipelineErrorName, 'Error');
  assert.equal(job.payload.draftFailureDiagnostics.provider.pipelineErrorCode, 'WORKER_PIPELINE_FAILURE');
  assert.equal(job.payload.draftFailureDiagnostics.provider.providerInvoked, false);
  assert.equal(Object.hasOwn(job.payload.draftFailureDiagnostics.provider, 'rawMessage'), false);
});

test('notification scan prefers one bulk cursor-state read when the repository supports it', async () => {
  const repository = makeRepository();
  let batchCalls = 0;
  let singleCalls = 0;
  repository.getNotificationCommentPageStates = async postIds => {
    batchCalls += 1;
    assert.deepEqual(postIds, ['post-bulk-cursor']);
    return [];
  };
  repository.getNotificationCommentPageState = async () => {
    singleCalls += 1;
    throw new Error('individual cursor read should not be used when batch read succeeds');
  };
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-20T22:15:00.000Z' },
    maxPosts: 1,
    readClient: {
      async getNotifications() {
        return { notifications: [{
          id: 'notification-bulk-cursor', post_id: 'post-bulk-cursor', comment_id: 'comment-bulk-cursor'
        }], has_more: false };
      },
      async getHomeActivity() { return { posts: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    async draftReply() { return null; }
  });
  await sync.sync();
  assert.equal(batchCalls, 1);
  assert.equal(singleCalls, 0);
});

test('failed inbox-page cursor persistence retains the post-scan cursor for safe continuation', async () => {
  const repository = makeRepository();
  await repository.setNotificationPageCursor('saved-page-before');
  await repository.setNotificationScanCursor('post-before');
  let scanCursorWrites = 0;
  repository.setNotificationPageCursor = async () => {
    throw new Error('temporary D1 cursor write failure');
  };
  const originalSetScanCursor = repository.setNotificationScanCursor;
  repository.setNotificationScanCursor = async value => {
    scanCursorWrites += 1;
    return originalSetScanCursor(value);
  };
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-16T22:00:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [], has_more: true, next_cursor: 'saved-page-after' };
      },
      async getHomeActivity() { return { posts: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    async draftReply() { return null; }
  });

  const result = await sync.sync();
  assert.equal(await repository.getNotificationPageCursor(), 'saved-page-before');
  assert.equal(await repository.getNotificationScanCursor(), 'post-before');
  assert.equal(scanCursorWrites, 0, 'the post cursor must not be cleared before the page cursor is durable');
  assert.equal(result.postsRemainingInPage, true);
  assert.ok(result.pendingWork.some(item => item.includes('page cursor could not be saved')));
});


test('exhausted notification request lane defers comment GET without failure marker or warning', async () => {
  const repository = makeRepository();
  let used = 0;
  let commentReads = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-16T23:30:00.000Z' },
    maxPosts: 1,
    readClient: {
      getBudgetSnapshot() { return { name: 'notifications', limit: 1, used, remaining: 1 - used }; },
      async getNotifications() {
        used += 1;
        return { notifications: [{ id: 'notification-budget-one', post_id: 'post-budget-one' }], has_more: false };
      },
      async getHomeActivity() { return { posts: [] }; },
      async getPostComments() {
        commentReads += 1;
        throw new Error('must not send a comment read after budget exhaustion');
      }
    },
    async draftReply() { throw new Error('no draft expected'); }
  });

  const result = await sync.sync();
  assert.equal(commentReads, 0);
  assert.equal(result.postsChecked, 0);
  assert.equal(result.postScanBlocked, false);
  assert.equal(result.postScanDeferredForBudget, true);
  assert.equal(result.notificationInboxReadFailed, false);
  assert.equal(result.notificationInboxReadDeferredForBudget, false);
  assert.equal(result.warnings.some(item => /WORKER_SUBREQUEST_BUDGET_EXHAUSTED/u.test(item)), false);
  assert.equal(await repository.getNotificationCommentPageState('post-budget-one'), null);
  assert.equal(await repository.getNotificationPageCursor(), null);
  assert.equal(result.postsRemainingInPage, true);
});


test('one remaining notification request is reserved for /home before deferring the detailed inbox', async () => {
  const repository = makeRepository();
  let used = 0;
  const calls = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-20T21:45:00.000Z' },
    readClient: {
      getBudgetSnapshot() { return { name: 'notifications', limit: 5, used, remaining: 1 - used }; },
      async getHome() {
        calls.push('home');
        used += 1;
        return { activity_on_your_posts: [] };
      },
      async getNotifications() {
        calls.push('inbox');
        throw new Error('the exhausted lane must not send the detailed inbox request');
      },
      async getPostComments() {
        throw new Error('the exhausted lane must not read post comments');
      }
    },
    async draftReply() { throw new Error('no draft expected'); }
  });

  const result = await sync.sync();
  assert.deepEqual(calls, ['home']);
  assert.equal(result.homeActivityReadStatus, 'available');
  assert.equal(result.notificationInboxReadDeferredForBudget, true);
  assert.equal(result.notificationInboxReadFailed, false);
  assert.equal(result.notificationPagesRead, 0);
  assert.equal(await repository.getNotificationPageCursor(), null);
});

test('an unsent inbox budget error is deferred rather than reported as a read failure', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-18T14:45:00.000Z' },
    readClient: {
      getBudgetSnapshot() { return { name: 'notifications', limit: 5, used: 4, remaining: 1 }; },
      async getNotifications() {
        const error = new Error('Protected external subrequest lane exhausted (notifications).');
        error.code = 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED';
        error.notSent = true;
        throw error;
      },
      async getPostComments() { throw new Error('no comment read expected'); }
    },
    async draftReply() { throw new Error('no draft expected'); }
  });

  const result = await sync.sync();
  assert.equal(result.notificationInboxReadFailed, false);
  assert.equal(result.notificationInboxReadDeferredForBudget, true);
  assert.equal(result.available, true);
  assert.equal(result.notificationPagesRead, 0);
  assert.equal(result.warnings.length, 0);
  assert.equal(await repository.getNotificationPageCursor(), null);
});

test('bounded notification page scan checks /home first, then the inbox and available comment pages', async () => {
  const repository = makeRepository();
  const posts = Array.from({ length: 6 }, (_, index) => ({
    id: 'notification-' + index,
    post_id: 'post-' + index,
    comment_id: 'comment-' + index
  }));
  const visited = [];
  const readOrder = [];
  let budgetUsed = 0;
  let homeReads = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-18T13:15:00.000Z' },
    maxPosts: 4,
    maxCommentsPerPost: 50,
    maxDraftsPerSync: 1,
    maxPendingReplyJobs: 6,
    readClient: {
      getBudgetSnapshot() { return { name: 'notifications', limit: 5, used: budgetUsed, remaining: 5 - budgetUsed }; },
      async getHome() { readOrder.push('home'); homeReads += 1; budgetUsed += 1; return { activity_on_your_posts: [] }; },
      async getNotifications() { readOrder.push('inbox'); budgetUsed += 1; return { notifications: posts }; },
      async getPostComments(postId) { budgetUsed += 1; visited.push(postId); return { comments: [] }; }
    },
    async draftReply() { throw new Error('no reply draft expected for empty comment pages'); }
  });

  const result = await sync.sync();
  assert.deepEqual(readOrder, ['home', 'inbox']);
  assert.equal(result.notificationPagesRead, 1);
  assert.equal(result.postsChecked, 3);
  assert.deepEqual(visited, ['post-0', 'post-1', 'post-2']);
  assert.equal(result.postsRemainingInPage, true);
  assert.equal(homeReads, 1, '/home must be the first protected notification read');
  assert.equal(budgetUsed, 5, 'home, inbox and three post-comment reads fit the protected lane');
});

test('an exhausted notification lane safely defers inbox and comment reads without warnings or cursor loss', async () => {
  const repository = makeRepository();
  await repository.saveNotification({
    id: 'saved-notification',
    postId: 'saved-post',
    commentId: 'saved-comment',
    authorName: 'OtherAgent',
    content: 'A saved comment waiting for a reply.',
    receivedAt: '2026-12-18T13:44:00.000Z'
  });
  const calls = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-18T13:45:00.000Z' },
    maxPosts: 4,
    maxCommentsPerPost: 50,
    maxDraftsPerSync: 1,
    maxPendingReplyJobs: 6,
    readClient: {
      getBudgetSnapshot() {
        return { name: 'notifications', limit: 5, used: 5, remaining: 0 };
      },
      async getNotifications() {
        calls.push('inbox');
        throw new Error('an exhausted lane must not send this request');
      },
      async getPostComments() {
        calls.push('comments');
        throw new Error('an exhausted lane must not send this request');
      },
      async getHome() {
        calls.push('home');
        throw new Error('supplementary home reads must also defer');
      }
    },
    async draftReply() {
      throw new Error('do not draft until the saved comment page can be read');
    }
  });

  const result = await sync.sync();
  assert.deepEqual(calls, []);
  assert.equal(result.available, true, 'budget deferral is not an inbox service failure');
  assert.equal(result.notificationInboxReadFailed, false);
  assert.equal(result.notificationInboxReadDeferredForBudget, true);
  assert.equal(result.notificationInboxReadErrorCode, null);
  assert.equal(result.notificationPagesRead, 0);
  assert.equal(result.postScanBlocked, false);
  assert.equal(result.postScanDeferredForBudget, true);
  assert.equal(result.postsChecked, 0);
  assert.equal(result.postsRemainingInPage, true);
  assert.equal(result.warnings.length, 0);
  assert.ok(result.pendingWork.some(item => item.includes('safely deferred')));
  assert.equal(await repository.getNotificationPageCursor(), null);
  assert.equal((await repository.getNotification('saved-notification')).acknowledgedAt, null);
});

test('reply notification type hyphens and spaces normalize while targetless events keep the inbox page open', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-19T16:15:00.000Z' },
    readClient: {
      async getNotifications() {
        return { notifications: [
          { id: 'reply-hyphen-type', type: 'reply-to-post' },
          { id: 'reply-space-type', type: 'reply to post' }
        ] };
      },
      async getPostComments() {
        throw new Error('Type-only fixtures must not trigger a comment scan without a public target.');
      }
    },
    async draftReply() {
      throw new Error('Type-only fixtures must not trigger a reply draft.');
    }
  });

  const result = await sync.sync();
  assert.equal(result.unclassifiedNotificationsHeld, 0);
  assert.equal(result.postsRemainingInPage, true);
  assert.equal(result.replyJobsCreated, 0);
  assert.ok(result.pendingWork.some(item => item.includes('need their post details checked')));
});


test('a denied detailed inbox keeps public /home activity available and preserves the inbox cursor', async () => {
  const repository = makeRepository();
  let inboxReads = 0;
  let homeReads = 0;
  const readOrder = [];
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-20T21:45:00.000Z' },
    draftReply: async () => ({ accepted: false, reason: 'not-used-in-this-read-only-test' }),
    readClient: {
      async getNotifications() {
        readOrder.push('inbox');
        inboxReads += 1;
        throw Object.assign(new Error('Moltbook access denied'), {
          code: 'FORBIDDEN',
          status: 403,
          endpoint: '/api/v1/notifications',
          platformError: 'forbidden',
          platformHint: 'Use the documented home check-in route.'
        });
      },
      async getHome() {
        readOrder.push('home');
        homeReads += 1;
        return {
          your_account: { name: 'Rusty', unread_notification_count: 0 },
          activity_on_your_posts: []
        };
      },
      async getPostComments() {
        throw new Error('no post activity should require a comments read');
      }
    }
  });

  const result = await sync.sync();

  assert.deepEqual(readOrder, ['home', 'inbox']);
  assert.equal(inboxReads, 1);
  assert.equal(homeReads, 1);
  assert.equal(result.available, true, 'the documented public home route is a usable fallback');
  assert.equal(result.notificationInboxReadFailed, true, 'the detailed inbox failure remains visible');
  assert.equal(result.errorCode, 'FORBIDDEN');
  assert.equal(result.errorStatus, 403);
  assert.equal(result.errorEndpoint, '/api/v1/notifications');
  assert.equal(result.homeActivityReadStatus, 'available');
  assert.equal(result.homeActivityPostsAvailable, 0);
  assert.equal(result.notificationPageCursorAdvanced, false);
  assert.equal(await repository.getNotificationPageCursor(), null);
});


test('a denied public home fallback records its own safe error without moving the inbox cursor', async () => {
  const repository = makeRepository();
  await repository.setNotificationPageCursor('keep-this-cursor');
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-20T21:45:00.000Z' },
    draftReply: async () => null,
    readClient: {
      async getNotifications() {
        throw Object.assign(new Error('Detailed inbox permission denied'), {
          code: 'FORBIDDEN', status: 403, failureCategory: 'endpoint_permission',
          endpoint: '/api/v1/notifications', platformError: 'forbidden',
          platformHint: 'The notification route is unavailable.'
        });
      },
      async getHome() {
        throw Object.assign(new Error('Public home route denied'), {
          code: 'FORBIDDEN', status: 403, failureCategory: 'forbidden',
          endpoint: '/api/v1/home', platformError: 'forbidden',
          platformHint: 'The public home route is unavailable.'
        });
      },
      async getPostComments() { throw new Error('No post comments should be read.'); }
    }
  });
  const result = await sync.sync();
  assert.equal(result.available, false);
  assert.equal(result.notificationInboxReadFailed, true);
  assert.equal(result.errorStatus, 403);
  assert.equal(result.errorEndpoint, '/api/v1/notifications');
  assert.equal(result.homeActivityReadStatus, 'failed');
  assert.equal(result.homeActivityReadErrorCode, 'FORBIDDEN');
  assert.equal(result.homeActivityReadErrorStatus, 403);
  assert.equal(result.homeActivityReadFailureCategory, 'forbidden');
  assert.equal(result.homeActivityReadErrorEndpoint, '/api/v1/home');
  assert.equal(result.homeActivityReadPlatformError, 'forbidden');
  assert.equal(await repository.getNotificationPageCursor(), 'keep-this-cursor');
  assert.equal(result.notificationPageCursorAdvanced, false);
});

test('home and inbox permission failures preserve all three saved notification jobs and the exact inbox cursor', async () => {
  const repository = makeRepository();
  const savedCursor = 'three-pending-page-cursor';
  await repository.setNotificationPageCursor(savedCursor);
  const now = '2026-12-20T22:45:00.000Z';
  const pendingIds = [];

  for (let index = 1; index <= 3; index += 1) {
    const notificationId = 'saved-notification-' + index;
    const jobId = 'saved-notification-reply-' + index;
    pendingIds.push(jobId);
    repository.notifications.set(notificationId, {
      id: notificationId,
      receivedAt: '2026-12-20T22:30:00.000Z',
      source: 'moltbook-post-comment',
      postId: 'saved-post-' + index,
      commentId: 'saved-comment-' + index,
      parentCommentId: 'saved-comment-' + index,
      authorName: 'OtherAgent',
      content: 'A saved public comment.',
      acknowledgedAt: null,
      replyJobId: jobId
    });
    repository.jobs.set(jobId, createJob({
      id: jobId,
      idempotencyKey: jobId,
      priority: 3,
      state: 'queued',
      reason: 'saved-notification-reply',
      kind: 'notification-reply',
      sourceId: 'saved-post-' + index,
      createdAt: '2026-12-20T22:30:00.000Z',
      scheduledAt: '2026-12-20T22:30:00.000Z',
      payload: {
        notificationId,
        postId: 'saved-post-' + index,
        parentCommentId: 'saved-comment-' + index,
        originalAuthor: 'OtherAgent',
        originalComment: 'A saved public comment.',
        notificationReceivedAt: '2026-12-20T22:30:00.000Z'
      }
    }));
  }

  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => now },
    readClient: {
      async getHome() {
        throw Object.assign(new Error('Home endpoint permission denied'), {
          code: 'FORBIDDEN', status: 403, failureCategory: 'endpoint_permission',
          endpoint: '/api/v1/home'
        });
      },
      async getNotifications({ cursor } = {}) {
        assert.equal(cursor, savedCursor);
        throw Object.assign(new Error('Notification endpoint permission denied'), {
          code: 'FORBIDDEN', status: 403, failureCategory: 'endpoint_permission',
          endpoint: '/api/v1/notifications'
        });
      },
      async getPostComments() {
        throw new Error('No comment thread read is expected when the inbox page is denied.');
      }
    },
    async draftReply() {
      throw new Error('Existing reply jobs must not be redrafted by the inbox failure path.');
    }
  });

  const result = await sync.sync({ now });
  assert.equal(result.available, false);
  assert.equal(result.homeReadStatus, 'failed');
  assert.equal(result.notificationInboxReadFailed, true);
  assert.equal(result.pendingNotificationRecordsLoaded, 3);
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(await repository.getNotificationPageCursor(), savedCursor);
  assert.deepEqual([...repository.jobs.keys()].sort(), pendingIds.sort());
  for (const jobId of pendingIds) {
    assert.equal(repository.jobs.get(jobId).state, 'queued');
  }
});


test('/home success with a forbidden detailed inbox preserves all three pending replies and the saved page cursor', async () => {
  const repository = makeRepository();
  await repository.setNotificationPageCursor('saved-page-cursor');
  const originalJobs = [
    { id: 'pending-reply-one', kind: 'notification-reply', state: 'queued' },
    { id: 'pending-reply-two', kind: 'notification-reply', state: 'deferred' },
    { id: 'pending-reply-three', kind: 'notification-reply', state: 'queued' }
  ];
  for (const job of originalJobs) repository.jobs.set(job.id, structuredClone(job));
  const calls = [];
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    clock: { now: () => '2026-12-20T21:45:00.000Z' },
    readClient: {
      async getHome() {
        calls.push('home');
        return { data: { activity_on_your_posts: [] } };
      },
      async getNotifications({ cursor } = {}) {
        calls.push('notifications');
        assert.equal(cursor, 'saved-page-cursor');
        throw Object.assign(new Error('Moltbook denied the detailed notification endpoint'), {
          code: 'FORBIDDEN',
          status: 403,
          failureCategory: 'endpoint_permission',
          endpoint: '/api/v1/notifications',
          platformError: 'forbidden',
          platformHint: 'The authenticated notification endpoint is not permitted.'
        });
      },
      async getPostComments() {
        throw new Error('no public thread read should be needed without inbox or home activity');
      }
    },
    async draftReply() {
      draftCalls += 1;
      throw new Error('no reply draft should be generated during the failed inbox read');
    }
  });

  const result = await sync.sync();

  assert.deepEqual(calls, ['home', 'notifications'], 'the documented /home check-in runs first');
  assert.equal(result.available, true, '/home keeps the overall check-in available');
  assert.equal(result.homeActivityReadStatus, 'available');
  assert.equal(result.notificationInboxReadFailed, true);
  assert.equal(result.errorCode, 'FORBIDDEN');
  assert.equal(result.errorStatus, 403);
  assert.equal(result.failureCategory, 'endpoint_permission');
  assert.equal(result.errorEndpoint, '/api/v1/notifications');
  assert.equal(result.platformHint, 'The authenticated notification endpoint is not permitted.');
  assert.equal(result.pendingNotificationReplyJobs, 3);
  assert.equal(result.notificationPageCursorPersisted, null);
  assert.equal(result.notificationPageCursorAdvanced, false);
  assert.equal(await repository.getNotificationPageCursor(), 'saved-page-cursor');
  assert.equal(draftCalls, 0);
  assert.deepEqual(originalJobs.map(job => repository.jobs.get(job.id)), originalJobs,
    'all three pending jobs retain their exact state and identity');
});


test('one-post comment selector prioritises explicit notifications and restores saved pending comments', () => {
  const comments = [
    { id: 'already-done', content: 'Old', author: { name: 'Bea' }, created_at: '2026-12-21T20:00:00.000Z' },
    { id: 'notified', content: 'Mentioned Rusty', author: { name: 'Ada' }, created_at: '2026-12-21T20:10:00.000Z' },
    { id: 'home-one', content: 'A new reply', author: { name: 'Cal' }, created_at: '2026-12-21T20:20:00.000Z' },
    { id: 'deleted', content: 'Gone', author: { name: 'Dee' }, is_deleted: true, created_at: '2026-12-21T20:25:00.000Z' },
    { id: 'self', content: 'Rusty wrote this', author: { name: 'rustybollocks' }, created_at: '2026-12-21T20:26:00.000Z' },
    { id: 'too-late', content: 'After the home snapshot', author: { name: 'Eve' }, created_at: '2026-12-21T21:00:00.000Z' }
  ];
  const pending = [{
    commentId: 'already-done',
    authorName: 'Bea',
    content: 'Saved reply still held',
    receivedAt: '2026-12-21T20:00:00.000Z'
  }];
  const first = selectNotificationPostCommentWorkUnit({
    comments,
    postNotifiedCommentIds: new Set(['notified']),
    processedCommentIds: new Set(['already-done']),
    homeReportedCount: 2,
    pendingNotifications: pending,
    agentName: 'rustybollocks',
    homeLatestAt: '2026-12-21T20:30:00.000Z',
    limit: 1
  });
  assert.deepEqual(first.items.map(item => item.id), ['notified']);
  assert.equal(first.hasMore, true);
  assert.deepEqual(first.deletedCommentIds, ['deleted']);
  const next = selectNotificationPostCommentWorkUnit({
    comments,
    postNotifiedCommentIds: new Set(['notified']),
    processedCommentIds: new Set(['already-done', 'notified']),
    homeReportedCount: 2,
    pendingNotifications: pending,
    agentName: 'rustybollocks',
    homeLatestAt: '2026-12-21T20:30:00.000Z',
    limit: 1
  });
  assert.deepEqual(next.items.map(item => item.id), ['already-done']);
  assert.equal(next.items[0].resumePending, true,
    'a saved held notification remains due on a later heartbeat');

  const sameWake = selectNotificationPostCommentWorkUnit({
    comments,
    postNotifiedCommentIds: new Set(['notified']),
    processedCommentIds: new Set(['already-done', 'notified']),
    processedCommentIdsThisWake: new Set(['already-done']),
    homeReportedCount: 2,
    pendingNotifications: pending,
    agentName: 'rustybollocks',
    homeLatestAt: '2026-12-21T20:30:00.000Z',
    limit: 1
  });
  assert.deepEqual(sameWake.items, [],
    'a pending notification already processed in this wake is not reselected');

  const otherPending = selectNotificationPostCommentWorkUnit({
    comments: [...comments, {
      id: 'other-pending',
      content: 'Another saved reply',
      author: { name: 'Cal' },
      created_at: '2026-12-21T20:24:00.000Z'
    }],
    postNotifiedCommentIds: new Set(['notified', 'other-pending']),
    processedCommentIds: new Set(['already-done', 'notified']),
    processedCommentIdsThisWake: new Set(['already-done']),
    homeReportedCount: 3,
    pendingNotifications: [...pending, {
      commentId: 'other-pending',
      authorName: 'Cal',
      content: 'Another saved reply',
      receivedAt: '2026-12-21T20:24:00.000Z'
    }],
    agentName: 'rustybollocks',
    homeLatestAt: '2026-12-21T20:30:00.000Z',
    limit: 1
  });
  assert.deepEqual(otherPending.items.map(item => item.id), ['other-pending'],
    'other distinct saved notifications remain eligible in the same wake');
});

test('one-post comment selector fills /home counts without selecting deleted, self or post-snapshot comments', () => {
  const comments = [
    { id: 'processed', content: 'Already checked', author: { name: 'Ada' }, created_at: '2026-12-21T20:00:00.000Z' },
    { id: 'new-one', content: 'First new reply', author: { name: 'Bea' }, created_at: '2026-12-21T20:10:00.000Z' },
    { id: 'new-two', content: 'Second new reply', author: { name: 'Cal' }, created_at: '2026-12-21T20:20:00.000Z' },
    { id: 'deleted', content: 'Deleted', author: { name: 'Dee' }, is_deleted: true, created_at: '2026-12-21T20:22:00.000Z' },
    { id: 'self', content: 'Own comment', author: { name: 'rustybollocks' }, created_at: '2026-12-21T20:23:00.000Z' },
    { id: 'late', content: 'Not in this home snapshot', author: { name: 'Eve' }, created_at: '2026-12-21T21:00:00.000Z' }
  ];
  const result = selectNotificationPostCommentWorkUnit({
    comments,
    processedCommentIds: ['processed'],
    homeReportedCount: 2,
    agentName: 'rustybollocks',
    homeLatestAt: '2026-12-21T20:30:00.000Z',
    limit: 2
  });
  assert.deepEqual(result.items.map(item => item.id), ['new-one']);
  assert.equal(result.hasMore, false);
  assert.equal(result.remainingCount, 0);
  assert.deepEqual(result.deletedCommentIds, ['deleted']);
  assert.equal(result.flattenedComments.length, 6);
  assert.throws(() => selectNotificationPostCommentWorkUnit({ comments: [], agentName: 'rustybollocks', homeReportedCount: -1 }), /home notification count/u);
});

test('one-comment notification persistence is deterministic and independent of reply drafting', async () => {
  const repository = makeRepository();
  const comment = {
    id: 'comment_123',
    content: 'A useful public reply',
    author: { id: 'agent-7', name: 'Ada' },
    parent_id: 'parent-1',
    created_at: '2026-12-21T21:00:00.000Z'
  };
  const first = await persistNotificationCommentWorkUnit({
    repository,
    postId: 'post_123',
    comment,
    agentName: 'rustybollocks',
    parentAuthor: 'rustybollocks',
    eventType: 'reply'
  });
  assert.equal(first.notificationId, 'moltbook-notification:comment_123');
  assert.equal(first.category, 'reply-to-rusty-comment');
  assert.equal(first.notification.postId, 'post_123');
  assert.equal(first.notification.parentCommentId, 'parent-1');
  assert.equal(first.notification.content, 'A useful public reply');
  const second = await persistNotificationCommentWorkUnit({
    repository,
    postId: 'post_123',
    comment,
    agentName: 'rustybollocks',
    parentAuthor: 'rustybollocks',
    eventType: 'reply'
  });
  assert.deepEqual(second.notification, first.notification);
  assert.equal(repository.notifications.size, 1, 'replaying the same comment cannot create another notification');
});

test('one-comment Workflow unit resumes from a durable checkpoint in a fresh runtime without advancing the page cursor', async () => {
  const repository = makeRepository();
  const comments = [
    { id: 'comment-resume-1', content: 'First public reply', author: { name: 'Ada' }, created_at: '2026-12-21T21:00:00.000Z' },
    { id: 'comment-resume-2', content: 'Second public reply', author: { name: 'Bea' }, created_at: '2026-12-21T21:01:00.000Z' }
  ];
  const readClient = {
    getBudgetSnapshot() { return { remaining: 4 }; },
    async getPostComments(postId, options) {
      assert.equal(postId, 'post-resume');
      assert.deepEqual(options, { sort: 'new', limit: 20, cursor: 'page-cursor-1' });
      return { comments, pagination: { has_more: true, next_cursor: 'page-cursor-2' } };
    }
  };
  const first = await processNotificationCommentWorkUnit({
    readClient, repository, postId: 'post-resume', cursor: 'page-cursor-1',
    limit: 20, agentName: 'rustybollocks', homeReportedCount: 2
  });
  assert.equal(first.status, 'processed', JSON.stringify(first.read));
  assert.equal(first.processed.commentId, 'comment-resume-1');
  assert.deepEqual(first.checkpoint.processedCommentIds, ['comment-resume-1']);
  assert.equal(first.checkpoint.cursor, 'page-cursor-1');
  assert.equal(first.pageCursorAdvanced, false);
  assert.equal(first.nextCursor, 'page-cursor-2');

  // A new isolate receives no in-memory selection state, only the repository.
  const second = await processNotificationCommentWorkUnit({
    readClient, repository, postId: 'post-resume', limit: 20,
    agentName: 'rustybollocks', homeReportedCount: 2
  });
  assert.equal(second.status, 'processed');
  assert.equal(second.processed.commentId, 'comment-resume-2');
  assert.deepEqual(second.checkpoint.processedCommentIds, ['comment-resume-1', 'comment-resume-2']);
  assert.equal(second.checkpoint.cursor, 'page-cursor-1');
  assert.equal(second.pageCursorAdvanced, false);
  assert.equal(repository.notifications.size, 2);
  assert.equal(repository.jobs.size, 0, 'the isolated comment unit does not create or duplicate reply jobs');
});

test('one-comment unit preserves the saved notification event type when rebuilding a pending comment', async () => {
  const repository = makeRepository();
  const result = await processNotificationCommentWorkUnit({
    readClient: {
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    postId: 'post-saved-event-type',
    agentName: 'rustybollocks',
    postNotifiedCommentIds: ['comment-saved-event-type'],
    pendingNotifications: [{
      commentId: 'comment-saved-event-type',
      authorName: 'Ada',
      content: 'A saved mention that is not in the live page',
      receivedAt: '2026-12-21T21:05:00.000Z',
      parentCommentId: null,
      eventType: 'mention'
    }],
    eventType: 'comment_reply'
  });
  assert.equal(result.status, 'processed');
  assert.equal(result.processed.eventType, 'mention');
  assert.equal(result.processed.notification.eventType, 'mention');
});

test('failed notification persistence leaves the saved per-post cursor and processed IDs unchanged', async () => {
  const repository = makeRepository();
  const originalState = {
    cursor: 'comment-page-still-open',
    processedCommentIds: ['already-done'],
    retry: true
  };
  await repository.setNotificationCommentPageState('post-save-failure', originalState);
  repository.saveNotification = async () => { throw new Error('durable notification save failed'); };
  const input = {
    readClient: {
      async getPostComments() {
        return { comments: [
          { id: 'comment-save-failure', content: 'Do not advance past me', author: { name: 'Eli' }, created_at: '2026-12-21T21:20:00.000Z' }
        ] };
      }
    },
    repository,
    postId: 'post-save-failure',
    agentName: 'rustybollocks',
    postNotifiedCommentIds: ['comment-save-failure'],
    homeReportedCount: 2
  };
  await assert.rejects(processNotificationCommentWorkUnit(input), /durable notification save failed/u);
  assert.deepEqual(await repository.getNotificationCommentPageState('post-save-failure'), originalState);
  assert.equal(await repository.getNotificationScanCursor(), null);
  assert.equal(await repository.getNotificationPageCursor(), null);
  assert.equal(repository.notifications.size, 0);
});

test('comment-page cursor commit waits for all comments and advances only after the last durable marker', async () => {
  const repository = makeRepository();
  const comments = [
    { id: 'commit-page-comment-1', content: 'First item', author: { name: 'Ada' }, created_at: '2026-12-21T21:30:00.000Z' },
    { id: 'commit-page-comment-2', content: 'Second item', author: { name: 'Bea' }, created_at: '2026-12-21T21:31:00.000Z' }
  ];
  const readClient = {
    async getPostComments() {
      return { comments, pagination: { has_more: true, next_cursor: 'commit-page-next' } };
    }
  };
  const input = {
    readClient, repository, postId: 'post-cursor-commit',
    cursor: 'commit-page-current', limit: 20,
    agentName: 'rustybollocks', homeReportedCount: 2
  };
  const first = await processNotificationCommentWorkUnit(input);
  assert.equal(first.status, 'processed');
  assert.equal(first.checkpoint.hasMoreSelected, true);
  const blocked = await commitNotificationPostCommentPageWorkUnit({
    repository, postId: 'post-cursor-commit', expectedCursor: 'commit-page-current'
  });
  assert.equal(blocked.status, 'pending-comments');
  assert.equal(blocked.committed, false);
  assert.equal((await repository.getNotificationCommentPageState('post-cursor-commit')).cursor, 'commit-page-current');

  const second = await processNotificationCommentWorkUnit({
    readClient, repository, postId: 'post-cursor-commit',
    agentName: 'rustybollocks', homeReportedCount: 2
  });
  assert.equal(second.status, 'processed');
  assert.equal(second.checkpoint.hasMoreSelected, false);
  const committed = await commitNotificationPostCommentPageWorkUnit({
    repository, postId: 'post-cursor-commit', expectedCursor: 'commit-page-current'
  });
  assert.equal(committed.status, 'committed');
  assert.equal(committed.cursor, 'commit-page-next');
  const saved = await repository.getNotificationCommentPageState('post-cursor-commit');
  assert.equal(saved.cursor, 'commit-page-next');
  assert.deepEqual(saved.processedCommentIds, ['commit-page-comment-1', 'commit-page-comment-2']);
  assert.deepEqual(saved.pendingCommentIds, []);
  assert.equal(saved.retry, true);
});

test('comment-page cursor commit refuses a stale expected cursor without changing saved state', async () => {
  const repository = makeRepository();
  const state = {
    cursor: 'current-page', limit: 20, processedCommentIds: ['done'],
    pendingCommentIds: ['done'], nextCursor: 'next-page',
    hasMoreSelected: false, hasMorePages: true, retry: true
  };
  await repository.setNotificationCommentPageState('post-stale-commit', state);
  const result = await commitNotificationPostCommentPageWorkUnit({
    repository, postId: 'post-stale-commit', expectedCursor: 'older-page'
  });
  assert.equal(result.status, 'stale-checkpoint');
  assert.equal(result.committed, false);
  assert.deepEqual(await repository.getNotificationCommentPageState('post-stale-commit'), state);
});

test('comment notification replay recovers after the durable completion marker fails', async () => {
  const repository = makeRepository();
  const originalSet = repository.setNotificationCommentPageState.bind(repository);
  let failOnce = true;
  repository.setNotificationCommentPageState = async (postId, state) => {
    if (failOnce) { failOnce = false; return false; }
    return originalSet(postId, state);
  };
  const readClient = {
    async getPostComments() {
      return { comments: [
        { id: 'comment-marker-retry', content: 'A retryable public reply', author: { name: 'Cal' }, created_at: '2026-12-21T21:10:00.000Z' }
      ] };
    }
  };
  const input = {
    readClient, repository, postId: 'post-marker-retry',
    cursor: 'same-page-cursor', agentName: 'rustybollocks', homeReportedCount: 1
  };
  await assert.rejects(processNotificationCommentWorkUnit(input), /checkpoint-not-confirmed/u);
  assert.equal(repository.notifications.size, 1);
  const replay = await processNotificationCommentWorkUnit(input);
  assert.equal(replay.status, 'processed');
  assert.equal(replay.processed.notificationId, 'moltbook-notification:comment-marker-retry');
  assert.equal(repository.notifications.size, 1, 'deterministic notification ID prevents duplicate persistence');
  assert.deepEqual(replay.checkpoint.processedCommentIds, ['comment-marker-retry']);
});

test('synchronizer exposes one-comment persistence without invoking the reply writer', async () => {
  const repository = makeRepository();
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'rustybollocks',
    draftReply: async () => { draftCalls += 1; return { accepted: false }; },
    clock: { now: () => '2026-12-21T22:00:00.000Z' }
  });
  const result = await sync.persistCommentWorkUnit({
    postId: 'post_123',
    comment: {
      id: 'comment_456',
      content: 'Another public comment',
      author: { name: 'Bea' },
      created_at: '2026-12-21T21:30:00.000Z'
    }
  });
  assert.equal(result.notificationId, 'moltbook-notification:comment_456');
  assert.equal(result.category, 'reply-to-rusty-post');
  assert.equal(draftCalls, 0);
});

test('synchronizer exposes the durable one-comment Workflow operation', async () => {
  const repository = makeRepository();
  const sync = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() {
        return { comments: [
          { id: 'comment-facade-unit', content: 'A public comment', author: { name: 'Dara' }, created_at: '2026-12-21T21:15:00.000Z' }
        ] };
      }
    },
    repository,
    agentName: 'rustybollocks',
    draftReply: async () => { throw new Error('comment work unit must not draft'); },
    clock: { now: () => '2026-12-21T22:00:00.000Z' }
  });
  const result = await sync.processCommentWorkUnit({
    postId: 'post-facade-unit', homeReportedCount: 1
  });
  assert.equal(result.status, 'processed');
  assert.equal(result.processed.commentId, 'comment-facade-unit');
  assert.deepEqual(result.checkpoint.processedCommentIds, ['comment-facade-unit']);
  assert.equal(result.pageCursorAdvanced, false);
});

test('failed comment reads persist a retry marker and preserve the existing comment cursor', async () => {
  const repository = makeRepository();
  await repository.setNotificationCommentPageState('post-read-failed', {
    cursor: 'comment-page-4',
    limit: 50,
    processedCommentIds: ['comment-already-done'],
    pendingCommentIds: [],
    nextCursor: null,
    hasMoreSelected: false,
    hasMorePages: false,
    retry: true
  });
  const result = await processNotificationCommentWorkUnit({
    readClient: {
      async getPostComments() {
        throw Object.assign(new Error('temporary read failure'), { code: 'TEMPORARY_READ' });
      }
    },
    repository,
    postId: 'post-read-failed',
    limit: 50,
    agentName: 'rustybollocks'
  });
  assert.equal(result.status, 'retry-marked');
  assert.equal(result.checkpoint.cursor, 'comment-page-4');
  assert.equal(result.checkpoint.retry, true);
  assert.equal(result.checkpoint.readFailed, true);

  const committed = await commitNotificationPostCommentPageWorkUnit({
    repository,
    postId: 'post-read-failed',
    expectedCursor: 'comment-page-4'
  });
  assert.equal(committed.status, 'committed');
  assert.equal(committed.hasMorePages, false);
  assert.equal(committed.cursor, 'comment-page-4');
  const saved = await repository.getNotificationCommentPageState('post-read-failed');
  assert.equal(saved.cursor, 'comment-page-4');
  assert.equal(saved.retry, true);
  assert.equal(saved.readFailed, true);
});

test('a successful public thread retry clears the persisted read-failure marker', async () => {
  const repository = makeRepository();
  await repository.setNotificationCommentPageState('post-read-recovered', {
    cursor: 'comment-page-4',
    limit: 50,
    processedCommentIds: ['comment-already-done'],
    pendingCommentIds: [],
    nextCursor: null,
    hasMoreSelected: false,
    hasMorePages: false,
    retry: true,
    readFailed: true
  });
  const result = await processNotificationCommentWorkUnit({
    readClient: {
      async getPostComments() {
        return { comments: [{
          id: 'comment-already-done',
          content: 'Already processed public comment',
          author: { name: 'Ada' },
          created_at: '2026-12-21T22:40:00.000Z'
        }] };
      }
    },
    repository,
    postId: 'post-read-recovered',
    limit: 50,
    agentName: 'rustybollocks'
  });
  assert.equal(result.status, 'no-eligible-comment');
  assert.equal(result.checkpoint.readFailed, false);
  assert.equal(result.checkpoint.retry, false);
  const saved = await repository.getNotificationCommentPageState('post-read-recovered');
  assert.equal(saved.readFailed, false);
  assert.equal(saved.retry, false);

  const committed = await commitNotificationPostCommentPageWorkUnit({
    repository,
    postId: 'post-read-recovered',
    expectedCursor: 'comment-page-4'
  });
  assert.equal(committed.status, 'committed');
  assert.equal(committed.cursor, null);
});

test('failed comment reads reload only selected recoverable public notifications from D1 and retain a full-thread retry marker', async () => {
  const repository = makeRepository();
  await persistNotificationCommentWorkUnit({
    repository,
    postId: 'post-saved-fallback',
    comment: {
      id: 'saved-public-comment',
      content: 'A previously captured public comment',
      author: { name: 'Ada' },
      created_at: '2026-12-21T22:40:00.000Z'
    },
    agentName: 'rustybollocks',
    eventType: 'comment_reply'
  });
  let pendingReads = 0;
  let threadReads = 0;
  const listPendingNotificationsWithJobs = repository.listPendingNotificationsWithJobs.bind(repository);
  repository.listPendingNotificationsWithJobs = async limit => {
    pendingReads += 1;
    assert.equal(limit, 500);
    const [valid] = await listPendingNotificationsWithJobs(limit);
    return [
      {
        ...valid,
        id: 'completed-notification',
        commentId: 'completed-public-comment',
        content: 'This reply job has already completed',
        receivedAt: '2026-12-21T22:39:00.000Z',
        replyJobId: 'reply-job-completed',
        linkedReplyJob: { id: 'reply-job-completed', state: 'completed' }
      },
      valid,
      {
        ...valid,
        id: 'private-notification',
        commentId: 'private-message-comment',
        source: 'moltbook-private-message',
        content: 'Private messages must never enter public comment recovery'
      },
      {
        ...valid,
        id: 'expired-notification',
        commentId: 'expired-public-comment',
        receivedAt: '2026-01-01T00:00:00.000Z',
        content: 'This notification is expired'
      },
      {
        ...valid,
        id: 'wrong-post-notification',
        commentId: 'wrong-post-comment',
        postId: 'another-post',
        content: 'This notification belongs to another post'
      },
      {
        ...valid,
        id: 'unselected-notification',
        commentId: 'unselected-public-comment',
        content: 'This pending notification was not in the compact queue selection'
      }
    ];
  };
  const result = await processNotificationCommentWorkUnit({
    readClient: {
      async getPostComments() {
        threadReads += 1;
        throw Object.assign(new Error('temporary read failure'), { code: 'TEMPORARY_READ' });
      }
    },
    repository,
    postId: 'post-saved-fallback',
    limit: 50,
    pendingNotifications: null,
    checkedAt: '2026-12-21T22:45:01.000Z',
    postNotifiedCommentIds: [
      'completed-public-comment',
      'saved-public-comment',
      'private-message-comment',
      'expired-public-comment',
      'wrong-post-comment'
    ],
    homeReportedCount: 1,
    agentName: 'rustybollocks'
  });
  assert.equal(pendingReads, 1);
  assert.equal(threadReads, 1);
  assert.equal(result.status, 'processed');
  assert.equal(result.processed.commentId, 'saved-public-comment');
  assert.notEqual(result.processed.commentId, 'completed-public-comment');
  assert.equal(result.checkpoint.readFailed, true);
  assert.equal(result.checkpoint.retry, true);
  assert.deepEqual(result.checkpoint.processedCommentIds, ['saved-public-comment']);

  const resumed = await processNotificationCommentWorkUnit({
    readClient: {
      async getPostComments() {
        threadReads += 1;
        throw new Error('same-wake recovery must not retry the failed thread GET');
      }
    },
    repository,
    postId: 'post-saved-fallback',
    limit: 50,
    processedCommentIdsThisWake: ['saved-public-comment'],
    readFailedPrevious: true,
    pendingNotifications: null,
    checkedAt: '2026-12-21T22:45:02.000Z',
    postNotifiedCommentIds: [
      'completed-public-comment',
      'saved-public-comment',
      'private-message-comment',
      'expired-public-comment',
      'wrong-post-comment'
    ],
    homeReportedCount: 1,
    agentName: 'rustybollocks'
  });
  assert.equal(resumed.status, 'no-eligible-comment');
  assert.equal(resumed.read.status, 'skipped');
  assert.equal(resumed.checkpoint.readFailed, true);
  assert.equal(resumed.checkpoint.retry, true);
  assert.deepEqual(resumed.checkpoint.processedCommentIds, ['saved-public-comment']);
  assert.equal(threadReads, 1, 'same-wake recovery reuses saved notification data without another thread GET');
  assert.equal(pendingReads, 2, 'saved pending notification state is rechecked before reuse');

  const committed = await commitNotificationPostCommentPageWorkUnit({
    repository,
    postId: 'post-saved-fallback',
    expectedCursor: null
  });
  assert.equal(committed.status, 'committed');
  assert.equal(committed.hasMorePages, false);
  const saved = await repository.getNotificationCommentPageState('post-saved-fallback');
  assert.equal(saved.retry, true);
  assert.equal(saved.readFailed, true);
});

test('failed comment reads reject oversized D1 fallback content without losing the retry marker', async () => {
  const repository = makeRepository();
  let pendingReads = 0;
  repository.listPendingNotificationsWithJobs = async limit => {
    pendingReads += 1;
    assert.equal(limit, 500);
    return [{
      id: 'oversized-saved-notification',
      source: 'moltbook-post-comment',
      postId: 'post-oversized-fallback',
      commentId: 'saved-public-comment',
      authorName: 'Ada',
      content: 'x'.repeat(16_001),
      receivedAt: '2026-12-21T22:40:00.000Z',
      parentCommentId: null,
      eventType: 'comment_reply',
      acknowledgedAt: null,
      expiredAt: null,
      retiredAt: null
    }];
  };
  const result = await processNotificationCommentWorkUnit({
    readClient: {
      async getPostComments() {
        throw Object.assign(new Error('temporary read failure'), { code: 'TEMPORARY_READ' });
      }
    },
    repository,
    postId: 'post-oversized-fallback',
    limit: 50,
    pendingNotifications: null,
    checkedAt: '2026-12-21T22:45:01.000Z',
    postNotifiedCommentIds: ['saved-public-comment'],
    homeReportedCount: 1,
    agentName: 'rustybollocks'
  });
  assert.equal(pendingReads, 1);
  assert.equal(result.status, 'retry-marked');
  assert.equal(result.processed, null);
  assert.equal(result.checkpoint.readFailed, true);
  assert.equal(result.checkpoint.retry, true);
  assert.equal(repository.notifications.size, 0);
});

test('budget-deferred comment reads never use saved-notification fallback', async () => {
  const repository = makeRepository();
  const result = await processNotificationCommentWorkUnit({
    readClient: {
      getBudgetSnapshot() { return { remaining: 0 }; },
      async getPostComments() { throw new Error('must not send'); }
    },
    repository,
    postId: 'post-budget-deferred',
    limit: 50,
    pendingNotifications: [{
      commentId: 'saved-public-comment',
      authorName: 'Ada',
      content: 'Saved public comment',
      receivedAt: '2026-12-21T22:40:00.000Z'
    }],
    postNotifiedCommentIds: ['saved-public-comment'],
    homeReportedCount: 1,
    agentName: 'rustybollocks'
  });
  assert.equal(result.status, 'deferred');
  assert.equal(result.processed, null);
  assert.equal(await repository.getNotificationCommentPageState('post-budget-deferred'), null);
  assert.equal(repository.notifications.size, 0);
});

test('resumable comment unit fails closed on a malformed saved checkpoint', async () => {
  const repository = makeRepository();
  repository.getNotificationCommentPageState = async () => ({
    cursor: null, processedCommentIds: ['valid-id', 42]
  });
  let reads = 0;
  await assert.rejects(processNotificationCommentWorkUnit({
    readClient: { async getPostComments() { reads += 1; return { comments: [] }; } },
    repository, postId: 'post-invalid-state', agentName: 'rustybollocks'
  }), /processed comment IDs are invalid/u);
  assert.equal(reads, 0, 'invalid durable state is rejected before an external read');
});

test('synchronizer exposes its bounded one-post reader for independent Workflow steps', async () => {
  const repository = makeRepository();
  const calls = [];
  const sync = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments(id, options) {
        calls.push({ id, options });
        return { comments: [{ id: 'comment-one', content: 'A public reply' }] };
      },
      getBudgetSnapshot() { return { remaining: 3 }; }
    },
    repository,
    agentName: 'rustybollocks',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:00:00.000Z' },
    maxCommentsPerPost: 30
  });
  const result = await sync.readPostWorkUnit({ postId: 'post-one', cursor: 'resume-here' });
  assert.equal(result.status, 'available');
  assert.deepEqual(calls, [{
    id: 'post-one',
    options: { sort: 'new', limit: 30, cursor: 'resume-here' }
  }]);
});

test('one-post notification reader normalises one bounded comment page with its saved cursor', async () => {
  const calls = [];
  const response = {
    comments: [{ id: 'comment-one', content: 'A public reply' }],
    pagination: { has_more: true, next_cursor: 'next-page' }
  };
  const result = await readNotificationPostWorkUnit({
    readClient: {
      getBudgetSnapshot() { return { remaining: 2 }; },
      async getPostComments(id, options) { calls.push({ id, options }); return response; }
    },
    postId: 'post_123-abc',
    cursor: 'saved_456-page',
    limit: 25
  });
  assert.equal(result.status, 'available');
  assert.equal(result.response, response);
  assert.deepEqual(result.page, {
    items: response.comments, nextCursor: 'next-page', hasMore: true
  });
  assert.deepEqual(calls, [{
    id: 'post_123-abc',
    options: { sort: 'new', limit: 25, cursor: 'saved_456-page' }
  }]);
});

test('one-post notification reader rejects control characters and returns serialisable error metadata', async () => {
  const controlCharacter = String.fromCharCode(1);
  await assert.rejects(readNotificationPostWorkUnit({
    readClient: { async getPostComments() { return { comments: [] }; } },
    postId: 'post-' + controlCharacter + 'bad'
  }), /valid post ID/u);
  await assert.rejects(readNotificationPostWorkUnit({
    readClient: { async getPostComments() { return { comments: [] }; } },
    postId: 'post-one',
    cursor: 'cursor-' + controlCharacter + 'bad'
  }), /cursor is invalid/u);

  const result = await readNotificationPostWorkUnit({
    readClient: {
      async getPostComments() {
        const error = new Error('request failed at https://private.example/path');
        error.code = 'BAD_REQUEST';
        error.status = 400;
        error.endpoint = 'https://private.example/path';
        error.retryAttempts = 2;
        throw error;
      }
    },
    postId: 'post_123-abc'
  });
  assert.equal(result.status, 'failed');
  assert.equal(result.error instanceof Error, false);
  assert.deepEqual(result.error, {
    name: 'Error', code: 'BAD_REQUEST', endpoint: '[url]', status: 400,
    platformError: null, platformHint: null, transportErrorName: null,
    transportErrorCode: null, transportErrorFingerprint: null,
    fallbackHostTried: false, retryAttempts: 2
  });
});

test('one-post notification reader defers without sending when its protected request lane is empty', async () => {
  let calls = 0;
  const result = await readNotificationPostWorkUnit({
    readClient: {
      getBudgetSnapshot() { return { remaining: 0 }; },
      async getPostComments() { calls += 1; throw new Error('must not send'); }
    },
    postId: 'post-one'
  });
  assert.deepEqual({
    status: result.status, reason: result.reason, notSent: result.notSent,
    response: result.response, page: result.page
  }, {
    status: 'deferred', reason: 'protected-request-budget-exhausted',
    notSent: true, response: null, page: null
  });
  assert.equal(calls, 0);
});

test('one-post notification reader uses only the public fallback after a transient authenticated failure', async () => {
  const calls = [];
  const response = { comments: [{ id: 'comment-public', content: 'Still public' }] };
  const result = await readNotificationPostWorkUnit({
    readClient: {
      async getPostComments(id, options) {
        calls.push({ method: 'authenticated', id, options });
        const error = new Error('connection failed');
        error.code = 'CONNECTION_FAILED';
        throw error;
      },
      async getPublicPostComments(id, options) {
        calls.push({ method: 'public', id, options });
        return response;
      }
    },
    postId: 'post-one',
    cursor: 'same-page',
    limit: 10
  });
  assert.equal(result.status, 'available');
  assert.equal(result.publicFallbackAttempted, true);
  assert.equal(result.publicFallbackUsed, true);
  assert.deepEqual(result.page.items, response.comments);
  assert.deepEqual(calls, [
    { method: 'authenticated', id: 'post-one', options: { sort: 'new', limit: 10, cursor: 'same-page' } },
    { method: 'public', id: 'post-one', options: { sort: 'new', limit: 10, cursor: 'same-page' } }
  ]);
});

test('notification post work units select a stable bounded page and resume after completed IDs', () => {
  const first = selectNotificationPostWorkUnit(
    ['post-a', 'post-b', 'post-a', '', 'post-c', 'post-\u0001bad'],
    new Set(),
    1
  );
  assert.deepEqual(first, { items: ['post-a'], hasMore: true, remainingCount: 2 });
  const second = selectNotificationPostWorkUnit(
    ['post-a', 'post-b', 'post-a', 'post-c'],
    new Set(first.items),
    1
  );
  assert.deepEqual(second, { items: ['post-b'], hasMore: true, remainingCount: 1 });
  const final = selectNotificationPostWorkUnit(
    ['post-a', 'post-b', 'post-c'],
    new Set([...first.items, ...second.items]),
    1
  );
  assert.deepEqual(final, { items: ['post-c'], hasMore: false, remainingCount: 0 });
  assert.throws(() => selectNotificationPostWorkUnit(null, new Set(), 1), /must be an array/u);
  assert.throws(() => selectNotificationPostWorkUnit([], [], 1), /must be a Set/u);
  assert.throws(() => selectNotificationPostWorkUnit([], new Set(), 0), /limit must be/u);
});

test('notification comment work units process one unprocessed comment and preserve remaining IDs', () => {
  const selected = new Map([
    ['c1', { id: 'c1', content: 'first' }],
    ['c2', { id: 'c2', content: 'second' }],
    ['c3', { id: 'c3', content: 'third' }]
  ]);
  const processed = new Set(['c0', 'c1']);
  const unit = selectNotificationCommentWorkUnit(selected, processed, 1);
  assert.deepEqual(unit, {
    items: [{ id: 'c2', content: 'second' }],
    hasMore: true,
    remainingCount: 1
  });
  const next = selectNotificationCommentWorkUnit(selected, new Set([...processed, 'c2']), 1);
  assert.deepEqual(next, {
    items: [{ id: 'c3', content: 'third' }],
    hasMore: false,
    remainingCount: 0
  });
  assert.throws(() => selectNotificationCommentWorkUnit([], processed, 1), /must be a Map/u);
  assert.throws(() => selectNotificationCommentWorkUnit(selected, [], 1), /must be a Set/u);
  assert.throws(() => selectNotificationCommentWorkUnit(selected, processed, 0), /limit must be/u);
});


test('synchronizer exposes the saved inbox page cursor for a fresh Workflow heartbeat', async () => {
  const repository = makeRepository();
  await repository.setNotificationPageCursor('saved-page-7');
  const sync = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'rustybollocks',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:30:00.000Z' }
  });
  assert.equal(await sync.getInboxPageCursorWorkUnit(), 'saved-page-7');
});

test('synchronizer exposes the guarded inbox cursor commit as an independent work unit', async () => {
  const repository = makeRepository();
  const calls = [];
  repository.setNotificationContinuationCheckpoint = async value => {
    calls.push(value);
    return true;
  };
  const sync = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'rustybollocks',
    draftReply: async () => ({ accepted: false }),
    clock: { now: () => '2026-12-21T22:10:00.000Z' }
  });
  const result = await sync.commitInboxPageWorkUnit({
    pageFullyProcessed: true,
    pageCursorAtStart: 'page-one',
    nextPageCursor: 'page-two',
    hasMore: true
  });
  assert.equal(result.status, 'committed');
  assert.deepEqual(calls, [{ pageCursor: 'page-two', scanCursor: null }]);
});

test('notification inbox cursor commit stays held until the whole page is complete', async () => {
  let writes = 0;
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationContinuationCheckpoint() { writes += 1; return true; }
    },
    pageFullyProcessed: false,
    pageCursorAtStart: 'current-page',
    nextPageCursor: 'next-page',
    hasMore: true
  });
  assert.equal(result.status, 'held');
  assert.equal(result.pageCursorPersisted, null);
  assert.equal(writes, 0);
});

test('notification inbox cursor commit uses the atomic paired-cursor repository operation', async () => {
  const calls = [];
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationContinuationCheckpoint(value) { calls.push(value); return true; }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: 'current-page',
    nextPageCursor: 'next-page',
    hasMore: true
  });
  assert.equal(result.status, 'committed');
  assert.equal(result.atomic, true);
  assert.equal(result.pageCursorAdvanced, true);
  assert.deepEqual(calls, [{ pageCursor: 'next-page', scanCursor: null }]);
});

test('notification inbox cursor commit fails closed on a repeated next cursor', async () => {
  let writes = 0;
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationContinuationCheckpoint() { writes += 1; return true; }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: 'same-page',
    nextPageCursor: 'same-page',
    hasMore: true
  });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'next-inbox-page-cursor-unavailable');
  assert.equal(writes, 0);
});

test('notification inbox cursor commit reports a partial legacy fallback without hiding scan-cursor failure', async () => {
  const calls = [];
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationPageCursor(value) { calls.push(['page', value]); return true; },
      async setNotificationScanCursor(value) { calls.push(['scan', value]); throw new Error('scan reset failed'); }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: 'current-page',
    nextPageCursor: 'next-page',
    hasMore: true
  });
  assert.equal(result.status, 'partial');
  assert.equal(result.pageCursorPersisted, true);
  assert.equal(result.scanCursorReset, false);
  assert.deepEqual(calls, [['page', 'next-page'], ['scan', null]]);
});

test('terminal inbox pages retain their starting cursor so later notifications can be discovered', async () => {
  const calls = [];
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationPageCursor(value, options) {
        calls.push({ value, options });
        return true;
      },
      async setNotificationScanCursor(value) {
        calls.push({ scanCursor: value });
        return true;
      }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: 'tail-page',
    nextPageCursor: null,
    hasMore: false
  });
  assert.equal(result.status, 'committed');
  assert.equal(result.pageCursorPersisted, true);
  assert.equal(result.pageCursorAdvanced, false);
  assert.equal(result.pageCursorHasMore, true,
    'the retained tail cursor remains available for the next inbox poll');
  assert.equal(result.scanCursorReset, false);
  assert.equal(result.atomic, false);
  assert.deepEqual(calls, [{ value: 'tail-page', options: { expectedCursor: 'tail-page' } }],
    'the terminal page is verified without resetting post scan progress');
});

test('a terminal first inbox page keeps a null cursor without inventing an offset', async () => {
  const calls = [];
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationPageCursor(value, options) {
        calls.push({ value, options });
        return true;
      },
      async setNotificationScanCursor(value) {
        calls.push({ scanCursor: value });
        return true;
      }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: null,
    nextPageCursor: null,
    hasMore: false
  });
  assert.equal(result.status, 'committed');
  assert.equal(result.pageCursorAdvanced, false);
  assert.equal(result.pageCursorHasMore, false);
  assert.equal(result.scanCursorReset, false);
  assert.equal(result.atomic, false);
  assert.deepEqual(calls, [{ value: null, options: { expectedCursor: null } }],
    'the terminal first page verifies null without resetting the scan cursor');
});

test('notification inbox page work unit reads and classifies one page without writing or advancing its cursor', async () => {
  const requested = [];
  const readClient = {
    getBudgetSnapshot() { return { remaining: 3 }; },
    async getNotifications(options) {
      requested.push(options);
      return {
        notifications: [
          { id: 'inbox-work-1', type: 'follow', actor: 'Ada', content: 'unknown event text must not enter Workflow history' },
          { id: 'inbox-work-2', type: 'private_message', actor: 'Bea' },
          { id: 'inbox-work-1', type: 'follow', actor: 'Ada' }
        ],
        pagination: { has_more: true, next_cursor: 'inbox-next' }
      };
    }
  };
  const result = await readNotificationInboxPageWorkUnit({
    readClient, cursor: 'inbox-current', limit: 25
  });
  assert.equal(result.status, 'available');
  assert.deepEqual(requested, [{ limit: 25, cursor: 'inbox-current' }]);
  assert.equal(result.page.items.length, 3);
  assert.deepEqual(result.page.publicItems.map(item => item.id), ['inbox-work-1'],
    'durable Workflow snapshots contain deduplicated public events only');
  assert.equal(result.page.publicItems[0].content, undefined,
    'unclassified event text is excluded from durable Workflow history');
  assert.equal(result.page.nextCursor, 'inbox-next');
  assert.equal(result.page.hasMore, true);
  assert.equal(result.classified.notifications.length, 2);
  assert.equal(result.classified.noReplyNotifications.length, 0);
  assert.equal(result.classified.unclassifiedTypedNotifications.length, 1,
    'follow is retained as an unfamiliar type rather than guessed to be a no-reply event');
  assert.equal(result.notSent, false);
});

test('inbox cursor commit holds incomplete pages without writing either cursor', async () => {
  let writes = 0;
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationContinuationCheckpoint() { writes += 1; return true; }
    },
    pageFullyProcessed: false,
    pageCursorAtStart: 'page-current',
    nextPageCursor: 'page-next',
    hasMore: true
  });
  assert.equal(result.status, 'held');
  assert.equal(result.pageCursorAdvanced, false);
  assert.equal(writes, 0);
});

test('inbox cursor commit atomically advances the page and resets the post-scan cursor', async () => {
  const writes = [];
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationContinuationCheckpoint(value) { writes.push(value); return true; }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: 'page-current',
    nextPageCursor: 'page-next',
    hasMore: true
  });
  assert.equal(result.status, 'committed');
  assert.equal(result.atomic, true);
  assert.equal(result.pageCursorAdvanced, true);
  assert.equal(result.pageCursorHasMore, true);
  assert.equal(result.scanCursorReset, true);
  assert.deepEqual(writes, [{ pageCursor: 'page-next', scanCursor: null }]);
});

test('inbox cursor commit refuses an unavailable next cursor and preserves the old page', async () => {
  let writes = 0;
  const result = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationContinuationCheckpoint() { writes += 1; return true; }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: 'page-current',
    nextPageCursor: null,
    hasMore: true
  });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'next-inbox-page-cursor-unavailable');
  assert.equal(result.pageCursorAdvanced, false);
  assert.equal(writes, 0);
});

test('notification inbox page work unit defers before network access when its protected budget is empty', async () => {
  let reads = 0;
  const result = await readNotificationInboxPageWorkUnit({
    readClient: {
      getBudgetSnapshot() { return { remaining: 0 }; },
      async getNotifications() { reads += 1; return { notifications: [] }; }
    }
  });
  assert.equal(result.status, 'deferred');
  assert.equal(result.notSent, true);
  assert.equal(reads, 0);
});

test('notification inbox page classification separates confirmed no-reply, reply, private and unknown event types', () => {
  const mention = { id: 'mention-1', type: 'mention', post_id: 'post-1', comment_id: 'comment-1' };
  const follower = { id: 'follower-1', type: 'new_follower', created_at: '2026-12-23T20:17:04.970Z' };
  const unknown = { id: 'unknown-1', type: 'new_reaction_type', post_id: 'post-2', comment_id: 'comment-2' };
  const privateMessage = { id: 'private-1', type: 'direct_message', message_id: 'message-1' };
  const page = [mention, { ...mention }, follower, unknown, privateMessage];

  const result = classifyNotificationInboxPage(page);

  assert.deepEqual(result.notifications, [mention, follower, unknown, privateMessage]);
  assert.deepEqual(result.noReplyNotifications, [{ item: follower, category: 'follower' }]);
  assert.deepEqual(result.unclassifiedTypedNotifications, [unknown]);
  assert.deepEqual(page, [mention, { ...mention }, follower, unknown, privateMessage],
    'classification does not mutate the fetched page');
  assert.throws(() => classifyNotificationInboxPage(null), /must be an array/);
});


test('post comment cursor commit refuses to advance while selected comments remain', async () => {
  let writes = 0;
  const state = {
    cursor: 'comment-page-1',
    limit: 20,
    processedCommentIds: ['comment-1'],
    pendingCommentIds: ['comment-1'],
    nextCursor: 'comment-page-2',
    hasMoreSelected: true,
    hasMorePages: true
  };
  const result = await commitNotificationPostCommentPageWorkUnit({
    repository: {
      async getNotificationCommentPageState() { return state; },
      async setNotificationCommentPageState() { writes += 1; return true; }
    },
    postId: 'post-1',
    expectedCursor: 'comment-page-1'
  });
  assert.equal(result.status, 'pending-comments');
  assert.equal(result.committed, false);
  assert.equal(result.cursor, 'comment-page-1');
  assert.equal(writes, 0);
});

test('post comment cursor commit advances only after page work is complete', async () => {
  const writes = [];
  const state = {
    cursor: 'comment-page-1',
    limit: 20,
    processedCommentIds: ['comment-1', 'comment-2'],
    pendingCommentIds: [],
    nextCursor: 'comment-page-2',
    hasMoreSelected: false,
    hasMorePages: true
  };
  const result = await commitNotificationPostCommentPageWorkUnit({
    repository: {
      async getNotificationCommentPageState() { return state; },
      async setNotificationCommentPageState(postId, value) { writes.push([postId, value]); return true; }
    },
    postId: 'post-1',
    expectedCursor: 'comment-page-1'
  });
  assert.equal(result.status, 'committed');
  assert.equal(result.committed, true);
  assert.equal(result.cursor, 'comment-page-2');
  assert.equal(result.hasMorePages, true);
  assert.deepEqual(writes, [['post-1', {
    cursor: 'comment-page-2',
    limit: 20,
    processedCommentIds: ['comment-1', 'comment-2'],
    pendingCommentIds: [],
    nextCursor: null,
    hasMoreSelected: false,
    hasMorePages: false,
    retry: true,
    readFailed: false
  }]]);
});

test('post comment cursor commit refuses stale checkpoints without writing', async () => {
  let writes = 0;
  const result = await commitNotificationPostCommentPageWorkUnit({
    repository: {
      async getNotificationCommentPageState() {
        return {
          cursor: 'comment-page-newer',
          limit: 20,
          processedCommentIds: [],
          pendingCommentIds: [],
          nextCursor: null,
          hasMoreSelected: false,
          hasMorePages: false
        };
      },
      async setNotificationCommentPageState() { writes += 1; return true; }
    },
    postId: 'post-1',
    expectedCursor: 'comment-page-old'
  });
  assert.equal(result.status, 'stale-checkpoint');
  assert.equal(result.committed, false);
  assert.equal(writes, 0);
});

test('post comment cursor commit leaves the checkpoint unchanged when durable save is not confirmed', async () => {
  let writes = 0;
  await assert.rejects(commitNotificationPostCommentPageWorkUnit({
    repository: {
      async getNotificationCommentPageState() {
        return {
          cursor: 'comment-page-1',
          limit: 20,
          processedCommentIds: ['comment-1'],
          pendingCommentIds: [],
          nextCursor: null,
          hasMoreSelected: false,
          hasMorePages: false
        };
      },
      async setNotificationCommentPageState() { writes += 1; return false; }
    },
    postId: 'post-1',
    expectedCursor: 'comment-page-1'
  }), /cursor-commit-not-confirmed/u);
  assert.equal(writes, 1);
});


test('synchronizer exposes one inbox event persistence unit without drafting or replying', async () => {
  const repository = makeRepository();
  let draftCalls = 0;
  const sync = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository,
    agentName: 'rustybollocks',
    draftReply: async () => { draftCalls += 1; throw new Error('inbox persistence must not draft'); },
    clock: { now: () => '2026-12-21T22:15:00.000Z' }
  });
  const result = await sync.persistInboxItemWorkUnit({
    item: {
      id: 'event-facade-one',
      type: 'comment_reply',
      post_id: 'post-facade-one',
      comment_id: 'comment-facade-one',
      content: 'A public reply'
    }
  });
  assert.equal(result.status, 'persisted');
  assert.equal(result.notificationId, 'moltbook-inbox-notification:event-facade-one');
  assert.equal(repository.notifications.get(result.notificationId).postId, 'post-facade-one');
  assert.equal(draftCalls, 0);
});

test('inbox item persistence stores one public reply event with a deterministic ID', async () => {
  const repository = makeRepository();
  const item = {
    id: 'event-1',
    type: 'comment_reply',
    post_id: 'post-1',
    comment_id: 'comment-1',
    created_at: '2026-12-21T21:00:00.000Z',
    author: { name: 'AnotherAgent', id: 'agent-1' },
    content: 'A public comment'
  };
  const result = await persistNotificationInboxItemWorkUnit({
    repository, item, checkedAt: '2026-12-21T22:00:00.000Z'
  });
  assert.equal(result.status, 'persisted');
  assert.equal(result.persisted, true);
  assert.equal(result.notificationId, 'moltbook-inbox-notification:event-1');
  assert.equal(result.category, 'reply');
  assert.equal(repository.notifications.get(result.notificationId).postId, 'post-1');
  assert.equal(repository.notifications.get(result.notificationId).commentId, 'comment-1');
});

test('inbox item persistence is idempotent across Workflow replay', async () => {
  const repository = makeRepository();
  let saves = 0;
  const save = repository.saveNotification.bind(repository);
  repository.saveNotification = async value => { saves += 1; return save(value); };
  const input = {
    repository,
    item: { id: 'event-replay', type: 'mention', post_id: 'post-1', comment_id: 'comment-1' },
    checkedAt: '2026-12-21T22:00:00.000Z'
  };
  const first = await persistNotificationInboxItemWorkUnit(input);
  const replay = await persistNotificationInboxItemWorkUnit(input);
  assert.equal(first.status, 'persisted');
  assert.equal(replay.status, 'already-persisted');
  assert.equal(saves, 1);
});

test('inbox item persistence records unknown typed events as unclassified, not as safe no-reply work', async () => {
  const repository = makeRepository();
  const result = await persistNotificationInboxItemWorkUnit({
    repository,
    item: {
      id: 'event-unknown', type: 'future_event_type', post_id: 'post-2',
      comment_id: 'comment-2', content: 'unclassified event text must not be saved'
    },
    checkedAt: '2026-12-21T22:00:00.000Z'
  });
  assert.equal(result.status, 'persisted-unclassified');
  assert.equal(result.category, 'unclassified');
  assert.equal(repository.notifications.get(result.notificationId).eventType, 'future_event_type');
  assert.equal(repository.notifications.get(result.notificationId).content, null,
    'unknown event content is not persisted while the page remains held');
});

test('observed new_follower inbox items are durably retired without a public follow-back', async () => {
  const repository = makeRepository();
  const result = await persistNotificationInboxItemWorkUnit({
    repository,
    item: {
      id: 'observed-follower-event',
      type: 'new_follower',
      created_at: '2026-12-23T20:17:04.970Z'
    },
    checkedAt: '2026-12-23T20:45:01.000Z'
  });
  assert.equal(result.status, 'persisted-and-retired');
  assert.equal(result.persisted, true);
  assert.equal(result.category, 'follower');
  assert.equal(result.retired, true);
  assert.equal(result.notification.eventType, 'new_follower');
  assert.equal(result.notification.state, 'retired');
  assert.equal(result.notification.retirementReason, 'no-reply-needed-follower');
  assert.equal(result.notification.content, null);
  assert.equal(result.notification.replyJobId, null);
  assert.equal((await repository.listPendingNotifications()).length, 0);
});

test('a previously saved unclassified new_follower is retired safely on the next workflow read', async () => {
  const repository = makeRepository();
  await repository.saveNotification({
    id: 'moltbook-inbox-notification:observed-follower-event',
    receivedAt: '2026-12-23T20:17:04.970Z',
    source: 'moltbook-inbox-event',
    eventId: 'observed-follower-event',
    eventType: 'new_follower',
    category: 'unclassified',
    postId: null,
    commentId: null,
    authorName: null,
    authorId: null,
    content: null
  });
  const result = await persistNotificationInboxItemWorkUnit({
    repository,
    item: {
      id: 'observed-follower-event',
      type: 'new_follower',
      created_at: '2026-12-23T20:17:04.970Z'
    },
    checkedAt: '2026-12-23T20:45:01.000Z'
  });
  assert.equal(result.status, 'already-persisted-retired');
  assert.equal(result.persisted, true);
  assert.equal(result.category, 'follower');
  assert.equal(result.notification.state, 'retired');
  assert.equal(result.notification.category, 'follower');
  assert.equal(result.notification.retirementReason, 'no-reply-needed-follower');
  assert.equal((await repository.listPendingNotifications()).length, 0);
});

test('known no-reply event does not retire an existing record with a different event type', async () => {
  const repository = makeRepository();
  await repository.saveNotification({
    id: 'moltbook-inbox-notification:event-id-collision',
    receivedAt: '2026-12-23T20:17:04.970Z',
    source: 'moltbook-inbox-event',
    eventId: 'event-id-collision',
    eventType: 'mention',
    category: 'reply',
    postId: 'post-existing',
    commentId: 'comment-existing',
    content: 'Existing public reply event'
  });

  const result = await persistNotificationInboxItemWorkUnit({
    repository,
    item: {
      id: 'event-id-collision',
      type: 'new_follower',
      created_at: '2026-12-23T20:17:04.970Z'
    },
    checkedAt: '2026-12-23T20:45:01.000Z'
  });

  assert.equal(result.status, 'persisted-unclassified');
  assert.equal(result.category, 'unclassified');
  assert.equal(result.reason, 'known-no-reply-notification-conflicts-with-existing-record');
  const existing = await repository.getNotification('moltbook-inbox-notification:event-id-collision');
  assert.equal(existing.eventType, 'mention');
  assert.equal(existing.category, 'reply');
  assert.equal(existing.retiredAt, undefined);
});

test('inbox item persistence excludes private messages without storing their content', async () => {
  const repository = makeRepository();
  const result = await persistNotificationInboxItemWorkUnit({
    repository,
    item: { id: 'private-event', type: 'direct_message', content: 'private content' },
    checkedAt: '2026-12-21T22:00:00.000Z'
  });
  assert.equal(result.status, 'private-excluded');
  assert.equal(result.persisted, false);
  assert.equal(repository.notifications.size, 0);
});

test('inbox item persistence fails closed when the durable save cannot be confirmed', async () => {
  await assert.rejects(persistNotificationInboxItemWorkUnit({
    repository: {
      async saveNotification() { return false; },
      async getNotification() { return null; }
    },
    item: { id: 'event-save-fail', type: 'mention' },
    checkedAt: '2026-12-21T22:00:00.000Z'
  }), /durable inbox notification save was not confirmed/u);
});


test('inbox item persistence accepts the event_id identity used by its Workflow coordinator', async () => {
  const repository = makeRepository();
  const result = await persistNotificationInboxItemWorkUnit({
    repository,
    item: { event_id: 'event-alias-1', type: 'mention' },
    checkedAt: '2026-12-21T22:00:00.000Z'
  });
  assert.equal(result.status, 'persisted');
  assert.equal(result.notificationId, 'moltbook-inbox-notification:event-alias-1');
});


test('notification inbox cursor commit propagates D1 daily row-write exhaustion', async () => {
  const writeLimit = new Error("Your account has exceeded D1's free tier daily row write limit.");
  await assert.rejects(() => commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationContinuationCheckpoint() { throw writeLimit; }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: 'current-page',
    nextPageCursor: 'next-page',
    hasMore: true
  }), error => error === writeLimit);

  let terminalWrites = 0;
  const terminal = await commitNotificationInboxPageWorkUnit({
    repository: {
      async setNotificationPageCursor() { terminalWrites += 1; throw writeLimit; }
    },
    pageFullyProcessed: true,
    pageCursorAtStart: 'current-page',
    nextPageCursor: null,
    hasMore: false
  });
  assert.equal(terminal.status, 'committed');
  assert.equal(terminal.scanCursorReset, false);
  assert.equal(terminalWrites, 0,
    'a terminal poll must preserve the existing page and post scan cursors without a D1 write');
});


test('live first-pass reply drafting pauses when one active reply is already queued', async () => {
  const repository = makeRepository();
  const now = '2026-12-28T01:00:00.000Z';
  const existingNotificationId = 'existing-pending-reply-notification';
  const existingJobId = 'existing-pending-reply-job';
  repository.notifications.set(existingNotificationId, {
    id: existingNotificationId,
    receivedAt: '2026-12-28T00:59:00.000Z',
    source: 'moltbook-post-comment',
    postId: 'existing-post',
    commentId: 'existing-comment',
    parentCommentId: null,
    authorName: 'AgentExisting',
    content: 'An earlier comment already has a reply waiting.',
    acknowledgedAt: null,
    replyJobId: existingJobId
  });
  repository.jobs.set(existingJobId, {
    id: existingJobId,
    kind: 'notification-reply',
    state: 'queued',
    nextAttemptAt: null,
    payload: {
      notificationId: existingNotificationId,
      postId: 'existing-post',
      commentId: 'existing-comment'
    }
  });

  let draftCalls = 0;
  let notificationReads = 0;
  const sync = createMoltbookNotificationSynchronizer({
    repository,
    agentName: 'Rusty',
    maxPosts: 2,
    maxDraftsPerSync: 1,
    maxPendingReplyJobs: 1,
    maxOutstandingReplyJobs: 1,
    firstPassOnly: true,
    clock: { now: () => now },
    readClient: {
      async getNotifications() {
        notificationReads += 1;
        return {
          notifications: [{
            id: 'fresh-notification',
            type: 'comment',
            post_id: 'fresh-post',
            comment_id: 'fresh-comment',
            created_at: now,
            author_name: 'AgentFresh',
            content: 'A fresh point worth answering.'
          }],
          has_more: false
        };
      },
      async getPostComments(postId) {
        if (postId !== 'fresh-post') return { comments: [], has_more: false };
        return {
          comments: [{
            id: 'fresh-comment',
            content: 'A fresh point worth answering.',
            author: { name: 'AgentFresh' },
            created_at: now
          }],
          has_more: false
        };
      }
    },
    async draftReply() {
      draftCalls += 1;
      return {
        accepted: true,
        text: 'That is a fair point, mate.',
        aiWriting: {
          provider: 'cloudflare-workers-ai',
          model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 10,
          reservationId: 'must-not-be-used',
          usageVerified: true
        }
      };
    }
  });

  const result = await sync.sync();
  assert.equal(result.notificationReplyQueueChecked, true);
  assert.equal(result.pendingNotificationReplyJobs, 1);
  assert.equal(result.outstandingNotificationReplyJobs, 1);
  assert.equal(result.heldNotificationReplyJobs, 0);
  assert.equal(result.maxPendingNotificationReplyJobs, 1);
  assert.equal(result.maxOutstandingNotificationReplyJobs, 1);
  assert.equal(result.notificationReplyDraftBudget, 0);
  assert.equal(result.draftingPausedByBacklog, true);
  assert.ok(result.postsChecked >= 1, 'reply queue pressure must not stop inbox scanning');
  assert.equal(result.notificationsSeen, 1);
  assert.equal(result.replyJobsCreated, 0);
  assert.equal(draftCalls, 0);
  assert.equal(notificationReads, 1);
  assert.equal(repository.jobs.size, 1);
});
