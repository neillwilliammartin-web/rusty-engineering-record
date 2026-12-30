import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

test('migration 0013 gives open/due job candidates a bounded ordered index', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE rusty_runtime_records (
      record_type TEXT NOT NULL,
      record_id TEXT NOT NULL,
      payload_json TEXT,
      state TEXT,
      priority INTEGER,
      scheduled_at TEXT,
      created_at TEXT,
      PRIMARY KEY (record_type, record_id)
    )
  `);
  const insert = db.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,payload_json,state,priority,scheduled_at,created_at)
    VALUES ('job',?,?,?,?,?,?)`);
  for (let index = 0; index < 10_000; index += 1) {
    const state = index < 1_500 ? 'queued' : index < 2_000 ? 'held' : 'completed';
    const kind = index >= 2_000 && index < 2_010 ? 'thread-participation' : 'ordinary-comment';
    insert.run(`job-${index}`, JSON.stringify({ kind }), state, index % 4,
      '2026-12-30T00:00:00.000Z', '2026-12-30T00:00:00.000Z');
  }

  db.exec(readFileSync(new URL('../../migrations/0013_bounded_job_candidate_order_index.sql', import.meta.url), 'utf8'));

  const candidateSql = `SELECT record_id FROM rusty_runtime_records
    INDEXED BY idx_rusty_runtime_job_candidates_order
    WHERE record_type='job' AND (
      state IN ('queued','deferred','running','held')
      OR (state='completed' AND json_extract(payload_json,'$.kind')='thread-participation')
    )
    LIMIT 2001`;
  const candidates = db.prepare(candidateSql).all();
  assert.equal(candidates.length, 2_001, 'MAX+1 sentinel detects an oversized candidate set');

  const plan = db.prepare(`EXPLAIN QUERY PLAN
    SELECT payload_json FROM rusty_runtime_records
    INDEXED BY idx_rusty_runtime_job_candidates_order
    WHERE record_type='job' AND (
      state IN ('queued','deferred','running','held')
      OR (state='completed' AND json_extract(payload_json,'$.kind')='thread-participation')
    )
    ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC
    LIMIT 100`).all();
  assert.ok(plan.some(row => String(row.detail).includes('idx_rusty_runtime_job_candidates_order')));
  assert.ok(!plan.some(row => String(row.detail).includes('USE TEMP B-TREE')));

  db.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,payload_json,state,priority,scheduled_at,created_at)
    VALUES ('job','overflow-job','{}','queued',1,NULL,'2026-12-30T00:00:00.000Z')`).run();
  assert.equal(db.prepare(candidateSql).all().length, 2_001, 'overflow remains visible through the MAX+1 sentinel');
  db.close();
});
