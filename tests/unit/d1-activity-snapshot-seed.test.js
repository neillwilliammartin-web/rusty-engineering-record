import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { RustyActivityControlStateMachine } from '../../src/activity-control/state-machine.js';
import { createD1ActivitySnapshotImportStore } from '../../src/activity-control/d1-activity-snapshot-import.js';
import { importVerifiedD1ActivitySeedIntoFixtureStateMachine } from '../../src/activity-control/d1-activity-control-seed-import.js';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import {
  buildD1ActivitySeedFromVerifiedSnapshot,
  buildD1CommunitySeedFromVerifiedSnapshot
} from '../../src/activity-control/d1-activity-snapshot-seed.js';

const dayUtc = '2027-01-01';
const snapshotAt = '2027-01-01T12:00:00.000Z';
const seededAt = '2027-01-01T12:03:00.000Z';
const reservationKey = 'follow-agent:agent-1:community:2027-01-01:first-attempt';
const jobId = 'follow-job-1';
const jobKey = 'follow-agent:agent-1';
const preparedAt = '2027-01-01T11:54:00.000Z';
const startedAt = '2027-01-01T11:55:00.000Z';
const receiptSavedAt = '2027-01-01T11:56:00.000Z';
const completedAt = '2027-01-01T11:57:00.000Z';

function runtimeRecord(record_type, record_id, payload, metadata = {}) {
  return {
    record_type, record_id, idempotency_key: null, parent_id: null,
    attempt_number: null, state: 'active', day_utc: dayUtc,
    created_at: preparedAt, updated_at: completedAt,
    payload_json: JSON.stringify(payload),
    ...metadata
  };
}

function durableObjectFixtureStorage() {
  const db = new DatabaseSync(':memory:');
  return {
    fixtureOnly: true,
    db,
    sql: {
      exec(statement, ...bindings) {
        const prepared = db.prepare(statement);
        if (/^(SELECT|PRAGMA|WITH)\b/iu.test(statement.trim())) {
          return prepared.all(...bindings);
        }
        prepared.run(...bindings);
        return [];
      }
    },
    transactionSync(callback) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = callback();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        try { db.exec('ROLLBACK'); } catch {}
        throw error;
      }
    }
  };
}

function reservationOwnerRows({ pending = false } = {}) {
  const jobState = pending ? 'running' : 'completed';
  const jobUpdatedAt = pending ? preparedAt : completedAt;
  const intent = {
    id: jobId, idempotencyKey: jobKey, kind: 'follow-agent',
    sourceId: 'agent-1', workProfile: 'a', state: 'intent-saved',
    createdAt: preparedAt
  };
  const history = [{
    actionId: jobId, idempotencyKey: jobKey, kind: 'follow-agent',
    transportOutcome: 'accepted', resolution: { state: 'visible' },
    recordedAt: completedAt, sequence: 1
  }];
  const submission = pending ? {
    actionId: jobId, jobId, idempotencyKey: jobKey,
    state: 'prepared', preparedAt, startedAt: null, receipt: null,
    receiptSavedAt: null, resolutionState: null, completedAt: null
  } : {
    actionId: jobId, jobId, idempotencyKey: jobKey,
    state: 'readback-saved', preparedAt, startedAt,
    receipt: { transportOutcome: 'accepted' }, receiptSavedAt,
    resolutionState: 'visible', completedAt
  };
  const rows = [
    runtimeRecord('job', jobId, {
      id: jobId, idempotencyKey: jobKey, kind: 'follow-agent',
      sourceId: 'agent-1', state: jobState,
      createdAt: preparedAt, updatedAt: jobUpdatedAt,
      payload: {
        communityReservationKey: reservationKey,
        ownerProfile: 'a',
        budgetClass: 'follow-action'
      }
    }, { state: jobState, updated_at: jobUpdatedAt }),
    runtimeRecord('action_intent', jobId, {
      intent, jobId, attemptNumber: 1
    }, { idempotency_key: jobKey, parent_id: jobId, attempt_number: 1 }),
    runtimeRecord('action_submission', jobId, submission, {
      idempotency_key: jobKey, parent_id: jobId,
      state: pending ? 'prepared' : 'readback-saved',
      updated_at: jobUpdatedAt
    })
  ];
  if (!pending) {
    rows.push(runtimeRecord('action_outcome', jobId, {
      actionId: jobId, idempotencyKey: jobKey,
      transportOutcome: 'accepted', resolution: { state: 'visible' },
      publicReadbackEvidence: { available: true, visible: true },
      recordedAt: completedAt, _history: history
    }, { idempotency_key: jobKey, parent_id: jobId }));
  }
  return rows;
}

