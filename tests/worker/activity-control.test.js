import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker, { RustyActivityControl } from '../../src/activity-control/index.js';
import { RustyActivityControlStateMachine } from '../../src/activity-control/state-machine.js';
import { createActivityControlAiRepository } from '../../src/activity-control/ai-accounting-adapter.js';
import { createDailyPublicActionRecoveryAdapter, createPublicActionRecoveryAdapter } from '../../src/activity-control/public-action-recovery.js';
import { commitNotificationInboxPageWorkUnit, createMoltbookNotificationSynchronizer, persistNotificationInboxItemWorkUnit } from '../../src/platform/moltbook-notification-sync.js';
import { createAccountedAiRunner, createAccountedAiWritingService } from '../../src/content/ai-writing-service.js';
import { calculateDailyWorkflowStepEnvelope, canStartPublicAction, DAILY_WORKFLOW_STEP_LIMITS } from '../../src/activity-control/daily-workflow-budget.js';
import {
  acceptWorkflowShardHandoff,
  bufferWorkflowHeartbeatEvent,
  completeNextWorkflowHeartbeatEvent,
  createInitialWorkflowShardState,
  createWorkflowShardHandoff,
  getNaturalWorkflowHeartbeatSlot,
  getWorkflowShardSchedule,
  WORKFLOW_SHARD_LIMITS
} from '../../src/activity-control/workflow-shard-state.js';

function createStorage({ failOnStatement = null } = {}) {
  const db = new DatabaseSync(':memory:');
  return {
    db,
    sql: {
      exec(statement, ...bindings) {
        if (typeof failOnStatement === 'function' && failOnStatement(statement, bindings)) {
          throw new Error('injected-sql-failure');
        }
        const trimmed = statement.trim().toUpperCase();
        if (/^(CREATE|DROP|ALTER)\b/u.test(trimmed)) {
          db.exec(statement);
          return Object.assign([], { rowsRead: 0, rowsWritten: 0 });
        }
        const stmt = db.prepare(statement);
        if (/^(SELECT|PRAGMA|WITH)\b/u.test(trimmed)) {
          const result = stmt.all(...bindings);
          return Object.assign(result, { rowsRead: result.length, rowsWritten: 0 });
        }
        const result = stmt.run(...bindings);
        return Object.assign([], { rowsRead: 0, rowsWritten: Number(result.changes) });
      }
    },
    transactionSync(callback) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = callback();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

const dayUtc = '2026-12-31';
const seededAt = '2026-12-31T14:20:00.000Z';
const fingerprint = 'a'.repeat(64);

function grant(at = seededAt) {
  return {
    grantId: 'offline-test-grant',
    expiresAt: new Date(Date.parse(at) + 12 * 60 * 60_000).toISOString()
  };
}

function verifiedSnapshotImport({ sectionCounts: sectionCountOverrides = {}, publicPostCountReadback, d1SubmittedPostAttempts } = {}) {
  const sectionCounts = {
    runtimeRecords: 4,
    usageReservations: 0,
    communityActionReservations: 1,
    researchRecords: 0,
    researchSchedules: 0,
    learningRecords: 0,
    researchScanCursors: 0,
    researchHistoryGenerations: 4,
    ...sectionCountOverrides
  };
  return {
    snapshotAt: '2026-12-31T14:15:00.000Z',
    fingerprint,
    sectionCounts,
    sourceRowCount: Object.values(sectionCounts).reduce((sum, count) => sum + count, 0),
    publicPostCountReadback: publicPostCountReadback ?? {
      source: 'moltbook-public-profile-feed',
      profileUrl: 'https://www.moltbook.com/u/rustybollocks',
      profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
      dayUtc,
      observedAt: '2026-12-31T14:19:00.000Z',
      count: 0,
      postIds: []
    },
    d1SubmittedPostAttempts: d1SubmittedPostAttempts ?? {
      status: 'available',
      count: 0,
      persistedCount: 0,
      submissionMarkerCount: 0,
      source: 'd1-started-public-submission-markers'
    }
  };
}

function dailyCounts(overrides = {}) {
  return {
    commentReplyCommitted: 0,
    joinedCommentCommitted: 0,
    postsCommitted: 0,
    followCommitted: 0,
    verified: true,
    postCountReadbackVerified: true,
    ...overrides
  };
}

function seededCommunityReservation({
  idempotencyKey, actionType = 'thread-participation',
  createdAt = '2026-12-31T14:10:00.000Z',
  settledAt = '2026-12-31T14:15:00.000Z'
}) {
  return {
    idempotencyKey,
    dayUtc,
    bucket: actionType === 'follow-agent' ? 'follow' : 'ordinary_comment',
    actionType,
    amount: 1,
    status: 'settled',
    createdAt,
    updatedAt: settledAt,
    settledAt
  };
}

function manifest(actionId, { profile = 'a', kind = 'comment', expiresAt = '2026-12-31T23:59:00.000Z', payload = { text: 'prepared ' + actionId } } = {}) {
  return {
    actionId,
    dayUtc: expiresAt.slice(0, 10),
    profile,
    kind,
    targetId: ['comment', 'reply', 'thread'].includes(kind) ? 'target-' + actionId : null,
    contentHash: 'b'.repeat(64),
    expiresAt,
    payloadJson: JSON.stringify(payload)
  };
}

function machine(storage = createStorage(), options = {}) {
  let token = 0;
  return {
    storage,
    control: new RustyActivityControlStateMachine(storage, {
      verifyBudgetGrant: () => true,
      tokenFactory: () => 'claim-' + (++token),
      ...options
    })
  };
}

function seed(control, manifests, options = {}) {
  const at = options.seededAt ?? seededAt;
  return control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    dayUtc: options.dayUtc ?? at.slice(0, 10),
    fingerprint: options.fingerprint ?? fingerprint,
    seededAt: at,
    manifests,
    dailyCounts: dailyCounts(options.dailyCounts),
    heartbeatCounts: options.heartbeatCounts ?? [],
    heartbeatCountInventoryStatus: options.heartbeatCountInventoryStatus ?? 'complete',
    heartbeatCountInventoryIssues: options.heartbeatCountInventoryIssues ?? [],
    pendingPublicActions: options.pendingPublicActions ?? 0,
    unknownPublicActions: options.unknownPublicActions ?? 0,
    pendingCommunityReservations: options.pendingCommunityReservations ?? 0,
    uncertainCommunityReservations: options.uncertainCommunityReservations ?? 0,
    publicActionUsageReservationOwnerInventoryStatus:
      options.publicActionUsageReservationOwnerInventoryStatus ?? 'complete',
    pendingPublicActionUsageReservationOwners:
      options.pendingPublicActionUsageReservationOwners ?? [],
    unknownPublicActionUsageReservationOwners:
      options.unknownPublicActionUsageReservationOwners ?? [],
    publicActionUsageReservationOwnerInventoryIssues:
      options.publicActionUsageReservationOwnerInventoryIssues ?? [],
    communityReservations: options.communityReservations ?? [],
    lastPublicActionAt: options.lastPublicActionAt ?? null,
    lastPostAttemptAt: options.lastPostAttemptAt ?? null,
    budgetGrant: options.budgetGrant ?? grant(at),
    snapshotImport: options.snapshotImport ?? null
  });
}

function saveCommunityReservationOwner(control, {
  jobId, idempotencyKey, actionType = 'thread-participation', now = '2026-12-31T14:30:00.000Z',
  intentSourceId, workProfile = 'a', jobState = 'queued'
}) {
  const reservationKey = `${idempotencyKey}:community:${now.slice(0, 10)}:first-attempt`;
  const sourceId = 'source-' + jobId;
  control.saveJob({
    id: jobId, idempotencyKey, priority: 1, state: jobState,
    reason: 'offline community reservation owner fixture', nextAttemptAt: null,
    kind: actionType, sourceId, payload: { communityReservationKey: reservationKey },
    scheduledAt: now, createdAt: now
  });
  control.savePublicActionIntent({
    id: jobId, idempotencyKey, kind: actionType,
    sourceId: intentSourceId ?? sourceId, payload: {}, createdAt: now, state: 'intent-saved',
    workProfile
  }, jobId, 1);
  return { jobId, reservationKey, actionType, now, sourceId };
}

function prepareReservedThreadAction(control, owner, {
  profile = 'a', expiresAt = '2026-12-31T23:59:00.000Z'
} = {}) {
  const action = manifest(owner.jobId, {
    profile, kind: 'thread', expiresAt,
    payload: { communityReservationKey: owner.reservationKey, text: 'A useful addition to the discussion.' }
  });
  action.targetId = owner.sourceId;
  control.prepareAction({ manifest: action, now: owner.now });
  return action;
}

function reserveOwnedCommunityAction(control, options) {
  const owner = saveCommunityReservationOwner(control, options);
  return {
    ...owner,
    result: control.reserveCommunityAction({
      idempotencyKey: owner.reservationKey, actionType: owner.actionType,
      jobId: owner.jobId, now: owner.now
    })
  };
}

function claim(control, actionId, profile, heartbeatId, now) {
  if (!control.getHeartbeatLeaseState().activeRun) {
    const acquired = control.acquireHeartbeatLease(heartbeatId, now, 30 * 60 * 1000);
    if (!acquired.acquired) throw new Error('test heartbeat lease could not be acquired');
  }
  return control.claimAction({ actionId, profile, heartbeatId, now });
}

function validProof(action, overrides = {}) {
  const remoteId = 'remote-' + action.actionId;
  return {
    verificationSource: action.kind === 'post' ? 'rendered-public-profile' : 'rendered-public-post-page',
    profile: action.profile,
    kind: action.kind,
    targetId: action.targetId,
    contentHash: action.contentHash,
    remoteId,
    renderedBadgeCommentId: action.kind === 'post' ? null : remoteId,
    renderedBadgePostId: action.kind === 'post' ? remoteId : null,
    threadListed: action.kind === 'post' ? false : true,
    profileListed: action.kind === 'post',
    parentRelationConfirmed: false,
    profileTab: action.kind === 'post' ? 'Posts' : null,
    outcomeRef: 'moltbook-public-' + action.actionId,
    visible: true,
    verifiedBadge: true,
    readbackStatusCode: 200,
    readbackAt: '2026-12-31T14:30:01.000Z',
    ...overrides
  };
}

function recordThreadTransportOutcome(control, action, transportOutcome) {
  const intent = control.getPublicActionIntent(action.actionId);
  assert.ok(intent, 'thread action intent is persisted before its transport result');
  return control.recordPublicOutcome(action.actionId, {
    actionId: action.actionId,
    idempotencyKey: intent.idempotencyKey,
    kind: 'thread-participation',
    transportOutcome,
    resolution: { state: 'uncertain', retryable: false }
  });
}

test('community reservation schema migration preserves legacy rows and adds started state', () => {
  const storage = createStorage();
  storage.db.exec(
    "CREATE TABLE rusty_activity_community_reservations (" +
    "idempotency_key TEXT PRIMARY KEY, day_utc TEXT NOT NULL, " +
    "bucket TEXT NOT NULL CHECK(bucket IN ('ordinary_comment','follow')), " +
    "action_type TEXT NOT NULL CHECK(action_type IN ('thread-participation','follow-agent')), " +
    "amount INTEGER NOT NULL CHECK(amount=1), " +
    "status TEXT NOT NULL CHECK(status IN ('pending','uncertain','settled','released')), " +
    "created_at TEXT NOT NULL, updated_at TEXT NOT NULL, settled_at TEXT, job_id TEXT)"
  );
  storage.db.prepare(
    "INSERT INTO rusty_activity_community_reservations " +
    "(idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at,job_id) " +
    "VALUES(?,?,?,?,1,'pending',?,?,NULL,?)"
  ).run('legacy-thread-reservation', dayUtc, 'ordinary_comment', 'thread-participation',
    seededAt, seededAt, 'legacy-thread-job');
  storage.db.exec(
    "CREATE TABLE rusty_activity_actions (" +
    "action_id TEXT PRIMARY KEY, day_utc TEXT NOT NULL, profile TEXT NOT NULL, kind TEXT NOT NULL, " +
    "target_id TEXT, content_hash TEXT NOT NULL, expires_at TEXT NOT NULL, payload_json TEXT NOT NULL, " +
    "status TEXT NOT NULL, claim_token TEXT, heartbeat_id TEXT, started_at TEXT, outcome_ref TEXT, " +
    "verified_badge INTEGER NOT NULL DEFAULT 0, readback_json TEXT)"
  );

  const control = new RustyActivityControlStateMachine(storage, { verifyBudgetGrant: () => true });
  assert.deepEqual(control.getCommunityActionReservation('legacy-thread-reservation'), {
    idempotencyKey: 'legacy-thread-reservation', dayUtc, bucket: 'ordinary_comment',
    actionType: 'thread-participation', amount: 1, status: 'pending',
    createdAt: seededAt, updatedAt: seededAt, settledAt: null, jobId: 'legacy-thread-job'
  });
  const schema = storage.db.prepare(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name='rusty_activity_community_reservations'"
  ).get();
  assert.match(schema.sql, /status IN \('pending','started','uncertain','settled','released'\)/u);
  storage.db.prepare(
    "UPDATE rusty_activity_community_reservations SET status='started' WHERE idempotency_key=?"
  ).run('legacy-thread-reservation');
  assert.equal(control.getCommunityActionReservation('legacy-thread-reservation').status, 'started');

  const actionColumns = storage.db.prepare(
    'PRAGMA table_info(rusty_activity_actions)'
  ).all().map(row => row.name);
  assert.ok(actionColumns.includes('slot_released'),
    'legacy action tables gain the additive released-slot marker');

  const indexes = storage.db.prepare(
    "SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='rusty_activity_community_reservations'"
  ).all().map(row => row.name);
  assert.ok(indexes.includes('idx_rusty_activity_community_day_bucket_status'));
  assert.ok(indexes.includes('idx_rusty_activity_community_pending_created'));
});

test('isolated Durable Object host exposes no HTTP control surface', async () => {
  const response = await worker.fetch(new Request('https://offline.invalid/control'));
  assert.equal(response.status, 404);
  assert.equal(await response.text(), 'Not found');
});

test('production Durable Object budget gate rejects all grants', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage }, { RUSTY_ACTIVITY_CONTROL_OFFLINE_ONLY: 'false' });
  assert.throws(() => control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    dayUtc, fingerprint, seededAt, manifests: [manifest('blocked')],
    dailyCounts: dailyCounts(), heartbeatCounts: [], pendingPublicActions: 0,
    unknownPublicActions: 0, pendingCommunityReservations: 0, uncertainCommunityReservations: 0,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: [],
    lastPublicActionAt: null, lastPostAttemptAt: null, budgetGrant: grant()
  }), /account-wide-durable-object-budget-unverified/u);
  assert.deepEqual(control.getDayStatus(), { seeded: false });
  assert.equal(typeof control.prepareAction, 'function');
  assert.equal(typeof control.listPreparedActions, 'function');
  assert.equal(typeof control.listStartedActions, 'function');
});

test('DO day seed rejects missing, blocked, pending and unknown public usage reservation inventories', () => {
  const control = new RustyActivityControl({ storage: createStorage() });
  control.machine.verifyBudgetGrant = () => true;
  const base = {
    dayUtc, fingerprint, seededAt, manifests: [],
    dailyCounts: dailyCounts(), heartbeatCounts: [],
    pendingPublicActions: 0, unknownPublicActions: 0,
    pendingCommunityReservations: 0, uncertainCommunityReservations: 0,
    publicActionUsageReservationOwnerInventoryIssues: [],
    lastPublicActionAt: null, lastPostAttemptAt: null, budgetGrant: grant()
  };
  assert.throws(() => control.seedDay(base),
    /unresolved-public-action-usage-reservations-at-seed/u,
    'omitting the usage inventory must not silently seed an empty day');
  assert.throws(() => control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    ...base,
    publicActionUsageReservationOwnerInventoryStatus: 'blocked',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: []
  }), /unresolved-public-action-usage-reservations-at-seed/u);
  assert.throws(() => control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    ...base,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [{ reservationId: 'pending-usage' }],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: []
  }), /unresolved-public-action-usage-reservations-at-seed/u);
  assert.throws(() => control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    ...base,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [{ reservationId: 'unknown-usage' }],
    publicActionUsageReservationOwnerInventoryIssues: []
  }), /unresolved-public-action-usage-reservations-at-seed/u);
  assert.deepEqual(control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    ...base,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: []
  }), { status: 'seeded', dayUtc, actionCount: 0 });
  assert.throws(() => control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    ...base,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: [{ reason: 'contradictory-inventory' }]
  }), /unresolved-public-action-usage-reservations-at-seed/u,
  'a nominally complete inventory with recorded issues must not seed');
});

test('Durable Object exposes the AI writer ledger RPCs without opening the production budget gate', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  // Test-only override exercises the same offline SQLite transitions. The
  // separate production-gate test above proves the shipped constructor rejects grants.
  control.machine.verifyBudgetGrant = () => true;
  assert.deepEqual(control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    dayUtc, fingerprint, seededAt, manifests: [],
    dailyCounts: dailyCounts(), heartbeatCounts: [], pendingPublicActions: 0,
    unknownPublicActions: 0, pendingCommunityReservations: 0, uncertainCommunityReservations: 0,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: [],
    lastPublicActionAt: null, lastPostAttemptAt: null, budgetGrant: grant()
  }), { status: 'seeded', dayUtc, actionCount: 0 });
  const allowance = {
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189,
    bucketLimits: { aiCommunityWriting: 400, aiCommunityComments: 400 }
  };
  assert.throws(() => control.seedAiAllowance(allowance), /account-wide-durable-object-budget-unverified/u);
  // Direct machine seeding is restricted to this offline test fixture; the
  // host RPC method above remains closed until account-wide usage is proven.
  assert.deepEqual(control.machine.seedAiAllowance(allowance), { status: 'seeded', dayUtc });
  const reservationId = 'ai-writing:community-comment:scope-rpc-test:attempt-0';
  const reserved = control.reserveUsage('aiCommunityComments', 120, reservationId, seededAt);
  assert.deepEqual(reserved, { ok: true, reservation: { id: reservationId, status: 'pending' } });
  assert.equal(control.settleUsage(reservationId, 80, { usageSource: 'measured' }), true);
  assert.equal(control.settleUsage(reservationId, 80, { usageSource: 'measured' }), true);
  assert.equal(control.getAiQuotaLock(dayUtc), null);
  assert.deepEqual(control.listRecentPublicComments(5), []);
  assert.equal(control.saveAiQuotaLock({
    dayUtc, lockedAt: '2026-12-31T14:21:00.000Z',
    resetAt: '2027-01-01T00:00:00.000Z', reason: 'offline-test-lock', model: null
  }).saved, true);
  assert.equal(control.getAiQuotaLock(dayUtc).reason, 'offline-test-lock');
});

test('SQLite intent and outcome repository aliases match the D1 contract', () => {
  const control = new RustyActivityControl({ storage: createStorage() });
  control.machine.verifyBudgetGrant = () => true;
  control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    dayUtc, fingerprint, seededAt, manifests: [],
    dailyCounts: dailyCounts(), heartbeatCounts: [], pendingPublicActions: 0,
    unknownPublicActions: 0, pendingCommunityReservations: 0, uncertainCommunityReservations: 0,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: [],
    lastPublicActionAt: null, lastPostAttemptAt: null, budgetGrant: grant()
  });

  assert.equal(typeof control.saveIntent, 'function');
  assert.equal(typeof control.recordOutcome, 'function');
  const job = {
    id: 'intent-contract-job', idempotencyKey: 'intent-contract-key',
    priority: 1, state: 'queued', kind: 'ordinary-comment',
    sourceId: 'intent-contract-source', payload: {},
    scheduledAt: seededAt, createdAt: seededAt
  };
  control.saveJob(job);
  const intent = {
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: job.sourceId, workProfile: 'a', payload: { text: 'A bounded offline intent.' }
  };

  assert.equal(control.saveIntent(intent), true);
  assert.equal(control.saveIntent(intent), true);
  assert.throws(() => control.saveIntent({
    ...intent, payload: { text: 'conflicting payload' }
  }), /public action intent ID conflict/u);

  assert.equal(control.recordOutcome({
    actionId: job.id, idempotencyKey: job.idempotencyKey,
    transportOutcome: 'accepted',
    resolution: { state: 'uncertain', retryable: false }
  }), true);
  assert.equal(control.getPublicOutcome(job.id).kind, job.kind);
  assert.equal(control.getPublicOutcome(job.id).idempotencyKey, job.idempotencyKey);

  const directOutcome = control.recordPublicOutcome(job.id, {
    actionId: job.id,
    transportOutcome: 'accepted',
    resolution: { state: 'uncertain', retryable: false, reason: 'direct-rpc' }
  });
  assert.equal(directOutcome.kind, job.kind);
  assert.equal(directOutcome.idempotencyKey, job.idempotencyKey);
  assert.throws(() => control.recordPublicOutcome(job.id, {
    actionId: job.id, idempotencyKey: 'wrong-direct-key', transportOutcome: 'accepted'
  }), /public-action-outcome-intent-mismatch/u);
  assert.throws(() => control.recordPublicOutcome(job.id, {
    actionId: job.id, kind: 'thread-participation', transportOutcome: 'accepted'
  }), /public-action-outcome-intent-mismatch/u);
  assert.throws(() => control.recordPublicOutcome(job.id, {
    actionId: 'different-action', transportOutcome: 'accepted'
  }), /public-action-outcome-intent-mismatch/u);
  assert.throws(() => control.recordPublicOutcome(job.id, {
    actionId: job.id, communityReservationReleased: true, reservationId: 'forged',
    transportOutcome: 'not-sent'
  }), /reserved-community-release-marker-cannot-be-submitted-as-an-outcome/u);
  assert.throws(() => control.recordOutcome({
    actionId: job.id, idempotencyKey: 'wrong-intent-key',
    transportOutcome: 'accepted'
  }), /public-action-outcome-intent-mismatch/u);
  assert.throws(() => control.recordOutcome({
    actionId: job.id, idempotencyKey: job.idempotencyKey,
    kind: 'thread-participation', transportOutcome: 'accepted'
  }), /public-action-outcome-intent-mismatch/u);
  assert.throws(() => control.recordOutcome({
    actionId: job.id, idempotencyKey: job.idempotencyKey,
    communityReservationReleased: true, reservationId: 'forged',
    transportOutcome: 'not-sent'
  }), /reserved-community-release-marker-cannot-be-submitted-as-an-outcome/u);
  assert.equal(control.saveIntent(intent), false);

  assert.equal(control.recordOutcome({
    actionId: job.id, idempotencyKey: job.idempotencyKey,
    transportOutcome: 'rejected',
    resolution: { state: 'not-visible', retryable: true }
  }), true);
  assert.equal(control.getPublicOutcome(job.id).resolution.retryable, true);
  assert.equal(control.saveIntent(intent), true);
});

test('D1-independent action queue prepares exact manifests idempotently and lists bounded profile work', () => {
  const { control } = machine();
  seed(control, []);
  const first = { ...manifest('queued-a1', { profile: 'a' }), dayUtc };
  const second = { ...manifest('queued-a2', { profile: 'a' }), dayUtc };
  const otherProfile = { ...manifest('queued-b1', { profile: 'b' }), dayUtc };
  const now = '2026-12-31T14:30:00.000Z';
  assert.deepEqual(control.prepareAction({ manifest: first, now }),
    { status: 'prepared', actionId: 'queued-a1' });
  assert.deepEqual(control.prepareAction({ manifest: first, now }),
    { status: 'already-prepared', actionId: 'queued-a1' });
  control.prepareAction({ manifest: second, now });
  control.prepareAction({ manifest: otherProfile, now });
  assert.deepEqual(control.listPreparedActions({ dayUtc, profile: 'a', now, limit: 1 }).map(item => item.actionId),
    ['queued-a1']);
  assert.deepEqual(control.listPreparedActions({ dayUtc, profile: 'b', now }).map(item => item.actionId),
    ['queued-b1']);
  assert.equal(control.listPreparedActions({ dayUtc, profile: 'a', now, limit: 25 }).length, 2);
  assert.throws(() => control.listPreparedActions({ dayUtc, profile: 'a', now, limit: 26 }),
    /invalid-prepared-action-limit/u);
});

test('action claims require the exact active unexpired Durable Object heartbeat lease', () => {
  const now = '2026-12-31T14:30:00.000Z';
  const missing = machine();
  seed(missing.control, []);
  const missingAction = manifest('claim-without-do-lease');
  missing.control.prepareAction({ manifest: missingAction, now });
  assert.throws(() => missing.control.claimAction({
    actionId: missingAction.actionId, profile: 'a', heartbeatId: 'missing-lease-run', now
  }), /heartbeat-lease-not-owned-or-expired/u,
  'a caller-supplied heartbeat ID is not proof of a DO-owned lease');

  const wrongOwner = machine();
  seed(wrongOwner.control, []);
  const wrongOwnerAction = manifest('claim-with-wrong-do-lease-owner');
  wrongOwner.control.prepareAction({ manifest: wrongOwnerAction, now });
  wrongOwner.control.acquireHeartbeatLease('actual-owner-run', now, 30_000);
  assert.throws(() => wrongOwner.control.claimAction({
    actionId: wrongOwnerAction.actionId, profile: 'a', heartbeatId: 'different-caller-run', now
  }), /heartbeat-lease-not-owned-or-expired/u,
  'a different workflow cannot borrow another run\'s active DO lease');

  const expired = machine();
  seed(expired.control, []);
  const expiredAction = manifest('claim-with-expired-do-lease');
  expired.control.prepareAction({ manifest: expiredAction, now });
  expired.control.acquireHeartbeatLease('expired-lease-run', now, 1_000);
  assert.throws(() => expired.control.claimAction({
    actionId: expiredAction.actionId,
    profile: 'a',
    heartbeatId: 'expired-lease-run',
    now: '2026-12-31T14:30:01.001Z'
  }), /heartbeat-lease-not-owned-or-expired/u,
  'an expired DO lease cannot authorise a new public-action claim');
});

test('D1-independent action queue rejects conflicting, expired, wrong-day and already-claimed work', () => {
  const { control } = machine();
  seed(control, []);
  const now = '2026-12-31T14:30:00.000Z';
  const action = { ...manifest('queued-conflict'), dayUtc };
  control.prepareAction({ manifest: action, now });
  assert.throws(() => control.prepareAction({
    manifest: { ...action, payloadJson: JSON.stringify({ text: 'different payload' }) }, now
  }), /conflicting-action-manifest/u);
  assert.throws(() => control.prepareAction({
    manifest: { ...manifest('queued-expired', { expiresAt: '2026-12-31T14:29:59.000Z' }), dayUtc }, now
  }), /prepared-action-expired/u);
  assert.throws(() => control.prepareAction({
    manifest: { ...manifest('queued-wrong-day'), dayUtc: '2027-01-01' }, now
  }), /action-day-mismatch/u);
  claim(control, 'queued-conflict', 'a', 'heartbeat-queue', now);
  assert.deepEqual(control.listPreparedActions({ dayUtc, profile: 'a', now }).map(item => item.actionId), []);
  assert.throws(() => control.prepareAction({ manifest: action, now }),
    /action-already-claimed/u);
});

test('D1-independent action queue enforces the 100-manifest daily storage bound', () => {
  const { control } = machine();
  seed(control, []);
  const now = '2026-12-31T14:30:00.000Z';
  for (let index = 1; index <= 100; index += 1) {
    control.prepareAction({
      manifest: { ...manifest('bounded-queue-' + index), dayUtc },
      now
    });
  }
  assert.equal(control.listPreparedActions({ dayUtc, profile: 'a', now, limit: 25 }).length, 25);
  assert.throws(() => control.prepareAction({
    manifest: { ...manifest('bounded-queue-101'), dayUtc },
    now
  }), /prepared-action-queue-full/u);
});

test('D1-independent action queue refuses an expired budget grant and a missing seeded day', () => {
  const { control } = machine();
  assert.throws(() => control.prepareAction({
    manifest: { ...manifest('queue-unseeded'), dayUtc },
    now: '2026-12-31T14:30:00.000Z'
  }), /activity-day-not-seeded/u);
  const expiredGrant = {
    grantId: 'expired-offline-grant',
    expiresAt: '2026-12-31T14:29:00.000Z'
  };
  seed(control, [], { budgetGrant: expiredGrant });
  assert.throws(() => control.prepareAction({
    manifest: { ...manifest('queue-grant-expired'), dayUtc },
    now: '2026-12-31T14:30:00.000Z'
  }), /account-wide-durable-object-budget-grant-expired/u);
  assert.throws(() => control.listPreparedActions({
    dayUtc, profile: 'a', now: '2026-12-31T14:30:00.000Z'
  }), /account-wide-durable-object-budget-grant-expired/u);
});

