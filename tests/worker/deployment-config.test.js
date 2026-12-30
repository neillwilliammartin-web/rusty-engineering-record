import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import isolatedWorker from '../../src/worker/isolated-test-entry.js';
import { createReleaseRuntime, readOperationModePreflight } from '../../src/worker/index.js';
import { createD1 } from '../helpers/d1.js';

function readJsonc(path) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  return JSON.parse(source.split('\n').filter(line => !line.trimStart().startsWith('//')).join('\n'));
}

const defaultConfig = readJsonc('../../wrangler.jsonc');
const liveConfig = readJsonc('../../wrangler.production-live.jsonc');
const packageManifest = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

test('production deployment cannot bypass the exact-source controlled release workflow', () => {
  assert.equal(packageManifest.scripts['deploy:live'], undefined,
    'a direct Wrangler live-deploy script would bypass source-CI and isolated-runtime release gates');
});



test('the live release runtime always enables independent editorial review', async () => {
  let options = null;
  const runtime = {
    repository: { async getOperationModeState() { return { mode: 'online' }; } }
  };
  await createReleaseRuntime({ RUSTY_LIVE_TEST_MODE: 'false' }, {
    runtimeFactory: async (_env, receivedOptions) => {
      options = receivedOptions;
      return runtime;
    }
  });
  assert.deepEqual(options, { enforceEditorialScore: true, workProfile: 'all' });
});

test('production Worker config uses the V1 entry point and production D1 database', () => {
  assert.equal(liveConfig.name, 'rusty-moltbook-live');
  assert.equal(liveConfig.main, 'src/worker/workflow/index.js');
  assert.equal(liveConfig.compatibility_date, '2026-12-08');
  assert.deepEqual(liveConfig.d1_databases, [{
    binding: 'DB',
    database_name: 'rusty-balls-v1-live',
    database_id: '7d3e71bd-77c5-4840-9e72-f38686a900b6',
    migrations_dir: 'migrations'
  }]);
  assert.deepEqual(liveConfig.ai, { binding: 'AI' });
  assert.deepEqual(liveConfig.workflows, [{
    name: 'rusty-research-workflow',
    binding: 'RUSTY_RESEARCH_WORKFLOW',
    class_name: 'RustyResearchWorkflow'
  }]);
  assert.equal(liveConfig.vars.RUSTY_WORKFLOW_REQUIRED, 'true');
});

test('default Wrangler config is inert and cannot touch production resources', () => {
  assert.equal(defaultConfig.name, 'rusty-offline-default-config');
  assert.equal(defaultConfig.main, 'src/worker/isolated-test-entry.js');
  assert.equal(defaultConfig.workers_dev, false);
  assert.equal(defaultConfig.preview_urls, false);
  assert.equal(defaultConfig.triggers, undefined);
  assert.equal(defaultConfig.ai, undefined);
  assert.equal(defaultConfig.d1_databases, undefined);
  assert.equal(defaultConfig.kv_namespaces, undefined);
  assert.equal(defaultConfig.r2_buckets, undefined);
  assert.equal(defaultConfig.durable_objects, undefined);
  assert.equal(defaultConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(defaultConfig.vars.RUSTY_ISOLATED_NO_NETWORK, 'true');
  assert.equal(defaultConfig.vars.MOLTBOOK_API_KEY, undefined);
});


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

test('live V1 release keeps the deployed twice-hourly online schedule', () => {
  assert.equal(liveConfig.name, 'rusty-moltbook-live');
  assert.equal(liveConfig.main, 'src/worker/workflow/index.js');
  assert.deepEqual(liveConfig.triggers.crons, ['15,45 * * * *']);
  assert.deepEqual(liveConfig.workflows, [{
    name: 'rusty-research-workflow',
    binding: 'RUSTY_RESEARCH_WORKFLOW',
    class_name: 'RustyResearchWorkflow'
  }]);
  assert.equal(liveConfig.vars.RUSTY_WORKFLOW_REQUIRED, 'true');
  assert.equal(liveConfig.vars.RUSTY_LIVE_TEST_MODE, 'false');
  assert.equal(liveConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'true');
  assert.equal(liveConfig.vars.RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT, undefined, 'comment publication is not a mandatory per-heartbeat deployment switch');
  assert.equal(liveConfig.vars.RUSTY_ISOLATED_NO_NETWORK, undefined, 'the isolated network kill switch must never leak into production config');
  assert.equal(liveConfig.vars.MOLTBOOK_AGENT_NAME, 'rustybollocks');
  assert.equal(liveConfig.d1_databases[0].database_id, '7d3e71bd-77c5-4840-9e72-f38686a900b6');
  assert.equal(liveConfig.workers_dev, false);
  assert.equal(liveConfig.preview_urls, false);
});


const isolatedConfig = readJsonc('../../wrangler.isolated-test.jsonc');

test('offline test harness config has no Cloudflare AI, database, storage or public Worker bindings', () => {
  assert.equal(isolatedConfig.name, 'rusty-offline-test-harness');
  assert.equal(isolatedConfig.main, 'src/worker/isolated-test-entry.js');
  assert.equal(isolatedConfig.triggers, undefined);
  assert.equal(isolatedConfig.ai, undefined, 'offline tests must never bind real Workers AI');
  assert.equal(isolatedConfig.d1_databases, undefined, 'offline tests must never bind Cloudflare D1');
  assert.equal(isolatedConfig.kv_namespaces, undefined, 'offline tests must never bind Cloudflare KV');
  assert.equal(isolatedConfig.r2_buckets, undefined);
  assert.equal(isolatedConfig.durable_objects, undefined);
  assert.equal(isolatedConfig.workers_dev, false, 'the offline harness must not expose a public Worker URL');
  assert.equal(isolatedConfig.preview_urls, false);
  assert.equal(isolatedConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(isolatedConfig.vars.RUSTY_ISOLATED_NO_NETWORK, 'true');
  assert.equal(isolatedConfig.vars.MOLTBOOK_API_KEY, undefined);
});


test('isolated diagnostic Worker has no scheduled handler or Cron trigger', () => {
  assert.equal(typeof isolatedWorker.fetch, 'function');
  assert.equal(isolatedWorker.scheduled, undefined);
});

test('retired isolated AI self-test endpoint stays disabled and cannot consume Workers AI', async () => {
  let aiCalls = 0;
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token',
    AI: { async run() { aiCalls += 1; throw new Error('isolated diagnostic must not call AI'); } }
  };
  const unauthorised = await isolatedWorker.fetch(
    new Request('https://isolated-test.invalid/self-test'),
    env
  );
  assert.equal(unauthorised.status, 404);
  const response = await isolatedWorker.fetch(
    new Request('https://isolated-test.invalid/self-test?benchmark=skip', {
      headers: { 'x-rusty-isolated-test-token': 'test-only-token' }
    }),
    env
  );
  const result = await response.json();
  assert.equal(response.status, 410);
  assert.equal(result.reason, 'real-ai-self-test-disabled-in-isolated-worker');
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.externalFetchAttempts, 0);
  assert.equal(aiCalls, 0, 'the retired diagnostic must never invoke Workers AI');
});


