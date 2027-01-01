import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';
import { createD1ActivitySnapshotImportStore } from '../../src/activity-control/d1-activity-snapshot-import.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T18:55:00.000Z';

function fixtureStorage() {
  const db = new DatabaseSync(':memory:');
  return {
    db,
    crashAt: null,
    injectCrash(point) { this.crashAt = point; },
    sql: {
      exec(statement, ...bindings) {
        const trimmed = statement.trim().toUpperCase();
        if (/^(CREATE|DROP|ALTER)\\b/u.test(trimmed)) {
          db.exec(statement);
          return [];
        }
        const stmt = db.prepare(statement);
        if (/^(SELECT|PRAGMA|WITH)\\b/u.test(trimmed)) return stmt.all(...bindings);
        stmt.run(...bindings);
        return [];
      }
    },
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

async function emptySnapshot() {
  const snapshot = {
    version: 1,
    dayUtc,
    snapshotAt: at,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [type, 0])
    )
  };
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    const rows = section === 'researchHistoryGenerations'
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

test('stages every required ledger page and exposes the snapshot only after verified finalisation', async () => {
  const storage = fixtureStorage();
  const store = createD1ActivitySnapshotImportStore(storage);
  const snapshot = await emptySnapshot();
  assert.deepEqual(await store.begin(snapshot), { status: 'staging', alreadyStarted: false });
  assert.equal(store.getStatus(dayUtc).status, 'staging');
  await assert.rejects(store.readComplete(dayUtc), /snapshot-not-complete/u);
  await appendAll(store, snapshot);
  const final = await store.finalize({ dayUtc, fingerprint: snapshot.fingerprint, completedAt: at });
  assert.deepEqual(final, { status: 'complete', duplicate: false });
  const result = await store.readComplete(dayUtc);
  assert.equal(result.verification.status, 'verified');
  assert.equal(result.snapshot.fingerprint, snapshot.fingerprint);
  assert.equal(store.getStatus(dayUtc).status, 'complete');
});

test('replays identical pages idempotently and rejects conflicting page contents', async () => {
  const store = createD1ActivitySnapshotImportStore(fixtureStorage());
  const snapshot = await emptySnapshot();
  await store.begin(snapshot);
  const section = 'runtimeRecords';
  const page = snapshot[section].pages[0];
  assert.deepEqual(await store.appendPage({
    dayUtc, fingerprint: snapshot.fingerprint, section, pageIndex: 0, page
  }), { status: 'staging', duplicate: false });
  assert.deepEqual(await store.appendPage({
    dayUtc, fingerprint: snapshot.fingerprint, section, pageIndex: 0, page
  }), { status: 'staging', duplicate: true });
  await assert.rejects(store.appendPage({
    dayUtc, fingerprint: snapshot.fingerprint, section, pageIndex: 0,
    page: { ...page, nextCursor: 'conflict' }
  }), /page-does-not-match-manifest/u);
});

test('crash before a page commit rolls back and crash after commit is safely replayable', async () => {
  const storage = fixtureStorage();
  const store = createD1ActivitySnapshotImportStore(storage);
  const snapshot = await emptySnapshot();
  await store.begin(snapshot);
  const page = snapshot.runtimeRecords.pages[0];
  storage.injectCrash('before-commit');
  await assert.rejects(store.appendPage({
    dayUtc, fingerprint: snapshot.fingerprint, section: 'runtimeRecords', pageIndex: 0, page
  }), /injected-crash-before-commit/u);
  assert.equal(storage.db.prepare('SELECT COUNT(*) AS count FROM rusty_d1_snapshot_import_pages').get().count, 0);
  storage.injectCrash('after-commit');
  await assert.rejects(store.appendPage({
    dayUtc, fingerprint: snapshot.fingerprint, section: 'runtimeRecords', pageIndex: 0, page
  }), /injected-crash-after-commit/u);
  assert.deepEqual(await store.appendPage({
    dayUtc, fingerprint: snapshot.fingerprint, section: 'runtimeRecords', pageIndex: 0, page
  }), { status: 'staging', duplicate: true });
});

test('refuses finalisation with missing pages and refuses a different fingerprint for the same day', async () => {
  const store = createD1ActivitySnapshotImportStore(fixtureStorage());
  const snapshot = await emptySnapshot();
  await store.begin(snapshot);
  await assert.rejects(store.finalize({
    dayUtc, fingerprint: snapshot.fingerprint, completedAt: at
  }), /page-inventory-incomplete/u);
  const conflict = { ...snapshot, snapshotAt: '2027-01-01T18:56:00.000Z' };
  conflict.fingerprint = await fingerprintD1ActivitySnapshot(conflict);
  await assert.rejects(store.begin(conflict), /fingerprint-conflict/u);
});

test('completed import is immutable and finalisation replay is idempotent', async () => {
  const store = createD1ActivitySnapshotImportStore(fixtureStorage());
  const snapshot = await emptySnapshot();
  await store.begin(snapshot);
  await appendAll(store, snapshot);
  assert.deepEqual(await store.finalize({
    dayUtc, fingerprint: snapshot.fingerprint, completedAt: at
  }), { status: 'complete', duplicate: false });
  assert.deepEqual(await store.finalize({
    dayUtc, fingerprint: snapshot.fingerprint, completedAt: at
  }), { status: 'complete', duplicate: true });
  assert.deepEqual(await store.appendPage({
    dayUtc, fingerprint: snapshot.fingerprint, section: 'runtimeRecords',
    pageIndex: 0, page: snapshot.runtimeRecords.pages[0]
  }), { status: 'complete', duplicate: true });
});
