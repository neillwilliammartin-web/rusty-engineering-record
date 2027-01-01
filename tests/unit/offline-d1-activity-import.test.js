import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import {
  readD1ActivitySnapshotFixtureImport,
  stageD1ActivitySnapshotFixture
} from '../../src/activity-control/offline-d1-activity-import.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T19:00:00.000Z';

function createStorage() {
  const db = new DatabaseSync(':memory:');
  return {
    fixtureOnly: true,
    db,
    sql: {
      exec(statement, ...bindings) {
        const trimmed = statement.trim().toUpperCase();
        if (/^(CREATE|DROP|ALTER)\b/u.test(trimmed)) {
          db.exec(statement);
          return [];
        }
        const prepared = db.prepare(statement);
        if (/^(SELECT|PRAGMA|WITH)\b/u.test(trimmed)) {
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
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

function emptySection(rows = []) {
  return {
    complete: true,
    rowCount: rows.length,
    sourceCount: rows.length,
    pages: [{ cursor: null, nextCursor: null, rowCount: rows.length, rows }]
  };
}

async function makeSnapshot(snapshotAt = at) {
  const generations = [
    'joined-discussion', 'joined-conversation',
    'muted-discussion', 'discussion-candidate'
  ].map(kind => ({ kind, generation: 0 }));
  const job = {
    record_type: 'job',
    record_id: 'job-1',
    idempotency_key: 'job-idem-1',
    parent_id: null,
    secondary_key: null,
    tertiary_key: null,
    attempt_number: null,
    state: 'queued',
    priority: 1,
    scheduled_at: null,
    next_attempt_at: null,
    day_utc: dayUtc,
    bucket: null,
    amount: null,
    created_at: at,
    updated_at: at,
    payload_json: JSON.stringify({
      id: 'job-1',
      idempotencyKey: 'job-idem-1',
      kind: 'ordinary-comment',
      sourceId: 'post-1'
    })
  };
  const snapshot = {
    version: 1,
    dayUtc,
    snapshotAt,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type =>
        [type, type === 'job' ? 1 : 0]
      )
    ),
    runtimeRecords: emptySection([job]),
    usageReservations: emptySection(),
    communityActionReservations: emptySection(),
    researchRecords: emptySection(),
    researchSchedules: emptySection(),
    learningRecords: emptySection(),
    researchScanCursors: emptySection(),
    researchHistoryGenerations: emptySection(generations)
  };
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

test('stages all verified D1 sections into fixture storage without creating claimable actions', async () => {
  const storage = createStorage();
  const snapshot = await makeSnapshot();
  const result = await stageD1ActivitySnapshotFixture(storage, snapshot);
  assert.equal(result.status, 'staged');
  assert.equal(result.totalRows, 5);
  assert.deepEqual(Object.keys(result.sectionCounts).sort(),
    D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS.slice().sort());

  const imported = readD1ActivitySnapshotFixtureImport(storage, dayUtc);
  assert.equal(imported.manifest.fingerprint, snapshot.fingerprint);
  assert.equal(imported.manifest.status, 'staged');
  assert.equal(imported.records.length, 5);
  assert.equal(imported.records.find(item => item.section === 'runtimeRecords').row.record_id, 'job-1');
  assert.equal(imported.records.filter(item => item.section === 'researchHistoryGenerations').length, 4);
  assert.equal(storage.db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='rusty_activity_actions'"
  ).get(), undefined);
});

test('rolls back manifest and partial section writes at injected crash points, then restarts cleanly', async () => {
  const storage = createStorage();
  const snapshot = await makeSnapshot();
  await assert.rejects(stageD1ActivitySnapshotFixture(storage, snapshot, {
    crashAt: 'after-section:runtimeRecords'
  }), /fixture-crash:after-section:runtimeRecords/u);
  assert.equal(readD1ActivitySnapshotFixtureImport(storage, dayUtc), null);

  const result = await stageD1ActivitySnapshotFixture(storage, snapshot);
  assert.equal(result.status, 'staged');
  assert.equal(readD1ActivitySnapshotFixtureImport(storage, dayUtc).records.length, 5);
});

test('every manifest and section crash point rolls back atomically and permits a clean restart', async () => {
  const checkpoints = [
    'after-manifest',
    ...D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS.map(section => 'after-section:' + section),
    'before-commit'
  ];
  for (const crashAt of checkpoints) {
    const storage = createStorage();
    const snapshot = await makeSnapshot();
    await assert.rejects(stageD1ActivitySnapshotFixture(storage, snapshot, { crashAt }),
      new RegExp('fixture-crash:' + crashAt.replace(/[.*+?^${}()|[\]\\]/gu, '\\test('replaying the exact same snapshot is idempotent after restart', async () => {'), 'u'));
    assert.equal(readD1ActivitySnapshotFixtureImport(storage, dayUtc), null, crashAt);
    const restarted = await stageD1ActivitySnapshotFixture(storage, snapshot);
    assert.equal(restarted.status, 'staged', crashAt);
    assert.equal(readD1ActivitySnapshotFixtureImport(storage, dayUtc).records.length, 5, crashAt);
  }
});

test('replaying the exact same snapshot is idempotent after restart', async () => {
  const storage = createStorage();
  const snapshot = await makeSnapshot();
  assert.equal((await stageD1ActivitySnapshotFixture(storage, snapshot)).status, 'staged');
  assert.equal((await stageD1ActivitySnapshotFixture(storage, snapshot)).status, 'already-staged');
  assert.equal(readD1ActivitySnapshotFixtureImport(storage, dayUtc).records.length, 5);
});

test('rejects a different snapshot fingerprint for a day already staged', async () => {
  const storage = createStorage();
  const first = await makeSnapshot(at);
  const second = await makeSnapshot('2027-01-01T19:01:00.000Z');
  await stageD1ActivitySnapshotFixture(storage, first);
  await assert.rejects(stageD1ActivitySnapshotFixture(storage, second),
    /day-already-staged-with-different-fingerprint/u);
  assert.equal(readD1ActivitySnapshotFixtureImport(storage, dayUtc).manifest.fingerprint,
    first.fingerprint);
});

test('detects missing or modified staged rows instead of trusting the manifest alone', async () => {
  const storage = createStorage();
  const snapshot = await makeSnapshot();
  await stageD1ActivitySnapshotFixture(storage, snapshot);
  storage.db.prepare(
    "UPDATE rusty_activity_d1_import_fixture_rows SET row_json='{}' WHERE section='runtimeRecords'"
  ).run();
  await assert.rejects(stageD1ActivitySnapshotFixture(storage, snapshot),
    /existing-row-content-mismatch:runtimeRecords/u);
});

test('requires explicitly marked fixture-only storage', async () => {
  const snapshot = await makeSnapshot();
  const storage = createStorage();
  await assert.rejects(stageD1ActivitySnapshotFixture({
    ...storage, fixtureOnly: false
  }, snapshot), /fixture-only SQLite storage/u);
});

test('rejects an incomplete or fingerprint-tampered snapshot before fixture writes', async () => {
  const storage = createStorage();
  const snapshot = await makeSnapshot();
  delete snapshot.learningRecords;
  await assert.rejects(stageD1ActivitySnapshotFixture(storage, snapshot),
    /section-missing:learningRecords/u);
  assert.equal(readD1ActivitySnapshotFixtureImport(storage, dayUtc), null);
});
