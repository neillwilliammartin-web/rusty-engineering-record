import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import { createD1ActivitySnapshotImportStore } from '../../src/activity-control/d1-activity-snapshot-import.js';
import {
  stageD1ActivitySnapshotFixture,
  verifyD1ActivitySnapshotFixtureImport
} from '../../src/activity-control/offline-d1-activity-import.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T18:55:00.000Z';

function storageFixture() {
  const db = new DatabaseSync(':memory:');
  return {
    fixtureOnly: true,
    db, crashAt: null,
    injectCrash(point) { this.crashAt = point; },
    sql: { exec(sql, ...values) {
      const statement = db.prepare(sql);
      if (/^(SELECT|PRAGMA|WITH)\b/iu.test(sql.trim())) return statement.all(...values);
      statement.run(...values);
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
  const runtimeRows = [{
    record_type: 'heartbeat_state', record_id: 'singleton',
    state: 'active', created_at: at, updated_at: at, day_utc: dayUtc,
    payload_json: JSON.stringify({ activeRun: null, nextHeartbeatAt: at })
  }];
  const snapshot = {
    version: 1, dayUtc, snapshotAt: at,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type =>
        [type, type === 'heartbeat_state' ? 1 : 0])
    )
  };
  for (const name of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    const data = name === 'researchHistoryGenerations'
      ? ['joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate']
        .map(kind => ({ kind, generation: 0 }))
      : name === 'runtimeRecords' ? runtimeRows : [];
    snapshot[name] = {
      complete: true, rowCount: data.length, sourceCount: data.length,
      pages: [{ cursor: null, nextCursor: null, rowCount: data.length, rows: data }]
    };
  }
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

async function appendAll(store, snapshot) {
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    for (let pageIndex = 0; pageIndex < snapshot[section].pages.length; pageIndex += 1) {
      await store.appendPage({
        dayUtc, fingerprint: snapshot.fingerprint, section, pageIndex,
        page: snapshot[section].pages[pageIndex]
      });
    }
  }
}

test('stages all required ledger pages and only exposes a fully verified snapshot', async () => {
  const store = createD1ActivitySnapshotImportStore(storageFixture());
  const snapshot = await snapshotFixture();
  assert.deepEqual(await store.begin(snapshot), { status: 'staging', alreadyStarted: false });
  await assert.rejects(store.readComplete(dayUtc), /snapshot-not-complete/u);
  await appendAll(store, snapshot);
  assert.deepEqual(await store.finalize({
    dayUtc, fingerprint: snapshot.fingerprint, completedAt: at
  }), { status: 'complete', duplicate: false });
  const readback = await store.readComplete(dayUtc);
  assert.equal(readback.verification.status, 'verified');
  assert.equal(readback.snapshot.fingerprint, snapshot.fingerprint);
  assert.deepEqual(readback.snapshot.runtimeRecords.pages[0].rows,
    snapshot.runtimeRecords.pages[0].rows);
});

test('identical page retries are idempotent and conflicting page contents fail closed', async () => {
  const store = createD1ActivitySnapshotImportStore(storageFixture());
  const snapshot = await snapshotFixture();
  await store.begin(snapshot);
  const page = snapshot.runtimeRecords.pages[0];
  const args = { dayUtc, fingerprint: snapshot.fingerprint, section: 'runtimeRecords', pageIndex: 0, page };
  assert.deepEqual(await store.appendPage(args), { status: 'staging', duplicate: false });
  assert.deepEqual(await store.appendPage(args), { status: 'staging', duplicate: true });
  await assert.rejects(store.appendPage({
    ...args, page: { ...page, nextCursor: 'different' }
  }), /page-does-not-match-manifest/u);
});

test('crashes before commit roll back; crashes after commit can be replayed safely', async () => {
  const storage = storageFixture();
  const store = createD1ActivitySnapshotImportStore(storage);
  const snapshot = await snapshotFixture();
  await store.begin(snapshot);
  const args = {
    dayUtc, fingerprint: snapshot.fingerprint, section: 'runtimeRecords',
    pageIndex: 0, page: snapshot.runtimeRecords.pages[0]
  };
  storage.injectCrash('before-commit');
  await assert.rejects(store.appendPage(args), /injected-crash-before-commit/u);
  assert.equal(storage.db.prepare('SELECT COUNT(*) AS count FROM rusty_d1_snapshot_import_pages').get().count, 0);
  storage.injectCrash('after-commit');
  await assert.rejects(store.appendPage(args), /injected-crash-after-commit/u);
  assert.deepEqual(await store.appendPage(args), { status: 'staging', duplicate: true });
});

test('missing pages and a different source fingerprint prevent completion or reseeding', async () => {
  const store = createD1ActivitySnapshotImportStore(storageFixture());
  const snapshot = await snapshotFixture();
  await store.begin(snapshot);
  await assert.rejects(store.finalize({
    dayUtc, fingerprint: snapshot.fingerprint, completedAt: at
  }), /page-inventory-incomplete/u);
  const changed = { ...snapshot, snapshotAt: '2027-01-01T18:56:00.000Z' };
  changed.fingerprint = await fingerprintD1ActivitySnapshot(changed);
  await assert.rejects(store.begin(changed), /fingerprint-conflict/u);
});

test('completed imports are immutable and finalisation replay is idempotent', async () => {
  const store = createD1ActivitySnapshotImportStore(storageFixture());
  const snapshot = await snapshotFixture();
  await store.begin(snapshot);
  await appendAll(store, snapshot);
  const args = { dayUtc, fingerprint: snapshot.fingerprint, completedAt: at };
  assert.deepEqual(await store.finalize(args), { status: 'complete', duplicate: false });
  assert.deepEqual(await store.finalize(args), { status: 'complete', duplicate: true });
  assert.deepEqual(await store.appendPage({
    dayUtc, fingerprint: snapshot.fingerprint, section: 'runtimeRecords',
    pageIndex: 0, page: snapshot.runtimeRecords.pages[0]
  }), { status: 'complete', duplicate: true });
});

test('rejects an import above its byte ceiling before creating a staging manifest', async () => {
  const storage = storageFixture();
  const store = createD1ActivitySnapshotImportStore(storage);
  const snapshot = await snapshotFixture();
  await assert.rejects(store.begin(snapshot, { maxSnapshotBytes: 1 }),
    /snapshot-byte-limit-exceeded/u);
  assert.equal(store.getStatus(dayUtc).status, 'not-started');
});

test('rejects a snapshot above its byte ceiling before creating an import manifest', async () => {
  const storage = storageFixture();
  const store = createD1ActivitySnapshotImportStore(storage);
  const snapshot = await snapshotFixture();
  snapshot.runtimeRecords.pages[0].rows[0].payload_json = JSON.stringify({
    activeRun: null, nextHeartbeatAt: at, fixturePadding: 'x'.repeat(2048)
  });
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  await assert.rejects(
    store.begin(snapshot, { maxSnapshotBytes: 1024 }),
    /snapshot-byte-limit-exceeded/u
  );
  assert.equal(storage.sql.exec(
    'SELECT COUNT(*) AS count FROM rusty_d1_snapshot_imports'
  )[0].count, 0);
});

test('requires explicitly marked fixture-only storage', () => {
  const storage = storageFixture();
  storage.fixtureOnly = false;
  assert.throws(() => createD1ActivitySnapshotImportStore(storage),
    /fixture-only SQLite storage/u);
});

test('begin and finalise recover safely from crashes on both sides of their commits', async () => {
  const storage = storageFixture();
  const store = createD1ActivitySnapshotImportStore(storage);
  const snapshot = await snapshotFixture();

  storage.injectCrash('before-commit');
  await assert.rejects(store.begin(snapshot), /injected-crash-before-commit/u);
  assert.equal(store.getStatus(dayUtc).status, 'not-started');

  storage.injectCrash('after-commit');
  await assert.rejects(store.begin(snapshot), /injected-crash-after-commit/u);
  assert.deepEqual(await store.begin(snapshot), { status: 'staging', alreadyStarted: true });

  await appendAll(store, snapshot);
  const args = { dayUtc, fingerprint: snapshot.fingerprint, completedAt: at };

  storage.injectCrash('before-commit');
  await assert.rejects(store.finalize(args), /injected-crash-before-commit/u);
  assert.equal(store.getStatus(dayUtc).status, 'staging');

  storage.injectCrash('after-commit');
  await assert.rejects(store.finalize(args), /injected-crash-after-commit/u);
  assert.equal(store.getStatus(dayUtc).status, 'complete');
  assert.deepEqual(await store.finalize(args), { status: 'complete', duplicate: true });
  assert.equal((await store.readComplete(dayUtc)).verification.status, 'verified');
});

test('one-shot fixture staging verifies the complete stored snapshot and every row on readback', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  const staged = await stageD1ActivitySnapshotFixture(storage, snapshot);
  assert.equal(staged.status, 'staged');
  const verified = await verifyD1ActivitySnapshotFixtureImport(storage, dayUtc);
  assert.equal(verified.status, 'verified');
  assert.equal(verified.fingerprint, snapshot.fingerprint);
  assert.equal(verified.totalRows, 5);
  storage.sql.exec(
    "UPDATE rusty_activity_d1_import_fixture_rows SET row_json='{}' WHERE section='researchHistoryGenerations'"
  );
  await assert.rejects(
    verifyD1ActivitySnapshotFixtureImport(storage, dayUtc),
    /stored-row-content-mismatch:researchHistoryGenerations/u
  );
});

