import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cronWorkflow = readFileSync(new URL('../.github/workflows/rusty-cron-watchdog.yml', import.meta.url), 'utf8');
const publicWorkflow = readFileSync(new URL('../.github/workflows/rusty-public-activity-watchdog.yml', import.meta.url), 'utf8');

test('live Cron analytics and public activity readback use independent, durable scheduled workflows', () => {
  assert.match(cronWorkflow, /- cron: '0,30 \* \* \* \*'/u);
  assert.match(cronWorkflow, /check-live-cron:/u);
  assert.match(cronWorkflow, /group: rusty-independent-cron-wake-watchdog-\$\{\{ github\.ref \}\}/u);
  assert.doesNotMatch(cronWorkflow, /- cron: '(?:20|50) \* \* \* \*'/u);
  assert.doesNotMatch(cronWorkflow, /collect-public-activity:/u);
  assert.doesNotMatch(cronWorkflow, /carry-forward-public-state:/u);

  assert.match(publicWorkflow, /- cron: '20,50 \* \* \* \*'/u);
  assert.doesNotMatch(publicWorkflow, /- cron: '0,30 \* \* \* \*'/u);
  assert.doesNotMatch(publicWorkflow, /carry-forward-public-state:/u);
  assert.match(publicWorkflow, /collect-public-activity:\s*\n\s+if:.*github\.event\.schedule == '20,50 \* \* \* \*'/su);
  assert.equal((publicWorkflow.match(/gh run list --repo "\$GITHUB_REPOSITORY" --workflow rusty-public-activity-watchdog\.yml/gu) ?? []).length, 1);
  assert.match(publicWorkflow, /gh api "repos\/\$GITHUB_REPOSITORY\/actions\/runs\/\$candidate\/artifacts"/u);
  assert.match(publicWorkflow, /select\(\.name == "rusty-public-activity-state" and \.expired == false\)/u);
  assert.match(publicWorkflow, /name: rusty-public-activity-state/u);
  assert.match(publicWorkflow, /retention-days: 30/u);
  assert.match(publicWorkflow, /group: rusty-public-activity-watchdog-\$\{\{ github\.ref \}\}/u);
  assert.match(publicWorkflow, /collect-social-pulse:\s*\n\s+if:.*github\.event\.schedule == '20,50 \* \* \* \*'/su);
  assert.match(publicWorkflow, /CLOUDFLARE_ANALYTICS_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_ANALYTICS_API_TOKEN \}\}/u);
  assert.match(publicWorkflow, /node scripts\/rusty-observability-social-pulse-watchdog\.mjs/u);
  assert.match(publicWorkflow, /name: rusty-observability-social-pulse-state/u);
  assert.match(publicWorkflow, /retention-days: 30/u);
  assert.equal((publicWorkflow.match(/gh run list --repo "\$GITHUB_REPOSITORY" --workflow rusty-public-activity-watchdog\.yml/gu) ?? []).length, 2);
  assert.match(publicWorkflow, /offline-tests:/u);
});
