import { performance } from 'node:perf_hooks';
import { createWorker, readOperationModePreflight } from '../src/worker/index.js';
import { OFFICIAL_CRON } from '../src/worker/scheduled-handler.js';

const ITERATIONS = 2_000;
const WARMUP = 250;
const scheduledTime = Date.parse('2026-12-23T09:15:46.000Z');
const controller = { cron: OFFICIAL_CRON, scheduledTime };
const onlineState = { payload_json: JSON.stringify({ mode: 'online', version: 7 }) };

function fakeD1() {
  let reads = 0;
  return {
    get reads() { return reads; },
    DB: {
      prepare(sql) {
        if (sql !== 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?') {
          throw new Error('unexpected D1 statement in offline benchmark');
        }
        return {
          bind(type, id) {
            if (type !== 'operation_mode' || id !== 'singleton') {
              throw new Error('unexpected D1 operation-mode key in offline benchmark');
            }
            return {
              async all() {
                reads += 1;
                return {
                  results: [onlineState],
                  meta: { rows_read: 1, rows_written: 0 }
                };
              }
            };
          }
        };
      }
    }
  };
}

function fakeWorkflow() {
  let creates = 0;
  return {
    get creates() { return creates; },
    RUSTY_RESEARCH_WORKFLOW: {
      async create({ id }) {
        creates += 1;
        return { id };
      },
      async get() {
        throw new Error('duplicate Workflow lookup is not expected in this benchmark');
      }
    }
  };
}

function percentile(values, fraction) {
  const ordered = [...values].sort((a, b) => a - b);
  return ordered[Math.max(0, Math.ceil(fraction * ordered.length) - 1)];
}

async function measure(name, operation) {
  for (let index = 0; index < WARMUP; index += 1) await operation(index);
  const cpuStart = process.cpuUsage();
  const samples = [];
  for (let index = 0; index < ITERATIONS; index += 1) {
    const start = performance.now();
    await operation(index);
    samples.push(performance.now() - start);
  }
  const cpu = process.cpuUsage(cpuStart);
  const processCpuUs = cpu.user + cpu.system;
  return {
    name,
    iterations: ITERATIONS,
    wallMedianMs: Number(percentile(samples, 0.5).toFixed(4)),
    wallP95Ms: Number(percentile(samples, 0.95).toFixed(4)),
    wallMaxMs: Number(Math.max(...samples).toFixed(4)),
    processCpuMs: Number((processCpuUs / 1_000).toFixed(3)),
    averageProcessCpuUsPerCall: Number((processCpuUs / ITERATIONS).toFixed(2))
  };
}

const preflightDb = fakeD1();
const preflightOnly = await measure('D1 operation-mode preflight only (fake D1)', async () => {
  await readOperationModePreflight({ env: preflightDb, now: scheduledTime });
});

const noPreflightDb = fakeD1();
const noPreflightWorkflow = fakeWorkflow();
const noPreflightWorker = createWorker({
  createRuntime: async () => { throw new Error('Workflow launch must not construct the legacy runtime'); },
  logger: { info() {} }
});
const launchWithoutPreflight = await measure('controller + Workflow launch (preflight intentionally disabled)', async () => {
  await noPreflightWorker.scheduled(controller, {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    DB: noPreflightDb.DB,
    ...noPreflightWorkflow
  });
});

const productionPathDb = fakeD1();
const productionPathWorkflow = fakeWorkflow();
const productionPathWorker = createWorker({ logger: { info() {} } });
const productionDefaultPath = await measure('production-default path: controller + fake-D1 preflight + stub Workflow create', async () => {
  await productionPathWorker.scheduled(controller, {
    RUSTY_WORKFLOW_REQUIRED: 'true',
    DB: productionPathDb.DB,
    ...productionPathWorkflow
  });
});

if (preflightDb.reads !== ITERATIONS + WARMUP ||
    noPreflightDb.reads !== 0 ||
    noPreflightWorkflow.creates !== ITERATIONS + WARMUP ||
    productionPathDb.reads !== ITERATIONS + WARMUP ||
    productionPathWorkflow.creates !== ITERATIONS + WARMUP) {
  throw new Error('offline scheduled-launch benchmark did not exercise the expected phase counts');
}

process.stdout.write(JSON.stringify({
  evidenceClass: 'offline-node-microbenchmark',
  liveCredentialsAvailable: false,
  externalNetworkUsed: false,
  productionResourcesTouched: false,
  nodeVersion: process.version,
  warmupIterations: WARMUP,
  measuredIterations: ITERATIONS,
  results: [preflightOnly, launchWithoutPreflight, productionDefaultPath],
  note: 'Wall-time samples include Node async scheduling and deterministic stubs. Process CPU is local Node CPU, not Cloudflare Worker CPU. Use only to compare local phase cost; never treat these values as production CPU evidence.'
}, null, 2) + '\n');
