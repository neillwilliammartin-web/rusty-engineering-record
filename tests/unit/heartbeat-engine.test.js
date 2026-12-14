import test from 'node:test';
import assert from 'node:assert/strict';
import { createJob } from '../../src/domain/jobs.js';
import { createPublicActionIntent } from '../../src/domain/public-actions.js';
import * as engine from '../../src/application/heartbeat-engine.js';
import { createHarness } from '../helpers/heartbeat.js';
import { makePremiseAlignedPost } from '../helpers/fakes.js';

function job(id, kind, priority, now, scheduledAt = null) {
  return createJob({
    id, idempotencyKey: `moltbook:${id}`, priority,
    reason: `queued ${kind}`, kind, sourceId: id,
    payload: { text: `text for ${id}` }, scheduledAt, createdAt: now
  });
}

test('prioritises a due original post and saves intent before submit and public readback', async () => {
  assert.equal(typeof engine.runHeartbeat, 'function');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-1'] });
  const jobs = [
    job('comment-1', 'ordinary-comment', 2, now),
    job('post-1', 'post', 1, now, now)
  ];
  const result = await engine.runHeartbeat({
    runId: 'run-1', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'post-1');
  assert.equal(result.job.state, 'completed');
  assert.equal(h.events.indexOf('save-intent') < h.events.indexOf('submit'), true);
  assert.equal(h.events.indexOf('submit') < h.events.indexOf('readback'), true);
  assert.equal(h.heartbeatState.postCountByUtcDate['2026-12-07'], 1);
});

test('rechecks deferred jobs after inbox work so a retry becoming due mid-invocation is not missed', async () => {
  let clockNow = '2026-12-11T04:15:47.000Z';
  const h = createHarness({ now: clockNow, visibleIds: ['comment-due-during-wake'] });
  h.ports.clock = { now: () => clockNow };
  h.ports.notifications = { async sync() {
    clockNow = '2026-12-11T04:15:51.000Z';
    return { available: true, pendingWork: [] };
  } };
  const dueDuringWake = createJob({
    id: 'comment-due-during-wake',
    idempotencyKey: 'comment-due-during-wake',
    priority: 2,
    state: 'deferred',
    reason: 'controlled-retry',
    nextAttemptAt: '2026-12-11T04:15:50.000Z',
    kind: 'ordinary-comment',
    sourceId: 'comment-due-during-wake',
    payload: { text: 'A short, safe comment.' },
    createdAt: '2026-12-11T04:00:00.000Z'
  });
  const result = await engine.runHeartbeat({
    runId: 'retry-due-during-invocation',
    leaseMs: 60_000,
    jobs: [dueDuringWake],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'comment-due-during-wake');
  assert.equal(h.platform.writes.length, 1);
});

test('a due scheduled post is processed first, then the independent research cycle still runs', async () => {
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-priority-1'] });
  let researchCalls = 0;
  let notificationSyncCalls = 0;
  h.ports.notifications = { async sync() { notificationSyncCalls += 1; return { available: true, pendingWork: [] }; } };
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 10 }; } };
  const result = await engine.runHeartbeat({
    runId: 'post-before-research', leaseMs: 60_000,
    jobs: [job('post-priority-1', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'post-priority-1');
  assert.equal(researchCalls, 1);
  assert.equal(notificationSyncCalls, 1);
});

test('a due community comment is processed first and discovery still runs afterwards', async () => {
  const now = '2026-12-07T09:02:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-before-notification'] });
  let researchCalls = 0;
  let notificationSyncCalls = 0;
  h.ports.notifications = { async sync() { notificationSyncCalls += 1; return { available: false, reason: 'inbox-unavailable' }; } };
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 10 }; } };
  const result = await engine.runHeartbeat({
    runId: 'comment-before-notification', leaseMs: 60_000,
    jobs: [job('comment-before-notification', 'ordinary-comment', 4, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'comment-before-notification');
  assert.equal(notificationSyncCalls, 1);
  assert.equal(researchCalls, 1);
});

test('an unverified inbox never sends an old notification reply but does not block an ordinary comment', async () => {
  const now = '2026-12-07T09:03:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-during-inbox-outage'] });
  h.ports.notifications = { async sync() { return { available: false, reason: 'inbox-unavailable' }; } };
  const result = await engine.runHeartbeat({
    runId: 'safe-comment-during-inbox-outage', leaseMs: 60_000,
    jobs: [
      job('old-notification-reply', 'notification-reply', 1, now),
      job('comment-during-inbox-outage', 'ordinary-comment', 4, now)
    ],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'comment-during-inbox-outage');
  assert.equal(h.events.includes('submit'), true);
  assert.equal(h.events.some(item => item.includes('old-notification-reply')), false);
});

test('the daily post cap parks posts until UTC reset but still allows ordinary comments', async () => {
  const now = '2026-12-08T22:50:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-after-daily-post-cap'] });
  h.heartbeatState.postCountByUtcDate = { '2026-12-08': 5 };
  let notificationSyncCalls = 0;
  h.ports.notifications = { async sync() { notificationSyncCalls += 1; return { available: true, pendingWork: [] }; } };
  const scheduledPostBase = job('post-after-daily-post-cap', 'post', 1, now);
  const scheduledPost = { ...scheduledPostBase, payload: { ...scheduledPostBase.payload, postSlotKey: '2026-12-08:mischief-humour' } };
  const jobs = [scheduledPost, job('comment-after-daily-post-cap', 'ordinary-comment', 4, now)];
  const result = await engine.runHeartbeat({
    runId: 'comment-after-daily-post-cap',
    leaseMs: 60_000,
    jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'comment-after-daily-post-cap');
  assert.equal(notificationSyncCalls, 1);
  assert.equal(h.events.includes('submit'), true);
  assert.equal(jobs[0].state, 'deferred');
  assert.equal(jobs[0].nextAttemptAt, '2026-12-09T00:00:00.000Z');
});

