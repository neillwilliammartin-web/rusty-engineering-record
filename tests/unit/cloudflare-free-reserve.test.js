// Release gate coverage for account-wide Free usage and post-activation Workflow CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateCloudflareFreeReserve } from '../../scripts/verify-rusty-d1-free-reserve.mjs';

const since = '2026-12-22T00:00:00.000Z';
const until = '2026-12-22T00:01:00.000Z';
const cpuStart = '2026-12-19T23:51:00.000Z';
const cpuUntil = '2026-12-21T23:51:00.000Z';
const workflowCpuStart = '2026-12-21T17:51:00.000Z';
const activation = '2026-12-21T12:15:00.000Z';

function naturalSlots(from, to) {
  const fromMs = Date.parse(from);
  const untilMs = Date.parse(to);
  let cursor = Math.floor(fromMs / 60_000) * 60_000;
  while (cursor < fromMs || ![15, 45].includes(new Date(cursor).getUTCMinutes())) {
    cursor += 60_000;
  }
  const slots = [];
  while (cursor < untilMs) {
    slots.push(new Date(cursor).toISOString());
    cursor += 30 * 60_000;
  }
  return slots;
}

function invocationGroup(datetime, eventType = 'scheduled', requests = 1) {
  return {
    sum: { requests, errors: 0 },
    quantiles: { cpuTimeP95: 2_000, cpuTimeP999: 5_000 },
    dimensions: {
      datetime,
      scriptName: 'rusty-moltbook-live',
      status: 'success',
      eventType
    }
  };
}

function fixture({ workflowPresent = false, aiNeurons = 0, workerRequests = 0, omitWorkflowRpc = false } = {}) {
  const scheduled = naturalSlots(cpuStart, cpuUntil).map(slot => ({
    cpuTimeUs: 1_000,
    datetime: new Date(Date.parse(slot) + 30_000).toISOString(),
    scheduledDatetime: slot,
    scriptName: 'rusty-moltbook-live',
    status: 'success',
    cron: '15,45 * * * *'
  }));
  const invocationGroups = workflowPresent
    ? (omitWorkflowRpc
      ? [invocationGroup('2026-12-21T23:30:00.000Z')]
      : naturalSlots(workflowCpuStart, cpuUntil).map(slot => invocationGroup(slot, 'worker_rpc', 45)))
    : [invocationGroup('2026-12-21T23:30:00.000Z')];

  return {
    since,
    until,
    cpuStart,
    cpuUntil,
    workflowCpuStart,
    graphqlResponse: {
      data: {
        viewer: {
          accounts: [{
            aiInferenceAdaptiveGroups: aiNeurons === 0 ? [] : [{ sum: { totalNeurons: aiNeurons } }],
            workersInvocationsAdaptive: workerRequests === 0 ? [] : [{ sum: { requests: workerRequests } }],
            rustyWorkerInvocationsAdaptive: invocationGroups,
            workersInvocationsScheduled: scheduled
          }]
        }
      }
    },
    workflowResponse: {
      success: true,
      result: workflowPresent ? [{
        name: 'rusty-research-workflow',
        script_name: 'rusty-moltbook-live',
        class_name: 'RustyResearchWorkflow',
        created_on: '2026-12-21T12:00:00.000Z',
        schedules: [],
        instances: { queued: 0, running: 0, waiting: 0, errored: 0, complete: 0, terminated: 0 }
      }] : [],
      result_info: { total_count: workflowPresent ? 1 : 0 }
    },
    workflowInstancesResponse: workflowPresent
      ? { success: true, result: [], result_info: { count: 0, cursor: null } }
      : null,
    workerSettingsResponse: {
      success: true,
      result: { usage_model: 'standard', user_limits: { cpu_ms: 10 } }
    }
  };
}

function evaluate(options = {}) {
  const data = fixture(options);
  return evaluateCloudflareFreeReserve({
    ...data,
    workflowActivatedOn: options.workflowPresent ? activation : null
  });
}

test('account-wide Free reserve accepts the owner-confirmed Standard-as-Free label and reports protected headroom', () => {
  const result = evaluate();
  assert.equal(result.workerUsageModel, 'standard');
  assert.equal(result.freeWorkerCpuLimitMs, 10);
  assert.equal(result.accountWideWorkersAiNeurons, 0);
  assert.equal(result.accountWideWorkersRequests, 0);
  assert.equal(result.plannedStepsPerDay, 2_160);
  assert.equal(result.plannedSubrequestsPerInstance, 49);
  assert.equal(result.scheduledCpuBaselineOnly, true);
  assert.equal(result.workerInvocationCpuBaselineOnly, true);
});

test('account-wide Workers AI usage at the protected ceiling fails closed', () => {
  assert.throws(() => evaluate({ aiNeurons: 6_821 }), /exceeds the protected working limit/);
});

test('account-wide Workers request usage at the protected ceiling fails closed', () => {
  assert.throws(() => evaluate({ workerRequests: 75_000 }), /exceeds the protected working limit/);
});

test('post-activation acceptance requires Workflow RPC CPU groups for every natural Cron slot', () => {
  assert.throws(() => evaluate({ workflowPresent: true, omitWorkflowRpc: true }),
    /does not include Workflow step invocations for every expected post-activation natural Cron slot/);
});

test('post-activation Workflow CPU is measured separately from the legacy Cron baseline', () => {
  const result = evaluate({ workflowPresent: true });
  assert.equal(result.scheduledCpuBaselineOnly, false);
  assert.equal(result.scheduledCpuTargetMet, true);
  assert.equal(result.workerInvocationCpuBaselineOnly, false);
  assert.equal(result.workerInvocationCpuTargetMet, true);
  assert.equal(result.workerInvocationCpuWorkflowRequestCount, 12 * 45);
  assert.equal(result.workflowStepHeadroomPerDay, 840);
  assert.equal(result.projectedWorkflowStepHeadroom, 240);
});
