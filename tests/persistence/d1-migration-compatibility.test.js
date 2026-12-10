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
