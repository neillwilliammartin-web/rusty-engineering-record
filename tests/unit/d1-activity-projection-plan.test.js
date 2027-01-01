import test from 'node:test';
import assert from 'node:assert/strict';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import {
  assertD1ActivityProjectionPlanReady,
  createD1ActivityProjectionPlan
} from '../../src/activity-control/d1-activity-projection-plan.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T20:20:00.000Z';

async function snapshotFixture() {
  const runtime = {
    record_type: 'heartbeat_state',
    record_id: 'singleton',
    idempotency_key: null,
    parent_id: null,
    secondary_key: null,
    tertiary_key: null,
    attempt_number: null,
    state: 'active',
    priority: null,
    scheduled_at: null,
    next_attempt_at: null,
    day_utc: dayUtc,
    bucket: null,
    amount: null,
    created_at: at,
    updated_at: at,
    payload_json: JSON.stringify({ activeRun: null, nextHeartbeatAt: at })
  };
  const snapshot = {
    version: 1,
    dayUtc,
    snapshotAt: at,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type =>
        [type, type === 'heartbeat_state' ? 1 : 0])
    )
  };
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    const rows = section === 'runtimeRecords' ? [runtime]
      : section === 'researchHistoryGenerations'
        ? ['joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate']
          .map(kind => ({ kind, generation: 0 }))
        : [];
    snapshot[section] = {
      complete: true,
      rowCount: rows.length,
      sourceCount: rows.length,
      pages: [{ cursor: null, nextCursor: null, rowCount: rows.length, rows }]
    };
  }
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

test('classifies every source record exactly once in deterministic section and identity order', async () => {
  const snapshot = await snapshotFixture();
  const first = await createD1ActivityProjectionPlan(snapshot);
  const second = await createD1ActivityProjectionPlan(snapshot);
  assert.deepEqual(first, second);
  assert.equal(first.sourceRecordCount, 5);
  assert.equal(first.classifications.length, 5);
  assert.equal(new Set(first.classifications.map(row => row.sourceIdentity)).size, 5);
  assert.deepEqual(first.classificationCounts, {
    exactLosslessMapping: 4,
    historicalOnly: 0,
    unsupportedConflicting: 1
  });
  assert.equal(first.status, 'blocked-unsupported-mapping');
});

test('unsupported runtime records fail closed before any projection transaction can be considered', async () => {
  const plan = await createD1ActivityProjectionPlan(await snapshotFixture());
  assert.equal(plan.createsAuthority, false);
  assert.equal(plan.grantsAiAllowance, false);
  assert.equal(plan.createsClaimableActions, false);
  assert.throws(() => assertD1ActivityProjectionPlanReady(plan),
    /unsupported-source-mapping/u);
});

test('empty source sections remain explicitly represented in the section inventory', async () => {
  const plan = await createD1ActivityProjectionPlan(await snapshotFixture());
  assert.deepEqual(Object.keys(plan.sectionCounts), [...D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS]);
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    assert.equal(Number.isSafeInteger(plan.sectionCounts[section]), true);
  }
});

test('historical-only reservations block readiness until a durable history target exists', async () => {
  const snapshot = await snapshotFixture();
  snapshot.runtimeRecords.pages[0].rows = [];
  snapshot.runtimeRecords.pages[0].rowCount = 0;
  snapshot.runtimeRecords.rowCount = 0;
  snapshot.runtimeRecords.sourceCount = 0;
  for (const type of D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES) {
    snapshot.recordTypeInventory[type] = 0;
  }
  snapshot.communityActionReservations.pages[0].rows = [{
    idempotency_key: 'released-reservation-1',
    day_utc: dayUtc,
    bucket: 'ordinary_comment',
    action_type: 'thread-participation',
    amount: 1,
    status: 'released',
    created_at: at,
    updated_at: at,
    settled_at: null
  }];
  snapshot.communityActionReservations.pages[0].rowCount = 1;
  snapshot.communityActionReservations.rowCount = 1;
  snapshot.communityActionReservations.sourceCount = 1;
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const plan = await createD1ActivityProjectionPlan(snapshot);
  assert.deepEqual(plan.classificationCounts, {
    exactLosslessMapping: 4,
    historicalOnly: 1,
    unsupportedConflicting: 0
  });
  assert.equal(plan.status, 'blocked-unpreserved-historical-records');
  assert.equal(plan.classifications.find(row =>
    row.sourceSection === 'communityActionReservations').target, null);
  assert.equal(plan.createsAuthority, false);
  assert.equal(plan.grantsAiAllowance, false);
  assert.equal(plan.createsClaimableActions, false);
  assert.throws(() => assertD1ActivityProjectionPlanReady(plan),
    /unsupported-source-mapping/u);
});

