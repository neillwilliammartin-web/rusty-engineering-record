import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const SNAPSHOT_COLUMNS = [
  'record_type', 'event_record_id', 'heartbeat_id', 'error_code',
  'error_description', 'error_category', 'severity', 'retryable',
  'source_error_code', 'source_reason', 'classified_at'
];

const GROUPS = {
  profileReadback: `c.record_type = 'heartbeat_event'
    AND c.error_category = 'configuration'
    AND EXISTS (
      SELECT 1 FROM rusty_runtime_records e
      WHERE e.record_type = 'heartbeat_event' AND e.record_id = c.event_record_id
        AND (json_extract(e.payload_json, '$.type') = 'profile-check-unavailable'
          OR json_extract(e.payload_json, '$.details.reason') = 'rendered-profile-posts-tab-missing')
        AND COALESCE(json_extract(e.payload_json, '$.details.reason'), '') NOT IN (
          'profile-name-does-not-match-configured-rusty-account',
          'rendered-profile-identity-mismatch',
          'public-profile-identity-metadata-mismatch'))`,
  workerStepFailed: `c.record_type = 'heartbeat_event' AND EXISTS (
    SELECT 1 FROM rusty_runtime_records e WHERE e.record_type = 'heartbeat_event'
      AND e.record_id = c.event_record_id AND json_extract(e.payload_json, '$.type') = 'worker-step-failed')`,
  researchFailed: `c.record_type = 'heartbeat_event' AND EXISTS (
    SELECT 1 FROM rusty_runtime_records e WHERE e.record_type = 'heartbeat_event'
      AND e.record_id = c.event_record_id AND json_extract(e.payload_json, '$.type')
      IN ('research-profile-failed', 'research-profile-execution-failed'))`,
  aiProviderFailed: `c.record_type = 'heartbeat_event' AND EXISTS (
    SELECT 1 FROM rusty_runtime_records e WHERE e.record_type = 'heartbeat_event'
      AND e.record_id = c.event_record_id AND json_extract(e.payload_json, '$.type') = 'worker-step-finished'
      AND json_extract(e.payload_json, '$.details.reason') = 'ai-post-ai-provider-error')`,
  unknownErrorDetected: `c.record_type = 'heartbeat_event' AND c.error_code = 'RST-UNK-001' AND EXISTS (
    SELECT 1 FROM rusty_runtime_records e WHERE e.record_type = 'heartbeat_event'
      AND e.record_id = c.event_record_id AND json_extract(e.payload_json, '$.type') = 'error-detected')`,
  broadSourceMetadata: `c.record_type = 'heartbeat_event' AND (
    SELECT COUNT(*) FROM rusty_runtime_records e
    WHERE e.record_type = 'heartbeat_event' AND e.record_id = c.event_record_id) > 0`
};

function stableJson(value) {
  if (Array.isArray(value)) return '[' + value.map(stableJson).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ':' + stableJson(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}

function sqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Snapshot contains a non-finite number.');
    return String(value);
  }
  if (typeof value === 'bigint') return String(value);
  if (typeof value === 'string') return "'" + value.replaceAll("'", "''") + "'";
  throw new Error('Snapshot contains an unsupported SQL value.');
}

/**
 * Build a deterministic snapshot from an in-memory/offline SQLite fixture only.
 * This module deliberately has no database connection, network, filesystem,
 * Cloudflare or Wrangler capability.
 */
