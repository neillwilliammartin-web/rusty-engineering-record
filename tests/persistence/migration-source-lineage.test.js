import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const migrationFiles = readdirSync(new URL('../../migrations/', import.meta.url))
  .filter(name => /^\\d{4}_[a-z0-9_-]+\\.sql$/u.test(name));
const migrationIds = migrationFiles.map(name => name.slice(0, 4));

 test('candidate migration directory has one canonical file per migration ID', () => {
  assert.equal(new Set(migrationIds).size, migrationIds.length,
    'duplicate migration IDs must be moved out of the active migrations directory');
  for (const expected of [
    '0010_d1_recovery_path_indexes.sql',
    '0011_pending_action_submission_order_index.sql',
    '0012_research_scan_cursors_and_generations.sql',
    '0013_rusty_terminal_job_updated_index.sql'
  ]) {
    assert.ok(migrationFiles.includes(expected), 'missing canonical migration ' + expected);
  }
  assert.equal(migrationFiles.some(name => name.startsWith('0014_')), false,
    'the proposed authority fence must remain outside migrations until reviewed and approved');
});

test('offline D1 helper applies canonical migrations 0010 through 0013', () => {
  const helper = readFileSync(new URL('../helpers/d1.js', import.meta.url), 'utf8');
  for (const expected of [
    'migrations/0010_d1_recovery_path_indexes.sql',
    'migrations/0011_pending_action_submission_order_index.sql',
    'migrations/0012_research_scan_cursors_and_generations.sql',
    'migrations/0013_rusty_terminal_job_updated_index.sql'
  ]) assert.ok(helper.includes(expected), 'D1 helper must apply ' + expected);
  assert.equal(helper.includes('0010_pending_action_submissions_index.sql'), false);
  assert.equal(helper.includes('0011_recoverable_held_jobs_due_index.sql'), false);
});
