// Release gate coverage for account-wide Free usage and post-activation Workflow CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCloudflareFreeReserve,
  formatCloudflareGraphqlTime,
  minuteAlignedCpuWindow,
  SCHEDULED_CPU_ANALYTICS_QUERY,
  FREE_PLAN_LIMITS,
  KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES,
  verifyHistoricalWorkflowInstance
} from '../../scripts/verify-rusty-d1-free-reserve.mjs';

const since = '2026-12-22T00:00:00.000Z';
const until = '2026-12-22T00:01:00.000Z';
const cpuStart = '2026-12-19T23:51:00.000Z';
const cpuUntil = '2026-12-21T23:51:00.000Z';
const workflowCpuStart = '2026-12-21T17:51:00.000Z';
const activation = '2026-12-21T12:15:00.000Z';

test('formats every Cloudflare GraphQL Time boundary at whole-second precision', () => {
  assert.equal(formatCloudflareGraphqlTime('2026-12-27T07:45:00.000Z'), '2026-12-27T07:45:00Z');
  assert.equal(formatCloudflareGraphqlTime('2026-12-27T07:45:00.987Z'), '2026-12-27T07:45:00Z');
  assert.equal(formatCloudflareGraphqlTime(new Date('2026-12-27T07:45:00.999Z')), '2026-12-27T07:45:00Z');
  assert.throws(() => formatCloudflareGraphqlTime('not-a-time'), /valid Cloudflare GraphQL Time boundary/u);
});

test('minute-aligned Cron CPU windows use second-precision GraphQL Time boundaries', () => {
  assert.deepEqual(minuteAlignedCpuWindow(new Date('2026-12-28T01:32:45.678Z')), {
    cpuStart: '2026-12-26T01:22:00Z',
    cpuUntil: '2026-12-28T01:22:00Z'
  });
});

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

function workflowStepGroups({
  omitWorkflowStepSlot = false,
  workflowCpuMs = 45,
  workflowSampleInterval = 1,
  includePerStepCpu = false,
  includeStepStart = true,
  workflowStepSampleInterval = 1,
  workflowStepCpuMs = 2,
  workflowStepOutlierMs = null,
  workflowFailureSlot = false
} = {}) {
  const slots = naturalSlots(workflowCpuStart, cpuUntil);
  return slots
    .filter((slot, index) => !(omitWorkflowStepSlot && index === slots.length - 1))
    .flatMap((slot, index) => {
      const slotEpoch = Date.parse(slot);
      const instanceId = 'rusty-online-' + slot.replace(/[-:.TZ]/gu, '');
      const start = {
        cpuTime: 0,
        datetime: new Date(slotEpoch + 1000).toISOString(),
        eventType: 'WORKFLOW_START',
        instanceId,
        stepCount: 0,
        sampleInterval: 1,
        workflowName: 'rusty-research-workflow'
      };
      if (workflowFailureSlot && index === 0) {
        return [start, {
          cpuTime: 0,
          datetime: new Date(slotEpoch + 2000).toISOString(),
          eventType: 'WORKFLOW_FAILURE',
          instanceId,
          stepCount: 0,
          sampleInterval: 1,
          workflowName: 'rusty-research-workflow'
        }];
      }
      const runningSteps = {
        cpuTime: 0,
        datetime: new Date(slotEpoch + 2000).toISOString(),
        eventType: 'WORKFLOW_RUNNING',
        instanceId,
        stepCount: 46,
        sampleInterval: workflowSampleInterval,
        workflowName: 'rusty-research-workflow'
      };
      const runningCpu = {
        cpuTime: workflowCpuMs,
        datetime: new Date(slotEpoch + 3000).toISOString(),
        eventType: 'WORKFLOW_RUNNING',
        instanceId,
        stepCount: 0,
        sampleInterval: workflowSampleInterval,
        workflowName: 'rusty-research-workflow'
      };
      // STEP_START.stepCount is the number of operations in this
      // timestamp interval, not an instance-wide count on WORKFLOW_SUCCESS.
      // One aggregate start interval keeps the fixture below the raw-event
      // GraphQL result ceiling while STEP_SUCCESS rows retain per-step CPU.
      const stepStartEvent = includeStepStart ? {
        cpuTime: 0,
        datetime: new Date(slotEpoch + 3500).toISOString(),
        eventType: 'STEP_START',
        instanceId,
        stepCount: 46,
        sampleInterval: 1,
        workflowName: 'rusty-research-workflow'
      } : null;
      const perStepEvents = includePerStepCpu
        ? Array.from({ length: 46 }, (_, stepIndex) => ({
            cpuTime: workflowStepOutlierMs !== null && stepIndex === 45
              ? workflowStepOutlierMs : workflowStepCpuMs,
            datetime: new Date(slotEpoch + (stepIndex + 4) * 1000).toISOString(),
            eventType: 'STEP_SUCCESS',
            instanceId,
            stepCount: 1,
            sampleInterval: workflowStepSampleInterval,
            workflowName: 'rusty-research-workflow'
          }))
        : [];
      const workflowSuccess = {
        cpuTime: 0,
        datetime: new Date(slotEpoch + 50_000).toISOString(),
        eventType: 'WORKFLOW_SUCCESS',
        instanceId,
        stepCount: 1,
        sampleInterval: 1,
        workflowName: 'rusty-research-workflow'
      };
      return [start, runningSteps, runningCpu, ...(stepStartEvent ? [stepStartEvent] : []), ...perStepEvents, workflowSuccess];
    });
}

