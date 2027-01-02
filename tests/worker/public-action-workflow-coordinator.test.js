import test from 'node:test';
import assert from 'node:assert/strict';
import {
  runPublicActionPreparationStep,
  runPublicActionReadbackStep,
  runPublicActionSubmissionStep
} from '../../src/worker/public-action-workflow-coordinator.js';
import { createHeartbeatWorkflowEnvelope } from '../../src/worker/workflow-envelope.js';
import { commentActionsUsed, recordCommentActionAttempt } from '../../src/domain/comment-heartbeat-limit.js';

const heartbeatId = 'rusty-online-20261222003000000';
const scheduledAt = '2026-12-22T00:30:00.000Z';
const now = '2026-12-22T00:31:00.000Z';
const actionId = 'notification-reply:marker-recovery';
const job = {
  id: actionId,
  idempotencyKey: 'moltbook:notification-reply:marker-recovery',
  priority: 3,
  kind: 'notification-reply',
  sourceId: 'post-marker-recovery',
  state: 'running',
  attempt: 1,
  payload: { notificationId: 'moltbook-notification:one', postId: 'post-marker-recovery', parentCommentId: 'parent-one', text: 'A public reply.' },
  scheduledAt,
  createdAt: scheduledAt,
  reason: 'intent-saved; awaiting public result'
};
const intent = {
  id: actionId,
  idempotencyKey: 'moltbook:notification-reply:marker-recovery',
  state: 'intent-saved',
  kind: 'notification-reply',
  sourceId: 'post-marker-recovery',
  payload: { postId: 'post-marker-recovery', parentCommentId: 'parent-one', text: 'A public reply.' }
};
const marker = {
  actionId,
  jobId: actionId,
  idempotencyKey: intent.idempotencyKey,
  state: 'started',
  startedAt: now,
  receipt: null,
  usageReservationId: null
};

function snapshot({ scopeId = 'heartbeat-scope', workProfile = 'a', used = {} } = {}) {
  const limits = {
    'core-reads': 5,
    notifications: 10,
    'research-optional': workProfile === 'b' ? 1 : 4,
    'research-discovery': workProfile === 'b' ? 7 : 4,
    'research-thread-reads': 3,
    'public-actions': 8,
    'authoritative-readback': 7,
    'readback-recovery': 8
  };
  const lanes = Object.fromEntries(Object.entries(limits).map(([name, limit]) => {
    const value = used[name] ?? 0;
    return [name, { name, limit, used: value, remaining: limit - value }];
  }));
  return { version: 1, scopeId, workProfile, lanes };
}

function envelope({
  phase = 'notification-page',
  workUnit = null,
  stepCount = 0,
  workProfile = 'a',
  completedWorkUnitKeys = []
} = {}) {
  return createHeartbeatWorkflowEnvelope({
    heartbeatId,
    scopeId: 'heartbeat-scope',
    scheduledAt,
    workProfile,
    phase,
    workUnit,
    stepCount,
    completedWorkUnitKeys,
    subrequestBudgetSnapshot: snapshot({ workProfile })
  });
}

function durableStep() {
  const saved = new Map();
  const calls = [];
  return {
    calls,
    async do(name, options, callback) {
      calls.push({ name, options });
      if (!saved.has(name)) saved.set(name, await callback());
      return saved.get(name);
    }
  };
}

function heartbeatState() {
  return {
    activeRun: {
      runId: heartbeatId,
      startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    },
    nextHeartbeatAt: '2026-12-22T01:15:00.000Z',
    lastPublicWriteAt: '2026-12-22T00:30:30.000Z'
  };
}

test('Profile B without pending submissions remains read-only when no community recovery is due', async () => {
  const step = durableStep();
  const calls = [];
  const leaseCalls = [];
  const runtime = {
    repository: {
      async getHeartbeatState() { return { ...heartbeatState(), activeRun: null }; },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending-submissions', limit]);
        return [];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async acquireHeartbeatLease(...args) {
          leaseCalls.push(args);
          return { acquired: true };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'no-due-public-action');
  assert.equal(result.publicWrites, 0);
  assert.deepEqual(calls, [['pending-submissions', 50], ['due-jobs', now, 500]]);
  assert.deepEqual(leaseCalls, [], 'a read-only Profile B wake must not acquire a heartbeat lease');
  assert.equal(step.calls.length, 1);
});

test('profile-check-only path checks the assigned profile after the 38-step work threshold', async () => {
  const step = durableStep();
  let profileChecks = 0;
  let heartbeatRunnerCalls = 0;
  let jobListReads = 0;
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() {
        jobListReads += 1;
        throw new Error('profile-check-only must not inspect pending submissions');
      },
      async listDueJobs() {
        jobListReads += 1;
        throw new Error('profile-check-only must not load public jobs');
      }
    },
    ports: {
      clock: { now: () => now },
      platform: {
        async checkPublicProfile() {
          profileChecks += 1;
          return { available: true, profile: { name: 'rustybollocks' } };
        }
      },
      storage: {}
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };

  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ stepCount: 39 }),
    env: {},
    profileCheckOnly: true,
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => {
      heartbeatRunnerCalls += 1;
      throw new Error('profile-check-only must not enter the heartbeat action runner');
    }
  });

  assert.equal(result.status, 'profile-check-only');
  assert.equal(result.profileCheckSummary?.available, true);
  assert.equal(result.profileCheckSummary?.profileName, 'rustybollocks');
  assert.equal(profileChecks, 1);
  assert.equal(jobListReads, 0);
  assert.equal(heartbeatRunnerCalls, 0);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.envelope.stepCount, 40);
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(step.calls.length, 1);
});

test('same-heartbeat continuation selects comments and replies only', async () => {
  const step = durableStep();
  const calls = [];
  const threadJob = { ...job, id: 'thread-participation:continuation', kind: 'thread-participation' };
  const postJob = { ...job, id: 'post:continuation', kind: 'post' };
  const followJob = { ...job, id: 'follow-agent:continuation', kind: 'follow-agent' };
  let selectedJobs = null;
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending-submissions', limit]);
        return [];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [postJob, followJob, threadJob];
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write' }),
    env: {},
    commentOnlyContinuation: true,
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      selectedJobs = input.jobs;
      return { status: 'no-due-public-action', publicWrites: 0 };
    }
  });

  assert.equal(result.status, 'no-due-public-action');
  assert.deepEqual(selectedJobs.map(item => item.id), [threadJob.id]);
  assert.deepEqual(calls, [['pending-submissions', 50], ['due-jobs', now, 500]]);
});

test('public-action continuation merges the prior workflow comment count before selecting the next comment', async () => {
  const step = durableStep();
  const threadJob = { ...job, id: 'thread-participation:counter-continuation', kind: 'thread-participation' };
  const persistedState = {
    ...heartbeatState(),
    commentActionsByHeartbeat: { heartbeatId: 'rusty-online-20261221000000000', count: 1 }
  };
  const workflowState = {
    ...heartbeatState(),
    commentActionsByHeartbeat: { heartbeatId, count: 1 },
    lastPublicWriteAt: '2026-12-22T00:30:40.000Z',
    lastCommentLane: { dayUtc: '2026-12-22', lane: 'discussion', at: '2026-12-22T00:30:40.000Z' }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return persistedState; },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return [threadJob]; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  let seenCount = null;

  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write' }),
    env: {},
    commentOnlyContinuation: true,
    workflowHeartbeatState: workflowState,
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      seenCount = commentActionsUsed(input.heartbeatState, heartbeatId);
      recordCommentActionAttempt(input.heartbeatState, heartbeatId, 'thread-participation', '2026-12-22T00:31:30.000Z');
      return {
        status: 'held',
        job: threadJob,
        publicWrites: 1,
        heartbeatState: input.heartbeatState,
        lastPublicWriteAt: '2026-12-22T00:31:30.000Z'
      };
    }
  });

  assert.equal(seenCount, 1, 'the next continuation sees the prior Workflow action');
  assert.equal(result.heartbeatState.commentActionsByHeartbeat.count, 2);
  assert.equal(commentActionsUsed(result.heartbeatState, heartbeatId), 2);
});

test('public-action preparation defers before POST when fewer than four immediate readback requests remain', async () => {
  const step = durableStep();
  const threadJob = { ...job, id: 'thread-participation:readback-reserve', kind: 'thread-participation' };
  let heartbeatRunnerCalls = 0;
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return [threadJob]; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 4 } })
  };

  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write', stepCount: 2 }),
    env: {},
    commentOnlyContinuation: true,
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => {
      heartbeatRunnerCalls += 1;
      throw new Error('must not enter public action executor without the full readback reserve');
    }
  });

  assert.equal(result.status, 'public-readback-capacity-deferred');
  assert.equal(result.reason, 'minimum-immediate-readback-reserve-unavailable');
  assert.equal(result.job.id, threadJob.id);
  assert.equal(result.publicWrites, 0);
  assert.equal(heartbeatRunnerCalls, 0);
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(result.envelope.workUnit, null);
});

test('public-action preparation allows the next comment when exactly four immediate readback requests remain', async () => {
  const step = durableStep();
  const threadJob = { ...job, id: 'thread-participation:second-comment', kind: 'thread-participation' };
  let heartbeatRunnerCalls = 0;
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return [threadJob]; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 3 } })
  };

  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write', stepCount: 2 }),
    env: {},
    commentOnlyContinuation: true,
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      heartbeatRunnerCalls += 1;
      return {
        status: 'held',
        job: threadJob,
        publicWrites: 1,
        heartbeatState: input.heartbeatState,
        lastPublicWriteAt: now
      };
    }
  });

  assert.equal(heartbeatRunnerCalls, 1, 'four remaining reads are sufficient for the bounded immediate readback path');
  assert.equal(result.publicWrites, 1);
  assert.equal(result.job.id, threadJob.id);
  assert.notEqual(result.status, 'public-readback-capacity-deferred');
});

test('public-submit leaves a prepared action untouched and preserves heartbeat completion when fewer than four immediate readback requests remain', async () => {
  const step = durableStep();
  const calls = [];
  const pendingHeartbeatCompletion = {
    finishedAt: '2026-12-22T00:30:35.000Z',
    finalStatus: 'public-action-prepared',
    completionReason: 'public-action-prepared-for-durable-submission',
    deadlineReached: false
  };
  const preparedMarker = {
    ...marker,
    state: 'prepared',
    startedAt: null,
    preparedAt: now,
    usageReservationId: 'usage-reservation:one'
  };
  const readbackLimitedBudget = snapshot({ used: { 'authoritative-readback': 4 } });
  assert.equal(readbackLimitedBudget.lanes['authoritative-readback'].remaining, 3);
  assert.equal(readbackLimitedBudget.lanes['public-actions'].remaining, 8,
    'public-action capacity is a separate lane and cannot replace readback reserve');
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async getJob(id) { assert.equal(id, actionId); return job; },
      async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
      async getPublicActionSubmission(id) { assert.equal(id, actionId); calls.push('read-marker'); return preparedMarker; }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async beginPublicActionSubmission() { calls.push('begin-marker'); throw new Error('must not start a public write'); },
        async savePublicActionSubmissionReceipt() { calls.push('save-receipt'); return true; }
      },
      platform: {
        async submit() { calls.push('POST'); throw new Error('must not POST without readback reserve'); }
      }
    },
    getSubrequestBudgetSnapshot: () => readbackLimitedBudget
  };

  const result = await runPublicActionSubmissionStep({
    step,
    envelope: envelope({
      phase: 'public-submit',
      workUnit: { kind: 'public-submit', recordId: actionId, reservationId: 'usage-reservation:one' },
      stepCount: 3
    }),
    env: {},
    pendingHeartbeatCompletion,
    workflowHeartbeatState: heartbeatState(),
    runtimeFactory: () => runtime
  });

  assert.equal(result.pendingHeartbeatCompletion, pendingHeartbeatCompletion,
    'a safe submission deferral must preserve the durable heartbeat completion contract');
  assert.equal(result.status, 'public-readback-capacity-deferred');
  assert.equal(result.reason, 'minimum-immediate-readback-reserve-unavailable');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(result.envelope.workUnit, null);
  assert.ok(calls.includes('read-marker'));
  assert.equal(calls.includes('begin-marker'), false);
  assert.equal(calls.includes('POST'), false);
  assert.equal(step.calls.length, 1, 'the durable step records a safe deferral without starting the write');
});

test('Workflow public-action preparation reconciles an expired heartbeat lease before starting new work', async () => {
  const step = durableStep();
  const calls = [];
  let state = {
    ...heartbeatState(),
    activeRun: {
      runId: 'rusty-online-previous-failed-run',
      startedAt: '2026-12-21T23:00:00.000Z',
      leaseExpiresAt: '2026-12-21T23:30:00.000Z'
    }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() {
        calls.push('get-heartbeat-state');
        return state;
      },
      async listPendingPublicActionSubmissions() {
        calls.push('list-pending-submissions');
        return [];
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot(),
    async recoverStaleRun(at) {
      calls.push(['recover-stale-run', at]);
      state = { ...state, activeRun: null, lastRun: { runId: 'rusty-online-previous-failed-run', status: 'partial' } };
      return { released: true, reconciledActions: ['old-action'], heldActions: ['old-action'] };
    }
  };
  let heartbeatRunnerCalled = false;
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => {
      heartbeatRunnerCalled = true;
      throw new Error('a new public action must not run in the same wake as stale-lease recovery');
    }
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'stale-run-recovered');
  assert.deepEqual(result.staleRunRecovery, {
    released: true,
    reason: null,
    reconciledActionCount: 1,
    heldActionCount: 1,
    abandonedPrePublicationPostCount: 0,
    inspectionBlockers: null
  });
  assert.equal(result.heartbeatState.activeRun, null);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(heartbeatRunnerCalled, false);
  assert.deepEqual(calls, [
    'get-heartbeat-state',
    ['recover-stale-run', now],
    'get-heartbeat-state'
  ]);
});

test('Workflow public-action preparation does not proceed while a previous heartbeat lease remains unresolved', async () => {
  const step = durableStep();
  const calls = [];
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: 'rusty-online-still-running',
      startedAt: '2026-12-22T00:00:00.000Z',
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { calls.push('get-heartbeat-state'); return state; },
      async listPendingPublicActionSubmissions() {
        calls.push('list-pending-submissions');
        return [];
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot(),
    async recoverStaleRun(at) {
      calls.push(['recover-stale-run', at]);
      return { released: false, reason: 'stale-run-not-ready-for-inspection' };
    }
  };
  let heartbeatRunnerCalled = false;
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => { heartbeatRunnerCalled = true; return { status: 'prepared' }; }
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'heartbeat-already-running');
  assert.equal(result.publicWrites, 0);
  assert.equal(heartbeatRunnerCalled, false);
  assert.deepEqual(calls, [
    'get-heartbeat-state',
    ['recover-stale-run', now]
  ]);
});

test('Workflow stale-run recovery reports privacy-safe blocker counts without exposing job IDs', async () => {
  const step = durableStep();
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: 'rusty-online-stale-diagnostics',
      startedAt: '2026-12-22T00:00:00.000Z',
      leaseExpiresAt: '2026-12-22T00:30:00.000Z'
    }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async listPendingPublicActionSubmissions() { return []; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot(),
    async recoverStaleRun() {
      return {
        released: false,
        reason: 'stale-run-has-unresolved-work',
        reconciledActions: [],
        heldActions: ['private-action-id'],
        abandonedPrePublicationPosts: [],
        inspection: {
          runningJobs: [{ id: 'private-job-id', kind: 'post' }],
          unresolvedActions: [{ actionId: 'private-action-id', intent: { kind: 'post' } }],
          pendingReservations: [{ id: 'private-reservation-id' }],
          pendingCommunityReservations: [],
          orphanedCommunityReservations: []
        }
      };
    }
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => { throw new Error('must not start public work while recovery is blocked'); }
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'stale-run-recovery-incomplete');
  assert.deepEqual(result.staleRunRecovery, {
    released: false,
    reason: 'stale-run-has-unresolved-work',
    reconciledActionCount: 0,
    heldActionCount: 1,
    abandonedPrePublicationPostCount: 0,
    inspectionBlockers: {
      runningJobs: 1,
      runningJobKinds: ['post'],
      unresolvedActions: 1,
      pendingUsageReservations: 1,
      pendingCommunityReservations: 0,
      orphanedCommunityReservations: 0
    }
  });
  assert.doesNotMatch(JSON.stringify(result.staleRunRecovery), /private-job-id|private-action-id|private-reservation-id/u);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
});

