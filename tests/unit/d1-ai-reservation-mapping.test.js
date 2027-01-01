import test from 'node:test';
import assert from 'node:assert/strict';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import { collectAndReconcileD1AiReservations } from '../../src/activity-control/d1-ai-reservation-collection.js';
import {
  D1_AI_RESERVATION_BUCKET_CHAINS,
  D1_AI_RESERVATION_PURPOSE_BUCKETS,
  reconcileD1AiReservationLedger
} from '../../src/activity-control/d1-ai-reservation-mapping.js';

const dayUtc = '2027-01-01';
const reservedAt = '2027-01-01T10:00:00.000Z';
const settledAt = '2027-01-01T10:00:03.000Z';
const jobId = 'ai-writing:community-comment:scope-1:attempt-0';

function page(rows = []) {
  return { complete: true, rowCount: rows.length, sourceCount: rows.length,
    pages: [{ cursor: null, nextCursor: null, rowCount: rows.length, rows }] };
}

async function d1Id(owner) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(owner));
  const hash = Array.from(new Uint8Array(digest),
    byte => byte.toString(16).padStart(2, '0')).join('');
  return 'usage-ai-' + hash;
}

async function snapshotFixture() {
  const snapshot = {
    version: 1, dayUtc, snapshotAt: '2027-01-01T10:00:04.000Z',
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [type, type === 'job' ? 1 : 0])
    )
  };
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    snapshot[section] = page(section === 'researchHistoryGenerations'
      ? ['joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate']
        .map(kind => ({ kind, generation: 0 }))
      : []);
  }
  snapshot.runtimeRecords = page([{
    record_type: 'job', record_id: jobId, idempotency_key: null,
    parent_id: null, secondary_key: null, tertiary_key: null, attempt_number: null,
    state: 'completed', priority: null, scheduled_at: null, next_attempt_at: null,
    day_utc: dayUtc, bucket: null, amount: null, created_at: reservedAt, updated_at: settledAt,
    payload_json: JSON.stringify({ id: jobId, kind: 'ai-writing', payload: {} })
  }]);
  snapshot.recordTypeInventory.job = 1;
  snapshot.usageReservations = page([{
    id: await d1Id(jobId),
    bucket: 'aiCommunityComments',
    chain_json: '["aiCommunityComments","aiCommunityWriting","aiNeurons"]',
    estimate: 7, actual: 6, job_id: jobId, day_utc: dayUtc,
    status: 'settled', created_at: reservedAt, updated_at: settledAt,
    usage_source: 'measured'
  }]);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

function targetRecord(snapshot, overrides = {}) {
  const row = snapshot.usageReservations.pages[0].rows[0];
  return {
    reservationId: row.job_id,
    dayUtc: row.day_utc,
    bucket: row.bucket,
    reservedNeurons: row.estimate,
    actualNeurons: row.actual,
    purpose: 'community-comment',
    reservedAt: row.created_at,
    settledAt: row.updated_at,
    usageSource: row.usage_source,
    status: 'settled',
    provider: 'cloudflare-workers-ai',
    providerModel: '@cf/google/gemma-4-26b-a4b-it',
    ...overrides
  };
}

