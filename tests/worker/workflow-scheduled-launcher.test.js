import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createWorker } from '../../src/worker/index.js';
import { OFFICIAL_CRON } from '../../src/worker/scheduled-handler.js';

test('Workflow-required Cron path starts the Workflow without a second PostHog report', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (...args) => { requests.push(args); return { ok: true }; };
  try {
    const created = [];
    const pending = [];
    const app = createWorker({
      createRuntime: async () => { throw new Error('Workflow mode must not construct the legacy runtime'); },
      logger: { info() {} }
    });
    const env = {
      RUSTY_WORKFLOW_REQUIRED: 'true',
      DB: {
        prepare(sql) {
          assert.equal(sql, 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1');
          return {
            bind(...values) {
              assert.deepEqual(values, ['operation_mode', 'singleton']);
              return {
                async all() {
                  return {
                    results: [{ payload_json: JSON.stringify({ mode: 'online', version: 1 }) }],
                    meta: { rows_read: 1, rows_written: 0 }
                  };
                }
              };
            }
          };
        }
      },
      POSTHOG_PROJECT_API_KEY: 'test-project-token',
      RUSTY_RESEARCH_WORKFLOW: {
        async create({ id }) { created.push(id); return { id }; },
        async get(id) { return { id, async status() { return { status: 'running' }; } }; }
      }
    };
    const result = await app.scheduled({
      cron: OFFICIAL_CRON,
      scheduledTime: Date.parse('2026-12-23T17:15:00.000Z')
    }, env, { waitUntil(promise) { pending.push(promise); } });

    assert.equal(result.action, 'workflow-started');
    assert.equal(created.length, 1);
    assert.equal(pending.length, 1);
    await Promise.all(pending);
    assert.equal(requests.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Workflow-required Cron path exercises the production-default D1 preflight before durable Workflow creation', async () => {
  const order = [];
  const statements = [];
  const bindings = [];
  const app = createWorker({ logger: { info() {} } });
  const env = {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    DB: {
      prepare(sql) {
        order.push('d1-prepare');
        statements.push(sql);
        return {
          bind(...values) {
            order.push('d1-bind');
            bindings.push(values);
            return {
              async all() {
                order.push('d1-all');
                return { results: [{ payload_json: JSON.stringify({ mode: 'online', version: 7 }) }], meta: { rows_read: 1, rows_written: 0 } };
              }
            };
          }
        };
      }
    },
    RUSTY_RESEARCH_WORKFLOW: {
      async create({ id, params }) {
        order.push('workflow-create');
        assert.equal(id, 'rusty-online-20261223091500000');
        assert.equal(params.workProfile, 'a');
        return { id };
      },
      async get() { throw new Error('unexpected Workflow lookup'); }
    }
  };

  const result = await app.scheduled({
    cron: OFFICIAL_CRON,
    scheduledTime: Date.parse('2026-12-23T09:15:46.000Z')
  }, env);

  assert.equal(result.action, 'workflow-started');
  assert.deepEqual(statements, [
    'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1'
  ]);
  assert.deepEqual(bindings, [['operation_mode', 'singleton']]);
  assert.deepEqual(order, ['d1-prepare', 'd1-bind', 'd1-all', 'workflow-create']);
  assert.equal(result.publicWrites, 0);
});

test('Worker and Workflow entrypoints do not statically import PostHog telemetry', async () => {
  const workerSource = await readFile(new URL('../../src/worker/index.js', import.meta.url), 'utf8');
  const workflowSource = await readFile(new URL('../../src/worker/research-workflow-entrypoint.js', import.meta.url), 'utf8');
  assert.equal(workerSource.includes("from './posthog-telemetry.js'"), false);
  assert.equal(workflowSource.includes("from './posthog-telemetry.js'"), false);
  assert.equal(workerSource.includes("import('./posthog-telemetry.js')"), true);
  assert.equal(workflowSource.includes("import('./posthog-telemetry.js')"), true);
});