function settledUsageOwnerRows({ jobId, kind, reservationId, sourceId }) {
  const idempotencyKey = jobId + '-key';
  return [
    runtimeRecord('job', jobId, {
      id: jobId, idempotencyKey, kind, sourceId, state: 'completed',
      createdAt: preparedAt, updatedAt: completedAt,
      payload: { ownerProfile: 'a' }
    }, { state: 'completed', updated_at: completedAt }),
    runtimeRecord('action_intent', jobId, {
      intent: {
        id: jobId, idempotencyKey, kind, sourceId, workProfile: 'a',
        state: 'intent-saved', createdAt: preparedAt
      },
      jobId, attemptNumber: 1
    }, { idempotency_key: idempotencyKey, parent_id: jobId, attempt_number: 1 }),
    runtimeRecord('action_submission', jobId, {
      actionId: jobId, jobId, idempotencyKey,
      state: 'readback-saved', preparedAt, startedAt,
      receipt: { transportOutcome: 'accepted' }, receiptSavedAt,
      usageReservationId: reservationId, resolutionState: 'visible', completedAt
    }, {
      idempotency_key: idempotencyKey, parent_id: jobId,
      state: 'readback-saved', updated_at: completedAt
    }),
    runtimeRecord('action_outcome', jobId, {
      actionId: jobId, idempotencyKey,
      transportOutcome: 'accepted', resolution: { state: 'visible' },
      publicReadbackEvidence: { available: true, visible: true },
      recordedAt: completedAt
    }, { idempotency_key: idempotencyKey, parent_id: jobId, updated_at: completedAt })
  ];
}

async function snapshotFixture({ communityStatus = 'settled' } = {}) {
  const pending = communityStatus === 'pending';
  const runtimeRows = reservationOwnerRows({ pending });
  const snapshot = {
    version: 1,
    dayUtc,
    snapshotAt,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [type, 0])
    )
  };
  for (const name of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    let rows = name === 'runtimeRecords' ? runtimeRows : [];
    if (name === 'researchHistoryGenerations') {
      rows = [
        { kind: 'joined-discussion', generation: 0 },
        { kind: 'joined-conversation', generation: 0 },
        { kind: 'muted-discussion', generation: 0 },
        { kind: 'discussion-candidate', generation: 0 }
      ];
    }
    if (name === 'communityActionReservations') {
      rows = [{
        idempotency_key: reservationKey,
        day_utc: dayUtc,
        bucket: 'follow',
        action_type: 'follow-agent',
        amount: 1,
        status: communityStatus,
        created_at: preparedAt,
        updated_at: pending ? preparedAt : completedAt,
        settled_at: pending ? null : completedAt
      }];
    }
    snapshot[name] = {
      complete: true,
      rowCount: rows.length,
      sourceCount: rows.length,
      pages: [{ cursor: null, nextCursor: null, rowCount: rows.length, rows }]
    };
  }
  for (const row of snapshot.runtimeRecords.pages.flatMap(page => page.rows)) {
    snapshot.recordTypeInventory[row.record_type] += 1;
  }
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

test('reservation seed is derived from the exact verified snapshot generation', async () => {
  const snapshot = await snapshotFixture();
  const result = await buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt });

  assert.equal(result.status, 'verified');
  assert.equal(result.dayUtc, dayUtc);
  assert.equal(result.snapshotAt, snapshotAt);
  assert.equal(result.fingerprint, snapshot.fingerprint);
  assert.equal(result.communitySeed.followCommitted, 1);
  assert.equal(result.communitySeed.joinedCommentCommitted, 0);
  assert.equal(result.communitySeed.pendingCommunityReservations, 0);
  assert.equal(result.communitySeed.uncertainCommunityReservations, 0);
  assert.equal(result.communitySeed.communityReservations.length, 1);
  assert.equal(result.communitySeed.communityReservations[0].idempotencyKey, reservationKey);
  assert.equal(result.communitySeed.publicActionUsageReservationOwnerInventoryStatus, 'complete');
});

test('pending community owner and public-action lifecycle are joined from the same snapshot', async () => {
  const snapshot = await snapshotFixture({ communityStatus: 'pending' });
  const result = await buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt });

  assert.equal(result.fingerprint, snapshot.fingerprint);
  assert.equal(result.communitySeed.pendingCommunityReservations, 1);
  assert.equal(result.communitySeed.communityReservationOwnerInventoryStatus, 'complete');
  assert.equal(result.communitySeed.pendingCommunityReservationOwners.length, 1);
  const owner = result.communitySeed.pendingCommunityReservationOwners[0];
  assert.equal(owner.reservationIdempotencyKey, reservationKey);
  assert.equal(owner.ownerJob.id, jobId);
  assert.equal(owner.ownerJob.idempotencyKey, jobKey);
  assert.equal(owner.ownerJob.state, 'running');
  assert.equal(owner.publicAction.intent.id, jobId);
  assert.equal(owner.publicAction.submission.state, 'prepared');
  assert.equal(result.communitySeed.publicActionUsageReservationOwnerInventoryStatus, 'complete');
});