test('fixture readback rejects manifest tampering and extra staged rows', async () => {
  const manifestStorage = storageFixture();
  const snapshot = await snapshotFixture();
  await stageD1ActivitySnapshotFixture(manifestStorage, snapshot);
  manifestStorage.sql.exec(
    "UPDATE rusty_activity_d1_import_fixture_manifest SET snapshot_json='{}' WHERE day_utc=?",
    dayUtc
  );
  await assert.rejects(
    verifyD1ActivitySnapshotFixtureImport(manifestStorage, dayUtc),
    /d1-activity-snapshot-/u
  );

  const extraRowStorage = storageFixture();
  await stageD1ActivitySnapshotFixture(extraRowStorage, snapshot);
  extraRowStorage.sql.exec(
    'INSERT INTO rusty_activity_d1_import_fixture_rows(day_utc,fingerprint,section,record_key,row_json) VALUES(?,?,?,?,?)',
    dayUtc, snapshot.fingerprint, 'runtimeRecords', 'unexpected-extra-row', '{}'
  );
  await assert.rejects(
    verifyD1ActivitySnapshotFixtureImport(extraRowStorage, dayUtc),
    /stored-total-row-count-mismatch/u
  );
});


test('one-shot fixture staging rolls back every injected pre-commit crash and safely replays a post-commit crash', async () => {
  const snapshot = await snapshotFixture();
  const checkpoints = [
    'after-manifest',
    ...D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS.map(section => 'after-section:' + section),
    'before-commit'
  ];
  for (const crashAt of checkpoints) {
    const storage = storageFixture();
    await assert.rejects(
      stageD1ActivitySnapshotFixture(storage, snapshot, { crashAt }),
      new RegExp('fixture-crash:' + crashAt.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'), 'u')
    );
    assert.equal(await verifyD1ActivitySnapshotFixtureImport(storage, dayUtc).then(
      result => result.status
    ), 'missing');
  }

  const storage = storageFixture();
  storage.injectCrash('after-commit');
  await assert.rejects(
    stageD1ActivitySnapshotFixture(storage, snapshot),
    /injected-crash-after-commit/u
  );
  const replay = await stageD1ActivitySnapshotFixture(storage, snapshot);
  assert.equal(replay.status, 'already-staged');
  assert.equal((await verifyD1ActivitySnapshotFixtureImport(storage, dayUtc)).status, 'verified');
});

test('one-shot fixture staging refuses a different fingerprint for an already staged UTC day', async () => {
  const storage = storageFixture();
  const snapshot = await snapshotFixture();
  await stageD1ActivitySnapshotFixture(storage, snapshot);
  const changed = await snapshotFixture();
  changed.runtimeRecords.pages[0].rows[0].payload_json = JSON.stringify({
    activeRun: null, nextHeartbeatAt: at, changed: true
  });
  changed.fingerprint = await fingerprintD1ActivitySnapshot(changed);
  await assert.rejects(
    stageD1ActivitySnapshotFixture(storage, changed),
    /day-already-staged-with-different-fingerprint/u
  );
});
