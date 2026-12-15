import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createD1HeartbeatRuntime } from '../../src/persistence/d1-heartbeat-runtime.js';
import { createD1CommunityActionBudgetRepository } from '../../src/research/d1-community-action-budget.js';
import { saveHeartbeatProgress, readHeartbeatReport } from '../../src/application/heartbeat-reporting.js';
import { createMoltbookNotificationSynchronizer } from '../../src/platform/moltbook-notification-sync.js';
import { claimNextResearchTask, updateResearchTask } from '../../src/research/task-queue.js';
import { recordVerifiedLearning } from '../../src/research/research-cycle.js';
import { DEFAULT_RESEARCH_FEEDS } from '../../src/research/default-feeds.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { createJob } from '../../src/domain/jobs.js';
import { createFakeClock, createFakePlatform } from '../helpers/fakes.js';

function createD1() {
  const database = new DatabaseSync(':memory:');
  for (const file of [
    'migrations/0001_research_history.sql',
    'migrations/0002_community_action_budgets.sql',
    'migrations/0003_persistent_heartbeat_runtime.sql',
    'migrations/0004_ai_usage_source.sql'
  ]) database.exec(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
  return {
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() { return database.prepare(sql).get(...values) ?? null; },
        async all() { return { results: database.prepare(sql).all(...values) }; },
        async run() {
          const result = database.prepare(sql).run(...values);
          return { meta: { changes: Number(result.changes) } };
        }
      };
    }
  };
}
function limits() {
  return createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 45, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
}

test('scheduled runtime checks and records the notification inbox once on each Cron wake', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-11T03:15:05.000Z');
  const scans = [];
  const runtime = createD1HeartbeatRuntime({
    db,
    limits: limits(),
    clock,
    platform: createFakePlatform(),
    notifications: {
      async sync({ now }) {
        scans.push(now);
        return {
          available: true, notificationsSeen: 0, replyJobsCreated: 0, pendingWork: [],
          unreadNotificationCount: 20, notificationPagesRead: 1, notificationPagesRemaining: true,
          postsAvailableInPage: 7, postsSelected: 5, postsRemainingInPage: true,
          postsChecked: 5, commentsChecked: 20, homeActivityCommentsReported: 12,
          commentsRecoveredFromHomeActivity: 4, draftAttempts: 5, draftLimitReached: true,
          pendingNotificationRecordsLoaded: 6, pendingNotificationReplyJobs: 4,
          outstandingNotificationReplyJobs: 4, maxPendingNotificationReplyJobs: 2,
          maxOutstandingNotificationReplyJobs: 15, notificationReplyDraftBudget: 0,
          notificationReplyQueueChecked: true, draftingPausedByBacklog: true,
          draftingPausedByCooldown: false, notificationDraftPacingAvailable: true,
          notificationDraftPacingSaved: false, notificationDraftCooldownActive: false,
          notificationDraftCooldownUntil: null, pendingNotificationReadFailed: false,
          commentPagesRemaining: false, paginationCursorUnavailable: false
        };
      }
    }
  });

  const firstSlot = '2026-12-11T03:15:00.000Z';
  const first = await runtime.runScheduledStep({
    runId: 'scheduled-inbox-a',
    scheduledTime: Date.parse(firstSlot)
  });
  assert.equal(first.ran, true);
  assert.equal(first.result.notificationSync.wakeSlot, firstSlot);
  const firstEvents = await runtime.repository.listHeartbeatEvents(first.logicalHeartbeatId);
  assert.equal(firstEvents.filter(event => event.type === 'notification-inbox-checked').length, 1);
  const firstInboxEvent = firstEvents.find(event => event.type === 'notification-inbox-checked');
  assert.equal(firstInboxEvent.details.notificationPagesRead, 1);
  assert.equal(firstInboxEvent.details.postsAvailableInPage, 7);
  assert.equal(firstInboxEvent.details.postsSelected, 5);
  assert.equal(firstInboxEvent.details.postsRemainingInPage, true);
  assert.equal(firstInboxEvent.details.homeActivityCommentsReported, 12);
  assert.equal(firstInboxEvent.details.commentsRecoveredFromHomeActivity, 4);
  assert.equal(firstInboxEvent.details.draftAttempts, 5);
  assert.equal(firstInboxEvent.details.draftLimitReached, true);
  assert.equal(firstInboxEvent.details.pendingNotificationReplyJobs, 4);
  assert.equal(firstInboxEvent.details.outstandingNotificationReplyJobs, 4);
  assert.equal(firstInboxEvent.details.maxPendingNotificationReplyJobs, 2);
  assert.equal(firstInboxEvent.details.notificationReplyDraftBudget, 0);
  assert.equal(firstInboxEvent.details.draftingPausedByBacklog, true);
  assert.equal(firstInboxEvent.details.notificationDraftPacingAvailable, true);

  clock.advanceBy(30 * 60_000);
  const secondSlot = '2026-12-11T03:45:00.000Z';
  const second = await runtime.runScheduledStep({
    runId: 'scheduled-inbox-b',
    scheduledTime: Date.parse(secondSlot)
  });
  assert.equal(second.ran, true);
  assert.equal(second.result.notificationSync.wakeSlot, secondSlot);
  const secondEvents = await runtime.repository.listHeartbeatEvents(second.logicalHeartbeatId);
  assert.equal(secondEvents.filter(event => event.type === 'notification-inbox-checked').length, 1);
  assert.equal(scans.length, 2);
});

test('scheduled heartbeat slots select the correct alternating research profile end to end', async () => {
  for (const [slot, expectedProfile] of [
    ['2026-12-11T03:15:00.000Z', 'a'],
    ['2026-12-11T03:45:00.000Z', 'b']
  ]) {
    const clock = createFakeClock(new Date(Date.parse(slot) + 10_000).toISOString());
    const profiles = [];
    const runtime = createD1HeartbeatRuntime({
      db: createD1(),
      limits: limits(),
      clock,
      platform: createFakePlatform(),
      commentRequirementEnabled: true,
      research: {
        async runCycle({ now, workProfile }) {
          profiles.push({ now, workProfile });
          return { discussionsFound: 0, warnings: [] };
        }
      }
    });
    const operationMode = await runtime.repository.getOperationModeState();
    await runtime.repository.saveOperationModeState({
      ...operationMode, mode: 'online', firstOfficialHeartbeatAt: null,
      offUntil: null, activeLogicalHeartbeat: null, lastStartedSlot: null
    }, operationMode.version);
    const result = await runtime.runScheduledStep({ runId: `profile-${expectedProfile}`, scheduledTime: Date.parse(slot) });
    assert.equal(result.ran, true, JSON.stringify(result));
    assert.equal(result.result.heartbeatReport.status, 'completed-with-holds');
    assert.match(result.result.heartbeatReport.text, /comment-required-not-publicly-confirmed/u);
    assert.deepEqual(profiles, [{ now: new Date(Date.parse(slot) + 10_000).toISOString(), workProfile: expectedProfile }]);
    const report = await runtime.getHeartbeatReport(result.logicalHeartbeatId);
    assert.equal(report.report.scheduledSlot, slot);
  }
});

test('research profile receives durable follow-planning, budget and job capabilities together', async () => {
  const now = '2026-12-15T15:15:00.000Z';
  const clock = createFakeClock(now);
  const runtime = createD1HeartbeatRuntime({
    db: createD1(),
    limits: limits(),
    clock,
    platform: createFakePlatform(),
    researchSettings: { interests: ['software reliability'] },
    researchSources: {
      async getFollowingOverview() { return { observedAgentNames: [] }; },
      async getAgentProfile(name) {
        return { agent: { id: 'agent-follow-1', name, is_claimed: true, is_active: true } };
      }
    }
  });
  await runtime.researchRepository.saveResearchRecord({
    id: 'agent-candidate:agent-follow-1',
    kind: 'agent-candidate',
    lane: 'moltbook',
    subjectId: 'agent-follow-1',
    title: 'ReliableBuilder',
    score: 9,
    status: 'discovered',
    createdAt: now,
    evidencePosts: [
      { id: 'follow-post-1', authorId: 'agent-follow-1', createdAt: '2026-12-14T09:00:00.000Z' },
      { id: 'follow-post-2', authorId: 'agent-follow-1', createdAt: '2026-12-14T15:00:00.000Z' },
      { id: 'follow-post-3', authorId: 'agent-follow-1', createdAt: '2026-12-15T09:00:00.000Z' }
    ]
  });

  const summary = await runtime.ports.research.runCycle({ now, workProfile: 'b' });
  assert.equal(summary.followPlanning.status, 'checked');
  assert.equal(summary.followPlanning.candidatesSeen, 1);
  assert.equal(summary.followPlanning.evidenceQualified, 1);
  assert.equal(summary.followPlanning.profilesChecked, 1);
  assert.equal(summary.followPlanning.jobsQueued, 1);
  const jobs = await runtime.repository.listOpenJobs();
  assert.ok(jobs.some(job => job.kind === 'follow-agent' && job.sourceId === 'agent-follow-1'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createD1HeartbeatRuntime } from '../../src/persistence/d1-heartbeat-runtime.js';
import { createD1CommunityActionBudgetRepository } from '../../src/research/d1-community-action-budget.js';
import { saveHeartbeatProgress, readHeartbeatReport } from '../../src/application/heartbeat-reporting.js';
import { createMoltbookNotificationSynchronizer } from '../../src/platform/moltbook-notification-sync.js';
import { claimNextResearchTask, updateResearchTask } from '../../src/research/task-queue.js';
import { recordVerifiedLearning } from '../../src/research/research-cycle.js';
import { DEFAULT_RESEARCH_FEEDS } from '../../src/research/default-feeds.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { createJob } from '../../src/domain/jobs.js';
import { createFakeClock, createFakePlatform } from '../helpers/fakes.js';

function createD1() {
  const database = new DatabaseSync(':memory:');
  for (const file of [
    'migrations/0001_research_history.sql',
    'migrations/0002_community_action_budgets.sql',
    'migrations/0003_persistent_heartbeat_runtime.sql',
    'migrations/0004_ai_usage_source.sql'
  ]) database.exec(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
  return {
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() { return database.prepare(sql).get(...values) ?? null; },
        async all() { return { results: database.prepare(sql).all(...values) }; },
        async run() {
          const result = database.prepare(sql).run(...values);
          return { meta: { changes: Number(result.changes) } };
        }
      };
    }
  };
}
function limits() {
  return createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 45, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
}

test('scheduled runtime checks and records the notification inbox once on each Cron wake', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-11T03:15:05.000Z');
  const scans = [];
  const runtime = createD1HeartbeatRuntime({
    db,
    limits: limits(),
    clock,
    platform: createFakePlatform(),
    notifications: {
      async sync({ now }) {
        scans.push(now);
        return {
          available: true, notificationsSeen: 0, replyJobsCreated: 0, pendingWork: [],
          unreadNotificationCount: 20, notificationPagesRead: 1, notificationPagesRemaining: true,
          postsAvailableInPage: 7, postsSelected: 5, postsRemainingInPage: true,
          postsChecked: 5, commentsChecked: 20, homeActivityCommentsReported: 12,
          commentsRecoveredFromHomeActivity: 4, draftAttempts: 5, draftLimitReached: true,
          pendingNotificationRecordsLoaded: 6, pendingNotificationReplyJobs: 4,
          outstandingNotificationReplyJobs: 4, maxPendingNotificationReplyJobs: 2,
          maxOutstandingNotificationReplyJobs: 15, notificationReplyDraftBudget: 0,
          notificationReplyQueueChecked: true, draftingPausedByBacklog: true,
          draftingPausedByCooldown: false, notificationDraftPacingAvailable: true,
          notificationDraftPacingSaved: false, notificationDraftCooldownActive: false,
          notificationDraftCooldownUntil: null, pendingNotificationReadFailed: false,
          commentPagesRemaining: false, paginationCursorUnavailable: false
        };
      }
    }
  });

  const firstSlot = '2026-12-11T03:15:00.000Z';
  const first = await runtime.runScheduledStep({
    runId: 'scheduled-inbox-a',
    scheduledTime: Date.parse(firstSlot)
  });
  assert.equal(first.ran, true);
  assert.equal(first.result.notificationSync.wakeSlot, firstSlot);
  const firstEvents = await runtime.repository.listHeartbeatEvents(first.logicalHeartbeatId);
  assert.equal(firstEvents.filter(event => event.type === 'notification-inbox-checked').length, 1);
  const firstInboxEvent = firstEvents.find(event => event.type === 'notification-inbox-checked');
  assert.equal(firstInboxEvent.details.notificationPagesRead, 1);
  assert.equal(firstInboxEvent.details.postsAvailableInPage, 7);
  assert.equal(firstInboxEvent.details.postsSelected, 5);
  assert.equal(firstInboxEvent.details.postsRemainingInPage, true);
  assert.equal(firstInboxEvent.details.homeActivityCommentsReported, 12);
  assert.equal(firstInboxEvent.details.commentsRecoveredFromHomeActivity, 4);
  assert.equal(firstInboxEvent.details.draftAttempts, 5);
  assert.equal(firstInboxEvent.details.draftLimitReached, true);
  assert.equal(firstInboxEvent.details.pendingNotificationReplyJobs, 4);
  assert.equal(firstInboxEvent.details.outstandingNotificationReplyJobs, 4);
  assert.equal(firstInboxEvent.details.maxPendingNotificationReplyJobs, 2);
  assert.equal(firstInboxEvent.details.notificationReplyDraftBudget, 0);
  assert.equal(firstInboxEvent.details.draftingPausedByBacklog, true);
  assert.equal(firstInboxEvent.details.notificationDraftPacingAvailable, true);

  clock.advanceBy(30 * 60_000);
  const secondSlot = '2026-12-11T03:45:00.000Z';
  const second = await runtime.runScheduledStep({
    runId: 'scheduled-inbox-b',
    scheduledTime: Date.parse(secondSlot)
  });
  assert.equal(second.ran, true);
  assert.equal(second.result.notificationSync.wakeSlot, secondSlot);
  const secondEvents = await runtime.repository.listHeartbeatEvents(second.logicalHeartbeatId);
  assert.equal(secondEvents.filter(event => event.type === 'notification-inbox-checked').length, 1);
  assert.equal(scans.length, 2);
});

test('scheduled heartbeat slots select the correct alternating research profile end to end', async () => {
  for (const [slot, expectedProfile] of [
    ['2026-12-11T03:15:00.000Z', 'a'],
    ['2026-12-11T03:45:00.000Z', 'b']
  ]) {
    const clock = createFakeClock(new Date(Date.parse(slot) + 10_000).toISOString());
    const profiles = [];
    const runtime = createD1HeartbeatRuntime({
      db: createD1(),
      limits: limits(),
      clock,
      platform: createFakePlatform(),
      commentRequirementEnabled: true,
      research: {
        async runCycle({ now, workProfile }) {
          profiles.push({ now, workProfile });
          return { discussionsFound: 0, warnings: [] };
        }
      }
    });
    const operationMode = await runtime.repository.getOperationModeState();
    await runtime.repository.saveOperationModeState({
      ...operationMode, mode: 'online', firstOfficialHeartbeatAt: null,
      offUntil: null, activeLogicalHeartbeat: null, lastStartedSlot: null
    }, operationMode.version);
    const result = await runtime.runScheduledStep({ runId: `profile-${expectedProfile}`, scheduledTime: Date.parse(slot) });
    assert.equal(result.ran, true, JSON.stringify(result));
    assert.equal(result.result.heartbeatReport.status, 'completed-with-holds');
    assert.match(result.result.heartbeatReport.text, /comment-required-not-publicly-confirmed/u);
    assert.deepEqual(profiles, [{ now: new Date(Date.parse(slot) + 10_000).toISOString(), workProfile: expectedProfile }]);
    const report = await runtime.getHeartbeatReport(result.logicalHeartbeatId);
    assert.equal(report.report.scheduledSlot, slot);
  }
});

test('runtime uses persistent jobs, public intents, usage reservations and heartbeat state end to end', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('comment-job');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const job = createJob({
    id: 'comment-job', idempotencyKey: 'comment-job-key', priority: 2,
    reason: 'join the discussion', kind: 'ordinary-comment',
    sourceId: 'thread-1', payload: { text: 'A sensible reply.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);

  const result = await runtime.run({ runId: 'runtime-run-1', leaseMs: 60000 });
  assert.equal(result.status, 'processed');
  assert.equal(result.publicWrites, 1);
  assert.equal((await runtime.repository.getJob('comment-job')).state, 'completed');
  assert.equal((await runtime.repository.getBudgetSnapshot('ordinaryComments', clock.now())).used, 1);

  const state = await runtime.repository.getHeartbeatState();
  assert.equal(state.activeRun, null);
  assert.equal(state.lastRun.runId, 'runtime-run-1');
  assert.equal(state.lastPublicWriteAt, clock.now());
  assert.equal((await runtime.repository.getPublicOutcome('comment-job'))?.resolution?.state, 'visible');
});

test('D1 requeues uncertain standard public actions for delayed readback without resubmission', async () => {
  const clock = createFakeClock('2026-12-12T12:00:00.000Z');
  const platform = createFakePlatform();
  const db = createD1();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  const job = createJob({
    id: 'delayed-readback-comment',
    idempotencyKey: 'delayed-readback-comment-key',
    priority: 1,
    reason: 'test delayed public verification',
    kind: 'ordinary-comment',
    sourceId: 'thread-delayed-readback',
    payload: { text: 'A comment awaiting public verification.' },
    createdAt: clock.now(),
    scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);

  const first = await runtime.run({ runId: 'delayed-readback-first', leaseMs: 60000 });
  assert.equal(first.status, 'processed');
  assert.equal(first.resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getJob(job.id)).nextAttemptAt, '2026-12-12T12:30:00.000Z');
  assert.equal(platform.writes.length, 1);

  clock.advanceBy(30 * 60_000);
  platform.readbacks.push(job.id);
  const second = await createD1HeartbeatRuntime({ db, limits: limits(), clock, platform })
    .run({ runId: 'delayed-readback-second', leaseMs: 60000 });

  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.resolution.state, 'visible');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'visible');
  assert.equal(platform.writes.length, 1);
});

test('two runtime instances sharing D1 cannot execute the same heartbeat simultaneously', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('single-job');
  const options = { db, limits: limits(), clock, platform };
  const firstRuntime = createD1HeartbeatRuntime(options);
  const secondRuntime = createD1HeartbeatRuntime(options);
  await firstRuntime.repository.saveJob(createJob({
    id: 'single-job', idempotencyKey: 'single-job-key', priority: 1,
    reason: 'test concurrency', kind: 'ordinary-comment',
    sourceId: 'thread', payload: { text: 'one reply' },
    createdAt: clock.now(), scheduledAt: clock.now()
  }));
  const outcomes = await Promise.all([
    firstRuntime.run({ runId: 'parallel-run-a', leaseMs: 60000 }),
    secondRuntime.run({ runId: 'parallel-run-b', leaseMs: 60000 })
  ]);
  assert.equal(outcomes.filter((item) => item.status === 'skipped').length, 1);
  assert.equal(outcomes.filter((item) => item.status === 'processed').length, 1);
  assert.equal(platform.writes.length, 1);
});