test('derives daily public comment and reply counts from settled snapshot reservations and readbacks', async () => {
  const snapshot = await snapshotFixture();
  const ordinary = {
    id: 'usage-ordinary-1', bucket: 'ordinaryComments',
    chain_json: '["ordinaryComments","commentReplyAttempts"]',
    estimate: 1, actual: 1, job_id: 'ordinary-comment-1', day_utc: dayUtc,
    status: 'settled', created_at: preparedAt, updated_at: completedAt,
    usage_source: 'measured'
  };
  const reply = {
    id: 'usage-reply-1', bucket: 'notificationReplies',
    chain_json: '["notificationReplies","commentReplyAttempts"]',
    estimate: 1, actual: 1, job_id: 'notification-reply-1', day_utc: dayUtc,
    status: 'settled', created_at: preparedAt, updated_at: completedAt,
    usage_source: 'measured'
  };
  const usageOwnerRows = [
    ...settledUsageOwnerRows({
      jobId: 'ordinary-comment-1', kind: 'ordinary-comment',
      reservationId: ordinary.id, sourceId: 'thread-ordinary-1'
    }),
    ...settledUsageOwnerRows({
      jobId: 'notification-reply-1', kind: 'notification-reply',
      reservationId: reply.id, sourceId: 'notification-1'
    })
  ];
  const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
  runtimeRows.push(...usageOwnerRows);
  snapshot.runtimeRecords.rowCount = runtimeRows.length;
  snapshot.runtimeRecords.sourceCount = runtimeRows.length;
  snapshot.runtimeRecords.pages[0].rowCount = runtimeRows.length;
  for (const row of usageOwnerRows) {
    snapshot.recordTypeInventory[row.record_type] =
      (snapshot.recordTypeInventory[row.record_type] ?? 0) + 1;
  }
  snapshot.usageReservations = {
    complete: true, rowCount: 2, sourceCount: 2,
    pages: [{ cursor: null, nextCursor: null, rowCount: 2, rows: [ordinary, reply] }]
  };
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const result = await buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt });

  assert.deepEqual(result.publicActionUsageCounts, {
    sharedCommitted: 2,
    sharedUsed: 2,
    sharedPending: 0,
    sharedUncertain: 0,
    joinedCommitted: 0,
    joinedUsed: 0,
    joinedPending: 0,
    joinedUncertain: 0,
    committed: 2
  });
});

test('tampered snapshot content cannot be paired with its old fingerprint', async () => {
  const snapshot = await snapshotFixture();
  snapshot.snapshotAt = '2027-01-01T12:01:00.000Z';

  await assert.rejects(
    buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt }),
    /fingerprint-mismatch/u
  );
});

test('seed time must belong to the verified snapshot UTC day', async () => {
  const snapshot = await snapshotFixture();
  await assert.rejects(
    buildD1CommunitySeedFromVerifiedSnapshot({
      snapshot,
      seededAt: '2027-01-02T00:00:00.000Z'
    }),
    /seed-time-invalid/u
  );
});
test('derives heartbeat counts and pacing timestamps from the same verified snapshot', async () => {
  const snapshot = await snapshotFixture();
  const heartbeatId = 'rusty-online-20270101111500000';
  const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
  runtimeRows.push(runtimeRecord('heartbeat_state', 'singleton', {
    lastPublicWriteAt: '2027-01-01T11:58:00.000Z',
    lastPostAttemptAt: '2027-01-01T10:30:00.000Z',
    commentActionsByHeartbeat: { heartbeatId, count: 2 },
    notificationReplyActionsByHeartbeat: { heartbeatId, count: 1 },
    lastCommentLane: {
      dayUtc, lane: 'notification', at: '2027-01-01T11:59:00.000Z'
    }
  }));
  snapshot.runtimeRecords.rowCount = runtimeRows.length;
  snapshot.runtimeRecords.sourceCount = runtimeRows.length;
  snapshot.runtimeRecords.pages[0].rowCount = runtimeRows.length;
  snapshot.recordTypeInventory.heartbeat_state = 1;
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const result = await buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt });

  assert.deepEqual(result.heartbeatCounts, [{ heartbeatId, commentReplyCount: 3 }]);
  assert.equal(result.lastPublicActionAt, '2027-01-01T11:58:00.000Z');
  assert.equal(result.lastPostAttemptAt, '2027-01-01T10:30:00.000Z');
});