function fixture({
  workflowPresent = false,
  aiNeurons = 0,
  workerRequests = 0,
  omitWorkflowStepSlot = false,
  workflowCpuMs = 45,
  workflowSampleInterval = 1,
  includePerStepCpu = false,
  includeStepStart = true,
  workflowStepSampleInterval = 1,
  workflowStepCpuMs = 2,
  workflowStepOutlierMs = null,
  workflowFailureSlot = false
} = {}) {
  const scheduled = naturalSlots(cpuStart, cpuUntil).map(slot => ({
    cpuTimeUs: 1_000,
    datetime: new Date(Date.parse(slot) + 30_000).toISOString(),
    scheduledDatetime: slot,
    scriptName: 'rusty-moltbook-live',
    status: 'success',
    cron: '15,45 * * * *'
  }));
  const invocationGroups = [invocationGroup('2026-12-21T23:30:00.000Z', 'cron')];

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
              workflowCpuMs,
              workflowSampleInterval,
              includePerStepCpu,
              includeStepStart,
              workflowStepSampleInterval,
              workflowStepCpuMs,
              workflowStepOutlierMs,
              workflowFailureSlot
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

test('account-wide Free reserve reports 49 work requests plus one telemetry request and zero spare headroom', () => {
  const result = evaluate();
  assert.equal(result.workerUsageModel, 'standard');
  assert.equal(result.freeWorkerCpuLimitMs, 10);
  assert.equal(result.accountWideWorkersAiNeurons, 0);
  assert.equal(result.accountWideWorkersRequests, 0);
  assert.equal(result.plannedStepsPerDay, 2_352);
  assert.equal(result.plannedSubrequestsPerInstance, 49);
  assert.equal(result.plannedTelemetrySubrequestsPerInstance, 1);
  assert.equal(result.totalPlannedSubrequestsPerInstance, 50);
  assert.equal(result.subrequestHeadroomPerInstance, 0);
  assert.equal(result.scheduledCpuBaselineOnly, true);
  assert.equal(result.workerInvocationCpuBaselineOnly, true);
});

test('scheduled CPU analytics filters on scheduledDatetime rather than ingestion datetime', () => {
  assert.match(SCHEDULED_CPU_ANALYTICS_QUERY, /scheduledDatetime_geq:\s*\$cpuStart/u);
  assert.match(SCHEDULED_CPU_ANALYTICS_QUERY, /scheduledDatetime_lt:\s*\$cpuUntil/u);
  assert.doesNotMatch(SCHEDULED_CPU_ANALYTICS_QUERY, /\n\s*datetime_geq:/u);
  assert.doesNotMatch(SCHEDULED_CPU_ANALYTICS_QUERY, /\n\s*datetime_lt:/u);
});

test('scheduled CPU baseline matches the exact scheduled minute when invocation time is offset', () => {
  const data = fixture();
  const rows = data.graphqlResponse.data.viewer.accounts[0].workersInvocationsScheduled;
  const row = rows.find(item => item.scheduledDatetime === '2026-12-20T07:45:00.000Z');
  assert.ok(row, 'fixture must contain the 07:45 natural Cron slot');
  row.scheduledDatetime = '2026-12-20T07:45:46.000Z';
  row.datetime = '2026-12-20T07:45:49.000Z';

  const result = evaluateCloudflareFreeReserve(data);
  assert.equal(result.scheduledCpuBaselineSampleCount, 96);
  assert.equal(result.scheduledCpuP95Ms, 1);
  assert.equal(result.scheduledCpuTargetMet, true);
});

test('account-wide Workers AI usage at the protected ceiling fails closed', () => {
  assert.throws(() => evaluate({ aiNeurons: 6_821 }), /exceeds the protected working limit/);
});

test('account-wide Workers request usage at the protected ceiling fails closed', () => {
  assert.throws(() => evaluate({ workerRequests: 75_000 }), /exceeds the protected working limit/);
});

test('post-activation acceptance requires a successful summary for every natural Workflow instance', () => {
  assert.throws(() => evaluate({ workflowPresent: true, omitWorkflowStepSlot: true }),
    /missing the successful Workflow event/);
});

test('missing per-step Workflow CPU telemetry remains NOT AVAILABLE without rolling back', () => {
  const result = evaluate({
    workflowPresent: true,
    workflowCpuMs: 45,
    includeStepStart: false,
    includePerStepCpu: false
  });
  assert.equal(result.workflowStepCpuEvidenceStatus, 'not-exposed-by-cloudflare-workflows-analytics');
  assert.equal(result.workflowStepCountTotal, null);
  assert.equal(result.workflowStepCpuSampleCount, 0);
  assert.equal(result.workflowStepCpuP95Ms, null);
  assert.equal(result.workflowStepCpuMaxMs, null);
  assert.equal(result.workflowStepCpuTargetMet, null);
});

test('sampled Workflow aggregate CPU remains diagnostic when complete unsampled per-step evidence exists', () => {
  const result = evaluate({
    workflowPresent: true, workflowSampleInterval: 2, includePerStepCpu: true
  });
  assert.equal(result.workflowCpuAggregateExact, false);
  assert.equal(result.workflowCpuAggregateTotalMs, null);
  assert.equal(result.workflowCpuAverageMsPerStep, null);
  assert.equal(result.workflowCpuSampleIntervalMax, 2);
  assert.equal(result.workflowStepCpuEvidenceStatus, 'complete-unsampled-step-success');
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('a failed natural Workflow event blocks post-activation acceptance', () => {
  assert.throws(() => evaluate({ workflowPresent: true, workflowFailureSlot: true }),
    /recorded failed Workflow event WORKFLOW_FAILURE/);
});

test('sampled or incomplete STEP_SUCCESS rows remain NOT AVAILABLE rather than triggering rollback', () => {
  const result = evaluate({
    workflowPresent: true,
    includePerStepCpu: true,
    workflowStepSampleInterval: 2
  });
  assert.equal(result.workflowStepCpuEvidenceStatus, 'partial-or-sampled-step-cpu-evidence');
  assert.equal(result.workflowStepCpuSampleCount, 0);
  assert.equal(result.workflowStepCpuP95Ms, null);
  assert.equal(result.workflowStepCpuMaxMs, null);
  assert.equal(result.workflowStepCpuTargetMet, null);
});

test('complete unsampled STEP_SUCCESS evidence is used only when Cloudflare actually supplies it', () => {
  const result = evaluate({ workflowPresent: true, includePerStepCpu: true, workflowStepCpuMs: 2 });
  assert.equal(result.workflowStepCpuEvidenceStatus, 'complete-unsampled-step-success');
  assert.equal(result.workflowStepCpuSampleCount, 12 * 46);
  assert.equal(result.workflowStepCpuP95Ms, 2);
  assert.equal(result.workflowStepCpuMaxMs, 2);
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('complete per-step CPU evidence at 10.780 ms passes the owner-approved below-11-ms ceiling', () => {
  const result = evaluate({
    workflowPresent: true,
    includePerStepCpu: true,
    workflowStepCpuMs: 10.78
  });
  assert.equal(result.workflowStepCpuP95Ms, 10.78);
  assert.equal(result.workflowStepCpuMaxMs, 10.78);
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('no individual Workflow step may reach the owner-approved 11 ms acceptance ceiling when direct evidence exists', () => {
  assert.throws(() => evaluate({
    workflowPresent: true,
    includePerStepCpu: true,
    workflowStepCpuMs: 2,
    workflowStepOutlierMs: 11
  }), /per-step CPU p95 .* max/);
});


test('release guard reconciles the exact 22:45 settled-reservation recovery failure after its source fix', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261224224500000'
  );
  assert.ok(expected);
  assert.equal(expected.resolvedByCommit, 'c4a04e1efbeac6a8b06f814409edfc3a491c324e');
  assert.match(expected.resolution, /Settled usage reservations are now terminal and idempotent/u);
  const instance = {
    params: {
      heartbeatId: expected.id,
      scheduledAt: expected.scheduledAt,
      workProfile: 'b'
    },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    status: 'errored',
    success: false,
    error: { name: expected.errorName, message: expected.errorMessage },
    step_count: expected.stepCount,
    start: expected.startedAt,
    end: expected.endedAt,
    steps: [{
      name: expected.failedStepName,
      success: false,
      attempts: [{ success: false, error: { name: expected.errorName, message: expected.errorMessage } }]
    }]
  };
  assert.equal(
    verifyHistoricalWorkflowInstance(instance, expected, '2026-12-24T23:35:00.000Z'),
    expected.id
  );
  const mismatches = [
    { versionId: '00000000-0000-0000-0000-000000000000' },
    { start: '2026-12-24T22:45:49.961Z' },
    { end: '2026-12-24T22:46:26.331Z' },
    { step_count: 21 },
    { error: { name: 'Error', message: 'a different failure' } },
    { trigger: { source: 'manual' } },
    { params: { heartbeatId: expected.id, scheduledAt: expected.scheduledAt, workProfile: 'a' } }
  ];
  for (const mismatch of mismatches) {
    assert.throws(
      () => verifyHistoricalWorkflowInstance({ ...instance, ...mismatch }, expected, '2026-12-24T23:35:00.000Z'),
      /exact approved historical incident/u
    );
  }
  assert.throws(
    () => verifyHistoricalWorkflowInstance(instance, expected, '2026-12-24T22:46:00.000Z'),
    /exact approved historical incident/u
  );
});

test('release guard recognises only the exact 00:15 public-action event collision fixed by PR #1435', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261227001500000'
  );
  assert.ok(expected);
  assert.equal(expected.resolvedByCommit, 'fa7697a5f5540a461b3def16c248accd8a74a72b');
  assert.match(expected.resolution, /appends the durable job ID/u);
  const instance = {
    params: {
      heartbeatId: expected.id,
      scheduledAt: expected.scheduledAt,
      workProfile: 'a'
    },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    status: 'errored',
    success: false,
    error: { name: expected.errorName, message: expected.errorMessage },
    step_count: expected.stepCount,
    start: expected.startedAt,
    end: expected.endedAt,
    steps: [{
      name: expected.failedStepName,
      success: false,
      attempts: [{ success: false, error: { name: expected.errorName, message: expected.errorMessage } }]
    }]
  };
  assert.equal(
    verifyHistoricalWorkflowInstance(instance, expected, '2026-12-27T00:30:00.000Z'),
    expected.id
  );
  assert.throws(
    () => verifyHistoricalWorkflowInstance({
      ...instance,
      steps: [{ ...instance.steps[0], name: 'different-public-action-step' }]
    }, expected, '2026-12-27T00:30:00.000Z'),
    /exact approved historical incident/u
  );
  assert.throws(
    () => verifyHistoricalWorkflowInstance(instance, expected, '2026-12-27T00:17:00.000Z'),
    /exact approved historical incident/u
  );
});

test('release guard reconciles the exact 13:45 settled-reservation readback failure', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261224134500000'
  );
  assert.ok(expected);
  assert.equal(expected.resolvedByCommit, 'c4a04e1efbeac6a8b06f814409edfc3a491c324e');
  const instance = {
    params: { heartbeatId: expected.id, scheduledAt: expected.scheduledAt, workProfile: 'b' },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    status: 'errored',
    success: false,
    error: { name: expected.errorName, message: expected.errorMessage },
    step_count: expected.stepCount,
    start: expected.startedAt,
    end: expected.endedAt,
    steps: [{
      name: expected.failedStepName,
      success: false,
      attempts: [{ success: false, error: { name: expected.errorName, message: expected.errorMessage } }]
    }]
  };
  assert.equal(verifyHistoricalWorkflowInstance(instance, expected, '2026-12-24T23:35:00.000Z'), expected.id);
  assert.throws(
    () => verifyHistoricalWorkflowInstance({
      ...instance,
      steps: [{ ...instance.steps[0], name: 'different-step' }]
    }, expected, '2026-12-24T23:35:00.000Z'),
    /exact approved historical incident/u
  );
});

test('release guard reconciles the exact 08:45 Profile B failure before the GET-only fix reached production', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261224084500000'
  );
  assert.ok(expected);
  assert.equal(expected.resolvedByCommit, '0ef8be4f72d6f13118f55e4ea9de35af7787e2d2');
  const instance = {
    params: {
      heartbeatId: expected.id,
      scheduledAt: expected.scheduledAt,
      workProfile: 'b'
    },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    status: 'errored',
    success: false,
    error: { name: expected.errorName, message: expected.errorMessage },
    step_count: expected.stepCount,
    start: expected.startedAt,
    end: expected.endedAt
  };
  assert.equal(
    verifyHistoricalWorkflowInstance(instance, expected, '2026-12-24T09:00:00.000Z'),
    expected.id
  );
  assert.throws(
    () => verifyHistoricalWorkflowInstance({
      ...instance,
      step_count: expected.stepCount + 1
    }, expected, '2026-12-24T09:00:00.000Z'),
    /exact approved historical incident/u
  );
});