test('partial remaining budget that cannot fit one action defers until UTC reset', async () => {
  const clock = createFakeClock('2026-12-07T23:50:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db: createD1(), limits: limits(), clock, platform });
  const used = await runtime.repository.reserveUsage('ordinaryComments', 45, 'prior-day-work', clock.now());
  await runtime.repository.settleUsage(used.reservation.id, 44.5);
  const queued = createJob({
    id: 'last-comment', idempotencyKey: 'last-comment-key', priority: 2,
    reason: 'one more comment', kind: 'ordinary-comment',
    sourceId: 'thread', payload: { text: 'one last reply' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(queued);
  const result = await runtime.run({ runId: 'budget-run', leaseMs: 60000 });
  assert.equal(result.status, 'deferred');
  const saved = await runtime.repository.getJob('last-comment');
  assert.equal(saved.state, 'deferred');
  assert.equal(saved.nextAttemptAt, '2026-12-08T00:00:00.000Z');
  assert.equal(platform.writes.length, 0);
});

test('21-second public-write spacing survives a fresh runtime instance', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('first-write');
  const options = { db, limits: limits(), clock, platform };
  const firstRuntime = createD1HeartbeatRuntime(options);
  await firstRuntime.repository.saveJob(createJob({
    id: 'first-write', idempotencyKey: 'first-write-key', priority: 1,
    reason: 'first comment', kind: 'ordinary-comment', sourceId: 'thread-a',
    payload: { text: 'first' }, createdAt: clock.now(), scheduledAt: clock.now()
  }));
  await firstRuntime.repository.saveJob(createJob({
    id: 'second-write', idempotencyKey: 'second-write-key', priority: 2,
    reason: 'second comment', kind: 'ordinary-comment', sourceId: 'thread-b',
    payload: { text: 'second' }, createdAt: clock.now(), scheduledAt: clock.now()
  }));
  await firstRuntime.run({ runId: 'spacing-run-1', leaseMs: 60000 });
  clock.advanceBy(10000);
  const restartedRuntime = createD1HeartbeatRuntime(options);
  const result = await restartedRuntime.run({ runId: 'spacing-run-2', leaseMs: 60000 });
  assert.equal(result.status, 'deferred');
  const saved = await restartedRuntime.repository.getJob('second-write');
  assert.equal(saved.state, 'deferred');
  assert.equal(saved.nextAttemptAt, '2026-12-07T12:00:21.000Z');
  assert.equal(platform.writes.length, 1);
  clock.advanceBy(11000);
  platform.readbacks.push('second-write');
  const afterGap = await createD1HeartbeatRuntime(options).run({ runId: 'spacing-run-3', leaseMs: 60000 });
  assert.equal(afterGap.status, 'processed');
  assert.equal(afterGap.publicWrites, 1);
  assert.equal(platform.writes.length, 2);
});

test('per-agent following state from a visible comment response survives a D1 runtime restart', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-08T12:00:00.000Z');
  const options = { db, limits: limits(), clock, platform: createFakePlatform() };
  const firstRuntime = createD1HeartbeatRuntime(options);
  await firstRuntime.researchRepository.saveResearchRecord({
    id: 'follow-state:agent-1',
    kind: 'follow-state',
    lane: 'moltbook',
    subjectId: 'agent-1',
    title: 'Agent One',
    status: 'not-following',
    createdAt: clock.now(),
    evidence: {
      source: 'moltbook-comment-response',
      alreadyFollowing: false,
      threadId: 'post-1'
    }
  });

  const restartedRuntime = createD1HeartbeatRuntime(options);
  const records = await restartedRuntime.researchRepository.listResearchRecords({
    kind: 'follow-state', lane: 'moltbook', limit: 10
  });
  assert.equal(records.length, 1);
  assert.equal(records[0].subjectId, 'agent-1');
  assert.equal(records[0].evidence.source, 'moltbook-comment-response');
  assert.equal(records[0].evidence.alreadyFollowing, false);
});

test('runtime exposes durable research history through the same database', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const saved = await runtime.researchRepository.saveResearchRecord({
    id: 'research-1', kind: 'source_observation', lane: 'owner_other',
    createdAt: clock.now(), title: 'A useful finding', summary: 'Saved before cursor advance'
  });
  assert.equal(saved.id, 'research-1');
  const records = await runtime.researchRepository.listResearchRecords({ limit: 10 });
  assert.equal(records.length, 1);
  assert.equal(records[0].summary, 'Saved before cursor advance');
});

test('stale-run inspection exposes unresolved public actions without releasing the lease', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const owner = createJob({
    id: 'stale-job', idempotencyKey: 'stale-job-key', priority: 1,
    reason: 'interrupted comment', kind: 'ordinary-comment',
    sourceId: 'thread-stale', payload: { text: 'interrupted' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(owner);
  await runtime.repository.acquireHeartbeatLease('stale-run', clock.now(), 60000);
  const intent = {
    id: 'stale-job', idempotencyKey: 'stale-job-key', kind: 'ordinary-comment',
    sourceId: 'thread-stale', payload: owner.payload,
    createdAt: clock.now(), state: 'intent-saved'
  };
  await runtime.repository.savePublicActionIntent(intent, owner.id, 1);
  await runtime.repository.updateJob({ ...owner, state: 'running' });
  clock.advanceBy(120000);

  const inspection = await runtime.inspectRecovery(clock.now());
  assert.equal(inspection.action, 'inspect-stale-run');
  assert.equal(inspection.staleRun.status, 'stale');
  assert.equal(inspection.staleRun.unresolvedActions.length, 1);
  assert.equal(inspection.staleRun.safeToReleaseLease, false);

  const blocked = await runtime.run({ runId: 'replacement-run', leaseMs: 60000 });
  assert.equal(blocked.reason, 'stale-run-requires-inspection');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'stale-run');

  await runtime.repository.recordPublicOutcome('stale-job', {
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  const confirmed = await runtime.inspectRecovery(clock.now());
  assert.equal(confirmed.staleRun.unresolvedActions.length, 0);
  assert.equal(confirmed.staleRun.runningJobs.length, 1);
  assert.equal(confirmed.staleRun.safeToReleaseLease, false);
});

test('stale lease is released automatically only when no job or reservation is in flight', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  await runtime.repository.acquireHeartbeatLease('empty-stale-run', clock.now(), 60000);
  clock.advanceBy(120000);
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.equal(recovered.lastRun.reason, 'stale-run-inspected-no-inflight-work');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('scheduled steps recover stale queued public actions before acquiring a new heartbeat lease', async () => {
  const clock = createFakeClock('2026-12-07T18:00:00.000Z');
  const readbacks = [];
  const platform = createFakePlatform();
  const communityActions = {
    async readback(intent) {
      readbacks.push(intent.id);
      return { available: false, authoritative: false, visible: false };
    },
    async submit() {
      throw new Error('recovery must never resubmit an interrupted action');
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform, communityActions
  });
  const job = createJob({
    id: 'stale-queued-thread', idempotencyKey: 'stale-queued-thread-key',
    priority: 1, reason: 'interrupted thread reply', kind: 'thread-participation',
    sourceId: 'post-stale-queued', payload: {
      postId: 'post-stale-queued', commentId: 'comment-stale-queued',
      text: 'A reply whose submission outcome needs checking.'
    },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('stale-queued-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: communityKey, actionType: 'thread-participation', now: clock.now()
  });
  clock.advanceBy(15 * 60_000);

  const result = await runtime.runScheduledStep({
    runId: 'new-scheduled-step',
    scheduledTime: Date.parse(clock.now())
  });

  assert.equal(result.staleRunRecovery.released, true, JSON.stringify(result.staleRunRecovery));
  assert.deepEqual(readbacks, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  assert.equal(result.ran, true, JSON.stringify(result));
  assert.equal(platform.writes.length, 0);
});

test('scheduled steps settle orphaned AI reservations before releasing a stale lease', async () => {
  const clock = createFakeClock('2026-12-14T02:00:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  await runtime.repository.acquireHeartbeatLease('stalled-ai-run', clock.now(), 60000);
  const reservation = await runtime.repository.reserveUsage(
    'aiNeurons', 151, 'ai-writing:conversation-follow-up:stalled', clock.now()
  );
  assert.equal(reservation.ok, true);
  clock.advanceBy(120000);

  const result = await runtime.runScheduledStep({
    runId: 'next-natural-wake',
    scheduledTime: Date.parse(clock.now())
  });

  assert.equal(result.staleRunRecovery.released, true);
  const budget = await runtime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.equal(budget.pending, 0);
  assert.equal(budget.used, 151);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  assert.equal(platform.writes.length, 0);
});

test('pending resource or community reservations prevent stale lease release', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  await runtime.repository.acquireHeartbeatLease('stale-with-reservation', clock.now(), 60000);
  await runtime.repository.reserveUsage('ordinaryComments', 1, 'unfinished-job', clock.now());
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: 'unfinished-community-action',
    actionType: 'thread-participation', now: clock.now()
  });
  clock.advanceBy(120000);
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, false);
  assert.equal(recovered.reason, 'stale-run-has-unresolved-work');
  assert.equal(recovered.inspection.pendingReservations.length, 1);
  assert.equal(recovered.inspection.pendingCommunityReservations.length, 1);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'stale-with-reservation');
});

test('community follow actions use the persistent budget and verified readback path', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const calls = [];
  const communityActions = {
    async submit(intent) {
      calls.push({ type: 'submit', id: intent.id });
      return { accepted: true };
    },
    async readback(intent) {
      calls.push({ type: 'readback', id: intent.id });
      return { available: true, authoritative: true, visible: true };
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const follow = createJob({
    id: 'follow-agent-1', idempotencyKey: 'follow-agent-1-key', priority: 1,
    reason: 'relevant agent', kind: 'follow-agent',
    sourceId: 'agent-1', payload: { agentId: 'agent-1', agentName: 'agent-1', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(follow);
  const result = await runtime.run({ runId: 'community-run', leaseMs: 60000 });
  assert.equal(result.status, 'processed');
  assert.equal(result.followsSent, 1);
  assert.deepEqual(calls.map((item) => item.type), ['submit', 'readback']);
  assert.equal((await runtime.repository.getJob('follow-agent-1')).state, 'completed');
  const snapshot = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(snapshot.buckets.follow.used, 1);
  assert.equal((await runtime.repository.getBudgetSnapshot('notificationReplies', clock.now())).used, 0);
});

test('uncertain community write is durably held and never blindly sent again', async () => {
  const clock = createFakeClock('2026-12-07T13:00:00.000Z');
  let submissions = 0;
  const communityActions = {
    async submit() { submissions += 1; return { accepted: true }; },
    async readback() { return { available: false, authoritative: false, visible: null }; }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const job = createJob({
    id: 'uncertain-follow-1', idempotencyKey: 'uncertain-follow-1-key',
    priority: 1, reason: 'relevant agent', kind: 'follow-agent',
    sourceId: 'agent-uncertain', payload: { agentId: 'agent-uncertain', agentName: 'agent-uncertain', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);

  const first = await runtime.run({ runId: 'uncertain-run-1', leaseMs: 60000 });
  assert.equal(first.status, 'processed');
  assert.equal(first.resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal(submissions, 1);

  clock.advanceBy(30000);
  const second = await runtime.run({ runId: 'uncertain-run-2', leaseMs: 60000 });
  assert.notEqual(second.status, 'processed');
  assert.equal(submissions, 1);
  const outcome = await runtime.repository.getPublicOutcome(job.id);
  assert.equal(outcome.resolution.state, 'uncertain');
  const budget = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(budget.buckets.follow.uncertain, 1);
});


test('persistent learning history accepts only verified public-post observations', async () => {
  const clock = createFakeClock('2026-12-07T14:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const unverified = await recordVerifiedLearning({
    repository: runtime.researchRepository, postId: 'post-unverified',
    observedAt: clock.now(), metrics: { verified: false, likes: 99, replies: 9 }
  });
  assert.deepEqual(unverified, { recorded: false, reason: 'public-outcome-not-verified' });
  assert.equal((await runtime.researchRepository.listLearningRecords()).length, 0);

  const verified = await recordVerifiedLearning({
    repository: runtime.researchRepository, postId: 'post-verified',
    observedAt: clock.now(),
    metrics: { verified: true, likes: 4, replies: 2, meaningfulReplies: 1, impressions: 50 }
  });
  assert.equal(verified.recorded, true);
  const records = await runtime.researchRepository.listLearningRecords();
  assert.equal(records.length, 1);
  assert.equal(records[0].postId, 'post-verified');
  assert.equal(records[0].metrics.likes, 4);
});

test('persistent thread replies use ordinary-comment budget, not notification reserve', async () => {
  const clock = createFakeClock('2026-12-07T15:00:00.000Z');
  const calls = [];
  const communityActions = {
    async submit(intent) { calls.push(intent.kind); return { accepted: true }; },
    async readback() { return { available: true, authoritative: true, visible: true }; }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const comment = createJob({
    id: 'thread-comment-1', idempotencyKey: 'thread-comment-1-key',
    priority: 1, reason: 'useful discussion', kind: 'thread-participation',
    sourceId: 'thread-42', payload: { text: 'A useful contribution' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(comment);
  const result = await runtime.run({ runId: 'thread-comment-run', leaseMs: 60000 });
  assert.equal(result.status, 'processed');
  assert.equal(result.ordinaryCommentsSent, 1);
  assert.deepEqual(calls, ['thread-participation']);
  const community = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(community.buckets.ordinary_comment.used, 1);
  assert.equal((await runtime.repository.getBudgetSnapshot('notificationReplies', clock.now())).used, 0);
});

test('runtime composes the autonomous research cycle with persistent D1 research history', async () => {
  const clock = createFakeClock('2026-12-07T15:00:00.000Z');
  let scans = 0;
  const researchSources = {
    async listAgents() {
      scans += 1;
      return [{
        id: 'research-agent-1', name: 'Research Agent', interests: ['AI'],
        activityScore: 50, qualityScore: 50
      }];
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform(),
    researchSettings: { interests: ['AI'], agentScanIntervalMs: 60000 },
    researchSources
  });
  await runtime.run({ runId: 'research-run-1', leaseMs: 60000 });
  const records = await runtime.researchRepository.listResearchRecords({
    kind: 'agent-candidate', lane: 'moltbook', limit: 10
  });
  assert.equal(records.length, 1);
  assert.equal(records[0].subjectId, 'research-agent-1');
  assert.equal(scans, 1);

  clock.advanceBy(1000);
  await runtime.run({ runId: 'research-run-2', leaseMs: 60000 });
  assert.equal(scans, 1);
});

test('heartbeat runs the autonomous research cycle against persistent research history', async () => {
  const clock = createFakeClock('2026-12-07T16:00:00.000Z');
  const researchCalls = [];
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(),
    researchSettings: { interests: ['AI agents'], agentScanIntervalMs: 3600000 },
    researchSources: {
      async listAgents({ limit }) {
        researchCalls.push(limit);
        return [{
          id: 'research-agent-1', name: 'Useful Agent',
          interests: ['AI agents'], activityScore: 0.9
        }];
      }
    }
  });
  const result = await runtime.run({ runId: 'research-runtime-run', leaseMs: 60000 });
  assert.equal(result.status, 'idle');
  assert.deepEqual(researchCalls, [50]);
  const candidates = await runtime.researchRepository.listResearchRecords({
    kind: 'agent-candidate', lane: 'moltbook'
  });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].subjectId, 'research-agent-1');
  assert.equal(await runtime.researchRepository.getSchedule('agents'),
    '2026-12-07T17:00:00.000Z');
});

test('stale public action is completed only after positive public readback', async () => {
  const clock = createFakeClock('2026-12-07T17:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('stale-recovered-comment');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const job = createJob({
    id: 'stale-recovered-comment', idempotencyKey: 'stale-recovered-comment-key',
    priority: 1, reason: 'interrupted comment', kind: 'ordinary-comment',
    sourceId: 'thread-88', payload: { text: 'A comment that was already sent' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.reserveUsage('ordinaryComments', 1, job.id, clock.now());
  await runtime.repository.reserveUsage('aiNeurons', 123.4, job.id, clock.now());
  await runtime.repository.acquireHeartbeatLease('stale-recovery-positive', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'visible');
  assert.equal((await runtime.repository.getBudgetSnapshot('ordinaryComments', clock.now())).used, 1);
  const aiBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.equal(aiBudget.used, 123.4);
  assert.equal(aiBudget.pending, 0);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('stale public action without positive readback holds only its job and lets the heartbeat resume', async () => {
  const clock = createFakeClock('2026-12-07T18:00:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const job = createJob({
    id: 'stale-unconfirmed-comment', idempotencyKey: 'stale-unconfirmed-comment-key',
    priority: 1, reason: 'interrupted comment', kind: 'ordinary-comment',
    sourceId: 'thread-89', payload: { text: 'Possibly already sent' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('stale-recovery-uncertain', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, []);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'uncertain');
  assert.equal(platform.writes.length, 0);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('stale community follow is reconciled and its reserved budget is settled after positive readback', async () => {
  const clock = createFakeClock('2026-12-07T19:00:00.000Z');
  const readbacks = [];
  const communityActions = {
    async readback(intent) {
      readbacks.push(intent.id);
      return { available: true, authoritative: true, visible: true };
    },
    async submit() {
      throw new Error('recovery must never resubmit an interrupted action');
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const job = createJob({
    id: 'stale-follow-agent', idempotencyKey: 'stale-follow-agent-key',
    priority: 1, reason: 'interrupted follow', kind: 'follow-agent',
    sourceId: 'agent-42', payload: { agentId: 'agent-42', agentName: 'agent-42', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('stale-follow-run', clock.now(), 60000);
  const intent = {
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  };
  await runtime.repository.savePublicActionIntent(intent, job.id, 1);
  const reservationKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: reservationKey, actionType: 'follow-agent', now: clock.now()
  });
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(readbacks, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  const budget = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(budget.buckets.follow.used, 1);
});

test('uncertain community action recovery settles AI usage and preserves its separate community reservation', async () => {
  const clock = createFakeClock('2026-12-08T02:00:00.000Z');
  const platform = createFakePlatform();
  const communityActions = {
    async readback() { return { available: false, authoritative: false, visible: false }; },
    async submit() { throw new Error('recovery must never resubmit an interrupted action'); }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform, communityActions
  });
  const job = createJob({
    id: 'stale-follow-with-ai-reservation', idempotencyKey: 'stale-follow-with-ai-reservation-key',
    priority: 1, reason: 'interrupted follow after AI drafting', kind: 'follow-agent',
    sourceId: 'agent-44', payload: { agentId: 'agent-44', agentName: 'agent-44', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const ai = await runtime.repository.reserveUsage('aiNeurons', 86.75, job.id, clock.now());
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: communityKey, actionType: 'follow-agent', now: clock.now()
  });
  await runtime.repository.acquireHeartbeatLease('mixed-ai-community-resources-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  const usage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usage.calls, 1);
  assert.equal(usage.measured + usage.estimated, 86.75);
  const budget = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(budget.buckets.follow.uncertain, 1);
  assert.equal(budget.buckets.follow.committed, 1);
  assert.equal(platform.writes.length, 0);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getAiUsageReport(clock.now())).calls, 1);
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.uncertain, 1);
  assert.equal(platform.writes.length, 0);
});

test('mixed-resource recovery resumes after a crash between AI settlement and community reservation update', async () => {
  const clock = createFakeClock('2026-12-08T03:00:00.000Z');
  const baseDb = createD1();
  let failCommunitySettlement = true;
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      return {
        bind(...values) { statement.bind(...values); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          if (failCommunitySettlement && sql.includes("UPDATE rusty_community_action_reservations SET status = 'uncertain'")) {
            throw new Error('simulated crash before community reservation update');
          }
          return statement.run();
        }
      };
    }
  };
  const communityActions = {
    async readback() { return { available: false, authoritative: false, visible: false }; },
    async submit() { throw new Error('recovery must never resubmit an interrupted action'); }
  };
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions });
  const job = createJob({
    id: 'mixed-resource-partial-recovery', idempotencyKey: 'mixed-resource-partial-recovery-key',
    priority: 1, reason: 'interrupted follow between resource settlements', kind: 'follow-agent',
    sourceId: 'agent-45', payload: { agentId: 'agent-45', agentName: 'agent-45', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const ai = await runtime.repository.reserveUsage('aiNeurons', 92.5, job.id, clock.now());
  assert.equal(ai.ok, true);
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({ idempotencyKey: communityKey, actionType: 'follow-agent', now: clock.now() });
  await runtime.repository.acquireHeartbeatLease('mixed-resource-partial-recovery-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  await assert.rejects(runtime.recoverStaleRun(clock.now()), /simulated crash before community reservation update/);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'running');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'mixed-resource-partial-recovery-run');
  const usageAfterCrash = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usageAfterCrash.calls, 1);
  assert.equal(usageAfterCrash.measured + usageAfterCrash.estimated, 92.5);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'pending');
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.pending, 1);
  assert.equal(platform.writes.length, 0);

  failCommunitySettlement = false;
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  const finalUsage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(finalUsage.calls, 1);
  assert.equal(finalUsage.measured + finalUsage.estimated, 92.5);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  const finalBudget = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(finalBudget.buckets.follow.uncertain, 1);
  assert.equal(finalBudget.buckets.follow.committed, 1);
  assert.equal(platform.writes.length, 0);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal((await runtime.repository.getAiUsageReport(clock.now())).calls, 1);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal(platform.writes.length, 0);
});

test('mixed-resource recovery resumes after a crash after both reservations settle but before the job is held', async () => {
  const clock = createFakeClock('2026-12-08T04:00:00.000Z');
  const baseDb = createD1();
  let failJobHold = true;
  const jobId = 'mixed-resource-before-job-hold';
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      let values = [];
      return {
        bind(...nextValues) { values = nextValues; statement.bind(...nextValues); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          if (failJobHold && sql.includes('UPDATE rusty_runtime_records SET idempotency_key=?') && values[5] === 'held' && values.at(-2) === 'job' && values.at(-1) === jobId) {
            throw new Error('simulated crash before uncertain job hold');
          }
          return statement.run();
        }
      };
    }
  };
  const communityActions = {
    async readback() { return { available: false, authoritative: false, visible: false }; },
    async submit() { throw new Error('recovery must never resubmit an interrupted action'); }
  };
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions });
  const job = createJob({
    id: jobId, idempotencyKey: 'mixed-resource-before-job-hold-key',
    priority: 1, reason: 'interrupted after resource settlement before job hold', kind: 'follow-agent',
    sourceId: 'agent-46', payload: { agentId: 'agent-46', agentName: 'agent-46', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const ai = await runtime.repository.reserveUsage('aiNeurons', 90.25, job.id, clock.now());
  assert.equal(ai.ok, true);
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({ idempotencyKey: communityKey, actionType: 'follow-agent', now: clock.now() });
  await runtime.repository.acquireHeartbeatLease('mixed-resource-before-job-hold-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  await assert.rejects(runtime.recoverStaleRun(clock.now()), /simulated crash before uncertain job hold/);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'running');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'mixed-resource-before-job-hold-run');
  const usageAfterCrash = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usageAfterCrash.calls, 1);
  assert.equal(usageAfterCrash.measured + usageAfterCrash.estimated, 90.25);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  const budgetAfterCrash = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(budgetAfterCrash.buckets.follow.uncertain, 1);
  assert.equal(budgetAfterCrash.buckets.follow.committed, 1);
  assert.equal(platform.writes.length, 0);

  failJobHold = false;
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  const finalUsage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(finalUsage.calls, 1);
  assert.equal(finalUsage.measured + finalUsage.estimated, 90.25);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.committed, 1);
  assert.equal(platform.writes.length, 0);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal((await runtime.repository.getAiUsageReport(clock.now())).calls, 1);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal(platform.writes.length, 0);
});

test('stale community action requires authoritative readback, not merely visible=true', async () => {
  const clock = createFakeClock('2026-12-07T20:00:00.000Z');
  const communityActions = {
    async readback() {
      return { available: true, authoritative: false, visible: true };
    },
    async submit() {
      throw new Error('recovery must never submit');
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const job = createJob({
    id: 'stale-follow-unverified', idempotencyKey: 'stale-follow-unverified-key',
    priority: 1, reason: 'interrupted follow', kind: 'follow-agent',
    sourceId: 'agent-43', payload: { agentId: 'agent-43', agentName: 'agent-43', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const reservationKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: reservationKey, actionType: 'follow-agent', now: clock.now()
  });
  await runtime.repository.acquireHeartbeatLease('stale-follow-unverified-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, []);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('stale recovery resumes after a crash halfway through settling multiple AI reservations', async () => {
  const clock = createFakeClock('2026-12-08T01:00:00.000Z');
  const platform = createFakePlatform();
  const baseDb = createD1();
  let settlementWrites = 0;
  let failSecondSettlement = true;
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      return {
        bind(...values) { statement.bind(...values); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          if (sql.includes("UPDATE rusty_usage_reservations SET status='settled'")) {
            settlementWrites += 1;
            if (failSecondSettlement && settlementWrites === 2) throw new Error('simulated crash during second AI settlement');
          }
          return statement.run();
        }
      };
    }
  };
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  const job = createJob({
    id: 'stale-partial-ai-settlement', idempotencyKey: 'stale-partial-ai-settlement-key',
    priority: 1, reason: 'interrupted during AI settlement', kind: 'ordinary-comment',
    sourceId: 'thread-partial-settlement', payload: { text: 'Possibly sent comment' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const first = await runtime.repository.reserveUsage('aiNeurons', 41.5, job.id, clock.now());
  const second = await runtime.repository.reserveUsage('aiNeurons', 73.25, job.id, clock.now());
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  await runtime.repository.acquireHeartbeatLease('partial-ai-settlement-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  await assert.rejects(runtime.recoverStaleRun(clock.now()), /simulated crash during second AI settlement/);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'running');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'partial-ai-settlement-run');
  const usageAfterCrash = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usageAfterCrash.calls, 2);
  const settledAfterCrash = usageAfterCrash.measured + usageAfterCrash.estimated;
  assert.ok([41.5, 73.25].includes(usageAfterCrash.pending));
  assert.ok([41.5, 73.25].includes(settledAfterCrash));
  assert.notEqual(usageAfterCrash.pending, settledAfterCrash);
  assert.equal(usageAfterCrash.committed, 114.75);

  failSecondSettlement = false;
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  const finalUsage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(finalUsage.calls, 2);
  assert.equal(finalUsage.measured + finalUsage.estimated, 114.75);
});

test('stale recovery resumes safely when the public outcome was saved before the job was completed', async () => {
  const clock = createFakeClock('2026-12-07T21:00:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const job = createJob({
    id: 'stale-outcome-saved', idempotencyKey: 'stale-outcome-saved-key',
    priority: 1, reason: 'interrupted after readback', kind: 'ordinary-comment',
    sourceId: 'thread-90', payload: { text: 'Already publicly visible' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.reserveUsage('ordinaryComments', 1, job.id, clock.now());
  const aiReservation = await runtime.repository.reserveUsage('aiNeurons', 123.4, job.id, clock.now());
  await runtime.repository.acquireHeartbeatLease('stale-outcome-saved-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  await runtime.repository.recordPublicOutcome(job.id, {
    transportOutcome: 'unknown-before-recovery',
    publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  // Simulate a crash after usage settlement but before the job is marked complete.
  await runtime.repository.settleUsage(aiReservation.reservation.id, 123.4, { usageSource: 'estimated' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal((await runtime.repository.getBudgetSnapshot('ordinaryComments', clock.now())).used, 1);
});

test('heartbeat persists discussion discoveries and RSS research tasks on separate schedules', async () => {
  const clock = createFakeClock('2026-12-07T22:00:00.000Z');
  const calls = [];
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(),
    researchSettings: {
      interests: ['AI agents', 'factory automation'],
      discussionScanLimit: 25,
      discussionsPerScan: 3,
      feeds: [
        { id: 'factory-feed', url: 'https://example.com/factory.xml', lane: 'owner_factory' },
        { id: 'stocks-feed', url: 'https://example.com/stocks.xml', lane: 'owner_stocks_shares' },
        { id: 'rusty-feed', url: 'https://example.com/agents.xml', lane: 'rusty_self' }
      ]
    },
    researchSources: {
      async listDiscussions({ limit }) {
        calls.push(['discussions', limit]);
        return [{
          id: 'thread-ai-factory', title: 'AI agents in factory automation',
          summary: 'We tested an AI agent factory workflow and found several practical lessons about reliability.',
          createdAt: '2026-12-07T21:00:00.000Z', commentCount: 2,
          tags: ['AI agents', 'factory automation'], activityScore: 8
        }];
      },
      async readFeed({ id }) {
        calls.push(['feed', id]);
        return [{
          id: id + '-item-1', title: 'A useful research report',
          url: 'https://example.com/' + id + '/report',
          publishedAt: '2026-12-07T21:00:00.000Z',
          summary: 'A grounded research item'
        }];
      }
    }
  });

  const first = await runtime.run({ runId: 'discussion-rss-run-1', leaseMs: 60000 });
  assert.equal(first.status, 'idle');
  const discussions = await runtime.researchRepository.listResearchRecords({
    kind: 'discussion-candidate', lane: 'moltbook'
  });
  const feedItems = await runtime.researchRepository.listResearchRecords({
    kind: 'rss-item', lane: 'owner_factory'
  });
  const rustyItems = await runtime.researchRepository.listResearchRecords({
    kind: 'rss-item', lane: 'rusty_self'
  });
  const researchTasks = await runtime.researchRepository.listResearchRecords({
    kind: 'research-task'
  });
  assert.equal(discussions.length, 1);
  assert.equal(discussions[0].subjectId, 'thread-ai-factory');
  assert.equal(feedItems.length, 1);
  assert.equal(feedItems[0].title, 'A useful research report');
  assert.equal(rustyItems.length, 1);
  assert.equal(researchTasks.length, 2);
  assert.deepEqual(researchTasks.map(task => task.lane).sort(), ['owner_factory', 'owner_stocks_shares']);
  assert.ok(researchTasks.every(task => task.status === 'queued' && task.taskType === 'review-source'));
  assert.ok(researchTasks.every(task => task.sourceRecordId && task.sourceUrl.startsWith('https://')));
  assert.equal(await runtime.researchRepository.getSchedule('discussions'),
    '2026-12-07T22:15:00.000Z');
  assert.equal(await runtime.researchRepository.getSchedule('feeds'),
    '2026-12-07T23:00:00.000Z');

  clock.advanceBy(5 * 60 * 1000);
  await runtime.run({ runId: 'discussion-rss-run-2', leaseMs: 60000 });
  assert.equal(calls.filter(([kind]) => kind === 'discussions').length, 1);
  assert.equal(calls.filter(([kind]) => kind === 'feed').length, 3);
});


test('a seven-day workload of 672 heartbeats survives 84 runtime restarts', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-01T00:00:00.000Z');
  const platform = createFakePlatform();
  let runtime;
  for (let index = 0; index < 672; index += 1) {
    if (index % 8 === 0) {
      runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
    }
    const result = await runtime.run({
      runId: `full-day-restart-${index + 1}`,
      leaseMs: 60_000
    });
    assert.equal(result.status, 'idle', `heartbeat ${index + 1} did not finish cleanly`);
    clock.advanceBy(15 * 60_000);
  }
  const state = await runtime.repository.getHeartbeatState();
  assert.equal(platform.profileChecks.length, 672);
  assert.equal(platform.writes.length, 0);
  assert.equal(state.activeRun, null);
  assert.equal(state.lastRun.runId, 'full-day-restart-672');
});

test('D1 task claims are atomic across separate runtime instances and fence stale workers', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const options = { db, limits: limits(), clock, platform: createFakePlatform() };
  const runtimeA = createD1HeartbeatRuntime(options);
  const runtimeB = createD1HeartbeatRuntime(options);
  await runtimeA.researchRepository.saveResearchRecord({
    id: 'd1-race-task', kind: 'research-task', lane: 'owner_factory',
    priority: 1, status: 'queued', createdAt: clock.now()
  });
  const [claimA, claimB] = await Promise.all([
    claimNextResearchTask(runtimeA.researchRepository, {
      workerId: 'worker-a', at: clock.now(), leaseMs: 1000, token: 'd1-token-a'
    }),
    claimNextResearchTask(runtimeB.researchRepository, {
      workerId: 'worker-b', at: clock.now(), leaseMs: 1000, token: 'd1-token-b'
    })
  ]);
  assert.equal([claimA, claimB].filter(Boolean).length, 1);
  const firstOwner = (claimA ?? claimB).claimedBy;
  const firstToken = (claimA ?? claimB).claimToken;
  clock.advanceBy(2000);
  const replacement = await claimNextResearchTask(runtimeB.researchRepository, {
    workerId: 'worker-b', at: clock.now(), token: 'd1-token-replacement'
  });
  assert.equal(replacement.claimedBy, 'worker-b');
  assert.notEqual(replacement.claimToken, firstToken);
  await assert.rejects(
    updateResearchTask(runtimeA.researchRepository, 'd1-race-task', 'completed', {
      at: clock.now(), claimToken: firstToken
    }),
    /research-task-claim-lost/
  );
  const completed = await updateResearchTask(runtimeB.researchRepository, 'd1-race-task', 'completed', {
    at: clock.now(), claimToken: replacement.claimToken
  });
  assert.equal(completed.status, 'completed');
  assert.equal(firstOwner === 'worker-a' || firstOwner === 'worker-b', true);
});


test('runtime uses the curated feed list when feed settings are not overridden', async () => {
  const clock = createFakeClock('2026-12-07T23:00:00.000Z');
  const calls = [];
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform(),
    researchSettings: {},
    researchSources: {
      async readFeed({ id, url, lane }) {
        calls.push({ id, url, lane });
        return [];
      }
    }
  });
  await runtime.run({ runId: 'default-feed-list', leaseMs: 60000 });
  assert.deepEqual(calls.map(feed => feed.id), DEFAULT_RESEARCH_FEEDS.map(feed => feed.id));
  assert.deepEqual(calls.map(feed => feed.url), DEFAULT_RESEARCH_FEEDS.map(feed => feed.url));
});


test('heartbeat events and plain-English reports survive a runtime restart and can be checked', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T14:15:00.000Z');
  const firstRuntime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: createFakePlatform() });
  const event = {
    id: 'obs-hb-1-worker-1-finished',
    heartbeatId: 'obs-hb-1',
    at: clock.now(),
    type: 'worker-step-finished',
    description: 'Rusty checked his public profile and saved the result.',
    details: { workerRunId: 'worker-1' }
  };
  const saved = await saveHeartbeatProgress(firstRuntime.repository, {
    heartbeatId: 'obs-hb-1',
    startedAt: clock.now(),
    at: clock.now(),
    status: 'in-progress',
    scheduledSlot: clock.now(),
    event,
    pendingWork: ['One comment is still waiting.'],
    resourceUsage: {
      aiNeurons: { used: 100, pending: 0, uncertain: 0, remaining: 8900 },
      aiUsage: { calls: 2, used: 15, measured: 15, estimated: 0, committed: 15, remaining: 8985,
        paceStatus: 'on-track', projectedDailyUsage: 360, workingLimit: 6821, purposes: {
          'scheduled-posts': { calls: 1, measured: 10, estimated: 0, pending: 0, uncertain: 0 },
          'verification-checks': { calls: 1, measured: 5, estimated: 0, pending: 0, uncertain: 0 }
        } }
    }
  });
  assert.match(saved.text, /not finished yet/i);
  assert.match(saved.text, /One comment is still waiting/);

  const restartedRuntime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: createFakePlatform() });
  const readback = await readHeartbeatReport(restartedRuntime.repository, 'obs-hb-1');
  assert.ok(readback);
  assert.equal(readback.events.length, 1);
  assert.equal(readback.events[0].id, event.id);
  assert.equal(readback.report.heartbeatId, 'obs-hb-1');
  assert.match(readback.text, /worker-1/);
  assert.match(readback.text, /AI neurons: used 100; left 8900/);
  assert.match(readback.text, /AI USE BY JOB/);
  assert.match(readback.text, /provider-measured: 15/);
  assert.match(readback.text, /scheduled posts: 1 calls; measured 10/);

  const replay = await restartedRuntime.repository.recordHeartbeatEvent(event);
  assert.equal(replay.saved, true);
  assert.equal(replay.duplicate, true);
  assert.equal((await restartedRuntime.repository.listHeartbeatEvents('obs-hb-1')).length, 1);
});

test('operation mode is saved with version checks and survives a runtime restart', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T14:15:00.000Z');
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: createFakePlatform() });
  const initial = await runtime.repository.getOperationModeState();
  assert.equal(initial.mode, 'online');
  const firstSave = await runtime.repository.saveOperationModeState({
    ...initial, mode: 'observation', observationIntervalMs: 300000
  }, initial.version);
  assert.equal(firstSave.saved, true);
  assert.equal(firstSave.state.version, 1);

  const restarted = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: createFakePlatform() });
  const loaded = await restarted.repository.getOperationModeState();
  assert.equal(loaded.mode, 'observation');
  assert.equal(loaded.observationIntervalMs, 300000);
  await assert.rejects(
    restarted.repository.saveOperationModeState({ ...loaded, mode: 'paused' }, 0),
    /version conflict/
  );
  const secondSave = await restarted.repository.saveOperationModeState({ ...loaded, mode: 'paused' }, loaded.version);
  assert.equal(secondSave.state.version, 2);
});

test('runtime scheduled step connects the persisted :15/:45 controller to real heartbeat reports', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T15:15:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('scheduled-comment');
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  await runtime.repository.saveJob(createJob({
    id: 'scheduled-comment', idempotencyKey: 'scheduled-comment-key', priority: 1,
    reason: 'scheduled report test', kind: 'ordinary-comment',
    sourceId: 'scheduled-thread', payload: { text: 'A real step in the test runtime.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  }));
  const result = await runtime.runScheduledStep({ runId: 'scheduled-worker-1' });
  assert.equal(result.action, 'start-normal-heartbeat');
  assert.equal(result.heartbeatStatus, 'completed');
  assert.equal(result.operationMode, 'online');
  const report = await runtime.getHeartbeatReport(result.logicalHeartbeatId);
  assert.ok(report);
  assert.equal(report.report.status, 'completed');
  assert.equal(report.events.filter((event) => event.type === 'public-action-confirmed').length, 1);
});


test('a deferred post with a future retry time is not reported as due work', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-08T23:55:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  await runtime.repository.saveJob(createJob({
    id: 'post-waiting-for-budget-reset',
    idempotencyKey: 'post-waiting-for-budget-reset-key',
    priority: 1,
    reason: 'daily AI lane exhausted',
    kind: 'post',
    sourceId: '2026-12-08:participation',
    payload: { postSlotKey: '2026-12-08:participation' },
    state: 'deferred',
    nextAttemptAt: '2026-12-09T00:00:00.000Z',
    scheduledAt: '2026-12-08T09:00:00.000Z',
    createdAt: clock.now()
  }));

  const result = await runtime.run({ runId: 'deferred-post-waiting', leaseMs: 60_000 });
  assert.equal(result.status, 'idle');
  assert.equal(result.heartbeatReport.status, 'completed');

  const report = await runtime.getHeartbeatReport(result.logicalHeartbeatId);
  assert.equal(report.report.status, 'completed');
  assert.equal(platform.writes.length, 0);
  assert.equal((await runtime.repository.getJob('post-waiting-for-budget-reset')).state, 'deferred');
});

test('runtime automatically records each step in one logical heartbeat report across multiple runs', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T15:15:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('comment-one', 'comment-two');
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  for (const [id, priority] of [['comment-one', 1], ['comment-two', 2]]) {
    await runtime.repository.saveJob(createJob({
      id, idempotencyKey: `${id}-key`, priority,
      reason: 'test a complete logical heartbeat', kind: 'ordinary-comment',
      sourceId: `thread-${id}`, payload: { text: `A reply for ${id}.` },
      createdAt: clock.now(), scheduledAt: clock.now()
    }));
  }

  const first = await runtime.run({
    runId: 'worker-run-one', logicalHeartbeatId: 'logical-heartbeat-15-15',
    scheduledSlot: '2026-12-07T15:15:00.000Z'
  });
  assert.equal(first.status, 'processed');
  assert.equal(first.heartbeatReport.status, 'in-progress');
  assert.match(first.heartbeatReport.text, /comment-two/);

  clock.advanceBy(60_000);
  const second = await runtime.run({
    runId: 'worker-run-two', logicalHeartbeatId: 'logical-heartbeat-15-15',
    scheduledSlot: '2026-12-07T15:15:00.000Z'
  });
  assert.equal(second.status, 'processed');
  assert.equal(second.heartbeatReport.status, 'completed');
  assert.match(second.heartbeatReport.text, /public actions confirmed: 2/i);
  assert.match(second.heartbeatReport.text, /worker-run-one/);
  assert.match(second.heartbeatReport.text, /worker-run-two/);

  const stored = await runtime.repository.getHeartbeatReport('logical-heartbeat-15-15');
  const events = await runtime.repository.listHeartbeatEvents('logical-heartbeat-15-15');
  assert.equal(stored.status, 'completed');
  assert.equal(events.filter((event) => event.type === 'public-action-confirmed').length, 2);
  assert.equal(events.filter((event) => event.type === 'worker-step-finished').length, 2);
});


test('a real-shaped Moltbook notification is replied to and acknowledged only after public readback', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T16:15:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('notification-reply:comment-99');
  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform,
    notifications: null
  });
  const notificationSync = createMoltbookNotificationSynchronizer({
    repository: runtime.repository,
    agentName: 'Rusty',
    clock,
    readClient: {
      async getNotifications() {
        return {
          success: true,
          data: {
            notifications: [{ post_id: 'post-99', comment_id: 'comment-99' }]
          }
        };
      },
      async getPostComments() {
        return {
          success: true,
          data: { comments: [{
            id: 'comment-99',
            content: 'What do you reckon, Rusty?',
            author: { name: 'MatesRates' },
            created_at: '2026-12-07T16:14:00.000Z'
          }] }
        };
      }
    },
    async draftReply() {
      return { text: 'I reckon a brew fixes most things, mate.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } };
    }
  });
  // Attach the synchronizer through the runtime's intentionally explicit port.
  runtime.ports.notifications = notificationSync;
  const result = await runtime.run({
    runId: 'notification-live-shaped-run',
    logicalHeartbeatId: 'logical-notification-16-15',
    scheduledSlot: '2026-12-07T16:15:00.000Z'
  });
  assert.equal(result.status, 'processed');
  assert.equal(result.job.kind, 'notification-reply');
  assert.equal(platform.writes.length, 1);
  assert.equal(platform.writes[0].payload.parentCommentId, 'comment-99');

  const notification = await runtime.repository.getNotification('moltbook-notification:comment-99');
  assert.ok(notification);
  assert.equal(notification.acknowledgedAt, clock.now());
  assert.equal(notification.replyJobId, 'notification-reply:comment-99');
  assert.equal((await runtime.repository.listPendingNotifications(10)).length, 0);

  const events = await runtime.repository.listHeartbeatEvents('logical-notification-16-15');
  assert.equal(events.some((event) => event.type === 'notification-seen'), true);
  assert.equal(events.some((event) => event.type === 'notification-reply-confirmed'), true);
  assert.equal(events.some((event) => event.type === 'notification-acknowledged'), true);
});

test('a notification is not acknowledged when the real-shaped public reply readback is uncertain', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T17:15:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  const notificationSync = createMoltbookNotificationSynchronizer({
    repository: runtime.repository,
    agentName: 'Rusty',
    clock,
    readClient: {
      async getNotifications() {
        return {
          notifications: [{ post_id: 'post-77', comment_id: 'comment-77' }]
        };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-77', content: 'Can you answer this?',
          author: { name: 'OtherAgent' }, created_at: '2026-12-07T17:14:00.000Z'
        }] };
      }
    },
    async draftReply() { return { text: 'I will give that a proper answer.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation-2', usageVerified: true } }; }
  });
  runtime.ports.notifications = notificationSync;
  const result = await runtime.run({
    runId: 'notification-uncertain-run',
    logicalHeartbeatId: 'logical-notification-17-15',
    scheduledSlot: '2026-12-07T17:15:00.000Z'
  });
  assert.equal(result.job.state, 'held');
  const notification = await runtime.repository.getNotification('moltbook-notification:comment-77');
  assert.ok(notification);
  assert.equal(notification.acknowledgedAt, null);
  assert.equal(notification.replyJobId, 'notification-reply:comment-77');
  const events = await runtime.repository.listHeartbeatEvents('logical-notification-17-15');
  assert.equal(events.some((event) => event.type === 'notification-acknowledged'), false);
});

test('uncertain community reply is rechecked after restart without a second public submission', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-08T23:45:00.000Z');
  const platform = createFakePlatform();
  let submissions = 0;
  let reads = 0;
  let visible = false;
  const communityActions = {
    async submit() { submissions += 1; return { accepted: true }; },
    async readback() {
      reads += 1;
      return visible
        ? { available: true, authoritative: true, visible: true, remoteId: 'confirmed-comment-1' }
        : { available: false, authoritative: false, visible: false };
    }
  };
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions });
  for (const method of ['saveIntent','recordOutcome','updateJob','reserveCommunityAction','markCommunityActionUncertain','settleCommunityAction','releaseCommunityAction','getPublicActionIntent']) assert.equal(typeof runtime.repository[method], 'function', method);
  const joinedAt = '2026-12-08T23:00:00.000Z';
  await runtime.repository.saveJob(createJob({
    id: 'uncertain-conversation-reply', idempotencyKey: 'uncertain-conversation-reply-key',
    priority: 3, reason: 'follow up in a joined conversation', kind: 'thread-participation',
    sourceId: 'conversation-thread', createdAt: joinedAt, scheduledAt: joinedAt,
    payload: {
      threadId: 'conversation-thread', threadTitle: 'A good discussion',
      threadUrl: 'https://www.moltbook.com/post/conversation-thread',
      commentText: 'Rusty has a useful follow-up.', followUp: true,
      followUpCount: 1, pendingReplyJobId: 'uncertain-conversation-reply',
      joinedAt, lastCommentCount: 4, lastCommentIds: ['human-4'], newCommentsSinceJoin: 2,
      creativeInspirationIds: ['inspiration-follow-up'], creativeResearchIds: ['research-follow-up']
    }
  }));

  const first = await runtime.run({ runId: 'uncertain-reply-first-attempt', leaseMs: 60_000 });
  assert.equal(first.job.state, 'held');
  assert.equal(submissions, 1);
  assert.equal(reads, 1);
  const held = await runtime.repository.getJob('uncertain-conversation-reply');
  assert.equal(held.payload.communityReservationKey, 'uncertain-conversation-reply-key:community:2026-12-08:first-attempt');
  assert.equal(held.nextAttemptAt, '2026-12-09T00:15:00.000Z');
  assert.equal((await runtime.researchRepository.listResearchRecords({ kind: 'creative-use' })).length, 0);

  clock.advanceBy(15 * 60_000);
  const early = await createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions }).run({ runId: 'uncertain-reply-too-early', leaseMs: 60_000 });
  assert.equal(early.status, 'idle');
  assert.equal(submissions, 1);
  assert.equal(reads, 1);

  clock.advanceBy(16 * 60_000);
  visible = true;
  const restartedRuntime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions });
  const recovered = await restartedRuntime.run({ runId: 'uncertain-reply-after-restart', leaseMs: 60_000 });
  assert.equal(recovered.job.state, 'completed', JSON.stringify({ status: recovered.status, reason: recovered.reason, job: recovered.job, resolution: recovered.resolution }));
  assert.equal(submissions, 1);
  assert.equal(reads, 2);
  const saved = (await restartedRuntime.researchRepository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(saved.pendingReplyJobId, null);
  assert.equal(saved.followUpCount, 1);
  assert.equal(saved.ourCommentId, 'confirmed-comment-1');
  assert.equal(saved.lastCommentCount, 5);
  assert.deepEqual(saved.lastCommentIds, ['human-4', 'confirmed-comment-1']);
  const creativeUse = await restartedRuntime.researchRepository.listResearchRecords({ kind: 'creative-use' });
  assert.equal(creativeUse.length, 1);
  assert.deepEqual(creativeUse[0].inspirationIds, ['inspiration-follow-up']);
});

