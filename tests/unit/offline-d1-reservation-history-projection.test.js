import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import { projectD1ReservationHistoryFixture } from '../../src/activity-control/offline-d1-reservation-history-projection.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T21:30:00.000Z';

function page(rows = []) {
  return { complete: true, rowCount: rows.length, sourceCount: rows.length,
    pages: [{ cursor: null, nextCursor: null, rowCount: rows.length, rows }] };
}

function job(id, payload = {}, kind = 'research') {
  return {
    record_type: 'job', record_id: id, idempotency_key: null, parent_id: null,
    secondary_key: null, tertiary_key: null, attempt_number: null,
    state: 'completed', priority: null, scheduled_at: null, next_attempt_at: null,
    day_utc: dayUtc, bucket: null, amount: null, created_at: at, updated_at: at,
    payload_json: JSON.stringify({ id, kind, payload })
  };
}

async function snapshotFixture() {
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
  snapshot.runtimeRecords = page([
    job('usage-owner'),
    job('community-owner', { communityReservationKey: 'community-1' }, 'thread-participation')
  ]);
  snapshot.recordTypeInventory.job = 2;
  snapshot.usageReservations = page([{
    id: 'shared-id', bucket: 'aiCommunityWriting',
    chain_json: '["aiCommunityWriting"]', estimate: 37.5, actual: null,
    job_id: 'usage-owner', day_utc: dayUtc, status: 'pending',
    created_at: at, updated_at: at, usage_source: null,
    source_extension: { preserved: true }
  }]);
  snapshot.communityActionReservations = page([
    {
      idempotency_key: 'shared-id', day_utc: dayUtc,
      bucket: 'ordinary_comment', action_type: 'thread-participation',
      amount: 1, status: 'released', created_at: at, updated_at: at,
      settled_at: null, source_extension: 'released-kept'
    },
    {
      idempotency_key: 'community-1', day_utc: dayUtc,
      bucket: 'ordinary_comment', action_type: 'thread-participation',
      amount: 1, status: 'released', created_at: at, updated_at: at,
      settled_at: null, source_extension: 'released-with-owner-kept'
    }
  ]);
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

function storageFixture(db = new DatabaseSync(':memory:')) {
  return {
    fixtureOnly: true,
    db,
    crashAt: null,
    injectCrash(point) { this.crashAt = point; },
    sql: { exec(statement, ...bindings) {
      const trimmed = statement.trim();
      if (/^(SELECT|PRAGMA|WITH)\b/iu.test(trimmed)) {
        return db.prepare(statement).all(...bindings);
      }
      return db.prepare(statement).run(...bindings);
    } },
    transactionSync(callback) {
      db.exec('BEGIN IMMEDIATE');
      let result;
      try {
        result = callback();
        if (this.crashAt === 'before-commit') {
          this.crashAt = null;
          throw new Error('injected-crash-before-commit');
        }
        db.exec('COMMIT');
      } catch (error) {
        try { db.exec('ROLLBACK'); } catch {}
        throw error;
      }
      if (this.crashAt === 'after-commit') {
        this.crashAt = null;
        throw new Error('injected-crash-after-commit');
      }
      return result;
    }
  };
}

const TABLES = [
  'rusty_activity_reservation_usage_history',
  'rusty_activity_reservation_community_history'
];

test('atomically imports both reservation families as inert history and preserves type-qualified identity', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  const result = await projectD1ReservationHistoryFixture(storage, snapshot);
  assert.equal(result.status, 'imported');
  assert.equal(result.recordCount, 3);
  assert.equal(storage.sql.exec('SELECT COUNT(*) AS count FROM rusty_activity_reservation_history_imports')[0].count, 1);
  assert.equal(storage.sql.exec('SELECT COUNT(*) AS count FROM rusty_activity_reservation_usage_history')[0].count, 1);
  assert.equal(storage.sql.exec('SELECT COUNT(*) AS count FROM rusty_activity_reservation_community_history')[0].count, 2);
  assert.equal(storage.sql.exec("SELECT identity FROM rusty_activity_reservation_usage_history")[0].identity, 'shared-id');
  assert.deepEqual(storage.sql.exec('SELECT identity,state,owner_job_id FROM rusty_activity_reservation_community_history ORDER BY identity')
    .map(row => ({ ...row })), [
      { identity: 'community-1', state: 'released', owner_job_id: 'community-owner' },
      { identity: 'shared-id', state: 'released', owner_job_id: null }
    ]);
  const source = JSON.parse(storage.sql.exec("SELECT source_row_json FROM rusty_activity_reservation_usage_history")[0].source_row_json);
  assert.equal(source.estimate, 37.5);
  assert.equal(source.source_extension.preserved, true);
});

