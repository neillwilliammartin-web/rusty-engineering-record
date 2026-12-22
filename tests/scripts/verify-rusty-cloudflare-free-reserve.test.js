import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateCloudflareFreeReserve,
  runCloudflareFreeReserveCheck
} from '../../scripts/verify-rusty-d1-free-reserve.mjs';

const since = '2026-12-22T00:00:00.000Z';
const until = '2026-12-22T02:30:00.000Z';


function naturalCronSlots(from, until) {
  const fromMs = Date.parse(from);
  const untilMs = Date.parse(until);
  if (!Number.isFinite(fromMs) || !Number.isFinite(untilMs) || fromMs >= untilMs) return [];
  let cursor = Math.floor(fromMs / 60_000) * 60_000;
  while (cursor < fromMs || ![15, 45].includes(new Date(cursor).getUTCMinutes()) ||
    new Date(cursor).getUTCSeconds() !== 0) cursor += 60_000;
  const slots = [];
  while (cursor < untilMs) {
    slots.push(new Date(cursor).toISOString());
    cursor += 30 * 60_000;
  }
  return slots;
}

function buildWorkflowStepEvents({
  workflowCpuStart, cpuUntil, activationTimestamp,
  cpuMs = 1, sampleInterval = 1, omitLastSlot = false
} = {}) {
  const startMs = Math.max(Date.parse(workflowCpuStart ?? ''), Date.parse(activationTimestamp ?? ''));
  if (!Number.isFinite(startMs) || !Number.isFinite(Date.parse(cpuUntil))) return [];
  const slots = naturalCronSlots(new Date(startMs).toISOString(), cpuUntil);
  return (omitLastSlot ? slots.slice(0, -1) : slots).flatMap(slot => {
    const slotMs = Date.parse(slot);
    const instanceId = 'rusty-online-' + slot.replace(/[-:.TZ]/gu, '');
    return Array.from({ length: 45 }, (_, index) => ({
      cpuTime: cpuMs,
      datetime: new Date(slotMs + (index + 1) * 1000).toISOString(),
      eventType: 'STEP_SUCCESS',
      instanceId,
      stepCount: index + 1,
      sampleInterval,
      workflowName: 'rusty-research-workflow'
    }));
  });
}

function graphqlResponse({
  neurons = 250.4,
  requests = [95],
  cpuSamples = Array.from({ length: 96 }, () => 1_000),
  cpuStatus = 'success',
  cpuRequests = 1,
  cpuErrors = 0,
  cpuStart = '2026-12-20T02:30:00.000Z',
  cpuUntil = '2026-12-22T02:30:00.000Z',
  workflowCpuStart = new Date(Date.parse(cpuUntil) - 6 * 60 * 60 * 1000).toISOString(),
  workflowCpuSamples = Array.from({ length: 12 }, () => ({ p95: 1_000, p999: 1_000 })),
  workflowStepEvents = null,
  workflowCpuRequestsPerGroup = 1,
  workflowCpuEventType = 'cron',
  workflowCpuStatus = 'success',
  workflowCpuErrors = 0
} = {}) {
  let firstSlot = Date.parse(cpuStart);
  while (firstSlot < Date.parse(cpuStart) ||
    ![15, 45].includes(new Date(firstSlot).getUTCMinutes()) ||
    new Date(firstSlot).getUTCSeconds() !== 0) {
    firstSlot += 60 * 1000;
  }
  const directWorkflowEvents = workflowStepEvents ?? buildWorkflowStepEvents({
    workflowCpuStart,
    cpuUntil,
    activationTimestamp: workflowCpuStart
  });
  return {
    errors: null,
    data: {
      viewer: {
        accounts: [{
          aiInferenceAdaptiveGroups: [{ sum: { totalNeurons: neurons } }],
          workersInvocationsAdaptive: requests.map(value => ({ sum: { requests: value } })),
          rustyWorkerInvocationsAdaptive: workflowCpuSamples.map((sample, index) => ({
            sum: { requests: workflowCpuRequestsPerGroup, errors: workflowCpuErrors },
            quantiles: {
              cpuTimeP95: sample.p95 ?? sample.p50,
              cpuTimeP999: sample.p999 ?? sample.p99
            },
            dimensions: {
              datetime: new Date(Date.parse(workflowCpuStart) + index * 30 * 60 * 1000).toISOString(),
              scriptName: 'rusty-moltbook-live',
              status: workflowCpuStatus,
              eventType: sample.eventType ?? workflowCpuEventType
            }
          })),
          rustyWorkflowEvents: directWorkflowEvents,
          workersInvocationsScheduled: cpuSamples.map((cpuTimeUs, index) => {
            const datetime = new Date(firstSlot + index * 30 * 60 * 1000);
            return {
              cpuTimeUs,
              datetime: datetime.toISOString(),
              scheduledDatetime: datetime.toISOString(),
              scriptName: 'rusty-moltbook-live',
              status: cpuStatus,
              cron: '15,45 * * * *'
            };
          })
        }]
      }
    }
  };
}

