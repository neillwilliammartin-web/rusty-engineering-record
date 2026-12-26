import { performance } from 'node:perf_hooks';

const moduleCpuStart = process.cpuUsage();
const moduleWallStart = performance.now();
const { default: worker } = await import('../src/worker/index.js');
const moduleCpu = process.cpuUsage(moduleCpuStart);
const moduleWallMs = performance.now() - moduleWallStart;
const { createOperationModeState } = await import('../src/application/operation-mode.js');
const operationModeState = createOperationModeState();

let d1Reads = 0;
let workflowCreates = 0;
const waitUntilPromises = [];
const controller = {
  cron: '15,45 * * * *',
  scheduledTime: Date.parse('2026-12-26T00:15:46.000Z')
};
const env = {
  RUSTY_WORKFLOW_REQUIRED: 'true',
  DB: {
    prepare(sql) {
      if (sql !== 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?') {
        throw new Error('unexpected D1 statement in cold scheduled-launch benchmark');
      }
      return {
        bind(type, id) {
          if (type !== 'operation_mode' || id !== 'singleton') {
            throw new Error('unexpected operation-mode key in cold scheduled-launch benchmark');
          }
          return {
            async first() {
              d1Reads += 1;
              return { payload_json: JSON.stringify(operationModeState) };
            }
          };
        }
      };
    }
  },
  RUSTY_RESEARCH_WORKFLOW: {
    async create({ id, params }) {
      workflowCreates += 1;
      if (id !== params.heartbeatId) {
        throw new Error('Workflow ID and payload heartbeat ID differ');
      }
      return { id };
    },
    async get() {
      throw new Error('duplicate Workflow lookup is not expected in this benchmark');
    }
  }
};

const invocationCpuStart = process.cpuUsage();
const invocationWallStart = performance.now();
const result = await worker.scheduled(controller, env, {
  waitUntil(promise) {
    waitUntilPromises.push(promise);
  }
});
await Promise.all(waitUntilPromises);
const invocationCpu = process.cpuUsage(invocationCpuStart);
const invocationWallMs = performance.now() - invocationWallStart;
const moduleCpuUs = moduleCpu.user + moduleCpu.system;
const invocationCpuUs = invocationCpu.user + invocationCpu.system;

if (d1Reads !== 1 || workflowCreates !== 1 || waitUntilPromises.length !== 1 ||
    result?.action !== 'workflow-started' ||
    result?.logicalHeartbeatId !== 'rusty-online-20261226001500000') {
  throw new Error('cold scheduled-launch benchmark did not exercise the production-default path');
}

process.stdout.write(JSON.stringify({
  evidenceClass: 'offline-node-cold-start-microbenchmark',
  liveCredentialsAvailable: false,
  externalNetworkUsed: false,
  productionResourcesTouched: false,
  workflowBinding: 'deterministic in-memory stub',
  d1Binding: 'deterministic in-memory stub with production-shaped operation-mode record',
  moduleImportCpuUs,
  moduleImportWallMs: Number(moduleWallMs.toFixed(4)),
  firstInvocationCpuUs: invocationCpuUs,
  firstInvocationWallMs: Number(invocationWallMs.toFixed(4)),
  totalMeasuredCpuUs: moduleCpuUs + invocationCpuUs,
  d1Reads,
  workflowCreates,
  waitUntilCallbacks: waitUntilPromises.length,
  heartbeatId: result.logicalHeartbeatId,
  action: result.action,
  note: 'This fresh Node process measures module evaluation plus the first scheduled invocation using offline stubs. It is diagnostic only: Node CPU is not Cloudflare Worker CPU and cannot establish production attribution.'
}, null, 2) + '\n');