test('Workflow public-action preparation fails closed when stale-run inspection throws', async () => {
  const step = durableStep();
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: 'rusty-online-uninspectable-run',
      startedAt: '2026-12-21T23:00:00.000Z',
      leaseExpiresAt: '2026-12-21T23:30:00.000Z'
    }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async listPendingPublicActionSubmissions() {
        throw new Error('pending submissions must not be read after failed stale-run inspection');
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot(),
    async recoverStaleRun() { throw new TypeError('readback inspection unavailable'); }
  };
  let heartbeatRunnerCalled = false;
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => { heartbeatRunnerCalled = true; return { status: 'prepared' }; }
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'stale-run-recovery-failed');
  assert.equal(result.errorName, 'TypeError');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(heartbeatRunnerCalled, false);
});

test('Workflow public-action preparation fails closed when stale-run recovery is unavailable', async () => {
  const step = durableStep();
  const calls = [];
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: 'rusty-online-recovery-method-missing',
      startedAt: '2026-12-21T23:00:00.000Z',
      leaseExpiresAt: '2026-12-21T23:30:00.000Z'
    }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { calls.push('get-heartbeat-state'); return state; },
      async listPendingPublicActionSubmissions() {
        calls.push('list-pending-submissions');
        throw new Error('pending submissions must not be read without stale-run recovery');
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  let heartbeatRunnerCalled = false;
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => { heartbeatRunnerCalled = true; return { status: 'prepared' }; }
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'stale-run-recovery-unavailable');
  assert.deepEqual(result.staleRunRecovery, {
    released: false,
    reason: 'recovery-unavailable',
    reconciledActionCount: 0,
    heldActionCount: 0,
    abandonedPrePublicationPostCount: 0,
    inspectionBlockers: null
  });
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(heartbeatRunnerCalled, false);
  assert.deepEqual(calls, ['get-heartbeat-state']);
});

test('fresh public-action preparation accepts a valid UTC date and preserves its reservation', async () => {
  const step = durableStep();
  const reservationId = 'usage-reservation:fresh';
  const calls = [];
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [job];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id, preparedAt, usageReservationId]);
          return {
            status: 'prepared',
            submission: { actionId: id, jobId: id, usageReservationId }
          };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      assert.equal(input.deferPublicSubmissionToCoordinator, true);
      return {
        status: 'research-pending',
        job,
        preparedPublicAction: {
          actionId,
          kind: 'notification-reply',
          reservationId,
          utcDate: '2026-12-22',
        },
        publicWrites: 0
      };
    }
  });

  // The heartbeat wrapper is research-pending, while the durable preparation
  // checkpoint is the persisted `prepared` result returned by this coordinator.
  assert.equal(result.status, 'prepared');
  assert.equal(result.envelope.phase, 'public-submit');
  assert.equal(result.envelope.workUnit.recordId, actionId);
  assert.equal(result.envelope.workUnit.reservationId, reservationId);
  assert.equal(result.preparedPublicAction.actionId, actionId);
  assert.equal(result.preparedPublicAction.reservationId, reservationId);
  assert.equal(result.preparedPublicAction.utcDate, '2026-12-22');
  assert.deepEqual(calls, [
    ['due-jobs', now, 500],
    ['save-preparation', actionId, now, reservationId]
  ]);
});

test('Profile B receives a GET-only recovery marker for an existing joined-thread action', async () => {
  const step = durableStep();
  const thread = {
    id: 'thread-participation:existing',
    kind: 'thread-participation',
    state: 'completed',
    idempotencyKey: 'moltbook:thread-participation:existing',
    payload: { threadId: 'thread-existing' }
  };
  const pending = {
    submission: {
      actionId: thread.id,
      jobId: thread.id,
      idempotencyKey: thread.idempotencyKey,
      state: 'receipt-saved',
      receipt: null
    },
    job: thread,
    intent: { id: thread.id, kind: thread.kind, idempotencyKey: thread.idempotencyKey },
    outcome: {
      transportOutcome: 'accepted',
      publicReadback: 'unavailable',
      resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
    }
  };
  const calls = [];
  let heartbeatRunnerCalls = 0;
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: heartbeatId,
      startedAt: now,
      leaseExpiresAt: new Date(Date.parse(now) + 60_000).toISOString()
    }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending-submissions', limit]);
        return [pending];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [{ id: 'comment:new', kind: 'ordinary-comment', state: 'queued' }];
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => {
      heartbeatRunnerCalls += 1;
      throw new Error('Profile B readback recovery must not invoke the fresh action runner');
    }
  });

  assert.equal(result.status, 'readback-recovery-pending');
  assert.equal(result.job.kind, 'thread-participation');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(heartbeatRunnerCalls, 0);
  assert.deepEqual(calls, [['pending-submissions', 50]]);
});

test('Profile B can prepare a fresh ordinary comment but cannot publish unrelated actions', async () => {
  const step = durableStep();
  const calls = [];
  const commentJob = { ...job, id: 'ordinary-comment:profile-b', kind: 'ordinary-comment' };
  const reservationId = 'usage-reservation:profile-b-comment';
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [commentJob, { id: 'follow-agent:profile-b', kind: 'follow-agent', state: 'queued' }];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id, preparedAt, usageReservationId]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId } };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      assert.equal(input.workProfile, 'b');
      return {
        status: 'prepared',
        job: commentJob,
        preparedPublicAction: {
          actionId: commentJob.id,
          kind: 'ordinary-comment',
          reservationId,
          utcDate: '2026-12-22',
          sourcePostReadback: {
            status: 'available',
            postId: commentJob.sourceId,
            contentLength: 80,
            checkedAt: now
          }
        },
        publicWrites: 0
      };
    }
  });

  assert.equal(result.status, 'prepared');
  assert.equal(result.job.kind, 'ordinary-comment');
  assert.equal(result.preparedPublicAction.reservationId, reservationId);
  assert.deepEqual(calls, [
    ['due-jobs', now, 500],
    ['save-preparation', commentJob.id, now, reservationId]
  ]);
});

test('Profile B does not run a fresh follow job even if a runner would report a public write', async () => {
  const step = durableStep();
  const calls = [];
  const runtime = {
    repository: {
      async getHeartbeatState() { return { ...heartbeatState(), activeRun: null }; },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending-submissions', limit]);
        return [];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [{ id: 'follow-agent:new', kind: 'follow-agent', state: 'queued' }];
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  let heartbeatRunnerCalls = 0;
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => {
      heartbeatRunnerCalls += 1;
      return {
        status: 'processed',
        job: { id: 'follow-agent:new', kind: 'follow-agent' },
        publicWrites: 1
      };
    }
  });

  assert.equal(result.status, 'no-due-public-action');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, false);
  assert.equal(heartbeatRunnerCalls, 0);
  assert.deepEqual(calls, [['pending-submissions', 50], ['due-jobs', now, 500]]);
});

test('preparation step routes an unfinished marker to readback without selecting or submitting another action', async () => {
  const step = durableStep();
  const calls = [];
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [{ submission: marker, job, intent, outcome: null }];
      },
      async listDueJobs() {
        calls.push(['due-jobs']);
        throw new Error('pending marker recovery must not select a new public action');
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {},
      platform: {
        async submit() {
          calls.push(['POST']);
          throw new Error('a pending marker must never submit again');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'public-actions': 1 } })
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'readback-recovery-pending');
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.actionId, actionId);
  assert.equal(result.receipt, null);
  assert.equal(result.publicWrites, 0, 'readback recovery must not consume this heartbeat\'s new-write allowance');
  assert.equal(result.envelope.phase, 'public-readback');
  assert.equal(result.envelope.workUnit.recordId, actionId);
  assert.equal(result.envelope.publicWrites, 0);
  assert.deepEqual(calls, [['pending', 50]]);
  assert.equal(step.calls.length, 1);
  assert.equal(step.calls[0].options.retries.limit, 0);
});


test('eligible stale uncertain public-action holds route through bounded readback without starving unrelated due jobs or posting', async () => {
  const step = durableStep();
  const staleActionId = 'notification-reply:stale-action-recovery';
  const staleJob = {
    ...job,
    id: staleActionId,
    idempotencyKey: 'moltbook:notification-reply:stale-action-recovery',
    state: 'held',
    reason: 'stale-action-public-outcome-could-not-be-confirmed',
    payload: { ...job.payload, notificationReceivedAt: '2026-12-21T22:24:44.227Z' }
  };
  const unrelatedJob = {
    ...job,
    id: 'ordinary-comment:independent-work',
    idempotencyKey: 'moltbook:ordinary-comment:independent-work',
    kind: 'ordinary-comment',
    state: 'queued',
    reason: 'queued'
  };
  const staleIntent = {
    ...intent,
    id: staleActionId,
    idempotencyKey: staleJob.idempotencyKey,
    sourceId: staleJob.sourceId,
    payload: staleJob.payload
  };
  const staleOutcome = {
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    submissionEvidence: {
      accepted: true,
      status: 201,
      remoteId: 'remote-stale-action',
      submittedAt: '2026-12-22T00:30:59.000Z',
      usageReservationId: 'usage-reservation:already-settled'
    },
    resolution: {
      state: 'uncertain',
      retryable: false,
      reason: 'public-readback-unavailable'
    }
  };
  const calls = [];
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending-submissions', limit]);
        return [];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [staleJob, unrelatedJob];
      },
      async listPublicActionStatesForJobs(ids) {
        assert.deepEqual(ids, [staleActionId]);
        calls.push(['action-states', ids]);
        return [{ jobId: staleActionId, intent: staleIntent, outcome: staleOutcome }];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {},
      platform: {
        async submit() {
          calls.push(['POST']);
          throw new Error('uncertain saved public actions must never be resubmitted');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };

  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'a' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      const ids = input.jobs.map(item => item.id);
      calls.push(['readback-only-runner', ids]);
      assert.deepEqual(new Set(ids), new Set([staleActionId, unrelatedJob.id]),
        'the held recovery and independent due work must both reach the normal heartbeat runner');
      assert.equal(input.deferPublicReadback, true);
      assert.equal(input.deferPublicSubmissionToCoordinator, true);
      return {
        status: 'readback-recovery-pending',
        job: staleJob,
        publicWrites: 0,
        readbackOnlyRecovery: true,
        transportOutcome: 'accepted',
        publicReadback: 'unavailable',
        publicReadbackEvidence: {
          available: false,
          visible: false,
          remoteId: 'remote-stale-action',
          verificationStatus: 'unknown',
          readbackSource: 'anonymous-public-thread-comments',
          readbackAt: now
        },
        resolution: staleOutcome.resolution
      };
    }
  });

  assert.equal(result.status, 'readback-recovery-pending');
  assert.equal(result.job.id, staleActionId);
  assert.equal(result.actionId, staleActionId);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.envelope.phase, 'public-readback');
  assert.equal(result.envelope.workUnit.recordId, staleActionId);
  assert.deepEqual(calls, [
    ['pending-submissions', 50],
    ['due-jobs', now, 500],
    ['readback-only-runner', [staleActionId, unrelatedJob.id]],
    ['action-states', [staleActionId]]
  ]);
  assert.equal(calls.some(call => call[0] === 'POST'), false);
});


test('an aged quarantined post readback does not block independent Profile A posts, follows, comments or replies', async () => {
  const step = durableStep();
  const calls = [];
  const remoteId = 'remote-quarantined-post';
  const readbackAt = new Date(Date.parse(now) - 31 * 60 * 1000).toISOString();
  const pendingActionId = 'scheduled-post:quarantined';
  const pendingJob = {
    id: pendingActionId, idempotencyKey: 'post-slot:quarantined', priority: 1,
    kind: 'post', sourceId: 'quarantined-slot', state: 'deferred', attempt: 1,
    payload: { text: 'An already submitted post.' }, scheduledAt, createdAt: scheduledAt
  };
  const pendingIntent = {
    id: pendingActionId, idempotencyKey: 'post-slot:quarantined', state: 'intent-saved',
    kind: 'post', sourceId: 'quarantined-slot', payload: { text: 'An already submitted post.' }
  };
  const pendingSubmission = {
    actionId: pendingActionId, jobId: pendingActionId, idempotencyKey: 'post-slot:quarantined',
    state: 'receipt-saved', startedAt: now,
    receipt: {
      transportOutcome: 'accepted',
      submissionResult: {
        accepted: true, remoteId, remoteKind: 'post',
        verificationStatus: 'quarantined', verificationReason: 'force-direction-ambiguous',
        answerSubmissionAttempted: false
      }
    }
  };
  const pendingOutcome = {
    transportOutcome: 'accepted',
    publicReadback: 'visible-unverified',
    publicReadbackEvidence: { available: true, visible: true, remoteId, readbackAt },
    submissionEvidence: {
      remoteId, verificationStatus: 'quarantined',
      verificationReason: 'force-direction-ambiguous', verificationAnswerWasSubmitted: false
    },
    resolution: { state: 'uncertain', retryable: false, reason: 'post-visible-verification-pending' }
  };
  const independentReply = {
    id: 'notification-reply:independent',
    idempotencyKey: 'moltbook:notification-reply:independent',
    priority: 3, kind: 'notification-reply', sourceId: 'post-independent',
    state: 'queued', attempt: 0,
    payload: { notificationId: 'moltbook-notification:independent', postId: 'post-independent', parentCommentId: 'parent-independent', text: 'A separate public reply.' },
    scheduledAt, createdAt: scheduledAt
  };
  const independentComment = {
    ...independentReply, id: 'ordinary-comment:independent',
    idempotencyKey: 'moltbook:ordinary-comment:independent', kind: 'ordinary-comment'
  };
  const newPost = {
    ...pendingJob, id: 'scheduled-post:new-slot', idempotencyKey: 'post-slot:new-slot',
    sourceId: 'new-slot', state: 'queued'
  };
  const follow = {
    ...independentReply, id: 'follow-agent:independent',
    idempotencyKey: 'moltbook:follow-agent:independent', kind: 'follow-agent'
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [{ submission: pendingSubmission, job: pendingJob, intent: pendingIntent, outcome: pendingOutcome }];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [pendingJob, newPost, follow, independentReply, independentComment];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id, preparedAt, usageReservationId]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId } };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const reservationId = 'usage-reservation:independent';
  const result = await runPublicActionPreparationStep({
    step, envelope: envelope(), env: {}, runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      assert.deepEqual(input.jobs.map(item => item.id), [
        newPost.id, follow.id, independentReply.id, independentComment.id
      ], 'all independent Profile A work may proceed while the exact pending action remains excluded');
      return {
        status: 'prepared', job: independentReply,
        preparedPublicAction: { actionId: independentReply.id, kind: independentReply.kind, reservationId, utcDate: '2026-12-24' },
        publicWrites: 0
      };
    }
  });

  assert.equal(result.status, 'prepared');
  assert.equal(result.actionId, independentReply.id);
  assert.deepEqual(calls, [
    ['pending', 50],
    ['due-jobs', now, 500],
    ['save-preparation', independentReply.id, now, reservationId]
  ]);
});

test('public-action continuation fails closed when the saved lease tuple no longer matches', async () => {
  const step = durableStep();
  let repositoryReads = 0;
  let heartbeatCalls = 0;
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() {
        repositoryReads += 1;
        throw new Error('an invalid lease continuation must stop before queue selection');
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    leaseContinuation: {
      runId: heartbeatId,
      startedAt: '2026-12-22T00:29:00.000Z',
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    },
    heartbeatRunner: async () => {
      heartbeatCalls += 1;
      throw new Error('invalid lease continuation must not run heartbeat actions');
    }
  });

  assert.equal(result.status, 'safe-work-pending');
  assert.equal(result.reason, 'heartbeat-lease-continuation-invalid');
  assert.equal(repositoryReads, 0);
  assert.equal(heartbeatCalls, 0);
});