test('reconstructs all 48 daily heartbeat slots and rejects a 49th distinct slot', async () => {
  const makeSnapshot = async slotCount => {
    const snapshot = await snapshotFixture();
    const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
    for (let index = 0; index < slotCount; index += 1) {
      const hour = String(Math.floor(index / 2)).padStart(2, '0');
      const minute = index % 2 === 0 ? '00' : '30';
      const heartbeatId = 'rusty-online-20270101' + hour + minute + '00000';
      const actionId = 'heartbeat-slot-action-' + String(index + 1).padStart(2, '0');
      const idempotencyKey = actionId + '-key';
      runtimeRows.push(runtimeRecord('job', actionId, {
        id: actionId,
        idempotencyKey,
        kind: 'ordinary-comment',
        sourceId: 'heartbeat-slot-' + index,
        state: 'running',
        payload: {}
      }, { state: 'running' }));
      runtimeRows.push(runtimeRecord('action_intent', actionId, {
        intent: {
          id: actionId,
          idempotencyKey,
          kind: 'ordinary-comment',
          sourceId: 'heartbeat-slot-' + index,
          workProfile: 'a',
          createdAt: startedAt
        },
        jobId: actionId,
        attemptNumber: 1
      }, { idempotency_key: idempotencyKey, parent_id: actionId, attempt_number: 1 }));
      runtimeRows.push(runtimeRecord('action_submission', actionId, {
        actionId,
        jobId: actionId,
        idempotencyKey,
        state: 'started',
        preparedAt,
        startedAt,
        heartbeatId
      }, {
        idempotency_key: idempotencyKey,
        parent_id: actionId,
        state: 'started'
      }));
    }
    refreshSnapshot(snapshot);
    snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
    return snapshot;
  };

  const completeWindow = await makeSnapshot(48);
  const result = await buildD1CommunitySeedFromVerifiedSnapshot({
    snapshot: completeWindow,
    seededAt
  });
  assert.equal(result.heartbeatCountInventoryStatus, 'complete');
  assert.equal(result.heartbeatCounts.length, 48);
  assert.deepEqual(result.heartbeatCounts.map(entry => entry.commentReplyCount),
    Array(48).fill(1));

  const overflowWindow = await makeSnapshot(49);
  await assert.rejects(
    buildD1CommunitySeedFromVerifiedSnapshot({ snapshot: overflowWindow, seededAt }),
    /heartbeat-comment-count-window-overflow/u
  );
});

test('uses durable started submission markers when heartbeat summary is absent', async () => {
  const snapshot = await snapshotFixture();
  const result = await buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt });

  assert.deepEqual(result.heartbeatCounts, []);
  assert.equal(result.lastPublicActionAt, startedAt);
  assert.equal(result.lastPostAttemptAt, null);
});

test('rejects invalid heartbeat cap evidence and submissions later than seed time', async () => {
  const invalidCount = await snapshotFixture();
  const runtimeRows = invalidCount.runtimeRecords.pages[0].rows;
  runtimeRows.push(runtimeRecord('heartbeat_state', 'singleton', {
    commentActionsByHeartbeat: {
      heartbeatId: 'rusty-online-20270101111500000', count: 4
    },
    notificationReplyActionsByHeartbeat: null,
    lastCommentLane: {
      dayUtc, lane: 'discussion', at: '2027-01-01T11:59:00.000Z'
    }
  }));
  invalidCount.runtimeRecords.rowCount = runtimeRows.length;
  invalidCount.runtimeRecords.sourceCount = runtimeRows.length;
  invalidCount.runtimeRecords.pages[0].rowCount = runtimeRows.length;
  invalidCount.recordTypeInventory.heartbeat_state = 1;
  invalidCount.fingerprint = await fingerprintD1ActivitySnapshot(invalidCount);
  await assert.rejects(
    buildD1CommunitySeedFromVerifiedSnapshot({ snapshot: invalidCount, seededAt }),
    /heartbeat-state-discussion-count-invalid/u
  );

  const futureSubmission = await snapshotFixture();
  const submission = futureSubmission.runtimeRecords.pages[0].rows
    .find(row => row.record_type === 'action_submission');
  const payload = JSON.parse(submission.payload_json);
  payload.startedAt = '2027-01-01T12:04:00.000Z';
  submission.payload_json = JSON.stringify(payload);
  futureSubmission.fingerprint = await fingerprintD1ActivitySnapshot(futureSubmission);
  await assert.rejects(
    buildD1CommunitySeedFromVerifiedSnapshot({ snapshot: futureSubmission, seededAt }),
    /action-submission-start-time-invalid/u
  );
});

function refreshSnapshot(snapshot) {
  const runtimeRows = snapshot.runtimeRecords.pages.flatMap(page => page.rows);
  snapshot.runtimeRecords.rowCount = runtimeRows.length;
  snapshot.runtimeRecords.sourceCount = runtimeRows.length;
  snapshot.runtimeRecords.pages[0].rowCount = runtimeRows.length;
  snapshot.recordTypeInventory = Object.fromEntries(
    D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [
      type, runtimeRows.filter(row => row.record_type === type).length
    ])
  );
}

function verifiedPublicPostCountReadback(count = 2) {
  return {
    status: 'verified',
    source: 'moltbook-public-profile-feed',
    profileUrl: 'https://www.moltbook.com/u/rustybollocks',
    dayUtc,
    profileListed: true,
    renderedListed: true,
    complete: true,
    paginationComplete: true,
    profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
    observedAt: '2027-01-01T12:02:00.000Z',
    count,
    posts: Array.from({ length: count }, (_, index) => ({
      id: 'moltbook-post-' + (index + 1),
      createdAt: '2027-01-01T10:' + String(index).padStart(2, '0') + ':00.000Z'
    }))
  };
}