function workerSettingsResponse(usage_model = 'standard', user_limits = null) {
  return {
    success: true,
    result: {
      usage_model,
      ...(user_limits === null ? {} : { user_limits })
    }
  };
}

function workflowResponse(workflows = [{
  name: 'rusty-diagnostics-workflow-20261125',
  script_deleted: true,
  instances: { queued: 0, running: 0, paused: 0, waiting: 0, errored: 0, complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0 }
}]) {
  return {
    success: true,
    result: workflows,
    result_info: { total_count: workflows.length }
  };
}

function workflowInstancesResponse(instances = []) {
  return {
    success: true,
    result: instances,
    result_info: { count: instances.length, per_page: 100, cursor: null }
  };
}

function completeInstance(index = 0, createdOn = '2026-12-22T00:15:00.000Z', overrides = {}) {
  return {
    id: 'rusty-online-20261222003000' + String(index).padStart(3, '0'),
    created_on: createdOn,
    status: 'complete',
    trigger_source: 'binding',
    ...overrides
  };
}

function workflowInstanceDetailsResponse(instances, { cpuLimitErrorAt = null } = {}) {
  return {
    success: true,
    result: instances.map(instance => {
      const base = Date.parse(instance.created_on) + 1_000;
      const steps = Array.from({ length: 45 }, (_, index) => {
        const start = new Date(base + index * 5).toISOString();
        const end = new Date(base + index * 5 + 1).toISOString();
        const cpuLimitFailure = index === cpuLimitErrorAt;
        const attempt = {
          start,
          end,
          success: !cpuLimitFailure,
          ...(cpuLimitFailure ? { error: { name: 'Error', message: 'Worker exceeded CPU time limit' } } : {})
        };
        return {
          type: 'step',
          success: !cpuLimitFailure,
          attempts: [attempt]
        };
      });
      return {
        instanceId: instance.id,
        status: 'complete',
        success: true,
        error: null,
        step_count: steps.length,
        steps
      };
    })
  };
}

function activeRustyWorkflow(overrides = {}) {
  return workflowResponse([{
    id: 'rusty-workflow-resource-id',
    name: 'rusty-research-workflow',
    script_name: 'rusty-moltbook-live',
    class_name: 'RustyResearchWorkflow',
    created_on: '2026-12-20T02:30:00.000Z',
    schedules: [],
    script_deleted: false,
    instances: { queued: 0, running: 0, paused: 0, waiting: 0, errored: 0, complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0 },
    ...overrides
  }]);
}

function evaluate(overrides = {}) {
  const workflowResponseValue = overrides.workflowResponse ?? workflowResponse();
  const workflowActive = workflowResponseValue?.result?.some(workflow =>
    workflow?.name === 'rusty-research-workflow' && workflow?.script_deleted !== true
  ) === true;
  const cpuUntil = overrides.cpuUntil ?? '2026-12-22T02:30:00.000Z';
  const workflowCpuStart = overrides.workflowCpuStart ??
    new Date(Date.parse(cpuUntil) - 6 * 60 * 60 * 1000).toISOString();
  const graphResponse = overrides.graphqlResponse ?? graphqlResponse({
    workflowCpuStart,
    workflowCpuRequestsPerGroup: workflowActive ? 45 : 1,
    workflowCpuEventType: workflowActive ? 'worker_rpc' : 'cron'
  });
  const instances = Object.hasOwn(overrides, 'workflowInstancesResponse')
    ? overrides.workflowInstancesResponse
    : workflowActive ? workflowInstancesResponse([]) : null;
  const details = Object.hasOwn(overrides, 'workflowInstanceDetailsResponse')
    ? overrides.workflowInstanceDetailsResponse
    : workflowActive && Array.isArray(instances?.result)
      ? workflowInstanceDetailsResponse(instances.result)
      : null;
  return evaluateCloudflareFreeReserve({
    graphqlResponse: graphResponse,
    workflowResponse: workflowResponseValue,
    workflowInstancesResponse: instances,
    workflowInstanceDetailsResponse: details,
    workerSettingsResponse: workerSettingsResponse(),
    since,
    until,
    cpuStart: '2026-12-20T02:30:00.000Z',
    cpuUntil,
    workflowCpuStart,
    ...overrides
  });
}



