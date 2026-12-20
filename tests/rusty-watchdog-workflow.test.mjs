import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cronWorkflow = readFileSync(new URL('../.github/workflows/rusty-cron-watchdog.yml', import.meta.url), 'utf8');
const publicWorkflow = readFileSync(new URL('../.github/workflows/rusty-public-activity-watchdog.yml', import.meta.url), 'utf8');

test('watchdog workflows remain offline/manual only until scheduled activation is separately approved', () => {
  for (const workflow of [cronWorkflow, publicWorkflow]) {
    assert.ok(workflow.includes('workflow_dispatch:'));
    assert.ok(workflow.includes('pull_request:'));
    assert.ok(workflow.includes('offline-tests:'));
    assert.ok(!workflow.includes('schedule:'));
    assert.ok(!workflow.includes('check-live-cron:'));
    assert.ok(!workflow.includes('collect-public-activity:'));
    assert.ok(!workflow.includes('CLOUDFLARE_ANALYTICS_API_TOKEN'));
    assert.ok(!workflow.includes('RUSTY_WATCHDOGS_ENABLED'));
  }
  assert.ok(cronWorkflow.includes('node --test tests/rusty-cron-watchdog.test.mjs'));
  assert.ok(publicWorkflow.includes('node --test tests/rusty-public-activity-watchdog.test.mjs'));
});

test('watchdog workflows do not invoke live collection scripts', () => {
  assert.ok(!cronWorkflow.includes('node scripts/rusty-cron-watchdog.mjs'));
  assert.ok(!publicWorkflow.includes('node scripts/rusty-public-activity-watchdog.mjs'));
});