test('the daily post cap does not block notifications or research when no other work is due', async () => {
  const now = '2026-12-08T22:51:00.000Z';
  const h = createHarness({ now });
  h.heartbeatState.postCountByUtcDate = { '2026-12-08': 5 };
  let notificationSyncCalls = 0;
  let researchCalls = 0;
  h.ports.notifications = { async sync() { notificationSyncCalls += 1; return { available: true, pendingWork: [] }; } };
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 3 }; } };
  const result = await engine.runHeartbeat({
    runId: 'research-after-daily-post-cap',
    leaseMs: 60_000,
    jobs: [job('post-after-daily-post-cap', 'post', 1, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(notificationSyncCalls, 1);
  assert.equal(researchCalls, 1);
  assert.equal(h.events.includes('submit'), false);
});

test('a notification inbox outage does not stop independent discussion discovery', async () => {
  const now = '2026-12-07T09:04:00.000Z';
  const h = createHarness({ now });
  let researchCalls = 0;
  h.ports.notifications = { async sync() { return { available: false, reason: 'inbox-unavailable' }; } };
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 10 }; } };
  const result = await engine.runHeartbeat({
    runId: 'inbox-outage-before-discovery', leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'notification-inbox-unavailable');
  assert.equal(researchCalls, 1);
});

test('held notification work does not starve independent research or discovery', async () => {
  const now = '2026-12-07T09:05:00.000Z';
  const h = createHarness({ now });
  let researchCalls = 0;
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [{ id: 'notification-1' }] }; } };
  h.ports.storage.listOpenJobs = async () => [];
  h.ports.research = { async runCycle() { researchCalls += 1; return { discussionsFound: 10 }; } };
  const result = await engine.runHeartbeat({
    runId: 'notification-does-not-starve-research', leaseMs: 60_000, jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'notification-reply-needs-a-safe-draft');
  assert.equal(researchCalls, 1, 'discovery must run even while a notification reply remains held');
  assert.deepEqual(result.pendingNotificationWork, [{ id: 'notification-1' }]);
});

test('research-created community work can proceed while a notification reply remains held', async () => {
  const now = '2026-12-07T09:06:00.000Z';
  const h = createHarness({ now, visibleIds: ['discovered-comment'] });
  const discovered = job('discovered-comment', 'ordinary-comment', 4, now);
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [{ id: 'held-notification' }] }; } };
  h.ports.research = { async runCycle() {
    return { initialCommentsQueued: 1, discussionsFound: 1 };
  } };
  h.ports.storage.listOpenJobs = async () => [discovered];
  const result = await engine.runHeartbeat({
    runId: 'community-work-with-held-notification', leaseMs: 60_000, jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'discovered-comment');
  assert.equal(h.platform.writes.length, 1);
  assert.deepEqual(result.pendingNotificationWork, [{ id: 'held-notification' }]);
});

test('defers a write until 21 seconds after the last public attempt', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-1'] });
  h.heartbeatState.lastPublicWriteAt = '2026-12-07T11:59:50.000Z';
  const jobs = [job('comment-1', 'ordinary-comment', 2, now)];
  const result = await engine.runHeartbeat({
    runId: 'run-2', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'deferred');
  assert.equal(jobs[0].state, 'deferred');
  assert.equal(jobs[0].nextAttemptAt, '2026-12-07T12:00:11.000Z');
  assert.equal(h.platform.writes.length, 0);
});

test('a saved intent without an outcome is treated as unknown and read back before any resubmission', async () => {
  const now = '2026-12-07T12:30:00.000Z';
  const originalCreatedAt = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const id = 'comment-intent-without-outcome';
  const idempotencyKey = 'moltbook:comment-intent-without-outcome';
  const payload = { text: 'A previously intended public comment.' };
  h.storage.intents.push(createPublicActionIntent({
    id, idempotencyKey, kind: 'ordinary-comment', sourceId: 'post-43',
    payload, createdAt: originalCreatedAt
  }));
  const jobs = [createJob({
    id, idempotencyKey, priority: 3, state: 'queued',
    reason: 'recovering-intent-without-outcome', kind: 'ordinary-comment',
    sourceId: 'post-43', payload, createdAt: originalCreatedAt
  })];
  let readbackCalls = 0;
  h.platform.readPublic = async (_actionId, intent, submission) => {
    readbackCalls += 1;
    assert.equal(intent.createdAt, originalCreatedAt);
    assert.equal(submission, null);
    return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'temporary-readback-unavailable' };
  };
  const result = await engine.runHeartbeat({
    runId: 'intent-without-outcome-readback', leaseMs: 60_000,
    jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'public-readback-unavailable');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.storage.outcomes.at(-1).transportOutcome, 'unknown-before-recovery');
});

test('reconciles an uncertain public write by readback only and never resubmits it', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const jobs = [job('comment-uncertain', 'ordinary-comment', 2, now)];
  const first = await engine.runHeartbeat({
    runId: 'run-3', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(first.resolution.state, 'uncertain');
  assert.equal(first.job.state, 'held');

  h.clock.set('2026-12-07T12:30:00.000Z');
  h.platform.readbacks.push('comment-uncertain');
  jobs[0] = createJob({
    ...first.job, state: 'queued', reason: 'retrying-readback-only-recovery', nextAttemptAt: null
  });
  const second = await engine.runHeartbeat({
    runId: 'run-4', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.resolution.state, 'visible');
  assert.equal(second.job.state, 'completed');
  assert.equal(second.publicWrites, 0);
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.events.filter(event => event === 'readback').length, 2);
});

test('keeps uncertain actions held with a bounded readback-only retry time', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const jobs = [job('comment-still-uncertain', 'ordinary-comment', 2, now)];
  const first = await engine.runHeartbeat({
    runId: 'run-uncertain-first', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  h.clock.set('2026-12-07T12:30:00.000Z');
  jobs[0] = createJob({
    ...first.job, state: 'queued', reason: 'retrying-readback-only-recovery', nextAttemptAt: null
  });
  const second = await engine.runHeartbeat({
    runId: 'run-uncertain-second', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.job.state, 'held');
  assert.equal(second.job.reason, 'public-readback-not-confirmed');
  assert.equal(second.job.nextAttemptAt, '2026-12-07T13:00:00.000Z');
  assert.equal(second.publicWrites, 0);
  assert.equal(h.platform.writes.length, 1);
});

test('stops automatic readback recovery after six checks without resending the public action', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now });
  const jobs = [job('comment-recovery-limit', 'ordinary-comment', 2, now)];
  const first = await engine.runHeartbeat({
    runId: 'run-recovery-limit-first', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(first.job.state, 'held');

  let result = first;
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    h.clock.set(result.job.nextAttemptAt);
    jobs[0] = createJob({
      ...result.job,
      state: 'queued',
      reason: 'retrying-readback-only-recovery',
      nextAttemptAt: null
    });
    result = await engine.runHeartbeat({
      runId: `run-recovery-limit-${attempt}`,
      leaseMs: 60_000,
      jobs,
      heartbeatState: h.heartbeatState
    }, h.ports);
  }

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.job.state, 'held');
  assert.equal(result.job.reason, 'public-readback-recovery-exhausted');
  assert.equal(result.job.nextAttemptAt, null);
  assert.equal(result.job.payload.publicReadbackAttemptCount, 6);
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.events.filter(event => event === 'readback').length, 7);
});