test('public-action continuation reuses only the exact active heartbeat lease and profile check', async () => {
  const step = durableStep();
  const calls = [];
  const independentComment = {
    id: 'ordinary-comment:after-readback',
    idempotencyKey: 'moltbook:ordinary-comment:after-readback',
    priority: 2,
    kind: 'ordinary-comment',
    sourceId: 'thread-after-readback',
    state: 'queued',
    attempt: 0,
    payload: { threadId: 'thread-after-readback', text: 'A fresh independent comment.' },
    scheduledAt,
    createdAt: scheduledAt
  };
  const leaseContinuation = {
    runId: heartbeatId,
    startedAt: scheduledAt,
    leaseExpiresAt: '2026-12-22T01:00:00.000Z'
  };
  const profileCheckSummary = {
    available: true,
    checkedAt: scheduledAt,
    wakeSlot: scheduledAt
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() {
        calls.push('pending-submissions');
        return [];
      },
      async listDueJobs() {
        calls.push('due-jobs');
        return [independentComment];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id]);
          return {
            status: 'prepared',
            submission: { actionId: id, jobId: id, usageReservationId }
          };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ completedWorkUnitKeys: ['public-action:next-due'] }),
    env: {},
    runtimeFactory: () => runtime,
    leaseContinuation,
    profileCheckSummary,
    heartbeatRunner: async input => {
      assert.deepEqual(input.leaseContinuation, leaseContinuation);
      assert.deepEqual(input.profileCheckSummary, profileCheckSummary);
      assert.equal(input.wakeSlot, scheduledAt, 'same-wake profile checks must use the exact scheduled slot');
      assert.equal(input.isContinuation, true);
      assert.match(input.eventScopeId, /^next-due:continuation:/);
      assert.equal(input.deferResearchToCoordinator, true);
      return {
        status: 'prepared',
        job: independentComment,
        preparedPublicAction: {
          actionId: independentComment.id,
          kind: independentComment.kind,
          reservationId: null,
          utcDate: '2026-12-22',
          sourcePostReadback: {
            status: 'available',
            postId: independentComment.sourceId,
            contentLength: 80,
            checkedAt: scheduledAt
          }
        },
        publicWrites: 0,
        profileCheck: profileCheckSummary
      };
    }
  });

  assert.equal(result.status, 'prepared');
  assert.equal(result.actionId, independentComment.id);
  assert.deepEqual(result.profileCheckSummary, profileCheckSummary);
  assert.deepEqual(calls, [
    'pending-submissions',
    'due-jobs',
    ['save-preparation', independentComment.id]
  ]);
  assert.ok(result.envelope.completedWorkUnitKeys.includes('public-action:next-due'));
  assert.ok(result.envelope.completedWorkUnitKeys.includes(
    'public-action:next-due:continuation:' + (result.envelope.stepCount - 1)
  ));
});

test('a visible-unverified accepted thread comment is isolated while independent comments and replies proceed', async () => {
  const step = durableStep();
  const calls = [];
  const remoteId = 'moltbook-visible-comment';
  const pendingActionId = 'thread-participation:visible-unverified';
  const pendingJob = {
    id: pendingActionId, idempotencyKey: 'thread-participation:visible-unverified',
    priority: 2, kind: 'thread-participation', sourceId: 'thread-visible-unverified',
    state: 'held', reason: 'comment-visible-verification-pending', attempt: 1,
    payload: { threadId: 'thread-visible-unverified', commentText: 'Already accepted publicly.' },
    scheduledAt, createdAt: scheduledAt
  };
  const pendingIntent = {
    id: pendingActionId, idempotencyKey: pendingJob.idempotencyKey,
    state: 'intent-saved', kind: 'thread-participation', sourceId: pendingJob.sourceId,
    payload: pendingJob.payload
  };
  const pendingSubmission = {
    actionId: pendingActionId, jobId: pendingActionId,
    idempotencyKey: pendingJob.idempotencyKey, state: 'receipt-saved',
    receipt: { transportOutcome: 'accepted' }
  };
  const pendingOutcome = {
    actionId: pendingActionId, idempotencyKey: pendingJob.idempotencyKey,
    transportOutcome: 'accepted', publicReadback: 'visible-unverified',
    publicReadbackEvidence: {
      available: true, authoritative: true, found: true, visible: true, verified: false,
      remoteId, commentId: remoteId, threadListed: true, profileListed: false,
      parentRelationConfirmed: false, verificationStatus: 'pending',
      renderedVerificationStatus: 'unknown',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', commentId: null, found: false, verified: false,
        evidence: 'rendered-green-verified-badge-not-confirmed'
      }
    },
    submissionEvidence: {
      accepted: true, verificationRequired: true, verificationStatus: 'quarantined',
      verificationReason: 'force-direction-ambiguous', verificationAttemptCount: 0,
      submittedAt: scheduledAt, remoteId
    },
    resolution: {
      state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending'
    },
    recordedAt: now
  };
  const independentReply = {
    id: 'notification-reply:independent-comment',
    idempotencyKey: 'moltbook:notification-reply:independent-comment',
    priority: 3, kind: 'notification-reply', sourceId: 'post-independent-comment',
    state: 'queued', attempt: 0,
    payload: { notificationId: 'notification-independent', postId: 'post-independent', parentCommentId: 'parent-independent', text: 'A separate public reply.' },
    scheduledAt, createdAt: scheduledAt
  };
  const independentComment = {
    ...independentReply, id: 'ordinary-comment:independent-comment',
    idempotencyKey: 'moltbook:ordinary-comment:independent-comment',
    kind: 'ordinary-comment'
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [{ submission: pendingSubmission, job: pendingJob, intent: pendingIntent, outcome: pendingOutcome }];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [pendingJob, independentReply, independentComment];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id, preparedAt, usageReservationId]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId } };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const reservationId = 'usage-reservation:independent-comment';
  const result = await runPublicActionPreparationStep({
    step, envelope: envelope(), env: {}, runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      assert.deepEqual(input.jobs.map(item => item.id), [independentReply.id, independentComment.id],
        'the uncertain prior comment must be excluded while unrelated comments and replies proceed');
      return {
        status: 'prepared', job: independentReply,
        preparedPublicAction: {
          actionId: independentReply.id, kind: independentReply.kind,
          reservationId, utcDate: '2026-12-22'
        },
        publicWrites: 0
      };
    }
  });
  assert.equal(result.status, 'prepared');
  assert.equal(result.actionId, independentReply.id);
  assert.equal(result.publicWrites, 0);
  assert.deepEqual(calls, [
    ['pending', 50],
    ['due-jobs', now, 500],
    ['save-preparation', independentReply.id, now, reservationId]
  ]);
});

test('a visible-unverified comment with retryable resolution remains readback-only', async () => {
  const step = durableStep();
  const pendingActionId = 'thread-participation:retryable-visible';
  const pendingJob = {
    id: pendingActionId, idempotencyKey: pendingActionId,
    kind: 'thread-participation', state: 'held'
  };
  const pendingIntent = {
    id: pendingActionId, idempotencyKey: pendingJob.idempotencyKey, kind: 'thread-participation'
  };
  const pendingSubmission = {
    actionId: pendingActionId, jobId: pendingActionId,
    idempotencyKey: pendingJob.idempotencyKey, state: 'receipt-saved',
    receipt: { transportOutcome: 'accepted' }
  };
  const pendingOutcome = {
    transportOutcome: 'accepted', publicReadback: 'visible-unverified',
    publicReadbackEvidence: {
      available: true, authoritative: true, found: true, visible: true, verified: false,
      remoteId: 'remote-comment', commentId: 'remote-comment', threadListed: true
    },
    submissionEvidence: {
      accepted: true, verificationRequired: true, verificationStatus: 'quarantined',
      verificationReason: 'force-direction-ambiguous', verificationAttemptCount: 0,
      remoteId: 'remote-comment'
    },
    resolution: { state: 'uncertain', retryable: true, reason: 'comment-visible-verification-pending' },
    recordedAt: now
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() {
        return [{ submission: pendingSubmission, job: pendingJob, intent: pendingIntent, outcome: pendingOutcome }];
      },
      async listDueJobs() { throw new Error('retryable uncertain markers must remain readback-only'); }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step, envelope: envelope(), env: {}, runtimeFactory: () => runtime
  });
  assert.equal(result.status, 'readback-recovery-pending');
  assert.equal(result.actionId, pendingActionId);
  assert.equal(result.readbackOnlyRecovery, true);
});

test('a non-matching quarantined-post receipt keeps all due public work in readback-only recovery', async () => {
  const step = durableStep();
  const calls = [];
  const remoteId = 'remote-quarantined-post';
  const pendingSubmission = {
    ...marker, state: 'receipt-saved',
    receipt: {
      transportOutcome: 'accepted',
      submissionResult: {
        accepted: true, remoteId, remoteKind: 'post',
        verificationStatus: 'quarantined', verificationReason: 'different-challenge-reason',
        answerSubmissionAttempted: false
      }
    }
  };
  const pendingIntent = { ...intent, kind: 'post' };
  const pendingJob = { ...job, kind: 'post', state: 'deferred' };
  const pendingOutcome = {
    transportOutcome: 'accepted', publicReadback: 'visible-unverified',
    publicReadbackEvidence: { available: true, visible: true, remoteId, readbackAt: now },
    submissionEvidence: {
      remoteId, verificationStatus: 'quarantined',
      verificationReason: 'different-challenge-reason', verificationAnswerWasSubmitted: false
    },
    resolution: { state: 'uncertain', retryable: false, reason: 'post-visible-verification-pending' }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [{ submission: pendingSubmission, job: pendingJob, intent: pendingIntent, outcome: pendingOutcome }];
      },
      async listDueJobs() { throw new Error('unsafe marker must block due-job selection'); }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step, envelope: envelope(), env: {}, runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'readback-recovery-pending');
  assert.equal(result.actionId, actionId);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.deepEqual(calls, [['pending', 50]]);
});

test('a full pending-marker scan fails closed instead of isolating an incomplete result set', async () => {
  const step = durableStep();
  const remoteId = 'remote-quarantined-post';
  const pendingActionId = 'scheduled-post:quarantined';
  const pendingJob = {
    id: pendingActionId, idempotencyKey: 'post-slot:quarantined', priority: 1,
    kind: 'post', sourceId: 'quarantined-slot', state: 'deferred', attempt: 1,
    payload: { text: 'An already submitted post.' }, scheduledAt, createdAt: scheduledAt
  };
  const pending = {
    submission: {
      actionId: pendingActionId, jobId: pendingActionId, idempotencyKey: 'post-slot:quarantined',
      state: 'receipt-saved',
      receipt: { transportOutcome: 'accepted', submissionResult: {
        remoteId, remoteKind: 'post', verificationStatus: 'quarantined',
        verificationReason: 'force-direction-ambiguous', answerSubmissionAttempted: false
      } }
    },
    intent: { id: pendingActionId, kind: 'post' },
    job: pendingJob,
    outcome: {
      transportOutcome: 'accepted', publicReadback: 'visible-unverified',
      publicReadbackEvidence: { available: true, visible: true, remoteId, readbackAt: now },
      submissionEvidence: {
        remoteId, verificationStatus: 'quarantined',
        verificationReason: 'force-direction-ambiguous', verificationAnswerWasSubmitted: false
      },
      resolution: { state: 'uncertain', retryable: false, reason: 'post-visible-verification-pending' }
    }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return Array.from({ length: 50 }, () => pending); },
      async listDueJobs() { throw new Error('a truncated marker scan must not select fresh work'); }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step, envelope: envelope(), env: {}, runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'readback-recovery-pending');
  assert.equal(result.actionId, pendingActionId);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(step.calls.length, 1);
});

test('preparation step resumes a durable prepared marker into the submit phase without readback', async () => {
  const step = durableStep();
  const calls = [];
  const preparedMarker = {
    ...marker,
    state: 'prepared',
    preparedAt: now,
    startedAt: null,
    usageReservationId: 'usage-reservation:one'
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [{ submission: preparedMarker, job, intent: { ...intent, workProfile: 'b' }, outcome: null }];
      },
      async listDueJobs() { throw new Error('prepared marker recovery must not reselect or redraft work'); }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'prepared');
  assert.equal(result.readbackOnlyRecovery, false);
  assert.equal(result.preparedPublicAction.actionId, actionId);
  assert.equal(result.preparedPublicAction.reservationId, 'usage-reservation:one');
  assert.equal(result.preparedPublicAction.kind, 'notification-reply');
  assert.equal(result.preparedPublicAction.utcDate, '2026-12-22');
  assert.equal(result.envelope.phase, 'public-submit');
  assert.equal(result.envelope.workUnit.recordId, actionId);
  assert.equal(result.envelope.workUnit.reservationId, 'usage-reservation:one');
  assert.deepEqual(calls, [['pending', 50]]);
});

test('Profile B defers a prepared Profile A comment marker without acquiring a lease', async () => {
  const step = durableStep();
  const calls = [];
  const leaseCalls = [];
  const preparedMarker = {
    ...marker,
    state: 'prepared',
    preparedAt: now,
    startedAt: null,
    usageReservationId: 'usage-reservation:one'
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return { ...heartbeatState(), activeRun: null }; },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [{ submission: preparedMarker, job, intent: { ...intent, workProfile: 'a' }, outcome: null }];
      },
      async listDueJobs() { throw new Error('Profile B must not reselect or submit prepared work'); }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async acquireHeartbeatLease(...args) {
          leaseCalls.push(args);
          return { acquired: true };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'profile-mismatch-deferred');
  assert.equal(result.reason, 'comment-profile-mismatch');
  assert.equal(result.nextAttemptAt, '2026-12-22T01:15:00.000Z');
  assert.equal(result.readbackOnlyRecovery, false);
  assert.equal(result.publicWrites, 0);
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(result.envelope.workUnit, null);
  assert.equal(result.envelope.publicWrites, 0);
  assert.deepEqual(calls, [['pending', 50]]);
  assert.deepEqual(leaseCalls, [], 'Profile B leaves the prepared marker untouched without acquiring a lease');
  assert.equal(step.calls.length, 1,
    'Profile B leaves the prepared marker untouched for the next Profile A heartbeat');
});