test("accepts Cloudflare's standard label as this owner's Free account", () => {
  const result = evaluate({
    workerSettingsResponse: workerSettingsResponse('standard')
  });
  assert.equal(result.workerUsageModel, 'standard');
  assert.equal(result.freeWorkerCpuLimitMs, 10);
});

test('retains legacy bundled compatibility and rejects unsupported usage models', () => {
  const legacy = evaluate({
    workerSettingsResponse: workerSettingsResponse('bundled')
  });
  assert.equal(legacy.workerUsageModel, 'bundled');
  for (const usageModel of ['unbound', 'paid', 'unknown']) {
    assert.throws(() => evaluate({
      workerSettingsResponse: workerSettingsResponse(usageModel)
    }), /not accepted for the Cloudflare Free-only/);
  }
});

test('fails closed when the Rusty Worker usage model cannot be verified', () => {
  assert.throws(() => evaluate({ workerSettingsResponse: null }), /usage model/);
  assert.throws(() => evaluate({
    workerSettingsResponse: { success: true, result: {} }
  }), /usage model/);
});

test('rejects a Worker CPU override above the Cloudflare Free allowance', () => {
  assert.throws(() => evaluate({
    workerSettingsResponse: workerSettingsResponse('standard', { cpu_ms: 30 })
  }), /exceeds the Cloudflare Free-plan 10 ms allowance/);
});

test('reports the Free-compatible Worker CPU setting when Cloudflare returns one', () => {
  const result = evaluate({
    workerSettingsResponse: workerSettingsResponse('standard', { cpu_ms: 10 })
  });
  assert.equal(result.workerConfiguredCpuLimitMs, 10);
  assert.equal(result.freeWorkerCpuLimitMs, 10);
});

test('accepts account-wide AI, Worker request, Cron CPU and Workflow usage with protected Free reserves', () => {
  const result = evaluate();
  assert.equal(result.accountWideWorkersAiNeurons, 250.4);
  assert.equal(result.protectedWorkersAiNeuronReserve, 3_179);
  assert.equal(result.accountWideWorkersRequests, 95);
  assert.equal(result.protectedWorkersRequestReserve, 25_000);
  assert.equal(result.scheduledCpuSampleCount, 96);
  assert.equal(result.scheduledCpuMedianMs, 1);
  assert.equal(result.scheduledCpuP95Ms, 1);
  assert.equal(result.scheduledCpuMaxMs, 1);
  assert.equal(result.workerInvocationCpuBaselineOnly, true);
  assert.equal(result.workerInvocationCpuRequestCount, 12);
  assert.equal(result.workerInvocationCpuWorkflowRequestCount, 0);
  assert.deepEqual(result.workerInvocationCpuEventTypes, ['cron']);
  assert.equal(result.workerInvocationCpuP95Ms, 1);
  assert.equal(result.workerInvocationCpuP999MaxMs, 1);
  assert.equal(result.freeCronCpuLimitMs, 10);
  assert.equal(result.protectedCronCpuP95TargetMs, 5);
  assert.equal(result.accountWideWorkflowInstancesToday, 0);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 0);
  assert.equal(result.remainingHeartbeatsToday, 43);
  assert.equal(result.plannedRemainingStepsToday, 1_935);
  assert.equal(result.projectedWorkflowStepsToday, 1_935);
  assert.equal(result.projectedWorkflowStepHeadroom, 465);
  assert.equal(result.activeWorkflowCount, 0);
  assert.equal(result.plannedStepsPerDay, 2_160);
  assert.equal(result.workflowStepHeadroomPerDay, 840);
  assert.equal(result.plannedSubrequestsPerInstance, 49);
  assert.equal(result.subrequestHeadroomPerInstance, 1);
  assert.match(result.analyticsSource, /not a billing meter/);
});

test('sums every account-wide Workers AI and Worker request analytics group', () => {
  const result = evaluate({
    graphqlResponse: graphqlResponse({ neurons: 100.25, requests: [100, 200, 300] })
  });
  assert.equal(result.accountWideWorkersAiNeurons, 100.25);
  assert.equal(result.accountWideWorkersRequests, 600);
});

test('fails closed when account-wide Workers AI usage reaches its protected working limit', () => {
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ neurons: 6_821 })
  }), /exceeds the protected working limit/);
});

