import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const workflowPath = new URL('../../.github/workflows/apply-reviewed-rusty-d1-0013.yml', import.meta.url);
const migrationPath = new URL('../../migrations/0013_rusty_terminal_job_updated_index.sql', import.meta.url);
const workflow = readFileSync(workflowPath, 'utf8');
const migration = readFileSync(migrationPath, 'utf8');
const preflightScript = readFileSync(new URL('../../scripts/verify-rusty-d1-terminal-index-migration-preflight.mjs', import.meta.url), 'utf8');

test('terminal-job index migration is manual-only and requires its exact approval phrase', () => {
  assert.match(workflow, /workflow_dispatch:/u);
  assert.match(workflow, /APPLY RUSTY D1 MIGRATION 0013/u);
  assert.match(workflow, /github\.actor == 'neillwilliammartin-web'/u);
  assert.match(workflow, /cancel-in-progress: false/u);
  assert.doesNotMatch(workflow, /^\s*(?:push|schedule):/mu);
});

test('terminal-job migration workflow pins and stages only the reviewed SQL', () => {
  const expectedHash = createHash('sha256').update(migration).digest('hex');
  assert.match(workflow, new RegExp(expectedHash, 'u'));
  assert.match(workflow, /test "\$\(find .* -name '\*\.sql' \| wc -l\)" -eq 1/u);
  assert.match(workflow, /cp migrations\/0013_rusty_terminal_job_updated_index\.sql/u);
  assert.match(workflow, /"migrations_dir":/u);
});

test('terminal-job migration workflow preflights the 0012 ledger and Free-plan reserve before applying', () => {
  const preflight = workflow.indexOf('Preflight account-wide D1 reserve, migration order and estimated index cost');
  const apply = workflow.indexOf('Apply only the reviewed Rusty migration 0013');
  assert.ok(preflight >= 0 && apply > preflight);
  assert.match(workflow, /0012_research_scan_cursors_and_generations\.sql/u);
  assert.match(workflow, /verify-rusty-d1-terminal-index-migration-preflight\.mjs/u);
  assert.match(workflow, /d1\/insights\/databases/u);
  assert.match(workflow, /CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN/u);
  assert.match(preflightScript, /3_750_000/u);
  assert.match(preflightScript, /75_000/u);
});

test('terminal-job migration verifies the exact migration ledger and indexed access plan', () => {
  assert.match(workflow, /0013_rusty_terminal_job_updated_index\.sql/u);
  assert.match(workflow, /idx_rusty_runtime_terminal_jobs_updated/u);
  assert.match(workflow, /EXPLAIN QUERY PLAN/u);
  assert.match(workflow, /INDEXED BY idx_rusty_runtime_terminal_jobs_updated/u);
  assert.match(workflow, /SELECT 'index' AS kind,sql AS value FROM sqlite_master/u);
  assert.match(workflow, /SELECT 'definition',sql FROM sqlite_master/u);
  assert.match(workflow, /gsub\(/u);
  assert.match(workflow, /ascii_downcase/u);
  assert.doesNotMatch(workflow, /deploy-live-release|deploy-isolated-runtime/u);
});
