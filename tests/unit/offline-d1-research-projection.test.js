import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import { projectD1ResearchSectionsFixture } from '../../src/activity-control/offline-d1-research-projection.js';
import { ResearchLedgerStore } from '../../src/activity-control/research-ledger-store.js';
import { ResearchRecordStore } from '../../src/activity-control/research-record-store.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T21:00:00.000Z';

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
      db.prepare(statement).run(...bindings);
      return [];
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

async function snapshotFixture() {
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
    let rows = [];
    if (section === 'runtimeRecords') {
      rows = [{
        record_type: 'heartbeat_state', record_id: 'singleton',
        idempotency_key: null, parent_id: null, secondary_key: null,
        tertiary_key: null, attempt_number: null, state: 'active',
        priority: null, scheduled_at: null, next_attempt_at: null,
        day_utc: dayUtc, bucket: null, amount: null,
        created_at: at, updated_at: at,
        payload_json: JSON.stringify({ activeRun: null, nextHeartbeatAt: at })
      }];
    } else if (section === 'researchRecords') {
      rows = [{
        id: 'research-1', kind: 'joined-conversation', lane: 'moltbook',
        subject_id: 'post-1', created_at: at, updated_at: at,
        payload_json: JSON.stringify({ id: 'research-1', title: 'Fixture record' })
      }];
    } else if (section === 'researchSchedules') {
      rows = [{ name: 'discussion', next_at: '2027-01-01T22:00:00.000Z' }];
    } else if (section === 'learningRecords') {
      rows = [{
        id: 'learning-1', post_id: 'post-1', observed_at: at, score: 0.75,
        payload_json: JSON.stringify({ id: 'learning-1', postId: 'post-1', observedAt: at, score: 0.75 })
      }];
    } else if (section === 'researchScanCursors') {
      rows = [{
        cursor_id: 'cursor-1', scan_type: 'joined-conversation', version: 4,
        status: 'deferred', claim_token: null, claim_expires_at: null,
        state_json: JSON.stringify({ afterId: 'post-9', retryAt: at }),
        created_at: at, updated_at: at
      }];
    } else if (section === 'researchHistoryGenerations') {
      rows = [
        { kind: 'joined-discussion', generation: 2 },
        { kind: 'joined-conversation', generation: 12 },
        { kind: 'muted-discussion', generation: 0 },
        { kind: 'discussion-candidate', generation: 7 }
      ];
    }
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

test('projects all five research sections atomically and verifies every target field', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  const result = await projectD1ResearchSectionsFixture(storage, snapshot);
  assert.equal(result.status, 'imported');
  assert.deepEqual(result.sectionCounts, {
    researchRecords: 1,
    researchSchedules: 1,
    learningRecords: 1,
    researchScanCursors: 1,
    researchHistoryGenerations: 4
  });
  assert.deepEqual({ ...storage.sql.exec(
    'SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records'
  )[0] }, snapshot.researchRecords.pages[0].rows[0]);
  assert.deepEqual({ ...storage.sql.exec(
    'SELECT name,next_at FROM rusty_activity_research_schedules'
  )[0] }, snapshot.researchSchedules.pages[0].rows[0]);
  assert.deepEqual({ ...storage.sql.exec(
    'SELECT id,post_id,observed_at,score,payload_json FROM rusty_activity_learning_records'
  )[0] }, snapshot.learningRecords.pages[0].rows[0]);
  assert.deepEqual({ ...storage.sql.exec(
    'SELECT cursor_id,scan_type,version,status,claim_token,claim_expires_at,state_json,created_at,updated_at FROM rusty_activity_research_scan_cursors'
  )[0] }, snapshot.researchScanCursors.pages[0].rows[0]);
  assert.deepEqual(storage.sql.exec(
    'SELECT kind,generation FROM rusty_activity_research_history_generations ORDER BY kind'
  ).map(row => ({ ...row })), snapshot.researchHistoryGenerations.pages[0].rows.slice().sort((a,b)=>a.kind.localeCompare(b.kind)));
  assert.equal(storage.sql.exec(
    'SELECT COUNT(*) AS count FROM rusty_activity_research_projection_imports'
  )[0].count, 1);
});

