import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

test('migration 0011 makes pending public-action candidates use an ordered partial index', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE rusty_runtime_records (
      record_type TEXT NOT NULL,
      record_id TEXT NOT NULL,
      parent_id TEXT,
      payload_json TEXT,
      state TEXT,
      priority INTEGER,
      scheduled_at TEXT,
      created_at TEXT,
      next_attempt_at TEXT,
      PRIMARY KEY (record_type, record_id)
    )
  `);
  db.exec(readFileSync(new URL('../../migrations/0010_d1_recovery_path_indexes.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../../migrations/0011_pending_action_submission_order_index.sql', import.meta.url), 'utf8'));

  const index = db.prepare("SELECT sql FROM sqlite_master WHERE type='index' AND name=?")
    .get('idx_rusty_runtime_pending_action_submissions');
  assert.match(index.sql, /ON rusty_runtime_records\(record_type, created_at ASC, record_id ASC\)/u);
  assert.match(index.sql, /WHERE record_type = 'action_submission'/u);
  assert.match(index.sql, /state IN \('prepared', 'started', 'receipt-saved'\)/u);

  const plan = db.prepare(`EXPLAIN QUERY PLAN
    WITH pending_candidates AS (
      SELECT record_type,record_id,parent_id,payload_json,created_at,state
      FROM rusty_runtime_records
      WHERE record_type='action_submission'
        AND state IN ('prepared','started','receipt-saved')
      ORDER BY created_at ASC,record_id ASC
      LIMIT 2000
    )
    SELECT submission.payload_json
    FROM pending_candidates AS submission
    JOIN rusty_runtime_records AS intent
      ON intent.record_type='action_intent' AND intent.record_id=submission.record_id
    JOIN rusty_runtime_records AS job
      ON job.record_type='job' AND job.record_id=submission.parent_id
    LEFT JOIN rusty_runtime_records AS outcome
      ON outcome.record_type='action_outcome' AND outcome.record_id=submission.record_id
    ORDER BY submission.created_at ASC,submission.record_id ASC
    LIMIT 9`).all();
  assert.ok(plan.some(row => String(row.detail).includes('idx_rusty_runtime_pending_action_submissions')));
  db.close();
});

test('guarded D1 migration workflow uses live GitHub context and secret expressions', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/apply-reviewed-rusty-d1-0011.yml', import.meta.url), 'utf8');
  assert.equal(workflow.includes('\\${{'), false);
  assert.match(workflow, /ref:\\s*\\$\\{\\{\\s*github\\.sha\\s*\\}\\}/u);
  assert.match(workflow, /CLOUDFLARE_API_TOKEN:\\s*\\$\\{\\{\\s*secrets\\.CLOUDFLARE_API_TOKEN\\s*\\}\\}/u);
});
