import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cronWorkflow = readFileSync(new URL('../.github/workflows/rusty-cron-watchdog.yml', import.meta.url), 'utf8');
const publicWorkflow = readFileSync(new URL('../.github/workflows/rusty-public-activity-watchdog.yml', import.meta.url), 'utf8');

test('watchdog workflows remain offline/manual only until scheduled activation is separately approved', () => {
  for (const workflow of [cronWorkflow, publicWorkflow]) {
    assert.match(workflow, /workflow_dispatch:/u);
    assert.match(workflow, /pull_request:/u);
    assert.match(workflow, /offline-tests:/u);
    assert.doesNotMatch(workflow, /(^|\\n)\\s*schedule:/u);
    assert.doesNotMatch(workflow, /check-live-cron:/u);
    assert.doesNotMatch(workflow, /collect-public-activity:/u);
    assert.doesNotMatch(workflow, /CLOUDFLARE_ANALYTICS_API_TOKEN/u);
    assert.doesNotMatch(workflow, /RUSTY_WATCHDOGS_ENABLED/u);
  }
  assert.match(cronWorkflow, /node --test tests\\/rusty-cron-watchdog\\.test\\.mjs/u);
  assert.match(publicWorkflow, /node --test tests\\/rusty-public-activity-watchdog\\.test\\.mjs/u);
});

test('watchdog offline tests do not perform live collection or Cloudflare analytics reads', () => {
  assert.doesNotMatch(cronWorkflow, /scripts\\/rusty-cron-watchdog\\.mjs\\s*$/mu);
  assert.doesNotMatch(publicWorkflow, /scripts\\/rusty-public-activity-watchdog\\.mjs\\s*$/mu);
});
