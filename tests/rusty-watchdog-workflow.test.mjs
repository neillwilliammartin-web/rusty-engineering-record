import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cronWorkflow = readFileSync(new URL('../.github/workflows/rusty-cron-watchdog.yml', import.meta.url), 'utf8');
const publicWorkflow = readFileSync(new URL('../.github/workflows/rusty-public-activity-watchdog.yml', import.meta.url), 'utf8');

test('live Cron analytics and public activity readback use independent scheduled workflows', () => {
  assert.match(cronWorkflow, /- cron: '0,30 \* \* \* \*'/u);
  assert.match(cronWorkflow, /check-live-cron:/u);
  assert.doesNotMatch(cronWorkflow, /- cron: '(?:20|50) \* \* \* \*'/u);
  assert.doesNotMatch(cronWorkflow, /collect-public-activity:/u);
  assert.doesNotMatch(cronWorkflow, /carry-forward-public-state:/u);

  assert.match(publicWorkflow, /- cron: '0,30 \* \* \* \*'/u);
  assert.match(publicWorkflow, /- cron: '20 \* \* \* \*'/u);
  assert.match(publicWorkflow, /- cron: '50 \* \* \* \*'/u);
  assert.match(publicWorkflow, /carry-forward-public-state:\s*\n\s+if:.*github\.event\.schedule == '0,30 \* \* \* \*'/su);
  assert.match(publicWorkflow, /workflow_run:\s*\n\s+workflows: \["Rusty independent Cron wake watchdog"\]/u);
  assert.match(publicWorkflow, /collect-public-activity:\s*\n\s+if:.*github\.event\.schedule == '20 \* \* \* \*'.*github\.event\.schedule == '50 \* \* \* \*'/su);
  assert.match(publicWorkflow, /github\.event\.workflow_run\.event == 'schedule'/u);
  assert.match(publicWorkflow, /isPublicReadbackDue/u);
  assert.match(publicWorkflow, /\.event == "workflow_run"/u);
  assert.equal((publicWorkflow.match(/gh run list --workflow rusty-public-activity-watchdog\.yml/gu) ?? []).length, 2);
  assert.doesNotMatch(publicWorkflow, /gh run list --workflow rusty-cron-watchdog\.yml/u);
  assert.match(publicWorkflow, /name: rusty-public-activity-state/u);
  assert.match(publicWorkflow, /offline-tests:/u);
});