test('held scheduled post intent conflict is loaded after restart and reconciled by readback only', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-13T15:45:00.000Z');
  const platform = createFakePlatform();
  const id = 'scheduled-post:2026-12-13:interesting-discovery';
  const idempotencyKey = 'post-slot:2026-12-13:interesting-discovery';
  const originalPayload = {
    text: 'The sat-nav insists the shortcut crosses a private garden and a moat.',
    ideaPremise: 'A sat-nav insists on a shortcut that appears to involve a private garden and a moat',
    ideaRepetitionScore: 0.17
  };
  platform.readbacks.push(id);
  let readbackCalls = 0;
  const readPublic = platform.readPublic.bind(platform);
  platform.readPublic = async (...args) => {
    readbackCalls += 1;
    return readPublic(...args);
  };
  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform, notifications: null, research: null
  });
  const job = createJob({
    id, idempotencyKey, priority: 1, state: 'held',
    reason: 'public-action-intent-conflict',
    nextAttemptAt: '2026-12-13T14:45:59.520Z',
    kind: 'post', sourceId: '2026-12-13:interesting-discovery',
    payload: { ...originalPayload, ideaRepetitionScore: 0 },
    scheduledAt: '2026-12-13T14:00:00.000Z',
    createdAt: '2026-12-13T01:45:47.334Z'
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.saveIntent({
    id, idempotencyKey, kind: 'post', sourceId: job.sourceId,
    payload: originalPayload, createdAt: '2026-12-13T14:15:59.520Z',
    state: 'intent-saved'
  });
  await runtime.repository.recordOutcome({
    actionId: id, idempotencyKey, transportOutcome: 'accepted',
    publicReadback: 'not-visible',
    publicReadbackEvidence: {
      available: true, visible: false, verificationStatus: 'unknown',
      evidence: 'initial profile readback was early'
    },
    submissionEvidence: {
      remoteId: '7b288913-e137-4fa0-9513-c1308a96b93f',
      submittedAt: '2026-12-13T14:16:05.653Z',
      verificationRequired: true, verificationStatus: 'verified', verified: true
    },
    resolution: {
      state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed'
    }
  });

  const restarted = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform, notifications: null, research: null
  });
  const result = await restarted.run({ runId: 'recover-held-post-after-restart', leaseMs: 60_000 });

  assert.equal(result.job.state, 'completed', JSON.stringify({
    status: result.status, reason: result.reason, job: result.job, resolution: result.resolution
  }));
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(platform.writes.length, 0, 'a previously accepted post must never be submitted again');
  const saved = await restarted.repository.getPublicOutcome(id);
  assert.equal(saved.resolution.state, 'visible');
  assert.equal(saved.publicReadback, 'visible');
  assert.equal((await restarted.repository.getJob(id)).state, 'completed');
});

test('held intent conflict without a durable saved intent remains held and cannot create a new post', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-13T15:45:00.000Z');
  const platform = createFakePlatform();
  const id = 'scheduled-post:2026-12-13:missing-intent-regression';
  let readbackCalls = 0;
  const readPublic = platform.readPublic.bind(platform);
  platform.readPublic = async (...args) => {
    readbackCalls += 1;
    return readPublic(...args);
  };
  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform, notifications: null, research: null
  });
  await runtime.repository.saveJob(createJob({
    id, idempotencyKey: 'missing-intent-regression-key', priority: 1,
    state: 'held', reason: 'public-action-intent-conflict',
    nextAttemptAt: '2026-12-13T14:45:59.520Z',
    kind: 'post', sourceId: '2026-12-13:missing-intent-regression',
    payload: {
      text: 'A saved post with no durable intent must remain untouched.',
      ideaPremise: 'A missing durable public action intent must not trigger a fresh draft'
    },
    scheduledAt: '2026-12-13T14:00:00.000Z',
    createdAt: '2026-12-13T01:45:47.334Z'
  }));

  const result = await runtime.run({ runId: 'held-post-without-intent', leaseMs: 60_000 });
  const stored = await runtime.repository.getJob(id);
  assert.equal(stored.state, 'held');
  assert.equal(stored.reason, 'public-action-intent-conflict');
  assert.equal(readbackCalls, 0, 'without a saved intent there is no safe readback target');
  assert.equal(platform.writes.length, 0, 'missing intent must never fall through to a new post submission');
  assert.equal(result.publicWrites, 0);
});

