import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

test('migration 0012 bounds research kind+lane and learning-history ordered scans', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE rusty_research_records (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      lane TEXT NOT NULL,
      created_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );
    CREATE TABLE rusty_learning_records (
      id TEXT PRIMARY KEY,
      observed_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );
    CREATE INDEX idx_rusty_research_kind_created_id
      ON rusty_research_records(kind, created_at DESC, id DESC);
    CREATE INDEX idx_rusty_research_created_id
      ON rusty_research_records(created_at DESC, id DESC);
    CREATE INDEX idx_rusty_learning_observed
      ON rusty_learning_records(observed_at DESC);
  `);
  for (let index = 0; index < 10_000; index += 1) {
    const createdAt = new Date(Date.UTC(2026, 0, 1, 0, index % 60)).toISOString();
    db.prepare('INSERT INTO rusty_research_records VALUES (?,?,?,?,?)')
      .run(`research-${index}`, 'rss-item', index % 10 === 0 ? 'rusty_self' : 'owner_other', createdAt, '{}');
    db.prepare('INSERT INTO rusty_learning_records VALUES (?,?,?)')
      .run(`learning-${index}`, createdAt, '{}');
  }

  db.exec(readFileSync(new URL('../../migrations/0012_research_list_order_indexes.sql', import.meta.url), 'utf8'));

  const researchPlan = db.prepare(`EXPLAIN QUERY PLAN
    SELECT id FROM rusty_research_records
    WHERE kind='rss-item' AND lane='rusty_self'
    ORDER BY created_at DESC,id DESC LIMIT 32`).all();
  assert.ok(researchPlan.some(row => String(row.detail).includes('idx_rusty_research_kind_lane_created_id')));
  assert.ok(!researchPlan.some(row => String(row.detail).includes('USE TEMP B-TREE')));

  const learningPlan = db.prepare(`EXPLAIN QUERY PLAN
    SELECT id FROM rusty_learning_records
    ORDER BY observed_at DESC,id DESC LIMIT 32`).all();
  assert.ok(learningPlan.some(row => String(row.detail).includes('idx_rusty_learning_observed_id')));
  assert.ok(!learningPlan.some(row => String(row.detail).includes('USE TEMP B-TREE')));

  const legacyLearningIndex = db.prepare(`SELECT 1 FROM sqlite_master
    WHERE type='index' AND name='idx_rusty_learning_observed'`).get();
  assert.equal(legacyLearningIndex, undefined);
  db.close();
});