test('Profile B cannot submit a prepared post even though comment submissions are permitted', async () => {
  const step = durableStep();
  const postId = 'post:profile-b-forbidden';
  const post = {
    ...job,
    id: postId,
    kind: 'post',
    idempotencyKey: 'moltbook:post:profile-b-forbidden'
  };
  const postIntent = {
    ...intent,
    id: postId,
    kind: 'post',
    idempotencyKey: post.idempotencyKey
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async getJob(id) { assert.equal(id, postId); return post; },
      async getPublicActionIntent(id) { assert.equal(id, postId); return postIntent; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  await assert.rejects(() => runPublicActionSubmissionStep({
    step,
    envelope: envelope({
      phase: 'public-submit',
      workProfile: 'b',
      workUnit: { kind: 'public-submit', recordId: postId, reservationId: null }
    }),
    env: {},
    runtimeFactory: () => runtime
  }), /Profile B may submit comments and replies only/u);
  assert.equal(step.calls.length, 1);
});

test('public-submit step reloads the exact prepared intent and reservation, then submits once', async () => {
  const step = durableStep();
  const calls = [];
  let markerAfter = {
    ...marker, state: 'prepared', startedAt: null, preparedAt: now,
    usageReservationId: 'usage-reservation:one'
  };
  const preparedEnvelope = envelope({
    workProfile: 'b',
    phase: 'public-submit',
    workUnit: {
      kind: 'public-submit',
      recordId: actionId,
      reservationId: 'usage-reservation:one'
    },
    stepCount: 3
  });
  const runtime = {
    repository: {
      async getHeartbeatLeaseState() { calls.push(['lease-read']); return heartbeatState(); },
      async getHeartbeatState() { calls.push(['full-state-read']); return heartbeatState(); },
      async getJob(id) {
        calls.push(['get-job', id]);
        return job;
      },
      async getPublicActionIntent(id) {
        calls.push(['get-intent', id]);
        return intent;
      },
      async getPublicActionSubmission(id) {
        assert.equal(id, actionId);
        return markerAfter;
      }
    },
    ports: {
      clock: { now: (() => { let reads = 0; return () => new Date(Date.parse(now) + reads++ * 1000).toISOString(); })() },
      storage: {
        async savePublicActionPreparation(id, preparedAt, reservationId) {
          calls.push(['prepare-marker', id, reservationId]);
          return { status: 'already-prepared', submission: markerAfter };
        },
        async beginPublicActionSubmission(id, startedAt, reservationId) {
          calls.push(['begin-marker', id, reservationId]);
          markerAfter = {
            ...marker, state: 'started', startedAt,
            usageReservationId: reservationId, receipt: null
          };
          return { status: 'started', submission: markerAfter };
        },
        async savePublicActionSubmissionReceipt(id, receipt, savedAt) {
          calls.push(['save-receipt', id, receipt.transportOutcome, savedAt]);
          markerAfter = { ...markerAfter, state: 'receipt-saved', receipt };
          return true;
        }
      },
      platform: {
        async submit(action) {
          calls.push(['POST', action.id, action.payload.text]);
          return {
            accepted: true,
            verified: true,
            verificationStatus: 'verified',
            remoteId: 'remote-comment-one'
          };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };

  const result = await runPublicActionSubmissionStep({
    step,
    envelope: preparedEnvelope,
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'submitted');
  assert.equal(result.actionId, actionId);
  assert.equal(result.transportOutcome, 'accepted');
  assert.equal(result.submissionMarkerStatus, 'started');
  assert.equal(result.receiptSaved, true);
  assert.equal(result.publicWrites, 1);
  assert.equal(result.envelope.phase, 'public-readback');
  assert.equal(result.envelope.workUnit.recordId, actionId);
  assert.equal(result.envelope.publicWrites, 1);
  assert.equal(result.envelope.lastPublicWriteAt, markerAfter.startedAt);
  assert.equal(result.heartbeatState.lastPublicWriteAt, markerAfter.startedAt);
  assert.equal(result.heartbeatState.notificationReplyActionsByHeartbeat.count, 1);
  assert.equal(JSON.stringify(result.envelope).includes('A public reply.'), false);
  assert.ok(calls.some(call => call[0] === 'begin-marker' &&
    call[1] === actionId && call[2] === 'usage-reservation:one'));
  assert.ok(calls.some(call => call[0] === 'save-receipt' &&
    call[1] === actionId && call[2] === 'accepted'));
  assert.equal(calls.filter(call => call[0] === 'POST').length, 1);
  assert.equal(calls.filter(call => call[0] === 'lease-read').length, 2,
    'preflight and comment submission use the one-read lease accessor');
  assert.equal(calls.filter(call => call[0] === 'full-state-read').length, 0,
    'comment submission does not refresh the unrelated daily post-count ledger');
  assert.equal(step.calls[0].options.retries.limit, 0);

  const replay = await runPublicActionSubmissionStep({
    step,
    envelope: preparedEnvelope,
    env: {},
    runtimeFactory: () => runtime
  });
  assert.deepEqual(replay, result);
  assert.equal(calls.filter(call => call[0] === 'POST').length, 1);
});


test('public-submit keeps the full daily post-count read and defers at the five-post limit', async () => {
  const step = durableStep();
  const calls = [];
  const day = now.slice(0, 10);
  const postJob = { ...job, kind: 'post', payload: { text: 'A scheduled original post.' } };
  const postIntent = { ...intent, kind: 'post', payload: postJob.payload, workProfile: 'a' };
  const postMarker = {
    ...marker, actionId, jobId: postJob.id, idempotencyKey: postIntent.idempotencyKey,
    state: 'prepared', preparedAt: now, startedAt: null, usageReservationId: null
  };
  const runtime = {
    repository: {
      async getHeartbeatLeaseState() { calls.push('lease'); return heartbeatState(); },
      async getHeartbeatState() {
        calls.push('full');
        return {
          ...heartbeatState(),
          postCountReadbackStatusByUtcDate: { [day]: 'available' },
          postCountByUtcDate: { [day]: 5 }
        };
      },
      async getJob(id) { assert.equal(id, actionId); return postJob; },
      async getPublicActionIntent(id) { assert.equal(id, actionId); return postIntent; },
      async getPublicActionSubmission(id) { assert.equal(id, actionId); return postMarker; },
      async updateJob(updated) { calls.push(['update-job', updated.reason]); return true; }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async beginPublicActionSubmission() { throw new Error('post at daily limit must not start'); },
        async savePublicActionSubmissionReceipt() { throw new Error('post at daily limit must not save a receipt'); }
      },
      platform: { async submit() { calls.push('POST'); throw new Error('post at daily limit must not submit'); } }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'a' })
  };
  const result = await runPublicActionSubmissionStep({
    step,
    envelope: envelope({
      workProfile: 'a', phase: 'public-submit',
      workUnit: { kind: 'public-submit', recordId: actionId, reservationId: null },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  });
  assert.equal(result.status, 'deferred-before-submission');
  assert.equal(calls.filter(call => call === 'lease').length, 2);
  assert.equal(calls.filter(call => call === 'full').length, 1,
    'original posts retain the authoritative daily attempt-count read');
  assert.deepEqual(calls.filter(call => Array.isArray(call) && call[0] === 'update-job'),
    [['update-job', 'utc-daily-post-limit-reached']]);
  assert.equal(calls.includes('POST'), false);
});
test('public-submit step fails closed when its prepared marker is missing', async () => {
  const calls = [];
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async getJob() { return job; },
      async getPublicActionIntent() { return intent; },
      async getPublicActionSubmission() { return null; }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async beginPublicActionSubmission() {
          calls.push(['begin-marker']);
          throw new Error('prepared public-action submission marker is missing or conflicts');
        },
        async savePublicActionSubmissionReceipt() {
          calls.push(['save-receipt']);
          throw new Error('a missing preparation marker must never authorise a receipt');
        }
      },
      platform: {
        async submit() {
          calls.push(['POST']);
          throw new Error('a missing preparation marker must never authorise POST');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  await assert.rejects(
    runPublicActionSubmissionStep({
      step: durableStep(),
      envelope: envelope({
        phase: 'public-submit',
        workUnit: { kind: 'public-submit', recordId: actionId, reservationId: 'usage-reservation:one' },
        stepCount: 3
      }),
      env: {},
      runtimeFactory: () => runtime
    }),
    /prepared public-action submission marker is missing or conflicts/
  );
  assert.deepEqual(calls, [], 'the marker check must stop before marker creation or POST');
});

test('a same-wake started marker remains recoverable when the fresh-write readback reserve is exhausted', async () => {
  const step = durableStep();
  const calls = [];
  const state = {
    ...heartbeatState(),
    notificationReplyActionsByHeartbeat: { heartbeatId, count: 2 }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async getJob() { return job; },
      async getPublicActionIntent() { return intent; },
      async getPublicActionSubmission() {
        return { ...marker, usageReservationId: 'usage-reservation:one' };
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation() {
          return { status: 'already-started', submission: marker };
        },
        async beginPublicActionSubmission(id, startedAt, reservationId) {
          calls.push(['begin-marker', id, reservationId]);
          return { status: 'already-started', submission: {
            ...marker, startedAt: marker.startedAt, usageReservationId: reservationId
          } };
        },
        async savePublicActionSubmissionReceipt() {
          calls.push(['save-receipt']);
          return true;
        }
      },
      platform: {
        async submit() {
          calls.push(['POST']);
          throw new Error('an existing started marker must never POST again');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 7 } })
  };
  const result = await runPublicActionSubmissionStep({
    step,
    envelope: envelope({
      phase: 'public-submit',
      workUnit: { kind: 'public-submit', recordId: actionId, reservationId: 'usage-reservation:one' },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.submissionMarkerStatus, 'already-started');
  assert.equal(result.transportOutcome, 'unknown-before-recovery');
  assert.equal(result.publicWrites, 1, 'the marker began inside this heartbeat, so its original attempt remains charged');
  assert.equal(result.envelope.subrequestBudgetSnapshot.lanes['public-actions'].used, 1);
  assert.equal(state.notificationReplyActionsByHeartbeat.count, 3, 'the original same-wake attempt is charged exactly once');
  assert.equal(state.lastPublicWriteAt, now, 'the original same-wake attempt retains its write timestamp');
  assert.equal(result.envelope.phase, 'public-readback');
  assert.equal(calls.some(call => call[0] === 'POST'), false);
  assert.equal(calls.some(call => call[0] === 'save-receipt'), false);
});


test('a prior-wake started marker does not consume the current heartbeat action allowance', async () => {
  const step = durableStep();
  const calls = [];
  const priorMarker = { ...marker, startedAt: '2026-12-22T00:15:10.000Z' };
  const state = {
    ...heartbeatState(),
    notificationReplyActionsByHeartbeat: { heartbeatId, count: 2 }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async getJob() { return job; },
      async getPublicActionIntent() { return intent; },
      async getPublicActionSubmission() {
        return { ...priorMarker, usageReservationId: 'usage-reservation:one' };
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation() {
          return { status: 'already-started', submission: priorMarker };
        },
        async beginPublicActionSubmission(id, startedAt, reservationId) {
          calls.push(['begin-marker', id, reservationId]);
          return { status: 'already-started', submission: {
            ...priorMarker, usageReservationId: reservationId
          } };
        },
        async savePublicActionSubmissionReceipt() {
          calls.push(['save-receipt']);
          return true;
        }
      },
      platform: {
        async submit() {
          calls.push(['POST']);
          throw new Error('a prior-wake marker must never POST again');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionSubmissionStep({
    step,
    envelope: envelope({
      phase: 'public-submit',
      workUnit: { kind: 'public-submit', recordId: actionId, reservationId: 'usage-reservation:one' },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.submissionMarkerStatus, 'already-started');
  assert.equal(result.transportOutcome, 'unknown-before-recovery');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.envelope.subrequestBudgetSnapshot.lanes['public-actions'].used, 0);
  assert.equal(state.notificationReplyActionsByHeartbeat.count, 2);
  assert.equal(state.lastPublicWriteAt, '2026-12-22T00:30:30.000Z');
  assert.equal(result.envelope.phase, 'public-readback');
  assert.equal(calls.some(call => call[0] === 'POST'), false);
  assert.equal(calls.some(call => call[0] === 'save-receipt'), false);
});


test('accepted POST before receipt checkpoint replays through the started marker without a second POST', async () => {
  const saved = new Map();
  const submissionStartedAt = '2026-12-22T00:45:10.000Z';
  let crashAfterFirstCallback = true;
  const step = {
    calls: [],
    async do(name, options, callback) {
      this.calls.push({ name, options });
      if (saved.has(name)) return saved.get(name);
      const value = await callback();
      if (crashAfterFirstCallback) {
        crashAfterFirstCallback = false;
        throw new Error('simulated Workflow checkpoint loss after accepted POST');
      }
      saved.set(name, value);
      return value;
    }
  };
  let markerAfter = {
    ...marker, state: 'prepared', startedAt: null, preparedAt: now,
    usageReservationId: 'usage-reservation:one'
  };
  let begins = 0;
  let posts = 0;
  let receiptAttempts = 0;
  let runtimeCalls = 0;
  const runtimeFactory = () => {
    const call = runtimeCalls++;
    const state = heartbeatState();
    return {
      repository: {
        async getHeartbeatState() { return state; },
        async getJob(id) { assert.equal(id, actionId); return job; },
        async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
        async getPublicActionSubmission(id) { assert.equal(id, actionId); return markerAfter; }
      },
      ports: {
        clock: { now: () => submissionStartedAt },
        storage: {
          async savePublicActionPreparation() {
            return markerAfter?.state === 'prepared'
              ? { status: 'already-prepared', submission: markerAfter }
              : { status: 'already-started', submission: markerAfter };
          },
          async beginPublicActionSubmission(id, startedAt, reservationId) {
            begins += 1;
            if (markerAfter?.state === 'prepared') {
              markerAfter = {
                ...markerAfter,
                state: 'started',
                startedAt,
                usageReservationId: reservationId,
                receipt: null
              };
              return { status: 'started', submission: markerAfter };
            }
            return { status: 'already-started', submission: markerAfter };
          },
          async savePublicActionSubmissionReceipt() {
            receiptAttempts += 1;
            throw new Error('simulated receipt-store outage after Moltbook accepted the POST');
          }
        },
        platform: {
          async submit() {
            posts += 1;
            return { accepted: true, status: 201, remoteId: 'accepted-before-receipt' };
          }
        }
      },
      getSubrequestBudgetSnapshot: () => call === 1
        ? snapshot({ used: { 'public-actions': 1 } })
        : snapshot()
    };
  };
  const args = {
    step,
    envelope: envelope({
      phase: 'public-submit',
      workUnit: { kind: 'public-submit', recordId: actionId, reservationId: 'usage-reservation:one' },
      stepCount: 3
    }),
    env: {},
    runtimeFactory
  };

  await assert.rejects(
    runPublicActionSubmissionStep(args),
    /simulated Workflow checkpoint loss after accepted POST/
  );
  const replay = await runPublicActionSubmissionStep(args);

  assert.equal(posts, 1, 'an accepted but uncheckpointed POST must never be sent twice');
  assert.equal(begins, 2, 'the durable marker is checked again on replay');
  assert.equal(receiptAttempts, 1, 'replay must not overwrite the first writer receipt');
  assert.equal(replay.status, 'readback-recovery-pending');
  assert.equal(replay.envelope.phase, 'public-readback');
  assert.equal(replay.envelope.publicWrites, 1);
  assert.equal(replay.envelope.subrequestBudgetSnapshot.lanes['public-actions'].used, 1,
    'the uncertain original request is conservatively charged after Workflow replay');
  assert.equal(JSON.stringify(replay.envelope).includes('A public reply.'), false);
  assert.equal(step.calls[0].options.retries.limit, 0);
});

test('public-submit deadline persists a no-send outcome, releases usage and defers without POST', async () => {
  const state = heartbeatState();
  state.activeRun.leaseExpiresAt = '2026-12-22T04:00:00.000Z';
  let storedOutcome = null;
  let updatedJob = null;
  let settled = 0;
  let posted = 0;
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async getJob() { return job; },
      async getPublicActionIntent() { return intent; },
      async getPublicActionSubmission() {
        return { ...marker, state: 'prepared', startedAt: null, preparedAt: now,
          usageReservationId: 'usage-reservation:one' };
      },
      async updateJob(value) { updatedJob = value; return true; }
    },
    ports: {
      clock: { now: () => '2026-12-22T03:00:00.000Z' },
      storage: {
        async getPublicOutcome() { return storedOutcome; },
        async recordOutcome(value) { storedOutcome = value; return true; },
        async settleUsage(id, amount) { assert.equal(id, 'usage-reservation:one'); assert.equal(amount, 0); settled += 1; return true; },
        async beginPublicActionSubmission() { throw new Error('deadline must prevent marker transition'); },
        async savePublicActionSubmissionReceipt() { throw new Error('deadline must prevent receipt creation'); },
        async completePublicActionSubmissionReadback(id, resolution, at) {
          assert.equal(id, actionId);
          assert.equal(resolution.state, 'not-visible');
          assert.equal(at, '2026-12-22T03:00:00.000Z');
          return { status: 'completed' };
        }
      },
      ledger: {},
      platform: {
        async submit() { posted += 1; throw new Error('deadline must prevent POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionSubmissionStep({
    step: durableStep(),
    envelope: envelope({
      phase: 'public-submit',
      workUnit: { kind: 'public-submit', recordId: actionId, reservationId: 'usage-reservation:one' },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'deferred-before-submission');
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(result.envelope.publicWrites, 0);
  assert.equal(updatedJob.state, 'deferred');
  assert.equal(storedOutcome.transportOutcome, 'not-sent');
  assert.equal(storedOutcome.publicReadback, 'not-visible');
  assert.equal(settled, 1);
  assert.equal(posted, 0);
});

test('readback step recovers an orphaned running intent without a marker or prior outcome', async () => {
  const step = durableStep();
  const calls = [];
  let savedOutcome = null;
  let savedJob = job;
  const reservation = { id: 'usage-reservation:orphaned', jobId: actionId, bucket: 'notificationReplies', status: 'pending' };
  const repository = {
    async getPublicActionSubmission(id) { assert.equal(id, actionId); return null; },
    async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
    async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
    async getJob(id) { assert.equal(id, actionId); return savedJob; },
    async getHeartbeatState() { return heartbeatState(); },
    async updateJob(updated) { savedJob = updated; return true; }
  };
  const storage = {
    async getPendingUsageReservationForJob(id, bucket) {
      assert.equal(id, actionId);
      assert.equal(bucket, 'notificationReplies');
      return { status: 'found', reservation };
    },
    async markUsageUncertain(id) {
      calls.push(['mark-uncertain', id]);
      assert.equal(id, reservation.id);
      return true;
    },
    async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
    async recordOutcome(outcome) {
      calls.push(['record-outcome', outcome.transportOutcome, outcome.resolution.state]);
      savedOutcome = { ...outcome, recordedAt: now };
      return true;
    },
    async updateJob(updated) { savedJob = updated; return true; }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage,
      platform: {
        async readPublic(id, savedIntent, submission) {
          calls.push(['GET', id]);
          assert.equal(savedIntent.id, actionId);
          assert.equal(submission.usageReservationId, reservation.id);
          return {
            available: false,
            visible: false,
            verificationStatus: 'unknown',
            evidence: 'temporary-readback-unavailable',
            readbackAt: now
          };
        },
        async submit() {
          calls.push(['POST']);
          throw new Error('orphaned-intent recovery must never submit');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'readback-recovery': 1 } })
  };

  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.job.state, 'deferred');
  assert.equal(result.pendingHeartbeatCompletion.finalStatus, 'deferred');
  assert.equal(result.envelope.subrequestBudgetSnapshot.lanes['authoritative-readback'].used, 0,
    'GET-only recovery must not consume the immediate-readback reserve for fresh public writes');
  assert.equal(result.envelope.subrequestBudgetSnapshot.lanes['readback-recovery'].used, 1,
    'every public-action kind uses the separately reserved recovery lane');
  assert.equal(calls.filter(call => call[0] === 'GET').length, 1);
  assert.equal(calls.filter(call => call[0] === 'POST').length, 0);
  assert.ok(calls.some(call => call[0] === 'record-outcome' &&
    call[1] === 'unknown-before-recovery' && call[2] === 'uncertain'));
  assert.ok(calls.some(call => call[0] === 'mark-uncertain' && call[1] === reservation.id));
  assert.equal(savedOutcome.submissionEvidence.usageReservationId, reservation.id);
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(step.calls[0].options.retries.limit, 0);
});

test('a readback rejected before network send does not consume an exhausted recovery lane or fail the Workflow', async () => {
  const step = durableStep();
  const calls = [];
  const remoteId = 'remote-recovery-budget-at-limit';
  const receiptMarker = {
    ...marker,
    state: 'receipt-saved',
    receipt: {
      transportOutcome: 'accepted',
      submissionResult: {
        accepted: true,
        status: 201,
        remoteId,
        remoteKind: 'comment',
        verificationStatus: 'verified',
        verified: true,
        published: true
      }
    }
  };
  let savedOutcome = null;
  let savedJob = { ...job, state: 'running' };
  const repository = {
    async getPublicActionSubmission(id) { assert.equal(id, actionId); return receiptMarker; },
    async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
    async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
    async getJob(id) { assert.equal(id, actionId); return savedJob; },
    async completePublicActionSubmissionReadback() { return { status: 'completed' }; },
    async getHeartbeatState() { return heartbeatState(); }
  };
  const storage = {
    async recordOutcome(outcome) {
      savedOutcome = { ...outcome, recordedAt: now };
      calls.push(['record-outcome', outcome.publicReadback]);
      return true;
    },
    async updateJob(updated) {
      savedJob = updated;
      calls.push(['update-job', updated.state]);
      return true;
    },
    async completePublicActionSubmissionReadback(id, resolution) {
      calls.push(['complete-marker', id, resolution.state]);
      return { status: 'completed' };
    }
  };
  const exhausted = new Error('Protected external subrequest lane exhausted (readback-recovery).');
  exhausted.code = 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED';
  exhausted.notSent = true;
  const usedAtLimit = snapshot({ used: { 'readback-recovery': 8 } });
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage,
      platform: {
        async readPublic() {
          calls.push(['blocked-readback']);
          throw exhausted;
        },
        async submit() {
          calls.push(['POST']);
          throw new Error('GET-only recovery must never submit');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => usedAtLimit
  };
  const current = createHeartbeatWorkflowEnvelope({
    ...envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 3
    }),
    subrequestBudgetSnapshot: usedAtLimit
  });

  const result = await runPublicActionReadbackStep({
    step,
    envelope: current,
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.readbackPerformed, false,
    'a budget rejection marked notSent did not consume a public read request');
  assert.equal(result.job.state, 'held',
    'uncertain public content remains held while readback is unavailable');
  assert.equal(result.envelope.subrequestBudgetSnapshot.lanes['readback-recovery'].used, 8,
    'the already-exhausted lane remains at its exact limit');
  assert.equal(result.envelope.subrequestBudgetSnapshot.lanes['readback-recovery'].remaining, 0);
  assert.equal(calls.some(call => call[0] === 'POST'), false);
  assert.deepEqual(calls.map(call => call[0]), [
    'blocked-readback', 'update-job'
  ], 'the rejected-before-send recovery only updates the held job; it records no extra readback or public submission');
});

test('readback step recovers a queued intent after reservation-before-job-state crash with GET only', async () => {
  const step = durableStep();
  const calls = [];
  let savedOutcome = null;
  let savedJob = { ...job, state: 'queued' };
  const reservation = { id: 'usage-reservation:queued-orphan', jobId: actionId, bucket: 'notificationReplies', status: 'pending' };
  const repository = {
    async getPublicActionSubmission() { return null; },
    async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
    async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
    async getJob(id) { assert.equal(id, actionId); return savedJob; },
    async getHeartbeatState() { return heartbeatState(); },
    async updateJob(updated) { savedJob = updated; return true; }
  };
  const storage = {
    async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
    async getPendingUsageReservationForJob(id, bucket) {
      assert.equal(id, actionId);
      assert.equal(bucket, 'notificationReplies');
      return { status: 'found', reservation };
    },
    async markUsageUncertain(id) { calls.push(['mark-uncertain', id]); return true; },
    async recordOutcome(outcome) { savedOutcome = { ...outcome, recordedAt: now }; return true; },
    async updateJob(updated) { savedJob = updated; return true; }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage,
      platform: {
        async readPublic(id, savedIntent, submission) {
          calls.push(['GET', id]);
          assert.equal(savedIntent.id, actionId);
          assert.equal(submission.usageReservationId, reservation.id);
          return { available: false, visible: false, verificationStatus: 'unknown',
            evidence: 'temporary-readback-unavailable', readbackAt: now };
        },
        async submit() { calls.push(['POST']); throw new Error('orphaned preparation must never POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 1 } })
  };
  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({ phase: 'public-readback', workUnit: { kind: 'public-readback', recordId: actionId }, stepCount: 3 }),
    env: {},
    runtimeFactory: () => runtime
  });
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.job.state, 'deferred');
  assert.equal(calls.filter(call => call[0] === 'GET').length, 1);
  assert.equal(calls.filter(call => call[0] === 'POST').length, 0);
  assert.ok(calls.some(call => call[0] === 'mark-uncertain' && call[1] === reservation.id));
  assert.equal(savedOutcome.submissionEvidence.usageReservationId, reservation.id);
  assert.equal(step.calls[0].options.retries.limit, 0);
});

test('readback step recovers a queued intent saved before reservation with GET only', async () => {
  const step = durableStep();
  const calls = [];
  let savedOutcome = null;
  let savedJob = { ...job, state: 'queued' };
  const repository = {
    async getPublicActionSubmission() { return null; },
    async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
    async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
    async getJob(id) { assert.equal(id, actionId); return savedJob; },
    async getHeartbeatState() { return heartbeatState(); },
    async updateJob(updated) { savedJob = updated; return true; }
  };
  const storage = {
    async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
    async getPendingUsageReservationForJob(id, bucket) {
      assert.equal(id, actionId);
      assert.equal(bucket, 'notificationReplies');
      return { status: 'not-found', reservation: null };
    },
    async recordOutcome(outcome) { savedOutcome = { ...outcome, recordedAt: now }; return true; },
    async updateJob(updated) { savedJob = updated; return true; }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage,
      platform: {
        async readPublic(id, savedIntent, submission) {
          calls.push(['GET', id]);
          assert.equal(savedIntent.id, actionId);
          assert.equal(submission?.usageReservationId, undefined);
          return { available: false, visible: false, verificationStatus: 'unknown',
            evidence: 'temporary-readback-unavailable', readbackAt: now };
        },
        async submit() { calls.push(['POST']); throw new Error('pre-reservation recovery must never POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 1 } })
  };
  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({ phase: 'public-readback', workUnit: { kind: 'public-readback', recordId: actionId }, stepCount: 3 }),
    env: {},
    runtimeFactory: () => runtime
  });
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.job.state, 'deferred');
  assert.equal(calls.filter(call => call[0] === 'GET').length, 1);
  assert.equal(calls.filter(call => call[0] === 'POST').length, 0);
  assert.equal(savedOutcome.submissionEvidence?.usageReservationId, undefined);
  assert.equal(step.calls[0].options.retries.limit, 0);
});

test('readback step recovers a started marker with GET only and checkpoints heartbeat completion', async () => {
  const step = durableStep();
  const calls = [];
  let savedOutcome = null;
  let savedJob = job;
  const repository = {
    async getPublicActionSubmission(id) {
      assert.equal(id, actionId);
      return marker;
    },
    async getPublicActionIntent(id) {
      assert.equal(id, actionId);
      return intent;
    },
    async getPublicOutcome(id) {
      assert.equal(id, actionId);
      return savedOutcome;
    },
    async getJob(id) {
      assert.equal(id, actionId);
      return savedJob;
    },
    async getHeartbeatLeaseState() { calls.push('lease-state'); return heartbeatState(); },
    async getHeartbeatState() { calls.push('full-state'); throw new Error('matching workflow state must avoid a daily post-count refresh'); },
    async completePublicActionSubmissionReadback(id, resolution) {
      calls.push(['complete-marker', id, resolution.state]);
      return { status: resolution.state === 'uncertain' ? 'pending' : 'completed' };
    }
  };
  const storage = {
    async getPublicActionSubmission() { return marker; },
    async getPublicOutcome(id) {
      assert.equal(id, actionId);
      return savedOutcome;
    },
    async recordOutcome(outcome) {
      calls.push(['record-outcome', outcome.transportOutcome, outcome.resolution.state]);
      savedOutcome = { ...outcome, recordedAt: now };
      return true;
    },
    async completePublicActionSubmissionReadback(id, resolution) {
      calls.push(['complete-marker', id, resolution.state]);
      return { status: resolution.state === 'uncertain' ? 'pending' : 'completed' };
    },
    async updateJob(updated) {
      savedJob = updated;
      return true;
    }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage,
      platform: {
        async readPublic(actionId) {
          calls.push(['GET', actionId]);
          return {
            available: true,
            visible: false,
            threadListed: true,
            verificationStatus: 'unknown',
            evidence: 'thread-readback-did-not-find-the-comment',
            readbackAt: now
          };
        },
        async submit() {
          calls.push(['POST']);
          throw new Error('readback recovery must never submit');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 1 } })
  };

  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 2
    }),
    env: {},
    heartbeatState: heartbeatState(),
    runtimeFactory: () => runtime
  });

  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.resolution.state, 'uncertain');
  assert.equal(result.pendingHeartbeatCompletion.finalStatus, 'deferred');
  assert.equal(result.heartbeatState.activeRun.runId, heartbeatId);
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(calls.some(call => call[0] === 'POST'), false);
  assert.equal(calls.filter(call => call[0] === 'GET').length, 1);
  assert.equal(calls.filter(call => call === 'lease-state').length, 1);
  assert.equal(calls.filter(call => call === 'full-state').length, 0);
  assert.ok(calls.some(call => call[0] === 'record-outcome' &&
    call[1] === 'unknown-before-recovery' && call[2] === 'uncertain'));
  assert.equal(step.calls[0].options.retries.limit, 0);

  const replay = await runPublicActionReadbackStep({
    step,
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 2
    }),
    env: {},
    runtimeFactory() { throw new Error('durable readback replay must reuse the saved GET result'); }
  });
  assert.deepEqual(replay, result);
  assert.equal(calls.filter(call => call[0] === 'GET').length, 1);
});


test('public-action preparation preserves readback recovery evidence returned by the community executor', async () => {
  const step = durableStep();
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return [{ id: 'follow-recovery', kind: 'follow-agent', state: 'queued' }]; }
    },
    ports: {
      clock: { now: () => now },
      platform: { async submit() { throw new Error('follow uses community executor'); } }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 1 } })
  };
  const evidence = {
    visible: true,
    verificationStatus: 'not-required',
    readbackSource: 'public-agent-profile',
    readbackAt: now
  };
  const recovery = {
    jobId: 'thread-recovery-1',
    kind: 'thread-participation',
    jobState: 'completed',
    publicReadback: 'visible',
    publicVerificationStatus: 'verified',
    resolution: { state: 'visible' },
    publicReadbackEvidence: { ...evidence, verificationStatus: 'verified' }
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => ({
      status: 'sent',
      job: { id: 'follow-recovery', kind: 'follow-agent', state: 'completed' },
      publicWrites: 1,
      publicReadback: 'visible',
      publicVerificationStatus: 'not-required',
      publicReadbackEvidence: evidence,
      readbackRecoveries: [recovery],
      heartbeatState: heartbeatState(),
      subrequestBudgetSnapshot: snapshot({ used: { 'authoritative-readback': 1 } })
    })
  });
  assert.equal(result.publicReadbackEvidence.readbackSource, 'public-agent-profile');
  assert.equal(result.publicVerificationStatus, 'not-required');
  assert.equal(result.readbackRecoveries.length, 1);
  assert.equal(result.readbackRecoveries[0].jobId, 'thread-recovery-1');
  assert.equal(result.readbackRecoveries[0].publicReadbackEvidence.verificationStatus, 'verified');
});

test('public-action preparation routes follows through the reservation-backed Profile A executor', async () => {
  const step = durableStep();
  const calls = [];
  const followJob = {
    id: 'follow-one',
    idempotencyKey: 'moltbook:follow-one',
    priority: 6,
    kind: 'follow-agent',
    sourceId: 'agent-one',
    state: 'queued',
    attempt: 0,
    payload: { agentId: 'agent-one', agentName: 'Agent One' },
    scheduledAt,
    createdAt: scheduledAt,
    reason: 'eligible-follow'
  };
  let runnerInput = null;
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() {
        calls.push('due-jobs');
        return [followJob];
      }
    },
    ports: {
      clock: { now: () => now },
      platform: {
        async submit() {
          calls.push('generic-public-action-submit');
          throw new Error('follows must use the reservation-backed community executor');
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 1 } })
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      runnerInput = input;
      return {
        status: 'sent',
        job: followJob,
        resolution: { state: 'uncertain', retryable: false, reason: 'follow-readback-unavailable' },
        transportOutcome: 'accepted',
        publicReadback: 'unavailable',
        publicWrites: 1,
        readbackOnlyRecovery: false,
        lastPublicWriteAt: now,
        pendingHeartbeatCompletion: null,
        heartbeatState: heartbeatState()
      };
    }
  });
  assert.deepEqual(runnerInput.jobs.map(item => item.kind), ['follow-agent']);
  assert.equal(runnerInput.workProfile, 'a');
  assert.equal(runnerInput.deferPublicSubmissionToCoordinator, true);
  assert.equal(result.status, 'sent');
  assert.equal(result.publicWrites, 1);
  assert.equal(result.envelope.publicWrites, 1);
  assert.equal(result.envelope.phase, 'notification-page',
    'community executor owns the authoritative readback; uncertain follow recovery must be GET-only');
  assert.deepEqual(calls, ['due-jobs']);
});


