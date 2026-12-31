import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const workflow = readFileSync(
  new URL('../../.github/workflows/rusty-fast-feedback.yml', import.meta.url),
  'utf8'
);

test('fast PR feedback concurrency is scoped to the exact head SHA', () => {
  assert.match(
    workflow,
    /group:\s*rusty-fast-pr-\$\{\{\s*github\.event\.pull_request\.number\s*\}\}-\$\{\{\s*github\.event\.pull_request\.head\.sha\s*\}\}/u
  );
  assert.match(workflow, /cancel-in-progress:\s*true/u,
    'duplicate runs for the same exact head may still be cancelled');
});
