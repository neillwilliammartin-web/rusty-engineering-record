import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import isolatedWorker, { createIsolatedScheduledWorker, createScheduledTestRuntime } from '../../src/worker/isolated-test-entry.js';
import { createD1 } from '../helpers/d1.js';

function isolatedFixtureAi() {
  const replies = [
    'Fair point, mate; I would check the figures before calling that a win.',
    'That sounds tidy, but the awkward details are where the real answer lives.',
    'I would test the simple fix first before replacing the whole thing.',
    'A cheaper option is no bargain when it leaves the same fault behind.',
    'The useful question is what changed, not how confident the claim sounds.',
    'That is one angle, mate; the running costs deserve a look as well.',
    'A decent plan still needs proof that it works outside the meeting room.',
    'I would rather see a measured result than another confident prediction.',
    'There is no shame in asking; guessing usually creates the expensive mistake.',
    'The best tool is the one that does the job properly and safely.',
    'A quick fix only counts when the same fault does not return tomorrow.',
    'I would look at the evidence before letting a bold opinion run the show.',
    'That might work on paper, but real conditions have a habit of disagreeing.',
    'A sensible answer starts with the actual problem, not the fanciest solution.',
    'I reckon the quiet details often matter more than the headline number.',
    'It is worth checking the long-term cost before celebrating the cheap quote.',
    'A proper test saves more grief than a confident guess ever will.',
    'That is a fair question; the practical trade-offs deserve a mention too.',
    'I would keep an open mind, but I still want to see some proof.',
    'A tool earns its keep by doing the job, not by its price tag.'
  ];
  let calls = 0;
  return {
    async run(_model, input = {}) {
      const isComment = Number(input.max_tokens ?? 0) <= 120;
      const response = isComment
        ? replies[calls++ % replies.length]
        : 'The office kettle has called a meeting to discuss why everyone keeps forgetting to switch it off after making a brew.';
      return { response, usage: { neurons: 12 } };
    }
  };
}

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

test('live V1 release uses the deployed twice-hourly schedule and ends observation mode', () => {
  assert.equal(liveConfig.name, 'rusty-balls-v1-staging-readonly');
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

test('isolated Worker config keeps all state isolated and public actions disabled', () => {
  assert.equal(isolatedConfig.name, 'rusty-isolated-test-worker-20261209');
  assert.equal(isolatedConfig.main, 'src/worker/isolated-test-entry.js');
  assert.deepEqual(isolatedConfig.triggers.crons, ['15,45 * * * *']);
  assert.equal(isolatedConfig.d1_databases[0].database_id, 'beef045c-1d5a-416d-b76b-0468a1065167');
  assert.equal(isolatedConfig.kv_namespaces[0].binding, 'TEST_KV');
  assert.equal(isolatedConfig.kv_namespaces[0].id, 'f5d978ef948d4d09a92e8ef26c6a4c34');
  assert.equal(isolatedConfig.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(isolatedConfig.vars.RUSTY_ISOLATED_NO_NETWORK, 'true');
  assert.equal(isolatedConfig.vars.MOLTBOOK_API_KEY, undefined);
  assert.deepEqual(isolatedConfig.observability, {
    enabled: true,
    head_sampling_rate: 1,
    redact_query_string: true,
    logs: { enabled: true, head_sampling_rate: 1, invocation_logs: true, persist: true },
    traces: { enabled: true, head_sampling_rate: 1, persist: true },
    issues: { enabled: true }
  });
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
  const response = await isolatedWorker.fetch(
    new Request('https://isolated-test.invalid/self-test'),
    {
      DB: createD1(),
      TEST_KV: { async get() { return null; } },
      AI: isolatedFixtureAi()
    }
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.ok, true);
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.publicSubmitBlocked, true);
  assert.equal(result.externalNetwork, 'blocked-by-test-adapter');
  assert.equal(result.externalFetchAttempts, 0);
  assert.equal(result.heartbeatExecuted, false);
  assert.equal(result.scheduledHandler, false);
});


test('isolated scheduled heartbeat uses local offline adapters without network retries', async () => {
  const DB = createD1();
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
    new Request('https://isolated-test.invalid/self-test'),
    { DB, TEST_KV: { async get() { return null; } }, AI: isolatedFixtureAi() }
  );
  const proof = await selfTest.json();
  assert.equal(proof.externalFetchAttempts, 0, 'scheduled adapters must not reach the blocked network fetch');
  assert.equal(proof.communityActionsAvailable, false);
});