test('fails closed when account-wide Worker requests reach their protected working limit', () => {
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ requests: [75_000] })
  }), /exceeds the protected working limit/);
});

test('allows legacy Cron CPU over-target only as a predeployment baseline before the Workflow is active', () => {
  const result = evaluate({
    graphqlResponse: graphqlResponse({ cpuSamples: Array.from({ length: 96 }, () => 650_000) })
  });
  assert.equal(result.scheduledCpuBaselineOnly, true);
  assert.equal(result.scheduledCpuTargetMet, false);
  assert.equal(result.scheduledCpuP95Ms, 650);
  assert.equal(result.scheduledCpuMaxMs, 650);
  assert.equal(result.workerInvocationCpuBaselineOnly, true);
  assert.equal(result.workerInvocationCpuBaselineOnly, true);
});

test('separates pre-activation Cron baseline from post-activation launcher CPU acceptance', () => {
  const cpuSamples = [
    ...Array.from({ length: 91 }, () => 650_000),
    ...Array.from({ length: 5 }, () => 1_000)
  ];
  const result = evaluate({
    workflowResponse: activeRustyWorkflow({ created_on: '2026-12-22T00:15:00.000Z' }),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      cpuSamples,
      workflowCpuRequestsPerGroup: 45,
      workflowCpuEventType: 'worker_rpc'
    })
  });
  assert.equal(result.scheduledCpuSampleCount, 96);
  assert.equal(result.scheduledCpuBaselineSampleCount, 91);
  assert.equal(result.scheduledCpuPostActivationSampleCount, 5);
  assert.equal(result.scheduledCpuActivationTime, '2026-12-22T00:15:00.000Z');
  assert.equal(result.scheduledCpuMedianMs, 1);
  assert.equal(result.scheduledCpuP95Ms, 1);
  assert.equal(result.scheduledCpuMaxMs, 1);
  assert.equal(result.scheduledCpuTargetMet, true);
  assert.equal(result.scheduledCpuBaselineOnly, false);
});

test('fails closed when no natural Cron CPU sample exists after Workflow activation', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow({ created_on: '2026-12-22T02:30:00.000Z' }),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 45,
      workflowCpuEventType: 'worker_rpc'
    })
  }), /No natural Cron invocation has occurred since the Rusty Workflow was activated/);
});

test('fails closed when an active Workflow omits its creation timestamp', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow({ created_on: undefined }),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /no valid creation timestamp/);
});

test('fails closed when the Workflow is active and scheduled launcher CPU p95 is not below the 5 ms protected target', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      cpuSamples: Array.from({ length: 96 }, () => 6_000),
      workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc'
    })
  }), /CPU p95/);
});

test('fails closed when an active Workflow launcher CPU sample reaches the 10 ms Free limit', () => {
  const samples = [...Array.from({ length: 95 }, () => 1_000), 10_000];
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({ cpuSamples: samples, workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc' })
  }), /CPU max/);
});

test('keeps legacy Worker invocation CPU as a baseline before Workflow activation', () => {
  const result = evaluate({
    graphqlResponse: graphqlResponse({
      workflowCpuSamples: Array.from({ length: 12 }, () => ({ p95: 650_000, p999: 650_000 }))
    })
  });
  assert.equal(result.workerInvocationCpuBaselineOnly, true);
  assert.equal(result.workerInvocationCpuTargetMet, false);
  assert.equal(result.workerInvocationCpuP95Ms, 650);
  assert.equal(result.workerInvocationCpuP999MaxMs, 650);
});

test('does not treat sampled Workflow analytics as direct step-attempt evidence', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([])
  });
  assert.equal(result.workflowStepExecutionVerified, false);
  assert.equal(result.workflowStepExecutionCount, 0);
});

test('verifies all step-attempt records for each natural Rusty Workflow instance', () => {
  const instance = completeInstance(0, '2026-12-22T00:15:00.000Z');
  const result = evaluate({
    workflowResponse: activeRustyWorkflow({ created_on: '2026-12-22T00:15:00.000Z' }),
    workflowInstancesResponse: workflowInstancesResponse([instance]),
    workflowInstanceDetailsResponse: workflowInstanceDetailsResponse([instance])
  });
  assert.equal(result.workflowStepExecutionVerified, true);
  assert.equal(result.workflowStepExecutionCount, 45);
  assert.equal(result.workflowStepExecutionInstanceCount, 1);
  assert.equal(result.workflowStepExecutionAttemptCount, 45);
  assert.equal(result.workflowStepCpuLimitErrorCount, 0);
});

