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

function workflowStepGroups({ omitWorkflowStepSlot = false, workflowStepCpuMs = 2, workflowStepOutlierMs = null, workflowSampleInterval = 1 } = {}) {
  const slots = naturalSlots(workflowCpuStart, cpuUntil);
  return slots
    .filter((slot, index) => !(omitWorkflowStepSlot && index === slots.length - 1))
    .flatMap(slot => {
      const slotEpoch = Date.parse(slot);
      const instanceId = 'rusty-online-' + slot.replace(/[-:.TZ]/gu, '');
      const stepEvents = Array.from({ length: 45 }, (_, index) => ({
        cpuTime: workflowStepOutlierMs !== null && index === 44
          ? workflowStepOutlierMs : workflowStepCpuMs,
        datetime: new Date(slotEpoch + (index + 1) * 1000).toISOString(),
        eventType: 'STEP_SUCCESS',
        instanceId,
        stepCount: index + 1,
        sampleInterval: workflowSampleInterval,
        workflowName: 'rusty-research-workflow'
      }));
      const workflowSuccess = {
        cpuTime: 0,
        datetime: new Date(slotEpoch + 46_000).toISOString(),
        eventType: 'WORKFLOW_SUCCESS',
        instanceId,
        stepCount: 45,
        sampleInterval: 1,
        workflowName: 'rusty-research-workflow'
      };
      return [...stepEvents, workflowSuccess];
    });
}

function fixture({
  workflowPresent = false,
  aiNeurons = 0,
  workerRequests = 0,
  omitWorkflowStepSlot = false,
  workflowStepCpuMs = 2,
  workflowStepOutlierMs = null,
  workflowSampleInterval = 1
} = {}) {
  const scheduled = naturalSlots(cpuStart, cpuUntil).map(slot => ({
    cpuTimeUs: 1_000,
    datetime: new Date(Date.parse(slot) + 30_000).toISOString(),
    scheduledDatetime: slot,
    scriptName: 'rusty-moltbook-live',
    status: 'success',
    cron: '15,45 * * * *'
  }));
  const invocationGroups = workflowPresent
    ? naturalSlots(workflowCpuStart, cpuUntil).map(slot => invocationGroup(slot, 'rpc', 45))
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
            rustyWorkflowEvents: workflowPresent ? workflowStepGroups({
              omitWorkflowStepSlot,
              workflowStepCpuMs,
              workflowStepOutlierMs,
              workflowSampleInterval
            }) : [],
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

test('post-activation acceptance requires direct STEP_SUCCESS CPU evidence for every natural Cron instance', () => {
  assert.throws(() => evaluate({ workflowPresent: true, omitWorkflowStepSlot: true }),
    /missing successful step CPU samples for one or more expected natural Cron instances/);
});

test('post-activation Workflow CPU is measured from Cloudflare STEP_SUCCESS records rather than inferred RPC labels', () => {
  const result = evaluate({ workflowPresent: true });
  assert.equal(result.scheduledCpuBaselineOnly, false);
  assert.equal(result.scheduledCpuTargetMet, true);
  assert.equal(result.workerInvocationCpuBaselineOnly, false);
  assert.equal(result.workflowStepCpuTargetMet, true);
  assert.equal(result.workflowStepCpuSampleCount, 12 * 45);
  assert.equal(result.workflowStepCpuInstanceCount, 12);
  assert.equal(result.workflowStepCpuP95Ms, 2);
  assert.equal(result.workflowStepCpuMaxMs, 2);
  assert.equal(result.workflowStepCpuSampleInterval, 1);
  assert.equal(result.workflowStepHeadroomPerDay, 840);
  assert.equal(result.projectedWorkflowStepHeadroom, 240);
});

test('post-activation Workflow CPU fails closed when Cloudflare analytics is adaptively sampled', () => {
  assert.throws(() => evaluate({ workflowPresent: true, workflowSampleInterval: 2 }),
    /adaptively sampled/);
});

test('post-activation Workflow step CPU p95 must remain below the protected 5 ms target', () => {
  assert.throws(() => evaluate({ workflowPresent: true, workflowStepCpuMs: 5 }),
    /Workflow step CPU p95/);
});

test('no individual Workflow step may reach the Cloudflare 10 ms CPU ceiling', () => {
  assert.throws(() => evaluate({
    workflowPresent: true,
    workflowStepCpuMs: 2,
    workflowStepOutlierMs: 10
  }), /Workflow step CPU max/);
});
