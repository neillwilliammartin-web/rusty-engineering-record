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

function explainPlan(database, sql) {
  return database.prepare('EXPLAIN QUERY PLAN ' + sql)
    .all()
    .map((row) => String(row.detail ?? ''))
    .join('\n');
}

function assertUsesIndex(database, description, sql, indexName) {
  const plan = explainPlan(database, sql);
  assert.ok(
    plan.includes(indexName),
    `${description} did not use ${indexName}. Query plan:\n${plan}`
  );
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
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_created_type'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_type_created_id'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_job_open_due'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_action_intent_kind_created'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_heartbeat_id_created'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_record_id_type'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_heartbeat_parent_created'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_action_parent_created'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_jobs_state_created'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_pending_notifications'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_notification_retry_cursor'));
  assert.ok(indexes.includes('idx_rusty_usage_pending_created'));
  const communityIndexes = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'rusty_community_action_reservations'"
  ).all().map((row) => row.name);
  assert.ok(communityIndexes.includes('idx_rusty_community_pending_created'));
  const researchIndexes = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'rusty_research_records'"
  ).all().map((row) => row.name);
  assert.ok(researchIndexes.includes('idx_rusty_research_created_id'));
  assert.ok(researchIndexes.includes('idx_rusty_research_kind_created_id'));
  assert.ok(researchIndexes.includes('idx_rusty_research_updated_kind'));
  database.close();
});

test('measured research and heartbeat reads use their supporting indexes', () => {
  const database = new DatabaseSync(':memory:');
  runMigrations(database);

  assertUsesIndex(
    database,
    'Recent research history',
    "SELECT payload_json FROM rusty_research_records ORDER BY created_at DESC, id DESC LIMIT 50",
    'idx_rusty_research_created_id'
  );
  assertUsesIndex(
    database,
    'Kind-filtered research history',
    "SELECT payload_json FROM rusty_research_records WHERE kind='agent-candidate' ORDER BY created_at DESC, id DESC LIMIT 50",
    'idx_rusty_research_kind_created_id'
  );
  assertUsesIndex(
    database,
    'Open heartbeat jobs',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='job' AND state IN ('queued','deferred') ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_job_open_due'
  );
  assertUsesIndex(
    database,
    'Running jobs for stale-run inspection',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='job' AND state='running' ORDER BY created_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_jobs_state_created'
  );
  assertUsesIndex(
    database,
    'Heartbeat events for one parent heartbeat',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='heartbeat_event' AND parent_id='heartbeat-1' ORDER BY created_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_heartbeat_parent_created'
  );
  assertUsesIndex(
    database,
    'Action intents for one parent job',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='action_intent' AND parent_id='job-1' ORDER BY created_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_action_parent_created'
  );
  assertUsesIndex(
    database,
    'Pending notifications',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='notification' AND state='pending' ORDER BY created_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_pending_notifications'
  );
  assertUsesIndex(
    database,
    'Retryable notification cursors',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='notification_comment_page_cursor' AND json_extract(payload_json,'$.retry')=1 ORDER BY updated_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_notification_retry_cursor'
  );
  assertUsesIndex(
    database,
    'Pending or unknown AI usage reservations',
    "SELECT id FROM rusty_usage_reservations WHERE status IN ('pending','unknown') ORDER BY created_at ASC,id ASC LIMIT 50",
    'idx_rusty_usage_pending_created'
  );
  assertUsesIndex(
    database,
    'Pending or uncertain community reservations',
    "SELECT idempotency_key FROM rusty_community_action_reservations WHERE status IN ('pending','uncertain') ORDER BY created_at ASC,idempotency_key ASC LIMIT 50",
    'idx_rusty_community_pending_created'
  );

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
