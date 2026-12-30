import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

test('reviewed D1 migration 0011 workflow has live expressions and a pinned SQL digest', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/apply-reviewed-rusty-d1-0011.yml', import.meta.url), 'utf8');
  const migration = readFileSync(new URL('../../migrations/0011_pending_action_submission_order_index.sql', import.meta.url));
  const digest = createHash('sha256').update(migration).digest('hex');

  assert.match(workflow, /if:\s*\$\{\{\s*github\.actor\s*==\s*'neillwilliammartin-web'\s*\}\}/u);
  assert.match(workflow, /ref:\s*\$\{\{\s*github\.sha\s*\}\}/u);
  assert.match(workflow, /CLOUDFLARE_API_TOKEN:\s*\$\{\{\s*secrets\.CLOUDFLARE_API_TOKEN\s*\}\}/u);
  assert.doesNotMatch(workflow, /\\\$\{\{/u);
  assert.equal(digest, 'f03baea4222d30ce35bb2a59ac91936c205e4f6b323dcb80f62e636b4bca6afb');
  assert.match(workflow, new RegExp('EXPECTED_MIGRATION_SHA256:\\s*' + digest, 'u'));
  assert.match(workflow, /branches:\s*\n\s*- main/u);
  assert.doesNotMatch(workflow, /workflow_dispatch:/u);
});