test('definitive GET recovery closes its durable submission marker in the same Workflow step', async () => {
  const step = durableStep();
  const calls = [];
  const followJob = {
    ...job,
    kind: 'notification-reply',
    payload: { postId: intent.sourceId, parentCommentId: 'parent-one', text: 'A public reply.' }
  };
  const followIntent = { ...intent, kind: 'notification-reply', payload: followJob.payload };
  let savedOutcome = null;
  let savedJob = followJob;
  const repository = {
    async getPublicActionSubmission(id) { assert.equal(id, actionId); return marker; },
    async getPublicActionIntent(id) { assert.equal(id, actionId); return followIntent; },
    async getPublicOutcome(id) { return savedOutcome; },
    async getJob(id) { return savedJob; },
    async getHeartbeatState() { return heartbeatState(); },
    async completePublicActionSubmissionReadback(id, resolution) {
      calls.push(['complete-marker', id, resolution.state]);
      return { status: 'completed' };
    }
  };
  const storage = {
    async getPublicActionSubmission(id) { assert.equal(id, actionId); return marker; },
    async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
    async recordOutcome(outcome) {
      calls.push(['record-outcome', outcome.resolution.state]);
      savedOutcome = { ...outcome, recordedAt: now };
      return true;
    },
    async completePublicActionSubmissionReadback(id, resolution) {
      calls.push(['complete-marker', id, resolution.state]);
      return { status: 'completed' };
    },
    async updateJob(updated) {
      savedJob = updated;
      calls.push(['update-job', updated.state]);
      return true;
    }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage,
      platform: {
        async readPublic(id) {
          calls.push(['GET', id]);
          return {
            available: true,
            visible: true,
            verified: true,
            verificationStatus: 'verified',
            threadListed: true,
            readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
            renderedVerificationStatus: 'verified',
            renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'remote-comment-one', found: true, verified: true },
            remoteId: 'remote-comment-one',
            evidence: 'public-thread-comment-and-rendered-green-badge-readback-confirmed'
          };
        },
        async submit() { throw new Error('readback recovery must never POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ used: { 'authoritative-readback': 1 } })
  };

  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 2
    }),
    env: {},
    pendingHeartbeatCompletion: {
      finishedAt: now,
      finalStatus: 'deferred',
      completionReason: 'public-readback-pending',
      deadlineReached: false
    },
    runtimeFactory: () => runtime
  });

  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.pendingHeartbeatCompletion.finalStatus, 'processed');
  assert.deepEqual(calls, [
    ['GET', actionId],
    ['record-outcome', 'visible'],
    ['update-job', 'completed'],
    ['complete-marker', actionId, 'visible']
  ]);
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(step.calls[0].options.retries.limit, 0);
});


