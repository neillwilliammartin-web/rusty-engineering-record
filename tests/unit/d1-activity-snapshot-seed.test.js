import test from 'node:test';
import assert from 'node:assert/strict';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import {
  buildD1CommunitySeedFromVerifiedSnapshot
} from '../../src/activity-control/d1-activity-snapshot-seed.js';

const dayUtc = '2027-01-01';
const snapshotAt = '2027-01-01T12:00:00.000Z';
const seededAt = '2027-01-01T12:03:00.000Z';
const reservationKey = 'follow-agent:agent-1:community:2027-01-01:first-attempt';
const jobId = 'follow-job-1';
const jobKey = 'follow-job-key';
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

function reservationOwnerRows() {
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
  return [
    runtimeRecord('job', jobId, {
      id: jobId, idempotencyKey: jobKey, kind: 'follow-agent',
      sourceId: 'agent-1', state: 'completed',
      payload: { communityReservationKey: reservationKey, ownerProfile: 'a' }
    }, { state: 'completed' }),
    runtimeRecord('action_intent', jobId, {
      intent, jobId, attemptNumber: 1
    }, { idempotency_key: jobKey, parent_id: jobId, attempt_number: 1 }),
    runtimeRecord('action_submission', jobId, {
      actionId: jobId, jobId, idempotencyKey: jobKey,
      state: 'readback-saved', preparedAt, startedAt,
      receipt: { transportOutcome: 'accepted' }, receiptSavedAt,
      resolutionState: 'visible', completedAt
    }, { idempotency_key: jobKey, parent_id: jobId, state: 'readback-saved' }),
    runtimeRecord('action_outcome', jobId, {
      actionId: jobId, idempotencyKey: jobKey,
      transportOutcome: 'accepted', resolution: { state: 'visible' },
      recordedAt: completedAt, _history: history
    }, { idempotency_key: jobKey, parent_id: jobId })
  ];
}

async function snapshotFixture() {
  const reservationKey = 'follow-agent:agent-1:community:2027-01-01:first-attempt';
  const runtimeRows = reservationOwnerRows();
  const snapshot = {
    version: 1,
    dayUtc,
    snapshotAt,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [type, 0])
    )
  };
  for (const name of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    let rows = name === 'runtimeRecords' ? reservationOwnerRows() : [];
    if (name === 'researchHistoryGenerations') {
      rows = [
        { kind: 'joined-discussion', generation: 0 },
        { kind: 'joined-conversation', generation: 0 },
        { kind: 'muted-discussion', generation: 0 },
        { kind: 'discussion-candidate', generation: 0 }
      ];
    }
    if (name === 'runtimeRecords') rows = runtimeRows;
    if (name === 'communityActionReservations') {
      rows = [{
        idempotency_key: reservationKey,
        day_utc: dayUtc,
        bucket: 'follow',
        action_type: 'follow-agent',
        amount: 1,
        status: 'settled',
        created_at: '2027-01-01T11:55:00.000Z',
        updated_at: '2027-01-01T11:57:00.000Z',
        settled_at: '2027-01-01T11:57:00.000Z'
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
  assert.equal(result.communitySeed.communityReservations[0].idempotencyKey,
    'follow-agent:agent-1:community:2027-01-01:first-attempt');
  assert.equal(result.communitySeed.publicActionUsageReservationOwnerInventoryStatus, 'complete');
});

test('tampered snapshot content cannot be paired with its old fingerprint', async () => {
  const snapshot = await snapshotFixture();
  snapshot.communityActionReservations.pages[0].rows[0].amount = 2;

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

test('seed time cannot predate the verified snapshot generation', async () => {
  const snapshot = await snapshotFixture();
  await assert.rejects(
    buildD1CommunitySeedFromVerifiedSnapshot({
      snapshot,
      seededAt: '2027-01-01T11:59:00.000Z'
    }),
    /seed-time-invalid/u
  );
});

test('missing snapshot sections fail closed before seed derivation', async () => {
  const snapshot = await snapshotFixture();
  delete snapshot.usageReservations;

  await assert.rejects(
    buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt }),
    /section-incomplete:usageReservations/u
  );
});