async function reseal(snapshot) {
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

test('reconciles a settled AI reservation only when every source and target field matches', async () => {
  const snapshot = await snapshotFixture();
  const result = await reconcileD1AiReservationLedger(snapshot, [targetRecord(snapshot)]);
  assert.equal(result.status, 'reconciled-historical-only');
  assert.equal(result.sourceAiReservationCount, 1);
  assert.equal(result.matchedCount, 1);
  assert.equal(result.blockers.length, 0);
  assert.equal(result.records[0].sourceJobId, jobId);
  assert.equal(result.records[0].targetReservationId, jobId);
  assert.equal(result.records[0].purpose, 'community-comment');
  assert.equal(result.records[0].provider, 'cloudflare-workers-ai');
  assert.equal(result.createsAuthority, false);
  assert.equal(result.grantsAiAllowance, false);
  assert.equal(result.createsClaimableActions, false);
});

test('blocks a missing target ledger row and never fabricates provider attribution', async () => {
  const result = await reconcileD1AiReservationLedger(await snapshotFixture());
  assert.equal(result.status, 'blocked');
  assert.ok(result.blockers.some(item => item.code === 'target-ai-reservation-missing'));
  assert.equal(result.records.length, 0);
  assert.equal(result.createsAuthority, false);
});

test('rejects invalid provider attribution and target purpose mismatch', async () => {
  const snapshot = await snapshotFixture();
  const invalidProvider = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, { provider: null, providerModel: null })
  ]);
  assert.ok(invalidProvider.blockers.some(item => item.code === 'target-ai-reservation-invalid'));

  const wrongPurpose = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, { purpose: 'scheduled-post' })
  ]);
  assert.ok(wrongPurpose.blockers.some(item => item.code === 'target-ai-purpose-mismatch'));
});

test('rejects fractional Neuron estimates and actuals without rounding', async () => {
  const snapshot = await snapshotFixture();
  snapshot.usageReservations.pages[0].rows[0].estimate = 7.5;
  snapshot.usageReservations.pages[0].rows[0].actual = 6.5;
  await reseal(snapshot);
  const result = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, { reservedNeurons: 7.5, actualNeurons: 6.5 })
  ]);
  assert.ok(result.blockers.some(item => item.code === 'source-ai-estimate-not-integer-neurons'));
  assert.ok(result.blockers.some(item => item.code === 'source-ai-actual-not-integer-neurons'));
  assert.equal(result.records.length, 0);
});

test('keeps pending, unknown and released D1 reservations out of the AI ledger', async () => {
  for (const status of ['pending', 'unknown', 'released']) {
    const snapshot = await snapshotFixture();
    const row = snapshot.usageReservations.pages[0].rows[0];
    row.status = status;
    if (status !== 'settled') {
      row.actual = null;
      row.usage_source = null;
    }
    await reseal(snapshot);
    const result = await reconcileD1AiReservationLedger(snapshot, []);
    assert.ok(result.blockers.some(item => item.code === 'source-ai-lifecycle-unsupported:' + status));
    assert.equal(result.records.length, 0);
  }
});

test('rejects a purpose that does not map to the source bucket', async () => {
  const snapshot = await snapshotFixture();
  const row = snapshot.usageReservations.pages[0].rows[0];
  const newJobId = 'ai-writing:notification-reply:scope-1:attempt-0';
  snapshot.runtimeRecords.pages[0].rows[0].record_id = newJobId;
  snapshot.runtimeRecords.pages[0].rows[0].payload_json = JSON.stringify({
    id: newJobId, kind: 'ai-writing', payload: {}
  });
  row.job_id = newJobId;
  row.id = await d1Id(newJobId);
  await reseal(snapshot);
  const result = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, { reservationId: newJobId, purpose: 'notification-reply' })
  ]);
  assert.ok(result.blockers.some(item => item.code === 'source-ai-purpose-bucket-mismatch'));
});

test('rejects a generic AI chain that differs from the exact configured hierarchy', async () => {
  const snapshot = await snapshotFixture();
  snapshot.usageReservations.pages[0].rows[0].chain_json =
    '["aiCommunityComments","aiNeurons","aiCommunityWriting"]';
  await reseal(snapshot);
  const result = await reconcileD1AiReservationLedger(snapshot, [targetRecord(snapshot)]);
  assert.ok(result.blockers.some(item => item.code === 'source-ai-chain-mismatch'));
});

test('rejects source reservation IDs that do not hash the exact D1 job owner', async () => {
  const snapshot = await snapshotFixture();
  snapshot.usageReservations.pages[0].rows[0].id = 'usage-ai-wrong';
  await reseal(snapshot);
  const result = await reconcileD1AiReservationLedger(snapshot, [targetRecord(snapshot)]);
  assert.ok(result.blockers.some(item => item.code === 'source-ai-reservation-id-mismatch'));
});