test('every known runtime record remains blocked with an explicit missing-parity reason', async () => {
  const snapshot = await snapshotFixture();
  const types = [
    'action_intent', 'action_outcome', 'action_submission', 'ai_quota_lock',
    'heartbeat_event', 'heartbeat_report', 'heartbeat_state', 'job', 'notification',
    'notification_comment_page_cursor', 'notification_draft_pacing',
    'notification_page_cursor', 'notification_scan_cursor', 'operation_mode',
    'post_draft', 'post_slot'
  ];
  const reasons = new Map([
    ['action_intent', 'public-action-owner-attempt-and-identity-mapping-not-proven'],
    ['action_outcome', 'outcome-terminal-readback-and-visibility-semantics-not-proven'],
    ['action_submission', 'receipt-readback-state-machine-not-proven'],
    ['ai_quota_lock', 'quota-lock-day-reset-and-idempotent-seed-not-proven'],
    ['heartbeat_event', 'heartbeat-event-slot-profile-identity-and-replay-not-proven'],
    ['heartbeat_report', 'report-persistence-and-completion-parity-not-proven'],
    ['heartbeat_state', 'singleton-lease-recovery-and-holds-parity-not-proven'],
    ['job', 'job-idempotency-and-state-transition-parity-not-proven'],
    ['notification', 'notification-lifecycle-and-linked-reply-job-parity-not-proven'],
    ['notification_comment_page_cursor', 'comment-page-inventory-checkpoint-parity-not-proven'],
    ['notification_draft_pacing', 'pacing-lease-and-timestamp-semantics-not-proven'],
    ['notification_page_cursor', 'page-cursor-cas-and-continuation-parity-not-proven'],
    ['notification_scan_cursor', 'scan-cursor-inventory-and-resume-parity-not-proven'],
    ['operation_mode', 'mode-transition-and-enforcement-parity-not-proven'],
    ['post_draft', 'draft-content-and-publication-linkage-not-proven'],
    ['post_slot', 'scheduled-slot-claim-and-expiry-parity-not-proven']
  ]);
  const rows = types.map((record_type, index) => ({
    record_type, record_id: 'runtime-' + index, idempotency_key: null,
    parent_id: null, secondary_key: null, tertiary_key: null,
    attempt_number: null, state: 'active', priority: null, scheduled_at: null,
    next_attempt_at: null, day_utc: dayUtc, bucket: null, amount: null,
    created_at: at, updated_at: at,
    payload_json: JSON.stringify({ fixture: true, recordType: record_type })
  }));
  snapshot.runtimeRecords.pages[0].rows = rows;
  snapshot.runtimeRecords.pages[0].rowCount = rows.length;
  snapshot.runtimeRecords.rowCount = rows.length;
  snapshot.runtimeRecords.sourceCount = rows.length;
  snapshot.recordTypeInventory = Object.fromEntries(
    D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type =>
      [type, rows.filter(row => row.record_type === type).length])
  );
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  const plan = await createD1ActivityProjectionPlan(snapshot);
  const runtime = plan.classifications.filter(row => row.sourceSection === 'runtimeRecords');
  assert.equal(runtime.length, types.length);
  for (const row of runtime) {
    assert.equal(row.classification, 'unsupported-conflicting');
    assert.equal(row.target, null);
    assert.equal(row.createsAuthority, false);
    assert.equal(row.reason, reasons.get(row.sourceIdentity.split(':')[1]));
  }
  assert.equal(plan.status, 'blocked-unsupported-mapping');
  assert.equal(plan.createsAuthority, false);
  assert.equal(plan.grantsAiAllowance, false);
  assert.equal(plan.createsClaimableActions, false);
});