test('readback rejects a submission marker whose job identity conflicts with the saved intent', async () => {
  let readbackCalls = 0;
  const wrongMarker = { ...marker, jobId: 'different-public-action-job' };
  const runtime = {
    repository: {
      async getPublicActionSubmission(id) { assert.equal(id, actionId); return wrongMarker; },
      async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
      async getPublicOutcome(id) { assert.equal(id, actionId); return null; },
      async getJob(id) { assert.equal(id, wrongMarker.jobId); return { ...job, id }; },
      async getHeartbeatState() { return heartbeatState(); }
    },
    ports: {
      clock: { now: () => now },
      platform: {
        async readPublic() { readbackCalls += 1; throw new Error('mismatched identity must fail before GET'); },
        async submit() { throw new Error('readback recovery must never POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  await assert.rejects(runPublicActionReadbackStep({
    step: durableStep(),
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  }), /public-action readback job and saved intent do not match exactly/);
  assert.equal(readbackCalls, 0);
});

test('a terminal saved outcome with an exact rendered comment card is published without its green badge or another GET', async () => {
  const step = durableStep();
  const calls = [];
  let savedJob = { ...job, state: 'running' };
  const markerWithUsage = { ...marker, usageReservationId: 'usage-terminal-one' };
  const existingOutcome = {
    actionId,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true,
      visible: true,
      remoteId: 'remote-terminal-one',
      verificationStatus: 'unknown',
      threadListed: false,
      profileListed: false,
      readbackSource: 'public-post-page-html',
      renderedVerificationStatus: 'unverified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', found: true, verified: false,
        commentId: 'remote-terminal-one'
      }
    },
    submissionEvidence: {
      remoteId: 'remote-terminal-one',
      verified: true,
      verificationStatus: 'verified',
      usageReservationId: 'usage-terminal-one'
    },
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  };
  const repository = {
    async getPublicActionSubmission(id) { assert.equal(id, actionId); return markerWithUsage; },
    async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
    async getPublicOutcome(id) { assert.equal(id, actionId); return existingOutcome; },
    async getJob(id) { assert.equal(id, actionId); return savedJob; },
    async getHeartbeatState() { return heartbeatState(); },
    async updateJob(updated) {
      savedJob = updated;
      calls.push(['update-job', updated.state]);
      return true;
    },
    async completePublicActionSubmissionReadback(id, resolution) {
      calls.push(['complete-marker', id, resolution.state]);
      return { status: 'completed' };
    }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage: {
        async settleUsage(id, actual, options) {
          calls.push(['settle-usage', id, actual, options.usageSource]);
          return true;
        }
      },
      platform: {
        async readPublic() { calls.push(['GET']); throw new Error('terminal outcome needs no GET'); },
        async submit() { calls.push(['POST']); throw new Error('terminal outcome must never POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.deepEqual(calls, [
    ['settle-usage', 'usage-terminal-one', 1, 'measured'],
    ['update-job', 'completed'],
    ['complete-marker', actionId, 'visible']
  ]);
  assert.equal(result.pendingHeartbeatCompletion.finalStatus, 'processed');
  assert.equal(result.envelope.phase, 'notification-page');
});


test('a held job with a definitive not-visible outcome closes its marker without a held-to-held transition', async () => {
  const step = durableStep();
  const calls = [];
  const heldJob = { ...job, state: 'held', reason: 'platform-rejected' };
  const existingOutcome = {
    actionId,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'rejected',
    publicReadback: 'not-visible',
    publicReadbackEvidence: { available: false, visible: false, verificationStatus: 'unknown' },
    submissionEvidence: null,
    resolution: { state: 'not-visible', retryable: false, reason: 'platform-rejected' }
  };
  const repository = {
    async getPublicActionSubmission() { return marker; },
    async getPublicActionIntent() { return intent; },
    async getPublicOutcome() { return existingOutcome; },
    async getJob() { return heldJob; },
    async getHeartbeatState() { return heartbeatState(); },
    async updateJob() {
      calls.push(['unexpected-update-job']);
      return true;
    },
    async completePublicActionSubmissionReadback(id, resolution) {
      calls.push(['complete-marker', id, resolution.state]);
      return { status: 'completed' };
    }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      platform: {
        async readPublic() { throw new Error('saved terminal outcome needs no GET'); },
        async submit() { throw new Error('saved terminal outcome must never POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 4
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.resolution.state, 'not-visible');
  assert.equal(result.job.state, 'held');
  assert.deepEqual(calls, [['complete-marker', actionId, 'not-visible']]);
});


test('legacy terminal visible outcome without rendered badge proof is rechecked GET-only', async () => {
  const step = durableStep();
  const calls = [];
  const legacyJob = { ...job, state: 'running' };
  let savedJob = legacyJob;
  let savedOutcome = {
    actionId,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true,
      visible: true,
      verificationStatus: 'verified'
    },
    submissionEvidence: null,
    resolution: { state: 'visible', retryable: false, reason: 'legacy-public-readback-confirmed' }
  };
  const repository = {
    async getPublicActionSubmission() { return null; },
    async getPublicActionIntent() { return intent; },
    async getPublicOutcome() { return savedOutcome; },
    async getJob() { return savedJob; },
    async getHeartbeatState() { return heartbeatState(); }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage: {
        async getPublicOutcome(id) { assert.equal(id, actionId); return savedOutcome; },
        async recordOutcome(outcome) {
          calls.push(['record-outcome', outcome.resolution.state]);
          savedOutcome = { ...outcome, recordedAt: now };
          return true;
        },
        async updateJob(updated) {
          savedJob = updated;
          calls.push(['update-job', updated.state, updated.reason]);
          return true;
        }
      },
      platform: {
        async readPublic(id) {
          calls.push(['GET', id]);
          return {
            available: true,
            visible: true,
            verified: true,
            remoteId: 'remote-legacy-reply',
            verificationStatus: 'verified',
            threadListed: true,
            readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
            renderedVerificationStatus: 'verified',
            renderedBadgeEvidence: {
              source: 'public-post-page-html', found: true, verified: true,
              commentId: 'remote-legacy-reply'
            },
            evidence: 'fresh-rendered-green-badge-readback-confirmed'
          };
        },
        async submit() { throw new Error('legacy recovery must never resubmit'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 4
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.equal(result.readbackPerformed, true);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.deepEqual(calls, [
    ['GET', actionId],
    ['record-outcome', 'visible'],
    ['update-job', 'completed', 'public-readback-confirmed-during-recovery']
  ]);
});


test('prepared original post is deferred without submission when durable daily count is unavailable', async () => {
  const calls = [];
  const postJob = {
    ...job,
    id: 'post-count-unavailable',
    idempotencyKey: 'moltbook:post-count-unavailable',
    kind: 'post',
    sourceId: '2026-12-22:09:00',
    payload: { text: 'A scheduled original post.', postSlotKey: '2026-12-22:09:00' }
  };
  const postIntent = {
    ...intent,
    id: postJob.id,
    idempotencyKey: postJob.idempotencyKey,
    kind: 'post',
    sourceId: postJob.sourceId,
    payload: postJob.payload
  };
  const postMarker = {
    ...marker,
    actionId: postJob.id,
    jobId: postJob.id,
    idempotencyKey: postJob.idempotencyKey,
    state: 'prepared',
    startedAt: null,
    preparedAt: now,
    usageReservationId: null
  };
  const state = {
    ...heartbeatState(),
    postCountReadbackStatusByUtcDate: { '2026-12-22': 'unavailable' }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async getJob(id) { assert.equal(id, postJob.id); return postJob; },
      async getPublicActionIntent(id) { assert.equal(id, postJob.id); return postIntent; },
      async getPublicActionSubmission(id) { assert.equal(id, postJob.id); return postMarker; },
      async updateJob(updated) { calls.push(['update-job', updated.reason, updated.nextAttemptAt]); return true; }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async beginPublicActionSubmission() { calls.push(['begin-marker']); return { status: 'started' }; },
        async savePublicActionSubmissionReceipt() { calls.push(['receipt']); return true; }
      },
      platform: {
        async submit() { calls.push(['POST']); return { accepted: true, status: 201 }; }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };

  const result = await runPublicActionSubmissionStep({
    step: durableStep(),
    envelope: envelope({
      phase: 'public-submit',
      workUnit: { kind: 'public-submit', recordId: postJob.id, reservationId: null },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.status, 'deferred-before-submission');
  assert.equal(result.job.reason, 'post-count-readback-unavailable');
  assert.equal(result.job.nextAttemptAt, '2026-12-22T00:45:00.000Z');
  assert.equal(result.publicWrites, 0);
  assert.equal(calls.some(call => call[0] === 'begin-marker'), false);
  assert.equal(calls.some(call => call[0] === 'POST'), false);
  assert.deepEqual(calls[0], ['update-job', 'post-count-readback-unavailable', '2026-12-22T00:45:00.000Z']);
});


test('Profile B can publish a reservation-protected joined-thread comment while preserving pending post isolation', async () => {
  const step = durableStep();
  const calls = [];
  const remoteId = 'remote-quarantined-post';
  const pendingActionId = 'scheduled-post:quarantined';
  const pendingJob = {
    id: pendingActionId, idempotencyKey: 'post-slot:quarantined', priority: 1,
    kind: 'post', sourceId: 'quarantined-slot', state: 'deferred', attempt: 1,
    payload: { text: 'An already submitted post.' }, scheduledAt, createdAt: scheduledAt
  };
  const pendingIntent = {
    id: pendingActionId, idempotencyKey: 'post-slot:quarantined', state: 'intent-saved',
    kind: 'post', sourceId: 'quarantined-slot', payload: { text: 'An already submitted post.' }
  };
  const pendingSubmission = {
    actionId: pendingActionId, jobId: pendingActionId, idempotencyKey: 'post-slot:quarantined',
    state: 'receipt-saved', startedAt: now,
    receipt: {
      transportOutcome: 'accepted',
      submissionResult: {
        accepted: true, remoteId, remoteKind: 'post',
        verificationStatus: 'quarantined', verificationReason: 'force-direction-ambiguous',
        answerSubmissionAttempted: false
      }
    }
  };
  const pendingOutcome = {
    transportOutcome: 'accepted',
    publicReadback: 'visible-unverified',
    publicReadbackEvidence: { available: true, visible: true, remoteId, readbackAt: now },
    submissionEvidence: {
      remoteId, verificationStatus: 'quarantined',
      verificationReason: 'force-direction-ambiguous', verificationAnswerWasSubmitted: false
    },
    resolution: { state: 'uncertain', retryable: false, reason: 'post-visible-verification-pending' }
  };
  const threadJob = {
    id: 'thread-participation:read-only-profile-b',
    idempotencyKey: 'moltbook:thread-participation:read-only-profile-b',
    priority: 2, kind: 'thread-participation', sourceId: 'joined-thread:existing',
    state: 'queued', attempt: 0, payload: { threadId: 'thread-existing' },
    scheduledAt, createdAt: scheduledAt
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [{ submission: pendingSubmission, job: pendingJob, intent: pendingIntent, outcome: pendingOutcome }];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [threadJob];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, reservationId) {
          calls.push(['save-preparation', id, preparedAt, reservationId]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId: reservationId } };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  let heartbeatRunnerCalls = 0;
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      heartbeatRunnerCalls += 1;
      assert.equal(input.workProfile, 'b');
      return {
        status: 'processed', job: threadJob, publicWrites: 1,
        publicReadback: 'visible', resolution: { state: 'visible', retryable: false },
        publicReadbackEvidence: { available: true, visible: true, threadListed: true, verificationStatus: 'verified' }
      };
    }
  });

  assert.equal(result.status, 'processed');
  assert.equal(result.job.kind, 'thread-participation');
  assert.equal(result.publicWrites, 1);
  assert.equal(heartbeatRunnerCalls, 1);
  assert.deepEqual(calls, [['pending', 50], ['due-jobs', now, 500]]);
});


test('legacy anonymous-thread readbacks isolate accepted non-retryable replies while independent comments and replies proceed', async () => {
  const step = durableStep();
  const calls = [];
  const readbackAt = new Date(Date.parse(now) - 29 * 60 * 1000).toISOString();

  function pendingReply({ actionId, remoteId, mode }) {
    const idempotencyKey = actionId;
    const kind = 'notification-reply';
    const payload = {
      notificationId: 'moltbook-notification:' + remoteId,
      postId: 'post-' + remoteId,
      parentCommentId: 'parent-' + remoteId,
      text: 'An already accepted public reply.'
    };
    const job = {
      id: actionId, idempotencyKey, priority: 3, kind,
      sourceId: 'post-' + remoteId, state: 'held',
      reason: mode === 'unavailable' ? 'public-readback-unavailable' : 'comment-visible-verification-pending',
      attempt: 1, payload, scheduledAt, createdAt: scheduledAt
    };
    const intent = { id: actionId, idempotencyKey, state: 'intent-saved', kind, sourceId: job.sourceId, payload };
    const verified = mode === 'unavailable';
    const submissionResult = {
      accepted: true,
      verified,
      published: verified,
      verificationRequired: true,
      answerSubmissionAttempted: verified,
      verificationLearningRecordSaved: true,
      verificationAttemptCount: verified ? 3 : 0,
      remoteId,
      remoteKind: 'comment',
      submittedAt: scheduledAt,
      verificationStatus: verified ? 'verified' : 'quarantined',
      ...(verified ? {} : { verificationReason: 'force-direction-ambiguous' })
    };
    const submission = {
      actionId, jobId: actionId, idempotencyKey, state: 'receipt-saved',
      receipt: { transportOutcome: 'accepted', submissionResult },
      usageReservationId: 'usage-reservation:' + remoteId
    };
    const outcome = mode === 'unavailable'
      ? {
          actionId, idempotencyKey, transportOutcome: 'accepted',
          publicReadback: 'unavailable',
          publicReadbackEvidence: {
            available: false, visible: false, remoteId, verificationStatus: 'unknown',
            readbackSource: 'anonymous-public-thread-comments',
            evidence: 'anonymous-public-comment-read-failed'
          },
          submissionEvidence: {
            remoteId, submittedAt: scheduledAt, verificationRequired: true,
            verificationStatus: 'verified', verified: true, verificationAttemptCount: 3,
            verificationAnswerWasSubmitted: false, usageReservationId: submission.usageReservationId
          },
          resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' },
          recordedAt: readbackAt
        }
      : {
          actionId, idempotencyKey, transportOutcome: 'accepted',
          publicReadback: 'visible-unverified',
          publicReadbackEvidence: {
            available: true, visible: true, remoteId, verificationStatus: 'pending',
            threadListed: true, renderedVerificationStatus: 'unknown',
            renderedBadgeEvidence: {
              source: 'public-post-page-html', found: false, verified: false,
              evidence: 'rendered-comment-or-green-badge-not-found'
            },
            readbackSource: 'anonymous-public-thread-comments',
            evidence: 'anonymous-public-comment-visible-but-rendered-green-badge-not-confirmed',
            readbackAt
          },
          submissionEvidence: {
            remoteId, submittedAt: scheduledAt, verificationRequired: true,
            verificationStatus: 'quarantined', verified: false,
            verificationReason: 'force-direction-ambiguous', verificationAttemptCount: 0,
            verificationAnswerWasSubmitted: false, usageReservationId: submission.usageReservationId
          },
          resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
          recordedAt: readbackAt
        };
    return { submission, job, intent, outcome };
  }

  const pending = [
    pendingReply({
      actionId: 'notification-reply:98f64277-f4e7-4fcf-9789-15a46cde68b7',
      remoteId: 'a38a132c-3038-4568-816d-7214d0855655',
      mode: 'visible-unverified'
    }),
    pendingReply({
      actionId: 'notification-reply:e7c49b5b-f9b8-412b-ba43-b3f3ab61ca8b',
      remoteId: '21a8e63e-9024-48a3-a5d4-76d40db4298d',
      mode: 'unavailable'
    }),
    pendingReply({
      actionId: 'notification-reply:8eb04bfd-012b-45ba-b8ac-08b4a62e177c',
      remoteId: 'e39de8a7-371c-4c47-9782-7ea35a7ae495',
      mode: 'visible-unverified'
    })
  ];
  const independentReply = {
    id: 'notification-reply:independent-legacy-recovery',
    idempotencyKey: 'moltbook:notification-reply:independent-legacy-recovery',
    priority: 3, kind: 'notification-reply', sourceId: 'post-independent-legacy-recovery',
    state: 'queued', attempt: 0,
    payload: { notificationId: 'notification-independent', postId: 'post-independent', parentCommentId: 'parent-independent', text: 'A separate public reply.' },
    scheduledAt, createdAt: scheduledAt
  };
  const independentComment = {
    ...independentReply, id: 'ordinary-comment:independent-legacy-recovery',
    idempotencyKey: 'moltbook:ordinary-comment:independent-legacy-recovery',
    kind: 'ordinary-comment'
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return pending;
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [...pending.map(item => item.job), independentReply, independentComment];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id, preparedAt, usageReservationId]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId } };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const reservationId = 'usage-reservation:independent-legacy-recovery';
  const result = await runPublicActionPreparationStep({
    step, envelope: envelope(), env: {}, runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      assert.deepEqual(input.jobs.map(item => item.id), [independentReply.id, independentComment.id],
        'only unrelated comment and reply jobs may pass the three quarantined readback markers');
      return {
        status: 'prepared', job: independentReply,
        preparedPublicAction: {
          actionId: independentReply.id, kind: independentReply.kind,
          reservationId, utcDate: '2026-12-24'
        },
        publicWrites: 0
      };
    }
  });

  assert.equal(result.status, 'prepared');
  assert.equal(result.actionId, independentReply.id);
  assert.equal(result.publicWrites, 0);
  assert.deepEqual(calls, [
    ['pending', 50],
    ['due-jobs', now, 500],
    ['save-preparation', independentReply.id, now, reservationId]
  ]);
});

test('an accepted comment with a verified receipt remains readback-only after its 30-minute recovery cooldown expires', async () => {
  const step = durableStep();
  const actionId = 'notification-reply:verified-readback-cooldown';
  const remoteId = 'remote-comment-verified-readback';
  const readbackAt = new Date(Date.parse(now) - 31 * 60 * 1000).toISOString();
  const job = {
    id: actionId, idempotencyKey: actionId, priority: 3, kind: 'notification-reply',
    sourceId: 'post-verified-readback', state: 'held',
    payload: { notificationId: 'notification-verified', postId: 'post-verified', parentCommentId: 'parent-verified', text: 'Already accepted.' },
    scheduledAt, createdAt: scheduledAt
  };
  const pending = {
    submission: {
      actionId, jobId: actionId, idempotencyKey: actionId, state: 'receipt-saved',
      receipt: {
        transportOutcome: 'accepted',
        submissionResult: { accepted: true, verified: true, published: true, remoteId, remoteKind: 'comment', verificationRequired: true, verificationStatus: 'verified' }
      }
    },
    job,
    intent: { id: actionId, idempotencyKey: actionId, kind: 'notification-reply', payload: job.payload },
    outcome: {
      transportOutcome: 'accepted', publicReadback: 'unavailable',
      publicReadbackEvidence: {
        available: false, visible: false, remoteId, verificationStatus: 'unknown',
        readbackSource: 'anonymous-public-thread-comments',
        evidence: 'anonymous-public-comment-read-failed', readbackAt
      },
      submissionEvidence: { remoteId, verificationRequired: true, verificationStatus: 'verified', verified: true },
      resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' },
      recordedAt: readbackAt
    }
  };
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: heartbeatId, startedAt: now,
      leaseExpiresAt: new Date(Date.parse(now) + 60_000).toISOString()
    }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async listPendingPublicActionSubmissions() { return [pending]; },
      async listDueJobs() { return []; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step, envelope: envelope(), env: {}, runtimeFactory: () => runtime,
    heartbeatRunner: async () => { throw new Error('readback recovery must never submit'); }
  });
  assert.equal(result.status, 'readback-recovery-pending');
  assert.equal(result.actionId, actionId);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.publicWrites, 0);
});


test('Profile B resumes its own prepared comment marker',async()=>{
 const step=durableStep(),calls=[],preparedMarker={...marker,state:'prepared',preparedAt:now,startedAt:null,usageReservationId:'usage-reservation:one'};
 const runtime={repository:{async getHeartbeatState(){return heartbeatState();},async listPendingPublicActionSubmissions(limit){calls.push(['pending',limit]);return [{submission:preparedMarker,job,intent:{...intent,workProfile:'b'},outcome:null}];},async listDueJobs(){throw Error('must not redraft');}},ports:{clock:{now:()=>now},storage:{}},getSubrequestBudgetSnapshot:()=>snapshot({workProfile:'b'})};
 const result=await runPublicActionPreparationStep({step,envelope:envelope({workProfile:'b'}),env:{},runtimeFactory:()=>runtime});
 assert.equal(result.status,'prepared');assert.equal(result.envelope.workProfile,'b');assert.equal(result.preparedPublicAction.actionId,actionId);assert.deepEqual(calls,[['pending',50]]);
});

test('public-submit refuses a comment intent attributed to the other profile',async()=>{
 const step=durableStep(),runtime={repository:{async getHeartbeatState(){return heartbeatState();},async getJob(){return job;},async getPublicActionIntent(){return {...intent,workProfile:'a'};}},ports:{clock:{now:()=>now},storage:{async beginPublicActionSubmission(){throw Error('must block before POST marker');}}},getSubrequestBudgetSnapshot:()=>snapshot({workProfile:'b'})};
 await assert.rejects(()=>runPublicActionSubmissionStep({step,envelope:envelope({workProfile:'b',phase:'public-submit',workUnit:{kind:'public-submit',recordId:actionId,reservationId:null}}),env:{},runtimeFactory:()=>runtime}),/profile attribution does not match/u);
 assert.equal(step.calls.length,1);
});


// A passed Moltbook challenge and API receipt do not prove the rendered green
// Verified badge. The exact accepted comment can still be isolated from fresh
// work when anonymous thread readback confirms its remote ID and badge absence.
function makeVerifiedVisibleUnverifiedPending({ actionId, remoteId, readbackAt, exactRenderedCard = false }) {
  const pendingJob = {
    id: actionId, idempotencyKey: actionId, priority: 3, kind: 'notification-reply',
    sourceId: 'post-visible-unverified-receipt', state: 'deferred',
    reason: 'submission-accepted-verification-passed-readback-pending', nextAttemptAt: readbackAt,
    payload: { notificationId: 'notification-visible-unverified', postId: 'post-visible-unverified', parentCommentId: 'parent-visible-unverified', text: 'Already accepted.' },
    scheduledAt, createdAt: scheduledAt
  };
  return {
    submission: {
      actionId, jobId: actionId, idempotencyKey: actionId, state: 'receipt-saved',
      receipt: {
        transportOutcome: 'accepted',
        submissionResult: {
          accepted: true, verified: true, published: true, remoteId,
          remoteKind: 'comment', verificationRequired: true, verificationStatus: 'verified'
        }
      }
    },
    job: pendingJob,
    intent: {
      id: actionId, idempotencyKey: actionId, kind: 'notification-reply',
      sourceId: pendingJob.sourceId, payload: pendingJob.payload
    },
    outcome: {
      transportOutcome: 'accepted',
      publicReadback: 'visible-unverified',
      publicReadbackEvidence: {
        available: true, visible: true, remoteId, verificationStatus: 'unknown',
        threadListed: !exactRenderedCard, renderedVerificationStatus: 'unknown',
        renderedBadgeEvidence: exactRenderedCard ? {
          source: 'public-post-page-html', found: true, verified: false,
          commentId: remoteId
        } : {
          source: 'public-post-page-html', found: false, verified: false,
          evidence: 'rendered-comment-or-green-badge-not-found'
        },
        readbackSource: 'anonymous-public-thread-comments',
        evidence: 'anonymous-public-comment-visible-but-rendered-green-badge-not-confirmed',
        readbackAt
      },
      submissionEvidence: {
        remoteId, verificationRequired: true, verificationStatus: 'verified', verified: true
      },
      resolution: {
        state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending'
      },
      recordedAt: readbackAt
    }
  };
}

test('a visible-unverified verified-receipt comment remains GET-only on the first preparation pass', async () => {
  const step = durableStep();
  const actionId = 'notification-reply:verified-visible-first-pass';
  const remoteId = 'remote-verified-visible-first-pass';
  const readbackAt = new Date(Date.parse(now) - 7 * 60 * 60 * 1000).toISOString();
  const pending = makeVerifiedVisibleUnverifiedPending({ actionId, remoteId, readbackAt });
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return [pending]; },
      async listDueJobs() { return []; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step, envelope: envelope(), env: {}, runtimeFactory: () => runtime,
    heartbeatRunner: async () => { throw new Error('recovery must never submit'); }
  });
  assert.equal(result.status, 'readback-recovery-pending');
  assert.equal(result.actionId, actionId);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.publicWrites, 0);
});