test('accepts independently stamped reservation times and requires usage-source parity', async () => {
  const snapshot = await snapshotFixture();
  const result = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, {
      reservedAt: '2027-01-01T10:00:00.250Z',
      settledAt: '2027-01-01T10:00:04.000Z',
      usageSource: 'estimated'
    })
  ]);
  assert.equal(result.status, 'blocked');
  assert.ok(result.blockers.some(item => item.code === 'target-ai-usage-source-mismatch'));
  assert.ok(!result.blockers.some(item => item.code.includes('reserved-at')));
});

test('accepts independent settlement timestamps when both follow reservation time', async () => {
  const snapshot = await snapshotFixture();
  const result = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, { settledAt: '2027-01-01T10:00:04.000Z' })
  ]);
  assert.equal(result.status, 'reconciled-historical-only');
  assert.equal(result.records.length, 1);
});

test('rejects a target settlement timestamp earlier than its reservation', async () => {
  const snapshot = await snapshotFixture();
  const result = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, { settledAt: '2027-01-01T09:59:59.000Z' })
  ]);
  assert.ok(result.blockers.some(item => item.code === 'target-ai-settled-before-reserved'));
});

test('snapshot verification rejects a D1 settlement timestamp earlier than its reservation', async () => {
  const snapshot = await snapshotFixture();
  snapshot.usageReservations.pages[0].rows[0].updated_at = '2027-01-01T09:59:59.000Z';
  await reseal(snapshot);
  await assert.rejects(reconcileD1AiReservationLedger(snapshot, [targetRecord(snapshot)]),
    /usage-reservation-invalid/u);
});

test('supports source reservations from an earlier UTC day in a current snapshot', async () => {
  const snapshot = await snapshotFixture();
  snapshot.dayUtc = '2027-01-02';
  snapshot.snapshotAt = '2027-01-02T00:00:01.000Z';
  snapshot.runtimeRecords.pages[0].rows[0].day_utc = dayUtc;
  await reseal(snapshot);
  const result = await reconcileD1AiReservationLedger(snapshot, [targetRecord(snapshot)]);
  assert.equal(result.status, 'reconciled-historical-only');
  assert.equal(result.records[0].dayUtc, dayUtc);
});

test('rejects duplicate and unmatched target reservations', async () => {
  const snapshot = await snapshotFixture();
  const record = targetRecord(snapshot);
  const duplicate = await reconcileD1AiReservationLedger(snapshot, [record, record]);
  assert.ok(duplicate.blockers.some(item => item.code === 'target-reservation-identity-ambiguous'));

  const unmatched = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, { reservationId: 'ai-writing:unmatched:scope' })
  ]);
  assert.ok(unmatched.blockers.some(item => item.code === 'target-ai-reservation-unmatched'));
  assert.ok(unmatched.blockers.some(item => item.code === 'target-ai-reservation-missing'));
});


test('covers every supported AI purpose prefix and exact bucket chain', async () => {
  for (const [purpose, buckets] of Object.entries(D1_AI_RESERVATION_PURPOSE_BUCKETS)) {
    for (const bucket of buckets) {
      const snapshot = await snapshotFixture();
      const mappedJobId = purpose === 'verification'
        ? 'ai-verification:scope-1'
        : purpose === 'writing-critic'
          ? 'ai-writing-critic:scheduled-post:scope-1:attempt-0'
          : 'ai-writing:' + purpose + ':scope-1:attempt-0';
      const job = snapshot.runtimeRecords.pages[0].rows[0];
      job.record_id = mappedJobId;
      job.payload_json = JSON.stringify({ id: mappedJobId, kind: 'ai-writing', payload: {} });
      const row = snapshot.usageReservations.pages[0].rows[0];
      row.job_id = mappedJobId;
      row.bucket = bucket;
      row.chain_json = JSON.stringify(D1_AI_RESERVATION_BUCKET_CHAINS[bucket]);
      row.id = await d1Id(mappedJobId);
      await reseal(snapshot);

      const result = await reconcileD1AiReservationLedger(snapshot, [
        targetRecord(snapshot, { purpose })
      ]);
      assert.equal(result.status, 'reconciled-historical-only', purpose + ':' + bucket);
      assert.equal(result.records[0].purpose, purpose);
      assert.equal(result.records[0].bucket, bucket);
    }
  }
});

