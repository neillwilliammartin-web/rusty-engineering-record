import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('scheduled D1 poller checks out the exact commit that triggered the schedule', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/rusty-d1-account-usage-reconciliation.yml', import.meta.url), 'utf8');
  assert.match(workflow, /schedule:\s*\n\s*- cron:\s*'10,40 \\* \\* \\* \\*'/u);
  assert.match(workflow, /actions\/checkout@v4\s*\n\s*with:\s*\n\s*ref:\s*\$\{\{\s*github\.sha\s*\}\}/u);
  assert.match(workflow, /node scripts\/reconcile-rusty-d1-account-usage\.mjs/u);
});
