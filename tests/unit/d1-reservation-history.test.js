import test from 'node:test';
import assert from 'node:assert/strict';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import { reconcileD1ReservationHistory } from '../../src/activity-control/d1-reservation-history.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T20:30:00.000Z';

function page(rows = []) {
  return { complete: true, rowCount: rows.length, sourceCount: rows.length,
    pages: [{ cursor: null, nextCursor: null, rowCount: rows.length, rows }] };
}

function job(id, payload = {}) {
  return {
    record_type: 'job', record_id: id, idempotency_key: null, parent_id: null,
    secondary_key: null, tertiary_key: null, attempt_number: null,
    state: 'completed', priority: null, scheduled_at: null, next_attempt_at: null,
    day_utc: dayUtc, bucket: null, amount: null, created_at: at, updated_at: at,
    payload_json: JSON.stringify({ id, kind: 'research', payload })
  };
}

async function fixture() {
  const snapshot = {
    version: 1, dayUtc, snapshotAt: at,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [type, 0])
    )
  };
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    snapshot[section] = page(section === 'researchHistoryGenerations'
      ? ['joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate']
        .map(kind => ({ kind, generation: 0 }))
      : []);
  }
  const runtime = [job('research-job')];
  snapshot.runtimeRecords = page(runtime);
  snapshot.recordTypeInventory.job = 1;
  snapshot.usageReservations = page([{
    id: 'usage-1', bucket: 'aiCommunityWriting',
    chain_json: '["aiCommunityWriting"]', estimate: 37.5, actual: null,
    job_id: 'research-job', day_utc: dayUtc, status: 'pending',
    created_at: at, updated_at: at, usage_source: null,
    source_extension: { preserved: true }
  }]);
  snapshot.communityActionReservations = page([{
    idempotency_key: 'released-1', day_utc: dayUtc,
    bucket: 'ordinary_comment', action_type: 'thread-participation',
    amount: 1, status: 'released', created_at: at, updated_at: at,
    settled_at: null, source_extension: 'keep-me'
  }]);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

test('reconciles both reservation families without creating operational authority', async () => {
  const snapshot = await fixture();
  const result = await reconcileD1ReservationHistory(snapshot);
  assert.equal(result.status, 'reconciled-historical-only');
  assert.equal(result.recordCount, 2);
  assert.equal(result.sourceCounts.usageReservations, 1);
  assert.equal(result.sourceCounts.communityActionReservations, 1);
  assert.equal(result.createsAuthority, false);
  assert.equal(result.grantsAiAllowance, false);
  assert.equal(result.createsClaimableActions, false);
  assert.equal(result.records.find(row => row.identity === 'usage-1').ownerJobId,
    'research-job');
  assert.equal(JSON.parse(result.records.find(row => row.identity === 'usage-1')
    .sourceRowJson).source_extension.preserved, true);
  assert.equal(JSON.parse(result.records.find(row => row.identity === 'released-1')
    .sourceRowJson).source_extension, 'keep-me');
});

test('is deterministic and retains fractional estimates and exact lifecycle state', async () => {
  const snapshot = await fixture();
  const first = await reconcileD1ReservationHistory(snapshot);
  const second = await reconcileD1ReservationHistory(snapshot);
  assert.deepEqual(first, second);
  const usage = first.records.find(row => row.identity === 'usage-1');
  assert.equal(JSON.parse(usage.sourceRowJson).estimate, 37.5);
  assert.equal(usage.state, 'pending');
});

test('rejects tampered source snapshots before producing a reconciliation view', async () => {
  const snapshot = await fixture();
  snapshot.usageReservations.pages[0].rows[0].actual = 10;
  await assert.rejects(reconcileD1ReservationHistory(snapshot),
    /fingerprint-mismatch/u);
});

test('keeps a released community reservation historical when its owner is absent', async () => {
  const result = await reconcileD1ReservationHistory(await fixture());
  const released = result.records.find(row => row.identity === 'released-1');
  assert.equal(released.ownerJobId, null);
  assert.equal(released.state, 'released');
});

test('rejects ambiguous community reservation ownership before reconciliation', async () => {
  const snapshot = await fixture();
  snapshot.runtimeRecords = page([
    job('research-job', { communityReservationKey: 'duplicate-owner-key' }),
    job('second-job', { communityReservationKey: 'duplicate-owner-key' })
  ]);
  snapshot.recordTypeInventory.job = 2;
  snapshot.communityActionReservations = page([{
    idempotency_key: 'duplicate-owner-key', day_utc: dayUtc,
    bucket: 'ordinary_comment', action_type: 'thread-participation',
    amount: 1, status: 'pending', created_at: at, updated_at: at,
    settled_at: null
  }]);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  await assert.rejects(reconcileD1ReservationHistory(snapshot),
    /community-reservation-owner-ambiguous/u);
});