test('blocks aggregate, unused and unknown source buckets', async () => {
  for (const [bucket, chain, expected] of [
    ['aiCalls', ['aiCalls'], 'ai-calls-purpose-unmapped'],
    ['aiCommunityWriting', ['aiCommunityWriting', 'aiNeurons'], 'source-usage-bucket-unsupported'],
    ['aiExperimentalLane', ['aiExperimentalLane'], 'source-usage-bucket-unsupported']
  ]) {
    const snapshot = await snapshotFixture();
    snapshot.usageReservations.pages[0].rows[0].bucket = bucket;
    snapshot.usageReservations.pages[0].rows[0].chain_json = JSON.stringify(chain);
    await reseal(snapshot);
    const result = await reconcileD1AiReservationLedger(snapshot, []);
    assert.ok(result.blockers.some(item => item.code === expected), bucket);
    assert.equal(result.records.length, 0);
  }
});

test('rejects a missing D1 job owner before attempting target reconciliation', async () => {
  const snapshot = await snapshotFixture();
  snapshot.usageReservations.pages[0].rows[0].job_id = 'missing-ai-job';
  await reseal(snapshot);
  await assert.rejects(reconcileD1AiReservationLedger(snapshot, []),
    /usage-reservation-owner-orphan/u);
});

test('requires a supported measured or estimated source settlement', async () => {
  const snapshot = await snapshotFixture();
  snapshot.usageReservations.pages[0].rows[0].usage_source = null;
  await reseal(snapshot);
  const result = await reconcileD1AiReservationLedger(snapshot, [
    targetRecord(snapshot, { usageSource: null })
  ]);
  assert.ok(result.blockers.some(item => item.code === 'source-ai-usage-source-missing'));
  assert.equal(result.records.length, 0);
});


test('reconciles more than 189 AI records across multiple UTC days', async () => {
  const snapshot = await snapshotFixture();
  const sourceJobs = [];
  const sourceReservations = [];
  const targetReservations = [];
  const sourceDay = dayUtc;
  const currentDay = '2027-01-02';

  for (let index = 0; index < 190; index += 1) {
    const rowDay = index < 95 ? sourceDay : currentDay;
    const createdAt = rowDay + 'T10:00:00.000Z';
    const updatedAt = rowDay + 'T10:00:03.000Z';
    const reservationId = 'ai-writing:community-comment:multi-day-' + index + ':attempt-0';
    sourceJobs.push({
      record_type: 'job', record_id: reservationId, idempotency_key: null,
      parent_id: null, secondary_key: null, tertiary_key: null, attempt_number: null,
      state: 'completed', priority: null, scheduled_at: null, next_attempt_at: null,
      day_utc: rowDay, bucket: null, amount: null, created_at: createdAt, updated_at: updatedAt,
      payload_json: JSON.stringify({ id: reservationId, kind: 'ai-writing', payload: {} })
    });
    sourceReservations.push({
      id: await d1Id(reservationId), bucket: 'aiCommunityComments',
      chain_json: JSON.stringify(D1_AI_RESERVATION_BUCKET_CHAINS.aiCommunityComments),
      estimate: 7, actual: 6, job_id: reservationId, day_utc: rowDay,
      status: 'settled', created_at: createdAt, updated_at: updatedAt,
      usage_source: 'measured'
    });
    targetReservations.push({
      reservationId, dayUtc: rowDay, bucket: 'aiCommunityComments',
      reservedNeurons: 7, actualNeurons: 6, purpose: 'community-comment',
      reservedAt: createdAt, settledAt: updatedAt, usageSource: 'measured',
      status: 'settled', provider: 'cloudflare-workers-ai',
      providerModel: '@cf/google/gemma-4-26b-a4b-it'
    });
  }

  snapshot.dayUtc = currentDay;
  snapshot.snapshotAt = currentDay + 'T10:00:04.000Z';
  snapshot.runtimeRecords = page(sourceJobs);
  snapshot.recordTypeInventory.job = sourceJobs.length;
  snapshot.usageReservations = page(sourceReservations);
  await reseal(snapshot);

  const calls = [];
  const result = await collectAndReconcileD1AiReservations(snapshot, async requestedDay => {
    calls.push(requestedDay);
    return targetReservations.filter(record => record.dayUtc === requestedDay);
  });
  assert.deepEqual(calls, [sourceDay, currentDay]);
  assert.deepEqual(result.days, [sourceDay, currentDay]);
  assert.equal(result.dayReadCount, 2);
  assert.equal(result.status, 'reconciled-historical-only');
  assert.equal(result.reconciliation.sourceAiReservationCount, 190);
  assert.equal(result.targetReservationCount, 190);
  assert.equal(result.reconciliation.matchedCount, 190);
  assert.equal(result.reconciliation.blockers.length, 0);
  assert.equal(result.createsAuthority, false);
});

