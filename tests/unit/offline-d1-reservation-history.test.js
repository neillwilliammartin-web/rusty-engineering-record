import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import { importD1ReservationHistoryFixture } from '../../src/activity-control/offline-d1-reservation-history.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T21:00:00.000Z';

function storageFixture(db = new DatabaseSync(':memory:')) {
  return {
    fixtureOnly: true,
    sql: { exec(statement, ...bindings) {
      if (/^(SELECT|PRAGMA|WITH)\b/iu.test(statement.trim())) {
        return db.prepare(statement).all(...bindings);
      }
      return db.prepare(statement).run(...bindings);
    } },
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
    },
    db
  };
}

function page(rows = []) {
  return { complete: true, rowCount: rows.length, sourceCount: rows.length,
    pages: [{ cursor: null, nextCursor: null, rowCount: rows.length, rows }] };
}

async function snapshotFixture() {
  const snapshot = {
    version: 1,
    dayUtc,
    snapshotAt: at,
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
    record_type: 'job', record_id: 'research-job', idempotency_key: null,
    parent_id: null, secondary_key: null, tertiary_key: null, attempt_number: null,
    state: 'completed', priority: null, scheduled_at: null, next_attempt_at: null,
    day_utc: dayUtc, bucket: null, amount: null, created_at: at, updated_at: at,
    payload_json: JSON.stringify({ id: 'research-job', kind: 'research', payload: {} })
  }]);
  snapshot.recordTypeInventory.job = 1;
  snapshot.usageReservations = page([
    { id: 'usage-pending', bucket: 'aiCommunityWriting', chain_json: '["aiCommunityWriting"]',
      estimate: 1.5, actual: null, job_id: 'research-job', day_utc: dayUtc, status: 'pending',
      created_at: at, updated_at: at, usage_source: null, extension: { keep: true } },
    { id: 'usage-unknown', bucket: 'aiCommunityWriting', chain_json: '["aiCommunityWriting"]',
      estimate: 2.25, actual: null, job_id: 'research-job', day_utc: dayUtc, status: 'unknown',
      created_at: at, updated_at: at, usage_source: null },
    { id: 'usage-settled', bucket: 'aiCommunityWriting', chain_json: '["aiCommunityWriting"]',
      estimate: 3.5, actual: 3.25, job_id: 'research-job', day_utc: dayUtc, status: 'settled',
      created_at: at, updated_at: at, usage_source: 'measured' },
    { id: 'usage-released', bucket: 'aiCommunityWriting', chain_json: '["aiCommunityWriting"]',
      estimate: 4.5, actual: null, job_id: 'research-job', day_utc: dayUtc, status: 'released',
      created_at: at, updated_at: at, usage_source: null }
  ]);
  snapshot.communityActionReservations = page([{
    idempotency_key: 'released-community-key', day_utc: dayUtc,
    bucket: 'ordinary_comment', action_type: 'thread-participation',
    amount: 1, status: 'released', created_at: at, updated_at: at,
    settled_at: null, extension: 'preserve'
  }]);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

test('imports complete usage and community history without creating operational authority', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  const result = await importD1ReservationHistoryFixture(storage, snapshot);
  assert.equal(result.status, 'imported');
  assert.equal(result.recordCount, 5);
  assert.deepEqual(result.sourceCounts, { usageReservations: 4, communityActionReservations: 1 });
  assert.equal(result.createsAuthority, false);
  assert.equal(result.grantsAiAllowance, false);
  assert.equal(result.createsClaimableActions, false);

  const rows = storage.sql.exec(
    'SELECT family,source_identity,owner_refs_json,source_row_json FROM rusty_activity_reservation_history ORDER BY family,source_identity'
  );
  assert.equal(rows.length, 5);
  const usage = rows.filter(row => row.family === 'usage');
  assert.deepEqual(usage.map(row => JSON.parse(row.source_row_json).status),
    ['pending', 'released', 'settled', 'unknown']);
  assert.equal(JSON.parse(usage[0].source_row_json).estimate, 1.5);
  assert.equal(JSON.parse(usage.find(row => row.source_identity === 'usage:usage-pending')
    .source_row_json).extension.keep, true);
  const released = rows.find(row => row.family === 'community');
  assert.equal(JSON.parse(released.source_row_json).status, 'released');
  assert.equal(JSON.parse(released.source_row_json).extension, 'preserve');
  assert.deepEqual(JSON.parse(released.owner_refs_json), []);

  const tables = storage.sql.exec(
    "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
  ).map(row => row.name);
  assert.deepEqual(tables, [
    'rusty_activity_reservation_history',
    'rusty_activity_reservation_history_imports'
  ]);
});

test('pre-commit crashes roll back the manifest and both reservation families', async () => {
  const snapshot = await snapshotFixture();
  for (const crashAt of ['after-manifest', 'after-usage', 'after-community', 'before-commit']) {
    const storage = storageFixture();
    await assert.rejects(importD1ReservationHistoryFixture(storage, snapshot, { crashAt }),
      new RegExp('fixture-crash:' + crashAt, 'u'));
    assert.equal(storage.sql.exec(
      'SELECT COUNT(*) AS count FROM rusty_activity_reservation_history_imports'
    )[0].count, 0);
    assert.equal(storage.sql.exec(
      'SELECT COUNT(*) AS count FROM rusty_activity_reservation_history'
    )[0].count, 0);
  }
});

