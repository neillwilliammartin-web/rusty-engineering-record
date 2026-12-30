import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cronWorkflow = readFileSync(new URL('../.github/workflows/rusty-cron-watchdog.yml', import.meta.url), 'utf8');
const publicWorkflow = readFileSync(new URL('../.github/workflows/rusty-public-activity-watchdog.yml', import.meta.url), 'utf8');

test('live Cron analytics and public activity readback use independent, durable scheduled workflows', () => {
  assert.match(cronWorkflow, /- cron: '0,30 \* \* \* \*'/u);
  assert.match(cronWorkflow, /check-live-cron:/u);
  assert.doesNotMatch(cronWorkflow, /- cron: '(?:20|50) \* \* \* \*'/u);
  assert.doesNotMatch(cronWorkflow, /collect-public-activity:/u);
  assert.doesNotMatch(cronWorkflow, /carry-forward-public-state:/u);

  assert.match(publicWorkflow, /- cron: '0,30 \* \* \* \*'/u);
  assert.doesNotMatch(publicWorkflow, /- cron: '(?:20|50) \* \* \* \*'/u);
  assert.doesNotMatch(publicWorkflow, /carry-forward-public-state:/u);
  assert.match(publicWorkflow, /collect-public-activity:\s*\n\s+if:.*github\.event\.schedule == '0,30 \* \* \* \*'/su);
  assert.match(publicWorkflow, /reconcile-d1-account-usage:\s*\n\s+if:.*github\.event\.schedule == '0,30 \* \* \* \*'/su);
  assert.match(publicWorkflow, /ref: rusty-production-release-20261211/u);
  assert.match(publicWorkflow, /node rusty-release\/scripts\/reconcile-rusty-d1-account-usage\.mjs/u);
  assert.match(publicWorkflow, /CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN/u);
  assert.match(publicWorkflow, /group: rusty-account-wide-d1-usage/u);
  assert.equal((publicWorkflow.match(/gh run list --repo "\$GITHUB_REPOSITORY" --workflow rusty-public-activity-watchdog\.yml/gu) ?? []).length, 1);
  assert.match(publicWorkflow, /gh api "repos\/\$GITHUB_REPOSITORY\/actions\/runs\/\$candidate\/artifacts"/u);
  assert.match(publicWorkflow, /select\(\.name == "rusty-public-activity-state" and \.expired == false\)/u);
  assert.match(publicWorkflow, /name: rusty-public-activity-state/u);
  assert.match(publicWorkflow, /retention-days: 30/u);
  assert.match(publicWorkflow, /offline-tests:/u);
});