test('does not send if the intent cannot be saved first', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-1'], saveIntent: false });
  const jobs = [job('comment-1', 'ordinary-comment', 2, now)];
  const result = await engine.runHeartbeat({
    runId: 'run-5', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'held');
  assert.equal(result.job.reason, 'intent-save-not-confirmed');
  assert.equal(h.platform.writes.length, 0);
});

test('parks a sixth post until the next UTC day without stopping other work', async () => {
  const now = '2026-12-07T22:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-6'] });
  h.heartbeatState.postCountByUtcDate['2026-12-07'] = 5;
  const jobs = [job('post-6', 'post', 1, now, now)];
  const result = await engine.runHeartbeat({
    runId: 'run-6', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState, utcDateCount: 5
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(h.platform.writes.length, 0);
  assert.equal(jobs[0].state, 'held');
});

test('one heartbeat allows up to three shared comment actions', async () => {
  const now = '2026-12-07T12:00:00.000Z';
  const ids = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  const h = createHarness({ now, visibleIds: ids });
  const jobs = ids.map((id) => job(id, 'ordinary-comment', 2, now));
  const result = await engine.runHeartbeat({
    runId: 'run-7', leaseMs: 60_000, jobs, heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.ordinaryCommentsSent <= 3, true);
  assert.equal(h.platform.writes.length <= 3, true);
});

test('checks the public profile on every acquired heartbeat, even with an empty queue', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now });
  const result = await engine.runHeartbeat({
    runId: 'run-profile-check', leaseMs: 60_000, jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(h.platform.profileChecks.length, 1);
  assert.equal(h.events[0], 'profile-check');
});

