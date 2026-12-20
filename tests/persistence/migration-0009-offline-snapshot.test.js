import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  buildMigration0009OfflineSnapshot,
  generateMigration0009OfflineRestoreSql
} from '../../scripts/lib/migration-0009-offline-snapshot.mjs';

const migration = `
UPDATE rusty_error_classifications
SET error_category = 'public-readback'
WHERE record_type = 'heartbeat_event' AND error_category = 'configuration'
  AND EXISTS (SELECT 1 FROM rusty_runtime_records e
    WHERE e.record_type = 'heartbeat_event' AND e.record_id = event_record_id
      AND json_extract(e.payload_json, '$.type') = 'profile-check-unavailable');
UPDATE rusty_error_classifications
SET error_code = 'RST-RUN-003', error_description = 'Corrected runtime failure'
WHERE record_type = 'heartbeat_event'
  AND EXISTS (SELECT 1 FROM rusty_runtime_records e
    WHERE e.record_type = 'heartbeat_event' AND e.record_id = event_record_id
      AND json_extract(e.payload_json, '$.type') = 'worker-step-failed');
UPDATE rusty_error_classifications
SET error_code = 'RST-RUN-004', error_category = 'runtime'
WHERE record_type = 'heartbeat_event'
  AND EXISTS (SELECT 1 FROM rusty_runtime_records e
    WHERE e.record_type = 'heartbeat_event' AND e.record_id = event_record_id
      AND json_extract(e.payload_json, '$.type') = 'research-profile-failed');
UPDATE rusty_error_classifications
SET error_code = 'RST-AI-002', error_category = 'provider'
WHERE record_type = 'heartbeat_event'
  AND EXISTS (SELECT 1 FROM rusty_runtime_records e
    WHERE e.record_type = 'heartbeat_event' AND e.record_id = event_record_id
      AND json_extract(e.payload_json, '$.type') = 'worker-step-finished'
      AND json_extract(e.payload_json, '$.details.reason') = 'ai-post-ai-provider-error');
UPDATE rusty_error_classifications
SET error_category = 'unknown', error_description = 'Insufficient evidence'
WHERE record_type = 'heartbeat_event' AND error_code = 'RST-UNK-001'
  AND EXISTS (SELECT 1 FROM rusty_runtime_records e
    WHERE e.record_type = 'heartbeat_event' AND e.record_id = event_record_id
      AND json_extract(e.payload_json, '$.type') = 'error-detected');
UPDATE rusty_error_classifications
SET source_error_code = NULL, source_reason = NULL
WHERE record_type = 'heartbeat_event'
  AND EXISTS (SELECT 1 FROM rusty_runtime_records e
    WHERE e.record_type = 'heartbeat_event' AND e.record_id = event_record_id);
`;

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
      details: { ...(event.details || {}), errorCode: 'Bearer secret', reason: 'token=unsafe' } });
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
  const { snapshot } = buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'offline-fixture:migration-0009-restore',
    exportedAt: '2026-12-20T00:00:00.000Z'
  });

  db.exec(migration);
  assert.notDeepEqual(rows(db), before);
  db.exec(generateMigration0009OfflineRestoreSql(snapshot));
  assert.deepEqual(rows(db), before);
  assert.deepEqual(db.prepare(
    'SELECT record_id, payload_json FROM rusty_runtime_records ORDER BY record_id'
  ).all(), payloadsBefore);
  db.close();
});

test('offline snapshot and restore reject non-fixture or duplicate-key inputs', () => {
  const db = fixture();
  assert.throws(() => buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'production-database', exportedAt: '2026-12-20T00:00:00.000Z'
  }), /offline-fixture/);
  const { snapshot } = buildMigration0009OfflineSnapshot(db, {
    fixtureId: 'offline-fixture:invalid-input', exportedAt: '2026-12-20T00:00:00.000Z'
  });
  const duplicate = { ...snapshot, rows: [...snapshot.rows, snapshot.rows[0]] };
  assert.throws(() => generateMigration0009OfflineRestoreSql(duplicate), /duplicate/);
  db.close();
});