test('projected rows are readable through the actual stores and retain D1 generation mutation semantics', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  await projectD1ResearchSectionsFixture(storage, snapshot);

  const records = new ResearchRecordStore(storage);
  const ledgers = new ResearchLedgerStore(storage);
  assert.deepEqual(records.get('research-1'), JSON.parse(snapshot.researchRecords.pages[0].rows[0].payload_json));
  assert.equal(records.getGeneration('joined-discussion'), 2);
  assert.equal(records.getGeneration('joined-conversation'), 12);
  assert.equal(ledgers.getSchedule('discussion'), '2027-01-01T22:00:00.000Z');
  assert.deepEqual(ledgers.getLearningRecord('learning-1'),
    JSON.parse(snapshot.learningRecords.pages[0].rows[0].payload_json));
  assert.deepEqual(ledgers.getScanCursor('cursor-1'), {
    cursorId: 'cursor-1', scanType: 'joined-conversation', version: 4,
    status: 'deferred', claimToken: null, claimExpiresAt: null,
    stateJson: JSON.stringify({ afterId: 'post-9', retryAt: at }),
    createdAt: at, updatedAt: at
  });
  assert.equal(ledgers.getHistoryGeneration('discussion-candidate'), 7);

  records.save({
    id: 'research-2', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'post-2', createdAt: at, updatedAt: at, title: 'inserted'
  });
  assert.equal(records.getGeneration('joined-conversation'), 13);
  records.save({
    id: 'research-2', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'post-2', createdAt: at, updatedAt: '2027-01-01T21:01:00.000Z',
    title: 'updated'
  });
  assert.equal(records.getGeneration('joined-conversation'), 14);
  records.save({
    id: 'research-2', kind: 'joined-discussion', lane: 'moltbook',
    subjectId: 'post-2', createdAt: at, updatedAt: '2027-01-01T21:02:00.000Z',
    title: 'kind changed'
  });
  assert.equal(records.getGeneration('joined-conversation'), 15);
  assert.equal(records.getGeneration('joined-discussion'), 3);
  assert.equal(records.delete('research-2'), true);
  assert.equal(records.getGeneration('joined-discussion'), 4);
});

test('all pre-commit crash points roll back every research table and the manifest', async () => {
  const snapshot = await snapshotFixture();
  const checkpoints = [
    'after-manifest', 'after-researchRecords', 'after-researchSchedules',
    'after-learningRecords', 'after-researchScanCursors',
    'after-researchHistoryGenerations', 'before-commit'
  ];
  for (const crashAt of checkpoints) {
    const storage = storageFixture();
    await assert.rejects(
      projectD1ResearchSectionsFixture(storage, snapshot, { crashAt }),
      new RegExp('fixture-crash:' + crashAt, 'u')
    );
    for (const table of [
      'rusty_activity_research_records', 'rusty_activity_research_schedules',
      'rusty_activity_learning_records', 'rusty_activity_research_scan_cursors',
      'rusty_activity_research_projection_imports'
    ]) {
      assert.equal(storage.sql.exec('SELECT COUNT(*) AS count FROM ' + table)[0].count, 0);
    }
    assert.deepEqual(
      storage.sql.exec('SELECT kind,generation FROM rusty_activity_research_history_generations ORDER BY kind')
        .map(row => row.generation),
      [0, 0, 0, 0]
    );
  }
});