test('public action result requires the correct rendered badge surface for each action kind', () => {
  const { control } = machine();
  seed(control, [
    manifest('source-comment', { kind: 'comment' }),
    manifest('source-post', { kind: 'post' })
  ]);
  const comment = claim(control, 'source-comment', 'a', 'heartbeat-source-comment', '2026-12-31T14:30:00.000Z');
  assert.deepEqual(control.recordActionResult({
    actionId: comment.actionId,
    claimToken: comment.claimToken,
    proof: validProof(comment, { verificationSource: 'rendered-public-profile' })
  }), { status: 'quarantined', actionId: comment.actionId, idempotent: false },
  'comments require the rendered public parent-post page, not the profile Posts tab');

  const post = claim(control, 'source-post', 'a', 'heartbeat-source-comment', '2026-12-31T14:30:21.000Z');
  assert.deepEqual(control.recordActionResult({
    actionId: post.actionId,
    claimToken: post.claimToken,
    proof: validProof(post, { verificationSource: 'rendered-public-post-page' })
  }), { status: 'quarantined', actionId: post.actionId, idempotent: false },
  'original posts require the rendered public-profile Posts tab, not a parent-post page');
});

test('GET-only recovery adapter verifies a started comment using the rendered public post page', async () => {
  const { control } = machine();
  const action = {
    ...manifest('recovery-adapter-comment', {
      kind: 'comment',
      payload: { postId: 'target-recovery-adapter-comment', text: 'The queue needs one clear owner.' }
    }),
    dayUtc
  };
  seed(control, [action]);
  const startedAt = '2026-12-31T14:30:00.000Z';
  const started = claim(control, action.actionId, 'a', 'heartbeat-recovery-adapter', startedAt);
  const calls = [];
  let submitCalls = 0;
  const platform = {
    async submit() {
      submitCalls += 1;
      throw new Error('GET-only recovery must never submit a public action');
    },
    async readPublic(...args) {
      calls.push(args);
      return {
        available: true,
        visible: true,
        verified: true,
        verificationStatus: 'verified',
        remoteId: 'remote-recovery-comment',
        threadListed: true,
        readbackStatusCode: 200,
        readbackAt: '2026-12-31T14:30:01.000Z',
        outcomeRef: 'https://www.moltbook.com/post/target-recovery-adapter-comment',
        renderedBadgeEvidence: {
          source: 'public-post-page-html',
          found: true,
          verified: true,
          commentId: 'remote-recovery-comment'
        }
      };
    }
  };
  const adapter = createPublicActionRecoveryAdapter({
    control, platform,
    nowProvider: () => '2026-12-31T14:30:02.000Z'
  });
  const result = await adapter.recoverStartedActions({ dayUtc, profile: 'a' });
  assert.deepEqual(result, {
    status: 'processed', recovered: 1, quarantined: 0, notSent: 0,
    actions: [{ actionId: action.actionId, status: 'verified', readbackPerformed: true }]
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], action.actionId);
  assert.equal(calls[0][1].id, action.actionId);
  assert.equal(calls[0][1].kind, 'ordinary-comment');
  assert.equal(calls[0][1].sourceId, action.targetId);
  assert.equal(calls[0][1].createdAt, startedAt);
  assert.deepEqual(calls[0][1].payload, JSON.parse(action.payloadJson));
  assert.equal(calls[0][2], null);
  assert.deepEqual(calls[0][3], { recovery: true });
  assert.equal(submitCalls, 0);
  assert.equal(started.status, 'started');
  assert.equal(control.getDayStatus().quarantined, 0);
  assert.deepEqual(control.listStartedActions({ dayUtc, profile: 'a', now: '2026-12-31T14:30:03.000Z' }), []);
});

test('GET-only recovery adapter quarantines visible but unverified results without a second POST', async () => {
  const { control } = machine();
  const action = {
    ...manifest('recovery-adapter-ambiguous', {
      kind: 'reply',
      payload: { postId: 'target-recovery-adapter-ambiguous', text: 'A visible reply without a green badge is not verified.' }
    }),
    dayUtc
  };
  seed(control, [action]);
  claim(control, action.actionId, 'a', 'heartbeat-recovery-ambiguous', '2026-12-31T14:30:00.000Z');
  let readCalls = 0;
  const platform = {
    async readPublic() {
      readCalls += 1;
      return {
        available: true, visible: true, verified: false, verificationStatus: 'unknown',
        remoteId: 'remote-ambiguous-reply',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', found: true, verified: false,
          commentId: 'remote-ambiguous-reply'
        }
      };
    }
  };
  const adapter = createPublicActionRecoveryAdapter({
    control, platform, nowProvider: () => '2026-12-31T14:30:02.000Z'
  });
  const result = await adapter.recoverStartedActions({ dayUtc, profile: 'a' });
  assert.equal(result.quarantined, 1);
  assert.deepEqual(result.actions, [{
    actionId: action.actionId, status: 'quarantined', readbackPerformed: true
  }]);
  assert.equal(readCalls, 1);
  assert.equal(control.getDayStatus().quarantined, 1);
  assert.deepEqual(control.listStartedActions({ dayUtc, profile: 'a', now: '2026-12-31T14:30:03.000Z' }), []);
});

test('GET-only recovery adapter quarantines a green badge from the wrong rendered page surface', async () => {
  const { control } = machine();
  const action = {
    ...manifest('recovery-adapter-wrong-surface', {
      kind: 'comment',
      payload: { postId: 'target-recovery-adapter-wrong-surface', text: 'The wrong page cannot verify this comment.' }
    }),
    dayUtc
  };
  seed(control, [action]);
  claim(control, action.actionId, 'a', 'heartbeat-recovery-wrong-surface', '2026-12-31T14:30:00.000Z');
  const adapter = createPublicActionRecoveryAdapter({
    control,
    platform: {
      async readPublic() {
        return {
          available: true, visible: true, verified: true, verificationStatus: 'verified',
          remoteId: 'remote-wrong-surface',
          renderedBadgeEvidence: {
            source: 'public-profile-posts-tab-html', found: true, verified: true,
            commentId: 'remote-wrong-surface'
          }
        };
      }
    },
    nowProvider: () => '2026-12-31T14:30:02.000Z'
  });
  const result = await adapter.recoverStartedActions({ dayUtc, profile: 'a' });
  assert.equal(result.quarantined, 1);
  assert.equal(control.getDayStatus().quarantined, 1);
});

test('GET-only recovery adapter leaves a claim started when the recovery read is rejected before network I/O', async () => {
  const { control } = machine();
  const action = {
    ...manifest('recovery-adapter-not-sent', {
      kind: 'comment',
      payload: { postId: 'target-recovery-adapter-not-sent', text: 'A safe read can be retried later.' }
    }),
    dayUtc
  };
  seed(control, [action]);
  const startedAt = '2026-12-31T14:30:00.000Z';
  const started = claim(control, action.actionId, 'a', 'heartbeat-recovery-not-sent', startedAt);
  let nowTick = 0;
  const platform = {
    async readPublic() {
      const error = new Error('recovery read lane is exhausted before fetch');
      error.code = 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED';
      error.notSent = true;
      throw error;
    }
  };
  const adapter = createPublicActionRecoveryAdapter({
    control, platform,
    nowProvider: () => new Date(Date.parse(startedAt) + (++nowTick * 1_000)).toISOString()
  });
  const held = await adapter.recoverStartedActions({ dayUtc, profile: 'a' });
  assert.equal(held.status, 'held');
  assert.equal(held.notSent, 1);
  assert.deepEqual(held.actions, [{
    actionId: action.actionId, status: 'not-sent', readbackPerformed: false
  }]);
  assert.equal(control.listStartedActions({ dayUtc, profile: 'a', now: '2026-12-31T23:45:02.000Z' }).length, 1);

  platform.readPublic = async () => ({
    available: true, visible: true, verified: true, verificationStatus: 'verified',
    remoteId: 'remote-recovered-after-not-sent',
    threadListed: true,
    readbackStatusCode: 200,
    readbackAt: '2026-12-31T14:30:02.000Z',
    outcomeRef: 'https://www.moltbook.com/post/target-recovery-adapter-not-sent',
    renderedBadgeEvidence: {
      source: 'public-post-page-html', found: true, verified: true,
      commentId: 'remote-recovered-after-not-sent'
    }
  });
  const recovered = await adapter.recoverStartedActions({ dayUtc, profile: 'a' });
  assert.equal(recovered.recovered, 1);
  assert.equal(started.status, 'started');
});

test('GET-only recovery adapter maps original posts to rendered profile proof', async () => {
  const { control } = machine();
  const action = {
    ...manifest('recovery-adapter-post', {
      profile: 'a', kind: 'post', payload: { text: 'The kettle has better meeting discipline than the calendar.' }
    }),
    dayUtc
  };
  seed(control, [action]);
  claim(control, action.actionId, 'a', 'heartbeat-recovery-post', '2026-12-31T14:30:00.000Z');
  const adapter = createPublicActionRecoveryAdapter({
    control,
    platform: {
      async readPublic() {
        return {
          available: true, visible: true, verified: true, verificationStatus: 'verified',
          remoteId: 'remote-recovery-post',
          profileListed: true,
          profileTab: 'Posts',
          readbackStatusCode: 200,
          readbackAt: '2026-12-31T14:30:01.000Z',
          outcomeRef: 'https://www.moltbook.com/u/test-agent?tab=posts',
          renderedBadgeEvidence: {
            source: 'public-profile-posts-tab-html', found: true, verified: true,
            postId: 'remote-recovery-post'
          }
        };
      }
    },
    nowProvider: () => '2026-12-31T14:30:02.000Z'
  });
  const result = await adapter.recoverStartedActions({ dayUtc, profile: 'a' });
  assert.equal(result.recovered, 1);
  assert.equal(control.getDayStatus().quarantined, 0);
  assert.deepEqual(control.listStartedActions({ dayUtc, profile: 'a', now: '2026-12-31T14:30:03.000Z' }), []);
});

test('public action result quarantines pre-claim and future rendered readback timestamps', () => {
  const { control } = machine();
  seed(control, [
    manifest('stale-readback-proof'),
    manifest('future-readback-proof'),
    manifest('future-after-result-proof')
  ]);
  const staleClaim = claim(control, 'stale-readback-proof', 'a', 'heartbeat-stale-proof', '2026-12-31T14:30:00.000Z');
  assert.deepEqual(control.recordActionResult({
    actionId: staleClaim.actionId,
    claimToken: staleClaim.claimToken,
    proof: validProof(staleClaim, { readbackAt: '2026-12-31T14:29:59.999Z' })
  }), { status: 'quarantined', actionId: staleClaim.actionId, idempotent: false });

  const futureClaim = claim(control, 'future-readback-proof', 'a', 'heartbeat-stale-proof', '2026-12-31T14:30:21.000Z');
  assert.deepEqual(control.recordActionResult({
    actionId: futureClaim.actionId,
    claimToken: futureClaim.claimToken,
    proof: validProof(futureClaim, { readbackAt: '2999-12-31T23:59:59.000Z' })
  }), { status: 'quarantined', actionId: futureClaim.actionId, idempotent: false });

  const afterResultClaim = claim(
    control, 'future-after-result-proof', 'a', 'heartbeat-stale-proof',
    '2026-12-31T14:30:42.000Z'
  );
  assert.deepEqual(control.recordActionResult({
    actionId: afterResultClaim.actionId,
    claimToken: afterResultClaim.claimToken,
    proof: validProof(afterResultClaim, { readbackAt: '2026-12-31T14:30:43.000Z' }),
    now: '2026-12-31T14:30:42.500Z'
  }), { status: 'quarantined', actionId: afterResultClaim.actionId, idempotent: false },
  'a readback timestamp after the recorded result time is not accepted even if before wall clock');
});

test('started-action recovery returns persisted claim tokens by profile without creating a new claim', () => {
  const { control } = machine();
  seed(control, [
    manifest('recover-a', { profile: 'a' }),
    manifest('recover-b', { profile: 'b' })
  ]);
  const nowA = '2026-12-31T14:30:00.000Z';
  const nowB = '2026-12-31T14:30:21.000Z';
  const startedA = claim(control, 'recover-a', 'a', 'heartbeat-recovery-a', nowA);
  const startedB = claim(control, 'recover-b', 'b', 'heartbeat-recovery-a', nowB);
  const recoveredA = control.listStartedActions({ dayUtc, profile: 'a', now: nowB });
  const recoveredB = control.listStartedActions({ dayUtc, profile: 'b', now: nowB });
  assert.equal(recoveredA.length, 1);
  assert.equal(recoveredA[0].actionId, 'recover-a');
  assert.equal(recoveredA[0].claimToken, startedA.claimToken);
  assert.equal(recoveredA[0].startedAt, nowA);
  assert.equal(recoveredB.length, 1);
  assert.equal(recoveredB[0].actionId, 'recover-b');
  assert.equal(recoveredB[0].claimToken, startedB.claimToken);
  assert.throws(() => claim(control, 'recover-a', 'a', 'heartbeat-recovery-a', nowB),
    /action-not-prepared/u);
});

test('started-action recovery remains available after send grant and manifest expiry', () => {
  const { control } = machine();
  const grantExpiresAt = '2026-12-31T14:31:00.000Z';
  const action = {
    ...manifest('recover-after-expiry', { expiresAt: '2026-12-31T14:30:30.000Z' }),
    dayUtc
  };
  seed(control, [action], { budgetGrant: { grantId: 'short-lived-grant', expiresAt: grantExpiresAt } });
  const startedAt = '2026-12-31T14:30:00.000Z';
  const started = claim(control, action.actionId, 'a', 'heartbeat-before-expiry', startedAt);
  const recoveryAt = '2026-12-31T14:32:00.000Z';
  const recovered = control.listStartedActions({ dayUtc, profile: 'a', now: recoveryAt });
  assert.equal(recovered.length, 1);
  assert.equal(recovered[0].actionId, action.actionId);
  assert.equal(recovered[0].claimToken, started.claimToken);
  assert.equal(recovered[0].expiresAt, action.expiresAt);
});

test('started-action recovery excludes prepared, verified and quarantined actions', () => {
  const { control } = machine();
  seed(control, [
    manifest('recovery-verified'),
    manifest('recovery-quarantined'),
    manifest('recovery-started'),
    manifest('recovery-prepared')
  ]);
  const verifiedClaim = claim(control, 'recovery-verified', 'a', 'heartbeat-v', '2026-12-31T14:30:00.000Z');
  assert.deepEqual(control.recordActionResult({
    actionId: 'recovery-verified',
    claimToken: verifiedClaim.claimToken,
    proof: validProof(verifiedClaim, { readbackAt: '2026-12-31T14:30:01.000Z' })
  }), { status: 'verified', actionId: 'recovery-verified', idempotent: false });
  const quarantinedClaim = claim(control, 'recovery-quarantined', 'a', 'heartbeat-v', '2026-12-31T14:30:21.000Z');
  assert.deepEqual(control.recordActionResult({
    actionId: 'recovery-quarantined',
    claimToken: quarantinedClaim.claimToken,
    proof: validProof(quarantinedClaim, {
      visible: false, verifiedBadge: false, readbackAt: '2026-12-31T23:45:22.000Z'
    })
  }), { status: 'quarantined', actionId: 'recovery-quarantined', idempotent: false });
  const startedClaim = claim(control, 'recovery-started', 'a', 'heartbeat-v', '2026-12-31T14:30:42.000Z');
  const recovered = control.listStartedActions({
    dayUtc, profile: 'a', now: '2026-12-31T14:31:00.000Z', limit: 25
  });
  assert.deepEqual(recovered.map(item => item.actionId), ['recovery-started']);
  assert.equal(recovered[0].claimToken, startedClaim.claimToken);
});

test('snapshot import acknowledgement is immutable, replay-safe and survives DO restart', () => {
  const { storage, control } = machine();
  const snapshotImport = verifiedSnapshotImport();
  const seeded = seed(control, [], { snapshotImport });
  assert.deepEqual(seeded, {
    status: 'seeded', dayUtc, actionCount: 0, snapshotImportAcknowledged: true
  });

  const expectedAck = {
    status: 'acknowledged',
    dayUtc,
    snapshotAt: snapshotImport.snapshotAt,
    fingerprint,
    sectionCounts: snapshotImport.sectionCounts,
    sourceRowCount: snapshotImport.sourceRowCount,
    publicPostCountReadback: snapshotImport.publicPostCountReadback,
    d1SubmittedPostAttempts: snapshotImport.d1SubmittedPostAttempts,
    acknowledgedAt: seededAt
  };
  assert.deepEqual(control.getSnapshotImportAcknowledgement(), expectedAck);

  const restarted = machine(storage).control;
  assert.deepEqual(restarted.getSnapshotImportAcknowledgement(), expectedAck);
  const replay = seed(restarted, [], { snapshotImport });
  assert.equal(replay.status, 'already-seeded');
  assert.equal(replay.snapshotImportAcknowledged, true);

  const changedCounts = verifiedSnapshotImport({
    sectionCounts: { runtimeRecords: snapshotImport.sectionCounts.runtimeRecords + 1 }
  });
  assert.throws(
    () => seed(restarted, [], { snapshotImport: changedCounts }),
    /snapshot-import-ack-content-mismatch/u
  );
  assert.throws(
    () => storage.sql.exec(
      'UPDATE rusty_activity_snapshot_import_ack SET fingerprint=? WHERE singleton=1',
      'b'.repeat(64)
    ),
    /snapshot-import-ack-immutable/u
  );
  assert.throws(
    () => storage.sql.exec('DELETE FROM rusty_activity_snapshot_import_ack WHERE singleton=1'),
    /snapshot-import-ack-immutable/u
  );
});

test('snapshot acknowledgement preserves public feed count separately from conservative post cap', () => {
  const { control } = machine();
  const snapshotImport = verifiedSnapshotImport({
    d1SubmittedPostAttempts: {
      status: 'available',
      count: 1,
      persistedCount: 1,
      submissionMarkerCount: 0,
      source: 'd1-started-public-submission-markers'
    }
  });
  const seeded = seed(control, [], {
    snapshotImport,
    dailyCounts: { postsCommitted: 1 }
  });

  assert.equal(seeded.status, 'seeded');
  assert.equal(control.getDayStatus().postsCommitted, 1);
  assert.equal(control.getSnapshotImportAcknowledgement().publicPostCountReadback.count, 0);
});

test('snapshot acknowledgement rejects a public count above the conservative post cap', () => {
  const { control } = machine();
  const base = verifiedSnapshotImport();
  const snapshotImport = verifiedSnapshotImport({
    publicPostCountReadback: {
      ...base.publicPostCountReadback,
      count: 1,
      postIds: ['public-post-1']
    }
  });

  assert.throws(
    () => seed(control, [], { snapshotImport, dailyCounts: { postsCommitted: 0 } }),
    /snapshot-import-public-post-readback-invalid/u
  );
});

test('snapshot import acknowledgement preserves the D1 started-post lower bound', () => {
  const { control } = machine();
  const d1SubmittedPostAttempts = {
    status: 'available',
    count: 1,
    persistedCount: 0,
    submissionMarkerCount: 1,
    source: 'd1-started-public-submission-markers'
  };
  const snapshotImport = verifiedSnapshotImport({ d1SubmittedPostAttempts });
  const seeded = seed(control, [], {
    snapshotImport,
    dailyCounts: { postsCommitted: 1 }
  });

  assert.equal(seeded.snapshotImportAcknowledged, true);
  assert.deepEqual(
    control.getSnapshotImportAcknowledgement().d1SubmittedPostAttempts,
    d1SubmittedPostAttempts
  );
  assert.throws(
    () => seed(control, [], {
      snapshotImport,
      dailyCounts: { postsCommitted: 0 }
    }),
    /snapshot-import-post-attempt-lower-bound-invalid/u
  );
});

test('snapshot import acknowledgement and day seed roll back together on an injected crash', () => {
  const storage = createStorage({
    failOnStatement: statement => /^INSERT INTO rusty_activity_heartbeat_counts/iu.test(statement.trim())
  });
  const { control } = machine(storage);
  assert.throws(
    () => seed(control, [], {
      snapshotImport: verifiedSnapshotImport(),
      heartbeatCounts: [{
        heartbeatId: 'rusty-online-20261231142000000',
        commentReplyCount: 1
      }]
    }),
    /injected-sql-failure/u
  );
  assert.deepEqual(control.getDayStatus(), { seeded: false });
  assert.deepEqual(control.getSnapshotImportAcknowledgement(), { status: 'missing' });
});

test('offline state machine seeds once and treats an identical seed as idempotent', () => {
  const { control } = machine();
  assert.deepEqual(seed(control, [manifest('one')]), { status: 'seeded', dayUtc, actionCount: 1 });
  assert.equal(seed(control, [manifest('one')]).status, 'already-seeded');
  assert.equal(control.getDayStatus().seeded, true);
});

test('seed rejects an incomplete heartbeat-count inventory before writing any seed rows', () => {
  const { control } = machine();
  assert.throws(() => seed(control, [], {
    heartbeatCountInventoryStatus: 'incomplete',
    heartbeatCountInventoryIssues: [{ reason: 'heartbeat-count-history-missing' }]
  }), /heartbeat-count-inventory-incomplete-at-seed/u);
  assert.deepEqual(control.getDayStatus(), { seeded: false });
});

test('seed acknowledgement returns the exact persisted snapshot fingerprint after object restart', () => {
  const { storage, control } = machine();
  assert.deepEqual(seed(control, []), { status: 'seeded', dayUtc, actionCount: 0 });
  const firstReadback = control.getDayStatus();
  assert.equal(firstReadback.seedFingerprint, fingerprint);
  assert.equal(firstReadback.seededAt, seededAt);

  const restarted = machine(storage).control;
  const restartedReadback = restarted.getDayStatus();
  assert.equal(restartedReadback.seedFingerprint, fingerprint);
  assert.equal(restartedReadback.seededAt, seededAt);
  assert.equal(seed(restarted, []).status, 'already-seeded');
  assert.throws(() => seed(restarted, [], { fingerprint: 'c'.repeat(64) }),
    /conflicting-or-previous-day-seed/u);
  assert.equal(restarted.getDayStatus().seedFingerprint, fingerprint);
});

test('interrupted atomic seed rolls back the fingerprint acknowledgement and all seed rows', () => {
  const { storage, control } = machine();
  const originalExec = storage.sql.exec;
  storage.sql.exec = (statement, ...bindings) => {
    if (statement.includes('INSERT INTO rusty_activity_heartbeat_counts')) {
      throw new Error('injected-seed-crash-before-commit');
    }
    return originalExec(statement, ...bindings);
  };

  assert.throws(() => seed(control, [manifest('crash-seed-action')], {
    heartbeatCounts: [{
      heartbeatId: 'rusty-online-20261231142000000',
      commentReplyCount: 1
    }]
  }), /injected-seed-crash-before-commit/u);
  storage.sql.exec = originalExec;

  assert.deepEqual(control.getDayStatus(), { seeded: false });
  assert.deepEqual(seed(control, [manifest('crash-seed-action')], {
    heartbeatCounts: [{
      heartbeatId: 'rusty-online-20261231142000000',
      commentReplyCount: 1
    }]
  }), { status: 'seeded', dayUtc, actionCount: 1 });
  assert.equal(control.getDayStatus().seedFingerprint, fingerprint);
});

test('replaying the original seed after a claim does not compare against mutable live pacing', () => {
  const { control } = machine();
  const action = manifest('seed-replay-after-start');
  seed(control, [action]);
  claim(control, action.actionId, 'a', 'hb', '2026-12-31T14:30:00.000Z');
  assert.equal(seed(control, [action]).status, 'already-seeded');
});

test('same fingerprint cannot conceal changed manifests or counters', () => {
  const { control } = machine();
  seed(control, [manifest('one')]);
  assert.throws(() => seed(control, [manifest('one', { payload: { text: 'changed' } })]), /seed-fingerprint-content-mismatch/u);
  assert.throws(() => seed(control, [manifest('one')], { dailyCounts: { commentReplyCommitted: 1 } }), /seed-fingerprint-content-mismatch/u);
});

test('conflicting day or seed fingerprint cannot overwrite an existing ledger', () => {
  const { control } = machine();
  seed(control, [manifest('one')]);
  assert.throws(() => seed(control, [], { fingerprint: 'c'.repeat(64) }), /conflicting-or-previous-day-seed/u);
});

test('seed refuses missing counts, unavailable post readback, and unresolved public or community actions', () => {
  const { control } = machine();
  assert.throws(() => seed(control, [], { dailyCounts: { verified: false, postCountReadbackVerified: true } }), /daily-counts-unverified/u);
  assert.throws(() => seed(control, [], { dailyCounts: { postCountReadbackVerified: false } }), /daily-counts-unverified/u);
  assert.throws(() => seed(control, [], { pendingPublicActions: 1 }), /unresolved-public-actions-at-seed/u);
  assert.throws(() => seed(control, [], { unknownPublicActions: 1 }), /unresolved-public-actions-at-seed/u);
  assert.throws(() => seed(control, [], { pendingCommunityReservations: 1 }), /unresolved-public-actions-at-seed/u);
  assert.throws(() => seed(control, [], { uncertainCommunityReservations: 1 }), /unresolved-public-actions-at-seed/u);
});

test('follow seed count is mandatory, bounded and immutable on idempotent reseed', () => {
  const missingControl = machine().control;
  assert.throws(() => seed(missingControl, [], {
    dailyCounts: { followCommitted: undefined }
  }), /daily-counts-out-of-range/u);

  const overflowControl = machine().control;
  assert.throws(() => seed(overflowControl, [], {
    dailyCounts: { followCommitted: 4 }
  }), /daily-counts-out-of-range/u);

  const control = machine().control;
  const followReservations = [
    seededCommunityReservation({
      idempotencyKey: 'follow-seed-one:community:' + dayUtc + ':first-attempt',
      actionType: 'follow-agent'
    }),
    seededCommunityReservation({
      idempotencyKey: 'follow-seed-two:community:' + dayUtc + ':first-attempt',
      actionType: 'follow-agent'
    })
  ];
  seed(control, [], {
    dailyCounts: { followCommitted: 2 },
    communityReservations: followReservations
  });
  assert.equal(control.getDayStatus().followCommitted, 2);
  assert.throws(() => seed(control, [], {
    dailyCounts: { followCommitted: 1 },
    communityReservations: [followReservations[0]]
  }), /seed-fingerprint-content-mismatch/u);
  assert.equal(control.getDayStatus().followCommitted, 2);
});