test('stages one verified snapshot generation, builds its seed and receives an exact fixture DO acknowledgement', async () => {
  const snapshot = await snapshotFixture();
  const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
  runtimeRows.push(runtimeRecord('heartbeat_state', 'singleton', {
    postCountReadbackStatusByUtcDate: { [dayUtc]: 'available' },
    postCountByUtcDate: { [dayUtc]: 2 }
  }));
  refreshSnapshot(snapshot);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const d1StagingStorage = durableObjectFixtureStorage();
  const staging = createD1ActivitySnapshotImportStore(d1StagingStorage);
  const begun = await staging.begin(snapshot);
  assert.equal(begun.status, 'staging');
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    for (let pageIndex = 0; pageIndex < snapshot[section].pages.length; pageIndex += 1) {
      await staging.appendPage({
        dayUtc,
        fingerprint: snapshot.fingerprint,
        section,
        pageIndex,
        page: snapshot[section].pages[pageIndex]
      });
    }
  }
  const finalized = await staging.finalize({
    dayUtc,
    fingerprint: snapshot.fingerprint,
    completedAt: seededAt
  });
  assert.equal(finalized.status, 'complete');

  const staged = await staging.readComplete(dayUtc);
  assert.equal(staged.verification.fingerprint, snapshot.fingerprint);
  const seed = await buildD1ActivitySeedFromVerifiedSnapshot({
    snapshot: staged.snapshot,
    seededAt,
    publicPostCountReadback: verifiedPublicPostCountReadback(2)
  });
  assert.equal(seed.sourceReady, true);
  assert.equal(seed.seedArguments.fingerprint, staged.verification.fingerprint);

  const grant = {
    grantId: 'fixture-account-wide-budget-grant',
    expiresAt: '2027-01-02T00:00:00.000Z'
  };
  const doStorage = durableObjectFixtureStorage();
  const createMachine = storage => new RustyActivityControlStateMachine(storage, {
    verifyBudgetGrant: candidate => candidate?.grantId === grant.grantId &&
      candidate?.expiresAt === grant.expiresAt
  });
  const reviewedManifestInventory = {
    status: 'verified',
    fingerprint: seed.fingerprint,
    explicitEmpty: true,
    manifests: []
  };
  const imported = importVerifiedD1ActivitySeedIntoFixtureStateMachine({
    seed,
    stateMachine: createMachine(doStorage),
    reviewedManifestInventory,
    budgetGrant: grant
  });

  assert.equal(imported.status, 'acknowledged');
  assert.equal(imported.fixtureOnly, true);
  assert.equal(imported.fingerprint, snapshot.fingerprint);
  assert.equal(imported.acknowledgement.snapshotImport.fingerprint, snapshot.fingerprint);
  assert.deepEqual(imported.acknowledgement.snapshotImport.sectionCounts, staged.verification.counts);

  const restarted = createMachine(doStorage);
  const durableAcknowledgement = restarted.getSeedAcknowledgement(dayUtc);
  assert.equal(durableAcknowledgement.fingerprint, staged.verification.fingerprint);
  assert.deepEqual(durableAcknowledgement.dailyCounts, seed.seedArguments.dailyCounts);
});

