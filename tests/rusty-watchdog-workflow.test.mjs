import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cronWorkflow = readFileSync(new URL('../.github/workflows/rusty-cron-watchdog.yml', import.meta.url), 'utf8');
const publicWorkflow = readFileSync(new URL('../.github/workflows/rusty-public-activity-watchdog.yml', import.meta.url), 'utf8');

test('public activity readback is scheduled by the proven Cron watchdog at :20 and :50', () => {
  assert.match(cronWorkflow, /- cron: '20 \* \* \* \*'/u);
  assert.match(cronWorkflow, /- cron: '50 \* \* \* \*'/u);
  assert.match(cronWorkflow, /collect-public-activity:\s*\n\s+if:.*github\.event\.schedule == '20 \* \* \* \*'.*github\.event\.schedule == '50 \* \* \* \*'/su);
  assert.match(cronWorkflow, /carry-forward-public-state:/u);
  assert.match(cronWorkflow, /gh run list --workflow rusty-cron-watchdog\.yml/u);
  assert.match(cronWorkflow, /name: rusty-public-activity-state/u);
  assert.doesNotMatch(publicWorkflow, /^\s+schedule:/mu);
  assert.match(publicWorkflow, /offline-tests:/u);
});
