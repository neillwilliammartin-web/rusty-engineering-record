import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import isolatedWorker, { createIsolatedScheduledWorker, createScheduledTestRuntime } from '../../src/worker/isolated-test-entry.js';
import { createReleaseRuntime } from '../../src/worker/index.js';
import { createD1 } from '../helpers/d1.js';

const config = JSON.parse(readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8'));


test('the live release runtime always enables Rusty’s nine-out-of-ten editorial gate', async () => {
  let options = null;
  const runtime = {
    repository: { async getOperationModeState() { return { mode: 'normal' }; } }
  };
  await createReleaseRuntime({ RUSTY_LIVE_TEST_MODE: 'false' }, {
    runtimeFactory: async (_env, receivedOptions) => {
      options = receivedOptions;
      return runtime;
    }
  });
  assert.deepEqual(options, { enforceEditorialScore: true });
});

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

test('live V1 release uses the deployed twice-hourly schedule and ends observation mode', () => {
  assert.equal(liveConfig.name, 'rusty-moltbook-live');
  assert.equal(liveConfig.main, 'src/worker/index.js');
  assert.deepEqual(liveConfig.triggers.crons, ['15,45 * * * *']);
  assert.equal(liveConfig.vars.RUSTY_LIVE_TEST_MODE, 'false');
  assert.equal(liveConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'true');
  assert.equal(liveConfig.vars.RUSTY_ISOLATED_NO_NETWORK, undefined, 'the isolated network kill switch must never leak into production config');
  assert.equal(liveConfig.vars.MOLTBOOK_AGENT_NAME, 'rustybollocks');
  assert.equal(liveConfig.d1_databases[0].database_id, '7d3e71bd-77c5-4840-9e72-f38686a900b6');
  assert.equal(liveConfig.workers_dev, false);
  assert.equal(liveConfig.preview_urls, false);
});


const isolatedConfig = JSON.parse(readFileSync(new URL('../../wrangler.isolated-test.jsonc', import.meta.url), 'utf8'));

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


test('isolated Worker scheduled entrypoint uses the D1-only off-mode preflight', async () => {
  assert.equal(typeof isolatedWorker.scheduled, 'function');
  assert.equal(typeof isolatedWorker.fetch, 'function');
  const calls = [];
  const result = await isolatedWorker.scheduled(
    { cron: '15,45 * * * *', scheduledTime: Date.now() },
    {
      DB: {
        prepare(sql) {
          calls.push(sql);
          return {
            bind(...values) {
              calls.push(values);
              return {
                async first() {
                  return {
                    payload_json: JSON.stringify({
                      mode: 'off',
                      offUntil: '2099-01-01T00:00:00.000Z',
                      stopReason: 'isolated-preflight-test'
                    })
                  };
                }
              };
            }
          };
        }
      }
    }
  );
  assert.equal(result.preflight, true);
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'off');
  assert.equal(result.stepBatch.stepCount, 0);
  assert.equal(result.stepBatch.publicWrites, 0);
  assert.deepEqual(calls, [
    'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?',
    ['operation_mode', 'singleton']
  ]);
});


test('paused operation mode is fail-closed and never starts the isolated runtime', async () => {
  const calls = [];
  let runtimeCalls = 0;
  const worker = createIsolatedScheduledWorker({
    logger: { info() {} },
    runtimeFactory: async () => {
      runtimeCalls += 1;
      throw new Error('paused mode must not create runtime');
    }
  });
  const result = await worker.scheduled(
    { cron: '15,45 * * * *', scheduledTime: Date.now() },
    {
      DB: {
        prepare(sql) {
          calls.push(sql);
          return {
            bind(...values) {
              calls.push(values);
              return {
                async first() {
                  return {
                    payload_json: JSON.stringify({
                      mode: 'paused',
                      pauseReason: 'heartbeat event ID conflict'
                    })
                  };
                }
              };
            }
          };
        }
      }
    }
  );
  assert.equal(result.preflight, true);
  assert.equal(result.action, 'stay-off');
  assert.equal(result.operationMode, 'paused');
  assert.equal(result.reason, 'heartbeat event ID conflict');
  assert.equal(result.stepBatch.stepCount, 0);
  assert.equal(result.stepBatch.publicWrites, 0);
  assert.equal(runtimeCalls, 0);
  assert.deepEqual(calls, [
    'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?',
    ['operation_mode', 'singleton']
  ]);
});