test('post-commit crash is recovered by exact replay; tampering and a different fingerprint fail closed', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  storage.injectCrash('after-commit');
  await assert.rejects(projectD1ResearchSectionsFixture(storage, snapshot),
    /injected-crash-after-commit/u);

  // Recreate the storage adapter and stores around the same durable database,
  // modelling a fresh Durable Object instance after the committed transaction.
  const restartedStorage = storageFixture(storage.db);
  assert.equal((await projectD1ResearchSectionsFixture(restartedStorage, snapshot)).status,
    'already-imported');
  const restartedRecords = new ResearchRecordStore(restartedStorage);
  const restartedLedgers = new ResearchLedgerStore(restartedStorage);
  assert.deepEqual(restartedRecords.get('research-1'),
    JSON.parse(snapshot.researchRecords.pages[0].rows[0].payload_json));
  assert.equal(restartedLedgers.getSchedule('discussion'),
    '2027-01-01T22:00:00.000Z');
  assert.deepEqual(restartedLedgers.getLearningRecord('learning-1'),
    JSON.parse(snapshot.learningRecords.pages[0].rows[0].payload_json));
  assert.equal(restartedLedgers.getScanCursor('cursor-1').version, 4);
  assert.equal(restartedLedgers.getHistoryGeneration('discussion-candidate'), 7);

  restartedStorage.sql.exec(
    "UPDATE rusty_activity_research_records SET lane='tampered' WHERE id='research-1'"
  );
  await assert.rejects(projectD1ResearchSectionsFixture(restartedStorage, snapshot),
    /readback-row-mismatch:researchRecords/u);

  const different = await snapshotFixture();
  different.snapshotAt = '2027-01-01T21:01:00.000Z';
  different.fingerprint = await fingerprintD1ActivitySnapshot(different);
  await assert.rejects(projectD1ResearchSectionsFixture(storage, different),
    /day-fingerprint-conflict/u);
});

test('rejects non-fixture storage and non-empty target tables', async () => {
  const snapshot = await snapshotFixture();
  const storage = storageFixture();
  storage.fixtureOnly = false;
  await assert.rejects(projectD1ResearchSectionsFixture(storage, snapshot),
    /fixture-only SQLite storage/u);

  const other = storageFixture();
  await projectD1ResearchSectionsFixture(other, snapshot);
  const clean = storageFixture();
  clean.sql.exec('CREATE TABLE rusty_activity_research_records (id TEXT PRIMARY KEY, kind TEXT NOT NULL, lane TEXT NOT NULL, subject_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, payload_json TEXT NOT NULL)');
  clean.sql.exec("INSERT INTO rusty_activity_research_records VALUES('existing','kind','lane',NULL,?,?, '{}')", at, at);
  await assert.rejects(projectD1ResearchSectionsFixture(clean, snapshot),
    /target-not-empty:researchRecords/u);
});

test('rejects a second-day projection into the single-snapshot target', async () => {
  const storage = storageFixture();
  const first = await snapshotFixture();
  await projectD1ResearchSectionsFixture(storage, first);
  const nextDay = await snapshotFixture();
  nextDay.dayUtc = '2027-01-02';
  nextDay.snapshotAt = '2027-01-02T00:00:00.000Z';
  for (const row of nextDay.runtimeRecords.pages.flatMap(page => page.rows)) {
    row.day_utc = '2027-01-02';
  }
  nextDay.fingerprint = await fingerprintD1ActivitySnapshot(nextDay);
  await assert.rejects(projectD1ResearchSectionsFixture(storage, nextDay),
    /different-day-import-already-present/u);
});

test('rejects non-zero pre-existing history generations rather than overwriting them', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  storage.sql.exec(
    "CREATE TABLE rusty_activity_research_history_generations (kind TEXT PRIMARY KEY, generation INTEGER NOT NULL CHECK(generation >= 0))"
  );
  for (const kind of ['joined-discussion','joined-conversation','muted-discussion','discussion-candidate']) {
    storage.sql.exec(
      'INSERT INTO rusty_activity_research_history_generations(kind,generation) VALUES(?,?)',
      kind, kind === 'joined-conversation' ? 3 : 0
    );
  }
  await assert.rejects(projectD1ResearchSectionsFixture(storage, snapshot),
    /generation-target-not-empty-or-inventory-conflict/u);
  assert.equal(storage.sql.exec(
    "SELECT generation FROM rusty_activity_research_history_generations WHERE kind='joined-conversation'"
  )[0].generation, 3);
});