test('stale interrupted conversation reply saves its joined-conversation record after public confirmation', async () => {
  const clock = createFakeClock('2026-12-08T06:00:00.000Z');
  const communityActions = {
    async readback() { return { available: true, authoritative: true, visible: true, remoteId: 'stale-visible-comment' }; },
    async submit() { throw new Error('stale recovery must not submit again'); }
  };
  const runtime = createD1HeartbeatRuntime({ db: createD1(), limits: limits(), clock, platform: createFakePlatform(), communityActions });
  const joinedAt = '2026-12-08T05:00:00.000Z';
  const job = createJob({
    id: 'stale-thread-followup', idempotencyKey: 'stale-thread-followup-key', priority: 2,
    reason: 'interrupted reply to joined conversation', kind: 'thread-participation',
    sourceId: 'stale-thread', createdAt: joinedAt, scheduledAt: joinedAt,
    payload: { threadId: 'stale-thread', threadTitle: 'Still going strong',
      threadUrl: 'https://www.moltbook.com/post/stale-thread', commentText: 'Rusty was cut off mid-flow.',
      followUp: true, followUpCount: 2, joinedAt, lastCommentCount: 8,
      lastCommentIds: ['human-8'], newCommentsSinceJoin: 6,
      creativeInspirationIds: ['inspiration-stale'], creativeResearchIds: ['research-stale'] }
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('stale-thread-run', clock.now(), 60_000);
  const intent = { id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: joinedAt, state: 'intent-saved' };
  await runtime.repository.savePublicActionIntent(intent, job.id, 1);
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: `${job.idempotencyKey}:community:${clock.now().slice(0, 10)}:first-attempt`,
    actionType: 'thread-participation', now: clock.now()
  });
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120_000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  const record = (await runtime.researchRepository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(record.pendingReplyJobId, null);
  assert.equal(record.followUpCount, 2);
  assert.equal(record.ourCommentId, 'stale-visible-comment');
  assert.equal(record.lastCommentCount, 9);
  assert.deepEqual(record.lastCommentIds, ['human-8', 'stale-visible-comment']);
  const creativeUse = await runtime.researchRepository.listResearchRecords({ kind: 'creative-use' });
  assert.equal(creativeUse.length, 1);
  assert.deepEqual(creativeUse[0].inspirationIds, ['inspiration-stale']);
});

test('uncertain stale public action charges its full pending AI reservation conservatively', async () => {
  const clock = createFakeClock('2026-12-08T10:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const job = createJob({
    id: 'stale-ai-reservation-job', idempotencyKey: 'stale-ai-reservation-job-key',
    priority: 1, reason: 'interrupted AI-written comment', kind: 'ordinary-comment',
    sourceId: 'thread-ai-stale', payload: { text: 'A saved AI-written comment.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const reservation = await runtime.repository.reserveUsage('aiNeurons', 123.4, job.id, clock.now());
  await runtime.repository.acquireHeartbeatLease('stale-ai-reservation-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  const budget = await runtime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.equal(budget.used, 123.4);
  assert.equal(budget.pending, 0);
  assert.equal(budget.committed, 123.4);
  assert.ok(reservation.reservation.id);
});

test('stale recovery releases the heartbeat lease when the job completed just before a crash', async () => {
  const clock = createFakeClock('2026-12-08T11:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const job = createJob({
    id: 'completed-before-lease-release',
    idempotencyKey: 'completed-before-lease-release-key',
    priority: 1, reason: 'completed public comment', kind: 'ordinary-comment',
    sourceId: 'thread-completed-before-crash', payload: { text: 'Already completed.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('completed-before-release-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.recordPublicOutcome(job.id, {
    transportOutcome: 'confirmed', publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  await runtime.repository.updateJob({ ...job, state: 'completed', reason: 'public-readback-confirmed' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, []);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('mixed stale recovery keeps completed work complete and holds only the uncertain job', async () => {
  const clock = createFakeClock('2026-12-08T12:00:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const completed = createJob({
    id: 'mixed-already-completed', idempotencyKey: 'mixed-already-completed-key',
    priority: 1, reason: 'confirmed action', kind: 'ordinary-comment',
    sourceId: 'thread-mixed-completed', payload: { text: 'Already confirmed.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  const uncertain = createJob({
    id: 'mixed-outcome-uncertain', idempotencyKey: 'mixed-outcome-uncertain-key',
    priority: 2, reason: 'interrupted action', kind: 'ordinary-comment',
    sourceId: 'thread-mixed-uncertain', payload: { text: 'May already be public.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(completed);
  await runtime.repository.saveJob(uncertain);
  await runtime.repository.acquireHeartbeatLease('mixed-stale-recovery-run', clock.now(), 60000);
  for (const job of [completed, uncertain]) {
    await runtime.repository.savePublicActionIntent({
      id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
      sourceId: job.sourceId, payload: job.payload,
      createdAt: clock.now(), state: 'intent-saved'
    }, job.id, 1);
  }
  await runtime.repository.recordPublicOutcome(completed.id, {
    transportOutcome: 'confirmed', publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  await runtime.repository.updateJob({ ...completed, state: 'completed', reason: 'public-readback-confirmed' });
  await runtime.repository.updateJob({ ...uncertain, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [uncertain.id]);
  assert.equal((await runtime.repository.getJob(completed.id)).state, 'completed');
  assert.equal((await runtime.repository.getJob(uncertain.id)).state, 'held');
  assert.equal((await runtime.repository.getPublicOutcome(uncertain.id)).resolution.state, 'uncertain');
  assert.equal(platform.writes.length, 0);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal(repeated.reason, 'stale-run-not-ready-for-inspection');
  assert.equal((await runtime.repository.getJob(completed.id)).state, 'completed');
  assert.equal((await runtime.repository.getJob(uncertain.id)).state, 'held');
  assert.equal(platform.writes.length, 0);
});

test('stale recovery releases the lease on retry after the job is already held', async () => {
  const clock = createFakeClock('2026-12-08T02:00:00.000Z');
  const baseDb = createD1();
  let failLeaseRelease = true;
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      let values = [];
      return {
        bind(...nextValues) { values = nextValues; statement.bind(...nextValues); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          if (failLeaseRelease && sql.includes("WHERE record_type='heartbeat_state' AND record_id='singleton'") && values[2] === 'held-before-lease-release-run') {
            failLeaseRelease = false;
            throw new Error('simulated crash after job hold before lease release');
          }
          return statement.run();
        }
      };
    }
  };
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform,
    communityActions: {
      async readback() { return { available: false, authoritative: false, visible: false }; },
      async submit() { throw new Error('recovery must never resubmit an interrupted action'); }
    }
  });
  const job = createJob({
    id: 'held-before-lease-release', idempotencyKey: 'held-before-lease-release-key',
    priority: 1, reason: 'interrupted follow before lease release', kind: 'follow-agent',
    sourceId: 'agent-47', payload: { agentId: 'agent-47', agentName: 'agent-47', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const ai = await runtime.repository.reserveUsage('aiNeurons', 88.5, job.id, clock.now());
  assert.equal(ai.ok, true);
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({ idempotencyKey: communityKey, actionType: 'follow-agent', now: clock.now() });
  await runtime.repository.acquireHeartbeatLease('held-before-lease-release-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  await assert.rejects(runtime.recoverStaleRun(clock.now()), /simulated crash after job hold before lease release/);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'held-before-lease-release-run');
  const usageAfterCrash = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usageAfterCrash.calls, 1);
  assert.equal(usageAfterCrash.measured + usageAfterCrash.estimated, 88.5);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.uncertain, 1);
  assert.equal(platform.writes.length, 0);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  const finalUsage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(finalUsage.calls, 1);
  assert.equal(finalUsage.measured + finalUsage.estimated, 88.5);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.uncertain, 1);
  assert.equal(platform.writes.length, 0);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal(repeated.reason, 'stale-run-not-ready-for-inspection');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal(platform.writes.length, 0);
});

test('lost completion acknowledgement after atomic lease release does not repeat completed public work', async () => {
  const clock = createFakeClock('2026-12-08T03:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('completion-ack-job');
  const baseDb = createD1();
  let loseAcknowledgement = true;
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      let values = [];
      return {
        bind(...nextValues) { values = nextValues; statement.bind(...nextValues); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          const result = await statement.run();
          if (loseAcknowledgement && sql.includes("json_extract(payload_json,'$.activeRun.runId')=?") && values[2] === 'completion-ack-run-1') {
            loseAcknowledgement = false;
            throw new Error('simulated lost acknowledgement after heartbeat completion was saved');
          }
          return result;
        }
      };
    }
  };
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  const job = createJob({
    id: 'completion-ack-job', idempotencyKey: 'completion-ack-job-key', priority: 1,
    reason: 'one public comment before heartbeat completion', kind: 'ordinary-comment',
    sourceId: 'thread-completion-ack', payload: { text: 'One careful reply.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);

  await assert.rejects(runtime.run({ runId: 'completion-ack-run-1', leaseMs: 60000 }), /simulated lost acknowledgement/);
  const afterLostAck = await runtime.repository.getHeartbeatState();
  assert.equal(afterLostAck.activeRun, null);
  assert.equal(afterLostAck.lastRun.runId, 'completion-ack-run-1');
  assert.equal(afterLostAck.lastRun.status, 'completed');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal(platform.writes.length, 1);

  const retry = await runtime.run({ runId: 'completion-ack-run-2', leaseMs: 60000 });
  assert.equal(retry.status, 'idle');
  assert.equal(retry.publicWrites, 0);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  const finalState = await runtime.repository.getHeartbeatState();
  assert.equal(finalState.activeRun, null);
  assert.equal(finalState.lastRun.runId, 'completion-ack-run-2');
  assert.equal(platform.writes.length, 1);
});


test('an exhausted shared AI pool holds AI-dependent work without switching off non-AI Rusty work', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-10T03:45:00.000Z');
  const platform = createFakePlatform();
  const runtimeLimits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiVerificationChecks: { dailyLimit: 540, parent: 'aiNeurons' },
    ordinaryComments: { dailyLimit: 45, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
  const runtime = createD1HeartbeatRuntime({
    db,
    limits: runtimeLimits,
    clock,
    platform,
    notifications: {
      async sync() {
        return {
          available: true,
          pendingWork: ['A notification reply still needs a safe draft.'],
          notificationsSeen: 1,
          warnings: []
        };
      }
    }
  });

  const reservation = await runtime.repository.reserveUsage(
    'aiNeurons', 6821, 'shared-ai-budget-exhausted', clock.now()
  );
  assert.equal(reservation.ok, true);
  await runtime.repository.settleUsage(reservation.reservation.id, 6821, { usageSource: 'measured' });
  const denied = await runtime.repository.reserveUsage(
    'aiVerificationChecks', 1, 'blocked-verification-after-parent-exhaustion', clock.now()
  );
  assert.equal(denied.ok, false);

  const result = await runtime.runScheduledStep({
    runId: 'worker-shared-ai-budget-exhausted'
  });

  assert.equal(result.ran, true);
  assert.equal(result.heartbeatStatus, 'completed-with-holds');
  assert.equal(result.operationMode, 'online');
  const stored = await runtime.repository.getHeartbeatReport(result.logicalHeartbeatId);
  assert.equal(stored.status, 'completed-with-holds');
  assert.ok(stored.problems.some((problem) => problem.includes('aiNeurons')));
  assert.ok(stored.problems.some((problem) => problem.includes('Other work remains eligible')));
});

test('safe-work-pending closes the heartbeat report with holds instead of leaving it in progress', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-09T17:15:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db,
    limits: limits(),
    clock,
    platform,
    notifications: {
      async sync() {
        return {
          available: true,
          pendingWork: ['A notification reply still needs a safe draft.'],
          notificationsSeen: 1,
          warnings: []
        };
      }
    }
  });

  const result = await runtime.run({
    runId: 'worker-safe-work-pending-report',
    logicalHeartbeatId: 'logical-safe-work-pending-report',
    scheduledSlot: '2026-12-09T17:15:00.000Z'
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.heartbeatReport.status, 'completed-with-holds');
  assert.equal(result.heartbeatReport.finishedAt, clock.now());
  const stored = await runtime.repository.getHeartbeatReport('logical-safe-work-pending-report');
  assert.equal(stored.status, 'completed-with-holds');
  assert.equal(stored.finishedAt, clock.now());
});


test('an exhausted verification budget holds verification-dependent work without switching off unrelated Rusty work', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-10T03:45:00.000Z');
  const platform = createFakePlatform();
  const runtimeLimits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiVerificationChecks: { dailyLimit: 540, parent: 'aiNeurons' },
    ordinaryComments: { dailyLimit: 45, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
  const runtime = createD1HeartbeatRuntime({
    db,
    limits: runtimeLimits,
    clock,
    platform,
    notifications: {
      async sync() {
        return {
          available: true,
          pendingWork: ['A notification reply still needs a safe draft.'],
          notificationsSeen: 1,
          warnings: []
        };
      }
    }
  });

  const reservation = await runtime.repository.reserveUsage(
    'aiVerificationChecks', 540, 'verification-budget-exhausted', clock.now()
  );
  assert.equal(reservation.ok, true);
  await runtime.repository.settleUsage(reservation.reservation.id, 540, { usageSource: 'measured' });
  const denied = await runtime.repository.reserveUsage(
    'aiVerificationChecks', 1, 'blocked-verification-after-exhaustion', clock.now()
  );
  assert.equal(denied.ok, false);

  const result = await runtime.runScheduledStep({
    runId: 'worker-verification-budget-exhausted'
  });

  assert.equal(result.ran, true);
  assert.equal(result.heartbeatStatus, 'completed-with-holds');
  assert.equal(result.operationMode, 'online');
  const stored = await runtime.repository.getHeartbeatReport(result.logicalHeartbeatId);
  assert.equal(stored.status, 'completed-with-holds');
  assert.ok(stored.problems.some((problem) => problem.includes('aiVerificationChecks')));
  assert.ok(stored.problems.some((problem) => problem.includes('Other work remains eligible')));
});


test('a disabled public action is saved as a hold, not a public attempt, in the D1 heartbeat report', async () => {
  const clock = createFakeClock('2026-12-10T20:05:00.000Z');
  const platform = createFakePlatform();
  let readbackCalls = 0;
  platform.submit = async () => {
    const error = new Error('Rusty public actions are disabled by the environment');
    error.code = 'PUBLIC_ACTIONS_DISABLED';
    error.notSent = true;
    throw error;
  };
  platform.readPublic = async () => {
    readbackCalls += 1;
    return { available: false, visible: false };
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  await runtime.repository.saveJob(createJob({
    id: 'disabled-post-report',
    idempotencyKey: 'disabled-post-report-key',
    priority: 1,
    reason: 'isolated no-send reporting test',
    kind: 'post',
    sourceId: 'disabled-post-report',
    payload: { text: 'A deliberately isolated draft that must never be published.' },
    createdAt: clock.now(),
    scheduledAt: clock.now()
  }));

  const result = await runtime.run({ runId: 'disabled-post-report-run', leaseMs: 60_000 });
  const report = await runtime.repository.getHeartbeatReport('disabled-post-report-run');
  const events = await runtime.repository.listHeartbeatEvents('disabled-post-report-run');

  assert.equal(result.transportOutcome, 'disabled');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 0);
  assert.equal(result.job.state, 'held');
  assert.equal(result.heartbeatReport.status, 'completed-with-holds');
  assert.equal(report.counts.publicActionsAttempted, 0);
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.heldItems, 1);
  const actionEvent = events.find(event => event.type === 'public-action-held');
  assert.ok(actionEvent);
  assert.equal(actionEvent.details.attempted, false);
  assert.match(actionEvent.description, /public actions are disabled/i);
});

test('an uncertain reused reservation is reported as awaiting authoritative readback, not as disabled writes', async () => {
  const clock = createFakeClock('2026-12-10T20:10:00.000Z');
  const platform = createFakePlatform();
  let submitCalls = 0;
  let readbackCalls = 0;
  const communityActions = {
    async readback() {
      readbackCalls += 1;
      return { available: false, authoritative: false, visible: false };
    },
    async submit() {
      submitCalls += 1;
      throw new Error('an uncertain reused reservation must never be resubmitted');
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform, communityActions
  });
  const communityKey = 'uncertain-readback-report-key:community:2026-12-10:first-attempt';
  const job = createJob({
    id: 'uncertain-readback-report',
    idempotencyKey: 'uncertain-readback-report-key',
    priority: 1,
    reason: 'interrupted discussion reply awaiting readback',
    kind: 'thread-participation',
    sourceId: 'uncertain-readback-thread',
    payload: {
      threadId: 'uncertain-readback-thread',
      threadTitle: 'A discussion awaiting a safe follow-up',
      threadUrl: 'https://www.moltbook.com/post/uncertain-readback-thread',
      commentText: 'A saved reply that must not be sent twice.',
      communityReservationKey: communityKey
    },
    createdAt: clock.now(),
    scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: communityKey,
    actionType: 'thread-participation',
    now: clock.now()
  });
  const { communityReservationKey: _reservationKey, ...publicPayload } = job.payload;
  await runtime.repository.savePublicActionIntent({
    id: job.id,
    idempotencyKey: job.idempotencyKey,
    kind: job.kind,
    sourceId: job.sourceId,
    payload: publicPayload,
    createdAt: clock.now(),
    state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.recordPublicOutcome(job.id, {
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    resolution: {
      state: 'uncertain',
      retryable: false,
      reason: 'public-readback-unavailable'
    },
    submissionEvidence: { accepted: true, remoteId: 'uncertain-comment-remote-id' }
  });

  const result = await runtime.run({ runId: 'uncertain-readback-report-run', leaseMs: 60000 });
  const report = await runtime.repository.getHeartbeatReport('uncertain-readback-report-run');
  const events = await runtime.repository.listHeartbeatEvents('uncertain-readback-report-run');
  const actionEvent = events.find(event => event.type === 'public-action-held');

  assert.equal(result.job.state, 'held');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(submitCalls, 0);
  assert.equal(platform.writes.length, 0);
  assert.ok(actionEvent);
  assert.match(actionEvent.description, /authoritative public readback was unavailable/i);
  assert.doesNotMatch(actionEvent.description, /disabled/i);
  assert.equal(actionEvent.details.holdReason, 'reused-reservation-readback-unavailable-or-not-authoritative');
  assert.equal(actionEvent.details.attempted, false);
  assert.equal(report.counts.publicActionsAttempted, 0);
  assert.equal(report.counts.heldItems, 1);
});



test('expired scheduled posts cannot be revived by readback recovery after a runtime restart', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-12T12:00:00.000Z');
  const platform = createFakePlatform();
  const options = { db, limits: limits(), clock, platform, ideaCards: [] };
  const firstRuntime = createD1HeartbeatRuntime(options);

  const heldSlot = '2026-12-11:participation';
  const heldPost = createJob({
    id: 'expired-held-post-after-restart',
    idempotencyKey: 'expired-held-post-after-restart-key',
    priority: 1,
    reason: 'public-readback-not-confirmed',
    kind: 'post',
    sourceId: heldSlot,
    payload: { postSlotKey: heldSlot, text: 'An old post that must never be published.' },
    createdAt: '2026-12-11T09:00:00.000Z',
    scheduledAt: '2026-12-11T09:00:00.000Z',
    state: 'held'
  });
  await firstRuntime.repository.saveJob(heldPost);

  const unavailableSlot = '2026-12-11:interesting-discovery';
  const unavailableHeldPost = createJob({
    id: 'expired-unavailable-post-after-restart',
    idempotencyKey: 'expired-unavailable-post-after-restart-key',
    priority: 2,
    reason: 'public-readback-unavailable',
    kind: 'post',
    sourceId: unavailableSlot,
    payload: { postSlotKey: unavailableSlot, text: 'An old post with an unavailable readback must never be published.' },
    createdAt: '2026-12-11T10:00:00.000Z',
    scheduledAt: '2026-12-11T10:00:00.000Z',
    state: 'held'
  });
  await firstRuntime.repository.saveJob(unavailableHeldPost);

  const deferredSlot = '2026-12-11:provocative-opinion';
  const deferredPost = createJob({
    id: 'expired-deferred-post-after-restart',
    idempotencyKey: 'expired-deferred-post-after-restart-key',
    priority: 2,
    reason: 'temporary-capacity-delay',
    kind: 'post',
    sourceId: deferredSlot,
    payload: { postSlotKey: deferredSlot, text: 'An old deferred post that must never be published.' },
    createdAt: '2026-12-11T12:00:00.000Z',
    scheduledAt: '2026-12-11T12:00:00.000Z',
    nextAttemptAt: clock.now(),
    state: 'deferred'
  });
  await firstRuntime.repository.saveJob(deferredPost);

  // A new runtime instance represents a genuine application restart while
  // reusing only the same durable D1 database.
  const restartedRuntime = createD1HeartbeatRuntime(options);
  await restartedRuntime.run({ runId: 'expired-post-restart-guard', leaseMs: 60_000 });

  const savedHeldPost = await restartedRuntime.repository.getJob(heldPost.id);
  const savedUnavailablePost = await restartedRuntime.repository.getJob(unavailableHeldPost.id);
  const savedDeferredPost = await restartedRuntime.repository.getJob(deferredPost.id);
  assert.equal(savedHeldPost.state, 'held');
  assert.equal(savedHeldPost.reason, 'scheduled-post-slot-expired');
  assert.equal(savedHeldPost.nextAttemptAt, null);
  assert.equal(savedUnavailablePost.state, 'held');
  assert.equal(savedUnavailablePost.reason, 'scheduled-post-slot-expired');
  assert.equal(savedUnavailablePost.nextAttemptAt, null);
  assert.equal(savedDeferredPost.state, 'held');
  assert.equal(savedDeferredPost.reason, 'scheduled-post-slot-expired');
  assert.equal(savedDeferredPost.nextAttemptAt, null);

  // A second restart must not put the terminal expiry hold back into the
  // readback-recovery queue.
  clock.advanceBy(15 * 60_000);
  const secondRestartRuntime = createD1HeartbeatRuntime(options);
  await secondRestartRuntime.run({ runId: 'expired-post-second-restart-guard', leaseMs: 60_000 });
  const afterSecondRestart = await secondRestartRuntime.repository.getJob(heldPost.id);
  const unavailableAfterSecondRestart = await secondRestartRuntime.repository.getJob(unavailableHeldPost.id);
  assert.equal(afterSecondRestart.state, 'held');
  assert.equal(afterSecondRestart.reason, 'scheduled-post-slot-expired');
  assert.equal(unavailableAfterSecondRestart.state, 'held');
  assert.equal(unavailableAfterSecondRestart.reason, 'scheduled-post-slot-expired');
  assert.equal(platform.writes.length, 0, 'no expired post may reach the public writer');
});


test('expired notification replies stay terminal after a D1-backed runtime restart', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-13T00:20:00.000Z');
  const options = { db, limits: limits(), clock, platform: {}, ideaCards: [] };
  const firstRuntime = createD1HeartbeatRuntime(options);
  const notification = await firstRuntime.repository.saveNotification({
    id: 'moltbook-notification:expired-restart-guard',
    receivedAt: '2026-12-08T00:00:00.000Z',
    source: 'moltbook-post-comment',
    postId: 'expired-parent-post',
    commentId: 'expired-parent-comment',
    authorName: 'OldAgent',
    content: 'This reply is older than the allowed window.'
  });
  const replyJob = createJob({
    id: 'notification-reply:expired-restart-guard',
    idempotencyKey: 'notification-reply:expired-restart-guard',
    kind: 'notification-reply',
    sourceId: notification.id,
    priority: 3,
    reason: 'notification-reply-expired',
    state: 'failed',
    nextAttemptAt: null,
    createdAt: '2026-12-08T00:01:00.000Z',
    scheduledAt: '2026-12-08T00:01:00.000Z',
    payload: {
      notificationId: notification.id,
      notificationReceivedAt: notification.receivedAt,
      expiredAt: clock.now(),
      expiryReason: 'notification-older-than-72-hours'
    }
  });
  await firstRuntime.repository.saveJob(replyJob);
  await firstRuntime.repository.linkNotificationReplyJob(notification.id, replyJob.id);
  await firstRuntime.repository.expireNotification(
    notification.id, clock.now(), 'notification-older-than-72-hours'
  );

  const restartedRuntime = createD1HeartbeatRuntime(options);
  const savedNotification = await restartedRuntime.repository.getNotification(notification.id);
  const savedReplyJob = await restartedRuntime.repository.getJob(replyJob.id);
  assert.equal(savedNotification.state, 'expired');
  assert.equal(savedNotification.expiredAt, clock.now());
  assert.equal(savedReplyJob.state, 'failed');
  assert.equal(savedReplyJob.reason, 'notification-reply-expired');
  assert.equal(savedReplyJob.nextAttemptAt, null);
  assert.equal((await restartedRuntime.repository.listPendingNotifications(50)).length, 0);
  assert.equal((await restartedRuntime.repository.listOpenJobs(50)).some(job => job.id === replyJob.id), false);

  const secondRestartRuntime = createD1HeartbeatRuntime(options);
  assert.equal((await secondRestartRuntime.repository.getJob(replyJob.id)).state, 'failed');
  assert.equal((await secondRestartRuntime.repository.listOpenJobs(50)).some(job => job.id === replyJob.id), false);
});

test('expired notifications are durably removed from the pending inbox', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-12T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: {}, ideaCards: [] });
  const saved = await runtime.repository.saveNotification({
    id: 'moltbook-notification:expired-durable-test',
    receivedAt: '2026-12-01T12:00:00.000Z',
    source: 'moltbook-post-comment',
    postId: 'old-post',
    commentId: 'old-comment',
    authorName: 'OldAgent',
    content: 'This notification is outside the reply window.'
  });

  const expired = await runtime.repository.expireNotification(
    saved.id,
    clock.now(),
    'notification-older-than-72-hours'
  );
  assert.equal(expired.state, 'expired');
  assert.equal(expired.expiredAt, clock.now());
  assert.equal(expired.expiryReason, 'notification-older-than-72-hours');
  assert.equal((await runtime.repository.listPendingNotifications(10)).length, 0);
});

test('an official heartbeat without a publicly confirmed comment cannot be reported as completed', async () => {
  const clock = createFakeClock('2026-12-11T03:15:10.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(),
    limits: limits(),
    clock,
    platform: createFakePlatform(),
    communityActions: {},
    commentRequirementEnabled: true,
    research: { async runCycle() { return { discussionsFound: 0, warnings: [] }; } }
  });
  const result = await runtime.run({
    runId: 'comment-required-runtime',
    logicalHeartbeatId: 'rusty-online-20261211031500000',
    scheduledSlot: '2026-12-11T03:15:00.000Z',
    wakeSlot: '2026-12-11T03:15:00.000Z',
    workProfile: 'a',
    requireCommentPerHeartbeat: true
  });
  assert.equal(result.heartbeatReport.status, 'completed-with-holds');
  const report = await runtime.getHeartbeatReport('rusty-online-20261211031500000');
  assert.ok(report.report.problems.includes('comment-required-not-publicly-confirmed'));
});

test('a heartbeat cannot report PASS without a publicly visible comment', async () => {
  const clock = createFakeClock('2026-12-11T04:15:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform(), commentRequirementEnabled: true
  });
  const result = await runtime.run({
    runId: 'comment-required-no-comment',
    leaseMs: 60000,
    wakeSlot: '2026-12-11T04:15:00.000Z',
    requireCommentPerHeartbeat: true
  });
  assert.equal(result.status, 'idle');
  assert.equal(result.heartbeatReport.status, 'completed-with-holds');
  assert.match(result.heartbeatReport.text, /comment-required-not-publicly-confirmed/u);
});

test('a heartbeat satisfies its comment requirement only after exact public readback', async () => {
  const clock = createFakeClock('2026-12-11T04:45:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('visible-comment');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform, commentRequirementEnabled: true
  });
  await runtime.repository.saveJob(createJob({
    id: 'visible-comment', idempotencyKey: 'visible-comment-key', priority: 1,
    reason: 'participate in a relevant discussion', kind: 'ordinary-comment',
    sourceId: 'thread-visible', payload: { text: 'A concise, useful reply.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  }));
  const result = await runtime.run({
    runId: 'comment-required-visible',
    leaseMs: 60000,
    wakeSlot: '2026-12-11T04:45:00.000Z',
    requireCommentPerHeartbeat: true
  });
  assert.equal(result.status, 'processed');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.heartbeatReport.status, 'completed');
});


test('heartbeat report reads joined-discussion usage from its separate D1 budget', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-14T12:00:00.000Z');
  const communityBudget = createD1CommunityActionBudgetRepository(db);
  await communityBudget.reserveCommunityAction({
    idempotencyKey: 'heartbeat-report-joined-discussion-use',
    actionType: 'thread-participation',
    now: clock.now()
  });

  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform: createFakePlatform()
  });
  const result = await runtime.run({
    runId: 'heartbeat-report-joined-discussion-use',
    leaseMs: 60_000
  });
  assert.equal(result.heartbeatReport.status, 'completed');
  const report = await runtime.repository.getHeartbeatReport('heartbeat-report-joined-discussion-use');
  assert.equal(report.dailyActivity.joinedDiscussionComments.used, 1);
  assert.equal(report.dailyActivity.joinedDiscussionComments.limit, 45);
  assert.equal(report.dailyActivity.joinedDiscussionComments.remaining, 44);
  assert.equal(report.dailyActivity.combinedCommentReplies.used, 1);
  assert.equal(report.dailyActivity.combinedCommentReplies.limit, 45);
});

  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('comment-job');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const job = createJob({
    id: 'comment-job', idempotencyKey: 'comment-job-key', priority: 2,
    reason: 'join the discussion', kind: 'ordinary-comment',
    sourceId: 'thread-1', payload: { text: 'A sensible reply.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);

  const result = await runtime.run({ runId: 'runtime-run-1', leaseMs: 60000 });
  assert.equal(result.status, 'processed');
  assert.equal(result.publicWrites, 1);
  assert.equal((await runtime.repository.getJob('comment-job')).state, 'completed');
  assert.equal((await runtime.repository.getBudgetSnapshot('ordinaryComments', clock.now())).used, 1);

  const state = await runtime.repository.getHeartbeatState();
  assert.equal(state.activeRun, null);
  assert.equal(state.lastRun.runId, 'runtime-run-1');
  assert.equal(state.lastPublicWriteAt, clock.now());
  assert.equal((await runtime.repository.getPublicOutcome('comment-job'))?.resolution?.state, 'visible');
});

test('D1 requeues uncertain standard public actions for delayed readback without resubmission', async () => {
  const clock = createFakeClock('2026-12-12T12:00:00.000Z');
  const platform = createFakePlatform();
  const db = createD1();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  const job = createJob({
    id: 'delayed-readback-comment',
    idempotencyKey: 'delayed-readback-comment-key',
    priority: 1,
    reason: 'test delayed public verification',
    kind: 'ordinary-comment',
    sourceId: 'thread-delayed-readback',
    payload: { text: 'A comment awaiting public verification.' },
    createdAt: clock.now(),
    scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);

  const first = await runtime.run({ runId: 'delayed-readback-first', leaseMs: 60000 });
  assert.equal(first.status, 'processed');
  assert.equal(first.resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getJob(job.id)).nextAttemptAt, '2026-12-12T12:30:00.000Z');
  assert.equal(platform.writes.length, 1);

  clock.advanceBy(30 * 60_000);
  platform.readbacks.push(job.id);
  const second = await createD1HeartbeatRuntime({ db, limits: limits(), clock, platform })
    .run({ runId: 'delayed-readback-second', leaseMs: 60000 });

  assert.equal(second.readbackOnlyRecovery, true);
  assert.equal(second.resolution.state, 'visible');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'visible');
  assert.equal(platform.writes.length, 1);
});

test('two runtime instances sharing D1 cannot execute the same heartbeat simultaneously', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('single-job');
  const options = { db, limits: limits(), clock, platform };
  const firstRuntime = createD1HeartbeatRuntime(options);
  const secondRuntime = createD1HeartbeatRuntime(options);
  await firstRuntime.repository.saveJob(createJob({
    id: 'single-job', idempotencyKey: 'single-job-key', priority: 1,
    reason: 'test concurrency', kind: 'ordinary-comment',
    sourceId: 'thread', payload: { text: 'one reply' },
    createdAt: clock.now(), scheduledAt: clock.now()
  }));
  const outcomes = await Promise.all([
    firstRuntime.run({ runId: 'parallel-run-a', leaseMs: 60000 }),
    secondRuntime.run({ runId: 'parallel-run-b', leaseMs: 60000 })
  ]);
  assert.equal(outcomes.filter((item) => item.status === 'skipped').length, 1);
  assert.equal(outcomes.filter((item) => item.status === 'processed').length, 1);
  assert.equal(platform.writes.length, 1);
});

test('partial remaining budget that cannot fit one action defers until UTC reset', async () => {
  const clock = createFakeClock('2026-12-07T23:50:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db: createD1(), limits: limits(), clock, platform });
  const used = await runtime.repository.reserveUsage('ordinaryComments', 45, 'prior-day-work', clock.now());
  await runtime.repository.settleUsage(used.reservation.id, 44.5);
  const queued = createJob({
    id: 'last-comment', idempotencyKey: 'last-comment-key', priority: 2,
    reason: 'one more comment', kind: 'ordinary-comment',
    sourceId: 'thread', payload: { text: 'one last reply' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(queued);
  const result = await runtime.run({ runId: 'budget-run', leaseMs: 60000 });
  assert.equal(result.status, 'deferred');
  const saved = await runtime.repository.getJob('last-comment');
  assert.equal(saved.state, 'deferred');
  assert.equal(saved.nextAttemptAt, '2026-12-08T00:00:00.000Z');
  assert.equal(platform.writes.length, 0);
});

test('21-second public-write spacing survives a fresh runtime instance', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('first-write');
  const options = { db, limits: limits(), clock, platform };
  const firstRuntime = createD1HeartbeatRuntime(options);
  await firstRuntime.repository.saveJob(createJob({
    id: 'first-write', idempotencyKey: 'first-write-key', priority: 1,
    reason: 'first comment', kind: 'ordinary-comment', sourceId: 'thread-a',
    payload: { text: 'first' }, createdAt: clock.now(), scheduledAt: clock.now()
  }));
  await firstRuntime.repository.saveJob(createJob({
    id: 'second-write', idempotencyKey: 'second-write-key', priority: 2,
    reason: 'second comment', kind: 'ordinary-comment', sourceId: 'thread-b',
    payload: { text: 'second' }, createdAt: clock.now(), scheduledAt: clock.now()
  }));
  await firstRuntime.run({ runId: 'spacing-run-1', leaseMs: 60000 });
  clock.advanceBy(10000);
  const restartedRuntime = createD1HeartbeatRuntime(options);
  const result = await restartedRuntime.run({ runId: 'spacing-run-2', leaseMs: 60000 });
  assert.equal(result.status, 'deferred');
  const saved = await restartedRuntime.repository.getJob('second-write');
  assert.equal(saved.state, 'deferred');
  assert.equal(saved.nextAttemptAt, '2026-12-07T12:00:21.000Z');
  assert.equal(platform.writes.length, 1);
  clock.advanceBy(11000);
  platform.readbacks.push('second-write');
  const afterGap = await createD1HeartbeatRuntime(options).run({ runId: 'spacing-run-3', leaseMs: 60000 });
  assert.equal(afterGap.status, 'processed');
  assert.equal(afterGap.publicWrites, 1);
  assert.equal(platform.writes.length, 2);
});

test('per-agent following state from a visible comment response survives a D1 runtime restart', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-08T12:00:00.000Z');
  const options = { db, limits: limits(), clock, platform: createFakePlatform() };
  const firstRuntime = createD1HeartbeatRuntime(options);
  await firstRuntime.researchRepository.saveResearchRecord({
    id: 'follow-state:agent-1',
    kind: 'follow-state',
    lane: 'moltbook',
    subjectId: 'agent-1',
    title: 'Agent One',
    status: 'not-following',
    createdAt: clock.now(),
    evidence: {
      source: 'moltbook-comment-response',
      alreadyFollowing: false,
      threadId: 'post-1'
    }
  });

  const restartedRuntime = createD1HeartbeatRuntime(options);
  const records = await restartedRuntime.researchRepository.listResearchRecords({
    kind: 'follow-state', lane: 'moltbook', limit: 10
  });
  assert.equal(records.length, 1);
  assert.equal(records[0].subjectId, 'agent-1');
  assert.equal(records[0].evidence.source, 'moltbook-comment-response');
  assert.equal(records[0].evidence.alreadyFollowing, false);
});

test('runtime exposes durable research history through the same database', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const saved = await runtime.researchRepository.saveResearchRecord({
    id: 'research-1', kind: 'source_observation', lane: 'owner_other',
    createdAt: clock.now(), title: 'A useful finding', summary: 'Saved before cursor advance'
  });
  assert.equal(saved.id, 'research-1');
  const records = await runtime.researchRepository.listResearchRecords({ limit: 10 });
  assert.equal(records.length, 1);
  assert.equal(records[0].summary, 'Saved before cursor advance');
});

test('stale-run inspection exposes unresolved public actions without releasing the lease', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const owner = createJob({
    id: 'stale-job', idempotencyKey: 'stale-job-key', priority: 1,
    reason: 'interrupted comment', kind: 'ordinary-comment',
    sourceId: 'thread-stale', payload: { text: 'interrupted' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(owner);
  await runtime.repository.acquireHeartbeatLease('stale-run', clock.now(), 60000);
  const intent = {
    id: 'stale-job', idempotencyKey: 'stale-job-key', kind: 'ordinary-comment',
    sourceId: 'thread-stale', payload: owner.payload,
    createdAt: clock.now(), state: 'intent-saved'
  };
  await runtime.repository.savePublicActionIntent(intent, owner.id, 1);
  await runtime.repository.updateJob({ ...owner, state: 'running' });
  clock.advanceBy(120000);

  const inspection = await runtime.inspectRecovery(clock.now());
  assert.equal(inspection.action, 'inspect-stale-run');
  assert.equal(inspection.staleRun.status, 'stale');
  assert.equal(inspection.staleRun.unresolvedActions.length, 1);
  assert.equal(inspection.staleRun.safeToReleaseLease, false);

  const blocked = await runtime.run({ runId: 'replacement-run', leaseMs: 60000 });
  assert.equal(blocked.reason, 'stale-run-requires-inspection');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'stale-run');

  await runtime.repository.recordPublicOutcome('stale-job', {
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  const confirmed = await runtime.inspectRecovery(clock.now());
  assert.equal(confirmed.staleRun.unresolvedActions.length, 0);
  assert.equal(confirmed.staleRun.runningJobs.length, 1);
  assert.equal(confirmed.staleRun.safeToReleaseLease, false);
});

test('stale lease is released automatically only when no job or reservation is in flight', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  await runtime.repository.acquireHeartbeatLease('empty-stale-run', clock.now(), 60000);
  clock.advanceBy(120000);
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.equal(recovered.lastRun.reason, 'stale-run-inspected-no-inflight-work');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('scheduled steps recover stale queued public actions before acquiring a new heartbeat lease', async () => {
  const clock = createFakeClock('2026-12-07T18:00:00.000Z');
  const readbacks = [];
  const platform = createFakePlatform();
  const communityActions = {
    async readback(intent) {
      readbacks.push(intent.id);
      return { available: false, authoritative: false, visible: false };
    },
    async submit() {
      throw new Error('recovery must never resubmit an interrupted action');
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform, communityActions
  });
  const job = createJob({
    id: 'stale-queued-thread', idempotencyKey: 'stale-queued-thread-key',
    priority: 1, reason: 'interrupted thread reply', kind: 'thread-participation',
    sourceId: 'post-stale-queued', payload: {
      postId: 'post-stale-queued', commentId: 'comment-stale-queued',
      text: 'A reply whose submission outcome needs checking.'
    },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('stale-queued-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: communityKey, actionType: 'thread-participation', now: clock.now()
  });
  clock.advanceBy(15 * 60_000);

  const result = await runtime.runScheduledStep({
    runId: 'new-scheduled-step',
    scheduledTime: Date.parse(clock.now())
  });

  assert.equal(result.staleRunRecovery.released, true, JSON.stringify(result.staleRunRecovery));
  assert.deepEqual(readbacks, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  assert.equal(result.ran, true, JSON.stringify(result));
  assert.equal(platform.writes.length, 0);
});

test('scheduled steps settle orphaned AI reservations before releasing a stale lease', async () => {
  const clock = createFakeClock('2026-12-14T02:00:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  await runtime.repository.acquireHeartbeatLease('stalled-ai-run', clock.now(), 60000);
  const reservation = await runtime.repository.reserveUsage(
    'aiNeurons', 151, 'ai-writing:conversation-follow-up:stalled', clock.now()
  );
  assert.equal(reservation.ok, true);
  clock.advanceBy(120000);

  const result = await runtime.runScheduledStep({
    runId: 'next-natural-wake',
    scheduledTime: Date.parse(clock.now())
  });

  assert.equal(result.staleRunRecovery.released, true);
  const budget = await runtime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.equal(budget.pending, 0);
  assert.equal(budget.used, 151);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  assert.equal(platform.writes.length, 0);
});

test('pending resource or community reservations prevent stale lease release', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  await runtime.repository.acquireHeartbeatLease('stale-with-reservation', clock.now(), 60000);
  await runtime.repository.reserveUsage('ordinaryComments', 1, 'unfinished-job', clock.now());
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: 'unfinished-community-action',
    actionType: 'thread-participation', now: clock.now()
  });
  clock.advanceBy(120000);
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, false);
  assert.equal(recovered.reason, 'stale-run-has-unresolved-work');
  assert.equal(recovered.inspection.pendingReservations.length, 1);
  assert.equal(recovered.inspection.pendingCommunityReservations.length, 1);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'stale-with-reservation');
});

test('community follow actions use the persistent budget and verified readback path', async () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const calls = [];
  const communityActions = {
    async submit(intent) {
      calls.push({ type: 'submit', id: intent.id });
      return { accepted: true };
    },
    async readback(intent) {
      calls.push({ type: 'readback', id: intent.id });
      return { available: true, authoritative: true, visible: true };
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const follow = createJob({
    id: 'follow-agent-1', idempotencyKey: 'follow-agent-1-key', priority: 1,
    reason: 'relevant agent', kind: 'follow-agent',
    sourceId: 'agent-1', payload: { agentId: 'agent-1', agentName: 'agent-1', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(follow);
  const result = await runtime.run({ runId: 'community-run', leaseMs: 60000 });
  assert.equal(result.status, 'processed');
  assert.equal(result.followsSent, 1);
  assert.deepEqual(calls.map((item) => item.type), ['submit', 'readback']);
  assert.equal((await runtime.repository.getJob('follow-agent-1')).state, 'completed');
  const snapshot = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(snapshot.buckets.follow.used, 1);
  assert.equal((await runtime.repository.getBudgetSnapshot('notificationReplies', clock.now())).used, 0);
});

test('uncertain community write is durably held and never blindly sent again', async () => {
  const clock = createFakeClock('2026-12-07T13:00:00.000Z');
  let submissions = 0;
  const communityActions = {
    async submit() { submissions += 1; return { accepted: true }; },
    async readback() { return { available: false, authoritative: false, visible: null }; }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const job = createJob({
    id: 'uncertain-follow-1', idempotencyKey: 'uncertain-follow-1-key',
    priority: 1, reason: 'relevant agent', kind: 'follow-agent',
    sourceId: 'agent-uncertain', payload: { agentId: 'agent-uncertain', agentName: 'agent-uncertain', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);

  const first = await runtime.run({ runId: 'uncertain-run-1', leaseMs: 60000 });
  assert.equal(first.status, 'processed');
  assert.equal(first.resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal(submissions, 1);

  clock.advanceBy(30000);
  const second = await runtime.run({ runId: 'uncertain-run-2', leaseMs: 60000 });
  assert.notEqual(second.status, 'processed');
  assert.equal(submissions, 1);
  const outcome = await runtime.repository.getPublicOutcome(job.id);
  assert.equal(outcome.resolution.state, 'uncertain');
  const budget = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(budget.buckets.follow.uncertain, 1);
});


test('persistent learning history accepts only verified public-post observations', async () => {
  const clock = createFakeClock('2026-12-07T14:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const unverified = await recordVerifiedLearning({
    repository: runtime.researchRepository, postId: 'post-unverified',
    observedAt: clock.now(), metrics: { verified: false, likes: 99, replies: 9 }
  });
  assert.deepEqual(unverified, { recorded: false, reason: 'public-outcome-not-verified' });
  assert.equal((await runtime.researchRepository.listLearningRecords()).length, 0);

  const verified = await recordVerifiedLearning({
    repository: runtime.researchRepository, postId: 'post-verified',
    observedAt: clock.now(),
    metrics: { verified: true, likes: 4, replies: 2, meaningfulReplies: 1, impressions: 50 }
  });
  assert.equal(verified.recorded, true);
  const records = await runtime.researchRepository.listLearningRecords();
  assert.equal(records.length, 1);
  assert.equal(records[0].postId, 'post-verified');
  assert.equal(records[0].metrics.likes, 4);
});

test('persistent thread replies use ordinary-comment budget, not notification reserve', async () => {
  const clock = createFakeClock('2026-12-07T15:00:00.000Z');
  const calls = [];
  const communityActions = {
    async submit(intent) { calls.push(intent.kind); return { accepted: true }; },
    async readback() { return { available: true, authoritative: true, visible: true }; }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const comment = createJob({
    id: 'thread-comment-1', idempotencyKey: 'thread-comment-1-key',
    priority: 1, reason: 'useful discussion', kind: 'thread-participation',
    sourceId: 'thread-42', payload: { text: 'A useful contribution' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(comment);
  const result = await runtime.run({ runId: 'thread-comment-run', leaseMs: 60000 });
  assert.equal(result.status, 'processed');
  assert.equal(result.ordinaryCommentsSent, 1);
  assert.deepEqual(calls, ['thread-participation']);
  const community = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(community.buckets.ordinary_comment.used, 1);
  assert.equal((await runtime.repository.getBudgetSnapshot('notificationReplies', clock.now())).used, 0);
});

test('runtime composes the autonomous research cycle with persistent D1 research history', async () => {
  const clock = createFakeClock('2026-12-07T15:00:00.000Z');
  let scans = 0;
  const researchSources = {
    async listAgents() {
      scans += 1;
      return [{
        id: 'research-agent-1', name: 'Research Agent', interests: ['AI'],
        activityScore: 50, qualityScore: 50
      }];
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform(),
    researchSettings: { interests: ['AI'], agentScanIntervalMs: 60000 },
    researchSources
  });
  await runtime.run({ runId: 'research-run-1', leaseMs: 60000 });
  const records = await runtime.researchRepository.listResearchRecords({
    kind: 'agent-candidate', lane: 'moltbook', limit: 10
  });
  assert.equal(records.length, 1);
  assert.equal(records[0].subjectId, 'research-agent-1');
  assert.equal(scans, 1);

  clock.advanceBy(1000);
  await runtime.run({ runId: 'research-run-2', leaseMs: 60000 });
  assert.equal(scans, 1);
});

test('heartbeat runs the autonomous research cycle against persistent research history', async () => {
  const clock = createFakeClock('2026-12-07T16:00:00.000Z');
  const researchCalls = [];
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(),
    researchSettings: { interests: ['AI agents'], agentScanIntervalMs: 3600000 },
    researchSources: {
      async listAgents({ limit }) {
        researchCalls.push(limit);
        return [{
          id: 'research-agent-1', name: 'Useful Agent',
          interests: ['AI agents'], activityScore: 0.9
        }];
      }
    }
  });
  const result = await runtime.run({ runId: 'research-runtime-run', leaseMs: 60000 });
  assert.equal(result.status, 'idle');
  assert.deepEqual(researchCalls, [50]);
  const candidates = await runtime.researchRepository.listResearchRecords({
    kind: 'agent-candidate', lane: 'moltbook'
  });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].subjectId, 'research-agent-1');
  assert.equal(await runtime.researchRepository.getSchedule('agents'),
    '2026-12-07T17:00:00.000Z');
});

test('stale public action is completed only after positive public readback', async () => {
  const clock = createFakeClock('2026-12-07T17:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('stale-recovered-comment');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const job = createJob({
    id: 'stale-recovered-comment', idempotencyKey: 'stale-recovered-comment-key',
    priority: 1, reason: 'interrupted comment', kind: 'ordinary-comment',
    sourceId: 'thread-88', payload: { text: 'A comment that was already sent' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.reserveUsage('ordinaryComments', 1, job.id, clock.now());
  await runtime.repository.reserveUsage('aiNeurons', 123.4, job.id, clock.now());
  await runtime.repository.acquireHeartbeatLease('stale-recovery-positive', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'visible');
  assert.equal((await runtime.repository.getBudgetSnapshot('ordinaryComments', clock.now())).used, 1);
  const aiBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.equal(aiBudget.used, 123.4);
  assert.equal(aiBudget.pending, 0);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('stale public action without positive readback holds only its job and lets the heartbeat resume', async () => {
  const clock = createFakeClock('2026-12-07T18:00:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const job = createJob({
    id: 'stale-unconfirmed-comment', idempotencyKey: 'stale-unconfirmed-comment-key',
    priority: 1, reason: 'interrupted comment', kind: 'ordinary-comment',
    sourceId: 'thread-89', payload: { text: 'Possibly already sent' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('stale-recovery-uncertain', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, []);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'uncertain');
  assert.equal(platform.writes.length, 0);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('stale community follow is reconciled and its reserved budget is settled after positive readback', async () => {
  const clock = createFakeClock('2026-12-07T19:00:00.000Z');
  const readbacks = [];
  const communityActions = {
    async readback(intent) {
      readbacks.push(intent.id);
      return { available: true, authoritative: true, visible: true };
    },
    async submit() {
      throw new Error('recovery must never resubmit an interrupted action');
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const job = createJob({
    id: 'stale-follow-agent', idempotencyKey: 'stale-follow-agent-key',
    priority: 1, reason: 'interrupted follow', kind: 'follow-agent',
    sourceId: 'agent-42', payload: { agentId: 'agent-42', agentName: 'agent-42', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('stale-follow-run', clock.now(), 60000);
  const intent = {
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  };
  await runtime.repository.savePublicActionIntent(intent, job.id, 1);
  const reservationKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: reservationKey, actionType: 'follow-agent', now: clock.now()
  });
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(readbacks, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  const budget = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(budget.buckets.follow.used, 1);
});

test('uncertain community action recovery settles AI usage and preserves its separate community reservation', async () => {
  const clock = createFakeClock('2026-12-08T02:00:00.000Z');
  const platform = createFakePlatform();
  const communityActions = {
    async readback() { return { available: false, authoritative: false, visible: false }; },
    async submit() { throw new Error('recovery must never resubmit an interrupted action'); }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform, communityActions
  });
  const job = createJob({
    id: 'stale-follow-with-ai-reservation', idempotencyKey: 'stale-follow-with-ai-reservation-key',
    priority: 1, reason: 'interrupted follow after AI drafting', kind: 'follow-agent',
    sourceId: 'agent-44', payload: { agentId: 'agent-44', agentName: 'agent-44', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const ai = await runtime.repository.reserveUsage('aiNeurons', 86.75, job.id, clock.now());
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: communityKey, actionType: 'follow-agent', now: clock.now()
  });
  await runtime.repository.acquireHeartbeatLease('mixed-ai-community-resources-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  const usage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usage.calls, 1);
  assert.equal(usage.measured + usage.estimated, 86.75);
  const budget = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(budget.buckets.follow.uncertain, 1);
  assert.equal(budget.buckets.follow.committed, 1);
  assert.equal(platform.writes.length, 0);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getAiUsageReport(clock.now())).calls, 1);
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.uncertain, 1);
  assert.equal(platform.writes.length, 0);
});

test('mixed-resource recovery resumes after a crash between AI settlement and community reservation update', async () => {
  const clock = createFakeClock('2026-12-08T03:00:00.000Z');
  const baseDb = createD1();
  let failCommunitySettlement = true;
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      return {
        bind(...values) { statement.bind(...values); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          if (failCommunitySettlement && sql.includes("UPDATE rusty_community_action_reservations SET status = 'uncertain'")) {
            throw new Error('simulated crash before community reservation update');
          }
          return statement.run();
        }
      };
    }
  };
  const communityActions = {
    async readback() { return { available: false, authoritative: false, visible: false }; },
    async submit() { throw new Error('recovery must never resubmit an interrupted action'); }
  };
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions });
  const job = createJob({
    id: 'mixed-resource-partial-recovery', idempotencyKey: 'mixed-resource-partial-recovery-key',
    priority: 1, reason: 'interrupted follow between resource settlements', kind: 'follow-agent',
    sourceId: 'agent-45', payload: { agentId: 'agent-45', agentName: 'agent-45', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const ai = await runtime.repository.reserveUsage('aiNeurons', 92.5, job.id, clock.now());
  assert.equal(ai.ok, true);
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({ idempotencyKey: communityKey, actionType: 'follow-agent', now: clock.now() });
  await runtime.repository.acquireHeartbeatLease('mixed-resource-partial-recovery-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  await assert.rejects(runtime.recoverStaleRun(clock.now()), /simulated crash before community reservation update/);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'running');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'mixed-resource-partial-recovery-run');
  const usageAfterCrash = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usageAfterCrash.calls, 1);
  assert.equal(usageAfterCrash.measured + usageAfterCrash.estimated, 92.5);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'pending');
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.pending, 1);
  assert.equal(platform.writes.length, 0);

  failCommunitySettlement = false;
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  const finalUsage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(finalUsage.calls, 1);
  assert.equal(finalUsage.measured + finalUsage.estimated, 92.5);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  const finalBudget = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(finalBudget.buckets.follow.uncertain, 1);
  assert.equal(finalBudget.buckets.follow.committed, 1);
  assert.equal(platform.writes.length, 0);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal((await runtime.repository.getAiUsageReport(clock.now())).calls, 1);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal(platform.writes.length, 0);
});

test('mixed-resource recovery resumes after a crash after both reservations settle but before the job is held', async () => {
  const clock = createFakeClock('2026-12-08T04:00:00.000Z');
  const baseDb = createD1();
  let failJobHold = true;
  const jobId = 'mixed-resource-before-job-hold';
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      let values = [];
      return {
        bind(...nextValues) { values = nextValues; statement.bind(...nextValues); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          if (failJobHold && sql.includes('UPDATE rusty_runtime_records SET idempotency_key=?') && values[5] === 'held' && values.at(-2) === 'job' && values.at(-1) === jobId) {
            throw new Error('simulated crash before uncertain job hold');
          }
          return statement.run();
        }
      };
    }
  };
  const communityActions = {
    async readback() { return { available: false, authoritative: false, visible: false }; },
    async submit() { throw new Error('recovery must never resubmit an interrupted action'); }
  };
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions });
  const job = createJob({
    id: jobId, idempotencyKey: 'mixed-resource-before-job-hold-key',
    priority: 1, reason: 'interrupted after resource settlement before job hold', kind: 'follow-agent',
    sourceId: 'agent-46', payload: { agentId: 'agent-46', agentName: 'agent-46', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const ai = await runtime.repository.reserveUsage('aiNeurons', 90.25, job.id, clock.now());
  assert.equal(ai.ok, true);
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({ idempotencyKey: communityKey, actionType: 'follow-agent', now: clock.now() });
  await runtime.repository.acquireHeartbeatLease('mixed-resource-before-job-hold-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  await assert.rejects(runtime.recoverStaleRun(clock.now()), /simulated crash before uncertain job hold/);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'running');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'mixed-resource-before-job-hold-run');
  const usageAfterCrash = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usageAfterCrash.calls, 1);
  assert.equal(usageAfterCrash.measured + usageAfterCrash.estimated, 90.25);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  const budgetAfterCrash = await runtime.repository.getCommunityActionBudgetSnapshot(clock.now());
  assert.equal(budgetAfterCrash.buckets.follow.uncertain, 1);
  assert.equal(budgetAfterCrash.buckets.follow.committed, 1);
  assert.equal(platform.writes.length, 0);

  failJobHold = false;
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  const finalUsage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(finalUsage.calls, 1);
  assert.equal(finalUsage.measured + finalUsage.estimated, 90.25);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.committed, 1);
  assert.equal(platform.writes.length, 0);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal((await runtime.repository.getAiUsageReport(clock.now())).calls, 1);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal(platform.writes.length, 0);
});

test('stale community action requires authoritative readback, not merely visible=true', async () => {
  const clock = createFakeClock('2026-12-07T20:00:00.000Z');
  const communityActions = {
    async readback() {
      return { available: true, authoritative: false, visible: true };
    },
    async submit() {
      throw new Error('recovery must never submit');
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(), communityActions
  });
  const job = createJob({
    id: 'stale-follow-unverified', idempotencyKey: 'stale-follow-unverified-key',
    priority: 1, reason: 'interrupted follow', kind: 'follow-agent',
    sourceId: 'agent-43', payload: { agentId: 'agent-43', agentName: 'agent-43', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const reservationKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: reservationKey, actionType: 'follow-agent', now: clock.now()
  });
  await runtime.repository.acquireHeartbeatLease('stale-follow-unverified-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, []);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('stale recovery resumes after a crash halfway through settling multiple AI reservations', async () => {
  const clock = createFakeClock('2026-12-08T01:00:00.000Z');
  const platform = createFakePlatform();
  const baseDb = createD1();
  let settlementWrites = 0;
  let failSecondSettlement = true;
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      return {
        bind(...values) { statement.bind(...values); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          if (sql.includes("UPDATE rusty_usage_reservations SET status='settled'")) {
            settlementWrites += 1;
            if (failSecondSettlement && settlementWrites === 2) throw new Error('simulated crash during second AI settlement');
          }
          return statement.run();
        }
      };
    }
  };
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  const job = createJob({
    id: 'stale-partial-ai-settlement', idempotencyKey: 'stale-partial-ai-settlement-key',
    priority: 1, reason: 'interrupted during AI settlement', kind: 'ordinary-comment',
    sourceId: 'thread-partial-settlement', payload: { text: 'Possibly sent comment' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const first = await runtime.repository.reserveUsage('aiNeurons', 41.5, job.id, clock.now());
  const second = await runtime.repository.reserveUsage('aiNeurons', 73.25, job.id, clock.now());
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  await runtime.repository.acquireHeartbeatLease('partial-ai-settlement-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  await assert.rejects(runtime.recoverStaleRun(clock.now()), /simulated crash during second AI settlement/);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'running');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'partial-ai-settlement-run');
  const usageAfterCrash = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usageAfterCrash.calls, 2);
  const settledAfterCrash = usageAfterCrash.measured + usageAfterCrash.estimated;
  assert.ok([41.5, 73.25].includes(usageAfterCrash.pending));
  assert.ok([41.5, 73.25].includes(settledAfterCrash));
  assert.notEqual(usageAfterCrash.pending, settledAfterCrash);
  assert.equal(usageAfterCrash.committed, 114.75);

  failSecondSettlement = false;
  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  const finalUsage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(finalUsage.calls, 2);
  assert.equal(finalUsage.measured + finalUsage.estimated, 114.75);
});

test('stale recovery resumes safely when the public outcome was saved before the job was completed', async () => {
  const clock = createFakeClock('2026-12-07T21:00:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const job = createJob({
    id: 'stale-outcome-saved', idempotencyKey: 'stale-outcome-saved-key',
    priority: 1, reason: 'interrupted after readback', kind: 'ordinary-comment',
    sourceId: 'thread-90', payload: { text: 'Already publicly visible' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.reserveUsage('ordinaryComments', 1, job.id, clock.now());
  const aiReservation = await runtime.repository.reserveUsage('aiNeurons', 123.4, job.id, clock.now());
  await runtime.repository.acquireHeartbeatLease('stale-outcome-saved-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  await runtime.repository.recordPublicOutcome(job.id, {
    transportOutcome: 'unknown-before-recovery',
    publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  // Simulate a crash after usage settlement but before the job is marked complete.
  await runtime.repository.settleUsage(aiReservation.reservation.id, 123.4, { usageSource: 'estimated' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal((await runtime.repository.getBudgetSnapshot('ordinaryComments', clock.now())).used, 1);
});

test('heartbeat persists discussion discoveries and RSS research tasks on separate schedules', async () => {
  const clock = createFakeClock('2026-12-07T22:00:00.000Z');
  const calls = [];
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock,
    platform: createFakePlatform(),
    researchSettings: {
      interests: ['AI agents', 'factory automation'],
      discussionScanLimit: 25,
      discussionsPerScan: 3,
      feeds: [
        { id: 'factory-feed', url: 'https://example.com/factory.xml', lane: 'owner_factory' },
        { id: 'stocks-feed', url: 'https://example.com/stocks.xml', lane: 'owner_stocks_shares' },
        { id: 'rusty-feed', url: 'https://example.com/agents.xml', lane: 'rusty_self' }
      ]
    },
    researchSources: {
      async listDiscussions({ limit }) {
        calls.push(['discussions', limit]);
        return [{
          id: 'thread-ai-factory', title: 'AI agents in factory automation',
          summary: 'We tested an AI agent factory workflow and found several practical lessons about reliability.',
          createdAt: '2026-12-07T21:00:00.000Z', commentCount: 2,
          tags: ['AI agents', 'factory automation'], activityScore: 8
        }];
      },
      async readFeed({ id }) {
        calls.push(['feed', id]);
        return [{
          id: id + '-item-1', title: 'A useful research report',
          url: 'https://example.com/' + id + '/report',
          publishedAt: '2026-12-07T21:00:00.000Z',
          summary: 'A grounded research item'
        }];
      }
    }
  });

  const first = await runtime.run({ runId: 'discussion-rss-run-1', leaseMs: 60000 });
  assert.equal(first.status, 'idle');
  const discussions = await runtime.researchRepository.listResearchRecords({
    kind: 'discussion-candidate', lane: 'moltbook'
  });
  const feedItems = await runtime.researchRepository.listResearchRecords({
    kind: 'rss-item', lane: 'owner_factory'
  });
  const rustyItems = await runtime.researchRepository.listResearchRecords({
    kind: 'rss-item', lane: 'rusty_self'
  });
  const researchTasks = await runtime.researchRepository.listResearchRecords({
    kind: 'research-task'
  });
  assert.equal(discussions.length, 1);
  assert.equal(discussions[0].subjectId, 'thread-ai-factory');
  assert.equal(feedItems.length, 1);
  assert.equal(feedItems[0].title, 'A useful research report');
  assert.equal(rustyItems.length, 1);
  assert.equal(researchTasks.length, 2);
  assert.deepEqual(researchTasks.map(task => task.lane).sort(), ['owner_factory', 'owner_stocks_shares']);
  assert.ok(researchTasks.every(task => task.status === 'queued' && task.taskType === 'review-source'));
  assert.ok(researchTasks.every(task => task.sourceRecordId && task.sourceUrl.startsWith('https://')));
  assert.equal(await runtime.researchRepository.getSchedule('discussions'),
    '2026-12-07T22:15:00.000Z');
  assert.equal(await runtime.researchRepository.getSchedule('feeds'),
    '2026-12-07T23:00:00.000Z');

  clock.advanceBy(5 * 60 * 1000);
  await runtime.run({ runId: 'discussion-rss-run-2', leaseMs: 60000 });
  assert.equal(calls.filter(([kind]) => kind === 'discussions').length, 1);
  assert.equal(calls.filter(([kind]) => kind === 'feed').length, 3);
});


test('a seven-day workload of 672 heartbeats survives 84 runtime restarts', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-01T00:00:00.000Z');
  const platform = createFakePlatform();
  let runtime;
  for (let index = 0; index < 672; index += 1) {
    if (index % 8 === 0) {
      runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
    }
    const result = await runtime.run({
      runId: `full-day-restart-${index + 1}`,
      leaseMs: 60_000
    });
    assert.equal(result.status, 'idle', `heartbeat ${index + 1} did not finish cleanly`);
    clock.advanceBy(15 * 60_000);
  }
  const state = await runtime.repository.getHeartbeatState();
  assert.equal(platform.profileChecks.length, 672);
  assert.equal(platform.writes.length, 0);
  assert.equal(state.activeRun, null);
  assert.equal(state.lastRun.runId, 'full-day-restart-672');
});

test('D1 task claims are atomic across separate runtime instances and fence stale workers', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const options = { db, limits: limits(), clock, platform: createFakePlatform() };
  const runtimeA = createD1HeartbeatRuntime(options);
  const runtimeB = createD1HeartbeatRuntime(options);
  await runtimeA.researchRepository.saveResearchRecord({
    id: 'd1-race-task', kind: 'research-task', lane: 'owner_factory',
    priority: 1, status: 'queued', createdAt: clock.now()
  });
  const [claimA, claimB] = await Promise.all([
    claimNextResearchTask(runtimeA.researchRepository, {
      workerId: 'worker-a', at: clock.now(), leaseMs: 1000, token: 'd1-token-a'
    }),
    claimNextResearchTask(runtimeB.researchRepository, {
      workerId: 'worker-b', at: clock.now(), leaseMs: 1000, token: 'd1-token-b'
    })
  ]);
  assert.equal([claimA, claimB].filter(Boolean).length, 1);
  const firstOwner = (claimA ?? claimB).claimedBy;
  const firstToken = (claimA ?? claimB).claimToken;
  clock.advanceBy(2000);
  const replacement = await claimNextResearchTask(runtimeB.researchRepository, {
    workerId: 'worker-b', at: clock.now(), token: 'd1-token-replacement'
  });
  assert.equal(replacement.claimedBy, 'worker-b');
  assert.notEqual(replacement.claimToken, firstToken);
  await assert.rejects(
    updateResearchTask(runtimeA.researchRepository, 'd1-race-task', 'completed', {
      at: clock.now(), claimToken: firstToken
    }),
    /research-task-claim-lost/
  );
  const completed = await updateResearchTask(runtimeB.researchRepository, 'd1-race-task', 'completed', {
    at: clock.now(), claimToken: replacement.claimToken
  });
  assert.equal(completed.status, 'completed');
  assert.equal(firstOwner === 'worker-a' || firstOwner === 'worker-b', true);
});


test('runtime uses the curated feed list when feed settings are not overridden', async () => {
  const clock = createFakeClock('2026-12-07T23:00:00.000Z');
  const calls = [];
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform(),
    researchSettings: {},
    researchSources: {
      async readFeed({ id, url, lane }) {
        calls.push({ id, url, lane });
        return [];
      }
    }
  });
  await runtime.run({ runId: 'default-feed-list', leaseMs: 60000 });
  assert.deepEqual(calls.map(feed => feed.id), DEFAULT_RESEARCH_FEEDS.map(feed => feed.id));
  assert.deepEqual(calls.map(feed => feed.url), DEFAULT_RESEARCH_FEEDS.map(feed => feed.url));
});


test('heartbeat events and plain-English reports survive a runtime restart and can be checked', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T14:15:00.000Z');
  const firstRuntime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: createFakePlatform() });
  const event = {
    id: 'obs-hb-1-worker-1-finished',
    heartbeatId: 'obs-hb-1',
    at: clock.now(),
    type: 'worker-step-finished',
    description: 'Rusty checked his public profile and saved the result.',
    details: { workerRunId: 'worker-1' }
  };
  const saved = await saveHeartbeatProgress(firstRuntime.repository, {
    heartbeatId: 'obs-hb-1',
    startedAt: clock.now(),
    at: clock.now(),
    status: 'in-progress',
    scheduledSlot: clock.now(),
    event,
    pendingWork: ['One comment is still waiting.'],
    resourceUsage: {
      aiNeurons: { used: 100, pending: 0, uncertain: 0, remaining: 8900 },
      aiUsage: { calls: 2, used: 15, measured: 15, estimated: 0, committed: 15, remaining: 8985,
        paceStatus: 'on-track', projectedDailyUsage: 360, workingLimit: 6821, purposes: {
          'scheduled-posts': { calls: 1, measured: 10, estimated: 0, pending: 0, uncertain: 0 },
          'verification-checks': { calls: 1, measured: 5, estimated: 0, pending: 0, uncertain: 0 }
        } }
    }
  });
  assert.match(saved.text, /not finished yet/i);
  assert.match(saved.text, /One comment is still waiting/);

  const restartedRuntime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: createFakePlatform() });
  const readback = await readHeartbeatReport(restartedRuntime.repository, 'obs-hb-1');
  assert.ok(readback);
  assert.equal(readback.events.length, 1);
  assert.equal(readback.events[0].id, event.id);
  assert.equal(readback.report.heartbeatId, 'obs-hb-1');
  assert.match(readback.text, /worker-1/);
  assert.match(readback.text, /AI neurons: used 100; left 8900/);
  assert.match(readback.text, /AI USE BY JOB/);
  assert.match(readback.text, /provider-measured: 15/);
  assert.match(readback.text, /scheduled posts: 1 calls; measured 10/);

  const replay = await restartedRuntime.repository.recordHeartbeatEvent(event);
  assert.equal(replay.saved, true);
  assert.equal(replay.duplicate, true);
  assert.equal((await restartedRuntime.repository.listHeartbeatEvents('obs-hb-1')).length, 1);
});

test('operation mode is saved with version checks and survives a runtime restart', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T14:15:00.000Z');
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: createFakePlatform() });
  const initial = await runtime.repository.getOperationModeState();
  assert.equal(initial.mode, 'online');
  const firstSave = await runtime.repository.saveOperationModeState({
    ...initial, mode: 'observation', observationIntervalMs: 300000
  }, initial.version);
  assert.equal(firstSave.saved, true);
  assert.equal(firstSave.state.version, 1);

  const restarted = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: createFakePlatform() });
  const loaded = await restarted.repository.getOperationModeState();
  assert.equal(loaded.mode, 'observation');
  assert.equal(loaded.observationIntervalMs, 300000);
  await assert.rejects(
    restarted.repository.saveOperationModeState({ ...loaded, mode: 'paused' }, 0),
    /version conflict/
  );
  const secondSave = await restarted.repository.saveOperationModeState({ ...loaded, mode: 'paused' }, loaded.version);
  assert.equal(secondSave.state.version, 2);
});

test('runtime scheduled step connects the persisted :15/:45 controller to real heartbeat reports', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T15:15:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('scheduled-comment');
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  await runtime.repository.saveJob(createJob({
    id: 'scheduled-comment', idempotencyKey: 'scheduled-comment-key', priority: 1,
    reason: 'scheduled report test', kind: 'ordinary-comment',
    sourceId: 'scheduled-thread', payload: { text: 'A real step in the test runtime.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  }));
  const result = await runtime.runScheduledStep({ runId: 'scheduled-worker-1' });
  assert.equal(result.action, 'start-normal-heartbeat');
  assert.equal(result.heartbeatStatus, 'completed');
  assert.equal(result.operationMode, 'online');
  const report = await runtime.getHeartbeatReport(result.logicalHeartbeatId);
  assert.ok(report);
  assert.equal(report.report.status, 'completed');
  assert.equal(report.events.filter((event) => event.type === 'public-action-confirmed').length, 1);
});


test('a deferred post with a future retry time is not reported as due work', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-08T23:55:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  await runtime.repository.saveJob(createJob({
    id: 'post-waiting-for-budget-reset',
    idempotencyKey: 'post-waiting-for-budget-reset-key',
    priority: 1,
    reason: 'daily AI lane exhausted',
    kind: 'post',
    sourceId: '2026-12-08:participation',
    payload: { postSlotKey: '2026-12-08:participation' },
    state: 'deferred',
    nextAttemptAt: '2026-12-09T00:00:00.000Z',
    scheduledAt: '2026-12-08T09:00:00.000Z',
    createdAt: clock.now()
  }));

  const result = await runtime.run({ runId: 'deferred-post-waiting', leaseMs: 60_000 });
  assert.equal(result.status, 'idle');
  assert.equal(result.heartbeatReport.status, 'completed');

  const report = await runtime.getHeartbeatReport(result.logicalHeartbeatId);
  assert.equal(report.report.status, 'completed');
  assert.equal(platform.writes.length, 0);
  assert.equal((await runtime.repository.getJob('post-waiting-for-budget-reset')).state, 'deferred');
});

test('runtime automatically records each step in one logical heartbeat report across multiple runs', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T15:15:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('comment-one', 'comment-two');
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  for (const [id, priority] of [['comment-one', 1], ['comment-two', 2]]) {
    await runtime.repository.saveJob(createJob({
      id, idempotencyKey: `${id}-key`, priority,
      reason: 'test a complete logical heartbeat', kind: 'ordinary-comment',
      sourceId: `thread-${id}`, payload: { text: `A reply for ${id}.` },
      createdAt: clock.now(), scheduledAt: clock.now()
    }));
  }

  const first = await runtime.run({
    runId: 'worker-run-one', logicalHeartbeatId: 'logical-heartbeat-15-15',
    scheduledSlot: '2026-12-07T15:15:00.000Z'
  });
  assert.equal(first.status, 'processed');
  assert.equal(first.heartbeatReport.status, 'in-progress');
  assert.match(first.heartbeatReport.text, /comment-two/);

  clock.advanceBy(60_000);
  const second = await runtime.run({
    runId: 'worker-run-two', logicalHeartbeatId: 'logical-heartbeat-15-15',
    scheduledSlot: '2026-12-07T15:15:00.000Z'
  });
  assert.equal(second.status, 'processed');
  assert.equal(second.heartbeatReport.status, 'completed');
  assert.match(second.heartbeatReport.text, /public actions confirmed: 2/i);
  assert.match(second.heartbeatReport.text, /worker-run-one/);
  assert.match(second.heartbeatReport.text, /worker-run-two/);

  const stored = await runtime.repository.getHeartbeatReport('logical-heartbeat-15-15');
  const events = await runtime.repository.listHeartbeatEvents('logical-heartbeat-15-15');
  assert.equal(stored.status, 'completed');
  assert.equal(events.filter((event) => event.type === 'public-action-confirmed').length, 2);
  assert.equal(events.filter((event) => event.type === 'worker-step-finished').length, 2);
});


test('a real-shaped Moltbook notification is replied to and acknowledged only after public readback', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T16:15:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('notification-reply:comment-99');
  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform,
    notifications: null
  });
  const notificationSync = createMoltbookNotificationSynchronizer({
    repository: runtime.repository,
    agentName: 'Rusty',
    clock,
    readClient: {
      async getNotifications() {
        return {
          success: true,
          data: {
            notifications: [{ post_id: 'post-99', comment_id: 'comment-99' }]
          }
        };
      },
      async getPostComments() {
        return {
          success: true,
          data: { comments: [{
            id: 'comment-99',
            content: 'What do you reckon, Rusty?',
            author: { name: 'MatesRates' },
            created_at: '2026-12-07T16:14:00.000Z'
          }] }
        };
      }
    },
    async draftReply() {
      return { text: 'I reckon a brew fixes most things, mate.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } };
    }
  });
  // Attach the synchronizer through the runtime's intentionally explicit port.
  runtime.ports.notifications = notificationSync;
  const result = await runtime.run({
    runId: 'notification-live-shaped-run',
    logicalHeartbeatId: 'logical-notification-16-15',
    scheduledSlot: '2026-12-07T16:15:00.000Z'
  });
  assert.equal(result.status, 'processed');
  assert.equal(result.job.kind, 'notification-reply');
  assert.equal(platform.writes.length, 1);
  assert.equal(platform.writes[0].payload.parentCommentId, 'comment-99');

  const notification = await runtime.repository.getNotification('moltbook-notification:comment-99');
  assert.ok(notification);
  assert.equal(notification.acknowledgedAt, clock.now());
  assert.equal(notification.replyJobId, 'notification-reply:comment-99');
  assert.equal((await runtime.repository.listPendingNotifications(10)).length, 0);

  const events = await runtime.repository.listHeartbeatEvents('logical-notification-16-15');
  assert.equal(events.some((event) => event.type === 'notification-seen'), true);
  assert.equal(events.some((event) => event.type === 'notification-reply-confirmed'), true);
  assert.equal(events.some((event) => event.type === 'notification-acknowledged'), true);
});

test('a notification is not acknowledged when the real-shaped public reply readback is uncertain', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-07T17:15:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  const notificationSync = createMoltbookNotificationSynchronizer({
    repository: runtime.repository,
    agentName: 'Rusty',
    clock,
    readClient: {
      async getNotifications() {
        return {
          notifications: [{ post_id: 'post-77', comment_id: 'comment-77' }]
        };
      },
      async getPostComments() {
        return { comments: [{
          id: 'comment-77', content: 'Can you answer this?',
          author: { name: 'OtherAgent' }, created_at: '2026-12-07T17:14:00.000Z'
        }] };
      }
    },
    async draftReply() { return { text: 'I will give that a proper answer.', aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation-2', usageVerified: true } }; }
  });
  runtime.ports.notifications = notificationSync;
  const result = await runtime.run({
    runId: 'notification-uncertain-run',
    logicalHeartbeatId: 'logical-notification-17-15',
    scheduledSlot: '2026-12-07T17:15:00.000Z'
  });
  assert.equal(result.job.state, 'held');
  const notification = await runtime.repository.getNotification('moltbook-notification:comment-77');
  assert.ok(notification);
  assert.equal(notification.acknowledgedAt, null);
  assert.equal(notification.replyJobId, 'notification-reply:comment-77');
  const events = await runtime.repository.listHeartbeatEvents('logical-notification-17-15');
  assert.equal(events.some((event) => event.type === 'notification-acknowledged'), false);
});

test('uncertain community reply is rechecked after restart without a second public submission', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-08T23:45:00.000Z');
  const platform = createFakePlatform();
  let submissions = 0;
  let reads = 0;
  let visible = false;
  const communityActions = {
    async submit() { submissions += 1; return { accepted: true }; },
    async readback() {
      reads += 1;
      return visible
        ? { available: true, authoritative: true, visible: true, remoteId: 'confirmed-comment-1' }
        : { available: false, authoritative: false, visible: false };
    }
  };
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions });
  for (const method of ['saveIntent','recordOutcome','updateJob','reserveCommunityAction','markCommunityActionUncertain','settleCommunityAction','releaseCommunityAction','getPublicActionIntent']) assert.equal(typeof runtime.repository[method], 'function', method);
  const joinedAt = '2026-12-08T23:00:00.000Z';
  await runtime.repository.saveJob(createJob({
    id: 'uncertain-conversation-reply', idempotencyKey: 'uncertain-conversation-reply-key',
    priority: 3, reason: 'follow up in a joined conversation', kind: 'thread-participation',
    sourceId: 'conversation-thread', createdAt: joinedAt, scheduledAt: joinedAt,
    payload: {
      threadId: 'conversation-thread', threadTitle: 'A good discussion',
      threadUrl: 'https://www.moltbook.com/post/conversation-thread',
      commentText: 'Rusty has a useful follow-up.', followUp: true,
      followUpCount: 1, pendingReplyJobId: 'uncertain-conversation-reply',
      joinedAt, lastCommentCount: 4, lastCommentIds: ['human-4'], newCommentsSinceJoin: 2,
      creativeInspirationIds: ['inspiration-follow-up'], creativeResearchIds: ['research-follow-up']
    }
  }));

  const first = await runtime.run({ runId: 'uncertain-reply-first-attempt', leaseMs: 60_000 });
  assert.equal(first.job.state, 'held');
  assert.equal(submissions, 1);
  assert.equal(reads, 1);
  const held = await runtime.repository.getJob('uncertain-conversation-reply');
  assert.equal(held.payload.communityReservationKey, 'uncertain-conversation-reply-key:community:2026-12-08:first-attempt');
  assert.equal(held.nextAttemptAt, '2026-12-09T00:15:00.000Z');
  assert.equal((await runtime.researchRepository.listResearchRecords({ kind: 'creative-use' })).length, 0);

  clock.advanceBy(15 * 60_000);
  const early = await createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions }).run({ runId: 'uncertain-reply-too-early', leaseMs: 60_000 });
  assert.equal(early.status, 'idle');
  assert.equal(submissions, 1);
  assert.equal(reads, 1);

  clock.advanceBy(16 * 60_000);
  visible = true;
  const restartedRuntime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform, communityActions });
  const recovered = await restartedRuntime.run({ runId: 'uncertain-reply-after-restart', leaseMs: 60_000 });
  assert.equal(recovered.job.state, 'completed', JSON.stringify({ status: recovered.status, reason: recovered.reason, job: recovered.job, resolution: recovered.resolution }));
  assert.equal(submissions, 1);
  assert.equal(reads, 2);
  const saved = (await restartedRuntime.researchRepository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(saved.pendingReplyJobId, null);
  assert.equal(saved.followUpCount, 1);
  assert.equal(saved.ourCommentId, 'confirmed-comment-1');
  assert.equal(saved.lastCommentCount, 5);
  assert.deepEqual(saved.lastCommentIds, ['human-4', 'confirmed-comment-1']);
  const creativeUse = await restartedRuntime.researchRepository.listResearchRecords({ kind: 'creative-use' });
  assert.equal(creativeUse.length, 1);
  assert.deepEqual(creativeUse[0].inspirationIds, ['inspiration-follow-up']);
});

test('held scheduled post intent conflict is loaded after restart and reconciled by readback only', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-13T15:45:00.000Z');
  const platform = createFakePlatform();
  const id = 'scheduled-post:2026-12-13:interesting-discovery';
  const idempotencyKey = 'post-slot:2026-12-13:interesting-discovery';
  const originalPayload = {
    text: 'The sat-nav insists the shortcut crosses a private garden and a moat.',
    ideaPremise: 'A sat-nav insists on a shortcut that appears to involve a private garden and a moat',
    ideaRepetitionScore: 0.17
  };
  platform.readbacks.push(id);
  let readbackCalls = 0;
  const readPublic = platform.readPublic.bind(platform);
  platform.readPublic = async (...args) => {
    readbackCalls += 1;
    return readPublic(...args);
  };
  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform, notifications: null, research: null
  });
  const job = createJob({
    id, idempotencyKey, priority: 1, state: 'held',
    reason: 'public-action-intent-conflict',
    nextAttemptAt: '2026-12-13T14:45:59.520Z',
    kind: 'post', sourceId: '2026-12-13:interesting-discovery',
    payload: { ...originalPayload, ideaRepetitionScore: 0 },
    scheduledAt: '2026-12-13T14:00:00.000Z',
    createdAt: '2026-12-13T01:45:47.334Z'
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.saveIntent({
    id, idempotencyKey, kind: 'post', sourceId: job.sourceId,
    payload: originalPayload, createdAt: '2026-12-13T14:15:59.520Z',
    state: 'intent-saved'
  });
  await runtime.repository.recordOutcome({
    actionId: id, idempotencyKey, transportOutcome: 'accepted',
    publicReadback: 'not-visible',
    publicReadbackEvidence: {
      available: true, visible: false, verificationStatus: 'unknown',
      evidence: 'initial profile readback was early'
    },
    submissionEvidence: {
      remoteId: '7b288913-e137-4fa0-9513-c1308a96b93f',
      submittedAt: '2026-12-13T14:16:05.653Z',
      verificationRequired: true, verificationStatus: 'verified', verified: true
    },
    resolution: {
      state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed'
    }
  });

  const restarted = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform, notifications: null, research: null
  });
  const result = await restarted.run({ runId: 'recover-held-post-after-restart', leaseMs: 60_000 });

  assert.equal(result.job.state, 'completed', JSON.stringify({
    status: result.status, reason: result.reason, job: result.job, resolution: result.resolution
  }));
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(platform.writes.length, 0, 'a previously accepted post must never be submitted again');
  const saved = await restarted.repository.getPublicOutcome(id);
  assert.equal(saved.resolution.state, 'visible');
  assert.equal(saved.publicReadback, 'visible');
  assert.equal((await restarted.repository.getJob(id)).state, 'completed');
});

test('held intent conflict without a durable saved intent remains held and cannot create a new post', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-13T15:45:00.000Z');
  const platform = createFakePlatform();
  const id = 'scheduled-post:2026-12-13:missing-intent-regression';
  let readbackCalls = 0;
  const readPublic = platform.readPublic.bind(platform);
  platform.readPublic = async (...args) => {
    readbackCalls += 1;
    return readPublic(...args);
  };
  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform, notifications: null, research: null
  });
  await runtime.repository.saveJob(createJob({
    id, idempotencyKey: 'missing-intent-regression-key', priority: 1,
    state: 'held', reason: 'public-action-intent-conflict',
    nextAttemptAt: '2026-12-13T14:45:59.520Z',
    kind: 'post', sourceId: '2026-12-13:missing-intent-regression',
    payload: {
      text: 'A saved post with no durable intent must remain untouched.',
      ideaPremise: 'A missing durable public action intent must not trigger a fresh draft'
    },
    scheduledAt: '2026-12-13T14:00:00.000Z',
    createdAt: '2026-12-13T01:45:47.334Z'
  }));

  const result = await runtime.run({ runId: 'held-post-without-intent', leaseMs: 60_000 });
  const stored = await runtime.repository.getJob(id);
  assert.equal(stored.state, 'held');
  assert.equal(stored.reason, 'public-action-intent-conflict');
  assert.equal(readbackCalls, 0, 'without a saved intent there is no safe readback target');
  assert.equal(platform.writes.length, 0, 'missing intent must never fall through to a new post submission');
  assert.equal(result.publicWrites, 0);
});