test('fails closed when an active Workflow omits per-instance step logs', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([completeInstance(0)]),
    workflowInstanceDetailsResponse: null
  }), /per-instance Workflow step logs/);
});

test('fails closed when per-instance step logs omit a natural Workflow instance', () => {
  const instance = completeInstance(0);
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([instance]),
    workflowInstanceDetailsResponse: { success: true, result: [] }
  }), /step logs are incomplete/);
});

test('fails closed when a Workflow step-attempt record is incomplete', () => {
  const instance = completeInstance(0);
  const details = workflowInstanceDetailsResponse([instance]);
  delete details.result[0].steps[0].attempts[0].start;
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([instance]),
    workflowInstanceDetailsResponse: details
  }), /incomplete Workflow step attempt/);
});

test('fails specifically when a Workflow step attempt reports the Cloudflare CPU limit', () => {
  const instance = completeInstance(0);
  const details = workflowInstanceDetailsResponse([instance], { cpuLimitErrorAt: 0 });
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([instance]),
    workflowInstanceDetailsResponse: details
  }), /Workflow CPU-limit error.*Free 10 ms per-step compliance failed/);
});

test('uses promotion time rather than earlier Workflow resource creation for post-activation evidence', () => {
  const resourceCreatedOn = '2026-12-22T01:45:00.000Z';
  const promotedAt = '2026-12-22T02:15:00.000Z';
  const instance = completeInstance(0, promotedAt);
  const result = evaluate({
    workflowActivatedOn: promotedAt,
    workflowResponse: activeRustyWorkflow({ created_on: resourceCreatedOn }),
    workflowInstancesResponse: workflowInstancesResponse([instance]),
    workflowInstanceDetailsResponse: workflowInstanceDetailsResponse([instance]),
    cpuUntil: '2026-12-22T02:30:00.000Z',
    workflowCpuStart: promotedAt,
    graphqlResponse: graphqlResponse({
      cpuUntil: '2026-12-22T02:30:00.000Z',
      workflowCpuStart: promotedAt,
      workflowCpuSamples: [{ p95: 1_000, p999: 1_000 }],
      workflowCpuRequestsPerGroup: 1,
      workflowCpuEventType: 'worker_rpc'
    })
  });
  assert.equal(result.scheduledCpuActivationTime, promotedAt);
  assert.equal(result.scheduledCpuBaselineSampleCount, 95);
  assert.equal(result.scheduledCpuPostActivationSampleCount, 1);
  assert.equal(result.workflowStepExecutionVerified, true);
  assert.equal(result.workflowStepExecutionInstanceCount, 1);
});

test('rejects a promotion timestamp that predates Workflow resource creation', () => {
  assert.throws(() => evaluate({
    workflowActivatedOn: '2026-12-22T01:30:00.000Z',
    workflowResponse: activeRustyWorkflow({ created_on: '2026-12-22T01:45:00.000Z' }),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /must be after resource creation/);
});

test('retains Worker invocation CPU p95 as supplementary diagnostics without treating it as step-attempt evidence', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc',
      workflowCpuSamples: Array.from({ length: 12 }, () => ({ p95: 5_000, p999: 9_000 }))
    })
  });
  assert.equal(result.workerInvocationCpuP95Ms, 5);
  assert.equal(result.workflowStepExecutionVerified, false);
});

test('retains Worker invocation CPU p99.9 as supplementary diagnostics without treating it as step-attempt evidence', () => {
  const samples = [...Array.from({ length: 11 }, () => ({ p95: 4_000, p999: 9_000 })), { p95: 4_000, p999: 10_000 }];
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc',
      workflowCpuSamples: samples
    })
  });
  assert.equal(result.workerInvocationCpuP999MaxMs, 10);
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('reports Worker invocation errors separately from Workflow step-attempt evidence', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc',
      workflowCpuErrors: 1
    })
  });
  assert.equal(result.workerInvocationCpuErrorCount, 12);
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('fails closed when active Workflow Worker invocation CPU quantiles are incomplete', () => {
  const response = graphqlResponse({ workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc' });
  delete response.data.viewer.accounts[0].rustyWorkerInvocationsAdaptive[0].quantiles.cpuTimeP999;
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: response
  }), /missing or invalid Rusty Worker invocation CPU p99/);
});

