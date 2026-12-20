import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const migrationFiles = readdirSync(new URL('../../migrations/', import.meta.url))
  .filter((name) => name.endsWith('.sql') && /^[0-9]/.test(name))
  .sort();

function runMigrations(database) {
  for (const name of migrationFiles) {
    const sql = readFileSync(new URL('../../migrations/' + name, import.meta.url), 'utf8');
    database.exec(sql);
  }
}

test('numbered D1 migrations build the complete schema from an empty database', () => {
  const database = new DatabaseSync(':memory:');
  runMigrations(database);

  const columns = database.prepare("PRAGMA table_info('rusty_usage_reservations')")
    .all().map((column) => column.name);
  assert.ok(columns.includes('usage_source'));

  const indexes = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'rusty_usage_reservations'"
  ).all().map((row) => row.name);
  assert.ok(indexes.includes('idx_rusty_usage_day_bucket_status'));
  assert.ok(indexes.includes('idx_rusty_usage_day_status'));
  const runtimeIndexes = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'rusty_runtime_records'"
  ).all().map((row) => row.name);
  assert.ok(runtimeIndexes.includes('idx_rusty_post_slots_day_schedule'));
  database.close();
});

test('numbered D1 migrations are safe when the live usage_source column already exists', () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE rusty_usage_reservations (
      id TEXT PRIMARY KEY,
      bucket TEXT NOT NULL,
      chain_json TEXT NOT NULL,
      estimate REAL NOT NULL CHECK (estimate > 0),
      actual REAL,
      job_id TEXT NOT NULL,
      day_utc TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'unknown', 'settled', 'released')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      usage_source TEXT CHECK (usage_source IS NULL OR usage_source IN ('measured', 'estimated'))
    );
  `);

  assert.doesNotThrow(() => runMigrations(database));
  const columns = database.prepare("PRAGMA table_info('rusty_usage_reservations')")
    .all().map((column) => column.name);
  assert.equal(columns.filter((column) => column === 'usage_source').length, 1);
  database.close();
});


test('error classification migration annotates historical faults without changing their identity or normal holds', () => {
  const database = new DatabaseSync(':memory:');
  runMigrations(database);
  const insert = database.prepare(`
    INSERT INTO rusty_runtime_records
      (record_type, record_id, parent_id, created_at, updated_at, payload_json)
    VALUES ('heartbeat_event', ?, 'hb-migration', '2026-12-14T19:45:00.000Z',
      '2026-12-14T19:45:00.000Z', ?)
  `);
  insert.run('old-inbox-error', JSON.stringify({
    id: 'old-inbox-error', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:00.000Z',
    type: 'notification-inbox-unavailable', description: 'Inbox unavailable.',
    details: { reason: 'CONNECTION_FAILED', errorCode: 'CONNECTION_FAILED', retryAttempts: 3 }
  }));
  insert.run('old-geo-block', JSON.stringify({
    id: 'old-geo-block', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:01.000Z',
    type: 'notification-inbox-unavailable', description: 'Access refused.',
    details: { reason: 'FORBIDDEN', errorCode: 'FORBIDDEN', errorStatus: 403, failureCategory: 'geo_blocked' }
  }));
  insert.run('old-profile-network-error', JSON.stringify({
    id: 'old-profile-network-error', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:03.000Z',
    type: 'profile-check-unavailable', description: 'Profile check unavailable.',
    details: { reason: 'public-profile-check-failed', errorCode: 'CONNECTION_FAILED', failureCategory: 'network' }
  }));
  insert.run('old-safe-hold', JSON.stringify({
    id: 'old-safe-hold', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:02.000Z',
    type: 'public-action-held', description: 'Held pending readback.',
    details: { reason: 'public-readback-unavailable' }
  }));
  insert.run('old-profile-section-missing', JSON.stringify({
    id: 'old-profile-section-missing', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:04.000Z',
    type: 'profile-check-unavailable', description: 'Profile posts section missing.',
    details: { reason: 'rendered-profile-posts-tab-missing' }
  }));
  insert.run('old-profile-identity-mismatch', JSON.stringify({
    id: 'old-profile-identity-mismatch', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:05.000Z',
    type: 'profile-check-unavailable', description: 'Profile identity mismatch.',
    details: { reason: 'rendered-profile-identity-mismatch' }
  }));

  const migration = readFileSync(new URL('../../migrations/0006_error_event_classifications.sql', import.meta.url), 'utf8');
  database.exec(migration);
  database.exec(migration);
  database.exec(readFileSync(new URL('../../migrations/0009_error_classification_public_readback_fix.sql', import.meta.url), 'utf8'));

  const inbox = JSON.parse(database.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_id='old-inbox-error'"
  ).get().payload_json);
  assert.equal(inbox.id, 'old-inbox-error');
  assert.equal(inbox.description, 'Inbox unavailable.');
  assert.equal(inbox.details.errorCode, 'CONNECTION_FAILED');
  assert.equal(inbox.details.error, undefined);
  assert.equal(inbox.details.retryAttempts, 3);

  const inboxClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-inbox-error'"
  ).get();
  assert.equal(inboxClassification.error_code, 'RST-NET-001');
  assert.equal(inboxClassification.source_error_code, 'CONNECTION_FAILED');
  assert.match(inboxClassification.error_description, /could not connect to Moltbook/);

  const blockedClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-geo-block'"
  ).get();
  assert.equal(blockedClassification.error_code, 'RST-PLAT-001');
  assert.match(blockedClassification.error_description, /did not try to bypass/);

  const profileClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-profile-network-error'"
  ).get();
  assert.equal(profileClassification.error_code, 'RST-PUB-002');
  assert.match(profileClassification.error_description, /verify the public profile/);
  assert.equal(profileClassification.error_category, 'public-readback');

  const missingSectionClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-profile-section-missing'"
  ).get();
  assert.equal(missingSectionClassification.error_code, 'RST-PUB-003');
  assert.equal(missingSectionClassification.error_category, 'public-readback');

  const identityMismatchClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-profile-identity-mismatch'"
  ).get();
  assert.equal(identityMismatchClassification.error_code, 'RST-CFG-003');
  assert.equal(identityMismatchClassification.error_category, 'configuration');

  const heldClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-safe-hold'"
  ).get();
  assert.equal(heldClassification, undefined);
  database.close();
});


test('error classification migration sanitises source metadata and matches current runtime codes', () => {
  const database = new DatabaseSync(':memory:');
  for (const name of migrationFiles.filter(name => !['0006_error_event_classifications.sql', '0009_error_classification_public_readback_fix.sql'].includes(name))) {
    database.exec(readFileSync(new URL('../../migrations/' + name, import.meta.url), 'utf8'));
  }
  const insert = database.prepare(`
    INSERT INTO rusty_runtime_records
      (record_type, record_id, parent_id, created_at, updated_at, payload_json)
    VALUES ('heartbeat_event', ?, 'hb-safe-migration', '2026-12-20T05:00:00.000Z',
      '2026-12-20T05:00:00.000Z', ?)
  `);
  insert.run('safe-runtime-failure', JSON.stringify({
    id: 'safe-runtime-failure', heartbeatId: 'hb-safe-migration', at: '2026-12-20T05:00:00.000Z',
    type: 'worker-step-failed', description: 'A scheduled step failed.',
    details: { error: true, reason: 'unclassified-runtime-error', errorCode: 'Bearer secret-value', sourceErrorCode: 'Bearer secret-value' }
  }));
  insert.run('safe-research-failure', JSON.stringify({
    id: 'safe-research-failure', heartbeatId: 'hb-safe-migration', at: '2026-12-20T05:00:01.000Z',
    type: 'research-profile-failed', description: 'A research task failed.',
    details: { error: true, reason: 'provider-output-must-not-be-stored' }
  }));
  insert.run('safe-provider-failure', JSON.stringify({
    id: 'safe-provider-failure', heartbeatId: 'hb-safe-migration', at: '2026-12-20T05:00:02.000Z',
    type: 'worker-step-finished', description: 'The writing provider failed.',
    details: { reason: 'ai-post-ai-provider-error', errorCode: 'ai-post-ai-provider-error' }
  }));
  insert.run('safe-unknown-failure', JSON.stringify({
    id: 'safe-unknown-failure', heartbeatId: 'hb-safe-migration', at: '2026-12-20T05:00:03.000Z',
    type: 'error-detected', description: 'An unknown error was detected.',
    details: { error: true, errorCode: 'Bearer another-secret', reason: 'secret=must-not-be-stored' }
  }));

  const migration = readFileSync(new URL('../../migrations/0006_error_event_classifications.sql', import.meta.url), 'utf8');
  database.exec(migration);
  database.exec(readFileSync(new URL('../../migrations/0009_error_classification_public_readback_fix.sql', import.meta.url), 'utf8'));

  const classification = id => database.prepare(
    'SELECT * FROM rusty_error_classifications WHERE event_record_id=?'
  ).get(id);
  const runtime = classification('safe-runtime-failure');
  assert.equal(runtime.error_code, 'RST-RUN-001');
  assert.equal(runtime.error_category, 'runtime');
  assert.equal(runtime.source_error_code, null);
  assert.equal(runtime.source_reason, 'unclassified-runtime-error');

  const research = classification('safe-research-failure');
  assert.equal(research.error_code, 'RST-RUN-004');
  assert.equal(research.error_category, 'runtime');
  assert.equal(research.source_error_code, null);
  assert.equal(research.source_reason, null);

  const provider = classification('safe-provider-failure');
  assert.equal(provider.error_code, 'RST-AI-002');
  assert.equal(provider.error_category, 'provider');
  assert.equal(provider.source_error_code, 'ai-post-ai-provider-error');
  assert.equal(provider.source_reason, 'ai-post-ai-provider-error');

  const unknown = classification('safe-unknown-failure');
  assert.equal(unknown.error_code, 'RST-UNK-001');
  assert.equal(unknown.error_category, 'unknown');
  assert.equal(unknown.source_error_code, null);
  assert.equal(unknown.source_reason, null);

  const original = JSON.parse(database.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_id='safe-runtime-failure'"
  ).get().payload_json);
  assert.equal(original.details.errorCode, 'Bearer secret-value');
  assert.equal(original.details.sourceErrorCode, 'Bearer secret-value');
  database.close();
});


test('forward migration 0009 repairs only historical public-readback categories and preserves source events', () => {
  const database = new DatabaseSync(':memory:');
  runMigrations(database);
  const insertEvent = database.prepare(`
    INSERT INTO rusty_runtime_records
      (record_type, record_id, parent_id, created_at, updated_at, payload_json)
    VALUES ('heartbeat_event', ?, 'hb-0009', '2026-12-20T06:00:00.000Z',
      '2026-12-20T06:00:00.000Z', ?)
  `);
  const insertClassification = database.prepare(`
    INSERT INTO rusty_error_classifications
      (event_record_id, heartbeat_id, error_code, error_description, error_category)
    VALUES (?, 'hb-0009', 'RST-PUB-002', 'Historical classification', 'configuration')
  `);
  const fixtures = [
    ['legacy-profile-network', { type: 'profile-check-unavailable', details: { reason: 'public-profile-check-failed' } }, 'public-readback'],
    ['legacy-profile-section', { type: 'profile-check-unavailable', details: { reason: 'rendered-profile-posts-tab-missing' } }, 'public-readback'],
    ['legacy-profile-identity', { type: 'profile-check-unavailable', details: { reason: 'rendered-profile-identity-mismatch' } }, 'configuration'],
    ['legacy-profile-name', { type: 'profile-check-unavailable', details: { reason: 'profile-name-does-not-match-configured-rusty-account' } }, 'configuration']
  ];
  const originalPayloads = new Map();
  for (const [id, payload, expected] of fixtures) {
    const serialized = JSON.stringify({ id, heartbeatId: 'hb-0009', ...payload });
    originalPayloads.set(id, serialized);
    insertEvent.run(id, serialized);
    insertClassification.run(id);
  }

  // This unrelated classification is intentionally outside the five targeted
  // correction groups. The final metadata-sanitisation UPDATE must still clear
  // unsafe derived values across the complete matching heartbeat-event set.
  const unrelatedPayload = JSON.stringify({
    id: 'legacy-unrelated-source-metadata',
    heartbeatId: 'hb-0009',
    type: 'unrelated-historical-event',
    details: { errorCode: 'Bearer secret-value', reason: 'token=must-not-survive' }
  });
  originalPayloads.set('legacy-unrelated-source-metadata', unrelatedPayload);
  insertEvent.run('legacy-unrelated-source-metadata', unrelatedPayload);
  database.prepare(`
    INSERT INTO rusty_error_classifications
      (event_record_id, heartbeat_id, error_code, error_description, error_category,
       source_error_code, source_reason)
    VALUES (?, 'hb-0009', 'RST-UNK-001', 'Unrelated historical classification', 'network',
      'Bearer secret-value', 'token=must-not-survive')
  `).run('legacy-unrelated-source-metadata');

  const migration = readFileSync(new URL('../../migrations/0009_error_classification_public_readback_fix.sql', import.meta.url), 'utf8');
  database.exec(migration);
  database.exec(migration);

  const unrelated = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='legacy-unrelated-source-metadata'"
  ).get();
  assert.equal(unrelated.error_code, 'RST-UNK-001');
  assert.equal(unrelated.error_description, 'Unrelated historical classification');
  assert.equal(unrelated.error_category, 'network');
  assert.equal(unrelated.source_error_code, null);
  assert.equal(unrelated.source_reason, null);
  assert.equal(database.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_id='legacy-unrelated-source-metadata'"
  ).get().payload_json, originalPayloads.get('legacy-unrelated-source-metadata'));

  for (const [id, , expected] of fixtures) {
    const row = database.prepare('SELECT error_category FROM rusty_error_classifications WHERE event_record_id=?').get(id);
    assert.equal(row.error_category, expected, id);
    const source = database.prepare('SELECT payload_json FROM rusty_runtime_records WHERE record_id=?').get(id);
    assert.equal(source.payload_json, originalPayloads.get(id), id);
  }
  database.close();
});