test('SQLite community reservation ledger preserves owner binding, idempotency and guarded state transitions', () => {
  const { control } = machine();
  seed(control, []);
  const owner = saveCommunityReservationOwner(control, {
    jobId: 'thread-job', idempotencyKey: 'thread-job-key'
  });
  const reserved = control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: owner.jobId, now: owner.now
  });
  assert.equal(reserved.ok, true);
  assert.equal(reserved.reused, false);
  assert.equal(reserved.reservation.status, 'pending');
  assert.equal(reserved.reservation.jobId, owner.jobId);
  assert.deepEqual(control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: owner.jobId, now: '2026-12-31T14:31:00.000Z'
  }), { ok: true, reservation: reserved.reservation, reused: true });

  assert.throws(() => control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    now: '2026-12-31T14:31:00.000Z'
  }), /community-reservation-job-id/u);
  assert.throws(() => control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: 'missing-owner', now: '2026-12-31T14:31:00.000Z'
  }), /community-action-reservation-owner-job-not-found/u);

  const otherOwner = saveCommunityReservationOwner(control, {
    jobId: 'other-thread-job', idempotencyKey: 'other-thread-key'
  });
  assert.throws(() => control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: otherOwner.jobId, now: '2026-12-31T14:31:00.000Z'
  }), /community-action-reservation-owner-key-mismatch/u);

  const badIntent = saveCommunityReservationOwner(control, {
    jobId: 'bad-intent-job', idempotencyKey: 'bad-intent-key',
    intentSourceId: 'different-source'
  });
  assert.throws(() => control.reserveCommunityAction({
    idempotencyKey: badIntent.reservationKey, actionType: badIntent.actionType,
    jobId: badIntent.jobId, now: badIntent.now
  }), /community-action-reservation-owner-intent-mismatch/u);

  const crossLinkedControl = machine().control;
  seed(crossLinkedControl, []);
  const crossOwner = {
    id: 'cross-owner-job', idempotencyKey: 'cross-owner-key',
    kind: 'thread-participation', sourceId: 'cross-owner-source',
    state: 'queued', createdAt: '2026-12-31T14:30:00.000Z',
    payload: { communityReservationKey: 'cross-owner-key:community:2026-12-31:first-attempt' }
  };
  const wrongParent = {
    id: 'wrong-parent-job', idempotencyKey: 'wrong-parent-key',
    kind: 'thread-participation', sourceId: 'cross-owner-source',
    state: 'queued', createdAt: '2026-12-31T14:30:00.000Z'
  };
  crossLinkedControl.saveJob(crossOwner);
  crossLinkedControl.saveJob(wrongParent);
  crossLinkedControl.savePublicActionIntent({
    id: crossOwner.id, idempotencyKey: crossOwner.idempotencyKey,
    kind: crossOwner.kind, sourceId: crossOwner.sourceId, payload: {}
  }, wrongParent.id, 1);
  assert.throws(() => crossLinkedControl.reserveCommunityAction({
    idempotencyKey: crossOwner.payload.communityReservationKey,
    actionType: crossOwner.kind, jobId: crossOwner.id,
    now: '2026-12-31T14:30:00.000Z'
  }), /community-action-reservation-owner-intent-mismatch/u);

  const uncertain = control.markCommunityActionUncertain(owner.reservationKey, '2026-12-31T14:32:00.000Z');
  assert.equal(uncertain.status, 'uncertain');
  assert.equal(control.markCommunityActionUncertain(owner.reservationKey, '2026-12-31T14:33:00.000Z').status, 'uncertain');
  const snapshot = control.getCommunityActionBudgetSnapshot('2026-12-31T14:34:00.000Z');
  assert.equal(snapshot.buckets.ordinary_comment.uncertain, 1);
  assert.equal(snapshot.buckets.ordinary_comment.committed, 1);

  assert.throws(() => control.releaseCommunityAction(owner.reservationKey, {
    now: '2026-12-31T14:35:00.000Z', verifiedNotVisible: true, transportOutcome: 'timeout'
  }), /release-requires-confirmed-unsent-or-rejected-transport/u);
  const settled = control.settleCommunityAction(owner.reservationKey, {
    now: '2026-12-31T14:36:00.000Z', verifiedVisible: true
  });
  assert.equal(settled.status, 'settled');
  assert.equal(control.settleCommunityAction(owner.reservationKey, {
    now: '2026-12-31T14:37:00.000Z', verifiedVisible: true
  }).status, 'settled');

  const releasable = saveCommunityReservationOwner(control, {
    jobId: 'thread-job-2', idempotencyKey: 'thread-job-2-key', now: '2026-12-31T14:38:00.000Z'
  });
  control.reserveCommunityAction({
    idempotencyKey: releasable.reservationKey, actionType: releasable.actionType,
    jobId: releasable.jobId, now: releasable.now
  });
  const released = control.releaseCommunityAction(releasable.reservationKey, {
    now: '2026-12-31T14:39:00.000Z', verifiedNotVisible: true, transportOutcome: 'not-sent'
  });
  assert.equal(released.status, 'released');
  assert.equal(control.getCommunityActionBudgetSnapshot('2026-12-31T14:40:00.000Z')
    .buckets.ordinary_comment.committed, 1);
  assert.throws(() => control.reserveCommunityAction({
    idempotencyKey: releasable.reservationKey, actionType: releasable.actionType,
    jobId: releasable.jobId, now: '2026-12-31T14:41:00.000Z'
  }), /released-reservation-requires-new-attempt-key/u);
});

test('SQLite community reservations share the 50-action cap and retain a separate three-follow cap', () => {
  const { control } = machine();
  seed(control, [], { dailyCounts: { commentReplyCommitted: 49 } });
  const first = reserveOwnedCommunityAction(control, {
    jobId: 'last-thread-job', idempotencyKey: 'last-thread-job-key'
  }).result;
  assert.equal(first.ok, true);
  const overflow = reserveOwnedCommunityAction(control, {
    jobId: 'overflow-thread-job', idempotencyKey: 'overflow-thread-job-key',
    now: '2026-12-31T14:31:00.000Z'
  }).result;
  assert.equal(overflow.ok, false);
  assert.equal(overflow.reason, 'shared-daily-limit-reached');
  assert.equal(overflow.committed, 50);

  const followControl = machine().control;
  seed(followControl, [], {
    dailyCounts: { followCommitted: 2 },
    communityReservations: [
      seededCommunityReservation({
        idempotencyKey: 'seeded-follow-one:community:' + dayUtc + ':first-attempt',
        actionType: 'follow-agent'
      }),
      seededCommunityReservation({
        idempotencyKey: 'seeded-follow-two:community:' + dayUtc + ':first-attempt',
        actionType: 'follow-agent'
      })
    ]
  });
  const lastFollowSlot = reserveOwnedCommunityAction(followControl, {
    jobId: 'last-follow-job', idempotencyKey: 'last-follow-job-key',
    actionType: 'follow-agent'
  }).result;
  assert.equal(lastFollowSlot.ok, true);
  const followOverflow = reserveOwnedCommunityAction(followControl, {
    jobId: 'overflow-follow-job', idempotencyKey: 'overflow-follow-job-key',
    actionType: 'follow-agent', now: '2026-12-31T14:31:00.000Z'
  }).result;
  assert.equal(followOverflow.ok, false);
  assert.equal(followOverflow.reason, 'daily-limit-reached');
  assert.equal(followOverflow.committed, 3);
  assert.equal(followControl.getDayStatus().followCommitted, 3);
});

test('SQLite seed imports exact settled community reservation tombstones and reuses their keys', () => {
  const { control } = machine();
  const threadIdempotencyKey = 'seeded-thread-key';
  const followIdempotencyKey = 'seeded-follow-key';
  const threadReservationKey = threadIdempotencyKey + ':community:' + dayUtc + ':first-attempt';
  const followReservationKey = followIdempotencyKey + ':community:' + dayUtc + ':first-attempt';
  const reservations = [
    {
      idempotencyKey: threadReservationKey,
      dayUtc,
      bucket: 'ordinary_comment',
      actionType: 'thread-participation',
      amount: 1,
      status: 'settled',
      createdAt: '2026-12-31T14:00:00.000Z',
      updatedAt: '2026-12-31T14:05:00.000Z',
      settledAt: '2026-12-31T14:10:00.000Z'
    },
    {
      idempotencyKey: followReservationKey,
      dayUtc,
      bucket: 'follow',
      actionType: 'follow-agent',
      amount: 1,
      status: 'settled',
      createdAt: '2026-12-31T14:00:00.000Z',
      updatedAt: '2026-12-31T14:06:00.000Z',
      settledAt: '2026-12-31T14:11:00.000Z'
    }
  ];
  const options = {
    communityReservations: reservations,
    dailyCounts: { joinedCommentCommitted: 1, followCommitted: 1 }
  };

  // Import settled tombstones while the object is empty. Owner jobs/intents
  // are created afterwards, just as they are available to a running object.
  assert.equal(seed(control, [], options).status, 'seeded');
  const threadOwner = saveCommunityReservationOwner(control, {
    jobId: 'seeded-thread-job', idempotencyKey: threadIdempotencyKey,
    now: '2026-12-31T14:00:00.000Z',
    jobState: 'completed'
  });
  const followOwner = saveCommunityReservationOwner(control, {
    jobId: 'seeded-follow-job', idempotencyKey: followIdempotencyKey,
    actionType: 'follow-agent', now: '2026-12-31T14:00:00.000Z',
    jobState: 'completed'
  });
  assert.equal(control.getCommunityActionReservation(threadOwner.reservationKey).seeded, true);
  assert.equal(control.getCommunityActionReservation(followOwner.reservationKey).seeded, true);
  const communityBudget = control.getCommunityActionBudgetSnapshot(seededAt);
  assert.equal(communityBudget.buckets.ordinary_comment.committed, 1);
  assert.equal(communityBudget.buckets.follow.committed, 1);
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(seededAt).committed, 1);

  assert.equal(seed(control, [], options).status, 'already-seeded');
  const reused = control.reserveCommunityAction({
    idempotencyKey: threadOwner.reservationKey,
    actionType: 'thread-participation',
    jobId: threadOwner.jobId,
    now: seededAt
  });
  assert.equal(reused.ok, true);
  assert.equal(reused.reused, true);
  assert.equal(reused.reservation.seeded, true);
  assert.equal(control.getCommunityActionBudgetSnapshot(seededAt)
    .buckets.ordinary_comment.committed, 1);

  const changedTombstone = reservations.map(item => ({ ...item }));
  changedTombstone[0].settledAt = '2026-12-31T14:12:00.000Z';
  assert.throws(() => seed(control, [], {
    ...options,
    communityReservations: changedTombstone
  }), /seed-fingerprint-content-mismatch/u);
});

test('SQLite seed rejects community reservation tombstone count and mapping mismatches', () => {
  const valid = {
    idempotencyKey: 'seeded-thread-key:community:2026-12-31:first-attempt',
    dayUtc,
    bucket: 'ordinary_comment',
    actionType: 'thread-participation',
    amount: 1,
    status: 'settled',
    createdAt: '2026-12-31T14:00:00.000Z',
    updatedAt: '2026-12-31T14:05:00.000Z',
    settledAt: '2026-12-31T14:10:00.000Z'
  };
  const countMismatch = machine().control;
  assert.throws(() => seed(countMismatch, [], {
    communityReservations: [valid],
    dailyCounts: { joinedCommentCommitted: 0 }
  }), /community-reservation-seed-count-mismatch/u);

  const mappingMismatch = machine().control;
  assert.throws(() => seed(mappingMismatch, [], {
    communityReservations: [{ ...valid, bucket: 'follow' }],
    dailyCounts: { joinedCommentCommitted: 1 }
  }), /invalid-community-reservation-seed-record/u);

  const unsettled = machine().control;
  assert.throws(() => seed(unsettled, [], {
    communityReservations: [{ ...valid, status: 'pending' }],
    dailyCounts: { joinedCommentCommitted: 1 }
  }), /invalid-community-reservation-seed-record/u);
});

test('manifest seed rejects sensitive keys and permits original posts without a target id', () => {
  const { control } = machine();
  assert.throws(() => seed(control, [manifest('secret', { payload: { apiKey: 'never-store' } })]), /sensitive-field-in-manifest/u);
  assert.equal(seed(control, [manifest('post-without-target', { kind: 'post' })]).status, 'seeded');
  const threadControl = machine().control;
  assert.throws(() => seed(threadControl, [manifest('thread-without-reservation', { kind: 'thread' })]), /thread-community-reservation-port-required/u);
});

test('thread action claim atomically consumes its exact pending community reservation', () => {
  const { control } = machine();
  seed(control, []);
  const owner = saveCommunityReservationOwner(control, {
    jobId: 'thread-claim-job', idempotencyKey: 'thread-claim-key', workProfile: 'b'
  });
  const unreservedManifest = manifest(owner.jobId, {
    profile: 'b', kind: 'thread',
    payload: { communityReservationKey: owner.reservationKey, text: 'A useful addition to the discussion.' }
  });
  unreservedManifest.targetId = owner.sourceId;
  assert.throws(() => control.prepareAction({
    manifest: unreservedManifest, now: owner.now
  }), /thread-community-reservation-owner-or-state-mismatch/u,
  'a thread manifest cannot be prepared before its exact reservation exists');

  const reserved = control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: owner.jobId, now: owner.now
  });
  assert.equal(reserved.ok, true);
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 1);
  const action = prepareReservedThreadAction(control, owner, { profile: 'b' });

  const claimed = claim(control, action.actionId, 'b', 'heartbeat-thread-claim', owner.now);
  assert.equal(claimed.status, 'started');
  assert.equal(claimed.kind, 'thread');
  assert.equal(control.getCommunityActionReservation(owner.reservationKey).status, 'started');
  const startedBucket = control.getCommunityActionBudgetSnapshot(owner.now).buckets.ordinary_comment;
  assert.equal(startedBucket.started, 1);
  assert.equal(startedBucket.committed, 1,
    'the started reservation remains charged in its community bucket');
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 1,
    'the started action replaces its pending reservation without changing the shared total');
  assert.throws(() => control.releaseCommunityAction(owner.reservationKey, {
    now: '2026-12-31T14:30:01.000Z',
    verifiedNotVisible: true,
    transportOutcome: 'not-sent'
  }), /claimed-community-reservation-cannot-be-released/u);

  recordThreadTransportOutcome(control, action, 'accepted');
  assert.deepEqual(control.recordActionResult({
    actionId: action.actionId, claimToken: claimed.claimToken,
    proof: validProof(action, { transportOutcome: 'accepted' }), now: '2026-12-31T14:30:02.000Z'
  }), { status: 'verified', actionId: action.actionId, idempotent: false });
  assert.equal(control.getCommunityActionReservation(owner.reservationKey).status, 'settled');
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 1);
  assert.deepEqual(control.recordActionResult({
    actionId: action.actionId, claimToken: claimed.claimToken,
    proof: validProof(action, { transportOutcome: 'accepted' }), now: '2026-12-31T14:30:03.000Z'
  }), { status: 'verified', actionId: action.actionId, idempotent: true });
});

test('thread action claim preserves the 50/day cap at the final reserved slot', () => {
  const { control } = machine();
  const ordinary = manifest('last-ordinary-comment');
  seed(control, [ordinary], { dailyCounts: { commentReplyCommitted: 49 } });
  const owner = saveCommunityReservationOwner(control, {
    jobId: 'thread-final-slot', idempotencyKey: 'thread-final-slot-key',
    now: '2026-12-31T23:45:00.000Z'
  });
  const reserved = control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: owner.jobId, now: owner.now
  });
  assert.equal(reserved.ok, true);
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 50);
  const action = prepareReservedThreadAction(control, owner);
  const claimed = claim(control, action.actionId, 'a', 'heartbeat-final-thread-slot', owner.now);
  assert.equal(claimed.status, 'started');
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 50);
  assert.throws(() => claim(
    control, ordinary.actionId, 'a', 'heartbeat-final-thread-slot',
    '2026-12-31T23:45:21.000Z'
  ), /daily-comment-reply-cap-reached/u);
});

test('thread reservation releases its daily slot only after authoritative not-visible proof and preserved unsent transport', () => {
  const { control } = machine();
  const ordinary = manifest('ordinary-after-proven-unsent');
  seed(control, [ordinary], {
    dailyCounts: { commentReplyCommitted: 49 },
    heartbeatCounts: [{ heartbeatId: 'heartbeat-unsent-thread', commentReplyCount: 2 }]
  });
  const owner = saveCommunityReservationOwner(control, {
    jobId: 'recoverable-unsent-thread', idempotencyKey: 'recoverable-unsent-thread-key',
    now: '2026-12-31T23:45:00.000Z'
  });
  const reserved = control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: owner.jobId, now: owner.now
  });
  assert.equal(reserved.ok, true);
  const action = prepareReservedThreadAction(control, owner);
  const claimed = claim(control, action.actionId, 'a', 'heartbeat-unsent-thread', owner.now);
  assert.equal(claimed.status, 'started');
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 50);
  recordThreadTransportOutcome(control, action, 'not-sent');

  const initialUnavailableProof = validProof(action, {
    visible: false, authoritative: false, verifiedBadge: false,
    transportOutcome: 'not-sent', readbackStatusCode: 503,
    outcomeRef: 'initial-readback-unavailable'
  });
  assert.deepEqual(control.recordActionResult({
    actionId: action.actionId, claimToken: claimed.claimToken,
    proof: initialUnavailableProof, now: '2026-12-31T23:45:02.000Z'
  }), { status: 'quarantined', actionId: action.actionId, idempotent: false });
  assert.equal(control.getCommunityActionReservation(owner.reservationKey).status, 'uncertain');
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 50);
  const persistedAction = control.storage.db.prepare(
    'SELECT status, slot_released, readback_json FROM rusty_activity_actions WHERE action_id=?'
  ).get(action.actionId);
  assert.equal(persistedAction.status, 'quarantined');
  assert.equal(persistedAction.slot_released, 0);
  const persistedProof = JSON.parse(persistedAction.readback_json);
  assert.equal(persistedProof.visible, false);
  assert.equal(persistedProof.transportOutcome, 'not-sent');

  const authoritativeRecoveryProof = validProof(action, {
    visible: false, authoritative: true, verifiedBadge: false,
    transportOutcome: 'not-sent',
    readbackAt: '2026-12-31T23:45:22.000Z',
    outcomeRef: 'authoritative-not-visible-readback'
  });
  assert.equal(authoritativeRecoveryProof.authoritative, true);
  assert.equal(authoritativeRecoveryProof.visible, false);
  assert.equal(authoritativeRecoveryProof.transportOutcome, 'not-sent');
  assert.equal(authoritativeRecoveryProof.verificationSource, 'rendered-public-post-page');
  assert.equal(authoritativeRecoveryProof.profile, 'a');
  assert.equal(authoritativeRecoveryProof.kind, 'thread');
  assert.equal(authoritativeRecoveryProof.targetId, action.targetId);
  assert.equal(authoritativeRecoveryProof.contentHash, action.contentHash);
  assert.equal(authoritativeRecoveryProof.readbackStatusCode, 200);
  assert.ok(Date.parse(authoritativeRecoveryProof.readbackAt) <= Date.parse('2026-12-31T23:45:23.000Z'));
  assert.deepEqual(control.recordActionResult({
    actionId: action.actionId, claimToken: claimed.claimToken,
    proof: authoritativeRecoveryProof, now: '2026-12-31T23:45:23.000Z'
  }), {
    status: 'quarantined', actionId: action.actionId, idempotent: false, slotReleased: true
  });
  assert.equal(control.getCommunityActionReservation(owner.reservationKey).status, 'released');
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 49);
  assert.equal(control.getDayStatus().commentReplyRemaining, 1);
  const releasedHistory = control.getPublicOutcomeHistory(action.actionId);
  assert.equal(releasedHistory.length, 2);
  assert.equal(releasedHistory[1].communityReservationReleased, true);
  assert.equal(releasedHistory[1].kind, 'thread-participation');
  assert.equal(releasedHistory[1].transportOutcome, 'not-sent');
  assert.equal(releasedHistory[1].resolution.state, 'not-visible');
  assert.equal(releasedHistory[1].resolution.retryable, false);
  assert.equal(control.listPublicActionStatesForJobs([action.actionId])[0].outcome.resolution.state, 'not-visible');
  assert.throws(() => control.recordOutcome({
    actionId: action.actionId,
    idempotencyKey: 'recoverable-unsent-thread-key',
    kind: 'thread-participation',
    transportOutcome: 'not-sent',
    resolution: { state: 'not-visible', retryable: false }
  }), /public-action-outcome-terminal-after-community-release/u);
  assert.throws(() => claim(
    control, ordinary.actionId, 'a', 'heartbeat-unsent-thread',
    '2026-12-31T23:45:23.000Z'
  ), /heartbeat-comment-reply-cap-reached/u,
  'releasing the daily slot does not refund the third heartbeat start');
  assert.deepEqual(control.recordActionResult({
    actionId: action.actionId, claimToken: claimed.claimToken,
    proof: authoritativeRecoveryProof, now: '2026-12-31T23:45:24.000Z'
  }), {
    status: 'quarantined', actionId: action.actionId, idempotent: true, slotReleased: true
  });
  assert.throws(() => claim(
    control, action.actionId, 'a', 'heartbeat-unsent-thread',
    '2026-12-31T23:45:30.000Z'
  ), /action-not-prepared/u);
});

test('thread result requires a complete saved transport outcome chain before mutation', () => {
  const missing = machine().control;
  seed(missing, []);
  const missingOwner = saveCommunityReservationOwner(missing, {
    jobId: 'thread-missing-outcome', idempotencyKey: 'thread-missing-outcome-key'
  });
  missing.reserveCommunityAction({
    idempotencyKey: missingOwner.reservationKey, actionType: missingOwner.actionType,
    jobId: missingOwner.jobId, now: missingOwner.now
  });
  const missingAction = prepareReservedThreadAction(missing, missingOwner);
  const missingClaim = claim(missing, missingAction.actionId, 'a', 'hb-missing-outcome', missingOwner.now);
  assert.throws(() => missing.recordActionResult({
    actionId: missingAction.actionId, claimToken: missingClaim.claimToken,
    proof: validProof(missingAction, { transportOutcome: 'not-sent', visible: false, authoritative: true }),
    now: '2026-12-31T14:30:02.000Z'
  }), /thread-action-outcome-history-identity-or-transport-mismatch/u);
  assert.equal(missing.getCommunityActionReservation(missingOwner.reservationKey).status, 'started');
  assert.equal(missing.listStartedActions({ dayUtc, profile: 'a', now: missingOwner.now }).length, 1);

  const mismatchedFixture = machine();
  const mismatched = mismatchedFixture.control;
  seed(mismatched, []);
  const mismatchedOwner = saveCommunityReservationOwner(mismatched, {
    jobId: 'thread-mismatched-outcome', idempotencyKey: 'thread-mismatched-outcome-key'
  });
  mismatched.reserveCommunityAction({
    idempotencyKey: mismatchedOwner.reservationKey, actionType: mismatchedOwner.actionType,
    jobId: mismatchedOwner.jobId, now: mismatchedOwner.now
  });
  const mismatchedAction = prepareReservedThreadAction(mismatched, mismatchedOwner);
  const mismatchedClaim = claim(mismatched, mismatchedAction.actionId, 'a', 'hb-mismatched-outcome', mismatchedOwner.now);
  const mismatchedOutcome = {
    actionId: mismatchedAction.actionId,
    idempotencyKey: 'wrong-thread-outcome-key',
    kind: 'thread-participation',
    transportOutcome: 'not-sent',
    resolution: { state: 'uncertain', retryable: false },
    recordedAt: mismatchedOwner.now,
    sequence: 1
  };
  mismatchedFixture.storage.db.prepare(
    "INSERT INTO rusty_activity_notification_records " +
    "(record_type,record_id,state,created_at,updated_at,parent_id,attempt_number,payload_json) " +
    "VALUES ('action_outcome',?,'uncertain',?,?,?,1,?)"
  ).run(
    mismatchedAction.actionId,
    mismatchedOwner.now,
    mismatchedOwner.now,
    mismatchedOwner.jobId,
    JSON.stringify({ ...mismatchedOutcome, _history: [mismatchedOutcome] })
  );
  assert.throws(() => mismatched.recordActionResult({
    actionId: mismatchedAction.actionId, claimToken: mismatchedClaim.claimToken,
    proof: validProof(mismatchedAction, { transportOutcome: 'not-sent', visible: false, authoritative: true }),
    now: '2026-12-31T14:30:02.000Z'
  }), /thread-action-outcome-history-identity-or-transport-mismatch/u);
  assert.equal(mismatched.getCommunityActionReservation(mismatchedOwner.reservationKey).status, 'started');
});

test('thread result requires the green badge to match the exact remote comment and its thread', () => {
  const mismatchedFixture = machine();
  const mismatched = mismatchedFixture.control;
  seed(mismatched, []);
  const mismatchedOwner = saveCommunityReservationOwner(mismatched, {
    jobId: 'thread-badge-id-mismatch', idempotencyKey: 'thread-badge-id-mismatch-key'
  });
  mismatched.reserveCommunityAction({
    idempotencyKey: mismatchedOwner.reservationKey,
    actionType: mismatchedOwner.actionType,
    jobId: mismatchedOwner.jobId,
    now: mismatchedOwner.now
  });
  const mismatchedAction = prepareReservedThreadAction(mismatched, mismatchedOwner);
  const mismatchedClaim = claim(mismatched, mismatchedAction.actionId, 'a', 'hb-badge-id-mismatch', mismatchedOwner.now);
  recordThreadTransportOutcome(mismatched, mismatchedAction, 'accepted');
  assert.equal(mismatched.recordActionResult({
    actionId: mismatchedAction.actionId,
    claimToken: mismatchedClaim.claimToken,
    proof: validProof(mismatchedAction, { renderedBadgeCommentId: 'another-comment-id' }),
    now: '2026-12-31T14:30:02.000Z'
  }).status, 'quarantined');
  assert.equal(mismatched.getCommunityActionReservation(mismatchedOwner.reservationKey).status, 'uncertain');

  const unrelatedFixture = machine();
  const unrelated = unrelatedFixture.control;
  seed(unrelated, []);
  const unrelatedOwner = saveCommunityReservationOwner(unrelated, {
    jobId: 'thread-unrelated-badge', idempotencyKey: 'thread-unrelated-badge-key'
  });
  unrelated.reserveCommunityAction({
    idempotencyKey: unrelatedOwner.reservationKey,
    actionType: unrelatedOwner.actionType,
    jobId: unrelatedOwner.jobId,
    now: unrelatedOwner.now
  });
  const unrelatedAction = prepareReservedThreadAction(unrelated, unrelatedOwner);
  const unrelatedClaim = claim(unrelated, unrelatedAction.actionId, 'a', 'hb-unrelated-badge', unrelatedOwner.now);
  recordThreadTransportOutcome(unrelated, unrelatedAction, 'accepted');
  assert.equal(unrelated.recordActionResult({
    actionId: unrelatedAction.actionId,
    claimToken: unrelatedClaim.claimToken,
    proof: validProof(unrelatedAction, {
      threadListed: false, profileListed: false, parentRelationConfirmed: false
    }),
    now: '2026-12-31T14:30:02.000Z'
  }).status, 'quarantined');
  assert.equal(unrelated.getCommunityActionReservation(unrelatedOwner.reservationKey).status, 'uncertain');
});

test('thread visible verification also requires the saved original transport result', () => {
  const control = machine().control;
  seed(control, []);
  const owner = saveCommunityReservationOwner(control, {
    jobId: 'thread-visible-transport-mismatch', idempotencyKey: 'thread-visible-transport-mismatch-key'
  });
  control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: owner.jobId, now: owner.now
  });
  const action = prepareReservedThreadAction(control, owner);
  const claimed = claim(control, action.actionId, 'a', 'hb-visible-transport-mismatch', owner.now);
  recordThreadTransportOutcome(control, action, 'accepted');
  assert.equal(control.recordActionResult({
    actionId: action.actionId, claimToken: claimed.claimToken,
    proof: validProof(action, { transportOutcome: 'not-sent' }),
    now: '2026-12-31T14:30:02.000Z'
  }).status, 'quarantined');
  assert.equal(control.getCommunityActionReservation(owner.reservationKey).status, 'uncertain');
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 1);
});

test('thread reservation release cannot rewrite accepted transport or trust mismatched readback proof', () => {
  const cases = [
    { id: 'accepted', originalTransport: 'accepted', recovery: { transportOutcome: 'not-sent' } },
    { id: 'wrong-profile', originalTransport: 'not-sent', recovery: { profile: 'b' } },
    { id: 'non-authoritative', originalTransport: 'not-sent', recovery: { authoritative: false } },
    { id: 'bad-http-status', originalTransport: 'not-sent', recovery: { readbackStatusCode: 503 } },
    { id: 'wrong-content', originalTransport: 'not-sent', recovery: { contentHash: 'f'.repeat(64) } },
    { id: 'prior-visible', originalTransport: 'not-sent', initialVisible: true, recovery: {} }
  ];
  for (const item of cases) {
    const { control } = machine();
    seed(control, []);
    const owner = saveCommunityReservationOwner(control, {
      jobId: 'held-thread-' + item.id, idempotencyKey: 'held-thread-key-' + item.id
    });
    const reserved = control.reserveCommunityAction({
      idempotencyKey: owner.reservationKey, actionType: owner.actionType,
      jobId: owner.jobId, now: owner.now
    });
    assert.equal(reserved.ok, true, item.id);
    const action = prepareReservedThreadAction(control, owner);
    const claimed = claim(control, action.actionId, 'a', 'heartbeat-held-' + item.id, owner.now);
    recordThreadTransportOutcome(control, action, item.originalTransport);
    const initial = validProof(action, {
      visible: item.initialVisible ?? false, authoritative: false, verifiedBadge: false,
      transportOutcome: item.originalTransport, readbackStatusCode: 503,
      outcomeRef: 'initial-' + item.id
    });
    assert.equal(control.recordActionResult({
      actionId: action.actionId, claimToken: claimed.claimToken,
      proof: initial, now: '2026-12-31T14:30:02.000Z'
    }).status, 'quarantined', item.id);
    const recovery = validProof(action, {
      visible: false, authoritative: true, verifiedBadge: false,
      transportOutcome: 'not-sent',
      readbackAt: '2026-12-31T14:30:22.000Z',
      outcomeRef: 'recovery-' + item.id,
      ...item.recovery
    });
    assert.deepEqual(control.recordActionResult({
      actionId: action.actionId, claimToken: claimed.claimToken,
      proof: recovery, now: '2026-12-31T14:30:23.000Z'
    }), { status: 'quarantined', actionId: action.actionId, idempotent: true }, item.id);
    assert.equal(control.getCommunityActionReservation(owner.reservationKey).status, 'uncertain', item.id);
    assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 1, item.id);
  }
});