test('composes the full D1-owned seed counts from one snapshot generation', async () => {
  const snapshot = await snapshotFixture();
  const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
  runtimeRows.push(runtimeRecord('heartbeat_state', 'singleton', {
    postCountReadbackStatusByUtcDate: { [dayUtc]: 'available' },
    postCountByUtcDate: { [dayUtc]: 2 }
  }));
  const usageRows = [
    { id: 'usage-settled', bucket: 'commentReplyAttempts', job_id: jobId, day_utc: dayUtc,
      status: 'settled', estimate: 2, actual: 2,
      chain_json: JSON.stringify(['commentReplyAttempts']),
      created_at: preparedAt, updated_at: completedAt },
    { id: 'usage-pending', bucket: 'commentReplyAttempts', job_id: jobId, day_utc: dayUtc,
      status: 'pending', estimate: 3, actual: null,
      chain_json: JSON.stringify(['commentReplyAttempts']),
      created_at: preparedAt, updated_at: completedAt },
    { id: 'usage-unknown', bucket: 'commentReplyAttempts', job_id: jobId, day_utc: dayUtc,
      status: 'unknown', estimate: 4, actual: null,
      chain_json: JSON.stringify(['commentReplyAttempts']),
      created_at: preparedAt, updated_at: completedAt },
    { id: 'usage-released', bucket: 'commentReplyAttempts', job_id: jobId, day_utc: dayUtc,
      status: 'released', estimate: 9, actual: null,
      chain_json: JSON.stringify(['commentReplyAttempts']),
      created_at: preparedAt, updated_at: completedAt }
  ];
  snapshot.usageReservations.pages[0].rows.push(...usageRows);
  snapshot.usageReservations.rowCount = usageRows.length;
  snapshot.usageReservations.sourceCount = usageRows.length;
  snapshot.usageReservations.pages[0].rowCount = usageRows.length;
  refreshSnapshot(snapshot);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const result = await buildD1ActivitySeedFromVerifiedSnapshot({
    snapshot, seededAt, publicPostCountReadback: verifiedPublicPostCountReadback(2)
  });

  assert.equal(result.fingerprint, snapshot.fingerprint);
  assert.equal(result.publicActionUsageCounts.sharedCommitted, 9);
  assert.equal(result.publicActionUsageCounts.sharedUsed, 2);
  assert.equal(result.publicActionUsageCounts.sharedPending, 3);
  assert.equal(result.publicActionUsageCounts.sharedUncertain, 4);
  assert.equal(result.dailyCounts.verified, true);
  assert.equal(result.dailyCounts.postCountReadbackVerified, true);
  assert.equal(result.dailyCounts.postsCommitted, 2);
  assert.equal(result.dailyCounts.commentReplyCommitted, 9);
  assert.equal(result.dailyCounts.joinedCommentCommitted, 0);
  assert.equal(result.dailyCounts.followCommitted, 1);
  assert.equal(result.publicActionInventory.pending, 0);
  assert.equal(result.publicActionInventory.unknown, 0);
  assert.equal(result.seedArguments.fingerprint, snapshot.fingerprint);
  assert.deepEqual(result.seedArguments.manifests, []);
  assert.equal(result.sourceReady, false);
  assert.equal(result.publicActionUsageCounts.sharedPending, 3);
  assert.equal(result.publicActionUsageCounts.sharedUncertain, 4);
  assert.equal(result.seedArguments.publicActionUsageReservationOwnerInventoryStatus, 'blocked');
  assert.equal(result.seedArguments.publicActionUsageReservationOwnerInventoryIssues[0].reason,
    'shared-comment-reply-reservation-unresolved');
  assert.deepEqual(result.requiredExternalInputs, [
    'reviewed-activity-manifest-batch-or-explicit-empty-inventory',
    'independent-account-wide-durable-object-budget-grant'
  ]);
});

test('rejects incomplete or inconsistent public-profile post readback and a stale snapshot', async () => {
  const snapshot = await snapshotFixture();
  const incomplete = verifiedPublicPostCountReadback(2);
  incomplete.paginationComplete = false;
  await assert.rejects(
    buildD1ActivitySeedFromVerifiedSnapshot({
      snapshot, seededAt, publicPostCountReadback: incomplete
    }),
    /public-post-count-readback-incomplete/u
  );

  const duplicate = verifiedPublicPostCountReadback(2);
  duplicate.posts[1].id = duplicate.posts[0].id;
  await assert.rejects(
    buildD1ActivitySeedFromVerifiedSnapshot({
      snapshot, seededAt, publicPostCountReadback: duplicate
    }),
    /public-post-count-readback-post-invalid/u
  );

  const mismatched = verifiedPublicPostCountReadback(2);
  mismatched.count = 1;
  await assert.rejects(
    buildD1ActivitySeedFromVerifiedSnapshot({
      snapshot, seededAt, publicPostCountReadback: mismatched
    }),
    /public-post-count-readback-count-mismatch/u
  );

  const staleSnapshot = await snapshotFixture();
  staleSnapshot.snapshotAt = '2027-01-01T10:00:00.000Z';
  staleSnapshot.fingerprint = await fingerprintD1ActivitySnapshot(staleSnapshot);
  const stale = verifiedPublicPostCountReadback(2);
  stale.observedAt = '2027-01-01T10:01:00.000Z';
  stale.posts = stale.posts.map((post, index) => ({
    ...post,
    createdAt: '2027-01-01T09:' + String(index).padStart(2, '0') + ':00.000Z'
  }));
  await assert.rejects(
    buildD1ActivitySeedFromVerifiedSnapshot({
      snapshot: staleSnapshot, seededAt, publicPostCountReadback: stale
    }),
    /d1-activity-snapshot-stale/u
  );
});

test('legacy completed thread with positive public readback is resolved without a submission row', async () => {
  const snapshot = await snapshotFixture();
  const legacyId = 'legacy-visible-thread';
  const legacyKey = 'legacy-visible-thread-key';
  const legacySource = 'legacy-thread-source';
  const rows = [
    runtimeRecord('job', legacyId, {
      id: legacyId, kind: 'thread-participation', idempotencyKey: legacyKey,
      sourceId: legacySource, state: 'completed', payload: {}
    }, { state: 'completed' }),
    runtimeRecord('action_intent', legacyId, {
      intent: {
        id: legacyId, idempotencyKey: legacyKey, kind: 'thread-participation',
        sourceId: legacySource, workProfile: 'a'
      },
      jobId: legacyId, attemptNumber: 1
    }, { idempotency_key: legacyKey, parent_id: legacyId, attempt_number: 1 }),
    runtimeRecord('action_outcome', legacyId, {
      actionId: legacyId, idempotencyKey: legacyKey,
      resolution: { state: 'visible' },
      publicReadbackEvidence: { available: true, visible: true },
      recordedAt: completedAt
    }, { idempotency_key: legacyKey, parent_id: legacyId })
  ];
  snapshot.runtimeRecords.pages[0].rows.push(...rows);
  refreshSnapshot(snapshot);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const result = await buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt });

  assert.deepEqual(result.publicActionInventory, { pending: 0, unknown: 0 });
});