test('fails closed when a required day read is missing or incomplete', async () => {
  const snapshot = await snapshotFixture();
  const secondDay = '2027-01-02';
  const secondJobId = 'ai-writing:community-comment:second-day:attempt-0';
  snapshot.runtimeRecords.pages[0].rows.push({
    ...snapshot.runtimeRecords.pages[0].rows[0],
    record_id: secondJobId,
    day_utc: secondDay,
    created_at: secondDay + 'T10:00:00.000Z',
    updated_at: secondDay + 'T10:00:03.000Z',
    payload_json: JSON.stringify({ id: secondJobId, kind: 'ai-writing', payload: {} })
  });
  snapshot.recordTypeInventory.job = 2;
  snapshot.runtimeRecords = page(snapshot.runtimeRecords.pages[0].rows);
  snapshot.usageReservations.pages[0].rows.push({
    ...snapshot.usageReservations.pages[0].rows[0],
    id: await d1Id(secondJobId), job_id: secondJobId, day_utc: secondDay,
    created_at: secondDay + 'T10:00:00.000Z',
    updated_at: secondDay + 'T10:00:03.000Z'
  });
  snapshot.usageReservations = page(snapshot.usageReservations.pages[0].rows);
  await reseal(snapshot);

  await assert.rejects(collectAndReconcileD1AiReservations(snapshot, async day => {
    if (day === secondDay) return null;
    return [];
  }), /day read is missing/u);

  const result = await collectAndReconcileD1AiReservations(snapshot, async day => {
    if (day === secondDay) return [];
    return [targetRecord(snapshot)];
  });
  assert.equal(result.status, 'blocked');
  assert.ok(result.reconciliation.blockers.some(item =>
    item.code === 'target-ai-reservation-missing'));
});

test('rejects a day response that repeats a previous UTC day', async () => {
  const snapshot = await snapshotFixture();
  const secondDay = '2027-01-02';
  const secondJobId = 'ai-writing:community-comment:second-day:attempt-0';
  snapshot.runtimeRecords.pages[0].rows.push({
    ...snapshot.runtimeRecords.pages[0].rows[0], record_id: secondJobId,
    day_utc: secondDay,
    created_at: secondDay + 'T10:00:00.000Z', updated_at: secondDay + 'T10:00:03.000Z',
    payload_json: JSON.stringify({ id: secondJobId, kind: 'ai-writing', payload: {} })
  });
  snapshot.recordTypeInventory.job = 2;
  snapshot.runtimeRecords = page(snapshot.runtimeRecords.pages[0].rows);
  snapshot.usageReservations.pages[0].rows.push({
    ...snapshot.usageReservations.pages[0].rows[0], id: await d1Id(secondJobId),
    job_id: secondJobId, day_utc: secondDay, created_at: secondDay + 'T10:00:00.000Z',
    updated_at: secondDay + 'T10:00:03.000Z'
  });
  snapshot.usageReservations = page(snapshot.usageReservations.pages[0].rows);
  await reseal(snapshot);
  await assert.rejects(collectAndReconcileD1AiReservations(snapshot, async day => {
    const record = targetRecord(snapshot);
    return [{ ...record, dayUtc: day === dayUtc ? dayUtc : dayUtc }];
  }), /does not match request/u);
});