test('a visible-unverified verified-receipt recovery cannot starve independent comments on continuation', async () => {
  const step = durableStep();
  const calls = [];
  const actionId = 'notification-reply:verified-visible-continuation';
  const remoteId = 'remote-verified-visible-continuation';
  const readbackAt = new Date(Date.parse(now) - 7 * 60 * 60 * 1000).toISOString();
  const pending = makeVerifiedVisibleUnverifiedPending({ actionId, remoteId, readbackAt });
  const independentComment = {
    id: 'thread-participation:independent-continuation',
    idempotencyKey: 'thread-participation:independent-continuation',
    priority: 2, kind: 'thread-participation', sourceId: 'thread-independent-continuation',
    state: 'queued', attempt: 0,
    payload: { threadId: 'thread-independent-continuation', commentText: 'A separate public comment.' },
    scheduledAt, createdAt: scheduledAt
  };
  const unrelatedPost = {
    id: 'scheduled-post:independent-continuation',
    idempotencyKey: 'scheduled-post:independent-continuation',
    priority: 1, kind: 'post', sourceId: 'post-slot-independent-continuation',
    state: 'queued', attempt: 0, payload: { text: 'A separate post.' }, scheduledAt, createdAt: scheduledAt
  };
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: heartbeatId, startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    }
  };
  const reservationId = 'usage-reservation:independent-continuation';
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [pending];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [pending.job, independentComment, unrelatedPost];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id, preparedAt, usageReservationId]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId } };
        },
        async submit() { calls.push(['POST']); throw new Error('preparation must not submit'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write', stepCount: 10 }),
    env: {},
    commentOnlyContinuation: true,
    leaseContinuation: {
      runId: heartbeatId, startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    },
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      const ids = input.jobs.map(item => item.id);
      calls.push(['runner', ids]);
      assert.deepEqual(ids, [independentComment.id],
        'the pending reply stays quarantined and unrelated posts stay blocked');
      return {
        status: 'prepared',
        job: independentComment,
        preparedPublicAction: {
          actionId: independentComment.id, kind: independentComment.kind,
          reservationId, utcDate: '2026-12-22'
        },
        publicWrites: 0
      };
    }
  });
  assert.equal(result.status, 'prepared');
  assert.equal(result.actionId, independentComment.id);
  assert.equal(result.readbackOnlyRecovery, false);
  assert.equal(result.publicWrites, 0);
  assert.deepEqual(calls, [
    ['pending', 50],
    ['due-jobs', now, 500],
    ['runner', [independentComment.id]],
    ['save-preparation', independentComment.id, now, reservationId]
  ]);
  assert.equal(calls.some(call => call[0] === 'POST'), false);
});


test('a visible-unverified local challenge failure does not starve independent comments on continuation', async () => {
  const step = durableStep();
  const calls = [];
  const actionId = 'notification-reply:local-challenge-failure-continuation';
  const remoteId = 'remote-local-challenge-failure-continuation';
  const readbackAt = new Date(Date.parse(now) - 7 * 60 * 60 * 1000).toISOString();
  const pendingJob = {
    id: actionId, idempotencyKey: actionId, priority: 3, kind: 'notification-reply',
    sourceId: 'post-local-challenge-failure', state: 'deferred',
    reason: 'comment-visible-verification-pending', nextAttemptAt: readbackAt,
    payload: { notificationId: 'notification-local-failure', postId: 'post-local-failure', parentCommentId: 'parent-local-failure', text: 'Already visible, challenge held locally.' },
    scheduledAt, createdAt: scheduledAt
  };
  const pending = {
    submission: {
      actionId, jobId: actionId, idempotencyKey: actionId, state: 'receipt-saved',
      receipt: {
        transportOutcome: 'accepted',
        submissionResult: {
          accepted: true, verified: false, published: false,
          remoteId, remoteKind: 'comment', verificationRequired: true,
          verificationStatus: 'quarantined',
          verificationReason: 'challenge-solution-failed-local-checks',
          verificationAttemptCount: 4, answerSubmissionAttempted: false
        }
      }
    },
    job: pendingJob,
    intent: {
      id: actionId, idempotencyKey: actionId, kind: 'notification-reply',
      sourceId: pendingJob.sourceId, payload: pendingJob.payload
    },
    outcome: {
      transportOutcome: 'accepted',
      publicReadback: 'visible-unverified',
      publicReadbackEvidence: {
        available: true, visible: true, remoteId, verificationStatus: 'pending',
        threadListed: true, renderedVerificationStatus: 'unknown',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', found: false, verified: false,
          evidence: 'rendered-comment-or-green-badge-not-found'
        },
        readbackSource: 'anonymous-public-thread-comments',
        evidence: 'anonymous-public-comment-visible-but-rendered-green-badge-not-confirmed',
        readbackAt
      },
      submissionEvidence: {
        remoteId, verificationRequired: true, verificationStatus: 'quarantined',
        verificationReason: 'challenge-solution-failed-local-checks',
        verificationAttemptCount: 4, verificationAnswerWasSubmitted: false
      },
      resolution: {
        state: 'uncertain', retryable: false,
        reason: 'comment-visible-verification-pending'
      },
      recordedAt: readbackAt
    }
  };
  const independentComment = {
    id: 'thread-participation:independent-after-local-failure',
    idempotencyKey: 'thread-participation:independent-after-local-failure',
    priority: 2, kind: 'thread-participation', sourceId: 'thread-independent-after-local-failure',
    state: 'queued', attempt: 0,
    payload: { threadId: 'thread-independent-after-local-failure', commentText: 'A separate public comment.' },
    scheduledAt, createdAt: scheduledAt
  };
  const unrelatedPost = {
    id: 'scheduled-post:unrelated-during-local-failure',
    idempotencyKey: 'scheduled-post:unrelated-during-local-failure',
    priority: 1, kind: 'post', sourceId: 'post-unrelated-during-local-failure',
    state: 'queued', attempt: 0, payload: { text: 'A separate post.' }, scheduledAt, createdAt: scheduledAt
  };
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: heartbeatId, startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    }
  };
  const reservationId = 'usage-reservation:independent-after-local-failure';
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [pending];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [pendingJob, independentComment, unrelatedPost];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id, preparedAt, usageReservationId]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId } };
        },
        async submit() { calls.push(['POST']); throw new Error('preparation must not submit'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write', stepCount: 10 }),
    env: {},
    leaseContinuation: {
      runId: heartbeatId, startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    },
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      const ids = input.jobs.map(item => item.id);
      calls.push(['runner', ids]);
      assert.deepEqual(ids, [independentComment.id],
        'a no-answer local challenge failure stays quarantined while unrelated comments proceed');
      return {
        status: 'prepared',
        job: independentComment,
        preparedPublicAction: {
          actionId: independentComment.id, kind: independentComment.kind,
          reservationId, utcDate: '2026-12-22'
        },
        publicWrites: 0
      };
    }
  });

  assert.equal(result.status, 'prepared');
  assert.equal(result.actionId, independentComment.id);
  assert.equal(result.readbackOnlyRecovery, false);
  assert.equal(result.publicWrites, 0);
  assert.deepEqual(calls, [
    ['pending', 50],
    ['due-jobs', now, 500],
    ['runner', [independentComment.id]],
    ['save-preparation', independentComment.id, now, reservationId]
  ]);
  assert.equal(calls.some(call => call[0] === 'POST'), false);
});