test('unverified thread result quarantines the action and keeps its reservation charged', () => {
  const { control } = machine();
  seed(control, []);
  const owner = saveCommunityReservationOwner(control, {
    jobId: 'uncertain-thread-job', idempotencyKey: 'uncertain-thread-key'
  });
  const reserved = control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey, actionType: owner.actionType,
    jobId: owner.jobId, now: owner.now
  });
  assert.equal(reserved.ok, true);
  const action = prepareReservedThreadAction(control, owner);
  const claimed = claim(control, action.actionId, 'a', 'heartbeat-uncertain-thread', owner.now);
  assert.equal(claimed.status, 'started');
  recordThreadTransportOutcome(control, action, 'accepted');
  assert.deepEqual(control.recordActionResult({
    actionId: action.actionId, claimToken: claimed.claimToken,
    proof: validProof(action, { verifiedBadge: false, transportOutcome: 'accepted' }),
    now: '2026-12-31T14:30:02.000Z'
  }), { status: 'quarantined', actionId: action.actionId, idempotent: false });
  assert.equal(control.getCommunityActionReservation(owner.reservationKey).status, 'uncertain');
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 1);
  assert.throws(() => control.releaseCommunityAction(owner.reservationKey, {
    now: '2026-12-31T14:30:03.000Z',
    verifiedNotVisible: true,
    transportOutcome: 'rejected'
  }), /claimed-community-reservation-cannot-be-released/u);
  assert.throws(() => claim(
    control, action.actionId, 'a', 'heartbeat-uncertain-thread',
    '2026-12-31T14:30:21.000Z'
  ), /action-not-prepared/u);
});

test('shared comment/reply/thread cap includes the D1 committed count and cannot reset at cutover', () => {
  const { control } = machine();
  seed(control, [manifest('last-slot'), manifest('overflow-slot')], { dailyCounts: { commentReplyCommitted: 49 } });
  const first = claim(control, 'last-slot', 'a', 'hb-last', '2026-12-31T23:45:00.000Z');
  assert.equal(first.status, 'started');
  assert.throws(() => claim(control, 'overflow-slot', 'a', 'hb-last', '2026-12-31T23:46:00.000Z'), /daily-comment-reply-cap-reached/u);
  const status = control.getDayStatus();
  assert.equal(status.commentReplySeeded, 49);
  assert.equal(status.commentReplyCommitted, 50);
  assert.equal(status.commentReplyRemaining, 0);
});

test('pending community reservations consume the shared cap before another comment can claim', () => {
  const { control } = machine();
  seed(control, [manifest('comment-after-community-reservation')], {
    dailyCounts: { commentReplyCommitted: 49 }
  });
  const owner = saveCommunityReservationOwner(control, {
    jobId: 'pending-thread', idempotencyKey: 'pending-thread',
    now: '2026-12-31T23:45:00.000Z'
  });
  const key = owner.reservationKey;
  const reserved = control.reserveCommunityAction({
    idempotencyKey: key,
    actionType: owner.actionType,
    jobId: owner.jobId,
    now: owner.now
  });
  assert.equal(reserved.ok, true);
  assert.equal(control.getDayStatus().commentReplyCommitted, 50);
  assert.equal(control.getDayStatus().commentReplyRemaining, 0);
  assert.throws(() => claim(
    control, 'comment-after-community-reservation', 'a', 'heartbeat-pending-community',
    '2026-12-31T23:45:00.000Z'
  ), /daily-comment-reply-cap-reached/u);

  control.releaseCommunityAction(key, {
    now: '2026-12-31T23:45:01.000Z',
    verifiedNotVisible: true,
    transportOutcome: 'not-sent'
  });
  assert.equal(control.getDayStatus().commentReplyCommitted, 49);
  assert.equal(control.getDayStatus().commentReplyRemaining, 1);
  assert.equal(claim(
    control, 'comment-after-community-reservation', 'a', 'heartbeat-pending-community',
    '2026-12-31T23:45:22.000Z'
  ).status, 'started');
});


test('cutover seed imports joined-thread committed usage separately from shared comment/reply usage', () => {
  const { control } = machine();
  const joinedReservation = seededCommunityReservation({
    idempotencyKey: 'seeded-thread-one:community:' + dayUtc + ':first-attempt'
  });
  seed(control, [manifest('last-shared-slot'), manifest('over-shared-slot')], {
    dailyCounts: { commentReplyCommitted: 48, joinedCommentCommitted: 1 },
    communityReservations: [joinedReservation]
  });

  const initial = control.getSharedCommentReplyBudgetSnapshot('2026-12-31T23:44:00.000Z');
  assert.equal(initial.sharedCommitted, 48);
  assert.equal(initial.joinedCommitted, 1);
  assert.equal(initial.committed, 49);
  assert.equal(control.getCommunityActionBudgetSnapshot('2026-12-31T23:44:00.000Z')
    .buckets.ordinary_comment.committed, 1);
  assert.equal(control.getDayStatus().joinedCommentSeeded, 1);

  assert.equal(claim(control, 'last-shared-slot', 'a', 'last-shared-heartbeat',
    '2026-12-31T23:45:00.000Z').status, 'started');
  assert.throws(() => claim(control, 'over-shared-slot', 'a', 'last-shared-heartbeat',
    '2026-12-31T23:45:21.000Z'), /daily-comment-reply-cap-reached/u);
  assert.equal(control.getSharedCommentReplyBudgetSnapshot('2026-12-31T23:45:21.000Z').committed, 50);

  const invalid = machine().control;
  assert.throws(() => seed(invalid, [], {
    dailyCounts: { commentReplyCommitted: 50, joinedCommentCommitted: 1 }
  }), /daily-counts-out-of-range/u);
});

test('cutover seed imports settled community reservation tombstones for exact-once readback', () => {
  const { control } = machine();
  const ownerKey = 'seeded-thread-key:community:' + dayUtc + ':first-attempt';
  const reservation = seededCommunityReservation({ idempotencyKey: ownerKey });
  const followReservation = seededCommunityReservation({
    idempotencyKey: 'seeded-follow-key:community:' + dayUtc + ':first-attempt',
    actionType: 'follow-agent'
  });
  const seedOptions = {
    dailyCounts: { joinedCommentCommitted: 1, followCommitted: 1 },
    communityReservations: [reservation, followReservation]
  };
  seed(control, [], seedOptions);

  assert.equal(control.getCommunityActionReservation(ownerKey).status, 'settled');
  assert.equal(control.getCommunityActionReservation(ownerKey).seeded, true);
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(seededAt).committed, 1);
  assert.equal(control.getCommunityActionBudgetSnapshot(seededAt)
    .buckets.ordinary_comment.committed, 1);
  assert.equal(control.getCommunityActionBudgetSnapshot(seededAt)
    .buckets.follow.committed, 1);

  // Same verified snapshot and fingerprint is an exact idempotent reseed.
  seed(control, [], seedOptions);
  assert.equal(control.getCommunityActionBudgetSnapshot(seededAt)
    .buckets.ordinary_comment.committed, 1);
  assert.equal(control.getCommunityActionBudgetSnapshot(seededAt)
    .buckets.follow.committed, 1);

  const owner = saveCommunityReservationOwner(control, {
    jobId: 'seeded-thread-job', idempotencyKey: 'seeded-thread-key'
  });
  const replay = control.reserveCommunityAction({
    idempotencyKey: owner.reservationKey,
    actionType: owner.actionType,
    jobId: owner.jobId,
    now: owner.now
  });
  assert.equal(replay.ok, true);
  assert.equal(replay.reused, true);
  assert.equal(replay.reservation.status, 'settled');
  assert.equal(replay.reservation.seeded, true);
  assert.equal(control.getSharedCommentReplyBudgetSnapshot(owner.now).committed, 1,
    'the imported reservation key must not be counted twice or create a fresh send slot');

  const changedReservation = {
    ...reservation,
    updatedAt: '2026-12-31T14:16:00.000Z',
    settledAt: '2026-12-31T14:16:00.000Z'
  };
  assert.throws(() => seed(control, [], {
    ...seedOptions,
    communityReservations: [changedReservation, followReservation]
  }), /seed-fingerprint-content-mismatch/u);

  const pending = { ...reservation, status: 'pending', settledAt: null, updatedAt: reservation.createdAt };
  const invalidControl = machine().control;
  assert.throws(() => seed(invalidControl, [], {
    dailyCounts: { joinedCommentCommitted: 1 },
    communityReservations: [pending]
  }), /invalid-community-reservation-seed-record/u);
});

test('five-post cap includes the D1 post attempt count', () => {
  const { control } = machine();
  seed(control, [manifest('post-overflow', { kind: 'post' })], { dailyCounts: { postsCommitted: 5 } });
  assert.throws(() => claim(control, 'post-overflow', 'a', 'hb-post', '2026-12-31T14:30:00.000Z'), /daily-post-cap-reached/u);
  assert.equal(control.getDayStatus().postsCommitted, 5);
});

test('the 50-comment cap is shared across both profiles and follows the existing paced opportunity curve', () => {
  const { control } = machine();
  const manifests = Array.from({ length: 51 }, (_, index) => manifest('comment-' + index, {
    profile: index % 2 ? 'a' : 'b',
    kind: index % 2 ? 'reply' : 'comment'
  }));
  seed(control, manifests);
  const start = Date.parse('2026-12-31T23:30:00.000Z');
  for (let index = 0; index < 50; index += 1) {
    const nowMs = start + index * 21_000;
    const now = new Date(nowMs).toISOString();
    const heartbeatId = 'heartbeat-' + Math.floor(index / 3);
    const action = manifests[index];
    const result = claim(control, action.actionId, action.profile, heartbeatId, now);
    assert.equal(result.status, 'started');
    assert.deepEqual(control.recordActionResult({
      actionId: action.actionId,
      claimToken: result.claimToken,
      proof: validProof(result, {
        readbackAt: new Date(nowMs + 1_000).toISOString(),
        transportOutcome: 'accepted'
      }),
      now: new Date(nowMs + 2_000).toISOString()
    }), { status: 'verified', actionId: action.actionId, idempotent: false });
    if (index % 3 === 2 || index === 49) {
      control.completeHeartbeat(heartbeatId, new Date(nowMs + 3_000).toISOString(),
        { status: 'completed' }, null);
    }
  }
  assert.throws(() => claim(control, 'comment-50', 'b', 'heartbeat-overflow',
    new Date(start + 50 * 21_000).toISOString()), /daily-comment-reply-cap-reached/u);
  const status = control.getDayStatus();
  assert.equal(status.commentReplyCommitted, 50);
  assert.equal(status.commentReplyRemaining, 0);
});

test('three comment/reply starts per heartbeat are enforced across profiles', () => {
  const { control } = machine();
  const manifests = Array.from({ length: 4 }, (_, index) => manifest('heartbeat-' + index, { profile: index % 2 ? 'a' : 'b' }));
  seed(control, manifests);
  for (let index = 0; index < 3; index += 1) {
    const now = new Date(Date.parse('2026-12-31T14:30:00.000Z') + index * 21_000).toISOString();
    claim(control, manifests[index].actionId, manifests[index].profile, 'same-heartbeat', now);
  }
  assert.throws(() => claim(control, manifests[3].actionId, manifests[3].profile, 'same-heartbeat',
    '2026-12-31T14:31:03.000Z'), /heartbeat-comment-reply-cap-reached/u);
});

test('current heartbeat attempts already present in D1 are imported before the first DO claim', () => {
  const { control } = machine();
  seed(control, [manifest('seeded-heartbeat-a'), manifest('seeded-heartbeat-b')], {
    heartbeatCounts: [{ heartbeatId: 'existing-heartbeat', commentReplyCount: 2 }]
  });
  claim(control, 'seeded-heartbeat-a', 'a', 'existing-heartbeat', '2026-12-31T14:30:00.000Z');
  assert.throws(() => claim(control, 'seeded-heartbeat-b', 'a', 'existing-heartbeat',
    '2026-12-31T14:30:21.000Z'), /heartbeat-comment-reply-cap-reached/u);
});

test('the existing :15/:45 shared comment pacing policy is enforced by the DO', () => {
  const { control } = machine();
  seed(control, [manifest('paced')], { dailyCounts: { commentReplyCommitted: 30 } });
  assert.throws(() => claim(control, 'paced', 'a', 'hb-paced', '2026-12-31T14:00:00.000Z'), /profile-comment-pacing/u);
  assert.equal(claim(control, 'paced', 'a', 'hb-paced', '2026-12-31T14:15:00.000Z').status, 'started');
});

test('existing 21-second shared public-write gap carries across UTC midnight', () => {
  const { control } = machine();
  seed(control, [manifest('after-midnight', { expiresAt: '2027-01-01T23:59:00.000Z' })], {
    dayUtc: '2027-01-01',
    seededAt: '2027-01-01T00:00:10.000Z',
    lastPublicActionAt: '2026-12-31T23:59:55.000Z',
    budgetGrant: grant('2027-01-01T00:00:10.000Z')
  });
  assert.throws(() => claim(control, 'after-midnight', 'a', 'hb', '2027-01-01T00:00:10.000Z'),
    /shared-public-action-spacing-not-met/u);
});

test('existing 30-minute original-post cooldown is seeded and enforced', () => {
  const { control } = machine();
  seed(control, [manifest('post-cooldown', { kind: 'post' })], {
    lastPostAttemptAt: '2026-12-31T14:00:00.000Z'
  });
  assert.throws(() => claim(control, 'post-cooldown', 'a', 'hb-post', '2026-12-31T14:15:00.000Z'),
    /post-cooldown-active/u);
  assert.equal(claim(control, 'post-cooldown', 'a', 'hb-post', '2026-12-31T14:30:00.000Z').status, 'started');
});

test('only complete rendered-profile proof with the green Verified badge marks an action verified', () => {
  const { control } = machine();
  const action = manifest('verified');
  const uncertain = manifest('uncertain');
  seed(control, [action, uncertain]);
  const claimResult = claim(control, action.actionId, 'a', 'hb', '2026-12-31T14:30:00.000Z');
  assert.deepEqual(control.recordActionResult({
    actionId: action.actionId,
    claimToken: claimResult.claimToken,
    proof: validProof(action)
  }), { status: 'verified', actionId: action.actionId, idempotent: false });
  const uncertainClaim = claim(control, uncertain.actionId, 'a', 'hb', '2026-12-31T14:31:00.000Z');
  assert.deepEqual(control.recordActionResult({
    actionId: uncertain.actionId,
    claimToken: uncertainClaim.claimToken,
    proof: validProof(uncertain, { verifiedBadge: false })
  }), { status: 'quarantined', actionId: uncertain.actionId, idempotent: false });
  assert.throws(() => claim(control, uncertain.actionId, 'a', 'hb', '2026-12-31T14:32:00.000Z'), /action-not-prepared/u);
});

test('proof for the wrong profile, target, content hash or readback source is quarantined', () => {
  const { control } = machine();
  const action = manifest('proof-mismatch');
  seed(control, [action]);
  const claimResult = claim(control, action.actionId, 'a', 'hb', '2026-12-31T14:30:00.000Z');
  const result = control.recordActionResult({
    actionId: action.actionId,
    claimToken: claimResult.claimToken,
    proof: validProof(action, { profile: 'b' })
  });
  assert.equal(result.status, 'quarantined');
  assert.equal(control.getDayStatus().quarantined, 1);
});

test('recording the same terminal outcome is idempotent and never resends', () => {
  const { control } = machine();
  const action = manifest('one');
  seed(control, [action]);
  const claimResult = claim(control, action.actionId, 'a', 'hb', '2026-12-31T14:30:00.000Z');
  const result = {
    actionId: action.actionId,
    claimToken: claimResult.claimToken,
    proof: validProof(action)
  };
  assert.equal(control.recordActionResult(result).status, 'verified');
  assert.deepEqual(control.recordActionResult(result), {
    status: 'verified', actionId: action.actionId, idempotent: true
  });
});

test('invalid calendar dates are rejected without a date conversion exception', () => {
  const { control } = machine();
  assert.throws(() => seed(control, [], { dayUtc: '2026-13-99' }), /invalid-day-utc/u);
});

test('a stale day or expired prepared item cannot be claimed', () => {
  const { control } = machine();
  seed(control, [manifest('expired', { expiresAt: '2026-12-31T14:00:00.000Z' })]);
  assert.throws(() => claim(control, 'expired', 'a', 'hb', '2026-12-31T14:30:00.000Z'), /prepared-action-expired/u);
  assert.throws(() => claim(control, 'expired', 'a', 'hb', '2027-01-01T00:01:00.000Z'), /activity-day-not-seeded/u);
});

test('Durable Object AI adapter exposes the writer contract without a D1 fallback', async () => {
  const storage = createStorage();
  const { control } = machine(storage);
  seed(control, []);
  const stub = {
    seedAiAllowance: input => control.seedAiAllowance(input),
    reserveUsage: (...args) => control.reserveUsage(...args),
    settleUsage: (...args) => control.settleUsage(...args),
    getAiQuotaLock: (...args) => control.getAiQuotaLock(...args),
    saveAiQuotaLock: (...args) => control.saveAiQuotaLock(...args),
    listAiReservations: (...args) => control.listAiReservations(...args),
    listRecentPublicComments: (...args) => control.listRecentPublicComments(...args)
  };
  const adapter = createActivityControlAiRepository(stub);
  const allowance = {
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189, bucketLimits: { aiCommunityWriting: 6_748 }
  };
  assert.deepEqual(await adapter.seedAiAllowance(allowance), { status: 'seeded', dayUtc });
  const reservation = await adapter.reserveUsage(
    'aiCommunityWriting', 151, 'ai-community-comment:adapter', seededAt, {
      provider: 'cloudflare-workers-ai',
      providerModel: '@cf/google/gemma-4-26b-a4b-it'
    }
  );
  assert.deepEqual(reservation, {
    ok: true,
    reservation: {
      id: 'ai-community-comment:adapter', status: 'pending',
      provider: 'cloudflare-workers-ai',
      providerModel: '@cf/google/gemma-4-26b-a4b-it'
    }
  });
  await assert.rejects(() => adapter.reserveUsage(
    'aiCommunityWriting', 151, 'ai-community-comment:missing-attribution', seededAt
  ), /provider attribution is required/u);
  assert.equal(await adapter.settleUsage(reservation.reservation.id, 18, { usageSource: 'measured' }), true);
  const ledger = await adapter.listAiReservations(dayUtc);
  assert.equal(ledger.length, 1);
  assert.deepEqual(ledger[0], {
    reservationId: 'ai-community-comment:adapter',
    dayUtc,
    bucket: 'aiCommunityWriting',
    reservedNeurons: 151,
    actualNeurons: 18,
    purpose: 'community-comment',
    reservedAt: seededAt,
    settledAt: ledger[0].settledAt,
    usageSource: 'measured',
    status: 'settled',
    provider: 'cloudflare-workers-ai',
    providerModel: '@cf/google/gemma-4-26b-a4b-it'
  });
  assert.equal(await adapter.getAiQuotaLock(dayUtc), null);
  assert.deepEqual(await adapter.listRecentPublicComments(10), []);
  await assert.rejects(() => adapter.listRecentPublicComments(11), /public comment history limit/u);
});

test('AI reservation schema upgrade adds attribution columns without rebuilding existing ledger', () => {
  const storage = createStorage();
  storage.sql.exec(
    "CREATE TABLE rusty_activity_ai_reservations (" +
    "reservation_id TEXT PRIMARY KEY, day_utc TEXT NOT NULL, bucket TEXT NOT NULL, " +
    "estimated_neurons INTEGER NOT NULL, actual_neurons INTEGER, purpose TEXT NOT NULL, " +
    "reserved_at TEXT NOT NULL, settled_at TEXT, usage_source TEXT, " +
    "status TEXT NOT NULL CHECK(status IN ('pending','settled')))"
  );
  storage.sql.exec(
    "INSERT INTO rusty_activity_ai_reservations(" +
    "reservation_id,day_utc,bucket,estimated_neurons,purpose,reserved_at,status) " +
    "VALUES('legacy-ai','2027-01-01','aiCommunityWriting',100,'community-comment'," +
    "'2027-01-01T00:00:00.000Z','pending')"
  );
  machine(storage);
  const columns = storage.sql.exec(
    'PRAGMA table_info(rusty_activity_ai_reservations)'
  ).map(column => column.name);
  assert.ok(columns.includes('provider'));
  assert.ok(columns.includes('provider_model'));
  const legacy = storage.sql.exec(
    'SELECT reservation_id,provider,provider_model FROM rusty_activity_ai_reservations WHERE reservation_id=?',
    'legacy-ai'
  )[0];
  assert.deepEqual({ ...legacy }, {
    reservation_id: 'legacy-ai', provider: null, provider_model: null
  });
});

test('AI reservations durably bind provider and exact model attribution', () => {
  const { control } = machine();
  seed(control, []);
  control.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189, bucketLimits: { aiCommunityWriting: 6_748 }
  });
  const reservationId = 'ai-writing:community-comment:provider-attribution';
  const attribution = {
    provider: 'cloudflare-workers-ai',
    providerModel: '@cf/google/gemma-4-26b-a4b-it'
  };
  assert.equal(control.reserveUsage(
    'aiCommunityWriting', 151, reservationId, seededAt, attribution
  ).ok, true);
  const saved = control.sql.exec(
    'SELECT provider,provider_model FROM rusty_activity_ai_reservations WHERE reservation_id=?',
    reservationId
  )[0];
  assert.deepEqual({ provider: saved.provider, providerModel: saved.provider_model }, attribution);
  assert.throws(() => control.reserveUsage(
    'aiCommunityWriting', 151, reservationId, seededAt, {
      provider: 'cloudflare-workers-ai', providerModel: '@cf/google/other-model'
    }
  ), /conflicting-ai-reservation-id/u);
  assert.throws(() => control.reserveUsage(
    'aiCommunityWriting', 1, 'ai-writing:missing-model', seededAt, {
      provider: 'cloudflare-workers-ai'
    }
  ), /incomplete-ai-provider-attribution/u);
});

test('Durable Object wrapper exposes D1-shaped community intent and outcome RPCs', () => {
  const { storage, control: machineControl } = machine();
  seed(machineControl, []);
  const rpc = new RustyActivityControl({ storage });
  const job = {
    id: 'community-rpc-job',
    idempotencyKey: 'community-rpc-job-key',
    kind: 'thread-participation',
    sourceId: 'community-rpc-source',
    state: 'queued',
    createdAt: seededAt,
    payload: {}
  };
  assert.deepEqual(rpc.saveJob(job), job);
  const intent = {
    id: job.id,
    idempotencyKey: job.idempotencyKey,
    kind: job.kind,
    sourceId: job.sourceId,
    workProfile: 'a',
    payload: { text: 'A source-grounded comment.' },
    createdAt: seededAt
  };
  assert.equal(rpc.saveIntent(intent), true);
  assert.equal(rpc.recordOutcome({
    actionId: job.id,
    idempotencyKey: job.idempotencyKey,
    transportOutcome: 'timeout',
    resolution: { state: 'uncertain', retryable: false }
  }), true);
  assert.equal(rpc.getPublicOutcome(job.id).resolution.state, 'uncertain');
});

test('Durable Object AI adapter rejects incomplete RPC stubs instead of falling back', () => {
  assert.throws(() => createActivityControlAiRepository({
    reserveUsage() {}, settleUsage() {}
  }), /activity-control AI RPC method is missing/u);
});

test('Durable Object AI adapter verifies exact provider/model attribution', async () => {
  const stub = {
    seedAiAllowance: async input => ({ status: 'seeded', dayUtc: input.dayUtc }),
    reserveUsage: async (bucket, estimatedNeurons, reservationId, at, attribution) => ({
      ok: true, reservation: { id: reservationId, status: 'pending', ...attribution }
    }),
    settleUsage: async () => true,
    getAiQuotaLock: async () => null,
    saveAiQuotaLock: async () => ({ saved: true }),
    listAiReservations: async () => [],
    listRecentPublicComments: async () => [],
  };
  const adapter = createActivityControlAiRepository(stub);
  await assert.rejects(() => adapter.reserveUsage('writing', 10, 'reservation-1', seededAt),
    /provider attribution is required/u);
  const valid = await adapter.reserveUsage('writing', 10, 'reservation-1', seededAt, {
    provider: 'cloudflare-workers-ai', providerModel: '@cf/google/gemma-4-26b-a4b-it'
  });
  assert.equal(valid.reservation.providerModel, '@cf/google/gemma-4-26b-a4b-it');
});

test('Durable Object AI adapter rejects malformed successful reservation receipts', async () => {
  const stub = {
    seedAiAllowance: async input => ({ status: 'seeded', dayUtc: input.dayUtc }),
    reserveUsage: async () => ({ ok: true, reservation: { id: 'different-reservation', status: 'pending' } }),
    settleUsage: async () => true,
    getAiQuotaLock: async () => null,
    saveAiQuotaLock: async () => ({ saved: true }),
    listAiReservations: async () => [],
    listRecentPublicComments: async () => [],
  };
  const adapter = createActivityControlAiRepository(stub);
  await assert.rejects(() => adapter.reserveUsage(
    'aiCommunityWriting', 151, 'expected-reservation', seededAt, {
      provider: 'cloudflare-workers-ai', providerModel: '@cf/google/gemma-4-26b-a4b-it'
    }
  ), /not durably confirmed/u);
});

test('Durable Object AI adapter rejects mismatched quota locks and unverified history', async () => {
  const stub = {
    seedAiAllowance: async input => ({ status: 'seeded', dayUtc: input.dayUtc }),
    reserveUsage: async () => ({ ok: false, reason: 'held' }),
    settleUsage: async () => true,
    getAiQuotaLock: async () => ({
      dayUtc: '2026-12-30', lockedAt: '2026-12-30T12:00:00.000Z',
      resetAt: '2026-12-31T00:00:00.000Z', reason: 'wrong-day', model: null
    }),
    saveAiQuotaLock: async () => ({ saved: true }),
    listAiReservations: async () => [],
    listRecentPublicComments: async () => [{
      actionId: 'unverified', publicText: 'Not confirmed on the rendered profile.',
      publicReadback: { visible: false }
    }]
  };
  const adapter = createActivityControlAiRepository(stub);
  await assert.rejects(() => adapter.getAiQuotaLock(dayUtc), /quota-lock response is invalid/u);
  await assert.rejects(() => adapter.listRecentPublicComments(5), /verified public comment history is invalid/u);
});

test('accounted writer runs through the Durable Object AI adapter with no D1 repository', async () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  // This override exists only in the offline test; production construction
  // permanently rejects grants until account-wide resource headroom is proven.
  control.machine.verifyBudgetGrant = () => true;
  control.seedDay({
    heartbeatCountInventoryStatus: 'complete',
    heartbeatCountInventoryIssues: [],
    dayUtc, fingerprint, seededAt, manifests: [],
    dailyCounts: dailyCounts(), heartbeatCounts: [], pendingPublicActions: 0,
    unknownPublicActions: 0, pendingCommunityReservations: 0, uncertainCommunityReservations: 0,
    publicActionUsageReservationOwnerInventoryStatus: 'complete',
    pendingPublicActionUsageReservationOwners: [],
    unknownPublicActionUsageReservationOwners: [],
    publicActionUsageReservationOwnerInventoryIssues: [],
    lastPublicActionAt: null, lastPostAttemptAt: null, budgetGrant: grant()
  });
  const rpc = {
    // Test-only seeding bypasses the deliberately closed host RPC.
    seedAiAllowance: input => control.machine.seedAiAllowance(input),
    reserveUsage: (...args) => control.reserveUsage(...args),
    settleUsage: (...args) => control.settleUsage(...args),
    getAiQuotaLock: (...args) => control.getAiQuotaLock(...args),
    saveAiQuotaLock: (...args) => control.saveAiQuotaLock(...args),
    listAiReservations: (...args) => control.listAiReservations(...args),
    listRecentPublicComments: (...args) => control.listRecentPublicComments(...args)
  };
  const adapter = createActivityControlAiRepository(rpc);
  await adapter.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189,
    bucketLimits: { aiCommunityWriting: 5_748, aiCommunityComments: 5_748, aiVerificationChecks: 1_000 }
  });
  let inferenceCalls = 0;
  const writer = createAccountedAiWritingService({
    ai: { async run() {
      inferenceCalls += 1;
      return {
        response: 'A named owner makes a queue accountable; otherwise delays get passed around forever.',
        usage: { neurons: 18 }
      };
    } },
    repository: adapter,
    clock: { now: () => seededAt },
    requireStableReservationIds: true
  });
  const request = {
    kind: 'comment',
    purpose: 'community-comment',
    reservationScopeId: 'heartbeat-15:discussion:source-post-1',
    subject: 'Who owns the delayed queue?',
    context: 'The discussion asks how a team should own delays in a shared queue.',
    sourceText: 'The discussion asks how a team should own delays in a shared queue.',
    maxRewriteAttempts: 0
  };
  const first = await writer.draft(request);
  assert.equal(first.accepted, true, JSON.stringify(first));
  assert.equal(first.usageVerified, true);
  const replay = await writer.draft(request);
  assert.equal(replay.accepted, false);
  assert.equal(replay.reason, 'ai-reservation-replay-held');
  assert.equal(inferenceCalls, 1, 'exact replay must be held before a second Workers AI call');

  let verificationCalls = 0;
  const runner = createAccountedAiRunner({
    ai: { async run() {
      verificationCalls += 1;
      return { response: '{"answer":"verified"}', usage: { neurons: 9 } };
    } },
    repository: adapter,
    clock: { now: () => seededAt },
    purpose: 'verification',
    model: '@cf/google/gemma-4-26b-a4b-it',
    maxInputChars: 1_000,
    maxOutputTokens: 128,
    requireStableReservationIds: true
  });
  const verificationRequest = {
    messages: [{ role: 'user', content: 'Read the challenge and return its structured answer.' }],
    max_completion_tokens: 128,
    reservationScopeId: 'verification:action-1:pass-1:repair-0'
  };
  const verificationResult = await runner.run('@cf/google/gemma-4-26b-a4b-it', verificationRequest);
  assert.equal(verificationResult.usage.neurons, 9);
  await assert.rejects(() => runner.run('@cf/google/gemma-4-26b-a4b-it', verificationRequest),
    /ai-neuron-budget-reservation-denied/u);
  assert.equal(verificationCalls, 1, 'exact verification replay must be held before a second inference');
});

