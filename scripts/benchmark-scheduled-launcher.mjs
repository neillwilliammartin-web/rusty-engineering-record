import { performance } from 'node:perf_hooks';
import { createWorker, readOperationModePreflight } from '../src/worker/index.js';
import { OFFICIAL_CRON } from '../src/worker/scheduled-handler.js';

const ITERATIONS = 2_000;
const WARMUP = 250;
const CPU_BATCHES = 100;
const CPU_BATCH_SIZE = ITERATIONS / CPU_BATCHES;
const scheduledTime = Date.parse('2026-12-23T09:10:46.000Z');
const controller = { cron: OFFICIAL_CRON, scheduledTime };
const onlineState = { payload_json: JSON.stringify({ mode: 'online', version: 7 }) };

function fakeD1() {
  let reads = 0;
  return {
    get reads() { return reads; },
    DB: {
      prepare(sql) {
        if (sql !== 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1 LIMIT 1') {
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
  const totalCpuStart = process.cpuUsage();
  const wallSamples = [];
  const cpuBatchSamples = [];
  for (let batch = 0; batch < CPU_BATCHES; batch += 1) {
    const cpuStart = process.cpuUsage();
    for (let offset = 0; offset < CPU_BATCH_SIZE; offset += 1) {
      const index = batch * CPU_BATCH_SIZE + offset;
      const start = performance.now();
      await operation(index);
      wallSamples.push(performance.now() - start);
    }
    const cpu = process.cpuUsage(cpuStart);
    cpuBatchSamples.push((cpu.user + cpu.system) / CPU_BATCH_SIZE);
  }
  const totalCpu = process.cpuUsage(totalCpuStart);
  const totalProcessCpuUs = totalCpu.user + totalCpu.system;
  return {
    name,
    iterations: ITERATIONS,
    cpuBatches: CPU_BATCHES,
    cpuBatchSize: CPU_BATCH_SIZE,
    wallMedianMs: Number(percentile(wallSamples, 0.5).toFixed(4)),
    wallP95Ms: Number(percentile(wallSamples, 0.95).toFixed(4)),
    wallMaxMs: Number(Math.max(...wallSamples).toFixed(4)),
    processCpuMs: Number((totalProcessCpuUs / 1_000).toFixed(3)),
    averageProcessCpuUsPerCall: Number((totalProcessCpuUs / ITERATIONS).toFixed(2)),
    medianBatchAverageProcessCpuUsPerCall: Number(percentile(cpuBatchSamples, 0.5).toFixed(2)),
    p95BatchAverageProcessCpuUsPerCall: Number(percentile(cpuBatchSamples, 0.95).toFixed(2)),
    maxBatchAverageProcessCpuUsPerCall: Number(Math.max(...cpuBatchSamples).toFixed(2))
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
  note: 'CPU p95 is the p95 of 100 batch-average process-CPU samples (20 calls per batch) to limit per-sample timer overhead. Wall-time p95 is per invocation. All values are local Node measurements with deterministic stubs, not Cloudflare Worker CPU evidence.'
}, null, 2) + '\n');