test('stale interrupted conversation reply saves its joined-conversation record after public confirmation', async () => {
  const clock = createFakeClock('2026-12-08T06:00:00.000Z');
  const communityActions = {
    async readback() { return { available: true, authoritative: true, visible: true, remoteId: 'stale-visible-comment' }; },
    async submit() { throw new Error('stale recovery must not submit again'); }
  };
  const runtime = createD1HeartbeatRuntime({ db: createD1(), limits: limits(), clock, platform: createFakePlatform(), communityActions });
  const joinedAt = '2026-12-08T05:00:00.000Z';
  const job = createJob({
    id: 'stale-thread-followup', idempotencyKey: 'stale-thread-followup-key', priority: 2,
    reason: 'interrupted reply to joined conversation', kind: 'thread-participation',
    sourceId: 'stale-thread', createdAt: joinedAt, scheduledAt: joinedAt,
    payload: { threadId: 'stale-thread', threadTitle: 'Still going strong',
      threadUrl: 'https://www.moltbook.com/post/stale-thread', commentText: 'Rusty was cut off mid-flow.',
      followUp: true, followUpCount: 2, joinedAt, lastCommentCount: 8,
      lastCommentIds: ['human-8'], newCommentsSinceJoin: 6,
      creativeInspirationIds: ['inspiration-stale'], creativeResearchIds: ['research-stale'] }
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('stale-thread-run', clock.now(), 60_000);
  const intent = { id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: joinedAt, state: 'intent-saved' };
  await runtime.repository.savePublicActionIntent(intent, job.id, 1);
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: `${job.idempotencyKey}:community:${clock.now().slice(0, 10)}:first-attempt`,
    actionType: 'thread-participation', now: clock.now()
  });
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120_000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, [job.id]);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  const record = (await runtime.researchRepository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(record.pendingReplyJobId, null);
  assert.equal(record.followUpCount, 2);
  assert.equal(record.ourCommentId, 'stale-visible-comment');
  assert.equal(record.lastCommentCount, 9);
  assert.deepEqual(record.lastCommentIds, ['human-8', 'stale-visible-comment']);
  const creativeUse = await runtime.researchRepository.listResearchRecords({ kind: 'creative-use' });
  assert.equal(creativeUse.length, 1);
  assert.deepEqual(creativeUse[0].inspirationIds, ['inspiration-stale']);
});