test('release guard reconciles the exact 06:45 Profile B failure before the GET-only fix', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261224064500000'
  );
  assert.ok(expected);
  assert.equal(expected.resolvedByCommit, '0ef8be4f72d6f13118f55e4ea9de35af7787e2d2');
  const instance = {
    params: {
      heartbeatId: expected.id,
      scheduledAt: expected.scheduledAt,
      workProfile: 'b'
    },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    status: 'errored',
    success: false,
    error: { name: expected.errorName, message: expected.errorMessage },
    step_count: expected.stepCount,
    start: expected.startedAt,
    end: expected.endedAt
  };
  assert.equal(
    verifyHistoricalWorkflowInstance(instance, expected, '2026-12-24T08:00:00.000Z'),
    expected.id
  );
  assert.throws(
    () => verifyHistoricalWorkflowInstance({
      ...instance,
      error: { name: 'Error', message: 'a different failure' }
    }, expected, '2026-12-24T08:00:00.000Z'),
    /exact approved historical incident/u
  );
});

test('release guard reconciles the exact pre-release 00:45 Profile B Workflow failure', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261224004500000'
  );
  assert.ok(expected);
  const instance = {
    params: {
      heartbeatId: expected.id,
      scheduledAt: expected.scheduledAt,
      workProfile: 'b'
    },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    status: 'errored',
    success: false,
    error: { name: expected.errorName, message: expected.errorMessage },
    step_count: expected.stepCount,
    start: expected.startedAt,
    end: expected.endedAt
  };
  assert.equal(
    verifyHistoricalWorkflowInstance(instance, expected, '2026-12-24T01:05:00.000Z'),
    expected.id
  );
});

