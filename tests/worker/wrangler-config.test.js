import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function readJsonc(path) {
  const source = readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
  return JSON.parse(source.split('\n').filter(line => !line.trimStart().startsWith('//')).join('\n'));
}

test('default Wrangler config is inert and cannot touch Rusty production resources', () => {
  const config = readJsonc('wrangler.jsonc');
  assert.equal(config.name, 'rusty-offline-default-config');
  assert.equal(config.main, 'src/worker/isolated-test-entry.js');
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.equal(config.ai, undefined);
  assert.equal(config.d1_databases, undefined);
  assert.equal(config.kv_namespaces, undefined);
  assert.equal(config.r2_buckets, undefined);
  assert.equal(config.durable_objects, undefined);
  assert.equal(config.triggers, undefined);
  assert.equal(config.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(config.vars.RUSTY_ISOLATED_NO_NETWORK, 'true');
});

test('only the explicit live deployment script selects the production Worker config', () => {
  const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(packageJson.scripts['deploy:live'], 'wrangler deploy --config wrangler.production-live.jsonc');

  const config = readJsonc('wrangler.production-live.jsonc');
  assert.equal(config.name, 'rusty-moltbook-live');
  assert.equal(config.main, 'src/worker/index.js');
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.deepEqual(config.triggers.crons, ['15,45 * * * *']);
  assert.equal(config.d1_databases.length, 1);
  assert.equal(config.d1_databases[0].binding, 'DB');
  assert.equal(config.ai.binding, 'AI');
  assert.equal(config.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'true');
  assert.equal(config.vars.RUSTY_LIVE_TEST_MODE, 'false');
});