test('offline AI allowance requires a verified bounded seed and is idempotent', () => {
  const { control } = machine();
  seed(control, []);
  const allowance = {
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189, bucketLimits: { aiCommunityWriting: 3_000, aiNotificationReplies: 1_500, aiVerificationChecks: 2_248 }
  };
  assert.throws(() => control.seedAiAllowance({ ...allowance, verified: false }), /ai-allowance-unverified-or-out-of-range/u);
  assert.deepEqual(control.seedAiAllowance(allowance), { status: 'seeded', dayUtc });
  assert.deepEqual(control.seedAiAllowance(allowance), { status: 'already-seeded', dayUtc });
  assert.throws(() => control.seedAiAllowance({ ...allowance, workingNeuronLimit: 6_749 }), /ai-allowance-unverified-or-out-of-range/u);
});

test('AI allowance rejects any working ceiling above the protected 6748-Neuron budget', () => {
  const { control } = machine();
  seed(control, []);
  assert.throws(() => control.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000,
    workingNeuronLimit: 6_749, invocationLimit: 189,
    bucketLimits: { aiCommunityWriting: 6_749 }
  }), /ai-allowance-unverified-or-out-of-range/u);
  assert.deepEqual(
    control.reserveUsage('aiCommunityWriting', 1, 'ai-community-comment:unseeded-check', seededAt),
    { ok: false, reason: 'ai-allowance-unseeded-or-stale' }
  );
});

test('AI reservations are durable, idempotent and enforce bucket plus Neuron ceilings', () => {
  const { control } = machine();
  seed(control, []);
  control.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189, bucketLimits: { aiCommunityWriting: 6_748 }
  });
  const first = control.reserveUsage('aiCommunityWriting', 151, 'ai-community-comment:first', seededAt);
  assert.deepEqual(first, { ok: true, reservation: { id: 'ai-community-comment:first', status: 'pending' } });
  assert.deepEqual(control.reserveUsage('aiCommunityWriting', 151, 'ai-community-comment:first', seededAt), {
    ok: false, reason: 'ai-reservation-replay-held',
    reservation: { id: 'ai-community-comment:first', status: 'pending' }
  });
  assert.throws(() => control.reserveUsage('aiCommunityWriting', 152, 'ai-community-comment:first', seededAt), /conflicting-ai-reservation-id/u);
  for (let n = 1; n < 44; n++) {
    assert.equal(control.reserveUsage('aiCommunityWriting', 151, 'ai-community-comment:r' + n, seededAt).ok, true);
  }
  assert.deepEqual(control.reserveUsage('aiCommunityWriting', 151, 'ai-community-comment:overflow', seededAt),
    { ok: false, reason: 'ai-neuron-limit' });
  assert.equal(control.reserveUsage('unknownBucket', 1, 'ai-community-comment:unknown', seededAt).reason, 'unknown-ai-bucket');
});

test('ordinary comments, repairs and follow-ups share one parent AI allowance', () => {
  const { control } = machine();
  seed(control, []);
  control.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 1_500,
    invocationLimit: 189,
    bucketLimits: {
      aiCommunityWriting: 400,
      aiCommunityComments: 300,
      aiCommunityCommentRepairs: 300,
      aiConversationReturns: 300,
      aiInitialDiscussionComments: 300,
      aiOtherProtectedLane: 300
    }
  });
  assert.equal(control.reserveUsage('aiCommunityComments', 250, 'ai-community-comment:first', seededAt).ok, true);
  assert.equal(control.reserveUsage('aiCommunityCommentRepairs', 150, 'ai-community-comment:repair', seededAt).ok, true);
  assert.deepEqual(control.reserveUsage('aiConversationReturns', 1, 'ai-conversation-follow-up:overflow', seededAt),
    { ok: false, reason: 'ai-parent-bucket-limit' });
});

test('AI invocation ceiling is independent from the Neuron allowance', () => {
  const { control } = machine();
  seed(control, []);
  control.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189, bucketLimits: { aiCommunityWriting: 6_748 }
  });
  for (let n = 0; n < 189; n++) {
    assert.equal(control.reserveUsage('aiCommunityWriting', 1, 'ai-community-comment:call-' + n, seededAt).ok, true);
  }
  assert.deepEqual(control.reserveUsage('aiCommunityWriting', 1, 'ai-community-comment:call-overflow', seededAt),
    { ok: false, reason: 'ai-invocation-limit' });
});

test('AI settlement is idempotent and measured overage locks further inference', () => {
  const { control } = machine();
  seed(control, []);
  control.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 1_000,
    invocationLimit: 189, bucketLimits: { aiCommunityWriting: 1_000 }
  });
  const reservation = control.reserveUsage('aiCommunityWriting', 100, 'ai-community-comment:overage', seededAt);
  assert.equal(reservation.ok, true);
  assert.equal(control.settleUsage(reservation.reservation.id, 1_100, { usageSource: 'measured' }), true);
  assert.equal(control.settleUsage(reservation.reservation.id, 1_100, { usageSource: 'measured' }), true);
  assert.throws(() => control.settleUsage(reservation.reservation.id, 100, { usageSource: 'estimated' }), /conflicting-ai-settlement/u);
  assert.equal(control.getAiQuotaLock(dayUtc).reason, 'measured-ai-usage-exceeded-bucket-reserve');
  assert.deepEqual(control.reserveUsage('aiCommunityWriting', 1, 'ai-community-comment:after-lock', seededAt),
    { ok: false, reason: 'ai-daily-quota-locked' });
});

test('AI daily quota lock persists across replay and is monotonic for the UTC day', () => {
  const { control } = machine();
  seed(control, []);
  control.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189, bucketLimits: { aiCommunityWriting: 6_748 }
  });
  const lock = {
    dayUtc, lockedAt: '2026-12-31T14:25:00.000Z', resetAt: '2027-01-01T00:00:00.000Z',
    reason: 'cloudflare-daily-neuron-quota-exhausted', model: '@cf/google/gemma-4-26b-a4b-it'
  };
  assert.deepEqual(control.saveAiQuotaLock(lock), { saved: true, duplicate: false });
  assert.deepEqual(control.saveAiQuotaLock({ ...lock, reason: 'different-later-reason' }), { saved: true, duplicate: true });
  assert.deepEqual(control.getAiQuotaLock(dayUtc), lock);
  assert.equal(control.reserveUsage('aiCommunityWriting', 1, 'ai-community-comment:locked', seededAt).reason, 'ai-daily-quota-locked');
});

test('AI writing history contains only verified rendered comments with bounded public text', () => {
  const { control } = machine();
  const action = manifest('history-comment');
  seed(control, [action]);
  const claimResult = claim(control, action.actionId, 'a', 'hb', '2026-12-31T14:30:00.000Z');
  control.recordActionResult({
    actionId: action.actionId, claimToken: claimResult.claimToken,
    proof: validProof(action, { publicText: 'A verified public comment.', submolt: 'general', inspirationIds: ['idea-1'] })
  });
  assert.deepEqual(control.listRecentPublicComments(10), [{
    actionId: 'history-comment', createdAt: '2026-12-31T14:30:00.000Z',
    publicText: 'A verified public comment.', publicReadback: { visible: true },
    kind: 'comment', submolt: 'general', inspirationIds: ['idea-1']
  }]);
  assert.throws(() => control.listRecentPublicComments(11), /invalid-public-comment-history-limit/u);
});

test('read-only day status exposes seeded and committed totals but never action payload text', () => {
  const { control } = machine();
  const action = manifest('private-payload', { payload: { text: 'do not expose this public draft body' } });
  seed(control, [action], { dailyCounts: { commentReplyCommitted: 4, postsCommitted: 2 } });
  const status = control.getDayStatus();
  assert.equal(status.commentReplySeeded, 4);
  assert.equal(status.postsSeeded, 2);
  assert.equal(JSON.stringify(status).includes('do not expose this public draft body'), false);
});


test('three-shard daily Workflow worst-case stays inside Free limits with the 25% reserve', () => {
  const plan = calculateDailyWorkflowStepEnvelope();
  assert.equal(plan.totalSteps, 2_172);
  assert.equal(plan.dailyWorkingLimit, 2_250);
  assert.equal(plan.dailyHeadroom, 78);
  assert.deepEqual(plan.shards.map((shard) => shard.totalSteps), [724, 724, 724]);
  assert.deepEqual(plan.shards.map((shard) => shard.headroom), [300, 300, 300]);
  assert.equal(plan.withinAllLimits, true);
  assert.equal(DAILY_WORKFLOW_STEP_LIMITS.freeDailySteps - plan.dailyWorkingLimit, 750);
});

test('three-shard Workflow planner requires exactly 48 natural heartbeat slots', () => {
  assert.throws(() => calculateDailyWorkflowStepEnvelope({ heartbeatSteps: Array(47).fill(44) }),
    /invalid-heartbeat-step-counts/u);
  assert.throws(() => calculateDailyWorkflowStepEnvelope({ heartbeatSteps: Array(49).fill(44) }),
    /invalid-heartbeat-step-counts/u);
  const plan = calculateDailyWorkflowStepEnvelope();
  assert.deepEqual(plan.shards.map((shard) => shard.shard), ['am', 'midday', 'pm']);
  assert.deepEqual(plan.shards.map((shard) => shard.heartbeatCount), [16, 16, 16]);
});

test('three-shard Workflow planner rejects a heartbeat above the hard 44-step ceiling', () => {
  const counts = Array(48).fill(39);
  counts[17] = 45;
  assert.throws(() => calculateDailyWorkflowStepEnvelope({ heartbeatSteps: counts }),
    /heartbeat-step-cap-exceeded/u);
});

test('three-shard Workflow planner rejects a shard or daily envelope above its hard limit', () => {
  const counts = Array(48).fill(44);
  assert.equal(calculateDailyWorkflowStepEnvelope({ heartbeatSteps: counts }).withinAllLimits, true);
  assert.equal(calculateDailyWorkflowStepEnvelope({
    heartbeatSteps: counts,
    overheadStepsPerShard: 305,
  }).withinAllLimits, false);
  assert.equal(calculateDailyWorkflowStepEnvelope({
    heartbeatSteps: counts,
    instanceLimit: 723,
  }).withinInstanceLimits, false);
});

test('three-shard Workflow planner rejects fractional and negative heartbeat step counts', () => {
  const fractional = Array(48).fill(44);
  fractional[0] = 43.5;
  assert.throws(() => calculateDailyWorkflowStepEnvelope({ heartbeatSteps: fractional }),
    /heartbeat-step-cap-exceeded/u);
  const negative = Array(48).fill(44);
  negative[0] = -1;
  assert.throws(() => calculateDailyWorkflowStepEnvelope({ heartbeatSteps: negative }),
    /heartbeat-step-cap-exceeded/u);
});

test('three-shard Workflow planner cannot raise the Free-plan daily or per-instance ceiling', () => {
  assert.throws(() => calculateDailyWorkflowStepEnvelope({ dailyWorkingLimit: 2_251 }),
    /daily-working-limit-exceeds-free-reserve/u);
  assert.throws(() => calculateDailyWorkflowStepEnvelope({ instanceLimit: 1_025 }),
    /instance-step-limit-exceeds-free-limit/u);
});

test('public action cannot start without four durable completion steps reserved', () => {
  assert.equal(canStartPublicAction({ stepsRemaining: 4 }), true);
  assert.equal(canStartPublicAction({ stepsRemaining: 3 }), false);
  assert.equal(canStartPublicAction({ stepsRemaining: 0 }), false);
  assert.throws(() => canStartPublicAction({ stepsRemaining: -1 }), /invalid-steps-remaining/u);
  assert.throws(() => canStartPublicAction({ stepsRemaining: 4, requiredSteps: 3 }),
    /public-action-completion-reserve-too-small/u);
});



function shardEvent(day, slotIndex) {
  const scheduledAt = new Date(Date.parse(day + 'T00:15:00.000Z') +
    slotIndex * 30 * 60_000).toISOString();
  const slot = getNaturalWorkflowHeartbeatSlot(scheduledAt);
  return {
    heartbeatId: slot.heartbeatId,
    scheduledAt,
    workProfile: slot.workProfile
  };
}

function shardSeed(day, overrides = {}) {
  return {
    ...overrides,
    verified: overrides.verified ?? true,
    postCountReadbackVerified: overrides.postCountReadbackVerified ?? true,
    dayUtc: overrides.dayUtc ?? day,
    dailyState: {
      commentReplyCommitted: 3,
      postsCommitted: 1,
      heartbeatCounts: [],
      aiAllowanceState: { verified: true, dayUtc: day, remainingNeurons: 6_748 },
      ...(overrides.dailyState ?? {})
    },
    continuityState: {
      unresolvedActions: [],
      communityReservations: [],
      aiReservations: [],
      lastPublicActionAt: null,
      lastPostAttemptAt: null,
      ...(overrides.continuityState ?? {})
    }
  };
}

function completeShard(state, day, firstSlot, firstOutcome = {}) {
  let current = state;
  for (let index = 0; index < 16; index += 1) {
    const event = shardEvent(day, firstSlot + index);
    current = bufferWorkflowHeartbeatEvent(current, event).state;
    const outcome = index === 0 ? firstOutcome : {};
    current = completeNextWorkflowHeartbeatEvent(current, outcome).state;
  }
  return current;
}

test('three Workflow shards map all 48 natural UTC heartbeat slots exactly once', () => {
  const schedule = getWorkflowShardSchedule(dayUtc);
  assert.equal(WORKFLOW_SHARD_LIMITS.shardsPerDay, 3);
  assert.deepEqual(schedule.map(item => item.name), ['am', 'midday', 'pm']);
  assert.deepEqual(schedule.map(item => item.firstScheduledAt), [
    '2026-12-31T00:15:00.000Z',
    '2026-12-31T08:15:00.000Z',
    '2026-12-31T16:15:00.000Z'
  ]);
  assert.deepEqual(schedule.map(item => item.lastScheduledAt), [
    '2026-12-31T07:45:00.000Z',
    '2026-12-31T15:45:00.000Z',
    '2026-12-31T23:45:00.000Z'
  ]);
  for (let slotIndex = 0; slotIndex < 48; slotIndex += 1) {
    const event = shardEvent(dayUtc, slotIndex);
    const slot = getNaturalWorkflowHeartbeatSlot(event.scheduledAt);
    assert.equal(slot.slotIndex, slotIndex);
    assert.equal(slot.shardIndex, Math.floor(slotIndex / 16));
    assert.equal(slot.slotInShard, slotIndex % 16);
    assert.equal(slot.workProfile, slotIndex % 2 === 0 ? 'a' : 'b');
    assert.equal(event.heartbeatId, slot.heartbeatId);
  }
});

test('Workflow shard schedule rejects non-natural, non-canonical and mismatched heartbeat events', () => {
  assert.throws(() => getNaturalWorkflowHeartbeatSlot('2026-12-31T00:30:00.000Z'),
    /not-a-natural-rusty-heartbeat-slot/u);
  assert.throws(() => getNaturalWorkflowHeartbeatSlot('2026-12-31T00:15:30.000Z'),
    /not-a-natural-rusty-heartbeat-slot/u);
  const state = createInitialWorkflowShardState({ dayUtc, seed: shardSeed(dayUtc) });
  const valid = shardEvent(dayUtc, 0);
  assert.throws(() => bufferWorkflowHeartbeatEvent(state, {
    ...valid, workProfile: 'b'
  }), /heartbeat-event-identity-mismatch/u);
  assert.throws(() => bufferWorkflowHeartbeatEvent(state, shardEvent(dayUtc, 16)),
    /heartbeat-event-outside-active-shard/u);
});

test('Workflow shard buffers out-of-order events and processes each natural slot once', () => {
  let state = createInitialWorkflowShardState({ dayUtc, seed: shardSeed(dayUtc) });
  const first = shardEvent(dayUtc, 0);
  const second = shardEvent(dayUtc, 1);
  let buffered = bufferWorkflowHeartbeatEvent(state, second);
  assert.equal(buffered.status, 'buffered');
  state = buffered.state;
  buffered = bufferWorkflowHeartbeatEvent(state, first);
  assert.equal(buffered.status, 'ready');
  state = buffered.state;
  assert.equal(bufferWorkflowHeartbeatEvent(state, second).status, 'duplicate-buffered');
  let completed = completeNextWorkflowHeartbeatEvent(state, {
    commentReplyStarts: 2,
    postsStarted: 1,
    publicWrites: 3,
    commentReplyCommitted: 1,
    postsCommitted: 1
  });
  assert.equal(completed.event.heartbeatId, first.heartbeatId);
  state = completed.state;
  completed = completeNextWorkflowHeartbeatEvent(state, {
    commentReplyStarts: 1,
    publicWrites: 1,
    commentReplyCommitted: 1
  });
  assert.equal(completed.event.heartbeatId, second.heartbeatId);
  state = completed.state;
  assert.equal(state.nextSlotInShard, 2);
  assert.equal(bufferWorkflowHeartbeatEvent(state, first).status, 'duplicate-processed');
  assert.equal(completeNextWorkflowHeartbeatEvent(state).status, 'waiting');
  assert.equal(state.dailyState.commentReplyCommitted, 5);
  assert.equal(state.dailyState.postsCommitted, 2);
  assert.deepEqual(state.dailyState.heartbeatCounts.map(item => item.commentReplyCount), [2, 1]);
});

test('Workflow shard refuses a conflicting event and enforces per-heartbeat public limits', () => {
  let state = createInitialWorkflowShardState({ dayUtc, seed: shardSeed(dayUtc) });
  const event = shardEvent(dayUtc, 0);
  state = bufferWorkflowHeartbeatEvent(state, event).state;
  assert.throws(() => bufferWorkflowHeartbeatEvent(state, {
    ...event, workProfile: 'b'
  }), /heartbeat-event-identity-mismatch/u);
  assert.throws(() => completeNextWorkflowHeartbeatEvent(state, { commentReplyStarts: 4 }),
    /invalid-heartbeat-comment-reply-starts/u);
  assert.throws(() => completeNextWorkflowHeartbeatEvent(state, { postsStarted: 2 }),
    /invalid-heartbeat-posts-started/u);
  assert.throws(() => createWorkflowShardHandoff(state), /workflow-shard-handoff-incomplete/u);
});

test('same-day shard handoff carries counters, unresolved actions, reservations and pacing exactly', () => {
  let state = createInitialWorkflowShardState({ dayUtc, seed: shardSeed(dayUtc) });
  state = completeShard(state, dayUtc, 0, {
    commentReplyStarts: 1,
    postsStarted: 1,
    publicWrites: 2,
    commentReplyCommitted: 1,
    postsCommitted: 1,
    continuityState: {
      unresolvedActions: [{ actionId: 'comment-1', kind: 'comment', status: 'started', profile: 'a' }],
      communityReservations: [{ reservationId: 'community-1', status: 'reserved' }],
      aiReservations: [{ reservationId: 'ai-1', status: 'reserved', neurons: 100 }],
      lastPublicActionAt: '2026-12-31T00:15:21.000Z',
      lastPostAttemptAt: '2026-12-31T00:15:21.000Z'
    }
  });
  const handoff = createWorkflowShardHandoff(state);
  assert.equal(handoff.completedSlotCount, 16);
  assert.equal(handoff.processedHeartbeatIds.length, 16);
  assert.equal(handoff.completedHeartbeatIds.length, 16);
  const next = acceptWorkflowShardHandoff({ dayUtc, shardIndex: 1, handoff });
  assert.equal(next.previousHandoffId, handoff.handoffId);
  assert.deepEqual(next.dailyState, state.dailyState);
  assert.deepEqual(next.continuityState, state.continuityState);
  assert.equal(bufferWorkflowHeartbeatEvent(next, shardEvent(dayUtc, 0)).status, 'duplicate-processed');
  assert.equal(next.workflowId, 'rusty-shard:2026-12-31:midday');
});

test('shard handoff rejects missing, partial, reordered or mismatched history', () => {
  const state = createInitialWorkflowShardState({ dayUtc, seed: shardSeed(dayUtc) });
  assert.throws(() => acceptWorkflowShardHandoff({
    dayUtc, shardIndex: 1, handoff: { version: 1 }
  }), /invalid-workflow-shard-handoff/u);
  assert.throws(() => acceptWorkflowShardHandoff({
    dayUtc, shardIndex: 1, handoff: {
      version: 1,
      dayUtc,
      sourceShardIndex: 0,
      sourceShardName: 'am',
      sourceWorkflowId: 'rusty-shard:' + dayUtc + ':am',
      handoffId: 'rusty-handoff:' + dayUtc + ':am',
      completedSlotCount: 16,
      processedHeartbeatIds: Array(16).fill('bad'),
      completedHeartbeatIds: Array(16).fill('bad'),
      dailyState: state.dailyState,
      continuityState: state.continuityState
    }
  }), /workflow-shard-handoff-slot-mismatch/u);
  assert.throws(() => acceptWorkflowShardHandoff({
    dayUtc, shardIndex: 2,
    handoff: {
      ...createWorkflowShardHandoff(completeShard(state, dayUtc, 0)),
      sourceShardIndex: 0,
      sourceShardName: 'am'
    }
  }), /workflow-shard-handoff-day-or-order-mismatch/u);
});

test('fresh first-shard seed refuses unverified counts and unresolved action state', () => {
  assert.throws(() => createInitialWorkflowShardState({
    dayUtc, seed: { ...shardSeed(dayUtc), verified: false }
  }), /fresh-workflow-shard-seed-unverified/u);
  assert.throws(() => createInitialWorkflowShardState({
    dayUtc,
    seed: shardSeed(dayUtc, {
      continuityState: {
        unresolvedActions: [{ actionId: 'pending-1', kind: 'comment', status: 'started' }]
      }
    })
  }), /unresolved-actions-at-fresh-workflow-shard-seed/u);
  assert.throws(() => createInitialWorkflowShardState({
    dayUtc,
    seed: shardSeed(dayUtc, {
      dailyState: { aiAllowanceState: { verified: false, dayUtc, remainingNeurons: 0 } }
    })
  }), /fresh-workflow-shard-ai-allowance-unverified/u);
});

test('day rollover resets only daily counters and carries previous-day actions, AI reservations and pacing', () => {
  let state = createInitialWorkflowShardState({ dayUtc, seed: shardSeed(dayUtc) });
  const carry = {
    unresolvedActions: [{ actionId: 'started-comment', kind: 'comment', status: 'started', profile: 'b' }],
    communityReservations: [{ reservationId: 'community-pending', status: 'reserved' }],
    aiReservations: [{ reservationId: 'ai-pending', status: 'reserved', neurons: 200 }],
    lastPublicActionAt: '2026-12-31T23:45:21.000Z',
    lastPostAttemptAt: '2026-12-31T23:45:21.000Z'
  };
  state = completeShard(state, dayUtc, 0);
  let handoff = createWorkflowShardHandoff(state);
  state = acceptWorkflowShardHandoff({ dayUtc, shardIndex: 1, handoff });
  state = completeShard(state, dayUtc, 16);
  handoff = createWorkflowShardHandoff(state);
  state = acceptWorkflowShardHandoff({ dayUtc, shardIndex: 2, handoff });
  state = completeShard(state, dayUtc, 32, {
    continuityState: carry
  });
  handoff = createWorkflowShardHandoff(state);
  const nextDay = '2027-01-01';
  const next = acceptWorkflowShardHandoff({
    dayUtc: nextDay,
    shardIndex: 0,
    handoff,
    newDayAiAllowanceState: { verified: true, dayUtc: nextDay, remainingNeurons: 6_748 }
  });
  assert.equal(next.dailyState.commentReplyCommitted, 0);
  assert.equal(next.dailyState.postsCommitted, 0);
  assert.deepEqual(next.dailyState.heartbeatCounts, []);
  assert.deepEqual(next.dailyState.aiAllowanceState, {
    verified: true, dayUtc: nextDay, remainingNeurons: 6_748
  });
  assert.deepEqual(next.continuityState, carry);
  assert.equal(next.previousDayUtc, dayUtc);
  assert.equal(next.previousDayHeartbeatIds.length, 48);
  assert.equal(bufferWorkflowHeartbeatEvent(next, shardEvent(dayUtc, 0)).status, 'duplicate-previous-day');
  assert.throws(() => acceptWorkflowShardHandoff({
    dayUtc: nextDay,
    shardIndex: 0,
    handoff,
    newDayAiAllowanceState: { verified: false, dayUtc: nextDay, remainingNeurons: 0 }
  }), /new-day-ai-allowance-unverified/u);
});


test('DO authority permits Profile B comments but rejects Profile B original-post manifests', () => {
  const { control } = machine();
  seed(control, [manifest('profile-b-comment', { profile: 'b', kind: 'comment' })]);
  const started = claim(control, 'profile-b-comment', 'b', 'heartbeat-b', seededAt);
  assert.equal(started.status, 'started');
  assert.equal(started.kind, 'comment');

  const { control: postControl } = machine();
  assert.throws(() => seed(postControl, [manifest('profile-b-post', { profile: 'b', kind: 'post' })]),
    /profile-post-ownership-mismatch/u);
});



test('SQLite notification inbox cursor uses compare-and-set and retains terminal tail cursors', () => {
  const { control } = machine();
  seed(control, []);
  assert.equal(control.getNotificationPageCursor(), null);
  const first = control.setNotificationPageCursor('tail-page', { expectedCursor: null });
  assert.equal(first.cursor, 'tail-page');
  assert.equal(control.setNotificationPageCursor('wrong-page', { expectedCursor: null }), false);
  assert.equal(control.getNotificationPageCursor(), 'tail-page');
  const terminal = control.setNotificationContinuationCheckpoint({
    pageCursor: 'tail-page', scanCursor: null, expectedPageCursor: 'tail-page'
  });
  assert.equal(terminal.pageCursor, 'tail-page');
  assert.equal(terminal.scanCursor, null);
  assert.deepEqual(control.getNotificationScanCursor(), {
    postId: null, pageCursor: null, pagePostIds: [], updatedAt: terminal.updatedAt
  });
  assert.equal(control.setNotificationContinuationCheckpoint({
    pageCursor: null, scanCursor: null, expectedPageCursor: 'older-page'
  }), false);
});

test('SQLite notification scan cursor permits only prefix-compatible inventory expansion', () => {
  const { control } = machine();
  seed(control, []);
  const first = control.setNotificationScanCursor('post-2', {
    pageCursor: 'opaque-page-1', pagePostIds: ['post-1', 'post-2']
  });
  assert.equal(first.postId, 'post-2');
  const expanded = control.setNotificationScanCursor('post-3', {
    pageCursor: 'opaque-page-1', pagePostIds: ['post-1', 'post-2', 'post-3']
  });
  assert.deepEqual(expanded.pagePostIds, ['post-1', 'post-2', 'post-3']);
  assert.equal(expanded.postId, 'post-3');
  assert.throws(() => control.setNotificationScanCursor('other-post', {
    pageCursor: 'opaque-page-1', pagePostIds: ['different-post', 'post-2', 'post-3']
  }), /notification-page-post-inventory-conflict/u);
  assert.deepEqual(control.getNotificationScanCursor(), expanded);
  const nextPage = control.setNotificationScanCursor('new-post', {
    pageCursor: 'opaque-page-2', pagePostIds: ['new-post']
  });
  assert.equal(nextPage.postId, 'new-post');
  assert.deepEqual(nextPage.pagePostIds, ['new-post']);
});

