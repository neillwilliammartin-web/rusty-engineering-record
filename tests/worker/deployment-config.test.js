import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8'));

test('prepared production Worker config uses the V1 entry point and production D1 database', () => {
  assert.equal(config.name, 'rusty-balls-v1-final');
  assert.equal(config.main, 'src/worker/index.js');
  assert.equal(config.compatibility_date, '2026-12-08');
  assert.deepEqual(config.d1_databases, [{
    binding: 'DB',
    database_name: 'rusty-balls-v1-live',
    database_id: '7d3e71bd-77c5-4840-9e72-f38686a900b6',
    migrations_dir: 'migrations'
  }]);
  assert.deepEqual(config.ai, { binding: 'AI' });
});

test('prepared production Worker config cannot start public activity by itself', () => {
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.equal(config.triggers, undefined);
  assert.equal(config.vars.RUSTY_LIVE_TEST_MODE, 'false');
  assert.equal(config.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(config.vars.MOLTBOOK_AGENT_NAME, 'rustybollocks');
  assert.equal(config.vars.MOLTBOOK_AGENT_ID, 'b682038d-a0c4-4db3-bda4-79bb7a103918');
  assert.equal(config.vars.MOLTBOOK_DEFAULT_SUBMOLT, 'general');
  assert.equal(config.vars.MOLTBOOK_API_KEY, undefined);
});


const liveConfig = JSON.parse(readFileSync(new URL('../../wrangler.production-live.jsonc', import.meta.url), 'utf8'));

test('live V1 release keeps free Cloudflare monitoring enabled on every future deploy', () => {
  assert.deepEqual(liveConfig.observability, {
    enabled: true,
    head_sampling_rate: 1,
    redact_query_string: true,
    logs: { enabled: true, head_sampling_rate: 1, invocation_logs: true, persist: true },
    traces: { enabled: true, head_sampling_rate: 1, persist: true },
    issues: { enabled: true }
  });
});

test('live V1 release uses the approved 15-and-45-minute schedule and ends observation mode', () => {
  assert.equal(liveConfig.name, 'rusty-balls-v1-staging-readonly');
  assert.equal(liveConfig.main, 'src/worker/index.js');
  assert.deepEqual(liveConfig.triggers.crons, ['15,45 * * * *']);
  assert.equal(liveConfig.vars.RUSTY_LIVE_TEST_MODE, 'false');
  assert.equal(liveConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'true');
  assert.equal(liveConfig.vars.MOLTBOOK_AGENT_NAME, 'rustybollocks');
  assert.equal(liveConfig.d1_databases[0].database_id, '7d3e71bd-77c5-4840-9e72-f38686a900b6');
  assert.equal(liveConfig.workers_dev, false);
  assert.equal(liveConfig.preview_urls, false);
});
