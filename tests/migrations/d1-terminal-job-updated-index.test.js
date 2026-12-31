import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

test('terminal-job updated-at migration creates the partial index and bounds the recovery query', () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`CREATE TABLE rusty_runtime_records (
    record_type TEXT NOT NULL,
    record_id TEXT NOT NULL,
    state TEXT,
    updated_at TEXT,
    created_at TEXT,
    priority INTEGER,
    scheduled_at TEXT,
    payload_json TEXT,
    PRIMARY KEY (record_type, record_id)
  )`);
  database.exec(readFileSync(new URL('../../migrations/0013_rusty_terminal_job_updated_index.sql', import.meta.url), 'utf8'));

  const index = database.prepare(
    "SELECT sql FROM sqlite_master WHERE type='index' AND name='idx_rusty_runtime_terminal_jobs_updated'"
  ).get();
  assert.match(index.sql, /WHERE record_type = 'job'/u);
  assert.match(index.sql, /state IN \('held', 'completed', 'failed'\)/u);

  const sql = `SELECT record_id FROM rusty_runtime_records
    INDEXED BY idx_rusty_runtime_terminal_jobs_updated
    WHERE record_type='job' AND state IN ('held','completed','failed')
      AND updated_at >= ?
    ORDER BY updated_at DESC,record_id DESC LIMIT 2000`;
  const plan = database.prepare('EXPLAIN QUERY PLAN ' + sql)
    .all('2026-12-31T00:00:00.000Z')
    .map(row => row.detail).join(' | ');
  assert.match(plan, /SEARCH rusty_runtime_records USING INDEX idx_rusty_runtime_terminal_jobs_updated/u);
  assert.doesNotMatch(plan, /SCAN rusty_runtime_records/u);

  const insert = database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,state,updated_at) VALUES ('job',?,?,?)`);
  insert.run('held-new', 'held', '2026-12-31T03:00:00.000Z');
  insert.run('completed-new', 'completed', '2026-12-31T02:00:00.000Z');
  insert.run('failed-new', 'failed', '2026-12-31T01:00:00.000Z');
  insert.run('queued-new', 'queued', '2026-12-31T04:00:00.000Z');
  insert.run('running-new', 'running', '2026-12-31T05:00:00.000Z');

  const rows = database.prepare(sql).all('2026-12-31T00:00:00.000Z');
  assert.deepEqual(rows.map(row => row.record_id), ['held-new', 'completed-new', 'failed-new']);
  database.close();
});