test('an unavailable no-answer quarantined reply does not starve independent comments on continuation', async () => {
  const step = durableStep();
  const calls = [];
  const actionId = 'notification-reply:quarantined-unavailable-continuation';
  const remoteId = 'remote-quarantined-unavailable-continuation';
  const readbackAt = new Date(Date.parse(now) - 7 * 60 * 60 * 1000).toISOString();
  const pendingJob = {
    id: actionId, idempotencyKey: actionId, priority: 3, kind: 'notification-reply',
    sourceId: 'post-quarantined-unavailable', state: 'deferred',
    reason: 'public-readback-unavailable', nextAttemptAt: readbackAt,
    payload: {
      notificationId: 'notification-quarantined-unavailable',
      postId: 'post-quarantined-unavailable',
      parentCommentId: null,
      text: 'Accepted comment with an ambiguous challenge.'
    },
    scheduledAt, createdAt: scheduledAt
  };
  const pending = {
    submission: {
      actionId, jobId: actionId, idempotencyKey: actionId, state: 'receipt-saved',
      receipt: {
        transportOutcome: 'accepted',
        submissionResult: {
          accepted: true, verified: false, published: false,
          remoteId, remoteKind: 'comment', verificationRequired: true,
          verificationStatus: 'quarantined',
          verificationReason: 'force-direction-ambiguous',
          verificationAttemptCount: 0, answerSubmissionAttempted: false
        }
      }
    },
    job: pendingJob,
    intent: {
      id: actionId, idempotencyKey: actionId, kind: 'notification-reply',
      sourceId: pendingJob.sourceId, payload: pendingJob.payload
    },
    outcome: {
      transportOutcome: 'accepted',
      publicReadback: 'unavailable',
      publicReadbackEvidence: {
        available: false, visible: false, remoteId,
        readbackSource: 'anonymous-public-thread-comments',
        evidence: 'anonymous-public-comment-read-failed',
        readbackAt
      },
      submissionEvidence: {
        remoteId, verificationRequired: true, verificationStatus: 'quarantined',
        verificationReason: 'force-direction-ambiguous',
        verificationAttemptCount: 0, verificationAnswerWasSubmitted: false
      },
      resolution: {
        state: 'uncertain', retryable: false,
        reason: 'public-readback-unavailable'
      },
      recordedAt: readbackAt
    }
  };
  const independentComment = {
    id: 'thread-participation:independent-after-quarantined-unavailable',
    idempotencyKey: 'thread-participation:independent-after-quarantined-unavailable',
    priority: 2, kind: 'thread-participation',
    sourceId: 'thread-independent-after-quarantined-unavailable',
    state: 'queued', attempt: 0,
    payload: {
      threadId: 'thread-independent-after-quarantined-unavailable',
      commentText: 'A separate public comment.'
    },
    scheduledAt, createdAt: scheduledAt
  };
  const unrelatedPost = {
    id: 'scheduled-post:unrelated-during-quarantined-unavailable',
    idempotencyKey: 'scheduled-post:unrelated-during-quarantined-unavailable',
    priority: 1, kind: 'post', sourceId: 'post-unrelated-during-quarantined-unavailable',
    state: 'queued', attempt: 0, payload: { text: 'A separate post.' },
    scheduledAt, createdAt: scheduledAt
  };
  const state = {
    ...heartbeatState(),
    activeRun: {
      runId: heartbeatId, startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    }
  };
  const reservationId = 'usage-reservation:independent-after-quarantined-unavailable';
  const runtime = {
    repository: {
      async getHeartbeatState() { return state; },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [pending];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [pendingJob, independentComment, unrelatedPost];
      }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, usageReservationId) {
          calls.push(['save-preparation', id, preparedAt, usageReservationId]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId } };
        },
        async submit() { calls.push(['POST']); throw new Error('preparation must not submit'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write', stepCount: 10 }),
    env: {},
    commentOnlyContinuation: true,
    leaseContinuation: {
      runId: heartbeatId, startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-22T01:00:00.000Z'
    },
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      const ids = input.jobs.map(item => item.id);
      calls.push(['runner', ids]);
      assert.deepEqual(ids, [independentComment.id],
        'an unavailable no-answer reply remains quarantined while an independent comment proceeds');
      return {
        status: 'prepared',
        job: independentComment,
        preparedPublicAction: {
          actionId: independentComment.id, kind: independentComment.kind,
          reservationId, utcDate: '2026-12-22'
        },
        publicWrites: 0
      };
    }
  });

  assert.equal(result.status, 'prepared');
  assert.equal(result.actionId, independentComment.id);
  assert.equal(result.readbackOnlyRecovery, false);
  assert.equal(result.publicWrites, 0);
  assert.deepEqual(calls, [
    ['pending', 50],
    ['due-jobs', now, 500],
    ['runner', [independentComment.id]],
    ['save-preparation', independentComment.id, now, reservationId]
  ]);
  assert.equal(calls.some(call => call[0] === 'POST'), false);
});

test('normal public-action Workflow result carries the runner heartbeat state instead of stale D1 state', async () => {
  const step = durableStep();
  const submittedAt = '2026-12-22T00:31:08.469Z';
  const staleState = {
    ...heartbeatState(),
    lastPublicWriteAt: '2026-12-22T00:30:30.000Z',
    lastCommentLane: {
      dayUtc: '2026-12-22', lane: 'notification', at: '2026-12-22T00:30:30.000Z'
    },
    commentActionsByHeartbeat: { heartbeatId, count: 0 },
    notificationReplyDailyLimitHold: {
      status: 'exhausted', dayUtc: '2026-12-20', resetAt: '2026-12-21T00:00:00.000Z'
    }
  };
  const runnerState = {
    ...staleState,
    lastPublicWriteAt: submittedAt,
    lastCommentLane: { dayUtc: '2026-12-22', lane: 'discussion', at: submittedAt },
    commentActionsByHeartbeat: { heartbeatId, count: 1 },
    notificationReplyDailyLimitHold: null
  };
  const threadJob = {
    ...job,
    id: 'thread-participation:state-handoff',
    idempotencyKey: 'moltbook:thread-participation:state-handoff',
    kind: 'thread-participation',
    state: 'queued',
    payload: { postId: 'post-state-handoff', parentCommentId: 'parent-state-handoff', text: 'A public discussion reply.' }
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return structuredClone(staleState); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return [threadJob]; },
      async listPublicActionStatesForJobs() { return []; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  const pendingHeartbeatCompletion = {
    finishedAt: now,
    finalStatus: 'held',
    completionReason: 'public-action-held',
    deadlineReached: false
  };

  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write', workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      assert.equal(input.deferResearchToCoordinator, true);
      return {
        status: 'held',
        job: threadJob,
        publicWrites: 1,
        pendingHeartbeatCompletion,
        heartbeatState: runnerState,
        publicReadbackEvidence: {
          available: true, visible: true, threadListed: true,
          parentRelationConfirmed: false, remoteId: 'remote-comment'
        },
        publicVerificationStatus: 'quarantined',
        subrequestBudgetSnapshot: snapshot({ workProfile: 'b' })
      };
    }
  });

  assert.equal(result.status, 'held');
  assert.equal(result.publicWrites, 1);
  assert.equal(result.lastPublicWriteAt, submittedAt);
  assert.equal(result.heartbeatState.lastPublicWriteAt, submittedAt);
  assert.deepEqual(result.heartbeatState.commentActionsByHeartbeat, {
    heartbeatId, count: 1
  });
  assert.equal(result.heartbeatState.lastCommentLane.lane, 'discussion');
  assert.equal(result.heartbeatState.notificationReplyDailyLimitHold, null);
});


test('comment-only continuation skips pending markers and existing recovery jobs', async () => {
  const step = durableStep();
  const calls = [];
  const pendingPostId = 'scheduled-post:2026-12-26:everyday-verdict';
  const pendingPostJob = {
    ...job, id: pendingPostId, kind: 'post', state: 'running',
    reason: 'intent-saved; awaiting public result', idempotencyKey: pendingPostId, recovery: true
  };
  const pendingPostIntent = {
    ...intent, id: pendingPostId, kind: 'post', idempotencyKey: pendingPostId, workProfile: 'a'
  };
  const pendingPostMarker = {
    ...marker, actionId: pendingPostId, jobId: pendingPostId,
    idempotencyKey: pendingPostId, state: 'prepared', receipt: null, preparedAt: now
  };
  const heldThreadJob = {
    ...job, id: 'thread-participation:old-readback', kind: 'thread-participation',
    state: 'held', recovery: true
  };
  const freshThreadJob = {
    ...job, id: 'thread-participation:fresh-candidate', kind: 'thread-participation',
    state: 'queued', recovery: false
  };
  let selectedJobs = null;
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending-submissions', limit]);
        return [{
          submission: pendingPostMarker,
          job: pendingPostJob,
          intent: pendingPostIntent,
          outcome: null
        }];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [pendingPostJob, heldThreadJob, freshThreadJob];
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot()
  };

  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ phase: 'public-write', workProfile: 'a' }),
    env: {},
    commentOnlyContinuation: true,
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      selectedJobs = input.jobs;
      return { status: 'no-due-public-action', publicWrites: 0 };
    }
  });

  assert.equal(result.status, 'no-due-public-action');
  assert.deepEqual(selectedJobs.map(item => item.id), [freshThreadJob.id]);
  assert.deepEqual(calls, [
    ['pending-submissions', 50],
    ['due-jobs', now, 500]
  ]);
});

test('Profile B permits zero-write GET-only recovery of an existing post without permitting post submission', async () => {
  const step = durableStep();
  const calls = [];
  const commentJob = { ...job, id: 'ordinary-comment:profile-b-recovery-gate', kind: 'ordinary-comment' };
  const recoveredPost = {
    ...job, id: 'post:profile-b-readback-only', kind: 'post',
    idempotencyKey: 'moltbook:post:profile-b-readback-only', state: 'held'
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions(limit) {
        calls.push(['pending', limit]);
        return [];
      },
      async listDueJobs(at, limit) {
        calls.push(['due-jobs', at, limit]);
        return [commentJob];
      }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      assert.equal(input.workProfile, 'b');
      assert.deepEqual(input.jobs.map(item => item.kind), ['ordinary-comment']);
      return {
        status: 'processed',
        job: recoveredPost,
        publicWrites: 0,
        readbackOnlyRecovery: true,
        publicReadback: 'visible-unverified',
        resolution: { state: 'uncertain', retryable: false, reason: 'post-visible-verification-pending' }
      };
    }
  });

  assert.equal(result.status, 'processed');
  assert.equal(result.job.kind, 'post');
  assert.equal(result.publicWrites, 0);
  assert.equal(result.readbackOnlyRecovery, true);
  assert.equal(result.envelope.phase, 'public-readback');
  assert.deepEqual(calls, [['pending', 50], ['due-jobs', now, 500]]);
});

test('Profile B still rejects a non-comment recovery result that reports a public write', async () => {
  const step = durableStep();
  const commentJob = { ...job, id: 'ordinary-comment:profile-b-recovery-write-gate', kind: 'ordinary-comment' };
  const recoveredPost = {
    ...job, id: 'post:profile-b-readback-write-forbidden', kind: 'post',
    idempotencyKey: 'moltbook:post:profile-b-readback-write-forbidden', state: 'held'
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return [commentJob]; }
    },
    ports: { clock: { now: () => now }, storage: {} },
    getSubrequestBudgetSnapshot: () => snapshot({ workProfile: 'b' })
  };

  await assert.rejects(() => runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'b' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => ({
      status: 'processed',
      job: recoveredPost,
      publicWrites: 1,
      readbackOnlyRecovery: true
    })
  }), /Profile B attempted a public action outside its comment-and-reply permission/u);
});


test('an exact rendered comment card without a green badge settles a saved outcome without another GET', async () => {
  const step = durableStep();
  const calls = [];
  let savedJob = { ...job, state: 'running' };
  const markerWithUsage = { ...marker, usageReservationId: 'usage-rendered-card-one' };
  const existingOutcome = {
    actionId,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true,
      visible: true,
      remoteId: 'remote-rendered-card-one',
      threadListed: false,
      profileListed: false,
      renderedBadgeEvidence: {
        source: 'public-post-page-html',
        found: true,
        verified: false,
        commentId: 'remote-rendered-card-one'
      }
    },
    submissionEvidence: {
      remoteId: 'remote-rendered-card-one',
      usageReservationId: 'usage-rendered-card-one'
    },
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  };
  const repository = {
    async getPublicActionSubmission(id) { assert.equal(id, actionId); return markerWithUsage; },
    async getPublicActionIntent(id) { assert.equal(id, actionId); return intent; },
    async getPublicOutcome(id) { assert.equal(id, actionId); return existingOutcome; },
    async getJob(id) { assert.equal(id, actionId); return savedJob; },
    async getHeartbeatState() { return heartbeatState(); },
    async updateJob(updated) {
      savedJob = updated;
      calls.push(['update-job', updated.state]);
      return true;
    },
    async completePublicActionSubmissionReadback(id, resolution) {
      calls.push(['complete-marker', id, resolution.state]);
      return { status: 'completed' };
    }
  };
  const runtime = {
    repository,
    ports: {
      clock: { now: () => now },
      storage: {
        async settleUsage(id, actual, options) {
          calls.push(['settle-usage', id, actual, options.usageSource]);
          return true;
        }
      },
      platform: {
        async readPublic() { calls.push(['GET']); throw new Error('exact saved rendered card needs no GET'); },
        async submit() { calls.push(['POST']); throw new Error('saved visible action must never POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionReadbackStep({
    step,
    envelope: envelope({
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      stepCount: 3
    }),
    env: {},
    runtimeFactory: () => runtime
  });

  assert.equal(result.resolution.state, 'visible');
  assert.equal(result.job.state, 'completed');
  assert.deepEqual(calls, [
    ['settle-usage', 'usage-rendered-card-one', 1, 'measured'],
    ['update-job', 'completed'],
    ['complete-marker', actionId, 'visible']
  ]);
});


test('an exact rendered comment card lets a pending reply yield to independent Profile A work', async () => {
  const step = durableStep();
  const calls = [];
  const actionId = 'notification-reply:rendered-card-pending';
  const remoteId = 'remote-rendered-card-pending';
  const readbackAt = new Date(Date.parse(now) - 7 * 60 * 60 * 1000).toISOString();
  const pending = makeVerifiedVisibleUnverifiedPending({
    actionId, remoteId, readbackAt, exactRenderedCard: true
  });
  const independentComment = {
    id: 'thread-participation:rendered-card-independent',
    idempotencyKey: 'thread-participation:rendered-card-independent',
    priority: 2, kind: 'thread-participation', sourceId: 'thread-rendered-card-independent',
    state: 'queued', attempt: 0,
    payload: { threadId: 'thread-rendered-card-independent', commentText: 'A separate comment.' },
    scheduledAt, createdAt: scheduledAt
  };
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return [pending]; },
      async listDueJobs() { return [pending.job, independentComment]; }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation(id, preparedAt, reservationId) {
          calls.push(['save-preparation', id]);
          return { status: 'prepared', submission: { actionId: id, jobId: id, usageReservationId: reservationId } };
        },
        async submit() { throw new Error('independent work preparation must not POST'); }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };
  const result = await runPublicActionPreparationStep({
    step,
    envelope: envelope({ workProfile: 'a' }),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async input => {
      const ids = input.jobs.map(item => item.id);
      assert.deepEqual(ids, [independentComment.id]);
      return {
        status: 'prepared',
        job: independentComment,
        preparedPublicAction: {
          actionId: independentComment.id,
          kind: independentComment.kind,
          reservationId: 'usage-rendered-card-independent',
          utcDate: now.slice(0, 10)
        },
        publicWrites: 0
      };
    }
  });
  assert.equal(result.status, 'prepared');
  assert.equal(result.actionId, independentComment.id);
  assert.deepEqual(calls, [['save-preparation', independentComment.id]]);
});
test('Workflow public-action preparation stops at the D1 handoff fence before a submit work unit exists', async () => {
  const step = durableStep();
  const calls = [];
  const runtime = {
    repository: {
      async getHeartbeatState() { return heartbeatState(); },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return [job]; }
    },
    ports: {
      clock: { now: () => now },
      storage: {
        async savePublicActionPreparation() {
          calls.push('prepare');
          throw new Error('rusty-public-action-authority-fenced');
        },
        async beginPublicActionSubmission() {
          calls.push('begin');
          return { status: 'started' };
        }
      },
      platform: {
        async submit() {
          calls.push('POST');
          return { accepted: true };
        }
      }
    },
    getSubrequestBudgetSnapshot: () => snapshot()
  };

  await assert.rejects(() => runPublicActionPreparationStep({
    step,
    envelope: envelope(),
    env: {},
    runtimeFactory: () => runtime,
    heartbeatRunner: async () => ({
      status: 'research-pending',
      job,
      preparedPublicAction: {
        actionId,
        kind: 'notification-reply',
        reservationId: 'usage-reservation:fenced',
        utcDate: '2026-12-22'
      },
      publicWrites: 0
    })
  }), /rusty-public-action-authority-fenced/u);

  assert.deepEqual(calls, ['prepare']);
  assert.equal(step.calls.length, 1);
});