test('every heartbeat saves the full public post and comment snapshot for owner readback', async () => {
  const now = '2026-12-09T07:45:00.000Z';
  const h = createHarness({ now });
  h.platform.setPublicProfileSnapshot({
    available: true,
    profile: { name: 'rustybollocks', id: 'rusty-1', publicUrl: 'https://www.moltbook.com/u/rustybollocks' },
    publicFeed: {
      source: 'moltbook-public-agent-profile',
      publicProfileUrl: 'https://www.moltbook.com/u/rustybollocks',
      recentPosts: 1,
      recentComments: 1,
      posts: [
        { id: 'post-live-1', title: 'A post', text: 'Exact public post text.',
          verificationStatus: 'verified', publiclyListed: true, verificationPassed: true, profileListedAndVerified: true,
          publicUrl: 'https://www.moltbook.com/post/post-live-1' },
        { id: 'post-pending-2', title: 'A pending post', text: 'Visible while verification is pending.',
          verificationStatus: 'pending', publiclyListed: true, verificationPassed: false, profileListedAndVerified: false,
          publicUrl: 'https://www.moltbook.com/post/post-pending-2' }
      ],
      comments: [
        { id: 'comment-live-1', postId: 'post-live-1', text: 'Exact public comment text.',
          verificationStatus: 'verified', publiclyListed: true, profileListedAndVerified: true,
          publicUrl: 'https://www.moltbook.com/post/post-live-1' },
        { id: 'comment-pending-2', postId: 'post-live-1', text: 'Visible pending comment.',
          verificationStatus: 'pending', publiclyListed: true, profileListedAndVerified: false,
          publicUrl: 'https://www.moltbook.com/post/post-live-1' }
      ]
    }
  });
  const result = await engine.runHeartbeat({
    runId: 'run-profile-snapshot', logicalHeartbeatId: 'logical-profile-snapshot',
    leaseMs: 60_000, jobs: [], heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'idle');
  const saved = h.storage.heartbeatEvents.find(event => event.type === 'profile-check-completed');
  assert.ok(saved);
  assert.equal(saved.details.publicActivitySnapshot.posts[0].text, 'Exact public post text.');
  assert.equal(saved.details.publicActivitySnapshot.comments[0].text, 'Exact public comment text.');
  assert.equal(saved.details.publicActivitySnapshot.comments[0].verificationStatus, 'verified');
  assert.equal(saved.details.publicListedPostsCount, 2, 'the rendered profile card list is counted separately');
  assert.equal(saved.details.publicListedCommentsCount, 2, 'profile API comment entries are counted separately from verification');
  assert.equal(saved.details.publicListedVerifiedPostsCount, 1);
  assert.equal(saved.details.publicListedVerifiedCommentsCount, 1);
});

test('unavailable public profile is recorded but does not block an original post', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-profile'] });
  h.platform.setProfileAvailable(false);
  const jobs = [job('post-profile', 'post', 1, now, now)];
  const result = await engine.runHeartbeat({
    runId: 'run-profile-unavailable', leaseMs: 60_000, jobs,
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.platform.writes[0].kind, 'post');
  assert.equal(jobs[0].state, 'completed');
  assert.equal(h.events.includes('profile-check'), true);
  assert.equal(h.events.indexOf('profile-check') < h.events.indexOf('submit'), true);
});

test('unavailable public profile does not block an ordinary comment', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-profile'] });
  h.platform.setProfileAvailable(false);
  const jobs = [job('comment-profile', 'ordinary-comment', 2, now)];
  const result = await engine.runHeartbeat({
    runId: 'run-comment-profile-unavailable', leaseMs: 60_000, jobs,
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.platform.writes[0].kind, 'ordinary-comment');
  assert.equal(jobs[0].state, 'completed');
});

test('notification inbox failure does not block a due original post', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-notification-outage'] });
  h.ports.notifications = { sync: async () => ({ available: false, reason: 'inbox-temporarily-unavailable' }) };
  const jobs = [job('post-notification-outage', 'post', 1, now, now)];
  const result = await engine.runHeartbeat({
    runId: 'run-inbox-unavailable', leaseMs: 60_000, jobs,
    heartbeatState: h.heartbeatState, utcDateCount: 0
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(jobs[0].state, 'completed');
});

test('saves the action intent before attempting a resource reservation', async () => {
  const now = '2026-12-07T14:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['comment-budget'] });
  const jobToRun = job('comment-budget', 'ordinary-comment', 2, now);
  const state = h.ledger;
  const reserved = state.reservations;
  const result = await engine.runHeartbeat({
    runId: 'run-budget-order', leaseMs: 60_000, jobs: [jobToRun],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.status, 'processed');
  assert.equal(h.storage.intents.length, 1);
  assert.equal(reserved.size, 1);
});

test('post heartbeat automatically publishes its saved, self-checked draft without owner approval', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-idea-auto'] });
  const slot = createDailyPostSlots('2026-12-07')[0];
  const post = createJob({ id: 'post-idea-auto', idempotencyKey: 'moltbook:auto-post', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key, postDraftQaFeedback: { errors: ['editorial-score-below-threshold'] } }, scheduledAt: now, createdAt: now });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 45 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const learnedDrafts = [{
    kind: 'writing-draft-learning',
    status: 'rejected',
    diagnosticReasons: [
      'editorial-reader-value-needs-improvement',
      'editorial-wit-and-edge-needs-improvement',
      'editorial-score-below-threshold'
    ]
  }];
  let writingInput;
  let expectedText;
  const writing = { async draftPost(input) {
    writingInput = input;
    expectedText = makePremiseAlignedPost(input);
    return { accepted: true, text: expectedText };
  } };
  const result = await engine.runHeartbeat({ runId: 'run-auto-post', leaseMs: 60000, jobs: [post], heartbeatState: h.heartbeatState, utcDateCount: 0 },
    { ...h.ports, ideaRepository, ideaCards, writing, researchRepository: { async listResearchRecords() { return learnedDrafts; } } });
  assert.equal(result.status, 'processed');
  assert.equal(h.platform.writes.length, 1);
  assert.equal(h.events.includes('save-intent'), true);
  const [savedDraft] = await ideaRepository.listPostDraftHistory(10);
  assert.equal(savedDraft.status, 'ready');
  assert.equal(savedDraft.aiGenerated, true);
  assert.equal(savedDraft.text, expectedText);
  assert.equal(writingInput.writingBrief.kind, 'post');
  assert.equal(writingInput.writingBrief.themes.length, 5);
  assert.ok(writingInput.writingBrief.rules.some(rule => rule.includes('180–350 characters')));
  assert.match(writingInput.writingBrief.instruction, /180–350 characters \(roughly 30–55 words\)/u);
  assert.match(writingInput.writingBrief.instruction, /Keep the approved idea’s central premise and key details/u);
  assert.match(writingInput.writingBrief.instruction, /fresh, fair, dry turn/u);
  assert.ok(writingInput.sharedCreativeContext);
  assert.ok(Array.isArray(writingInput.sharedCreativeContext.recentHistory));
  assert.ok(Array.isArray(writingInput.sharedCreativeContext.writingFeedbackRules));
  assert.deepEqual(writingInput.writingBrief.writingFeedbackRules, [
    'Pass at 8/10 or better while ensuring every editorial category scores at least one.',
    'Make the useful implication explicit with a reason, distinction, consequence or genuine question.',
    'Make the point distinctive with a dry observation or fair challenge when it fits; avoid forced jokes.'
  ]);
  assert.equal(Object.hasOwn(savedDraft, 'reviewStatus'), false);
});

test('post heartbeat holds a legacy saved AI draft below the current editorial gate and records the lesson', async () => {
  const { createHash } = await import('node:crypto');
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const { reserveIdeaForPost } = await import('../../src/content/idea-service.js');
  const { selectPostDraft } = await import('../../src/content/post-writer.js');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now });
  const slot = createDailyPostSlots('2026-12-07')[0];
  const post = createJob({
    id: 'post-legacy-low-editorial-score',
    idempotencyKey: 'moltbook:legacy-low-editorial-score',
    priority: 1,
    reason: 'scheduled original post',
    kind: 'post',
    sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now,
    createdAt: now
  });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const selected = await reserveIdeaForPost(ideaRepository, ideaCards, {
    theme: slot.name, postSlotKey: slot.key, selectedAt: now
  });
  const baseDraft = selectPostDraft(selected.card, {
    createdAt: now, postSlotKey: slot.key
  });
  const weakText = 'The office has added another dashboard for every meeting. The calendar has a new colour, the printer has a new label, and the filing cabinet has a new reminder. Everyone seems very pleased with the new system.';
  await ideaRepository.savePostDraft({
    ...baseDraft,
    draftId: 'AI-legacy-below-current-editorial-score',
    text: weakText,
    contentHash: createHash('sha256').update(weakText).digest('hex'),
    aiGenerated: true,
    editorialReview: {
      scores: { originality: 2, specificity: 2, personality: 1, readerValue: 1, witAndEdge: 1 },
      total: 7, maximum: 10, failedCategories: [], passed: true, tier: 'silver'
    }
  });

  let writingCalls = 0;
  const learningRecords = [];
  const result = await engine.runHeartbeat({
    runId: 'run-legacy-low-editorial-score',
    leaseMs: 60_000,
    jobs: [post],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, {
    ...h.ports,
    ideaRepository,
    ideaCards,
    writing: { async draftPost() { writingCalls += 1; throw new Error('legacy draft should be held before AI generation'); } },
    researchRepository: {
      async saveResearchRecord(record) { learningRecords.push(record); return record; },
      async listResearchRecords() { return []; }
    }
  });

  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'saved-ai-post-failed-current-editorial-gate');
  assert.equal(result.job.state, 'held');
  assert.equal(writingCalls, 0);
  assert.equal(h.platform.writes.length, 0);
  assert.equal(h.events.includes('save-intent'), false);
  assert.equal(h.events.includes('submit'), false);
  assert.equal(learningRecords.length, 1);
  assert.equal(learningRecords[0].kind, 'writing-draft-learning');
  assert.ok(learningRecords[0].diagnosticReasons.includes('editorial-score-below-threshold'));
  assert.ok(learningRecords[0].diagnosticReasons.includes('editorial-wit-and-edge-below-minimum'));
});

