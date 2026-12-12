import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const config = JSON.parse(await readFile(new URL('../../wrangler.isolated-runtime.jsonc', import.meta.url), 'utf8'));

test('isolated runtime diagnostic route is temporary and cannot perform public work', () => {
  assert.equal(config.name, 'rusty-isolated-test-worker-20261209');
  assert.equal(config.workers_dev, true, 'the isolated diagnostic route must be reachable during the gated runtime proof');
  assert.equal(config.preview_urls, false, 'preview URLs remain disabled');
  assert.equal(config.ai, undefined, 'no Workers AI binding is allowed');
  assert.deepEqual(config.triggers?.crons ?? [], [], 'no Cron is allowed');
  assert.equal(config.vars?.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(config.vars?.RUSTY_ISOLATED_NO_NETWORK, 'true');
  assert.equal(config.d1_databases?.length, 1);
  assert.equal(config.d1_databases?.[0]?.database_name, 'rusty-isolated-clean-test-20261210');
  assert.equal(config.kv_namespaces?.length, 1);
  assert.equal(config.kv_namespaces?.[0]?.binding, 'TEST_KV');
});