const isolatedRuntimeConfig = readJsonc('../../wrangler.isolated-runtime.jsonc');

test('isolated runtime proof config uses only isolated D1/KV and disables AI, Cron and public actions', () => {
  assert.equal(isolatedRuntimeConfig.name, 'rusty-isolated-test-worker-20261209');
  assert.equal(isolatedRuntimeConfig.main, 'src/worker/isolated-test-entry.js');
  assert.equal(isolatedRuntimeConfig.workers_dev, true, 'the guarded workflow temporarily enables the isolated diagnostic hostname');
  assert.equal(isolatedRuntimeConfig.preview_urls, false);
  assert.equal(isolatedRuntimeConfig.ai, undefined, 'isolated runtime proof must not spend Workers AI');
  assert.equal(isolatedRuntimeConfig.triggers, undefined, 'isolated runtime proof must not create a Cron schedule');
  assert.deepEqual(isolatedRuntimeConfig.d1_databases.map(item => item.database_id), ['beef045c-1d5a-416d-b76b-0468a1065167']);
  assert.deepEqual(isolatedRuntimeConfig.kv_namespaces.map(item => item.id), ['f5d978ef948d4d09a92e8ef26c6a4c34']);
  assert.equal(isolatedRuntimeConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(isolatedRuntimeConfig.vars.RUSTY_ISOLATED_NO_NETWORK, 'true');
  assert.equal(isolatedRuntimeConfig.vars.MOLTBOOK_AGENT_ID, '00000000-0000-4000-8000-000000000000');
});


test('a saved D1 daily-read lock is shown with its own code, child-simple message and exact reset', async () => {
  const saved = {
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-read allowance',
    stoppedAt: '2026-12-17T22:00:00.000Z',
    offUntil: '2026-12-18T00:00:00.000Z'
  };
  const env = {
    DB: {
      prepare() {
        return { bind() { return { all: async () => ({ results: [{ payload_json: JSON.stringify(saved) }], meta: { rows_read: 1, rows_written: 0 } }) }; } };
      }
    }
  };
  const result = await readOperationModePreflight({ env, now: Date.parse('2026-12-17T22:30:00.000Z') });
  assert.equal(result.result.errorCode, 'RST-RES-001');
  assert.equal(result.result.errorDescription, "Rusty has used all of today's free database reads. He will be back at 00:00 UTC.");
  assert.equal(result.result.errorCategory, 'resource');
  assert.equal(result.result.retryable, false);
  assert.equal(result.result.offUntil, '2026-12-18T00:00:00.000Z');
});

test('a legacy D1 daily row-write lock is normalized by the scheduler, not the early OFFLINE preflight', async () => {
  const saved = {
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-write allowance',
    stoppedAt: '2026-12-17T22:00:00.000Z',
    offUntil: '2026-12-18T00:00:00.000Z',
    firstOfficialHeartbeatAt: '2026-12-18T00:15:00.000Z'
  };
  const env = {
    DB: {
      prepare() {
        return { bind() { return { all: async () => ({ results: [{ payload_json: JSON.stringify(saved) }], meta: { rows_read: 1, rows_written: 0 } }) }; } };
      }
    }
  };
  const result = await readOperationModePreflight({ env, now: Date.parse('2026-12-17T22:30:00.000Z') });
  assert.equal(result, null, 'a row-write marker must not bypass scheduler normalization or keep the Worker offline');
});

test('a row-write exhaustion error during read-only preflight stops only this wake and remains online', async () => {
  const env = {
    DB: {
      prepare() {
        return { bind() { return { all: async () => {
          throw new Error("D1_ERROR: Your account has exceeded D1's free tier daily row write limit.");
        } }; } };
      }
    }
  };
  const result = await readOperationModePreflight({ env, now: Date.parse('2026-12-17T22:30:00.000Z') });
  assert.equal(result.skip, true);
  assert.equal(result.result.action, 'stop-current-wake');
  assert.equal(result.result.operationMode, 'online');
  assert.equal(result.result.heartbeatStatus, 'failed');
  assert.equal(result.result.errorCode, 'RST-RES-004');
  assert.equal(result.result.offUntil, undefined);
  assert.equal(result.result.resourceLock, undefined);
});