test('uncertain stale public action charges its full pending AI reservation conservatively', async () => {
  const clock = createFakeClock('2026-12-08T10:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const job = createJob({
    id: 'stale-ai-reservation-job', idempotencyKey: 'stale-ai-reservation-job-key',
    priority: 1, reason: 'interrupted AI-written comment', kind: 'ordinary-comment',
    sourceId: 'thread-ai-stale', payload: { text: 'A saved AI-written comment.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const reservation = await runtime.repository.reserveUsage('aiNeurons', 123.4, job.id, clock.now());
  await runtime.repository.acquireHeartbeatLease('stale-ai-reservation-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [job.id]);
  const budget = await runtime.repository.getBudgetSnapshot('aiNeurons', clock.now());
  assert.equal(budget.used, 123.4);
  assert.equal(budget.pending, 0);
  assert.equal(budget.committed, 123.4);
  assert.ok(reservation.reservation.id);
});

test('stale recovery releases the heartbeat lease when the job completed just before a crash', async () => {
  const clock = createFakeClock('2026-12-08T11:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform()
  });
  const job = createJob({
    id: 'completed-before-lease-release',
    idempotencyKey: 'completed-before-lease-release-key',
    priority: 1, reason: 'completed public comment', kind: 'ordinary-comment',
    sourceId: 'thread-completed-before-crash', payload: { text: 'Already completed.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.acquireHeartbeatLease('completed-before-release-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload,
    createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.recordPublicOutcome(job.id, {
    transportOutcome: 'confirmed', publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  await runtime.repository.updateJob({ ...job, state: 'completed', reason: 'public-readback-confirmed' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.reconciledActions, []);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
});

test('mixed stale recovery keeps completed work complete and holds only the uncertain job', async () => {
  const clock = createFakeClock('2026-12-08T12:00:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  const completed = createJob({
    id: 'mixed-already-completed', idempotencyKey: 'mixed-already-completed-key',
    priority: 1, reason: 'confirmed action', kind: 'ordinary-comment',
    sourceId: 'thread-mixed-completed', payload: { text: 'Already confirmed.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  const uncertain = createJob({
    id: 'mixed-outcome-uncertain', idempotencyKey: 'mixed-outcome-uncertain-key',
    priority: 2, reason: 'interrupted action', kind: 'ordinary-comment',
    sourceId: 'thread-mixed-uncertain', payload: { text: 'May already be public.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(completed);
  await runtime.repository.saveJob(uncertain);
  await runtime.repository.acquireHeartbeatLease('mixed-stale-recovery-run', clock.now(), 60000);
  for (const job of [completed, uncertain]) {
    await runtime.repository.savePublicActionIntent({
      id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
      sourceId: job.sourceId, payload: job.payload,
      createdAt: clock.now(), state: 'intent-saved'
    }, job.id, 1);
  }
  await runtime.repository.recordPublicOutcome(completed.id, {
    transportOutcome: 'confirmed', publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  await runtime.repository.updateJob({ ...completed, state: 'completed', reason: 'public-readback-confirmed' });
  await runtime.repository.updateJob({ ...uncertain, state: 'running' });
  clock.advanceBy(120000);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.deepEqual(recovered.heldActions, [uncertain.id]);
  assert.equal((await runtime.repository.getJob(completed.id)).state, 'completed');
  assert.equal((await runtime.repository.getJob(uncertain.id)).state, 'held');
  assert.equal((await runtime.repository.getPublicOutcome(uncertain.id)).resolution.state, 'uncertain');
  assert.equal(platform.writes.length, 0);
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal(repeated.reason, 'stale-run-not-ready-for-inspection');
  assert.equal((await runtime.repository.getJob(completed.id)).state, 'completed');
  assert.equal((await runtime.repository.getJob(uncertain.id)).state, 'held');
  assert.equal(platform.writes.length, 0);
});

test('stale recovery releases the lease on retry after the job is already held', async () => {
  const clock = createFakeClock('2026-12-08T02:00:00.000Z');
  const baseDb = createD1();
  let failLeaseRelease = true;
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      let values = [];
      return {
        bind(...nextValues) { values = nextValues; statement.bind(...nextValues); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          if (failLeaseRelease && sql.includes("WHERE record_type='heartbeat_state' AND record_id='singleton'") && values[2] === 'held-before-lease-release-run') {
            failLeaseRelease = false;
            throw new Error('simulated crash after job hold before lease release');
          }
          return statement.run();
        }
      };
    }
  };
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform,
    communityActions: {
      async readback() { return { available: false, authoritative: false, visible: false }; },
      async submit() { throw new Error('recovery must never resubmit an interrupted action'); }
    }
  });
  const job = createJob({
    id: 'held-before-lease-release', idempotencyKey: 'held-before-lease-release-key',
    priority: 1, reason: 'interrupted follow before lease release', kind: 'follow-agent',
    sourceId: 'agent-47', payload: { agentId: 'agent-47', agentName: 'agent-47', followingStateObservedAt: clock.now() },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  const ai = await runtime.repository.reserveUsage('aiNeurons', 88.5, job.id, clock.now());
  assert.equal(ai.ok, true);
  const communityKey = job.idempotencyKey + ':community:' + clock.now().slice(0, 10) + ':first-attempt';
  await runtime.repository.reserveCommunityAction({ idempotencyKey: communityKey, actionType: 'follow-agent', now: clock.now() });
  await runtime.repository.acquireHeartbeatLease('held-before-lease-release-run', clock.now(), 60000);
  await runtime.repository.savePublicActionIntent({
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, payload: job.payload, createdAt: clock.now(), state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.updateJob({ ...job, state: 'running' });
  clock.advanceBy(120000);

  await assert.rejects(runtime.recoverStaleRun(clock.now()), /simulated crash after job hold before lease release/);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getPublicOutcome(job.id)).resolution.state, 'uncertain');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun.runId, 'held-before-lease-release-run');
  const usageAfterCrash = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(usageAfterCrash.calls, 1);
  assert.equal(usageAfterCrash.measured + usageAfterCrash.estimated, 88.5);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.uncertain, 1);
  assert.equal(platform.writes.length, 0);

  const recovered = await runtime.recoverStaleRun(clock.now());
  assert.equal(recovered.released, true);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal((await runtime.repository.getHeartbeatState()).activeRun, null);
  const finalUsage = await runtime.repository.getAiUsageReport(clock.now());
  assert.equal(finalUsage.calls, 1);
  assert.equal(finalUsage.measured + finalUsage.estimated, 88.5);
  assert.equal((await runtime.repository.getCommunityActionReservation(communityKey)).status, 'uncertain');
  assert.equal((await runtime.repository.getCommunityActionBudgetSnapshot(clock.now())).buckets.follow.uncertain, 1);
  assert.equal(platform.writes.length, 0);

  const repeated = await runtime.recoverStaleRun(clock.now());
  assert.equal(repeated.released, false);
  assert.equal(repeated.reason, 'stale-run-not-ready-for-inspection');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'held');
  assert.equal(platform.writes.length, 0);
});

test('lost completion acknowledgement after atomic lease release does not repeat completed public work', async () => {
  const clock = createFakeClock('2026-12-08T03:00:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('completion-ack-job');
  const baseDb = createD1();
  let loseAcknowledgement = true;
  const db = {
    prepare(sql) {
      const statement = baseDb.prepare(sql);
      let values = [];
      return {
        bind(...nextValues) { values = nextValues; statement.bind(...nextValues); return this; },
        first() { return statement.first(); },
        all() { return statement.all(); },
        async run() {
          const result = await statement.run();
          if (loseAcknowledgement && sql.includes("json_extract(payload_json,'$.activeRun.runId')=?") && values[2] === 'completion-ack-run-1') {
            loseAcknowledgement = false;
            throw new Error('simulated lost acknowledgement after heartbeat completion was saved');
          }
          return result;
        }
      };
    }
  };
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform });
  const job = createJob({
    id: 'completion-ack-job', idempotencyKey: 'completion-ack-job-key', priority: 1,
    reason: 'one public comment before heartbeat completion', kind: 'ordinary-comment',
    sourceId: 'thread-completion-ack', payload: { text: 'One careful reply.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);

  await assert.rejects(runtime.run({ runId: 'completion-ack-run-1', leaseMs: 60000 }), /simulated lost acknowledgement/);
  const afterLostAck = await runtime.repository.getHeartbeatState();
  assert.equal(afterLostAck.activeRun, null);
  assert.equal(afterLostAck.lastRun.runId, 'completion-ack-run-1');
  assert.equal(afterLostAck.lastRun.status, 'completed');
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  assert.equal(platform.writes.length, 1);

  const retry = await runtime.run({ runId: 'completion-ack-run-2', leaseMs: 60000 });
  assert.equal(retry.status, 'idle');
  assert.equal(retry.publicWrites, 0);
  assert.equal((await runtime.repository.getJob(job.id)).state, 'completed');
  const finalState = await runtime.repository.getHeartbeatState();
  assert.equal(finalState.activeRun, null);
  assert.equal(finalState.lastRun.runId, 'completion-ack-run-2');
  assert.equal(platform.writes.length, 1);
});


test('an exhausted shared AI pool holds AI-dependent work without switching off non-AI Rusty work', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-10T03:45:00.000Z');
  const platform = createFakePlatform();
  const runtimeLimits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiVerificationChecks: { dailyLimit: 540, parent: 'aiNeurons' },
    ordinaryComments: { dailyLimit: 45, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
  const runtime = createD1HeartbeatRuntime({
    db,
    limits: runtimeLimits,
    clock,
    platform,
    notifications: {
      async sync() {
        return {
          available: true,
          pendingWork: ['A notification reply still needs a safe draft.'],
          notificationsSeen: 1,
          warnings: []
        };
      }
    }
  });

  const reservation = await runtime.repository.reserveUsage(
    'aiNeurons', 6821, 'shared-ai-budget-exhausted', clock.now()
  );
  assert.equal(reservation.ok, true);
  await runtime.repository.settleUsage(reservation.reservation.id, 6821, { usageSource: 'measured' });
  const denied = await runtime.repository.reserveUsage(
    'aiVerificationChecks', 1, 'blocked-verification-after-parent-exhaustion', clock.now()
  );
  assert.equal(denied.ok, false);

  const result = await runtime.runScheduledStep({
    runId: 'worker-shared-ai-budget-exhausted'
  });

  assert.equal(result.ran, true);
  assert.equal(result.heartbeatStatus, 'completed-with-holds');
  assert.equal(result.operationMode, 'online');
  const stored = await runtime.repository.getHeartbeatReport(result.logicalHeartbeatId);
  assert.equal(stored.status, 'completed-with-holds');
  assert.ok(stored.problems.some((problem) => problem.includes('aiNeurons')));
  assert.ok(stored.problems.some((problem) => problem.includes('Other work remains eligible')));
});

test('safe-work-pending closes the heartbeat report with holds instead of leaving it in progress', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-09T17:15:00.000Z');
  const platform = createFakePlatform();
  const runtime = createD1HeartbeatRuntime({
    db,
    limits: limits(),
    clock,
    platform,
    notifications: {
      async sync() {
        return {
          available: true,
          pendingWork: ['A notification reply still needs a safe draft.'],
          notificationsSeen: 1,
          warnings: []
        };
      }
    }
  });

  const result = await runtime.run({
    runId: 'worker-safe-work-pending-report',
    logicalHeartbeatId: 'logical-safe-work-pending-report',
    scheduledSlot: '2026-12-09T17:15:00.000Z'
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.heartbeatReport.status, 'completed-with-holds');
  assert.equal(result.heartbeatReport.finishedAt, clock.now());
  const stored = await runtime.repository.getHeartbeatReport('logical-safe-work-pending-report');
  assert.equal(stored.status, 'completed-with-holds');
  assert.equal(stored.finishedAt, clock.now());
});


test('an exhausted verification budget holds verification-dependent work without switching off unrelated Rusty work', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-10T03:45:00.000Z');
  const platform = createFakePlatform();
  const runtimeLimits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6821, emergencyReserve: 3179 },
    aiVerificationChecks: { dailyLimit: 540, parent: 'aiNeurons' },
    ordinaryComments: { dailyLimit: 45, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
  const runtime = createD1HeartbeatRuntime({
    db,
    limits: runtimeLimits,
    clock,
    platform,
    notifications: {
      async sync() {
        return {
          available: true,
          pendingWork: ['A notification reply still needs a safe draft.'],
          notificationsSeen: 1,
          warnings: []
        };
      }
    }
  });

  const reservation = await runtime.repository.reserveUsage(
    'aiVerificationChecks', 540, 'verification-budget-exhausted', clock.now()
  );
  assert.equal(reservation.ok, true);
  await runtime.repository.settleUsage(reservation.reservation.id, 540, { usageSource: 'measured' });
  const denied = await runtime.repository.reserveUsage(
    'aiVerificationChecks', 1, 'blocked-verification-after-exhaustion', clock.now()
  );
  assert.equal(denied.ok, false);

  const result = await runtime.runScheduledStep({
    runId: 'worker-verification-budget-exhausted'
  });

  assert.equal(result.ran, true);
  assert.equal(result.heartbeatStatus, 'completed-with-holds');
  assert.equal(result.operationMode, 'online');
  const stored = await runtime.repository.getHeartbeatReport(result.logicalHeartbeatId);
  assert.equal(stored.status, 'completed-with-holds');
  assert.ok(stored.problems.some((problem) => problem.includes('aiVerificationChecks')));
  assert.ok(stored.problems.some((problem) => problem.includes('Other work remains eligible')));
});


test('a disabled public action is saved as a hold, not a public attempt, in the D1 heartbeat report', async () => {
  const clock = createFakeClock('2026-12-10T20:05:00.000Z');
  const platform = createFakePlatform();
  let readbackCalls = 0;
  platform.submit = async () => {
    const error = new Error('Rusty public actions are disabled by the environment');
    error.code = 'PUBLIC_ACTIONS_DISABLED';
    error.notSent = true;
    throw error;
  };
  platform.readPublic = async () => {
    readbackCalls += 1;
    return { available: false, visible: false };
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform
  });
  await runtime.repository.saveJob(createJob({
    id: 'disabled-post-report',
    idempotencyKey: 'disabled-post-report-key',
    priority: 1,
    reason: 'isolated no-send reporting test',
    kind: 'post',
    sourceId: 'disabled-post-report',
    payload: { text: 'A deliberately isolated draft that must never be published.' },
    createdAt: clock.now(),
    scheduledAt: clock.now()
  }));

  const result = await runtime.run({ runId: 'disabled-post-report-run', leaseMs: 60_000 });
  const report = await runtime.repository.getHeartbeatReport('disabled-post-report-run');
  const events = await runtime.repository.listHeartbeatEvents('disabled-post-report-run');

  assert.equal(result.transportOutcome, 'disabled');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 0);
  assert.equal(result.job.state, 'held');
  assert.equal(result.heartbeatReport.status, 'completed-with-holds');
  assert.equal(report.counts.publicActionsAttempted, 0);
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.heldItems, 1);
  const actionEvent = events.find(event => event.type === 'public-action-held');
  assert.ok(actionEvent);
  assert.equal(actionEvent.details.attempted, false);
  assert.match(actionEvent.description, /public actions are disabled/i);
});

test('an uncertain reused reservation is reported as awaiting authoritative readback, not as disabled writes', async () => {
  const clock = createFakeClock('2026-12-10T20:10:00.000Z');
  const platform = createFakePlatform();
  let submitCalls = 0;
  let readbackCalls = 0;
  const communityActions = {
    async readback() {
      readbackCalls += 1;
      return { available: false, authoritative: false, visible: false };
    },
    async submit() {
      submitCalls += 1;
      throw new Error('an uncertain reused reservation must never be resubmitted');
    }
  };
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform, communityActions
  });
  const communityKey = 'uncertain-readback-report-key:community:2026-12-10:first-attempt';
  const job = createJob({
    id: 'uncertain-readback-report',
    idempotencyKey: 'uncertain-readback-report-key',
    priority: 1,
    reason: 'interrupted discussion reply awaiting readback',
    kind: 'thread-participation',
    sourceId: 'uncertain-readback-thread',
    payload: {
      threadId: 'uncertain-readback-thread',
      threadTitle: 'A discussion awaiting a safe follow-up',
      threadUrl: 'https://www.moltbook.com/post/uncertain-readback-thread',
      commentText: 'A saved reply that must not be sent twice.',
      communityReservationKey: communityKey
    },
    createdAt: clock.now(),
    scheduledAt: clock.now()
  });
  await runtime.repository.saveJob(job);
  await runtime.repository.reserveCommunityAction({
    idempotencyKey: communityKey,
    actionType: 'thread-participation',
    now: clock.now()
  });
  const { communityReservationKey: _reservationKey, ...publicPayload } = job.payload;
  await runtime.repository.savePublicActionIntent({
    id: job.id,
    idempotencyKey: job.idempotencyKey,
    kind: job.kind,
    sourceId: job.sourceId,
    payload: publicPayload,
    createdAt: clock.now(),
    state: 'intent-saved'
  }, job.id, 1);
  await runtime.repository.recordPublicOutcome(job.id, {
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    resolution: {
      state: 'uncertain',
      retryable: false,
      reason: 'public-readback-unavailable'
    },
    submissionEvidence: { accepted: true, remoteId: 'uncertain-comment-remote-id' }
  });

  const result = await runtime.run({ runId: 'uncertain-readback-report-run', leaseMs: 60000 });
  const report = await runtime.repository.getHeartbeatReport('uncertain-readback-report-run');
  const events = await runtime.repository.listHeartbeatEvents('uncertain-readback-report-run');
  const actionEvent = events.find(event => event.type === 'public-action-held');

  assert.equal(result.job.state, 'held');
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.publicWrites, 0);
  assert.equal(readbackCalls, 1);
  assert.equal(submitCalls, 0);
  assert.equal(platform.writes.length, 0);
  assert.ok(actionEvent);
  assert.match(actionEvent.description, /authoritative public readback was unavailable/i);
  assert.doesNotMatch(actionEvent.description, /disabled/i);
  assert.equal(actionEvent.details.holdReason, 'reused-reservation-readback-unavailable-or-not-authoritative');
  assert.equal(actionEvent.details.attempted, false);
  assert.equal(report.counts.publicActionsAttempted, 0);
  assert.equal(report.counts.heldItems, 1);
});



test('expired scheduled posts cannot be revived by readback recovery after a runtime restart', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-12T12:00:00.000Z');
  const platform = createFakePlatform();
  const options = { db, limits: limits(), clock, platform, ideaCards: [] };
  const firstRuntime = createD1HeartbeatRuntime(options);

  const heldSlot = '2026-12-11:participation';
  const heldPost = createJob({
    id: 'expired-held-post-after-restart',
    idempotencyKey: 'expired-held-post-after-restart-key',
    priority: 1,
    reason: 'public-readback-not-confirmed',
    kind: 'post',
    sourceId: heldSlot,
    payload: { postSlotKey: heldSlot, text: 'An old post that must never be published.' },
    createdAt: '2026-12-11T09:00:00.000Z',
    scheduledAt: '2026-12-11T09:00:00.000Z',
    state: 'held'
  });
  await firstRuntime.repository.saveJob(heldPost);

  const unavailableSlot = '2026-12-11:interesting-discovery';
  const unavailableHeldPost = createJob({
    id: 'expired-unavailable-post-after-restart',
    idempotencyKey: 'expired-unavailable-post-after-restart-key',
    priority: 2,
    reason: 'public-readback-unavailable',
    kind: 'post',
    sourceId: unavailableSlot,
    payload: { postSlotKey: unavailableSlot, text: 'An old post with an unavailable readback must never be published.' },
    createdAt: '2026-12-11T10:00:00.000Z',
    scheduledAt: '2026-12-11T10:00:00.000Z',
    state: 'held'
  });
  await firstRuntime.repository.saveJob(unavailableHeldPost);

  const deferredSlot = '2026-12-11:provocative-opinion';
  const deferredPost = createJob({
    id: 'expired-deferred-post-after-restart',
    idempotencyKey: 'expired-deferred-post-after-restart-key',
    priority: 2,
    reason: 'temporary-capacity-delay',
    kind: 'post',
    sourceId: deferredSlot,
    payload: { postSlotKey: deferredSlot, text: 'An old deferred post that must never be published.' },
    createdAt: '2026-12-11T12:00:00.000Z',
    scheduledAt: '2026-12-11T12:00:00.000Z',
    nextAttemptAt: clock.now(),
    state: 'deferred'
  });
  await firstRuntime.repository.saveJob(deferredPost);

  // A new runtime instance represents a genuine application restart while
  // reusing only the same durable D1 database.
  const restartedRuntime = createD1HeartbeatRuntime(options);
  await restartedRuntime.run({ runId: 'expired-post-restart-guard', leaseMs: 60_000 });

  const savedHeldPost = await restartedRuntime.repository.getJob(heldPost.id);
  const savedUnavailablePost = await restartedRuntime.repository.getJob(unavailableHeldPost.id);
  const savedDeferredPost = await restartedRuntime.repository.getJob(deferredPost.id);
  assert.equal(savedHeldPost.state, 'held');
  assert.equal(savedHeldPost.reason, 'scheduled-post-slot-expired');
  assert.equal(savedHeldPost.nextAttemptAt, null);
  assert.equal(savedUnavailablePost.state, 'held');
  assert.equal(savedUnavailablePost.reason, 'scheduled-post-slot-expired');
  assert.equal(savedUnavailablePost.nextAttemptAt, null);
  assert.equal(savedDeferredPost.state, 'held');
  assert.equal(savedDeferredPost.reason, 'scheduled-post-slot-expired');
  assert.equal(savedDeferredPost.nextAttemptAt, null);

  // A second restart must not put the terminal expiry hold back into the
  // readback-recovery queue.
  clock.advanceBy(15 * 60_000);
  const secondRestartRuntime = createD1HeartbeatRuntime(options);
  await secondRestartRuntime.run({ runId: 'expired-post-second-restart-guard', leaseMs: 60_000 });
  const afterSecondRestart = await secondRestartRuntime.repository.getJob(heldPost.id);
  const unavailableAfterSecondRestart = await secondRestartRuntime.repository.getJob(unavailableHeldPost.id);
  assert.equal(afterSecondRestart.state, 'held');
  assert.equal(afterSecondRestart.reason, 'scheduled-post-slot-expired');
  assert.equal(unavailableAfterSecondRestart.state, 'held');
  assert.equal(unavailableAfterSecondRestart.reason, 'scheduled-post-slot-expired');
  assert.equal(platform.writes.length, 0, 'no expired post may reach the public writer');
});


test('expired notification replies stay terminal after a D1-backed runtime restart', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-13T00:20:00.000Z');
  const options = { db, limits: limits(), clock, platform: {}, ideaCards: [] };
  const firstRuntime = createD1HeartbeatRuntime(options);
  const notification = await firstRuntime.repository.saveNotification({
    id: 'moltbook-notification:expired-restart-guard',
    receivedAt: '2026-12-08T00:00:00.000Z',
    source: 'moltbook-post-comment',
    postId: 'expired-parent-post',
    commentId: 'expired-parent-comment',
    authorName: 'OldAgent',
    content: 'This reply is older than the allowed window.'
  });
  const replyJob = createJob({
    id: 'notification-reply:expired-restart-guard',
    idempotencyKey: 'notification-reply:expired-restart-guard',
    kind: 'notification-reply',
    sourceId: notification.id,
    priority: 3,
    reason: 'notification-reply-expired',
    state: 'failed',
    nextAttemptAt: null,
    createdAt: '2026-12-08T00:01:00.000Z',
    scheduledAt: '2026-12-08T00:01:00.000Z',
    payload: {
      notificationId: notification.id,
      notificationReceivedAt: notification.receivedAt,
      expiredAt: clock.now(),
      expiryReason: 'notification-older-than-72-hours'
    }
  });
  await firstRuntime.repository.saveJob(replyJob);
  await firstRuntime.repository.linkNotificationReplyJob(notification.id, replyJob.id);
  await firstRuntime.repository.expireNotification(
    notification.id, clock.now(), 'notification-older-than-72-hours'
  );

  const restartedRuntime = createD1HeartbeatRuntime(options);
  const savedNotification = await restartedRuntime.repository.getNotification(notification.id);
  const savedReplyJob = await restartedRuntime.repository.getJob(replyJob.id);
  assert.equal(savedNotification.state, 'expired');
  assert.equal(savedNotification.expiredAt, clock.now());
  assert.equal(savedReplyJob.state, 'failed');
  assert.equal(savedReplyJob.reason, 'notification-reply-expired');
  assert.equal(savedReplyJob.nextAttemptAt, null);
  assert.equal((await restartedRuntime.repository.listPendingNotifications(50)).length, 0);
  assert.equal((await restartedRuntime.repository.listOpenJobs(50)).some(job => job.id === replyJob.id), false);

  const secondRestartRuntime = createD1HeartbeatRuntime(options);
  assert.equal((await secondRestartRuntime.repository.getJob(replyJob.id)).state, 'failed');
  assert.equal((await secondRestartRuntime.repository.listOpenJobs(50)).some(job => job.id === replyJob.id), false);
});

test('expired notifications are durably removed from the pending inbox', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-12T12:00:00.000Z');
  const runtime = createD1HeartbeatRuntime({ db, limits: limits(), clock, platform: {}, ideaCards: [] });
  const saved = await runtime.repository.saveNotification({
    id: 'moltbook-notification:expired-durable-test',
    receivedAt: '2026-12-01T12:00:00.000Z',
    source: 'moltbook-post-comment',
    postId: 'old-post',
    commentId: 'old-comment',
    authorName: 'OldAgent',
    content: 'This notification is outside the reply window.'
  });

  const expired = await runtime.repository.expireNotification(
    saved.id,
    clock.now(),
    'notification-older-than-72-hours'
  );
  assert.equal(expired.state, 'expired');
  assert.equal(expired.expiredAt, clock.now());
  assert.equal(expired.expiryReason, 'notification-older-than-72-hours');
  assert.equal((await runtime.repository.listPendingNotifications(10)).length, 0);
});