test('does not mark D1 seed source ready when post readback is unavailable', async () => {
  const snapshot = await snapshotFixture();
  const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
  runtimeRows.push(runtimeRecord('heartbeat_state', 'singleton', {
    postCountReadbackStatusByUtcDate: { [dayUtc]: 'unavailable' },
    postCountByUtcDate: {}
  }));
  refreshSnapshot(snapshot);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const result = await buildD1ActivitySeedFromVerifiedSnapshot({ snapshot, seededAt });

  assert.equal(result.dailyCounts.postCountReadbackVerified, false);
  assert.equal(result.dailyCounts.postsCommitted, 0);
  assert.equal(result.sourceReady, false);
});

test('counts a started public submission as unknown and blocks seed readiness', async () => {
  const snapshot = await snapshotFixture();
  const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
  const submission = runtimeRows.find(row => row.record_type === 'action_submission');
  const payload = JSON.parse(submission.payload_json);
  payload.state = 'started';
  payload.startedAt = startedAt;
  submission.payload_json = JSON.stringify(payload);
  submission.state = 'started';
  runtimeRows.push(runtimeRecord('heartbeat_state', 'singleton', {
    postCountReadbackStatusByUtcDate: { [dayUtc]: 'available' },
    postCountByUtcDate: { [dayUtc]: 1 }
  }));
  refreshSnapshot(snapshot);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const result = await buildD1ActivitySeedFromVerifiedSnapshot({
    snapshot, seededAt, publicPostCountReadback: verifiedPublicPostCountReadback(2)
  });

  assert.equal(result.publicActionInventory.pending, 0);
  assert.equal(result.publicActionInventory.unknown, 1);
  assert.equal(result.seedArguments.unknownPublicActions, 1);
  assert.equal(result.sourceReady, false);
});

test('marks the D1 source ready only when every D1-owned counter and action is resolved', async () => {
  const snapshot = await snapshotFixture();
  const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
  runtimeRows.push(runtimeRecord('heartbeat_state', 'singleton', {
    postCountReadbackStatusByUtcDate: { [dayUtc]: 'available' },
    postCountByUtcDate: { [dayUtc]: 2 }
  }));
  refreshSnapshot(snapshot);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const result = await buildD1ActivitySeedFromVerifiedSnapshot({
    snapshot, seededAt, publicPostCountReadback: verifiedPublicPostCountReadback(2)
  });

  assert.equal(result.sourceReady, true);
  assert.equal(result.dailyCounts.commentReplyCommitted, 0);
  assert.equal(result.dailyCounts.joinedCommentCommitted, 0);
  assert.equal(result.dailyCounts.postsCommitted, 2);
  assert.equal(result.seedArguments.pendingPublicActions, 0);
  assert.equal(result.seedArguments.unknownPublicActions, 0);
  assert.equal(result.seedArguments.snapshotImport.fingerprint, snapshot.fingerprint);
  assert.equal(result.seedArguments.snapshotImport.snapshotAt, snapshot.snapshotAt);
  assert.deepEqual(result.seedArguments.snapshotImport.sectionCounts, result.snapshotCounts);
  assert.equal(
    result.seedArguments.snapshotImport.sourceRowCount,
    Object.values(result.snapshotCounts).reduce((sum, count) => sum + count, 0)
  );
  assert.deepEqual(
    result.seedArguments.snapshotImport.publicPostCountReadback,
    result.publicPostCountReadback
  );
  assert.deepEqual(
    result.seedArguments.snapshotImport.d1SubmittedPostAttempts,
    result.d1SubmittedPostAttempts
  );
});