test('accepts the exact natural Cron slot count for a non-aligned 48-hour lookback', () => {
  const cpuStart = '2026-12-20T03:46:00.000Z';
  const until = '2026-12-22T03:46:00.000Z';
  const result = evaluate({
    until,
    cpuStart,
    cpuUntil: until,
    graphqlResponse: graphqlResponse({
      cpuStart,
      cpuUntil: until,
      cpuSamples: Array.from({ length: 96 }, () => 1_000)
    })
  });
  assert.equal(result.scheduledCpuSampleCount, 96);
  assert.equal(result.scheduledCpuWindow.from, cpuStart);
  assert.equal(result.scheduledCpuWindow.to, until);
});

test('fails closed when scheduled CPU history is too short or incomplete', () => {
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ cpuSamples: Array.from({ length: 95 }, () => 1_000) })
  }), /all 96 expected natural Cron invocations/);
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ cpuSamples: Array.from({ length: 47 }, () => 1_000) })
  }), /all 96 expected natural Cron invocations/);
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ cpuStatus: 'error' })
  }), /did not complete successfully/);
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ cpuSamples: Array.from({ length: 96 }, () => 1_000), cpuStatus: 'exception' })
  }), /did not complete successfully/);
});

test('estimates Workflow steps conservatively from every current-day instance', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(1),
      completeInstance(2, '2026-12-22T00:45:00.000Z')
    ])
  });
  assert.equal(result.accountWideWorkflowInstancesToday, 2);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 90);
  assert.equal(result.projectedWorkflowStepsToday, 2_025);
});

test('fails closed when existing Workflow instances leave insufficient account-wide headroom', () => {
  const instances = Array.from({ length: 11 }, (_, index) => completeInstance(index));
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse(instances)
  }), /Workflow steps estimated today/);
});

test('fails closed when the 48-hour CPU history duplicates a natural Cron slot', () => {
  const response = graphqlResponse();
  const groups = response.data.viewer.accounts[0].workersInvocationsScheduled;
  groups[1].scheduledDatetime = groups[0].scheduledDatetime;
  assert.throws(() => evaluate({ graphqlResponse: response }), /duplicate natural Cron slot/);
});

test('fails closed when scheduled CPU history contains an unexpected Cron expression', () => {
  const response = graphqlResponse();
  response.data.viewer.accounts[0].workersInvocationsScheduled[0].cron = '0 * * * *';
  assert.throws(() => evaluate({ graphqlResponse: response }), /approved Cron/);
});

test('fails closed when scheduled CPU history contains an unexpected Worker or invocation status', () => {
  for (const field of ['scriptName', 'status']) {
    const response = graphqlResponse();
    response.data.viewer.accounts[0].workersInvocationsScheduled[0][field] =
      field === 'scriptName' ? 'another-worker' : 'exceededCpu';
    assert.throws(() => evaluate({ graphqlResponse: response }), /did not complete successfully/);
  }
});

test('fails closed when scheduled CPU invocation timestamps are outside the requested window', () => {
  const response = graphqlResponse();
  response.data.viewer.accounts[0].workersInvocationsScheduled[0].scheduledDatetime =
    '2026-12-19T23:45:00.000Z';
  assert.throws(() => evaluate({ graphqlResponse: response }), /outside the requested lookback window/);
});

test('projects only the remaining natural Cron steps for the current UTC day', () => {
  const instances = Array.from({ length: 22 }, (_, index) => completeInstance(index));
  const until = '2026-12-22T12:20:00.000Z';
  const cpuStart = '2026-12-20T12:20:00.000Z';
  const result = evaluate({
    until,
    cpuStart,
    cpuUntil: until,
    graphqlResponse: graphqlResponse({
      cpuStart,
      cpuUntil: until,
      cpuSamples: Array.from({ length: 96 }, () => 1_000),
      workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc'
    }),
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse(instances)
  });
  assert.equal(result.remainingHeartbeatsToday, 23);
  assert.equal(result.plannedRemainingStepsToday, 1_035);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 990);
  assert.equal(result.projectedWorkflowStepsToday, 2_025);
});

test('fails closed when Workflow instances exceed the natural daily Cron schedule', () => {
  const instances = Array.from({ length: 49 }, (_, index) => completeInstance(index));
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse(instances)
  }), /more Workflow instances today/);
});

test('fails closed on unfinished, errored, terminated or non-binding Workflow instances', () => {
  for (const overrides of [
    { status: 'running' },
    { status: 'errored' },
    { status: 'terminated' },
    { trigger_source: 'api' }
  ]) {
    assert.throws(() => evaluate({
      workflowResponse: activeRustyWorkflow(),
      workflowInstancesResponse: workflowInstancesResponse([completeInstance(1, undefined, overrides)])
    }), /not complete|not created through the scheduled Worker binding/);
  }
});