test('post heartbeat holds safely when no fresh theme-matched idea exists', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now });
  const slot = createDailyPostSlots('2026-12-07')[0];
  const post = createJob({
    id: 'post-no-idea', idempotencyKey: 'moltbook:no-idea', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { text: 'prepared text', postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now, createdAt: now,
  });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 },
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const result = await engine.runHeartbeat({
    runId: 'run-no-idea', leaseMs: 60_000, jobs: [post], heartbeatState: h.heartbeatState, utcDateCount: 0,
  }, { ...h.ports, ideaRepository, ideaCards: [] });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'no-fresh-idea-available');
  assert.equal(h.events.includes('save-intent'), false);
  assert.equal(h.events.includes('submit'), false);
});

test('failed idea learning storage never repeats an already visible public post', async () => {
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { reserveIdeaForPost } = await import('../../src/content/idea-service.js');
  const { selectPostDraft, createAiPostDraft } = await import('../../src/content/post-writer.js');
  const now = '2026-12-07T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-learning-fail'] });
  const slot = createDailyPostSlots('2026-12-07')[0];
  const post = createJob({
    id: 'post-learning-fail', idempotencyKey: `moltbook:${slot.key}`, priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { text: 'prepared post text', postSlotName: slot.name, postSlotKey: slot.key },
    scheduledAt: now, createdAt: now,
  });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 },
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const selected = await reserveIdeaForPost(ideaRepository, ideaCards, { theme: slot.name, postSlotKey: slot.key, selectedAt: now });
  const baseDraft = selectPostDraft(selected.card, { history: [], createdAt: now, postSlotKey: slot.key });
  const draft = createAiPostDraft(selected.card, baseDraft, makePremiseAlignedPost(selected.card), { history: [], createdAt: now });
  const savedDraft = await ideaRepository.savePostDraft(draft);
  ideaRepository.recordIdeaPerformance = async () => { throw new Error('offline learning store'); };
  const input = { runId: 'run-learning-fail-1', leaseMs: 60_000, jobs: [post], heartbeatState: h.heartbeatState, utcDateCount: 0 };
  const ports = { ...h.ports, ideaRepository, ideaCards };
  const first = await engine.runHeartbeat(input, ports);
  assert.equal(first.status, 'processed');
  assert.equal(first.job.state, 'completed');
  assert.equal(first.ideaLearningRecordSaved, false);
  assert.equal(h.events.filter((event) => event === 'submit').length, 1);
  const second = await engine.runHeartbeat({ ...input, runId: 'run-learning-fail-2' }, ports);
  assert.equal(second.status, 'idle');
  assert.equal(h.events.filter((event) => event === 'submit').length, 1);
});

test('runs bounded autonomous research after the required public profile check without blocking posting', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const h = createHarness({ now });
  h.ports.research = { async runCycle() { return { agentsFound: 2, discussionsFound: 3, feedItemsFound: 4 }; } };
  const result = await engine.runHeartbeat({ runId: 'research-run', leaseMs: 60_000, jobs: [], heartbeatState: h.heartbeatState }, h.ports);
  assert.equal(result.status, 'idle');
  assert.equal(result.research.agentsFound, 2);
  assert.equal(result.research.discussionsFound, 3);
  assert.equal(h.events.includes('profile-check'), true);
});

test('research failure is isolated and does not stop normal heartbeat processing', async () => {
  const now = '2026-12-07T13:05:00.000Z';
  const h = createHarness({ now });
  h.ports.research = { async runCycle() { throw new Error('feed timeout'); } };
  const result = await engine.runHeartbeat({ runId: 'research-fail-run', leaseMs: 60_000, jobs: [], heartbeatState: h.heartbeatState }, h.ports);
  assert.equal(result.status, 'idle');
  assert.deepEqual(result.research.warnings, ['research-cycle:feed timeout']);
});


test('scheduled post is held rather than publishing a deterministic draft when the AI writer is unavailable', async () => {
  const { createInMemoryRepository } = await import('../../src/testing/in-memory-repository.js');
  const { createLimitTable } = await import('../../src/domain/limits.js');
  const { createDailyPostSlots } = await import('../../src/domain/post-slots.js');
  const { ideaCards } = await import('../../src/content/idea-cards.js');
  const now = '2026-12-08T09:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-no-ai-writer'] });
  const slot = createDailyPostSlots('2026-12-08')[0];
  const post = createJob({ id: 'post-no-ai-writer', idempotencyKey: 'moltbook:no-ai-writer', priority: 1,
    reason: 'scheduled original post', kind: 'post', sourceId: slot.key,
    payload: { postSlotName: slot.name, postSlotKey: slot.key }, scheduledAt: now, createdAt: now });
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null }, ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' }, commentReplyAttempts: { dailyLimit: 45 }
  });
  const ideaRepository = createInMemoryRepository({ clock: h.clock, limits });
  const result = await engine.runHeartbeat({ runId: 'run-post-no-ai-writer', leaseMs: 60_000, jobs: [post], heartbeatState: h.heartbeatState, utcDateCount: 0 },
    { ...h.ports, ideaRepository, ideaCards });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'accounted-ai-post-writer-unavailable');
  assert.equal(h.platform.writes.length, 0);
  assert.equal((await ideaRepository.listPostDraftHistory(10)).length, 0);
});