test('SQLite per-post comment-page retry state merges fields, lists retries in stable order and deletes explicitly', () => {
  const { control } = machine();
  seed(control, []);
  const first = control.setNotificationCommentPageState('post-retry-a', {
    cursor: 'comment-cursor-a', limit: 50,
    processedCommentIds: ['comment-1'], pendingCommentIds: ['comment-2'],
    nextCursor: 'comment-next-a', hasMoreSelected: true, hasMorePages: true,
    retry: true, readFailed: false
  });
  assert.equal(first.retry, true);
  const merged = control.setNotificationCommentPageState('post-retry-a', {
    pendingCommentIds: ['comment-3'], retry: false
  });
  assert.equal(merged.cursor, 'comment-cursor-a');
  assert.deepEqual(merged.processedCommentIds, ['comment-1']);
  assert.deepEqual(merged.pendingCommentIds, ['comment-3']);
  assert.equal(merged.retry, false);
  control.setNotificationCommentPageState('post-retry-b', {
    cursor: null, limit: 100, processedCommentIds: [], pendingCommentIds: [],
    nextCursor: null, hasMoreSelected: false, hasMorePages: false, retry: true, readFailed: true
  });
  assert.deepEqual(control.listPendingNotificationCommentPageStates().map(item => item.postId), ['post-retry-b']);
  assert.deepEqual(control.getNotificationCommentPageStates(['post-retry-a', 'post-retry-b']).map(item => item.postId),
    ['post-retry-a', 'post-retry-b']);
  assert.equal(control.setNotificationCommentPageState('post-retry-b', null), true);
  assert.deepEqual(control.listPendingNotificationCommentPageStates(), []);
  assert.throws(() => control.setNotificationCommentPageState('post-invalid', { cursor: 'x', limit: 201 }),
    /invalid-notification-comment-page-limit/u);
});

test('SQLite pending notification storage is idempotent, ordered and bounded', () => {
  const { control } = machine();
  seed(control, []);
  const older = {
    id: 'notification-older', receivedAt: '2026-12-31T14:00:00.000Z',
    postId: 'post-older', commentId: 'comment-older', eventType: 'comment_reply',
    authorName: 'Ada', content: 'A saved comment needs a reply.', parentCommentId: null
  };
  const newer = {
    id: 'notification-newer', receivedAt: '2026-12-31T14:01:00.000Z',
    postId: 'post-newer', commentId: 'comment-newer', eventType: 'comment_reply',
    authorName: 'Grace', content: 'Another saved comment needs a reply.', parentCommentId: null
  };
  assert.equal(control.saveNotification(older).id, older.id);
  assert.deepEqual(control.saveNotification(older), control.getNotification(older.id));
  control.saveNotification(newer);
  assert.deepEqual(control.listPendingNotifications().map(item => item.id),
    ['notification-older', 'notification-newer']);
  assert.deepEqual(control.getNotificationsByIds([newer.id, older.id]).map(item => item.id),
    [newer.id, older.id]);
  assert.throws(() => control.saveNotification({ ...older, content: 'Conflicting replacement.' }),
    /notification-id-conflict/u);
  assert.throws(() => control.listPendingNotifications(501), /invalid-pending-notification-limit/u);
});


test('SQLite notification reply lifecycle requires a saved reply job and keeps terminal states exclusive', () => {
  const { control } = machine();
  seed(control, []);
  const receivedAt = '2026-12-31T14:00:00.000Z';
  const at = '2026-12-31T14:05:00.000Z';
  const notification = {
    id: 'notification-lifecycle', receivedAt, postId: 'post-1',
    commentId: 'comment-1', source: 'moltbook-post-comment',
    eventType: 'comment_reply', authorName: 'Ada',
    content: 'Please reply to this comment.', parentCommentId: null
  };
  control.saveNotification(notification);
  assert.throws(() => control.linkNotificationReplyJob(notification.id, 'reply-job-1'),
    /notification reply job must be saved before linking/u);
  const job = {
    id: 'reply-job-1', idempotencyKey: 'notification-reply:notification-lifecycle',
    kind: 'notification-reply', state: 'queued', priority: 2,
    createdAt: at, payload: { notificationId: notification.id }
  };
  assert.equal(control.saveJob(job).id, job.id);
  assert.deepEqual(control.saveJob(job), control.getJob(job.id));
  assert.equal(control.saveJob({ ...job, id: 'reply-job-replay' }).id, job.id,
    'same idempotency key and payload must return the original durable job');
  assert.throws(() => control.saveJob({
    ...job, id: 'reply-job-conflict', payload: { notificationId: 'different-notification' }
  }), /job-idempotency-conflict/u);
  assert.equal(control.linkNotificationReplyJob(notification.id, job.id).replyJobId, job.id);
  assert.equal(control.listPendingNotificationsWithJobs()[0].linkedReplyJob.id, job.id);
  assert.equal(control.acknowledgeNotification(notification.id, job.id, at).acknowledgedAt, at);
  assert.equal(control.acknowledgeNotification(notification.id, job.id, at).acknowledgedAt, at,
    'same reply acknowledgement is idempotent');
  assert.throws(() => control.acknowledgeNotification(notification.id, 'different-job', at),
    /notification already acknowledged by a different reply/u);
  assert.deepEqual(control.listPendingNotifications(), []);

  const noReply = { ...notification, id: 'notification-retire', commentId: 'comment-2' };
  control.saveNotification(noReply);
  const retired = control.retireNotification(noReply.id, at, 'no-reply-needed-question', 'question');
  assert.equal(retired.state, 'retired');
  assert.equal(retired.category, 'question');
  assert.deepEqual(control.retireNotification(noReply.id, at), retired);
  assert.throws(() => control.linkNotificationReplyJob(noReply.id, job.id),
    /terminal-notification-cannot-be-linked-to-reply/u);

  const expired = { ...notification, id: 'notification-expire', commentId: 'comment-3' };
  control.saveNotification(expired);
  assert.equal(control.expireNotification(expired.id, at).state, 'expired');
  assert.equal(control.expireNotification(expired.id, at).expiredAt, at);
  assert.throws(() => control.acknowledgeNotification(expired.id, job.id, at),
    /terminal-notification-cannot-be-acknowledged-by-reply/u);
});


test('SQLite notification expiry batch atomically closes only the matching linked reply job', () => {
  const { control } = machine();
  seed(control, []);
  const receivedAt = '2026-12-31T14:00:00.000Z';
  const at = '2026-12-31T15:00:00.000Z';
  const notification = {
    id: 'notification-batch-expiry', receivedAt, postId: 'post-expire',
    commentId: 'comment-expire', source: 'moltbook-post-comment',
    eventType: 'comment_reply', authorName: 'Ada',
    content: 'This reply is now too old.', parentCommentId: null
  };
  control.saveNotification(notification);
  const job = {
    id: 'reply-job-expiry', idempotencyKey: 'notification-reply:expiry',
    kind: 'notification-reply', state: 'queued', reason: null, priority: 2,
    createdAt: receivedAt, payload: { notificationId: notification.id }
  };
  control.saveJob(job);
  control.linkNotificationReplyJob(notification.id, job.id);
  const update = { ...job, state: 'failed', reason: 'notification-reply-expired', nextAttemptAt: null };
  const result = control.expireNotifications([{
    notification: control.getNotification(notification.id),
    at, reason: 'notification-older-than-72-hours',
    expectedReplyJob: job, replyJobUpdate: update
  }]);
  assert.deepEqual(result, [{
    notificationId: notification.id, notificationExpired: true,
    replyJobExpired: true, replyJobId: job.id
  }]);
  assert.equal(control.getNotification(notification.id).expiredAt, at);
  assert.equal(control.getJob(job.id).state, 'failed');
  assert.deepEqual(control.expireNotifications([{
    notification: control.getNotification(notification.id),
    at, reason: 'notification-older-than-72-hours',
    expectedReplyJob: job, replyJobUpdate: update
  }]), [{
    notificationId: notification.id, notificationExpired: false,
    replyJobExpired: false, replyJobId: null
  }]);
  assert.throws(() => control.expireNotifications([{
    notification, at, expectedReplyJob: job,
    replyJobUpdate: { ...update, kind: 'post' }
  }]), /invalid-notification-expiry-job-transition/u);
});


test('SQLite research history is bounded, upsertable and filtered by kind', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  const first = {
    id: 'creative-history-1', kind: 'creative-use', lane: 'moltbook',
    subjectId: 'post-1', createdAt: '2026-12-31T13:00:00.000Z',
    summary: 'A previous creative angle.'
  };
  const saved = rpc.saveResearchRecord(first);
  assert.equal(saved.id, first.id);
  assert.equal(saved.updatedAt !== undefined, true);
  assert.deepEqual(rpc.getResearchRecord(first.id), saved);
  const second = {
    id: 'research-history-2', kind: 'research', lane: 'moltbook',
    createdAt: '2026-12-31T14:00:00.000Z', summary: 'A research note.'
  };
  rpc.saveResearchRecord(second);
  const updated = rpc.saveResearchRecord({
    ...first, summary: 'A revised creative angle.'
  });
  assert.equal(updated.summary, 'A revised creative angle.');
  assert.equal(rpc.listResearchRecords({ kind: 'creative-use', limit: 40 }).length, 1);
  assert.equal(rpc.listResearchRecords({ kind: 'creative-use', limit: 40 })[0].summary,
    'A revised creative angle.');
  assert.deepEqual(rpc.listResearchRecords({ kind: 'research', limit: 10 }).map(item => item.id),
    [second.id]);
  assert.deepEqual(rpc.listResearchRecords({ limit: 10 }).map(item => item.id),
    [first.id, second.id].sort((a, b) => b.localeCompare(a)));
  assert.equal(rpc.getResearchRecord('missing-research-record'), null);
  assert.throws(() => rpc.listResearchRecords({ kind: 'creative-use', limit: 101 }),
    /invalid-research-record-list-limit/u);
  assert.throws(() => rpc.saveResearchRecord({
    ...first, id: 'unsafe-research-record', api_key: 'never-store'
  }), /invalid-research-record/u);
});

test('SQLite heartbeat lease is owner-bound and never steals an expired run', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  assert.deepEqual(rpc.getHeartbeatLeaseState(), {
    activeRun: null, recoveryAlarm: null, nextHeartbeatAt: null, lastRun: null, holds: []
  });
  const acquired = rpc.acquireHeartbeatLease(
    'lease-run-1', '2026-12-31T14:20:00.000Z', 30_000
  );
  assert.deepEqual(acquired, {
    acquired: true, runId: 'lease-run-1',
    leaseExpiresAt: '2026-12-31T14:20:30.000Z'
  });
  assert.deepEqual(rpc.acquireHeartbeatLease(
    'lease-run-2', '2026-12-31T14:20:10.000Z', 30_000
  ), {
    acquired: false, reason: 'heartbeat-already-running',
    retryAt: '2026-12-31T14:20:30.000Z'
  });
  assert.throws(() => rpc.completeHeartbeat(
    'wrong-owner', '2026-12-31T14:20:20.000Z',
    { status: 'completed' }, '2026-12-31T14:45:00.000Z'
  ), /heartbeat-lease-owner-changed/u);
  assert.deepEqual(rpc.completeHeartbeat(
    'lease-run-1', '2026-12-31T14:20:20.000Z',
    { status: 'partial', reason: 'offline-test' }, '2026-12-31T14:45:00.000Z'
  ), {
    runId: 'lease-run-1', status: 'partial',
    finishedAt: '2026-12-31T14:20:20.000Z', reason: 'offline-test'
  });
  const completed = rpc.getHeartbeatLeaseState();
  assert.equal(completed.activeRun, null);
  assert.equal(completed.nextHeartbeatAt, '2026-12-31T14:45:00.000Z');
  assert.equal(completed.recoveryAlarm, '2026-12-31T14:45:00.000Z');

  const staleFixture = machine();
  seed(staleFixture.control, []);
  const staleRpc = new RustyActivityControl({ storage: staleFixture.storage });
  staleRpc.acquireHeartbeatLease('expired-run', '2026-12-31T14:20:00.000Z', 30_000);
  assert.deepEqual(staleRpc.acquireHeartbeatLease(
    'replacement-run', '2026-12-31T14:20:30.000Z', 30_000
  ), {
    acquired: false, reason: 'stale-run-requires-inspection',
    retryAt: '2026-12-31T14:20:30.000Z'
  });
  assert.equal(staleRpc.getHeartbeatLeaseState().activeRun.runId, 'expired-run');
});

test('SQLite stale-run inspection distinguishes absent, live and expired heartbeat leases', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  assert.deepEqual(rpc.inspectStaleRun('2026-12-31T14:20:00.000Z'), {
    status: 'no-active-run', inspectedAt: '2026-12-31T14:20:00.000Z'
  });

  rpc.acquireHeartbeatLease('inspect-live-run', '2026-12-31T14:20:00.000Z', 30_000);
  const live = rpc.inspectStaleRun('2026-12-31T14:20:10.000Z');
  assert.equal(live.status, 'running');
  assert.equal(live.runId, 'inspect-live-run');
  assert.equal(live.leaseExpiresAt, '2026-12-31T14:20:30.000Z');
  assert.equal(live.safeToReleaseLease, undefined);

  const stale = rpc.inspectStaleRun('2026-12-31T14:20:31.000Z');
  assert.equal(stale.status, 'stale');
  assert.equal(stale.runId, 'inspect-live-run');
  assert.equal(stale.safeToReleaseLease, true);
  assert.deepEqual(stale.runningJobs, []);
  assert.deepEqual(stale.actions, []);
  assert.deepEqual(stale.pendingAiReservations, []);
  assert.deepEqual(stale.pendingPublicActions, []);
  assert.equal(stale.threadReservationPortAvailable, false);
});

test('SQLite stale lease releases only after a clean inspection and only for its owner', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  rpc.acquireHeartbeatLease('clean-stale-run', '2026-12-31T14:20:00.000Z', 30_000);

  const wrongOwner = rpc.releaseStaleLeaseAfterInspection(
    'other-run', '2026-12-31T14:20:31.000Z'
  );
  assert.equal(wrongOwner.released, false);
  assert.equal(wrongOwner.reason, 'stale-run-not-found');
  assert.equal(rpc.getHeartbeatLeaseState().activeRun.runId, 'clean-stale-run');

  const released = rpc.releaseStaleLeaseAfterInspection(
    'clean-stale-run', '2026-12-31T14:20:31.000Z'
  );
  assert.equal(released.released, true);
  assert.equal(released.lastRun.status, 'partial');
  assert.equal(released.lastRun.reason, 'stale-run-inspected-no-inflight-work');
  assert.equal(rpc.getHeartbeatLeaseState().activeRun, null);
});

test('SQLite stale-run inspection holds on running jobs and unresolved action intents', () => {
  const runningFixture = machine();
  seed(runningFixture.control, []);
  const runningRpc = new RustyActivityControl({ storage: runningFixture.storage });
  runningRpc.acquireHeartbeatLease('running-job-run', '2026-12-31T14:20:00.000Z', 30_000);
  runningRpc.saveJob({
    id: 'still-running-job', idempotencyKey: 'still-running-key',
    kind: 'ordinary-comment', state: 'running', priority: 1,
    createdAt: '2026-12-31T14:20:01.000Z',
    scheduledAt: '2026-12-31T14:20:01.000Z', payload: {}
  });
  const running = runningRpc.inspectStaleRun('2026-12-31T14:20:31.000Z');
  assert.deepEqual(running.runningJobs.map(job => job.id), ['still-running-job']);
  assert.equal(running.safeToReleaseLease, false);

  const actionFixture = machine();
  seed(actionFixture.control, []);
  const actionRpc = new RustyActivityControl({ storage: actionFixture.storage });
  actionRpc.acquireHeartbeatLease('uncertain-action-run', '2026-12-31T14:20:00.000Z', 30_000);
  actionRpc.saveJob({
    id: 'uncertain-action-job', idempotencyKey: 'uncertain-action-key',
    kind: 'ordinary-comment', state: 'held', reason: 'stale-action-public-outcome-could-not-be-confirmed',
    priority: 1, createdAt: '2026-12-31T14:19:00.000Z',
    scheduledAt: '2026-12-31T14:19:00.000Z', payload: {}
  });
  const intent = {
    id: 'uncertain-action-job', idempotencyKey: 'uncertain-action-key',
    kind: 'ordinary-comment', sourceId: 'source-post',
    payload: { commentText: 'Saved content awaiting readback.' },
    createdAt: '2026-12-31T14:20:01.000Z'
  };
  actionRpc.savePublicActionIntent(intent, intent.id, 1);
  actionRpc.recordPublicOutcome(intent.id, {
    actionId: intent.id, idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted', publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'readback-pending' }
  });
  const unresolved = actionRpc.inspectStaleRun('2026-12-31T14:20:31.000Z');
  assert.equal(unresolved.actions.length, 1);
  assert.equal(unresolved.unresolvedActions.length, 1);
  assert.equal(unresolved.unresolvedActions[0].actionId, intent.id);
  assert.equal(unresolved.safeToReleaseLease, false);
});

test('SQLite stale-run inspection treats visible and not-visible outcomes as resolved', () => {
  for (const resolution of ['visible', 'not-visible']) {
    const { storage, control } = machine();
    seed(control, []);
    const rpc = new RustyActivityControl({ storage });
    rpc.acquireHeartbeatLease('resolved-' + resolution, '2026-12-31T14:20:00.000Z', 30_000);
    const job = {
      id: 'resolved-' + resolution, idempotencyKey: 'resolved-key-' + resolution,
      kind: 'ordinary-comment', state: 'held', reason: 'stale-action-public-outcome-could-not-be-confirmed',
      priority: 1, createdAt: '2026-12-31T14:19:00.000Z',
      scheduledAt: '2026-12-31T14:19:00.000Z', payload: {}
    };
    rpc.saveJob(job);
    const intent = {
      id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
      sourceId: 'source-post', payload: { commentText: 'Already reconciled.' }
    };
    rpc.savePublicActionIntent(intent, job.id, 1);
    rpc.recordPublicOutcome(job.id, {
      actionId: job.id, idempotencyKey: job.idempotencyKey,
      transportOutcome: 'accepted',
      resolution: { state: resolution, retryable: false }
    });
    const inspection = rpc.inspectStaleRun('2026-12-31T14:20:31.000Z');
    assert.equal(inspection.actions.length, 1);
    assert.deepEqual(inspection.unresolvedActions, []);
    assert.equal(inspection.safeToReleaseLease, true);
  }
});

test('SQLite stale-run inspection honours prior stale-readback evidence for terminal uncertainty', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  rpc.acquireHeartbeatLease('already-read-back-run', '2026-12-31T14:20:00.000Z', 30_000);
  const job = {
    id: 'already-read-back-job', idempotencyKey: 'already-read-back-key',
    kind: 'ordinary-comment', state: 'held', reason: 'stale-action-public-outcome-could-not-be-confirmed',
    priority: 1, createdAt: '2026-12-31T14:19:00.000Z',
    scheduledAt: '2026-12-31T14:19:00.000Z', payload: {}
  };
  rpc.saveJob(job);
  const intent = {
    id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
    sourceId: 'source-post', payload: { commentText: 'Already checked by stale recovery.' }
  };
  rpc.savePublicActionIntent(intent, job.id, 1);
  rpc.recordPublicOutcome(job.id, {
    actionId: job.id, idempotencyKey: job.idempotencyKey,
    transportOutcome: 'accepted', publicReadback: 'visible',
    publicReadbackEvidence: { staleRecoveryReadback: true },
    resolution: { state: 'uncertain', retryable: false, reason: 'readback-evidence-saved' }
  });
  const inspection = rpc.inspectStaleRun('2026-12-31T14:20:31.000Z');
  assert.deepEqual(inspection.unresolvedActions, []);
  assert.equal(inspection.safeToReleaseLease, true);
});

test('SQLite stale-run inspection holds pending AI and started actions but preserves queued or quarantined actions', () => {
  const aiFixture = machine();
  seed(aiFixture.control, []);
  const aiRpc = new RustyActivityControl({ storage: aiFixture.storage });
  aiRpc.acquireHeartbeatLease('pending-ai-run', '2026-12-31T14:20:00.000Z', 30_000);
  aiFixture.storage.db.prepare(
    "INSERT INTO rusty_activity_ai_reservations " +
    "(reservation_id,day_utc,bucket,estimated_neurons,actual_neurons,purpose,reserved_at,settled_at,usage_source,status) " +
    "VALUES(?,'2026-12-31','aiCommunityComments',100,NULL,'community-comments',?,NULL,NULL,'pending')"
  ).run('pending-ai-reservation', '2026-12-31T14:20:01.000Z');
  const pendingAi = aiRpc.inspectStaleRun('2026-12-31T14:20:31.000Z');
  assert.equal(pendingAi.pendingAiReservations.length, 1);
  assert.equal(pendingAi.safeToReleaseLease, false);

  const actionFixture = machine();
  seed(actionFixture.control, []);
  const actionRpc = new RustyActivityControl({ storage: actionFixture.storage });
  actionRpc.acquireHeartbeatLease('pending-public-actions-run', '2026-12-31T14:20:00.000Z', 60_000);
  const prepared = manifest('prepared-stale-action');
  const started = manifest('started-stale-action');
  const quarantined = manifest('quarantined-stale-action');
  actionRpc.prepareAction({ manifest: prepared, now: '2026-12-31T14:20:01.000Z' });
  actionRpc.prepareAction({ manifest: started, now: '2026-12-31T14:20:01.000Z' });
  const startedClaim = actionRpc.claimAction({
    actionId: started.actionId, profile: 'a', heartbeatId: 'pending-public-actions-run',
    now: '2026-12-31T14:20:21.000Z'
  });
  actionRpc.prepareAction({ manifest: quarantined, now: '2026-12-31T14:20:22.000Z' });
  const quarantinedClaim = actionRpc.claimAction({
    actionId: quarantined.actionId, profile: 'a', heartbeatId: 'pending-public-actions-run',
    now: '2026-12-31T14:20:42.000Z'
  });
  actionRpc.recordActionResult({
    actionId: quarantined.actionId, claimToken: quarantinedClaim.claimToken,
    proof: validProof(quarantined, { verifiedBadge: false })
  });
  const pendingActions = actionRpc.inspectStaleRun('2026-12-31T14:21:01.000Z');
  assert.deepEqual(pendingActions.pendingPublicActions.map(item => item.action_id), [
    'started-stale-action'
  ]);
  assert.equal(pendingActions.safeToReleaseLease, false);

  const carryFixture = machine();
  seed(carryFixture.control, []);
  const carryRpc = new RustyActivityControl({ storage: carryFixture.storage });
  carryRpc.acquireHeartbeatLease('queued-action-run', '2026-12-31T14:20:00.000Z', 30_000);
  const queued = manifest('queued-stale-action');
  const quarantinedOnly = manifest('quarantined-only-stale-action');
  carryRpc.prepareAction({ manifest: queued, now: '2026-12-31T14:20:01.000Z' });
  carryRpc.prepareAction({ manifest: quarantinedOnly, now: '2026-12-31T14:20:01.000Z' });
  const quarantinedOnlyClaim = carryRpc.claimAction({
    actionId: quarantinedOnly.actionId, profile: 'a',
    heartbeatId: 'queued-action-run', now: '2026-12-31T14:20:21.000Z'
  });
  carryRpc.recordActionResult({
    actionId: quarantinedOnly.actionId,
    claimToken: quarantinedOnlyClaim.claimToken,
    proof: validProof(quarantinedOnly, { verifiedBadge: false })
  });
  const carryInspection = carryRpc.inspectStaleRun('2026-12-31T14:20:43.000Z');
  assert.equal(carryInspection.safeToReleaseLease, true,
    'unclaimed queued work and terminal quarantined work do not represent an in-flight POST');
  assert.deepEqual(carryInspection.pendingPublicActions, []);
  assert.equal(carryRpc.releaseStaleLeaseAfterInspection(
    'queued-action-run', '2026-12-31T14:20:43.000Z'
  ).released, true);
  assert.equal(carryRpc.listPreparedActions({
    dayUtc, profile: 'a', now: '2026-12-31T14:20:44.000Z'
  }).some(item => item.actionId === queued.actionId), true,
  'lease release must preserve the queued manifest for the next heartbeat');
});

test('SQLite stale-run inspection derives community owners from reservation keys', () => {
  const { storage, control } = machine();
  const startedAt = '2099-01-01T00:00:00.000Z';
  seed(control, [], { seededAt: startedAt, dayUtc: startedAt.slice(0, 10) });
  const rpc = new RustyActivityControl({ storage });
  rpc.acquireHeartbeatLease('community-owner-run', startedAt, 30_000);

  const job = {
    id: 'community-owner-job', idempotencyKey: 'community-owner-key',
    kind: 'thread-participation', state: 'held',
    priority: 1, createdAt: '2098-12-31T23:59:00.000Z',
    scheduledAt: '2098-12-31T23:59:00.000Z',
    payload: { communityReservationKey: 'community-owner-key:community:2099-01-01:first-attempt' }
  };
  rpc.saveJob(job);
  const intent = {
    id: 'community-owner-intent', idempotencyKey: job.idempotencyKey,
    kind: job.kind, sourceId: 'source-thread',
    payload: { communityReservationKey: job.payload.communityReservationKey }
  };
  rpc.savePublicActionIntent(intent, job.id, 1);
  storage.db.prepare(
    "UPDATE rusty_activity_notification_records SET created_at=?,updated_at=? " +
    "WHERE record_type='action_intent' AND record_id=?"
  ).run('2098-12-31T23:59:00.000Z', '2098-12-31T23:59:00.000Z', intent.id);
  storage.db.prepare(
    "INSERT INTO rusty_activity_community_reservations " +
    "(idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at) " +
    "VALUES(?,'2099-01-01','ordinary_comment','thread-participation',1,'pending',?,?,NULL)"
  ).run(job.payload.communityReservationKey, '2099-01-01T00:00:01.000Z', '2099-01-01T00:00:01.000Z');

  const inspection = rpc.inspectStaleRun('2099-01-01T00:00:31.000Z');
  assert.equal(inspection.pendingCommunityReservations.length, 1);
  assert.equal(inspection.pendingCommunityReservations[0].owner_job_id, job.id);
  assert.deepEqual(inspection.orphanedCommunityReservations, []);
  assert.equal(inspection.actions.length, 1,
    'the community reservation owner pulls its older latest intent into the inspection');
  assert.equal(inspection.unresolvedActions.length, 1);
  assert.equal(inspection.safeToReleaseLease, false);
});

test('SQLite stale-run inspection holds orphaned community reservations but not terminal uncertainty', () => {
  const orphanFixture = machine();
  const futureDayStart = '2099-01-01T00:00:00.000Z';
  seed(orphanFixture.control, [], { seededAt: futureDayStart, dayUtc: futureDayStart.slice(0, 10) });
  const orphanRpc = new RustyActivityControl({ storage: orphanFixture.storage });
  orphanRpc.acquireHeartbeatLease('orphan-community-run', futureDayStart, 30_000);
  orphanFixture.storage.db.prepare(
    "INSERT INTO rusty_activity_community_reservations " +
    "(idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at) " +
    "VALUES('missing-owner:community:2099-01-01:first-attempt','2099-01-01'," +
    "'ordinary_comment','thread-participation',1,'pending','2099-01-01T00:00:01.000Z'," +
    "'2099-01-01T00:00:01.000Z',NULL)"
  ).run();
  const orphaned = orphanRpc.inspectStaleRun('2099-01-01T00:00:31.000Z');
  assert.equal(orphaned.pendingCommunityReservations.length, 1);
  assert.equal(orphaned.orphanedCommunityReservations.length, 1);
  assert.equal(orphaned.safeToReleaseLease, false);

  const terminalFixture = machine();
  seed(terminalFixture.control, [], { seededAt: futureDayStart, dayUtc: futureDayStart.slice(0, 10) });
  const terminalRpc = new RustyActivityControl({ storage: terminalFixture.storage });
  terminalRpc.acquireHeartbeatLease('terminal-community-run', futureDayStart, 30_000);
  terminalRpc.saveJob({
    id: 'terminal-community-job', idempotencyKey: 'terminal-community-key',
    kind: 'thread-participation', state: 'held', priority: 1,
    createdAt: '2098-12-31T23:59:00.000Z',
    scheduledAt: '2098-12-31T23:59:00.000Z', payload: {}
  });
  terminalFixture.storage.db.prepare(
    "INSERT INTO rusty_activity_community_reservations " +
    "(idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at) " +
    "VALUES('terminal-community-key:community:2099-01-01:first-attempt','2099-01-01'," +
    "'ordinary_comment','thread-participation',1,'uncertain','2099-01-01T00:00:01.000Z'," +
    "'2099-01-01T00:00:01.000Z',NULL)"
  ).run();
  const terminal = terminalRpc.inspectStaleRun('2099-01-01T00:00:31.000Z');
  assert.equal(terminal.pendingCommunityReservations.length, 1);
  assert.deepEqual(terminal.orphanedCommunityReservations, []);
  assert.equal(terminal.safeToReleaseLease, true,
    'terminal uncertain reservations remain charged but do not pin a stale lease');
});

