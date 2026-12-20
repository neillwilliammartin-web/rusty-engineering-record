import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  buildMigration0009OfflineSnapshot,
  generateMigration0009OfflineRestoreSql,
  migration0009SnapshotSha256
} from '../../scripts/lib/migration-0009-offline-snapshot.mjs';

const migration = readFileSync(new URL('../../migrations/0009_error_classification_public_readback_fix.sql', import.meta.url), 'utf8');

function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE rusty_runtime_records (
      record_type TEXT NOT NULL, record_id TEXT NOT NULL, payload_json TEXT NOT NULL,
      PRIMARY KEY(record_type, record_id)
    );
    CREATE TABLE rusty_error_classifications (
      record_type TEXT NOT NULL, event_record_id TEXT NOT NULL, heartbeat_id TEXT NOT NULL,
      error_code TEXT NOT NULL, error_description TEXT NOT NULL, error_category TEXT NOT NULL,
      severity TEXT NOT NULL, retryable INTEGER NOT NULL, source_error_code TEXT,
      source_reason TEXT, classified_at TEXT NOT NULL,
      PRIMARY KEY(record_type, event_record_id)
    );
  `);
  const cases = [
    ['profile', { type: 'profile-check-unavailable' }, 'RST-PUB-002', 'configuration'],
    ['worker', { type: 'worker-step-failed' }, 'RST-RUN-001', 'runtime'],
    ['research', { type: 'research-profile-failed' }, 'RST-RUN-001', 'network'],
    ['provider', { type: 'worker-step-finished', details: { reason: 'ai-post-ai-provider-error' } }, 'RST-AI-001', 'network'],
    ['unknown', { type: 'error-detected' }, 'RST-UNK-001', 'network'],
    ['unrelated', { type: 'unrelated-historical-event' }, 'RST-UNK-001', 'network']
  ];
  const insertEvent = db.prepare('INSERT INTO rusty_runtime_records VALUES (?, ?, ?)');
  const insertClass = db.prepare(`
    INSERT INTO rusty_error_classifications VALUES
      ('heartbeat_event', ?, 'hb-fixture', ?, ?, ?, 'error', 0, ?, ?, '2026-12-20T00:00:00.000Z')
  `);
  for (const [id, event, code, category] of cases) {
    const payload = JSON.stringify({ id, heartbeatId: 'hb-fixture', ...event,
      details: { ...(event.details || {}), errorCode: 'Bearer secret', reason: event.details?.reason ?? 'token=unsafe' } });
    insertEvent.run('heartbeat_event', id, payload);
    insertClass.run(id, code, "Owner's original description", category, 'Bearer secret', 'token=unsafe');
  }
  return db;
}

function rows(db) {
  return db.prepare(`
    SELECT record_type, event_record_id, heartbeat_id, error_code, error_description,
      error_category, severity, retryable, source_error_code, source_reason, classified_at
    FROM rusty_error_classifications ORDER BY record_type, event_record_id
  `).all();
}

test('migration 0009 offline snapshot covers all six update scopes and deduplicates keys', () => {
  const db = fixture();
  const first = buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'offline-fixture:migration-0009-scope',
    exportedAt: '2026-12-20T00:00:00.000Z'
  });
  const second = buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'offline-fixture:migration-0009-scope',
    exportedAt: '2026-12-20T00:00:00.000Z'
  });
  assert.equal(first.manifest.snapshotSha256, second.manifest.snapshotSha256);
  assert.equal(first.manifest.rowCount, 6);
  assert.deepEqual(first.manifest.groupCounts, {
    profileReadback: 1,
    workerStepFailed: 1,
    researchFailed: 1,
    aiProviderFailed: 1,
    unknownErrorDetected: 1,
    broadSourceMetadata: 6
  });
  assert.equal(new Set(first.snapshot.rows.map(row => row.event_record_id)).size, 6);
  assert.equal(first.snapshot.rows[0].error_description, "Owner's original description");
  db.close();
});

test('offline restore SQL round-trips all migration 0009 changed fields and preserves evidence', () => {
  const db = fixture();
  const before = rows(db);
  const payloadsBefore = db.prepare(
    'SELECT record_id, payload_json FROM rusty_runtime_records ORDER BY record_id'
  ).all();
  const { snapshot, manifest } = buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'offline-fixture:migration-0009-restore',
    exportedAt: '2026-12-20T00:00:00.000Z'
  });

  db.exec(migration);
  assert.notDeepEqual(rows(db), before);
  db.exec(generateMigration0009OfflineRestoreSql(snapshot, { expectedSha256: manifest.snapshotSha256 }));
  assert.deepEqual(rows(db), before);
  assert.deepEqual(db.prepare(
    'SELECT record_id, payload_json FROM rusty_runtime_records ORDER BY record_id'
  ).all(), payloadsBefore);
  db.close();
});

test('offline restore aborts when a snapshotted classification row is missing', () => {
  const db = fixture();
  const { snapshot, manifest } = buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'offline-fixture:missing-restore-target',
    exportedAt: '2026-12-20T00:00:00.000Z'
  });
  db.exec(migration);
  db.prepare("DELETE FROM rusty_error_classifications WHERE record_type = 'heartbeat_event' AND event_record_id = 'profile'").run();

  assert.throws(
    () => db.exec(generateMigration0009OfflineRestoreSql(snapshot, { expectedSha256: manifest.snapshotSha256 })),
    /CHECK constraint failed/
  );
  assert.equal(db.isTransaction, true, 'failed guarded restore must remain uncommitted');
  db.exec('ROLLBACK;');
  db.close();
});

test('offline snapshot refuses file-backed SQLite databases', () => {
  const directory = mkdtempSync(join(tmpdir(), 'rusty-migration-0009-'));
  const db = new DatabaseSync(join(directory, 'file-backed.sqlite'));
  try {
    assert.throws(() => buildMigration0009OfflineSnapshot(db, {
      fixtureId: 'offline-fixture:file-backed', exportedAt: '2026-12-20T00:00:00.000Z'
    }), /every attached SQLite database must be in-memory/);
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('offline snapshot and restore reject non-fixture or duplicate-key inputs', () => {
  const db = fixture();
  assert.throws(() => buildMigration0009OfflineSnapshot({ prepare() { return { all() { return []; } }; },
    fixtureId: 'offline-fixture:spoofed-adapter', exportedAt: '2026-12-20T00:00:00.000Z' }), /Node in-memory SQLite/);
  assert.throws(() => buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'production-database', exportedAt: '2026-12-20T00:00:00.000Z'
  }), /offline-fixture/);
  const { snapshot } = buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'offline-fixture:invalid-input', exportedAt: '2026-12-20T00:00:00.000Z'
  });
  const duplicate = { ...snapshot, rows: [...snapshot.rows, snapshot.rows[0]] };
  assert.throws(() => generateMigration0009OfflineRestoreSql(duplicate, { expectedSha256: migration0009SnapshotSha256(duplicate) }), /duplicate/);
  assert.throws(() => generateMigration0009OfflineRestoreSql(snapshot, { expectedSha256: '0'.repeat(64) }), /checksum/);
  db.close();
});