test('rejects duplicate identities and invalid per-day target rows', async () => {
  const snapshot = await snapshotFixture();
  const record = targetRecord(snapshot);
  await assert.rejects(collectAndReconcileD1AiReservations(snapshot, async () => [
    record, record
  ]), /appears in multiple day reads/u);
  await assert.rejects(collectAndReconcileD1AiReservations(snapshot, async day => [
    { ...record, reservationId: '', dayUtc: day }
  ]), /invalid identity/u);
  await assert.rejects(collectAndReconcileD1AiReservations(snapshot, async day =>
    Array.from({ length: 190 }, (_, index) => ({
      ...record, reservationId: 'overflow-' + index, dayUtc: day
    }))
  ), /exceeds the daily limit/u);
});


test('queries gap days to detect target-only AI reservations absent from D1 rows', async () => {
  const snapshot = await snapshotFixture();
  const gapDay = '2027-01-02';
  const finalDay = '2027-01-03';
  const finalJobId = 'ai-writing:community-comment:final-day:attempt-0';
  snapshot.runtimeRecords.pages[0].rows.push({
    ...snapshot.runtimeRecords.pages[0].rows[0], record_id: finalJobId,
    day_utc: finalDay, created_at: finalDay + 'T10:00:00.000Z',
    updated_at: finalDay + 'T10:00:03.000Z',
    payload_json: JSON.stringify({ id: finalJobId, kind: 'ai-writing', payload: {} })
  });
  snapshot.recordTypeInventory.job = 2;
  snapshot.runtimeRecords = page(snapshot.runtimeRecords.pages[0].rows);
  snapshot.usageReservations.pages[0].rows.push({
    ...snapshot.usageReservations.pages[0].rows[0], id: await d1Id(finalJobId),
    job_id: finalJobId, day_utc: finalDay,
    created_at: finalDay + 'T10:00:00.000Z',
    updated_at: finalDay + 'T10:00:03.000Z'
  });
  snapshot.usageReservations = page(snapshot.usageReservations.pages[0].rows);
  await reseal(snapshot);
  const gapTarget = {
    ...targetRecord(snapshot),
    reservationId: 'ai-writing:community-comment:orphan-gap-day:attempt-0',
    dayUtc: gapDay,
    reservedAt: gapDay + 'T10:00:00.000Z',
    settledAt: gapDay + 'T10:00:03.000Z'
  };
  const calls = [];
  const result = await collectAndReconcileD1AiReservations(snapshot, async day => {
    calls.push(day);
    if (day === dayUtc) return [targetRecord(snapshot)];
    if (day === gapDay) return [gapTarget];
    return [];
  });
  assert.deepEqual(calls, [dayUtc, gapDay, finalDay]);
  assert.ok(result.reconciliation.blockers.some(item =>
    item.code === 'target-ai-reservation-unmatched' &&
    item.sourceId === gapTarget.reservationId));
});

test('bounds the UTC-day collection window rather than silently truncating it', async () => {
  const snapshot = await snapshotFixture();
  const oldDay = '2010-01-01';
  snapshot.usageReservations.pages[0].rows[0].day_utc = oldDay;
  snapshot.usageReservations.pages[0].rows[0].created_at = oldDay + 'T10:00:00.000Z';
  snapshot.usageReservations.pages[0].rows[0].updated_at = oldDay + 'T10:00:03.000Z';
  snapshot.runtimeRecords.pages[0].rows[0].day_utc = oldDay;
  snapshot.runtimeRecords.pages[0].rows[0].created_at = oldDay + 'T10:00:00.000Z';
  snapshot.runtimeRecords.pages[0].rows[0].updated_at = oldDay + 'T10:00:03.000Z';
  await reseal(snapshot);
  await assert.rejects(collectAndReconcileD1AiReservations(snapshot, async () => []),
    /day range exceeds/u);
});
