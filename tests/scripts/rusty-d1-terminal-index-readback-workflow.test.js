import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../../.github/workflows/verify-reviewed-rusty-d1-0013.yml', import.meta.url), 'utf8');
const verifier = readFileSync(new URL('../../scripts/verify-rusty-d1-terminal-index-readback.mjs', import.meta.url), 'utf8');

test('post-apply verification is manual-only and requires the exact owner approval phrase', () => {
  assert.match(workflow, /workflow_dispatch:/u);
  assert.match(workflow, /VERIFY RUSTY D1 MIGRATION 0013/u);
  assert.match(workflow, /github\.actor == 'neillwilliammartin-web'/u);
  assert.match(workflow, /cancel-in-progress: false/u);
  assert.doesNotMatch(workflow, /^\s*(?:push|schedule):/mu);
});

test('verification workflow is read-only and cannot apply migrations or deploy a Worker', () => {
  assert.match(workflow, /SELECT 'migration'/u);
  assert.match(workflow, /EXPLAIN QUERY PLAN/u);
  assert.doesNotMatch(workflow, /wrangler|migrations apply|CREATE\s+(?:INDEX|TABLE)|INSERT\s+INTO|UPDATE\s+|DELETE\s+FROM|deploy-live-release|deploy-isolated-runtime/iu);
  assert.match(workflow, /verify-rusty-d1-terminal-index-readback\.mjs/u);
  assert.match(verifier, /verifyTerminalIndexReadback/u);
});


test('readback parser proves zero D1 writes and an indexed search without a table scan', () => {
  assert.match(verifier, /meta\?\.rows_written/u);
  assert.ok(verifier.includes(String.raw`\bSEARCH\s+rusty_runtime_records\s+USING\s+`));
  assert.ok(verifier.includes(String.raw`\bSCAN\s+rusty_runtime_records\b`));
});