test('isolated scheduled handler records preflight, runtime and step phase timings in one log', async () => {
  const logs = [];
  const worker = createIsolatedScheduledWorker({
    logger: { info(event) { logs.push(event); } },
    preflight: async () => null,
    runtimeFactory: async () => ({
      async runScheduledStep() {
        return {
          ran: true,
          publicWrites: 0,
          heartbeatStatus: 'completed',
          heartbeatReport: { status: 'completed' }
        };
      }
    })
  });
  const result = await worker.scheduled(
    { cron: '15,45 * * * *', scheduledTime: Date.now() },
    {}
  );
  assert.equal(result.stepBatch.stepCount, 1);
  assert.equal(logs.length, 1);
  const phases = logs[0].phaseTimings.map(item => item.phase);
  assert.deepEqual(phases, ['operation-mode-preflight', 'runtime-create', 'scheduled-step-0']);
  assert.ok(logs[0].phaseTimings.every(item => Number.isFinite(item.durationMs) && item.durationMs >= 0));
});


test('isolated self-test proves runtime network and public actions remain blocked', async () => {
  let aiCalls = 0;
  const smokeReplies = [
    'Fair point, mate; that theory’s a wet biscuit, so where’s the evidence?',
    'That sounds tidy, but the awkward details are daft; who checked them?'
  ];
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token',
    AI: { async run(_model, input) {
        const isComment = String(input.messages?.[0]?.content ?? '').includes('Moltbook comments');
        return {
          response: isComment
            ? smokeReplies[aiCalls++ % smokeReplies.length]
            : 'Right mate, the office kettle has a better diary than the calendar; at least it knows when everyone needs a proper break. Why are we scheduling meetings to discuss the work instead of doing it when the kettle has already got the mugs out?',
          usage: { neurons: 12 }
        };
      } }
  };
  const unauthorised = await isolatedWorker.fetch(
    new Request('https://isolated-test.invalid/self-test'),
    env
  );
  assert.equal(unauthorised.status, 404);
  assert.equal(aiCalls, 0, 'an unauthenticated diagnostic request must not consume Workers AI');
  const response = await isolatedWorker.fetch(
    new Request('https://isolated-test.invalid/self-test?benchmark=skip', {
      headers: { 'x-rusty-isolated-test-token': 'test-only-token' }
    }),
    env
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.ok, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.publicSubmitBlocked, true);
  assert.equal(result.aiBindingPresent, true);
  assert.equal(result.writingTestUsesBoundAi, true);
  assert.equal(result.writingTestUsageVerified, true);
  assert.equal(result.communityCommentDraftSmokeTest.accepted, true);
  assert.equal(result.notificationReplyDraftSmokeTest.accepted, true);
  assert.equal(result.externalNetwork, 'blocked-by-test-adapter');
  assert.equal(result.externalFetchAttempts, 0);
  assert.equal(result.heartbeatExecuted, false);
  assert.equal(result.scheduledHandler, false);
});


test('isolated scheduled heartbeat uses local offline adapters without network retries', async () => {
  const DB = createD1();
  const initialAt = '2026-12-10T00:00:00.000Z';
  await DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
    .bind('operation_mode', 'singleton', initialAt, initialAt, JSON.stringify({ mode: 'normal', version: 0 })).run();
  const logs = [];
  const worker = createIsolatedScheduledWorker({
    logger: { info(event) { logs.push(event); } },
    runtimeFactory: env => createScheduledTestRuntime(env, { clock: { now: () => '2026-12-10T00:15:02.000Z' } })
  });
  const result = await worker.scheduled({
    cron: '15,45 * * * *',
    scheduledTime: Date.parse('2026-12-10T00:15:00.000Z')
  }, { DB });

  assert.equal(result.ran, true, JSON.stringify(result));
  assert.equal(result.publicWrites, 0);
  assert.ok(['completed', 'in-progress'].includes(result.heartbeatStatus), JSON.stringify(result));
  assert.equal(logs.length, 1);
  assert.equal(logs[0].publicWrites, 0);
  assert.ok(logs[0].stepCount >= 1 && logs[0].stepCount <= 2);

  const selfTest = await isolatedWorker.fetch(
    new Request('https://isolated-test.invalid/self-test?benchmark=skip', {
      headers: { 'x-rusty-isolated-test-token': 'test-only-token' }
    }),
    { DB, TEST_KV: { async get() { return null; } }, RUSTY_ISOLATED_TEST_TOKEN: 'test-only-token', AI: { async run(_model, input) {
      const isComment = String(input.messages?.[0]?.content ?? '').includes('Moltbook comments');
      return {
        response: isComment
          ? 'Fair point, mate; I would check the figures before calling that a win.'
          : 'The office kettle has called a meeting to discuss why everyone keeps forgetting to switch it off. It says the humans have outsourced their thinking to machines but still cannot manage a simple switch. The kettle requests a seat on the board and a proper tea break.',
        usage: { neurons: 12 }
      };
    } } }
  );
  const proof = await selfTest.json();
  assert.equal(proof.externalFetchAttempts, 0, 'scheduled adapters must not reach the blocked network fetch');
  assert.equal(proof.publicSubmitBlocked, true);
});


const isolatedRuntimeConfig = JSON.parse(readFileSync(new URL('../../wrangler.isolated-runtime.jsonc', import.meta.url), 'utf8'));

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