test('release guard rejects any mismatch in the exact 00:45 Workflow failure identity', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261224004500000'
  );
  assert.ok(expected);
  const instance = {
    params: { heartbeatId: expected.id, scheduledAt: expected.scheduledAt },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    status: 'errored',
    success: false,
    error: { name: expected.errorName, message: expected.errorMessage },
    step_count: expected.stepCount,
    start: expected.startedAt,
    end: expected.endedAt
  };
  const mismatches = [
    { versionId: '00000000-0000-0000-0000-000000000000' },
    { start: '2026-12-24T00:45:48.548Z' },
    { end: '2026-12-24T00:46:29.310Z' },
    { step_count: 47 },
    { error: { name: 'TypeError', message: 'different failure' } },
    { trigger: { source: 'manual' } },
    { params: { heartbeatId: expected.id, scheduledAt: '2026-12-24T00:45:00.001Z' } }
  ];
  for (const mismatch of mismatches) {
    assert.throws(
      () => verifyHistoricalWorkflowInstance({ ...instance, ...mismatch }, expected, '2026-12-24T01:05:00.000Z'),
      /exact approved historical incident/u
    );
  }
  assert.throws(
    () => verifyHistoricalWorkflowInstance(instance, expected, '2026-12-24T00:46:00.000Z'),
    /exact approved historical incident/u
  );
});


test('Free-plan Workflow projection counts 48 envelope steps plus one PostHog summary step', () => {
  assert.equal(FREE_PLAN_LIMITS.workflowStepsPerHeartbeat, 49);
  assert.equal(FREE_PLAN_LIMITS.heartbeatsPerDay, 48);
  assert.equal(FREE_PLAN_LIMITS.workflowStepsPerDay, 3_000);
  assert.equal(FREE_PLAN_LIMITS.workflowStepsWorkingLimit, 2_400);
});