test('fails closed when a Workflow instance is not created on the natural Cron schedule', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(1, '2026-12-22T00:30:00.000Z')
    ])
  }), /natural :15\/:45 UTC Cron schedule/);
});

test('fails closed when Workflow instance identity or timestamps do not match a natural heartbeat', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(1, undefined, { id: 'manual-test-instance' })
    ])
  }), /natural Rusty heartbeat ID format/);
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(1, '2026-12-21T23:59:00.000Z')
    ])
  }), /outside the current UTC-day query window/);
});

test('fails closed when current-day Workflow instance results are paginated or incomplete', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: {
      ...workflowInstancesResponse([completeInstance(1)]),
      result_info: { count: 2, per_page: 100, cursor: null }
    }
  }), /instance list is incomplete/);
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: {
      ...workflowInstancesResponse([completeInstance(1)]),
      result_info: { count: 1, per_page: 1, cursor: 'next-page' }
    }
  }), /instance list is paginated/);
});

test('requires current-day Workflow instances whenever the expected Workflow is active', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow()
  }), /omitted current-day Rusty Workflow instances/);
});

test('rejects Workflow instance data when the expected Workflow is absent', () => {
  assert.throws(() => evaluate({
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /supplied without the expected active Rusty Workflow/);
});

test('requires the active Rusty Workflow to use the live Worker script and expected class', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow({ script_name: 'another-worker' }),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /unexpected Worker script or class/);
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow({ class_name: 'AnotherWorkflow' }),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /unexpected Worker script or class/);
});

test('rejects native Workflow schedules because the existing Worker Cron is the only approved scheduler', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow({
      schedules: [{ cron: '15,45 * * * *', next_instance: '2026-12-22T00:45:00.000Z' }]
    }),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /native Workflow schedules would duplicate heartbeats/);
});

test('fails closed when a deleted Workflow still has completed or terminated instances', () => {
  for (const state of ['complete', 'terminated']) {
    const instances = {
      queued: 0, running: 0, paused: 0, waiting: 0, errored: 0,
      complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
    };
    instances[state] = 1;
    assert.throws(() => evaluate({
      workflowResponse: workflowResponse([{
        name: 'rusty-diagnostics-workflow-20261125',
        script_deleted: true,
        instances
      }])
    }), /deleted Cloudflare Workflow still has completed or terminated instances/);
  }
});

test('fails closed when a deleted Workflow still has active or errored instances', () => {
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      name: 'rusty-diagnostics-workflow-20261125',
      script_deleted: true,
      instances: { queued: 0, running: 1, paused: 0, waiting: 0, errored: 0, complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0 }
    }])
  }), /active or errored instances/);
});

test('fails closed when another active Workflow could consume account step allowance', () => {
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      name: 'unrelated-active-workflow',
      script_deleted: false,
      instances: { queued: 0, running: 0, paused: 0, waiting: 0, errored: 0, complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0 }
    }])
  }), /Another active Cloudflare Workflow exists/);
});

test('fails closed while the Rusty Workflow has active or errored instances in inventory', () => {
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      id: 'rusty-workflow-resource-id',
      name: 'rusty-research-workflow',
      script_name: 'rusty-moltbook-live',
      class_name: 'RustyResearchWorkflow',
      created_on: '2026-12-20T02:30:00.000Z',
      schedules: [],
      script_deleted: false,
      instances: { queued: 0, running: 1, paused: 0, waiting: 0, errored: 0, complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0 }
    }]),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /active or errored instances/);
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      id: 'rusty-workflow-resource-id',
      name: 'rusty-research-workflow',
      script_name: 'rusty-moltbook-live',
      class_name: 'RustyResearchWorkflow',
      created_on: '2026-12-20T02:30:00.000Z',
      schedules: [],
      script_deleted: false,
      instances: { queued: 0, running: 0, paused: 0, waiting: 0, errored: 1, complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0 }
    }]),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /active or errored instances/);
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      id: 'rusty-workflow-resource-id',
      name: 'rusty-research-workflow',
      script_name: 'rusty-moltbook-live',
      class_name: 'RustyResearchWorkflow',
      created_on: '2026-12-20T02:30:00.000Z',
      schedules: [],
      script_deleted: false,
      instances: { queued: 0, running: 0, paused: 0, waiting: 0, complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0 }
    }]),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /invalid Workflow errored instance count/);
});

test('fails closed when Workflow inventory is incomplete or malformed', () => {
  assert.throws(() => evaluate({
    workflowResponse: { success: false, result: [], result_info: { total_count: 0 } }
  }), /complete account Workflow list/);
  assert.throws(() => evaluate({
    workflowResponse: { success: true, result: [], result_info: { total_count: 1 } }
  }), /Workflow list is incomplete/);
});