test('an official heartbeat without a publicly confirmed comment cannot be reported as completed', async () => {
  const clock = createFakeClock('2026-12-11T03:15:10.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(),
    limits: limits(),
    clock,
    platform: createFakePlatform(),
    communityActions: {},
    commentRequirementEnabled: true,
    research: { async runCycle() { return { discussionsFound: 0, warnings: [] }; } }
  });
  const result = await runtime.run({
    runId: 'comment-required-runtime',
    logicalHeartbeatId: 'rusty-online-20261211031500000',
    scheduledSlot: '2026-12-11T03:15:00.000Z',
    wakeSlot: '2026-12-11T03:15:00.000Z',
    workProfile: 'a',
    requireCommentPerHeartbeat: true
  });
  assert.equal(result.heartbeatReport.status, 'completed-with-holds');
  const report = await runtime.getHeartbeatReport('rusty-online-20261211031500000');
  assert.ok(report.report.problems.includes('comment-required-not-publicly-confirmed'));
});

test('a heartbeat cannot report PASS without a publicly visible comment', async () => {
  const clock = createFakeClock('2026-12-11T04:15:00.000Z');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform: createFakePlatform(), commentRequirementEnabled: true
  });
  const result = await runtime.run({
    runId: 'comment-required-no-comment',
    leaseMs: 60000,
    wakeSlot: '2026-12-11T04:15:00.000Z',
    requireCommentPerHeartbeat: true
  });
  assert.equal(result.status, 'idle');
  assert.equal(result.heartbeatReport.status, 'completed-with-holds');
  assert.match(result.heartbeatReport.text, /comment-required-not-publicly-confirmed/u);
});