test('original posts wait thirty minutes after a previous post attempt', async () => {
  const now = '2026-12-07T09:15:00.000Z';
  const h = createHarness({ now });
  h.heartbeatState.lastPostAttemptAt = '2026-12-07T09:00:00.000Z';
  const result = await engine.runHeartbeat({
    runId: 'post-cooldown', leaseMs: 60_000,
    jobs: [job('post-cooldown', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);

  assert.equal(result.status, 'idle');
  assert.equal(h.events.includes('submit'), false);
  assert.equal(h.platform.writes.length, 0);
});

test('an over-limit legacy comment count does not stop research or discovery', async () => {
  const now = '2026-12-07T11:00:00.000Z';
  const h = createHarness({ now });
  h.heartbeatState.commentActionsByHeartbeat = { heartbeatId: 'logical-hb-1', count: 5 };
  let researchCalls = 0;
  let notificationReads = 0;
  h.ports.notifications = {
    async sync() { notificationReads += 1; return { available: true, pendingWork: [] }; }
  };
  h.ports.research = {
    async runCycle() { researchCalls += 1; return { discussionsFound: 6 }; }
  };

  const result = await engine.runHeartbeat({
    runId: 'run-comment-cap', logicalHeartbeatId: 'logical-hb-1',
    leaseMs: 60_000,
    jobs: [
      job('ordinary-at-cap', 'ordinary-comment', 2, now),
      job('joined-thread-at-cap', 'thread-participation', 2, now)
    ],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'idle');
  assert.equal(notificationReads, 1);
  assert.equal(researchCalls, 1);
  assert.equal(h.events.includes('submit'), false);
  assert.equal(h.heartbeatState.commentActionsByHeartbeat.count, 5);
});

test('notification replies cannot exceed the shared three-comment heartbeat cap', async () => {
  const now = '2026-12-07T11:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['notification-at-cap'] });
  h.heartbeatState.commentActionsByHeartbeat = { heartbeatId: 'logical-hb-1', count: 3 };

  const result = await engine.runHeartbeat({
    runId: 'run-notification-shared-cap',
    logicalHeartbeatId: 'logical-hb-1',
    leaseMs: 60_000,
    jobs: [job('notification-at-cap', 'notification-reply', 3, now)],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.status, 'idle');
  assert.equal(h.events.includes('submit'), false);
  assert.equal(h.heartbeatState.commentActionsByHeartbeat.count, 3);
  assert.equal(h.heartbeatState.notificationReplyActionsByHeartbeat?.count ?? 0, 0);
});

test('a ready community discussion takes priority over a waiting notification reply', async () => {
  const now = '2026-12-07T13:00:00.000Z';
  const notification = createJob({
    id: 'notification-oldest', idempotencyKey: 'notification-oldest', priority: 3,
    reason: 'notification reply', kind: 'notification-reply', sourceId: 'post-1',
    payload: { text: 'A timely reply.', notificationReceivedAt: '2026-12-07T09:00:00.000Z' },
    createdAt: now, scheduledAt: now
  });
  const discussion = job('discussion-ready', 'ordinary-comment', 2, now);
  const h = createHarness({ now, visibleIds: ['discussion-ready'] });
  let inboxReads = 0;
  h.ports.notifications = {
    async sync() { inboxReads += 1; return { available: true, pendingWork: [] }; }
  };

  const result = await engine.runHeartbeat({
    runId: 'community-before-notification-run',
    logicalHeartbeatId: 'notification-fairness-hb',
    leaseMs: 60_000,
    jobs: [discussion, notification],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(inboxReads, 1, 'the inbox is checked even while discussion comments are ready');
  assert.equal(result.job.id, 'discussion-ready');
  assert.equal(result.job.state, 'completed');
  assert.equal(h.heartbeatState.commentActionsByHeartbeat.count, 1);
  assert.equal(h.heartbeatState.notificationReplyActionsByHeartbeat?.count ?? 0, 0);
});

test('fresh discussion work gets the action slot before an older readback-only reservation', async () => {
  const now = '2026-12-07T13:01:00.000Z';
  const h = createHarness({ now, visibleIds: ['fresh-discussion-comment'] });
  const recoveryPayload = { text: 'The exact older comment already submitted.', postId: 'parent-post' };
  h.storage.intents.push(createPublicActionIntent({
    id: 'old-readback-recovery',
    idempotencyKey: 'old-readback-recovery',
    kind: 'ordinary-comment',
    sourceId: 'parent-post',
    payload: recoveryPayload,
    createdAt: '2026-12-07T12:00:00.000Z'
  }));
  h.storage.outcomes.push({
    actionId: 'old-readback-recovery',
    idempotencyKey: 'old-readback-recovery',
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    submissionEvidence: { remoteId: 'old-remote-comment', submittedAt: '2026-12-07T12:00:01.000Z' },
    recordedAt: '2026-12-07T12:00:02.000Z',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
  });
  const recovery = createJob({
    id: 'old-readback-recovery',
    idempotencyKey: 'old-readback-recovery',
    priority: 1,
    state: 'held',
    reason: 'public-action-intent-conflict',
    nextAttemptAt: null,
    kind: 'ordinary-comment',
    sourceId: 'parent-post',
    payload: recoveryPayload,
    createdAt: '2026-12-07T12:00:00.000Z'
  });
  const fresh = job('fresh-discussion-comment', 'ordinary-comment', 4, now);
  const readbackOrder = [];
  const originalReadPublic = h.ports.platform.readPublic;
  h.ports.platform.readPublic = async (actionId, intent, submission) => {
    readbackOrder.push(actionId);
    if (actionId === 'old-readback-recovery') {
      return {
        available: true, visible: true, verified: true,
        remoteId: 'old-remote-comment',
        evidence: 'exact older comment found'
      };
    }
    return originalReadPublic(actionId, intent, submission);
  };
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };

  const result = await engine.runHeartbeat({
    runId: 'fresh-work-before-readback-recovery',
    leaseMs: 60_000,
    jobs: [recovery, fresh],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(h.platform.writes[0]?.id, 'fresh-discussion-comment');
  assert.equal(h.platform.writes.some(write => write.id === 'old-readback-recovery'), false);
  assert.ok(readbackOrder.includes('fresh-discussion-comment'), 'the fresh public action must receive its own readback');
  if (readbackOrder.includes('old-readback-recovery')) {
    assert.ok(readbackOrder.indexOf('fresh-discussion-comment') < readbackOrder.indexOf('old-readback-recovery'),
      'a fresh comment must be processed before an older readback-only reservation');
  }
});

test('readback reservations loaded by the final durable refresh still yield to fresh work', async () => {
  const now = '2026-12-13T15:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['fresh-after-refresh'] });
  const recoveryPayload = { text: 'Previously submitted exact text.', postId: 'old-parent' };
  const intent = createPublicActionIntent({
    id: 'late-loaded-readback', idempotencyKey: 'late-loaded-readback',
    kind: 'ordinary-comment', sourceId: 'old-parent',
    payload: recoveryPayload, createdAt: '2026-12-13T14:00:00.000Z'
  });
  h.storage.intents.push(intent);
  h.storage.outcomes.push({
    actionId: intent.id, idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted', publicReadback: 'unavailable',
    submissionEvidence: { remoteId: 'old-remote-comment' },
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
  });
  const recovery = createJob({
    id: intent.id, idempotencyKey: intent.idempotencyKey, priority: 1,
    state: 'held', reason: 'public-action-intent-conflict',
    nextAttemptAt: null, kind: 'ordinary-comment',
    sourceId: 'old-parent', payload: recoveryPayload,
    createdAt: '2026-12-13T14:00:00.000Z'
  });
  const fresh = job('fresh-after-refresh', 'ordinary-comment', 4, now);
  let listOpenJobsCalls = 0;
  h.storage.listOpenJobs = async () => {
    listOpenJobsCalls += 1;
    return listOpenJobsCalls === 1 ? [] : [recovery, fresh];
  };
  h.ports.notifications = { async sync() { return { available: true, pendingWork: [] }; } };
  const readbacks = [];
  const originalReadPublic = h.ports.platform.readPublic;
  h.ports.platform.readPublic = async (id, savedIntent, submission) => {
    readbacks.push(id);
    return originalReadPublic(id, savedIntent, submission);
  };

  const result = await engine.runHeartbeat({
    runId: 'late-loaded-readback-fairness',
    leaseMs: 60_000,
    jobs: [],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(listOpenJobsCalls, 2, 'the recovery reservation arrives only in the post-research durable refresh');
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, 'fresh-after-refresh');
  assert.deepEqual(h.platform.writes.map(write => write.id), ['fresh-after-refresh']);
  assert.deepEqual(readbacks, ['fresh-after-refresh']);
});

test('after its reserved notification reply, the same heartbeat can serve discussions before more notifications', async () => {
  const now = '2026-12-07T14:00:00.000Z';
  const h = createHarness({ now, visibleIds: ['discussion-second'] });
  h.heartbeatState.commentActionsByHeartbeat = {
    heartbeatId: 'notification-fairness-hb-2', count: 1
  };
  h.heartbeatState.notificationReplyActionsByHeartbeat = {
    heartbeatId: 'notification-fairness-hb-2', count: 1
  };
  const discussion = job('discussion-second', 'ordinary-comment', 2, now);
  const notification = job('notification-second', 'notification-reply', 3, now);
  h.ports.notifications = {
    async sync() { return { available: true, pendingWork: [] }; }
  };

  const result = await engine.runHeartbeat({
    runId: 'notification-fairness-run-2',
    logicalHeartbeatId: 'notification-fairness-hb-2',
    leaseMs: 60_000,
    jobs: [notification, discussion],
    heartbeatState: h.heartbeatState
  }, h.ports);

  assert.equal(result.job.id, 'discussion-second');
  assert.equal(result.job.state, 'completed');
  assert.equal(h.heartbeatState.commentActionsByHeartbeat.count, 2);
  assert.equal(h.heartbeatState.notificationReplyActionsByHeartbeat.count, 1);
});

test('a recent community comment never delays a due original post', async () => {
  const now = '2026-12-09T09:15:00.000Z';
  const h = createHarness({ now, visibleIds: ['post-due-after-community-comment'] });
  h.heartbeatState.lastPublicWriteAt = '2026-12-09T09:14:00.000Z';
  h.heartbeatState.lastPostAttemptAt = null;
  const duePost = createJob({
    id: 'post-due-after-community-comment',
    idempotencyKey: '2026-12-09:participation',
    priority: 1,
    reason: 'scheduled original post',
    kind: 'post',
    sourceId: '2026-12-09:participation',
    payload: { text: 'The scheduled original post is due now.' },
    scheduledAt: now,
    createdAt: '2026-12-09T00:00:00.000Z'
  });
  const result = await engine.runHeartbeat({
    runId: 'post-after-community-comment',
    logicalHeartbeatId: 'post-after-community-comment',
    leaseMs: 60_000,
    jobs: [duePost],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.job.kind, 'post');
  assert.equal(h.platform.writes.length, 1);
});

test('a public post visible with verification pending completes for the owner and is never resubmitted', async () => {
  const now = '2026-12-09T09:00:00.000Z';
  const h = createHarness({ now });
  h.ports.platform.submit = async intent => ({
    accepted: true, status: 201, remoteId: 'visible-unverified-post',
    verificationRequired: true, verificationStatus: 'pending', verified: false, actionId: intent.id
  });
  h.ports.platform.readPublic = async (_actionId, _intent, submission) => ({
    available: true, visible: true, verified: false,
    remoteId: submission.remoteId, verificationStatus: 'pending',
    evidence: 'public-profile-post-visible-but-verification-not-confirmed'
  });
  const result = await engine.runHeartbeat({
    runId: 'run-visible-unverified',
    leaseMs: 60_000,
    jobs: [job('visible-unverified-post', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0,
    logicalHeartbeatId: 'heartbeat-visible-unverified'
  }, h.ports);
  assert.equal(result.job.state, 'completed');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.resolution.reason, 'public-readback-confirmed-verification-pending');
  assert.equal(h.ports.storage.outcomes[0].publicReadback, 'visible-unverified');
  assert.equal(h.ports.storage.outcomes[0].publicReadbackEvidence.visible, true);
  assert.equal(h.ports.storage.outcomes[0].publicReadbackEvidence.verificationStatus, 'pending');
  assert.equal(h.platform.writes.length, 0, 'the readback must not trigger a second public write');
});


test('a publicly visible item completes despite pending challenge status and does not stop the next heartbeat post', async () => {
  const firstNow = '2026-12-09T09:00:00.000Z';
  const h = createHarness({ now: firstNow });
  const submitted = [];
  h.ports.platform.submit = async intent => {
    submitted.push(intent.kind);
    if (intent.kind === 'ordinary-comment') {
      return { accepted: true, verificationRequired: true, verificationStatus: 'pending',
        verified: false, remoteId: 'pending-comment-1' };
    }
    return { accepted: true, status: 201, verificationStatus: 'verified',
      verified: true, remoteId: 'verified-post-1' };
  };
  h.ports.platform.readPublic = async (_actionId, intent, submission) => ({
    available: true,
    authoritative: true,
    visible: true,
    verified: intent.kind === 'post',
    remoteId: submission.remoteId,
    verificationStatus: intent.kind === 'post' ? 'verified' : 'pending',
    evidence: intent.kind === 'post' ? 'public-post-visible-and-verified' : 'public-comment-visible-verification-pending'
  });

  const held = await engine.runHeartbeat({
    runId: 'visible-pending-comment-wake',
    leaseMs: 60_000,
    jobs: [job('pending-comment-1', 'ordinary-comment', 2, firstNow)],
    heartbeatState: h.heartbeatState
  }, h.ports);
  assert.equal(held.job.state, 'completed');
  assert.equal(held.resolution.state, 'visible');
  assert.equal(held.resolution.reason, 'public-readback-confirmed-verification-pending');
  assert.equal(held.publicReadback, 'visible-unverified');

  h.clock.set('2026-12-09T09:15:00.000Z');
  const postNow = '2026-12-09T09:15:00.000Z';
  const posted = await engine.runHeartbeat({
    runId: 'unrelated-post-after-pending-comment',
    leaseMs: 60_000,
    jobs: [job('unrelated-post-1', 'post', 1, postNow, postNow)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  assert.equal(posted.job.state, 'completed');
  assert.equal(posted.job.kind, 'post');
  assert.deepEqual(submitted, ['ordinary-comment', 'post']);
});

test('heartbeat timestamps public readback after the exact platform submission', async () => {
  const now = '2026-12-09T09:00:00.000Z';
  let current = now;
  const h = createHarness({ now, visibleIds: ['proof-post-1'] });
  h.ports.clock = { now: () => current };
  h.ports.platform.submit = async (intent) => {
    current = '2026-12-09T09:00:05.000Z';
    return {
    accepted: true,
    status: 201,
    remoteId: 'moltbook-post-proof-1',
    submittedAt: current,
    verificationRequired: true,
    verificationStatus: 'verified',
    verified: true,
    actionId: intent.id
    };
  };
  h.ports.platform.readPublic = async (actionId, intent, submission) => {
    current = '2026-12-09T09:00:07.000Z';
    return {
    available: true,
    visible: true,
    remoteId: submission.remoteId,
    verificationStatus: 'verified',
    evidence: 'public-post-id-content-author-time-and-verification-confirmed'
    };
  };

  const result = await engine.runHeartbeat({
    runId: 'run-public-proof',
    leaseMs: 60_000,
    jobs: [job('proof-post-1', 'post', 1, now, now)],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0,
    logicalHeartbeatId: 'heartbeat-public-proof'
  }, h.ports);

  assert.equal(result.status, 'processed');
  assert.equal(h.ports.storage.outcomes.length, 1);
  const outcome = h.ports.storage.outcomes[0];
  assert.equal(outcome.transportOutcome, 'accepted');
  assert.equal(outcome.publicReadback, 'visible');
  assert.equal(outcome.submissionEvidence.status, 201);
  assert.equal(outcome.submissionEvidence.remoteId, 'moltbook-post-proof-1');
  assert.equal(outcome.submissionEvidence.submittedAt, '2026-12-09T09:00:05.000Z');
  assert.ok(Date.parse(outcome.publicReadbackEvidence.readbackAt) >= Date.parse(outcome.submissionEvidence.submittedAt),
    'public readback evidence must be timestamped after the platform submission');
  assert.equal(outcome.publicReadbackEvidence.readbackAt, '2026-12-09T09:00:07.000Z');
  assert.equal(outcome.submissionEvidence.verificationRequired, true);
  assert.equal(outcome.submissionEvidence.verificationStatus, 'verified');
  assert.equal(outcome.submissionEvidence.verified, true);
  assert.equal(outcome.publicReadbackEvidence.available, true);
  assert.equal(outcome.publicReadbackEvidence.visible, true);
  assert.equal(outcome.publicReadbackEvidence.remoteId, 'moltbook-post-proof-1');
  assert.equal(outcome.publicReadbackEvidence.publicUrl, 'https://www.moltbook.com/post/moltbook-post-proof-1');
  assert.equal(outcome.publicReadbackEvidence.verificationStatus, 'verified');
  assert.equal(outcome.publicReadbackEvidence.evidence, 'public-post-id-content-author-time-and-verification-confirmed');
  assert.equal(outcome.resolution.state, 'visible');
});


test('saved notification replies stay runnable when inbox sync is intentionally skipped, but not when it failed', async () => {
  const now = '2026-12-09T14:15:30.000Z';
  const reply = job('saved-notification-reply', 'notification-reply', 3, now, now);
  const h = createHarness({ now, visibleIds: [reply.id] });
  let syncCalls = 0;
  h.ports.notifications = { async sync() { syncCalls += 1; return { available: false }; } };

  // This is a continuation after a due post already caused inbox sync to be
  // skipped. The queued reply came from an earlier successful read, so it
  // must still be allowed to run without repeating that read.
  const result = await engine.runHeartbeat({
    runId: 'worker-notification-continuation',
    logicalHeartbeatId: 'rusty-normal-20261209074500000',
    isContinuation: true,
    leaseMs: 60_000,
    jobs: [reply],
    heartbeatState: h.heartbeatState,
    utcDateCount: 0
  }, h.ports);
  assert.equal(syncCalls, 0, 'continuations must not repeat the inbox read');
  assert.equal(result.status, 'processed');
  assert.equal(result.job.id, reply.id);

  const blocked = createHarness({ now, visibleIds: [] });
  const unread = job('saved-notification-reply-after-failed-read', 'notification-reply', 3, now, now);
  blocked.ports.notifications = { async sync() { throw new Error('the inbox read really failed'); } };
  const held = await engine.runHeartbeat({
    runId: 'worker-notification-failed-read',
    logicalHeartbeatId: 'rusty-normal-20261209081500000',