test('exact replay is idempotent and conflicting day fingerprint is rejected', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  assert.equal((await projectD1ReservationHistoryFixture(storage, snapshot)).status, 'imported');
  assert.equal((await projectD1ReservationHistoryFixture(storage, snapshot)).status, 'already-imported');
  const changed = await snapshotFixture();
  changed.snapshotAt = '2027-01-01T21:31:00.000Z';
  changed.fingerprint = await fingerprintD1ActivitySnapshot(changed);
  await assert.rejects(projectD1ReservationHistoryFixture(storage, changed),
    /day-fingerprint-conflict/u);
});

test('all pre-commit crash points roll back manifest and both reservation families', async () => {
  const snapshot = await snapshotFixture();
  for (const crashAt of ['after-manifest', 'after-usage', 'after-community', 'before-commit']) {
    const storage = storageFixture();
    await assert.rejects(projectD1ReservationHistoryFixture(storage, snapshot, { crashAt }),
      new RegExp('fixture-crash:' + crashAt, 'u'));
    for (const table of ['rusty_activity_reservation_history_imports', ...TABLES]) {
      assert.equal(storage.sql.exec('SELECT COUNT(*) AS count FROM ' + table)[0].count, 0);
    }
  }
});

test('post-commit crash is recovered by fresh adapter reconstruction and exact replay', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  storage.injectCrash('after-commit');
  await assert.rejects(projectD1ReservationHistoryFixture(storage, snapshot),
    /injected-crash-after-commit/u);
  const restarted = storageFixture(storage.db);
  assert.equal((await projectD1ReservationHistoryFixture(restarted, snapshot)).status,
    'already-imported');
  assert.equal(restarted.sql.exec('SELECT COUNT(*) AS count FROM rusty_activity_reservation_usage_history')[0].count, 1);
  assert.equal(restarted.sql.exec('SELECT COUNT(*) AS count FROM rusty_activity_reservation_community_history')[0].count, 2);
});

test('rejects non-fixture storage and a second snapshot day', async () => {
  const snapshot = await snapshotFixture();
  const notFixture = storageFixture();
  notFixture.fixtureOnly = false;
  await assert.rejects(projectD1ReservationHistoryFixture(notFixture, snapshot),
    /fixture-only SQLite storage/u);

  const storage = storageFixture();
  await projectD1ReservationHistoryFixture(storage, snapshot);
  const nextDay = await snapshotFixture();
  nextDay.dayUtc = '2027-01-02';
  nextDay.snapshotAt = '2027-01-02T00:00:00.000Z';
  for (const row of nextDay.runtimeRecords.pages.flatMap(item => item.rows)) row.day_utc = nextDay.dayUtc;
  for (const section of ['usageReservations', 'communityActionReservations']) {
    for (const row of nextDay[section].pages.flatMap(item => item.rows)) row.day_utc = nextDay.dayUtc;
  }
  nextDay.fingerprint = await fingerprintD1ActivitySnapshot(nextDay);
  await assert.rejects(projectD1ReservationHistoryFixture(storage, nextDay),
    /different-day-import-already-present/u);
});