test('post-commit crash is recovered by exact replay', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  await assert.rejects(importD1ReservationHistoryFixture(storage, snapshot, { crashAt: 'after-commit' }),
    /fixture-crash:after-commit/u);
  // Rebuild the adapter/storage wrapper around the same committed SQLite
  // database to model a process restart rather than an in-instance retry.
  const restartedStorage = storageFixture(storage.db);
  const replay = await importD1ReservationHistoryFixture(restartedStorage, snapshot);
  assert.equal(replay.status, 'already-imported');
  assert.equal(replay.recordCount, 5);
  assert.equal(restartedStorage.sql.exec(
    'SELECT COUNT(*) AS count FROM rusty_activity_reservation_history'
  )[0].count, 5);
});

test('rejects changed source fingerprint and tampered target readback', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  await importD1ReservationHistoryFixture(storage, snapshot);

  const changed = await snapshotFixture();
  changed.usageReservations.pages[0].rows[0].estimate = 1.75;
  changed.fingerprint = await fingerprintD1ActivitySnapshot(changed);
  await assert.rejects(importD1ReservationHistoryFixture(storage, changed),
    /day-fingerprint-conflict/u);

  storage.sql.exec(
    "UPDATE rusty_activity_reservation_history SET source_row_json='{}' WHERE source_identity='usage:usage-pending'"
  );
  await assert.rejects(importD1ReservationHistoryFixture(storage, snapshot),
    /readback-row-mismatch:usage/u);
});

test('rejects non-fixture storage and a second UTC day', async () => {
  const snapshot = await snapshotFixture();
  await assert.rejects(importD1ReservationHistoryFixture({ fixtureOnly: false }, snapshot),
    /fixture-only SQLite storage is required/u);

  const storage = storageFixture();
  await importD1ReservationHistoryFixture(storage, snapshot);
  const nextDay = await snapshotFixture();
  nextDay.dayUtc = '2027-01-02';
  nextDay.snapshotAt = '2027-01-02T00:00:00.000Z';
  for (const row of nextDay.runtimeRecords.pages[0].rows) row.day_utc = nextDay.dayUtc;
  for (const row of nextDay.usageReservations.pages[0].rows) row.day_utc = nextDay.dayUtc;
  for (const row of nextDay.communityActionReservations.pages[0].rows) row.day_utc = nextDay.dayUtc;
  nextDay.fingerprint = await fingerprintD1ActivitySnapshot(nextDay);
  await assert.rejects(importD1ReservationHistoryFixture(storage, nextDay),
    /different-day-import-already-present/u);
});

test('rejects ambiguous owners even for released historical community rows', async () => {
  const snapshot = await snapshotFixture();
  const jobs = snapshot.runtimeRecords.pages[0].rows;
  const first = jobs[0];
  first.payload_json = JSON.stringify({
    id: 'research-job',
    kind: 'thread-participation',
    payload: { communityReservationKey: 'released-community-key' }
  });
  jobs.push({
    ...first,
    record_id: 'second-owner',
    payload_json: JSON.stringify({
      id: 'second-owner',
      kind: 'thread-participation',
      payload: { communityReservationKey: 'released-community-key' }
    })
  });
  snapshot.runtimeRecords.pages[0].rowCount = jobs.length;
  snapshot.runtimeRecords.pages[0].rows = jobs;
  snapshot.runtimeRecords.rowCount = jobs.length;
  snapshot.runtimeRecords.sourceCount = jobs.length;
  snapshot.recordTypeInventory.job = jobs.length;
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);

  await assert.rejects(
    importD1ReservationHistoryFixture(storageFixture(), snapshot),
    /offline-d1-reservation-history-community-owner-ambiguous/u
  );
});

test('rejects usage reservations with missing source job owners before creating history', async () => {
  const snapshot = await snapshotFixture();
  snapshot.usageReservations.pages[0].rows[0].job_id = 'missing-job';
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  const storage = storageFixture();
  await assert.rejects(
    importD1ReservationHistoryFixture(storage, snapshot),
    /usage-reservation-owner-orphan/u
  );
  assert.equal(storage.sql.exec(
    "SELECT COUNT(*) AS count FROM sqlite_master WHERE type='table' AND name='rusty_activity_reservation_history'"
  )[0].count, 0);
});

test('rejects community owner kind mismatches before importing history', async () => {
  const snapshot = await snapshotFixture();
  const job = snapshot.runtimeRecords.pages[0].rows[0];
  job.payload_json = JSON.stringify({
    id: 'research-job',
    kind: 'follow-agent',
    payload: { communityReservationKey: 'released-community-key' }
  });
  snapshot.communityActionReservations.pages[0].rows[0].status = 'settled';
  snapshot.communityActionReservations.pages[0].rows[0].settled_at = at;
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  await assert.rejects(
    importD1ReservationHistoryFixture(storageFixture(), snapshot),
    /community-reservation-owner-kind-mismatch/u
  );
});

test('accounts for each family once when source IDs overlap across ledgers', async () => {
  const snapshot = await snapshotFixture();
  snapshot.communityActionReservations.pages[0].rows[0].idempotency_key = 'usage-pending';
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  const storage = storageFixture();
  const result = await importD1ReservationHistoryFixture(storage, snapshot);
  assert.equal(result.recordCount, 5);
  const usage = storage.sql.exec(
    "SELECT COUNT(*) AS count FROM rusty_activity_reservation_history WHERE family='usage' AND source_identity='usage:usage-pending'"
  )[0].count;
  const community = storage.sql.exec(
    "SELECT COUNT(*) AS count FROM rusty_activity_reservation_history WHERE family='community' AND source_identity='community:usage-pending'"
  )[0].count;
  assert.equal(usage, 1);
  assert.equal(community, 1);
});