test('SQLite stale-run inspection stops at the 2,001-row community-reservation sentinel', () => {
  const { storage, control } = machine();
  const futureDayStart = '2099-01-01T00:00:00.000Z';
  seed(control, [], { seededAt: futureDayStart, dayUtc: futureDayStart.slice(0, 10) });
  const rpc = new RustyActivityControl({ storage });
  rpc.acquireHeartbeatLease('community-overflow-run', futureDayStart, 30_000);
  const insert = storage.db.prepare(
    "INSERT INTO rusty_activity_community_reservations " +
    "(idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at) " +
    "VALUES(?,'2099-01-01','ordinary_comment','thread-participation',1,'pending',?, ?,NULL)"
  );
  storage.transactionSync(() => {
    for (let index = 0; index < 2001; index += 1) {
      insert.run(
        'overflow-owner-' + index + ':community:2099-01-01:first-attempt',
        '2099-01-01T00:00:01.000Z', '2099-01-01T00:00:01.000Z'
      );
    }
  });
  const inspection = rpc.inspectStaleRun('2099-01-01T00:00:31.000Z');
  assert.equal(inspection.status, 'overflow');
  assert.equal(inspection.overflowSource, 'community-reservations');
  assert.equal(inspection.safeToReleaseLease, false);
  assert.deepEqual(inspection.pendingCommunityReservations, []);
});

test('SQLite stale-run inspection stops at the 2,001-row pending-reservation sentinel', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  rpc.acquireHeartbeatLease('stale-overflow-run', '2026-12-31T14:20:00.000Z', 30_000);
  const insert = storage.db.prepare(
    "INSERT INTO rusty_activity_ai_reservations " +
    "(reservation_id,day_utc,bucket,estimated_neurons,actual_neurons,purpose,reserved_at,settled_at,usage_source,status) " +
    "VALUES(?,'2026-12-31','aiCommunityComments',1,NULL,'community-comments',?,NULL,NULL,'pending')"
  );
  storage.transactionSync(() => {
    for (let index = 0; index < 2001; index += 1) {
      insert.run('pending-overflow-' + index, '2026-12-31T14:20:01.000Z');
    }
  });
  const inspection = rpc.inspectStaleRun('2026-12-31T14:20:31.000Z');
  assert.equal(inspection.status, 'overflow');
  assert.equal(inspection.overflowSource, 'ai-reservations');
  assert.equal(inspection.safeToReleaseLease, false);
  assert.deepEqual(inspection.pendingAiReservations, []);
  assert.equal(rpc.releaseStaleLeaseAfterInspection(
    'stale-overflow-run', '2026-12-31T14:20:31.000Z'
  ).released, false);
});

test('SQLite due-job candidate bound ignores terminal jobs outside the D1 candidate population', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  const insert = storage.db.prepare(
    "INSERT INTO rusty_activity_notification_records " +
    "(record_type,record_id,state,created_at,updated_at,parent_id,attempt_number,payload_json) " +
    "VALUES ('job',?,'completed',?,?,NULL,NULL,?)"
  );
  storage.transactionSync(() => {
    for (let index = 0; index < 5001; index += 1) {
      const id = 'old-completed-ordinary-' + index;
      const createdAt = '2026-12-01T00:00:00.000Z';
      const job = {
        id, idempotencyKey: 'completed-key-' + index,
        kind: 'ordinary-comment', state: 'completed', priority: 9,
        createdAt, scheduledAt: createdAt
      };
      insert.run(id, createdAt, createdAt, JSON.stringify(job));
    }
  });
  rpc.saveJob({
    id: 'new-due-job', idempotencyKey: 'new-due-job-key',
    kind: 'ordinary-comment', state: 'queued', priority: 1,
    createdAt: '2026-12-31T14:00:00.000Z',
    scheduledAt: '2026-12-31T14:00:00.000Z'
  });
  assert.deepEqual(rpc.listDueJobs('2026-12-31T14:30:00.000Z', 10).map(job => job.id),
    ['new-due-job']);
});

test('SQLite due-job selector returns only fresh due work in D1 priority order', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  const at = '2026-12-31T14:30:00.000Z';
  const makeJob = (id, overrides = {}) => ({
    id, idempotencyKey: 'due-key-' + id, kind: 'ordinary-comment',
    priority: 3, state: 'queued',
    createdAt: '2026-12-31T13:00:00.000Z',
    scheduledAt: '2026-12-31T14:00:00.000Z',
    payload: { postId: 'post-' + id },
    ...overrides
  });
  const jobs = [
    makeJob('fresh-same-priority', { priority: 0 }),
    makeJob('due-lower-priority', { priority: 3 }),
    makeJob('due-high-priority', { priority: 1, scheduledAt: '2026-12-31T14:10:00.000Z' }),
    makeJob('future-scheduled', { priority: 0, scheduledAt: '2026-12-31T15:00:00.000Z' }),
    makeJob('future-retry', { priority: 0, nextAttemptAt: '2026-12-31T14:31:00.000Z' }),
    makeJob('expired-comment', { priority: 0, createdAt: '2026-12-30T13:29:59.000Z', scheduledAt: '2026-12-30T13:29:59.000Z' }),
    makeJob('boundary-comment', { priority: 2, createdAt: '2026-12-30T14:30:00.000Z', scheduledAt: '2026-12-30T14:30:00.000Z' }),
    makeJob('expired-notification', {
      kind: 'notification-reply', priority: 0,
      payload: { notificationReceivedAt: '2026-12-28T14:29:59.000Z' }
    }),
    makeJob('readback-recovery-marked', {
      state: 'queued', priority: 0, reason: 'retrying-readback-only-recovery'
    }),
    makeJob('public-readback-unavailable-marked', {
      state: 'deferred', priority: 0, reason: 'public-readback-unavailable'
    }),
    makeJob('running-job', { state: 'running', priority: 0 }),
    makeJob('held-job', { state: 'held', priority: 0 }),
    makeJob('completed-job', { state: 'completed', priority: 0 })
  ];
  for (const job of jobs) rpc.saveJob(job);
  const intentJob = makeJob('intent-pending', { priority: 0 });
  rpc.saveJob(intentJob);
  rpc.savePublicActionIntent({
    id: 'intent-pending', idempotencyKey: intentJob.idempotencyKey,
    kind: 'ordinary-comment', workProfile: 'a'
  }, intentJob.id, 1);
  const deferredIntentJob = makeJob('deferred-intent-pending', {
    state: 'deferred', priority: 0
  });
  rpc.saveJob(deferredIntentJob);
  rpc.savePublicActionIntent({
    id: 'deferred-intent-pending', idempotencyKey: deferredIntentJob.idempotencyKey,
    kind: 'ordinary-comment', workProfile: 'a'
  }, deferredIntentJob.id, 1);
  const runningIntentJob = makeJob('running-intent-recovery', {
    state: 'running', priority: 0
  });
  rpc.saveJob(runningIntentJob);
  rpc.savePublicActionIntent({
    id: 'running-intent-recovery', idempotencyKey: runningIntentJob.idempotencyKey,
    kind: 'ordinary-comment', workProfile: 'a'
  }, runningIntentJob.id, 1);
  const selected = rpc.listDueJobs(at, 20);
  assert.deepEqual(selected.map(job => job.id), [
    'fresh-same-priority',
    'deferred-intent-pending',
    'intent-pending',
    'public-readback-unavailable-marked',
    'readback-recovery-marked',
    'running-intent-recovery',
    'due-high-priority', 'boundary-comment', 'due-lower-priority'
  ]);
  assert.deepEqual(rpc.listDueJobs(at, 2).map(job => job.id), [
    'fresh-same-priority', 'deferred-intent-pending'
  ]);
  assert.throws(() => rpc.listDueJobs(at, 501), /invalid-due-job-limit/u);
  assert.throws(() => rpc.listDueJobs('not-a-timestamp', 10), /invalid/u);
});

test('SQLite held thread participation is admitted only for exact uncertain readback recovery', () => {
  const at = '2026-12-31T14:30:00.000Z';
  const seedRecovery = (id, transportOutcome, options = {}) => {
    const { storage, control } = machine();
    seed(control, []);
    const rpc = new RustyActivityControl({ storage });
    const job = {
      id, idempotencyKey: id + '-key', kind: 'thread-participation',
      state: options.jobState ?? 'held', reason: options.jobReason ?? 'stale-action-public-outcome-could-not-be-confirmed', priority: 1,
      createdAt: '2026-12-30T00:00:00.000Z',
      scheduledAt: '2026-12-30T00:00:00.000Z'
    };
    rpc.saveJob(job);
    const intent = {
      id: options.intentId ?? id,
      idempotencyKey: options.intentKey ?? job.idempotencyKey,
      kind: options.intentKind ?? job.kind,
      workProfile: 'a'
    };
    if (options.intent === false) return rpc;
    rpc.savePublicActionIntent(intent, job.id, 1);
    if (options.submission !== false) {
      storage.db.prepare(
        "INSERT INTO rusty_activity_notification_records " +
        "(record_type,record_id,state,created_at,updated_at,parent_id,attempt_number,payload_json) " +
        "VALUES ('action_submission',?,'started',?,?,?,1,?)"
      ).run(intent.id, at, at, job.id, JSON.stringify({
        idempotencyKey: options.submissionKey ?? job.idempotencyKey
      }));
    }
    const outcome = {
      actionId: options.outcomeActionId ?? intent.id,
      idempotencyKey: options.outcomeKey ?? job.idempotencyKey,
      transportOutcome,
      resolution: { state: options.resolution ?? 'uncertain' }
    };
    if (options.outcomeActionId || options.outcomeKey) {
      // Deliberately corrupt persisted evidence for these negative selector cases;
      // the guarded outcome RPC rejects mismatched action IDs and idempotency keys.
      const recordedOutcome = { ...outcome, recordedAt: at, sequence: 1 };
      storage.db.prepare(
        "INSERT INTO rusty_activity_notification_records " +
        "(record_type,record_id,state,created_at,updated_at,parent_id,attempt_number,payload_json) " +
        "VALUES ('action_outcome',?,'uncertain',?,?,?,1,?)"
      ).run(intent.id, at, at, job.id,
        JSON.stringify({ ...recordedOutcome, _history: [recordedOutcome] }));
    } else {
      rpc.recordPublicOutcome(intent.id, outcome);
    }
    return rpc;
  };

  for (const transport of ['accepted', 'timeout', 'unknown-before-recovery']) {
    const held = seedRecovery('held-thread-' + transport, transport);
    const heldSelected = held.listDueJobs(at, 10);
    assert.deepEqual(heldSelected.map(job => job.id), ['held-thread-' + transport]);

    const completed = seedRecovery('completed-thread-' + transport, transport, {
      jobState: 'completed', jobReason: null
    });
    const completedSelected = completed.listDueJobs(at, 10);
    assert.deepEqual(completedSelected.map(job => job.id), ['completed-thread-' + transport]);
    const completedWithoutSubmission = seedRecovery('completed-no-submission-' + transport, transport, {
      jobState: 'completed', jobReason: null, submission: false
    });
    assert.deepEqual(completedWithoutSubmission.listDueJobs(at, 10).map(job => job.id),
      ['completed-no-submission-' + transport]);
  }
  const rejected = [
    seedRecovery('missing-submission', 'accepted', { submission: false }),
    seedRecovery('wrong-submission-key', 'accepted', { submissionKey: 'other-key' }),
    seedRecovery('wrong-outcome-action', 'accepted', { outcomeActionId: 'other-action' }),
    seedRecovery('wrong-outcome-key', 'accepted', { outcomeKey: 'other-key' }),
    seedRecovery('verified-outcome', 'accepted', { resolution: 'verified' }),
    seedRecovery('not-visible-outcome', 'rejected', { resolution: 'not-visible' }),
    seedRecovery('wrong-intent-kind', 'accepted', { intentKind: 'ordinary-comment' }),
    seedRecovery('completed-missing-intent', 'accepted', {
      jobState: 'completed', jobReason: null, intent: false
    }),
    seedRecovery('wrong-held-reason', 'accepted', { jobReason: 'some-other-hold' })
  ];
  for (const rpc of rejected) assert.deepEqual(rpc.listDueJobs(at, 10), []);
});

test('SQLite due-job candidate window ignores terminal non-thread history', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  const terminalAt = '2026-12-30T00:00:00.000Z';
  for (let index = 0; index < 5001; index += 1) {
    rpc.saveJob({
      id: `old-completed-${index}`,
      idempotencyKey: `old-completed-key-${index}`,
      kind: 'ordinary-comment', state: 'completed', priority: 5,
      createdAt: terminalAt, scheduledAt: terminalAt
    });
  }
  rpc.saveJob({
    id: 'new-due-job', idempotencyKey: 'new-due-job-key',
    kind: 'ordinary-comment', state: 'queued', priority: 1,
    createdAt: '2026-12-31T14:00:00.000Z',
    scheduledAt: '2026-12-31T14:00:00.000Z'
  });
  assert.deepEqual(rpc.listDueJobs('2026-12-31T14:30:00.000Z', 10).map(job => job.id),
    ['new-due-job']);
});

test('SQLite notification draft pacing is monotonic and stale release cannot clear a newer reservation', () => {
  const { storage, control } = machine();
  const rpc = new RustyActivityControl({ storage });
  seed(control, []);
  const first = {
    lastDraftAt: '2026-12-31T14:00:00.000Z',
    nextDraftAt: '2026-12-31T14:21:00.000Z'
  };
  const second = {
    lastDraftAt: '2026-12-31T14:30:00.000Z',
    nextDraftAt: '2026-12-31T14:51:00.000Z'
  };
  const firstSaved = rpc.setNotificationDraftPacing(first);
  assert.equal(firstSaved.reserved, true);
  assert.deepEqual(rpc.getNotificationDraftPacing(), {
    ...first, updatedAt: firstSaved.updatedAt
  });
  const older = rpc.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T13:59:00.000Z',
    nextDraftAt: '2026-12-31T14:20:00.000Z'
  });
  assert.equal(older.reserved, false);
  assert.equal(older.lastDraftAt, first.lastDraftAt);
  const duplicate = rpc.setNotificationDraftPacing(first);
  assert.equal(duplicate.reserved, false);
  assert.equal(duplicate.lastDraftAt, first.lastDraftAt);
  assert.equal(rpc.setNotificationDraftPacing(second).reserved, true);
  assert.equal(rpc.releaseNotificationDraftPacing(first), false);
  assert.equal(rpc.getNotificationDraftPacing().lastDraftAt, second.lastDraftAt);
  assert.equal(rpc.releaseNotificationDraftPacing(second.lastDraftAt), true);
  assert.equal(rpc.getNotificationDraftPacing(), null);
  assert.equal(rpc.releaseNotificationDraftPacing(second), false);
  assert.throws(() => rpc.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T15:00:00.000Z',
    nextDraftAt: '2026-12-31T14:59:00.000Z'
  }), /nextDraftAt must follow lastDraftAt/u);
});

test('SQLite outstanding jobs are bounded and public-action reconciliation returns latest intent and outcome', () => {
  const { control } = machine();
  seed(control, []);
  const makeJob = (id, state, priority, scheduledAt) => ({
    id, idempotencyKey: `job:${id}`, kind: 'notification-reply',
    state, priority, scheduledAt, createdAt: '2026-12-31T14:00:00.000Z'
  });
  control.saveJob(makeJob('job-later', 'queued', 3, '2026-12-31T14:03:00.000Z'));
  control.saveJob(makeJob('job-first', 'deferred', 1, '2026-12-31T14:02:00.000Z'));
  control.saveJob(makeJob('job-held', 'held', 2, '2026-12-31T14:01:00.000Z'));
  control.saveJob(makeJob('job-done', 'completed', 0, '2026-12-31T14:00:00.000Z'));
  assert.deepEqual(control.listOutstandingJobs().map(job => job.id),
    ['job-first', 'job-held', 'job-later']);
  assert.throws(() => control.listOutstandingJobs(2001), /invalid-outstanding-job-limit/u);

  const intentOne = {
    jobId: 'job-first', attemptNumber: 1, savedAt: '2026-12-31T14:02:00.000Z',
    intent: { id: 'action-old', kind: 'notification-reply', profile: 'a' }
  };
  const intentTwo = {
    jobId: 'job-first', attemptNumber: 2, savedAt: '2026-12-31T14:03:00.000Z',
    intent: { id: 'action-latest', kind: 'notification-reply', profile: 'a' }
  };
  control._putNotificationState('action_intent', 'action-old', intentOne, {
    state: 'active', parentId: 'job-first', attemptNumber: 1
  });
  control._putNotificationState('action_intent', 'action-latest', intentTwo, {
    state: 'active', parentId: 'job-first', attemptNumber: 2
  });
  control._putNotificationState('action_outcome', 'action-latest', {
    transportOutcome: 'accepted', resolution: { state: 'uncertain' }, _history: [{ sequence: 1 }]
  });
  assert.deepEqual(control.listPublicActionStatesForJobs(['job-first', 'job-later']), [{
    jobId: 'job-first',
    intent: intentTwo.intent,
    outcome: { transportOutcome: 'accepted', resolution: { state: 'uncertain' } }
  }]);
  assert.throws(() => control.listPublicActionStatesForJobs(Array(501).fill('job-first')),
    /invalid-public-action-state-job-ids/u);
});

test('isolated DO action intent and outcome writers are replay-safe and reconcile the latest attempt', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  rpc.saveJob({
    id: 'intent-parent-job', idempotencyKey: 'job:intent-parent',
    kind: 'ordinary-comment', state: 'running', priority: 1,
    createdAt: '2026-12-31T14:30:00.000Z'
  });
  const intentOne = {
    id: 'intent-action-1', idempotencyKey: 'intent-key-1',
    kind: 'ordinary-comment', sourceId: 'source-post-1',
    workProfile: 'a', payload: { text: 'A source-grounded reply.' }
  };
  const savedOne = rpc.savePublicActionIntent(intentOne, 'intent-parent-job', 1);
  assert.deepEqual(savedOne.intent, intentOne);
  assert.equal(savedOne.jobId, 'intent-parent-job');
  assert.equal(savedOne.attemptNumber, 1);
  const reorderedIntentOne = {
    payload: intentOne.payload, workProfile: intentOne.workProfile,
    sourceId: intentOne.sourceId, kind: intentOne.kind,
    idempotencyKey: intentOne.idempotencyKey, id: intentOne.id
  };
  assert.deepEqual(rpc.savePublicActionIntent(reorderedIntentOne, 'intent-parent-job', 1), savedOne);
  assert.deepEqual(rpc.getPublicActionIntent(intentOne.id), intentOne);
  assert.throws(() => rpc.savePublicActionIntent({
    ...intentOne, payload: { text: 'conflicting payload' }
  }, 'intent-parent-job', 1), /public action intent ID conflict/u);
  assert.throws(() => rpc.savePublicActionIntent({
    ...intentOne, id: 'intent-action-other'
  }, 'intent-parent-job', 1), /public action intent idempotency conflict/u);
  assert.throws(() => rpc.savePublicActionIntent({
    ...intentOne, id: 'intent-missing-parent', idempotencyKey: 'intent-key-missing'
  }, 'missing-parent-job', 1), /public action intent job does not exist/u);
  assert.throws(() => rpc.savePublicActionIntent({
    ...intentOne, id: 'intent-profile-change', idempotencyKey: 'intent-key-profile',
    workProfile: 'b'
  }, 'intent-parent-job', 2), /public action intent profile ownership conflict/u);
  assert.throws(() => rpc.savePublicActionIntent({
    ...intentOne, id: 'intent-too-early', idempotencyKey: 'intent-key-too-early'
  }, 'intent-parent-job', 2), /previous public action outcome is unresolved or not retryable/u);

  const retryable = {
    actionId: intentOne.id, transportOutcome: 'rejected',
    resolution: { state: 'not-visible', retryable: true }
  };
  const firstOutcome = rpc.recordPublicOutcome(intentOne.id, retryable);
  assert.deepEqual(rpc.recordPublicOutcome(intentOne.id, {
    resolution: retryable.resolution, transportOutcome: retryable.transportOutcome,
    actionId: retryable.actionId
  }), firstOutcome);
  assert.equal(rpc.getPublicOutcomeHistory(intentOne.id).length, 1);
  assert.deepEqual(rpc.getPublicOutcome(intentOne.id), firstOutcome);

  const intentTwo = {
    ...intentOne, id: 'intent-action-2', idempotencyKey: 'intent-key-2',
    payload: { text: 'A revised source-grounded reply.' }
  };
  const savedTwo = rpc.savePublicActionIntent(intentTwo, 'intent-parent-job', 2);
  assert.equal(savedTwo.attemptNumber, 2);
  const uncertain = {
    actionId: intentTwo.id, transportOutcome: 'accepted',
    resolution: { state: 'uncertain' }
  };
  const uncertainOutcome = rpc.recordPublicOutcome(intentTwo.id, uncertain);
  const laterReadback = {
    actionId: intentTwo.id, transportOutcome: 'accepted',
    resolution: { state: 'uncertain', reason: 'rendered-profile-readback-pending' }
  };
  const laterOutcome = rpc.recordPublicOutcome(intentTwo.id, laterReadback);
  assert.deepEqual(rpc.recordPublicOutcome(intentTwo.id, uncertain), uncertainOutcome);
  assert.equal(rpc.getPublicOutcomeHistory(intentTwo.id).length, 2);
  assert.deepEqual(rpc.getPublicOutcome(intentTwo.id), laterOutcome);
  assert.equal(rpc.getPublicOutcome(intentTwo.id).resolution.state, 'uncertain');
  assert.throws(() => rpc.savePublicActionIntent({
    ...intentTwo, id: 'intent-action-3', idempotencyKey: 'intent-key-3'
  }, 'intent-parent-job', 3), /previous public action outcome is unresolved or not retryable/u);

  assert.deepEqual(rpc.listPublicActionStatesForJobs(['intent-parent-job']), [{
    jobId: 'intent-parent-job', intent: intentTwo, outcome: laterOutcome
  }]);
});


test('SQLite notification draft pacing is monotonic and old rollback cannot delete a newer reservation', () => {
  const { control } = machine();
  seed(control, []);
  const first = control.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T14:00:00.000Z',
    nextDraftAt: '2026-12-31T14:00:21.000Z'
  });
  assert.equal(first.reserved, true);
  assert.equal(control.getNotificationDraftPacing().lastDraftAt, first.lastDraftAt);

  const duplicate = control.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T14:00:00.000Z',
    nextDraftAt: '2026-12-31T14:00:21.000Z'
  });
  assert.equal(duplicate.reserved, false);
  assert.equal(duplicate.lastDraftAt, first.lastDraftAt);

  const newer = control.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T14:00:30.000Z',
    nextDraftAt: '2026-12-31T14:00:51.000Z'
  });
  assert.equal(newer.reserved, true);
  assert.equal(control.releaseNotificationDraftPacing(first.lastDraftAt), false,
    'an older failed attempt must not remove a newer pacing reservation');
  assert.equal(control.getNotificationDraftPacing().lastDraftAt, newer.lastDraftAt);
  assert.equal(control.releaseNotificationDraftPacing(newer.lastDraftAt), true);
  assert.equal(control.getNotificationDraftPacing(), null);
  assert.throws(() => control.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T14:01:00.000Z',
    nextDraftAt: '2026-12-31T14:01:00.000Z'
  }), /nextDraftAt must follow lastDraftAt/u);
});

test('isolated DO notification draft pacing is monotonic and stale release cannot clear a newer reservation', () => {
  const { storage, control } = machine();
  seed(control, []);
  const rpc = new RustyActivityControl({ storage });
  assert.equal(rpc.getNotificationDraftPacing(), null);
  const first = rpc.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T22:30:00.000Z',
    nextDraftAt: '2026-12-31T22:31:00.000Z'
  });
  assert.equal(first.reserved, true);
  const duplicate = rpc.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T22:30:00.000Z',
    nextDraftAt: '2026-12-31T22:31:00.000Z'
  });
  assert.equal(duplicate.reserved, false);
  assert.equal(duplicate.lastDraftAt, first.lastDraftAt);
  assert.throws(() => rpc.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T22:30:30.000Z',
    nextDraftAt: '2026-12-31T22:30:30.000Z'
  }), /nextDraftAt must follow lastDraftAt/u);
  const newer = rpc.setNotificationDraftPacing({
    lastDraftAt: '2026-12-31T22:32:00.000Z',
    nextDraftAt: '2026-12-31T22:33:00.000Z'
  });
  assert.equal(newer.reserved, true);
  assert.equal(rpc.releaseNotificationDraftPacing(first.lastDraftAt), false);
  assert.equal(rpc.getNotificationDraftPacing().lastDraftAt, newer.lastDraftAt);
  assert.equal(rpc.releaseNotificationDraftPacing(newer.lastDraftAt), true);
  assert.equal(rpc.getNotificationDraftPacing(), null);
  assert.equal(rpc.releaseNotificationDraftPacing(newer.lastDraftAt), false);
});

test('daily GET-only recovery resolves the exact UTC Durable Object and never submits a POST', async () => {
  const { control } = machine();
  const action = {
    ...manifest('daily-recovery-routed', {
      kind: 'comment',
      payload: { postId: 'target-daily-recovery', text: 'The daily control object owns this recovery.' }
    }),
    dayUtc
  };
  seed(control, [action]);
  claim(control, action.actionId, 'a', 'heartbeat-daily-recovery', '2026-12-31T14:30:00.000Z');

  const names = [];
  const namespace = {
    idFromName(name) {
      names.push(name);
      return { name };
    },
    get(id) {
      assert.equal(id.name, 'rusty-public-activity-v1:' + dayUtc);
      return control;
    }
  };
  let submitCalls = 0;
  const readCalls = [];
  const platform = {
    async submit() { submitCalls += 1; throw new Error('recovery must never submit'); },
    async readPublic(...args) {
      readCalls.push(args);
      return {
        available: true, visible: true, verified: true, verificationStatus: 'verified',
        remoteId: 'remote-daily-recovery',
        threadListed: true,
        readbackStatusCode: 200,
        readbackAt: '2026-12-31T14:30:01.000Z',
        outcomeRef: 'https://www.moltbook.com/post/target-daily-recovery',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', found: true, verified: true,
          commentId: 'remote-daily-recovery'
        }
      };
    }
  };
  const adapter = createDailyPublicActionRecoveryAdapter({
    namespace, platform, nowProvider: () => '2026-12-31T14:30:02.000Z'
  });
  const result = await adapter.recoverStartedActions({ dayUtc, profile: 'a', limit: 1 });
  assert.deepEqual(names, ['rusty-public-activity-v1:' + dayUtc]);
  assert.equal(result.recovered, 1);
  assert.equal(result.quarantined, 0);
  assert.equal(submitCalls, 0);
  assert.equal(readCalls.length, 1);
  assert.equal(readCalls[0][0], action.actionId);
  assert.deepEqual(readCalls[0][3], { recovery: true });
  assert.deepEqual(control.listStartedActions({
    dayUtc, profile: 'a', now: '2026-12-31T14:30:03.000Z'
  }), []);
  await assert.rejects(() => adapter.recoverStartedActions({
    dayUtc: '2026-02-30', profile: 'a'
  }), /invalid-recovery-day-utc/u);
});


test('SQLite notification state preserves page-bound cursors and rejects conflicting inventories', () => {
  const { control } = machine();
  seed(control, []);

  const firstPage = control.setNotificationPageCursor('page-5', { expectedCursor: null });
  assert.equal(firstPage.cursor, 'page-5');
  assert.equal(control.setNotificationPageCursor('page-stale', { expectedCursor: null }), false);

  control.setNotificationScanCursor('post-1', {
    pageCursor: 'page-5',
    pagePostIds: ['post-1', 'post-2']
  });
  const expanded = control.setNotificationScanCursor('post-2', {
    pageCursor: 'page-5',
    pagePostIds: ['post-1', 'post-2', 'post-3']
  });
  assert.equal(expanded.postId, 'post-2');
  assert.deepEqual(expanded.pagePostIds, ['post-1', 'post-2', 'post-3']);
  assert.throws(() => control.setNotificationScanCursor('post-1', {
    pageCursor: 'page-5',
    pagePostIds: ['post-2', 'post-1', 'post-3']
  }), /notification-page-post-inventory-conflict/u);

  const advanced = control.setNotificationContinuationCheckpoint({
    expectedPageCursor: 'page-5',
    pageCursor: 'page-10',
    scanCursor: null
  });
  assert.equal(advanced.pageCursor, 'page-10');
  assert.equal(control.getNotificationPageCursor(), 'page-10');
  assert.deepEqual(control.getNotificationScanCursor(), {
    postId: null,
    pageCursor: null,
    pagePostIds: [],
    updatedAt: advanced.updatedAt
  });
  assert.equal(control.setNotificationContinuationCheckpoint({
    expectedPageCursor: 'page-5',
    pageCursor: 'page-15',
    scanCursor: null
  }), false);
});