test('performs read-only GraphQL and Workflow inventory requests for the current UTC day', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const body = url.endsWith('/graphql') ? graphqlResponse()
      : url.endsWith('/settings') ? workerSettingsResponse()
        : workflowResponse();
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };
  const result = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl,
    now: new Date(until)
  });
  assert.equal(calls.length, 3);
  assert.equal(calls[0].url, 'https://api.cloudflare.com/client/v4/graphql');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer test-token');
  const graphBody = JSON.parse(calls[0].options.body);
  assert.doesNotMatch(graphBody.query, /workflowsAdaptiveGroups/);
  assert.match(graphBody.query, /workersInvocationsScheduled/);
  assert.match(graphBody.query, /rustyWorkerInvocationsAdaptive/);
  assert.match(graphBody.query, /cpuTimeP95/);
  assert.match(graphBody.query, /cpuTimeP999/);
  assert.match(graphBody.query, /eventType/);
  assert.doesNotMatch(graphBody.query, /rustyWorkflowEvents|workflowsAdaptive|STEP_SUCCESS/);
  assert.match(graphBody.query, /scheduledDatetime/);
  assert.match(graphBody.query, /cpuTimeUs/);
  assert.equal(graphBody.variables.accountTag, 'test-account');
  assert.equal(graphBody.variables.start, since);
  assert.equal(graphBody.variables.end, until);
  assert.equal(graphBody.variables.cpuStart, '2026-12-20T02:20:00.000Z');
  assert.equal(graphBody.variables.cpuUntil, '2026-12-22T02:20:00.000Z');
  assert.equal(graphBody.variables.workflowCpuStart, '2026-12-21T20:20:00.000Z');
  assert.equal(Date.parse(graphBody.variables.cpuUntil) - Date.parse(graphBody.variables.cpuStart), 48 * 60 * 60 * 1000);
  assert.equal(Date.parse(graphBody.variables.cpuUntil) - Date.parse(graphBody.variables.workflowCpuStart), 6 * 60 * 60 * 1000);
  assert.equal(calls[1].options.method, 'GET');
  assert.match(calls[1].url, /\/accounts\/test-account\/workers\/scripts\/rusty-moltbook-live\/settings$/);
  assert.equal(calls[2].options.method, 'GET');
  assert.match(calls[2].url, /\/accounts\/test-account\/workflows\?per_page=100$/);
  assert.equal(result.workerUsageModel, 'standard');
  assert.equal(result.plannedStepsPerDay, 2_160);
});

test('reads current-day instances and exact per-instance step-attempt logs for the expected Rusty Workflow', async () => {
  const calls = [];
  const instance = completeInstance(1);
  const detail = workflowInstanceDetailsResponse([instance]).result[0];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const body = url.endsWith('/graphql')
      ? graphqlResponse({
        workflowCpuRequestsPerGroup: 45,
        workflowCpuEventType: 'worker_rpc'
      })
      : url.endsWith('/settings')
        ? workerSettingsResponse()
        : url.includes('/instances?')
          ? workflowInstancesResponse([instance])
          : url.includes('/instances/') && url.endsWith('?simple=false')
            ? { success: true, result: detail }
            : activeRustyWorkflow();
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };
  const result = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl,
    now: new Date(until)
  });
  assert.equal(calls.length, 5);
  assert.match(calls[3].url, /\\/workflows\\/rusty-research-workflow\\/instances\\?per_page=100/);
  assert.match(calls[3].url, /date_start=2026-12-22/);
  assert.match(calls[3].url, /date_end=2026-12-22/);
  assert.match(calls[4].url, /\\/workflows\\/rusty-research-workflow\\/instances\\/rusty-online-/);
  assert.match(calls[4].url, /simple=false/);
  assert.equal(result.accountWideWorkflowInstancesToday, 1);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 45);
  assert.equal(result.workflowStepExecutionVerified, true);
  assert.equal(result.workflowStepExecutionCount, 45);
  assert.equal(result.workflowStepExecutionAttemptCount, 45);
});

test('does not make requests when required credentials are missing', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; throw new Error('must not fetch'); };
  await assert.rejects(() => runCloudflareFreeReserveCheck({
    token: '',
    accountId: 'test-account',
    fetchImpl,
    now: new Date(until)
  }), /CLOUDFLARE_API_TOKEN is required/);
  assert.equal(calls, 0);
});
