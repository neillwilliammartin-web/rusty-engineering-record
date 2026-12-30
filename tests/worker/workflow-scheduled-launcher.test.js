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
          assert.equal(sql, 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?');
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
                order.push('d1-first');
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
    'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?'
  ]);
  assert.deepEqual(bindings, [['operation_mode', 'singleton']]);
  assert.deepEqual(order, ['d1-prepare', 'd1-bind', 'd1-first', 'workflow-create']);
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


function governorTestDatabase({ includeSnapshot = true, dayUtc, retrievedAt } = {}) {
  const records = new Map();
  const snapshot = {
    version: 1,
    status: 'complete',
    dayUtc,
    retrievedAt,
    queryWindow: { from: dayUtc + 'T00:00:00.000Z', to: retrievedAt },
    accountWideRowsRead: 1000,
    accountWideRowsWritten: 100,
    primaryRowsRead: 900,
    primaryRowsWritten: 90,
    otherDbRowsRead: 100,
    otherDbRowsWritten: 10,
    databaseCountWithUsage: 2,
    pollerCallsToday: 1,
    snapshotRegression: false
  };
  if (includeSnapshot) {
    records.set('d1_account_usage_snapshot:latest', {
      record_type: 'd1_account_usage_snapshot',
      record_id: 'latest',
      payload_json: JSON.stringify(snapshot)
    });
  }
  return {
    records,
    prepare(sql) {
      let params = [];
      return {
        bind(...values) { params = values; return this; },
        async all() {
          if (sql.startsWith('SELECT payload_json FROM rusty_runtime_records')) {
            return {
              results: [{ payload_json: JSON.stringify({ mode: 'online', version: 1 }) }],
              meta: { rows_read: 1, rows_written: 0 }
            };
          }
          if (sql.startsWith('SELECT record_type,record_id,payload_json')) {
            const results = [];
            for (let i = 0; i < params.length; i += 2) {
              const row = records.get(params[i] + ':' + params[i + 1]);
              if (row) results.push({ ...row });
            }
            return { results, meta: { rows_read: results.length, rows_written: 0 } };
          }
          throw new Error('Unexpected D1 governor test read: ' + sql);
        },
        async run() {
          if (sql.startsWith('INSERT INTO rusty_runtime_records')) {
            const [type, id, createdAt, updatedAt, payload] = params;
            const key = type + ':' + id;
            if (records.has(key)) return { meta: { changes: 0, rows_read: 0, rows_written: 0 } };
            records.set(key, {
              record_type: type, record_id: id, created_at: createdAt,
              updated_at: updatedAt, payload_json: payload
            });
            return { meta: { changes: 1, rows_read: 0, rows_written: 1 } };
          }
          throw new Error('Unexpected D1 governor test write: ' + sql);
        }
      };
    }
  };
}

function naturalSlotForTest() {
  const now = Date.now();
  const nowDate = new Date(now);
  const slotMinute = nowDate.getUTCMinutes() >= 45 ? 45 : 15;
  const scheduledDate = new Date(nowDate);
  scheduledDate.setUTCMinutes(slotMinute, 0, 0);
  const dayUtc = scheduledDate.toISOString().slice(0, 10);
  const retrievedAt = new Date(Math.max(now, Date.parse(dayUtc + 'T00:00:00.000Z') + 1000)).toISOString();
  return { scheduledDate, scheduledTime: scheduledDate.getTime(), scheduledAt: scheduledDate.toISOString(), dayUtc, retrievedAt, slotMinute };
}

test('account-wide D1 preflight reserves the natural heartbeat and carries the reservation into Workflow creation', async () => {
  const created = [];
  const slot = naturalSlotForTest();
  const database = governorTestDatabase({ dayUtc: slot.dayUtc, retrievedAt: slot.retrievedAt });
  const app = createWorker({ logger: { info() {} } });
  const env = {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_D1_GOVERNOR_ENABLED: 'true',
    DB: database,
    RUSTY_RESEARCH_WORKFLOW: {
      async create({ id, params }) { created.push({ id, params }); return { id }; },
      async get() { throw new Error('unexpected Workflow lookup'); }
    }
  };
  const result = await app.scheduled({ cron: OFFICIAL_CRON, scheduledTime: slot.scheduledTime }, env);

  assert.equal(result.action, 'workflow-started');
  assert.equal(created.length, 1);
  const expectedId = 'rusty-online-' + slot.scheduledAt.replace(/[-:.TZ]/gu, '');
  assert.equal(created[0].id, expectedId);
  assert.equal(created[0].params.d1GovernorReservation.heartbeatId, created[0].id);
  assert.equal(created[0].params.d1GovernorReservation.slotIndex,
    slot.scheduledDate.getUTCHours() * 2 + (slot.slotMinute === 45 ? 1 : 0));
  assert.ok(created[0].params.d1GovernorReservation.reservedRowsRead >= 100);
  assert.equal(created[0].params.preflightD1Usage.status, 'complete');
  assert.equal(created[0].params.preflightD1Usage.queryCount, 3);
});

test('account-wide D1 preflight holds before Workflow creation when the account snapshot is missing', async () => {
  const created = [];
  const slot = naturalSlotForTest();
  const app = createWorker({ logger: { info() {} } });
  const env = {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    RUSTY_D1_GOVERNOR_ENABLED: 'true',
    DB: governorTestDatabase({ includeSnapshot: false, dayUtc: slot.dayUtc, retrievedAt: slot.retrievedAt }),
    RUSTY_RESEARCH_WORKFLOW: {
      async create({ id }) { created.push(id); return { id }; },
      async get() { throw new Error('unexpected Workflow lookup'); }
    }
  };
  const result = await app.scheduled({ cron: OFFICIAL_CRON, scheduledTime: slot.scheduledTime }, env);

  assert.equal(result.action, 'wait-for-d1-governor');
  assert.equal(result.heartbeatStatus, 'held');
  assert.equal(result.errorCode, 'RST-RES-006');
  assert.equal(created.length, 0);
});