test('counts a durable started post marker as a lower bound when the public readback is not visible', async () => {
  const snapshot = await snapshotFixture();
  const postId = 'post-attempt-1';
  const postKey = 'post:slot-1';
  const postSourceId = 'slot-1';
  const rows = [
    runtimeRecord('job', postId, {
      id: postId, idempotencyKey: postKey, kind: 'post', sourceId: postSourceId,
      state: 'completed', createdAt: preparedAt, updatedAt: completedAt,
      payload: { ownerProfile: 'a' }
    }, { state: 'completed', updated_at: completedAt }),
    runtimeRecord('action_intent', postId, {
      intent: {
        id: postId, idempotencyKey: postKey, kind: 'post', sourceId: postSourceId,
        workProfile: 'a', title: 'A proper title.', text: 'A proper public post.',
        postId: 'unused-before-post', state: 'intent-saved', createdAt: preparedAt
      },
      jobId: postId, attemptNumber: 1
    }, { idempotency_key: postKey, parent_id: postId, attempt_number: 1 }),
    runtimeRecord('action_submission', postId, {
      actionId: postId, jobId: postId, idempotencyKey: postKey,
      state: 'readback-saved', preparedAt, startedAt,
      receipt: { transportOutcome: 'accepted' }, receiptSavedAt,
      resolutionState: 'not-visible', completedAt
    }, {
      idempotency_key: postKey, parent_id: postId,
      state: 'readback-saved', updated_at: completedAt
    }),
    runtimeRecord('action_outcome', postId, {
      actionId: postId, idempotencyKey: postKey,
      transportOutcome: 'accepted', publicReadback: 'not-visible',
      publicReadbackEvidence: { available: true, visible: false },
      resolution: { state: 'not-visible', retryable: false },
      recordedAt: completedAt
    }, { idempotency_key: postKey, parent_id: postId, updated_at: completedAt })
  ];
  const runtimeRows = snapshot.runtimeRecords.pages[0].rows;
  runtimeRows.push(...rows, runtimeRecord('heartbeat_state', 'singleton', {
    postCountReadbackStatusByUtcDate: { [dayUtc]: 'available' },
    postCountByUtcDate: { [dayUtc]: 0 }
  }));
  refreshSnapshot(snapshot);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const result = await buildD1ActivitySeedFromVerifiedSnapshot({
    snapshot, seededAt, publicPostCountReadback: verifiedPublicPostCountReadback(0)
  });

  assert.equal(result.dailyCounts.postsCommitted, 1);
  assert.deepEqual(result.d1SubmittedPostAttempts, {
    status: 'available',
    count: 1,
    persistedCount: 0,
    submissionMarkerCount: 1,
    source: 'd1-started-public-submission-markers'
  });
  assert.equal(result.lastPostAttemptAt, startedAt);
  assert.equal(result.sourceReady, true);
});

test('requires the public profile readback to be observed after the verified D1 snapshot', async () => {
  const snapshot = await snapshotFixture();
  const staleReadback = {
    ...verifiedPublicPostCountReadback(2),
    observedAt: '2027-01-01T11:59:00.000Z'
  };

  await assert.rejects(
    buildD1ActivitySeedFromVerifiedSnapshot({
      snapshot, seededAt, publicPostCountReadback: staleReadback
    }),
    /public-post-count-readback-time-invalid/u
  );
});

test('blocks an old D1 snapshot even when its fingerprint and rows are internally consistent', async () => {
  const snapshot = await snapshotFixture();
  snapshot.snapshotAt = '2027-01-01T10:00:00.000Z';
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  await assert.rejects(
    buildD1ActivitySeedFromVerifiedSnapshot({
      snapshot, seededAt, publicPostCountReadback: verifiedPublicPostCountReadback(2)
    }),
    /d1-activity-snapshot-stale/u
  );
});
test('verified D1 seed arguments atomically acknowledge the same snapshot fingerprint in the DO fixture', async () => {
  const snapshot = await snapshotFixture();
  const built = await buildD1ActivitySeedFromVerifiedSnapshot({
    snapshot, seededAt, publicPostCountReadback: verifiedPublicPostCountReadback(2)
  });
  assert.equal(built.sourceReady, true);
  assert.ok(built.seedArguments.snapshotImport);

  const storage = durableObjectFixtureStorage();
  const budgetGrant = {
    grantId: 'offline-fixture-account-wide-budget',
    expiresAt: '2027-01-02T00:00:00.000Z'
  };
  const seedArguments = { ...built.seedArguments, budgetGrant };
  const control = new RustyActivityControlStateMachine(storage, {
    verifyBudgetGrant: () => true
  });

  const seeded = control.seedDay(seedArguments);
  assert.deepEqual(seeded, {
    status: 'seeded',
    dayUtc,
    actionCount: 0,
    snapshotImportAcknowledged: true
  });
  assert.equal(control.getDayStatus().seedFingerprint, snapshot.fingerprint);
  assert.equal(control.getDayStatus().postsCommitted, built.dailyCounts.postsCommitted);

  const expectedAck = {
    status: 'acknowledged',
    dayUtc,
    snapshotAt: snapshot.snapshotAt,
    fingerprint: snapshot.fingerprint,
    sectionCounts: built.snapshotCounts,
    sourceRowCount: Object.values(built.snapshotCounts).reduce((sum, count) => sum + count, 0),
    publicPostCountReadback: built.publicPostCountReadback,
    d1SubmittedPostAttempts: built.d1SubmittedPostAttempts,
    acknowledgedAt: seededAt
  };
  assert.deepEqual(control.getSnapshotImportAcknowledgement(), expectedAck);

  const restarted = new RustyActivityControlStateMachine(storage, {
    verifyBudgetGrant: () => true
  });
  assert.deepEqual(restarted.getSnapshotImportAcknowledgement(), expectedAck);
  const replay = restarted.seedDay(seedArguments);
  assert.equal(replay.status, 'already-seeded');
  assert.equal(replay.snapshotImportAcknowledged, true);
  assert.equal(restarted.getDayStatus().seedFingerprint, snapshot.fingerprint);
});