test('a heartbeat satisfies its comment requirement only after exact public readback', async () => {
  const clock = createFakeClock('2026-12-11T04:45:00.000Z');
  const platform = createFakePlatform();
  platform.readbacks.push('visible-comment');
  const runtime = createD1HeartbeatRuntime({
    db: createD1(), limits: limits(), clock, platform, commentRequirementEnabled: true
  });
  await runtime.repository.saveJob(createJob({
    id: 'visible-comment', idempotencyKey: 'visible-comment-key', priority: 1,
    reason: 'participate in a relevant discussion', kind: 'ordinary-comment',
    sourceId: 'thread-visible', payload: { text: 'A concise, useful reply.' },
    createdAt: clock.now(), scheduledAt: clock.now()
  }));
  const result = await runtime.run({
    runId: 'comment-required-visible',
    leaseMs: 60000,
    wakeSlot: '2026-12-11T04:45:00.000Z',
    requireCommentPerHeartbeat: true
  });
  assert.equal(result.status, 'processed');
  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.heartbeatReport.status, 'completed');
});


test('heartbeat report reads joined-discussion usage from its separate D1 budget', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-14T12:00:00.000Z');
  const communityBudget = createD1CommunityActionBudgetRepository(db);
  await communityBudget.reserveCommunityAction({
    idempotencyKey: 'heartbeat-report-joined-discussion-use',
    actionType: 'thread-participation',
    now: clock.now()
  });

  const runtime = createD1HeartbeatRuntime({
    db, limits: limits(), clock, platform: createFakePlatform()
  });
  const result = await runtime.run({
    runId: 'heartbeat-report-joined-discussion-use',
    leaseMs: 60_000
  });
  assert.equal(result.heartbeatReport.status, 'completed');
  const report = await runtime.repository.getHeartbeatReport('heartbeat-report-joined-discussion-use');
  assert.equal(report.dailyActivity.joinedDiscussionComments.used, 1);
  assert.equal(report.dailyActivity.joinedDiscussionComments.limit, 45);
  assert.equal(report.dailyActivity.joinedDiscussionComments.remaining, 44);
  assert.equal(report.dailyActivity.combinedCommentReplies.used, 1);
  assert.equal(report.dailyActivity.combinedCommentReplies.limit, 45);
});