export function buildMigration0009OfflineSnapshot(database, { exportedAt, fixtureId } = {}) {
  if (!(database instanceof DatabaseSync)) {
    throw new TypeError('A Node in-memory SQLite fixture is required; adapters and remote databases are refused.');
  }
  const databaseList = database.prepare('PRAGMA database_list').all();
  if (databaseList.some(entry => entry.file !== '')) {
    throw new Error('Refusing snapshot: every attached SQLite database must be in-memory.');
  }
  if (typeof fixtureId !== 'string' || !fixtureId.startsWith('offline-fixture:')) {
    throw new Error('Refusing snapshot: fixtureId must begin with offline-fixture:.');
  }
  if (!exportedAt || Number.isNaN(Date.parse(exportedAt))) {
    throw new Error('A valid exportedAt timestamp is required.');
  }

  const rowsByKey = new Map();
  const groupCounts = {};
  for (const [group, predicate] of Object.entries(GROUPS)) {
    const rows = database.prepare(
      `SELECT ${SNAPSHOT_COLUMNS.map(column => 'c.' + column).join(', ')}
       FROM rusty_error_classifications c WHERE ${predicate}
       ORDER BY c.record_type, c.event_record_id`
    ).all();
    groupCounts[group] = rows.length;
    for (const row of rows) {
      const key = JSON.stringify([row.record_type, row.event_record_id]);
      const prior = rowsByKey.get(key);
      if (prior && stableJson(prior) !== stableJson(row)) {
        throw new Error('Conflicting duplicate classification primary key in snapshot.');
      }
      rowsByKey.set(key, row);
    }
  }

  for (const row of rowsByKey.values()) {
    const matches = database.prepare(
      "SELECT COUNT(*) AS count FROM rusty_runtime_records WHERE record_type = 'heartbeat_event' AND record_id = ?"
    ).get(row.event_record_id).count;
    if (matches !== 1) throw new Error('Snapshot scope contains missing or duplicate source evidence for ' + row.event_record_id + '.');
  }

  const rows = [...rowsByKey.values()].sort((a, b) =>
    a.record_type.localeCompare(b.record_type) || a.event_record_id.localeCompare(b.event_record_id));
  const snapshot = {
    format: 'rusty-migration-0009-offline-snapshot-v1',
    fixtureId,
    exportedAt,
    columns: SNAPSHOT_COLUMNS,
    rows
  };
  const snapshotSha256 = createHash('sha256').update(stableJson(snapshot)).digest('hex');
  const manifest = {
    format: 'rusty-migration-0009-offline-manifest-v1',
    fixtureId,
    exportedAt,
    rowCount: rows.length,
    groupCounts,
    snapshotSha256
  };
  return { snapshot, manifest };
}

/**
 * Generate a forward-ordered restore transaction from a validated offline
 * snapshot. Restores only fields changed by migration 0009, never payloads,
 * severity, retryable or classified_at. Each keyed update is guarded so a
 * missing or non-unique target aborts the restore before it can commit.
 */
export function generateMigration0009OfflineRestoreSql(snapshot, { expectedSha256 } = {}) {
  if (!snapshot || snapshot.format !== 'rusty-migration-0009-offline-snapshot-v1'
      || !String(snapshot.fixtureId || '').startsWith('offline-fixture:')
      || !Array.isArray(snapshot.rows) || !Array.isArray(snapshot.columns)
      || SNAPSHOT_COLUMNS.some(column => !snapshot.columns.includes(column))) {
    throw new Error('Invalid or non-offline migration 0009 snapshot.');
  }

  if (typeof expectedSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(expectedSha256)
      || migration0009SnapshotSha256(snapshot) !== expectedSha256) {
    throw new Error('Snapshot checksum is missing or does not match the reviewed manifest.');
  }

  const seen = new Set();
  const statements = [
    '-- OFFLINE FIXTURE RESTORE ONLY; REVIEW BEFORE ANY USE.',
    'BEGIN IMMEDIATE;',
    'CREATE TEMP TABLE migration_0009_restore_guard (restored_rows INTEGER NOT NULL CHECK (restored_rows = 1));'
  ];
  for (const row of snapshot.rows) {
    if (row.record_type !== 'heartbeat_event' || typeof row.event_record_id !== 'string') {
      throw new Error('Snapshot row has an invalid classification primary key.');
    }
    const key = JSON.stringify([row.record_type, row.event_record_id]);
    if (seen.has(key)) throw new Error('Snapshot contains a duplicate classification primary key.');
    seen.add(key);
    for (const column of SNAPSHOT_COLUMNS) {
      if (!Object.hasOwn(row, column)) throw new Error('Snapshot row is missing ' + column + '.');
    }
    statements.push(
      'UPDATE rusty_error_classifications SET ' +
      ['error_code', 'error_description', 'error_category', 'source_error_code', 'source_reason']
        .map(column => column + ' = ' + sqlLiteral(row[column])).join(', ') +
      ' WHERE record_type = ' + sqlLiteral(row.record_type) +
      ' AND event_record_id = ' + sqlLiteral(row.event_record_id) + ';',
      'INSERT INTO migration_0009_restore_guard (restored_rows) VALUES (changes());'
    );
  }
  statements.push('DROP TABLE migration_0009_restore_guard;', 'COMMIT;');
  return statements.join('\\n');
}

export function migration0009SnapshotSha256(snapshot) {
  return createHash('sha256').update(stableJson(snapshot)).digest('hex');
}