test('SQLite notification state preserves bounded comment-page retries and pending notification order', () => {
  const { control } = machine();
  seed(control, []);

  control.setNotificationCommentPageState('post-retry', {
    cursor: 'comments-2',
    limit: 50,
    processedCommentIds: ['comment-1'],
    pendingCommentIds: ['comment-2'],
    nextCursor: 'comments-3',
    hasMoreSelected: true,
    hasMorePages: true,
    retry: true,
    readFailed: false
  });
  const retry = control.getNotificationCommentPageState('post-retry');
  assert.equal(retry.cursor, 'comments-2');
  assert.deepEqual(retry.pendingCommentIds, ['comment-2']);
  assert.deepEqual(control.listPendingNotificationCommentPageStates(10).map(item => item.postId), ['post-retry']);
  assert.deepEqual(control.getNotificationCommentPageStates(['post-other', 'post-retry']).map(item => item.postId), ['post-retry']);

  control.saveNotification({
    id: 'notification-later',
    receivedAt: '2026-12-31T14:21:00.000Z',
    postId: 'post-retry',
    commentId: 'comment-2',
    eventType: 'comment'
  });
  control.saveNotification({
    id: 'notification-earlier',
    receivedAt: '2026-12-31T14:20:00.000Z',
    postId: 'post-retry',
    commentId: 'comment-1',
    eventType: 'comment'
  });
  assert.deepEqual(
    control.listPendingNotifications(10).map(item => item.id),
    ['notification-earlier', 'notification-later']
  );
  assert.equal(control.saveNotification({
    id: 'notification-earlier',
    receivedAt: '2026-12-31T14:20:00.000Z',
    postId: 'post-retry',
    commentId: 'comment-1',
    eventType: 'comment'
  }).id, 'notification-earlier');
  assert.throws(() => control.listPendingNotifications(501), /invalid-pending-notification-limit/u);
  assert.equal(control.setNotificationCommentPageState('post-retry', null), true);
  assert.equal(control.getNotificationCommentPageState('post-retry'), null);
});

test('D1 community reservation seed adapter imports only settled rows and exposes unresolved holds', async () => {
  const { readD1CommunityReservationSeed } = await import('../../src/activity-control/d1-community-seed-adapter.js');
  const settled = {
    idempotencyKey: 'thread-settled-1', dayUtc,
    bucket: 'ordinary_comment', actionType: 'thread-participation', amount: 1,
    status: 'settled', createdAt: '2026-12-31T14:10:00.000Z',
    updatedAt: '2026-12-31T14:15:00.000Z', settledAt: '2026-12-31T14:15:00.000Z'
  };
  const pending = {
    ...settled,
    idempotencyKey: 'thread-participation:thread-pending:community:' + dayUtc + ':1',
    status: 'pending', updatedAt: '2026-12-31T14:16:00.000Z', settledAt: null
  };
  const uncertain = {
    ...settled,
    idempotencyKey: 'follow-agent:agent-uncertain:community:' + dayUtc + ':1',
    bucket: 'follow', actionType: 'follow-agent',
    status: 'uncertain', updatedAt: '2026-12-31T14:17:00.000Z', settledAt: null
  };
  const pendingJob = {
    id: 'job-thread-pending', idempotencyKey: 'thread-participation:thread-pending',
    kind: 'thread-participation', sourceId: 'thread-pending', state: 'queued',
    createdAt: pending.createdAt, updatedAt: pending.updatedAt,
    payload: { ownerProfile: 'b', budgetClass: 'ordinary-comment' }
  };
  const uncertainJob = {
    id: 'job-follow-uncertain', idempotencyKey: 'follow-agent:agent-uncertain',
    kind: 'follow-agent', sourceId: 'agent-uncertain', state: 'running',
    createdAt: uncertain.createdAt, updatedAt: uncertain.updatedAt,
    payload: { ownerProfile: 'a', budgetClass: 'follow-action' }
  };
  const ownerCandidate = (reservation, job) => ({
    idempotency_key: reservation.idempotencyKey,
    day_utc: dayUtc,
    bucket: reservation.bucket,
    action_type: reservation.actionType,
    status: reservation.status,
    created_at: reservation.createdAt,
    updated_at: reservation.updatedAt,
    owner_job_id: job.id,
    owner_job_state: job.state,
    owner_created_at: job.createdAt,
    owner_updated_at: job.updatedAt
  });
  const actionState = (job, state = 'prepared', usageReservationId = null) => {
    const preparedAt = job.createdAt;
    const startedAt = state === 'prepared' ? null : job.updatedAt;
    const receipt = ['receipt-saved', 'readback-saved'].includes(state)
      ? { transportOutcome: 'timeout', submissionResult: null } : null;
    return {
      jobId: job.id,
      intent: {
        id: job.id, idempotencyKey: job.idempotencyKey, kind: job.kind,
        sourceId: job.sourceId, workProfile: job.payload.ownerProfile,
        createdAt: job.createdAt, state: 'intent-saved'
      },
      submission: {
        actionId: job.id, jobId: job.id, idempotencyKey: job.idempotencyKey,
        state, preparedAt, startedAt, receipt, usageReservationId,
        receiptSavedAt: receipt ? job.updatedAt : null,
        resolutionState: null, completedAt: null,
        recordId: job.id, parentId: job.id, recordIdempotencyKey: job.idempotencyKey,
        recordState: state, recordCreatedAt: preparedAt, recordUpdatedAt: job.updatedAt
      },
      outcome: receipt ? {
        actionId: job.id,
        idempotencyKey: job.idempotencyKey,
        transportOutcome: 'timeout',
        resolution: { state: 'uncertain', retryable: false, reason: 'readback-pending' },
        recordedAt: job.updatedAt
      } : null,
      outcomeHistory: receipt ? [{
        actionId: job.id,
        idempotencyKey: job.idempotencyKey,
        kind: null,
        transportOutcome: 'timeout',
        resolution: { state: 'uncertain', retryable: false, reason: 'readback-pending' },
        communityReservationReleased: false,
        recordedAt: job.updatedAt,
        sequence: 1
      }] : []
    };
  };
  const result = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations(requestedDay) {
        assert.equal(requestedDay, dayUtc);
        return [settled, pending, uncertain];
      },
      async listUnresolvedCommunityActionReservationOwnerCandidates() {
        return [ownerCandidate(pending, pendingJob), ownerCandidate(uncertain, uncertainJob)];
      },
      async listJobsByIds(ids) {
        assert.deepEqual(ids, [pendingJob.id, uncertainJob.id]);
        return [pendingJob, uncertainJob];
      },
      async listPublicActionStatesForJobs(ids) {
        assert.deepEqual(ids, [pendingJob.id, uncertainJob.id]);
        return [actionState(pendingJob), actionState(uncertainJob, 'receipt-saved')];
      }
    },
    dayUtc, seededAt
  });
  assert.deepEqual(result.communityReservations, [settled]);
  assert.equal(result.joinedCommentCommitted, 1);
  assert.equal(result.followCommitted, 0);
  assert.equal(result.pendingCommunityReservations, 1);
  assert.equal(result.uncertainCommunityReservations, 1);
  assert.equal(result.totalReservations, 3);
  assert.equal(result.communityReservationOwnerInventoryStatus, 'complete');
  assert.deepEqual(result.pendingCommunityReservationOwners.map(item => item.ownerJob.id), ['job-thread-pending']);
  assert.equal(result.pendingCommunityReservationOwners[0].ownerJob.ownerProfile, 'b');
  assert.equal(result.pendingCommunityReservationOwners[0].publicAction.submission.state, 'prepared');
  assert.deepEqual(result.uncertainCommunityReservationOwners.map(item => item.ownerJob.id), ['job-follow-uncertain']);
  assert.equal(result.uncertainCommunityReservationOwners[0].ownerJob.ownerProfile, 'a');
  assert.equal(result.uncertainCommunityReservationOwners[0].publicAction.submission.state, 'receipt-saved');
  assert.equal(result.uncertainCommunityReservationOwners[0].publicAction.submission.transportOutcome, 'timeout');
  assert.equal(result.uncertainCommunityReservationOwners[0].publicAction.outcome.resolutionState, 'uncertain');
  assert.equal(result.uncertainCommunityReservationOwners[0].publicAction.outcomeHistory.length, 1);
  assert.equal(result.uncertainCommunityReservationOwners[0].publicAction.outcomeHistory[0].sequence, 1);
  assert.deepEqual(result.communityReservationOwnerInventoryIssues, []);

  const usageOwnerJob = {
    id: 'job-notification-usage-owner',
    idempotencyKey: 'notification-reply:notification-usage-owner',
    kind: 'notification-reply',
    sourceId: 'post-notification-usage-owner',
    state: 'running',
    createdAt: '2026-12-31T14:10:00.000Z',
    updatedAt: '2026-12-31T14:11:00.000Z',
    payload: { ownerProfile: 'b', notificationId: 'notification-usage-owner' }
  };
  const usageReservation = {
    id: 'usage-notification-owner-1',
    bucket: 'notificationReplies',
    chain_json: JSON.stringify(['notificationReplies', 'commentReplyAttempts']),
    estimate: 128,
    actual: null,
    job_id: usageOwnerJob.id,
    day_utc: dayUtc,
    status: 'pending',
    created_at: usageOwnerJob.createdAt,
    updated_at: usageOwnerJob.updatedAt,
    owner_state: usageOwnerJob.state,
    owner_created_at: usageOwnerJob.createdAt,
    owner_updated_at: usageOwnerJob.updatedAt
  };
  const usageInventory = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return []; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() { return []; },
      async listUnresolvedPublicActionUsageReservationOwnerCandidates() { return [usageReservation]; },
      async listJobsByIds(ids) {
        assert.deepEqual(ids, [usageOwnerJob.id]);
        return [usageOwnerJob];
      },
      async listPublicActionStatesForJobs(ids) {
        assert.deepEqual(ids, [usageOwnerJob.id]);
        return [actionState(usageOwnerJob, 'prepared', usageReservation.id)];
      }
    },
    dayUtc, seededAt
  });
  assert.equal(usageInventory.publicActionUsageReservationOwnerInventoryStatus, 'complete',
    JSON.stringify(usageInventory.publicActionUsageReservationOwnerInventoryIssues));
  assert.deepEqual(usageInventory.pendingPublicActionUsageReservationOwners.map(owner => ({
    reservationId: owner.reservationId,
    bucket: owner.bucket,
    chain: owner.chain,
    ownerProfile: owner.ownerJob.ownerProfile,
    jobKind: owner.ownerJob.kind,
    submissionReservationId: owner.publicAction.submission.usageReservationId
  })), [{
    reservationId: usageReservation.id,
    bucket: 'notificationReplies',
    chain: ['notificationReplies', 'commentReplyAttempts'],
    ownerProfile: 'b',
    jobKind: 'notification-reply',
    submissionReservationId: usageReservation.id
  }]);
  assert.deepEqual(usageInventory.publicActionUsageReservationOwnerInventoryIssues, []);

  const mismatchedUsageInventory = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return []; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() { return []; },
      async listUnresolvedPublicActionUsageReservationOwnerCandidates() { return [usageReservation]; },
      async listJobsByIds() { return [usageOwnerJob]; },
      async listPublicActionStatesForJobs() {
        return [actionState(usageOwnerJob, 'prepared', 'different-reservation-id')];
      }
    },
    dayUtc, seededAt
  });
  assert.equal(mismatchedUsageInventory.publicActionUsageReservationOwnerInventoryStatus, 'blocked');
  assert.equal(mismatchedUsageInventory.publicActionUsageReservationOwnerInventoryIssues[0].reason,
    'reservation-public-action-submission-missing-or-invalid',
    'a prepared submission must identify the exact pending usage reservation');

  const terminalWithoutOutcome = actionState(pendingJob);
  terminalWithoutOutcome.submission = {
    ...terminalWithoutOutcome.submission,
    state: 'readback-saved',
    startedAt: pendingJob.updatedAt,
    receipt: { transportOutcome: 'accepted', submissionResult: null },
    receiptSavedAt: pendingJob.updatedAt,
    resolutionState: 'visible',
    completedAt: pendingJob.updatedAt,
    recordState: 'readback-saved',
    recordUpdatedAt: pendingJob.updatedAt
  };
  const missingOutcome = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return [pending]; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() {
        return [ownerCandidate(pending, pendingJob)];
      },
      async listJobsByIds() { return [pendingJob]; },
      async listPublicActionStatesForJobs() { return [terminalWithoutOutcome]; }
    },
    dayUtc, seededAt
  });
  assert.equal(missingOutcome.communityReservationOwnerInventoryStatus, 'blocked');
  assert.equal(missingOutcome.communityReservationOwnerInventoryIssues[0].reason,
    'reservation-public-action-outcome-mismatch',
    'a readback-saved submission must have its matching durable outcome');

  const invalidHistoryState = actionState(uncertainJob, 'receipt-saved');
  invalidHistoryState.outcomeHistory[0].sequence = 2;
  const invalidHistory = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return [uncertain]; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() {
        return [ownerCandidate(uncertain, uncertainJob)];
      },
      async listJobsByIds() { return [uncertainJob]; },
      async listPublicActionStatesForJobs() { return [invalidHistoryState]; }
    },
    dayUtc, seededAt
  });
  assert.equal(invalidHistory.communityReservationOwnerInventoryStatus, 'blocked');
  assert.equal(invalidHistory.communityReservationOwnerInventoryIssues[0].reason,
    'reservation-public-action-outcome-mismatch',
    'outcome history with a missing or reordered sequence must not be imported');

  const missingHistoryState = actionState(uncertainJob, 'receipt-saved');
  missingHistoryState.outcomeHistory = [];
  const missingHistory = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return [uncertain]; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() {
        return [ownerCandidate(uncertain, uncertainJob)];
      },
      async listJobsByIds() { return [uncertainJob]; },
      async listPublicActionStatesForJobs() { return [missingHistoryState]; }
    },
    dayUtc, seededAt
  });
  assert.equal(missingHistory.communityReservationOwnerInventoryStatus, 'blocked');
  assert.equal(missingHistory.communityReservationOwnerInventoryIssues[0].reason,
    'reservation-public-action-outcome-mismatch',
    'an outcome without its ordered history must remain blocked');

  const { control } = machine();
  assert.throws(() => seed(control, [], {
    dailyCounts: { joinedCommentCommitted: result.joinedCommentCommitted },
    communityReservations: result.communityReservations,
    pendingCommunityReservations: result.pendingCommunityReservations,
    uncertainCommunityReservations: result.uncertainCommunityReservations
  }), /unresolved-public-actions-at-seed/u,
  'the existing seed gate must reject an open or uncertain D1 community reservation');
});

test('D1 community reservation owner inventory blocks orphaned, mismatched and overflowed owners', async () => {
  const { readD1CommunityReservationSeed } = await import('../../src/activity-control/d1-community-seed-adapter.js');
  const reservation = {
    idempotencyKey: 'thread-participation:thread-owner:community:' + dayUtc + ':1',
    dayUtc, bucket: 'ordinary_comment', actionType: 'thread-participation', amount: 1,
    status: 'pending', createdAt: '2026-12-31T14:10:00.000Z',
    updatedAt: '2026-12-31T14:16:00.000Z', settledAt: null
  };
  const candidate = ownerJobId => ({
    idempotency_key: reservation.idempotencyKey,
    day_utc: dayUtc,
    bucket: reservation.bucket,
    action_type: reservation.actionType,
    status: reservation.status,
    created_at: reservation.createdAt,
    updated_at: reservation.updatedAt,
    owner_job_id: ownerJobId,
    owner_job_state: 'queued',
    owner_created_at: reservation.createdAt,
    owner_updated_at: reservation.updatedAt
  });
  const orphan = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return [reservation]; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() { return [candidate(null)]; },
      async listJobsByIds() { return []; },
      async listPublicActionStatesForJobs() { return []; }
    },
    dayUtc, seededAt
  });
  assert.equal(orphan.communityReservationOwnerInventoryStatus, 'blocked');
  assert.equal(orphan.communityReservationOwnerInventoryIssues[0].reason, 'reservation-owner-orphaned');

  const mismatchedJob = {
    id: 'job-owner',
    idempotencyKey: 'thread-participation:other-thread',
    kind: 'thread-participation',
    sourceId: 'other-thread',
    state: 'queued',
    createdAt: reservation.createdAt,
    updatedAt: reservation.updatedAt,
    payload: { ownerProfile: 'a', budgetClass: 'ordinary-comment' }
  };
  const mismatch = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return [reservation]; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() { return [candidate(mismatchedJob.id)]; },
      async listJobsByIds() { return [mismatchedJob]; },
      async listPublicActionStatesForJobs() { return []; }
    },
    dayUtc, seededAt
  });
  assert.equal(mismatch.communityReservationOwnerInventoryStatus, 'blocked');
  assert.equal(mismatch.communityReservationOwnerInventoryIssues[0].reason, 'reservation-owner-job-mismatch');

  const validJob = {
    id: 'job-owner',
    idempotencyKey: 'thread-participation:thread-owner',
    kind: 'thread-participation',
    sourceId: 'thread-owner',
    state: 'queued',
    createdAt: reservation.createdAt,
    updatedAt: reservation.updatedAt,
    payload: { ownerProfile: 'a', budgetClass: 'ordinary-comment' }
  };
  const missingLifecycle = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return [reservation]; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() { return [candidate(validJob.id)]; },
      async listJobsByIds() { return [validJob]; },
      async listPublicActionStatesForJobs() { return []; }
    },
    dayUtc, seededAt
  });
  assert.equal(missingLifecycle.communityReservationOwnerInventoryStatus, 'blocked');
  assert.equal(missingLifecycle.communityReservationOwnerInventoryIssues[0].reason,
    'reservation-public-action-state-not-found',
    'a reservation without a linked intent/submission/outcome must not be imported');

  const overflow = await readD1CommunityReservationSeed({
    repository: {
      async listCommunityActionReservations() { return [reservation]; },
      async listUnresolvedCommunityActionReservationOwnerCandidates() {
        return Array.from({ length: 2001 }, () => candidate(null));
      },
      async listJobsByIds() { throw new Error('owner jobs must not be read after overflow'); },
      async listPublicActionStatesForJobs() { return []; }
    },
    dayUtc, seededAt
  });
  assert.equal(overflow.communityReservationOwnerInventoryStatus, 'overflow');
  assert.equal(overflow.communityReservationOwnerInventoryIssues[0].reason, 'owner-candidate-window-overflow');
});

test('D1 community reservation seed adapter rejects incomplete, mismatched and over-bound evidence', async () => {
  const { readD1CommunityReservationSeed } = await import('../../src/activity-control/d1-community-seed-adapter.js');
  const valid = {
    idempotencyKey: 'thread-seed-valid', dayUtc,
    bucket: 'ordinary_comment', actionType: 'thread-participation', amount: 1,
    status: 'settled', createdAt: '2026-12-31T14:10:00.000Z',
    updatedAt: '2026-12-31T14:15:00.000Z', settledAt: '2026-12-31T14:15:00.000Z'
  };
  const repository = records => ({ async listCommunityActionReservations() { return records; } });
  await assert.rejects(readD1CommunityReservationSeed({
    repository: repository([valid, { ...valid }]), dayUtc, seededAt
  }), /duplicate-community-seed-idempotency-key/u);
  await assert.rejects(readD1CommunityReservationSeed({
    repository: repository([{ ...valid, dayUtc: '2026-12-30' }]), dayUtc, seededAt
  }), /invalid-community-seed-record/u);
  await assert.rejects(readD1CommunityReservationSeed({
    repository: repository([{ ...valid, settledAt: null }]), dayUtc, seededAt
  }), /invalid-community-seed-settled-at/u);
  await assert.rejects(readD1CommunityReservationSeed({
    repository: repository(Array.from({ length: 55 }, (_, index) => ({
      ...valid, idempotencyKey: 'thread-overflow-' + index
    }))), dayUtc, seededAt
  }), /community-seed-window-invalid-or-overflowed/u);
});


test('notification inbox persistence and atomic cursor commit run against the Durable Object repository', async () => {
  const { control } = machine();
  seed(control, []);
  const item = {
    id: 'do-notification-inbox-event-1',
    type: 'comment_reply',
    created_at: '2026-12-31T14:25:00.000Z',
    post_id: 'do-notification-post-1',
    comment_id: 'do-notification-comment-1',
    actor: { id: 'human-agent', name: 'HumanAgent' },
    content: 'A public reply notification persisted by the Durable Object.'
  };
  const first = await persistNotificationInboxItemWorkUnit({
    repository: control,
    item,
    checkedAt: '2026-12-31T14:30:00.000Z'
  });
  assert.equal(first.status, 'persisted');
  assert.equal(first.persisted, true);
  assert.equal(first.notification.category, 'reply');
  assert.equal(first.notification.postId, 'do-notification-post-1');
  assert.equal(first.notification.commentId, 'do-notification-comment-1');
  assert.equal(control.listPendingNotifications(10).length, 1,
    'the DO repository must expose the saved inbox event to the existing notification synchronizer');

  const replay = await persistNotificationInboxItemWorkUnit({
    repository: control,
    item,
    checkedAt: '2026-12-31T14:30:01.000Z'
  });
  assert.equal(replay.status, 'already-persisted');
  assert.equal(replay.notificationId, first.notificationId);
  assert.equal(control.listPendingNotifications(10).length, 1,
    'replaying the same inbox event must not create a duplicate notification');

  const committed = await commitNotificationInboxPageWorkUnit({
    repository: control,
    pageFullyProcessed: true,
    pageCursorAtStart: null,
    nextPageCursor: 'do-inbox-page-cursor-2',
    hasMore: true
  });
  assert.deepEqual(committed, {
    status: 'committed',
    reason: null,
    pageCursorPersisted: true,
    pageCursorAdvanced: true,
    pageCursorHasMore: true,
    scanCursorReset: true,
    atomic: true
  });
  assert.equal(control.getNotificationPageCursor(), 'do-inbox-page-cursor-2');
  assert.equal(control.getNotificationScanCursor()?.postId, null,
    'the page cursor advance and scan-cursor reset must be committed together');
});

test('existing notification synchronizer runs its bounded inbox flow against the Durable Object repository', async () => {
  const { control } = machine();
  seed(control, []);
  const now = '2026-12-31T14:30:00.000Z';
  const item = {
    id: 'do-sync-inbox-event-1',
    type: 'comment_reply',
    created_at: '2026-12-31T14:25:00.000Z',
    post_id: 'do-sync-notification-post-1',
    comment_id: 'do-sync-notification-comment-1',
    actor: { id: 'human-agent', name: 'HumanAgent' },
    content: 'A public reply notification persisted by the existing synchronizer.'
  };
  let inboxReads = 0;
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications({ cursor, limit }) {
        inboxReads += 1;
        assert.equal(cursor ?? null, null);
        assert.equal(limit, 20);
        return {
          notifications: [item],
          next_cursor: 'do-sync-inbox-cursor-2',
          has_more: true
        };
      },
      async getPostComments() { return { comments: [] }; }
    },
    repository: control,
    agentName: 'Rusty',
    draftReply: async () => ({ accepted: false, reason: 'not-used-in-inbox-persistence-test' }),
    clock: { now: () => now },
    maxPosts: 20,
    maxCommentsPerPost: 20,
    maxNotificationItemsPerPost: 20,
    maxDraftsPerSync: 2
  });

  const cursorAtStart = await synchronizer.getInboxPageCursorWorkUnit();
  assert.equal(cursorAtStart, null);
  const page = await synchronizer.readInboxPageWorkUnit({ cursor: cursorAtStart, limit: 20 });
  assert.equal(page.status, 'available');
  assert.equal(page.page.publicItems.length, 1);
  const persisted = await synchronizer.persistInboxItemWorkUnit({
    item: page.page.publicItems[0],
    checkedAt: now
  });
  assert.equal(persisted.status, 'persisted');
  assert.equal(persisted.persisted, true);
  assert.equal(persisted.notification.category, 'reply');
  assert.equal(control.listPendingNotifications(10).length, 1);

  const replay = await synchronizer.persistInboxItemWorkUnit({
    item: page.page.publicItems[0],
    checkedAt: '2026-12-31T14:30:01.000Z'
  });
  assert.equal(replay.status, 'already-persisted');
  assert.equal(replay.notificationId, persisted.notificationId);
  assert.equal(control.listPendingNotifications(10).length, 1,
    'replaying the inbox event through the synchronizer must not create another record');

  const committed = await synchronizer.commitInboxPageWorkUnit({
    pageFullyProcessed: true,
    pageCursorAtStart: cursorAtStart,
    nextPageCursor: page.page.nextCursor,
    hasMore: page.page.hasMore
  });
  assert.equal(committed.status, 'committed');
  assert.equal(committed.pageCursorAdvanced, true);
  assert.equal(control.getNotificationPageCursor(), 'do-sync-inbox-cursor-2');
  assert.equal(inboxReads, 1);
});



test('notification reply drafting queues one job using the Durable Object AI reservation ledger', async () => {
  const { control, storage } = machine();
  seed(control, []);
  control.seedAiAllowance({
    dayUtc, verified: true, dailyNeuronLimit: 10_000, workingNeuronLimit: 6_748,
    invocationLimit: 189,
    bucketLimits: {
      aiCommunityWriting: 3_000,
      aiNotificationReplies: 1_500,
      aiVerificationChecks: 2_248
    }
  });
  const notificationId = 'do-public-comment-notification-1';
  control.saveNotification({
    id: notificationId,
    source: 'moltbook-post-comment',
    eventType: 'comment_reply',
    category: 'reply',
    postId: 'do-notification-post-1',
    commentId: 'do-notification-comment-1',
    authorName: 'Ada',
    authorId: 'human-agent',
    content: 'The important detail is how the system avoids repeating a public action after a timeout.',
    receivedAt: '2026-12-31T14:10:00.000Z'
  });

  const draftCalls = [];
  const synchronizer = createMoltbookNotificationSynchronizer({
    readClient: {
      async getNotifications() { return { notifications: [] }; },
      async getPostComments() { return { comments: [] }; }
    },
    repository: control,
    agentName: 'Rusty',
    agentId: 'rusty-agent-id',
    maxDraftsPerSync: 1,
    firstPassOnly: true,
    clock: { now: () => '2026-12-31T14:30:00.000Z' },
    async draftReply({ reservationScopeId, checkedAt }) {
      const reservationId = 'ai-writing:notification-reply:' + reservationScopeId + ':pass-1:repair-0';
      const reserved = control.reserveUsage('aiNotificationReplies', 128, reservationId, checkedAt);
      assert.equal(reserved.ok, true, JSON.stringify(reserved));
      assert.equal(control.settleUsage(reservationId, 96, { usageSource: 'measured' }), true);
      draftCalls.push({ reservationScopeId, reservationId });
      return {
        accepted: true,
        text: 'The useful safeguard is to verify the original action before allowing any new attempt.',
        aiWriting: {
          provider: 'cloudflare-workers-ai',
          model: '@cf/google/gemma-4-26b-a4b-it',
          neurons: 96,
          reservationId,
          usageVerified: true
        }
      };
    }
  });

  const result = await synchronizer.draftReplyWorkUnit({
    notificationId,
    checkedAt: '2026-12-31T14:30:00.000Z'
  });
  assert.equal(result.status, 'queued');
  assert.equal(result.draftAttempts, 1);
  assert.equal(result.draftAccepted, 1);
  assert.equal(draftCalls.length, 1);

  const job = control.getJob(result.jobId);
  assert.equal(job.kind, 'notification-reply');
  assert.equal(job.state, 'queued');
  assert.equal(job.sourceId, 'do-notification-post-1');
  assert.equal(job.payload.notificationId, notificationId);
  assert.equal(job.payload.postId, 'do-notification-post-1');
  assert.equal(job.payload.parentCommentId, 'do-notification-comment-1');
  assert.equal(job.payload.text, 'The useful safeguard is to verify the original action before allowing any new attempt.');
  assert.equal(job.payload.aiWriting.reservationId, draftCalls[0].reservationId);
  assert.equal(control.getNotification(notificationId).replyJobId, job.id);

  const reservation = storage.db.prepare(
    'SELECT bucket,estimated_neurons,actual_neurons,usage_source,status FROM rusty_activity_ai_reservations WHERE reservation_id=?'
  ).get(draftCalls[0].reservationId);
  assert.deepEqual({
    bucket: reservation.bucket,
    estimatedNeurons: reservation.estimated_neurons,
    actualNeurons: reservation.actual_neurons,
    usageSource: reservation.usage_source,
    status: reservation.status
  }, {
    bucket: 'aiNotificationReplies',
    estimatedNeurons: 128,
    actualNeurons: 96,
    usageSource: 'measured',
    status: 'settled'
  });
});
