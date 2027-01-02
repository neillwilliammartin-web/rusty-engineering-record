import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { getCloudflareAccountAnalyticsToken, getCpuAcceptanceMode, withWorkflowResourceVerification } from '../../scripts/verify-rusty-cloudflare-free-reserve.mjs';
import {
  readWorkflowStepCpu,
  KNOWN_HISTORICAL_PRE_WORKFLOW_DEFERRED_HEARTBEATS
} from '../../scripts/verify-rusty-d1-free-reserve.mjs';
import {
  evaluateCloudflareFreeReserve,
  formatCloudflareGraphqlTime,
  KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES,
  runCloudflareFreeReserveCheck,
  verifyHistoricalWorkflowInstance,
  summarizeErroredWorkflowInstance
} from '../../scripts/verify-rusty-d1-free-reserve.mjs';

const since = '2026-12-22T00:00:00.000Z';
const until = '2026-12-22T02:30:00.000Z';

const releaseReserveHelperSource = readFileSync(
  new URL('../../scripts/verify-rusty-d1-free-reserve.mjs', import.meta.url), 'utf8'
);
const releaseReserveCliSource = readFileSync(
  new URL('../../scripts/verify-rusty-cloudflare-free-reserve.mjs', import.meta.url), 'utf8'
);

test('errored Workflow diagnostics identify the exact failure while redacting and bounding messages', () => {
  const summary = summarizeErroredWorkflowInstance({
    params: {
      heartbeatId: 'rusty-online-20261231041500000',
      scheduledAt: '2026-12-31T04:15:00.000Z',
      workProfile: 'a'
    },
    trigger: { source: 'binding' },
    versionId: 'worker-version-123',
    start: '2026-12-31T04:15:48.000Z',
    end: '2026-12-31T04:16:12.000Z',
    status: 'errored',
    step_count: 12,
    error: {
      name: 'Error',
      message: 'Bearer secret-value token=hidden-value ' + 'x'.repeat(500)
    },
    steps: [{
      name: 'heartbeat:12:research',
      success: false,
      attempts: [{
        success: false,
        error: { name: 'TypeError', message: 'step failed' }
      }]
    }]
  }, {
    id: 'rusty-online-20261231041500000',
    status: 'errored',
    created_on: '2026-12-31T04:15:48.000Z'
  });

  assert.equal(summary.id, 'rusty-online-20261231041500000');
  assert.equal(summary.listStatus, 'errored');
  assert.equal(summary.scheduledAt, '2026-12-31T04:15:00.000Z');
  assert.equal(summary.workProfile, 'a');
  assert.equal(summary.versionId, 'worker-version-123');
  assert.equal(summary.stepCount, 12);
  assert.equal(summary.failedSteps[0].name, 'heartbeat:12:research');
  assert.match(summary.error.message, /Bearer \[REDACTED\]/u);
  assert.match(summary.error.message, /token=\[REDACTED\]/u);
  assert.ok(summary.error.message.length <= 320);
});

test('CPU acceptance mode defaults to strict and permits explicit observe-only preflight', () => {
  assert.equal(getCpuAcceptanceMode({}), 'strict');
  assert.equal(getCpuAcceptanceMode({ RUSTY_CPU_ACCEPTANCE_MODE: 'strict' }), 'strict');
  assert.equal(getCpuAcceptanceMode({ RUSTY_CPU_ACCEPTANCE_MODE: 'observe' }), 'observe');
  assert.throws(
    () => getCpuAcceptanceMode({ RUSTY_CPU_ACCEPTANCE_MODE: 'skip' }),
    /RUSTY_CPU_ACCEPTANCE_MODE must be strict or observe/u
  );
});

test('release reserve diagnostics stay off machine-readable JSON stdout', () => {
  assert.equal(releaseReserveHelperSource.includes('console.info('), false,
    'release helper must not send diagnostics to stdout');
  assert.equal(releaseReserveHelperSource.includes('console.log('), false,
    'release helper must not send diagnostics to stdout');
  assert.ok(releaseReserveHelperSource.includes('console.error('),
    'release helper diagnostics must use stderr');
  assert.ok(releaseReserveCliSource.includes('process.stdout.write(JSON.stringify('),
    'the CLI must emit the machine-readable reserve report on stdout');
  assert.ok(releaseReserveCliSource.includes('process.stderr.write('),
    'CLI failures must be emitted on stderr');
});

test('Cloudflare account analytics token is required and trimmed', () => {
  assert.equal(getCloudflareAccountAnalyticsToken({
    CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: '  read-only-analytics-token  '
  }), 'read-only-analytics-token');
  assert.throws(() => getCloudflareAccountAnalyticsToken({}), /CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN is required/u);
  assert.throws(() => getCloudflareAccountAnalyticsToken({ CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN: '   ' }), /CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN is required/u);
});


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
  cpuMs = 45, stepCpuMs = 1, sampleInterval = 1, stepSampleInterval = 1,
  omitLastSlot = false, stepsPerInstance = 46, includePerStepCpu = true, includeStepStart = true
} = {}) {
  const startMs = Math.max(Date.parse(workflowCpuStart ?? ''), Date.parse(activationTimestamp ?? ''));
  if (!Number.isFinite(startMs) || !Number.isFinite(Date.parse(cpuUntil))) return [];
  const slots = naturalCronSlots(new Date(startMs).toISOString(), cpuUntil);
  return (omitLastSlot ? slots.slice(0, -1) : slots).flatMap(slot => {
    const slotMs = Date.parse(slot);
    const instanceId = 'rusty-online-' + slot.replace(/[-:.TZ]/gu, '');
    const workflowStart = {
      cpuTime: 0,
      datetime: new Date(slotMs + 500).toISOString(),
      eventType: 'WORKFLOW_START',
      instanceId,
      stepCount: 0,
      sampleInterval: 1,
      workflowName: 'rusty-research-workflow'
    };
    const workflowRunning = {
      cpuTime: cpuMs,
      datetime: new Date(slotMs + 1000).toISOString(),
      eventType: 'WORKFLOW_RUNNING',
      instanceId,
      stepCount: 0,
      sampleInterval,
      workflowName: 'rusty-research-workflow'
    };
    const stepStartEvents = includeStepStart ? [{
      cpuTime: 0,
      datetime: new Date(slotMs + 2000).toISOString(),
      eventType: 'STEP_START',
      instanceId,
      stepCount: stepsPerInstance,
      sampleInterval: stepSampleInterval,
      workflowName: 'rusty-research-workflow'
    }] : [];
    const stepStart = {
      cpuTime: 0,
      datetime: new Date(slotMs + 1500).toISOString(),
      eventType: 'STEP_START',
      instanceId,
      stepCount: stepsPerInstance,
      sampleInterval: 1,
      workflowName: 'rusty-research-workflow'
    };
    const stepEvents = includePerStepCpu
      ? Array.from({ length: stepsPerInstance }, (_, index) => ({
        cpuTime: stepCpuMs,
        datetime: new Date(slotMs + (index + 3) * 1000).toISOString(),
        eventType: 'STEP_SUCCESS',
        instanceId,
        stepCount: 1,
        sampleInterval: stepSampleInterval,
        workflowName: 'rusty-research-workflow'
      }))
      : [];
    const workflowSuccess = {
      cpuTime: 0,
      // The completion interval contains only the final step; it is not
      // an instance-wide total. STEP_SUCCESS interval counts are summed.
      datetime: new Date(slotMs + (stepsPerInstance + 1) * 1000).toISOString(),
      eventType: 'WORKFLOW_SUCCESS',
      instanceId,
      stepCount: 1,
      sampleInterval: 1,
      workflowName: 'rusty-research-workflow'
    };
    return [workflowStart, workflowRunning, ...stepStartEvents, ...stepEvents, workflowSuccess];
  });
}

test('Gate 15 repair-forward accepts only a window fully covered by exact verified Workflow failures without claiming CPU PASS', () => {
  const workflowCpuStart = '2026-12-28T20:30:00.000Z';
  const cpuUntil = '2026-12-29T02:30:00.000Z';
  const expectedCronSlots = new Set();
  const verifiedIds = [];
  const events = [];
  for (let timestamp = Date.parse(workflowCpuStart) + 15 * 60_000;
       timestamp < Date.parse(cpuUntil); timestamp += 30 * 60_000) {
    const scheduledAt = new Date(timestamp).toISOString();
    const id = 'rusty-online-' + scheduledAt.replace(/[-:.TZ]/gu, '');
    expectedCronSlots.add(Math.floor(timestamp / 60_000));
    verifiedIds.push(id);
    events.push({
      workflowName: 'rusty-research-workflow',
      instanceId: id,
      datetime: new Date(timestamp + 60_000).toISOString(),
      eventType: 'WORKFLOW_FAILURE',
      sampleInterval: 1
    });
  }
  const result = readWorkflowStepCpu(events, {
    workflowCpuStart,
    cpuUntil,
    activationTimestamp: Date.parse(workflowCpuStart),
    expectedCronSlots,
    verifiedHistoricalErroredWorkflowInstanceIds: verifiedIds
  });
  assert.equal(result.instanceCount, 0);
  assert.equal(result.sampleCount, 0);
  assert.equal(result.workflowCpuAggregateExact, false);
  assert.equal(result.workflowCpuTotalMs, null);
  assert.equal(result.perStepCpuTargetMet, null);
  assert.equal(result.workflowCpuEvidenceUnavailableDueToVerifiedFailures, true);
  assert.equal(result.perStepCpuEvidenceStatus, 'unavailable-all-natural-instances-exact-verified-nonstarts-or-failures');
  assert.throws(() => readWorkflowStepCpu(events, {
    workflowCpuStart,
    cpuUntil,
    activationTimestamp: Date.parse(workflowCpuStart),
    expectedCronSlots,
    verifiedHistoricalErroredWorkflowInstanceIds: verifiedIds.slice(1)
  }), /failed Workflow event|missing the successful Workflow event/);
});

test('all exact pre-Workflow deferrals preserve their immutable Worker evidence', () => {
  assert.deepEqual(KNOWN_HISTORICAL_PRE_WORKFLOW_DEFERRED_HEARTBEATS.map(item => ({
    id: item.id,
    scheduledAt: item.scheduledAt,
    workerVersionId: item.workerVersionId,
    cron: item.cron,
    scheduledTime: item.scheduledTime,
    eventTimestamp: item.eventTimestamp,
    eventId: item.eventId,
    requestId: item.requestId,
    status: item.status,
    reason: item.reason,
    errorCode: item.errorCode,
    preflight: item.preflight,
    ran: item.ran,
    stepCount: item.stepCount,
    publicWrites: item.publicWrites,
    workflowInstanceLookup: item.workflowInstanceLookup
  })), [
    {
      id: 'rusty-online-20261231051500000',
      scheduledAt: '2026-12-31T05:15:00.000Z',
      workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
      cron: '15,45 * * * *',
      scheduledTime: 1798694146000,
      eventTimestamp: 1798694147939,
      eventId: '01MB58D5V30000000000000007',
      requestId: '316ccda1f459a78f9ed0802de11e7b9f',
      status: 'd1-budget-deferred',
      reason: 'd1-account-usage-snapshot-stale',
      errorCode: 'RST-RES-006',
      preflight: true,
      ran: false,
      stepCount: 0,
      publicWrites: 0,
      workflowInstanceLookup: '404 workflows.api.error.instance.not_found'
    },
    {
      id: 'rusty-online-20261231061500000',
      scheduledAt: '2026-12-31T06:15:00.000Z',
      workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
      cron: '15,45 * * * *',
      scheduledTime: 1798697746000,
      eventTimestamp: 1798697747166,
      eventId: '01MB5BV0PY0000000000000007',
      requestId: '82fe81cee2e2a417a63159e198f2f20b',
      status: 'd1-budget-deferred',
      reason: 'd1-account-usage-snapshot-stale',
      errorCode: 'RST-RES-006',
      preflight: true,
      ran: false,
      stepCount: 0,
      publicWrites: 0,
      workflowInstanceLookup: '404 workflows.api.error.instance.not_found'
    },
    {
      id: 'rusty-online-20261231071500000',
      scheduledAt: '2026-12-31T07:15:00.000Z',
      workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
      cron: '15,45 * * * *',
      scheduledTime: 1798701346000,
      eventTimestamp: 1798701347957,
      eventId: '01MB5F8X3N0000000000000007',
      requestId: '5f5f28421b83fab5c078807666c3c052',
      status: 'd1-budget-deferred',
      reason: 'd1-account-usage-snapshot-stale',
      errorCode: 'RST-RES-006',
      preflight: true,
      ran: false,
      stepCount: 0,
      publicWrites: 0,
      workflowInstanceLookup: '404 workflows.api.error.instance.not_found'
    },
    {
      id: 'rusty-online-20261231074500000',
      scheduledAt: '2026-12-31T07:45:00.000Z',
      workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
      cron: '15,45 * * * *',
      scheduledTime: 1798703146000,
      eventTimestamp: 1798703147204,
      eventId: '01MB5GZT640000000000000007',
      requestId: 'a873a0ebc741cecc5077f83277fc7ab0',
      status: 'd1-budget-deferred',
      reason: 'd1-account-usage-snapshot-stale',
      errorCode: 'RST-RES-006',
      preflight: true,
      ran: false,
      stepCount: 0,
      publicWrites: 0,
      workflowInstanceLookup: '404 workflows.api.error.instance.not_found'
    },
    {
      id: 'rusty-online-20261231084500000',
      scheduledAt: '2026-12-31T08:45:00.000Z',
      workerVersionId: 'd9035d8e-8cb4-4d2d-844d-a649979ecad5',
      cron: '15,45 * * * *',
      scheduledTime: 1798706746000,
      eventTimestamp: 1798706747919,
      eventId: '01MB5MDPGF0000000000000007',
      requestId: 'b5d1211a96099192fccb686f37f0cb68',
      status: 'd1-budget-deferred',
      reason: 'd1-account-usage-snapshot-stale',
      errorCode: 'RST-RES-006',
      preflight: true,
      ran: false,
      stepCount: 0,
      publicWrites: 0,
      workflowInstanceLookup: '404 workflows.api.error.instance.not_found'
    }
  ]);
});

test('a verified pre-Workflow deferral accounts for only its exact natural slot', () => {
  const deferredId = 'rusty-online-20261231051500000';
  const workflowCpuStart = '2026-12-31T05:15:00.000Z';
  const cpuUntil = '2026-12-31T06:00:00.000Z';
  const expectedCronSlots = new Set([
    Math.floor(Date.parse('2026-12-31T05:15:00.000Z') / 60_000),
    Math.floor(Date.parse('2026-12-31T05:45:00.000Z') / 60_000)
  ]);
  const events = buildWorkflowStepEvents({
    workflowCpuStart: '2026-12-31T05:45:00.000Z',
    cpuUntil,
    activationTimestamp: workflowCpuStart,
    stepsPerInstance: 2,
    stepCpuMs: 1
  });
  const result = readWorkflowStepCpu(events, {
    workflowCpuStart,
    cpuUntil,
    activationTimestamp: Date.parse(workflowCpuStart),
    expectedCronSlots,
    verifiedPreWorkflowDeferredInstanceIds: [deferredId]
  });
  assert.equal(result.instanceCount, 1);
  assert.equal(result.preWorkflowDeferredInstanceCount, 1);
  assert.equal(result.perStepCpuTargetMet, true);
  assert.equal(result.workflowCpuEvidenceUnavailableDueToVerifiedDeferrals, false);
});

test('an unlisted missing Workflow remains a hard CPU-evidence failure', () => {
  const workflowCpuStart = '2026-12-31T05:15:00.000Z';
  const cpuUntil = '2026-12-31T06:00:00.000Z';
  const expectedCronSlots = new Set([
    Math.floor(Date.parse('2026-12-31T05:15:00.000Z') / 60_000),
    Math.floor(Date.parse('2026-12-31T05:45:00.000Z') / 60_000)
  ]);
  const events = buildWorkflowStepEvents({
    workflowCpuStart: '2026-12-31T05:45:00.000Z',
    cpuUntil,
    activationTimestamp: workflowCpuStart,
    stepsPerInstance: 2
  });
  assert.throws(() => readWorkflowStepCpu(events, {
    workflowCpuStart,
    cpuUntil,
    activationTimestamp: Date.parse(workflowCpuStart),
    expectedCronSlots
  }), /missing the successful Workflow event for natural instance rusty-online-20261231051500000/u);
});

test('a verified deferral cannot overlap a Workflow event or an unobserved Cron slot', () => {
  const workflowCpuStart = '2026-12-31T05:00:00.000Z';
  const activationTimestamp = Date.parse('2026-12-31T05:15:00.000Z');
  const cpuUntil = '2026-12-31T06:00:00.000Z';
  const expectedCronSlots = new Set([
    Math.floor(Date.parse('2026-12-31T05:15:00.000Z') / 60_000),
    Math.floor(Date.parse('2026-12-31T05:45:00.000Z') / 60_000)
  ]);
  const deferredId = 'rusty-online-20261231051500000';
  const preActivationEvent = {
    workflowName: 'rusty-research-workflow',
    instanceId: 'rusty-online-20261231044500000',
    datetime: '2026-12-31T05:05:01.000Z',
    eventType: 'WORKFLOW_SUCCESS',
    sampleInterval: 1
  };
  const deferredWorkflowEvent = {
    ...preActivationEvent,
    instanceId: deferredId,
    datetime: '2026-12-31T05:15:01.000Z'
  };
  assert.throws(() => readWorkflowStepCpu([preActivationEvent, deferredWorkflowEvent], {
    workflowCpuStart,
    cpuUntil,
    activationTimestamp,
    expectedCronSlots,
    verifiedPreWorkflowDeferredInstanceIds: [deferredId]
  }), /unexpectedly contains pre-Workflow-deferred instance/u);
  assert.throws(() => readWorkflowStepCpu([preActivationEvent], {
    workflowCpuStart,
    cpuUntil,
    activationTimestamp,
    expectedCronSlots,
    verifiedPreWorkflowDeferredInstanceIds: ['rusty-online-20261231061500000']
  }), /does not match an expected natural Cron slot/u);
});

test('when every post-activation slot is an exact deferral, CPU stays unavailable rather than passing', () => {
  const deferredId = 'rusty-online-20261231051500000';
  const workflowCpuStart = '2026-12-31T05:00:00.000Z';
  const activationTimestamp = Date.parse('2026-12-31T05:15:00.000Z');
  const cpuUntil = '2026-12-31T05:30:00.000Z';
  const preActivationEvent = {
    workflowName: 'rusty-research-workflow',
    instanceId: 'rusty-online-20261231044500000',
    datetime: '2026-12-31T05:05:01.000Z',
    eventType: 'WORKFLOW_SUCCESS',
    sampleInterval: 1
  };
  const result = readWorkflowStepCpu([preActivationEvent], {
    workflowCpuStart,
    cpuUntil,
    activationTimestamp,
    expectedCronSlots: new Set([Math.floor(activationTimestamp / 60_000)]),
    verifiedPreWorkflowDeferredInstanceIds: [deferredId]
  });
  assert.equal(result.instanceCount, 0);
  assert.equal(result.preWorkflowDeferredInstanceCount, 1);
  assert.equal(result.perStepCpuTargetMet, null);
  assert.equal(result.workflowCpuEvidenceUnavailableDueToVerifiedDeferrals, true);
  assert.equal(result.perStepCpuEvidenceStatus,
    'unavailable-all-natural-instances-exact-verified-nonstarts-or-failures');
});

test('accepts complete Workflow per-step CPU evidence below the 10 ms ceiling', () => {
  const workflowCpuStart = '2026-12-21T20:30:00.000Z';
  const cpuUntil = '2026-12-22T02:30:00.000Z';
  const workflowStepEvents = buildWorkflowStepEvents({
    workflowCpuStart,
    cpuUntil,
    activationTimestamp: '2026-12-20T02:30:00.000Z',
    stepCpuMs: 9
  });
  const result = evaluate({
    workflowCpuStart,
    cpuUntil,
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuStart,
      cpuUntil,
      workflowCpuRequestsPerGroup: 45,
      workflowCpuEventType: 'worker_rpc',
      workflowStepEvents
    })
  });
  assert.equal(result.workflowStepCpuP95Ms, 9);
  assert.equal(result.workflowStepCpuMaxMs, 9);
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('raw STEP_SUCCESS counts are interval-local; WORKFLOW_SUCCESS is not an instance total', () => {
  const events = buildWorkflowStepEvents({
    workflowCpuStart: '2026-12-22T02:15:00.000Z',
    cpuUntil: '2026-12-22T02:30:00.000Z',
    activationTimestamp: '2026-12-22T02:15:00.000Z',
    stepsPerInstance: 12,
    includePerStepCpu: true
  });
  const stepStartEvents = events.filter(event => event.eventType === 'STEP_START');
  const stepEvents = events.filter(event => event.eventType === 'STEP_SUCCESS');
  const workflowSuccess = events.find(event => event.eventType === 'WORKFLOW_SUCCESS');
  assert.equal(stepStartEvents.length, 1);
  assert.equal(stepEvents.length, 12);
  assert.ok(stepEvents.every(event => event.stepCount === 1));
  assert.equal(stepStartEvents.reduce((total, event) => total + event.stepCount, 0), 12);
  assert.equal(stepEvents.reduce((total, event) => total + event.stepCount, 0), 12);
  assert.equal(workflowSuccess.stepCount, 1,
    'the success row reports only the final timestamp interval');
});

test('sums STEP_START and STEP_SUCCESS counts across multiple analytics intervals', () => {
  const workflowCpuStart = '2026-12-22T02:15:00.000Z';
  const cpuUntil = '2026-12-22T02:45:00.000Z';
  const secondInterval = '2026-12-22T02:30:02.000Z';
  const events = buildWorkflowStepEvents({
    workflowCpuStart,
    cpuUntil,
    activationTimestamp: workflowCpuStart,
    stepsPerInstance: 46
  });
  const stepStart = events.find(event => event.eventType === 'STEP_START');
  stepStart.stepCount = 41;
  const secondStepStart = {
    ...stepStart,
    datetime: secondInterval,
    stepCount: 5
  };
  events.push(secondStepStart);

  const stepSuccesses = events.filter(event => event.eventType === 'STEP_SUCCESS');
  for (const [index, event] of stepSuccesses.entries()) {
    event.datetime = index < 41
      ? new Date(Date.parse('2026-12-22T02:15:03.000Z') + index * 1000).toISOString()
      : new Date(Date.parse('2026-12-22T02:30:03.000Z') + (index - 41) * 1000).toISOString();
  }
  const workflowSuccess = events.find(event => event.eventType === 'WORKFLOW_SUCCESS');
  workflowSuccess.datetime = '2026-12-22T02:30:09.000Z';
  workflowSuccess.stepCount = 5;

  const evaluateEvents = workflowStepEvents => evaluate({
    until: '2026-12-22T02:55:00.000Z',
    cpuStart: '2026-12-20T02:45:00.000Z',
    cpuUntil,
    workflowCpuStart,
    workflowResponse: activeRustyWorkflow({ created_on: workflowCpuStart }),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      cpuStart: '2026-12-20T02:45:00.000Z',
      cpuUntil,
      workflowCpuStart,
      workflowCpuSamples: [{ p95: 1_000, p999: 1_000 }],
      workflowCpuRequestsPerGroup: 1,
      workflowCpuEventType: 'worker_rpc',
      workflowStepEvents
    })
  });

  const result = evaluateEvents(events);
  assert.equal(result.workflowStepCountTotal, 46);
  assert.equal(result.workflowStepCpuSampleCount, 46);
  assert.equal(result.workflowStepCpuP95Ms, 1);
  assert.equal(result.workflowStepCpuMaxMs, 1);
  assert.equal(result.workflowStepCpuTargetMet, true);
  assert.equal(workflowSuccess.stepCount, 5,
    'the final interval contains five steps, while the instance contains 46');

  const finalIntervalOnly = events.filter(event =>
    event.eventType !== 'STEP_SUCCESS' ||
    Date.parse(event.datetime) >= Date.parse(secondInterval)
  );
  const partial = evaluateEvents(finalIntervalOnly);
  assert.equal(partial.workflowStepCpuEvidenceStatus, 'partial-or-sampled-step-cpu-evidence');
  assert.equal(partial.workflowStepCpuTargetMet, null,
    'five final-interval samples must not be mistaken for the 46-step instance total');
});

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
  workflowCpuErrors = 0,
  stepCpuMs = 1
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
    activationTimestamp: workflowCpuStart,
    // Active Workflow fixtures need exact, unsampled STEP_SUCCESS rows by
    // default. Tests for absent/partial/sampled evidence pass explicit events.
    includePerStepCpu: workflowCpuRequestsPerGroup === 45 && workflowCpuEventType === 'worker_rpc',
    stepCpuMs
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

function erroredWorkflowInstancesResponse(instances = []) {
  return {
    success: true,
    result: instances.map(instance => ({
      trigger_source: 'binding',
      ...instance
    })),
    result_info: { count: instances.length, total_count: instances.length, per_page: 100, cursor: null }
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

const knownHistoricalErroredInstanceId = 'rusty-online-20261223061500000';

function historicalErroredInstance(overrides = {}) {
  return {
    id: knownHistoricalErroredInstanceId,
    created_on: '2026-12-23T06:15:48.522Z',
    status: 'errored',
    trigger_source: 'binding',
    ...overrides
  };
}

function historicalErroredWorkflowDetails(overrides = {}) {
  return {
    result: {
      params: {
        heartbeatId: knownHistoricalErroredInstanceId,
        scheduledAt: '2026-12-23T06:15:00.000Z',
        workProfile: 'a'
      },
      trigger: { source: 'binding' },
      versionId: 'f4995221-5d16-4885-899d-3ade5a728e14',
      start: '2026-12-23T06:15:49.146Z',
      end: '2026-12-23T06:16:11.529Z',
      success: false,
      status: 'errored',
      step_count: 35,
      error: {
        name: 'TypeError',
        message: 'notification reply acknowledgement must follow completed post processing'
      },
      ...overrides
    }
  };
}

const knownPreparedActionErroredInstanceId = 'rusty-online-20261223131500000';

function preparedActionErroredInstance(overrides = {}) {
  return {
    id: knownPreparedActionErroredInstanceId,
    created_on: '2026-12-23T13:15:48.436Z',
    status: 'errored',
    trigger_source: 'binding',
    ...overrides
  };
}

function preparedActionErroredWorkflowDetails(overrides = {}) {
  return {
    result: {
      params: {
        heartbeatId: knownPreparedActionErroredInstanceId,
        scheduledAt: '2026-12-23T13:15:00.000Z',
        workProfile: 'a'
      },
      trigger: { source: 'binding' },
      versionId: 'f4995221-5d16-4885-899d-3ade5a728e14',
      start: '2026-12-23T13:15:48.436Z',
      end: '2026-12-23T13:16:19.281Z',
      success: false,
      status: 'errored',
      step_count: 21,
      error: {
        name: 'TypeError',
        message: 'prepared public action did not preserve its exact job, intent and reservation'
      },
      ...overrides
    }
  };
}

const knownProfileB0645ErroredInstanceId = 'rusty-online-20261224064500000';

function profileB0645ErroredInstance(overrides = {}) {
  return {
    id: knownProfileB0645ErroredInstanceId,
    created_on: '2026-12-24T06:45:48.917Z',
    status: 'errored',
    trigger_source: 'binding',
    ...overrides
  };
}

function profileB0645ErroredWorkflowDetails(overrides = {}) {
  return {
    result: {
      params: {
        heartbeatId: knownProfileB0645ErroredInstanceId,
        scheduledAt: '2026-12-24T06:45:00.000Z',
        workProfile: 'b'
      },
      trigger: { source: 'binding' },
      versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
      start: '2026-12-24T06:45:49.006Z',
      end: '2026-12-24T06:46:43.066Z',
      success: false,
      status: 'errored',
      step_count: 19,
      error: {
        name: 'Error',
        message: 'Profile B attempted work outside GET-only community-action recovery'
      },
      ...overrides
    }
  };
}

const knownProfileB0845ErroredInstanceId = 'rusty-online-20261224084500000';

function profileB0845ErroredInstance(overrides = {}) {
  return {
    id: knownProfileB0845ErroredInstanceId,
    created_on: '2026-12-24T08:45:48.182Z',
    status: 'errored',
    trigger_source: 'binding',
    ...overrides
  };
}

function profileB0845ErroredWorkflowDetails(overrides = {}) {
  return {
    result: {
      params: {
        heartbeatId: knownProfileB0845ErroredInstanceId,
        scheduledAt: '2026-12-24T08:45:00.000Z',
        workProfile: 'b'
      },
      trigger: { source: 'binding' },
      versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
      start: '2026-12-24T08:45:48.270Z',
      end: '2026-12-24T08:46:55.497Z',
      success: false,
      status: 'errored',
      step_count: 26,
      error: {
        name: 'Error',
        message: 'Profile B attempted work outside GET-only community-action recovery'
      },
      ...overrides
    }
  };
}

const knownReservationRecovery1345ErroredInstanceId = 'rusty-online-20261224134500000';

function reservationRecovery1345ErroredInstance(overrides = {}) {
  return {
    id: knownReservationRecovery1345ErroredInstanceId,
    created_on: '2026-12-24T13:45:49.373Z',
    status: 'errored',
    trigger_source: 'binding',
    ...overrides
  };
}

function reservationRecovery1345ErroredWorkflowDetails(overrides = {}) {
  return {
    result: {
      params: {
        heartbeatId: knownReservationRecovery1345ErroredInstanceId,
        scheduledAt: '2026-12-24T13:45:00.000Z',
        workProfile: 'b'
      },
      trigger: { source: 'binding' },
      versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
      start: '2026-12-24T13:45:49.373Z',
      end: '2026-12-24T13:46:23.321Z',
      success: false,
      status: 'errored',
      step_count: 20,
      error: { name: 'Error', message: 'reservation is not pending' },
      steps: [{
        name: 'rusty-online-20261224134500000:18:public-readback:public-readback:759faffd-1',
        success: false,
        attempts: [{
          success: false,
          error: { name: 'Error', message: 'reservation is not pending' }
        }]
      }],
      ...overrides
    }
  };
}

const knownReservationRecoveryErroredInstanceId = 'rusty-online-20261224224500000';

function reservationRecoveryErroredInstance(overrides = {}) {
  return {
    id: knownReservationRecoveryErroredInstanceId,
    created_on: '2026-12-24T22:45:49.960Z',
    status: 'errored',
    trigger_source: 'binding',
    ...overrides
  };
}

function reservationRecoveryErroredWorkflowDetails(overrides = {}) {
  return {
    result: {
      params: {
        heartbeatId: knownReservationRecoveryErroredInstanceId,
        scheduledAt: '2026-12-24T22:45:00.000Z',
        workProfile: 'b'
      },
      trigger: { source: 'binding' },
      versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
      start: '2026-12-24T22:45:49.960Z',
      end: '2026-12-24T22:46:26.330Z',
      success: false,
      status: 'errored',
      step_count: 20,
      error: { name: 'Error', message: 'reservation is not pending' },
      steps: [{
        name: 'rusty-online-20261224224500000:18:public-readback:public-readback:fd8d4615-1',
        success: false,
        attempts: [{
          success: false,
          error: { name: 'Error', message: 'reservation is not pending' }
        }]
      }],
      ...overrides
    }
  };
}

const knownCompletedKeyLimitErroredInstanceId = 'rusty-online-20261224004500000';

function completedKeyLimitErroredInstance(overrides = {}) {
  return {
    id: knownCompletedKeyLimitErroredInstanceId,
    created_on: '2026-12-24T00:45:48.547Z',
    status: 'errored',
    trigger_source: 'binding',
    ...overrides
  };
}

function completedKeyLimitErroredWorkflowDetails(overrides = {}) {
  return {
    result: {
      params: {
        heartbeatId: knownCompletedKeyLimitErroredInstanceId,
        scheduledAt: '2026-12-24T00:45:00.000Z',
        workProfile: 'b'
      },
      trigger: { source: 'binding' },
      versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
      start: '2026-12-24T00:45:48.547Z',
      end: '2026-12-24T00:46:29.309Z',
      success: false,
      status: 'errored',
      step_count: 48,
      error: {
        name: 'TypeError',
        message: 'completed conversation work-unit keys must be an array of at most 45 entries'
      },
      ...overrides
    }
  };
}


const publicActionContinuationErroredFixtures = Object.freeze([
  Object.freeze({ id: 'rusty-online-20261225021500000', createdOn: '2026-12-25T02:15:48.869Z', scheduledAt: '2026-12-25T02:15:00.000Z', startedAt: '2026-12-25T02:15:48.967Z', endedAt: '2026-12-25T02:17:17.019Z', stepCount: 31 }),
  Object.freeze({ id: 'rusty-online-20261225031500000', createdOn: '2026-12-25T03:15:48.970Z', scheduledAt: '2026-12-25T03:15:00.000Z', startedAt: '2026-12-25T03:15:49.073Z', endedAt: '2026-12-25T03:17:05.997Z', stepCount: 31 }),
  Object.freeze({ id: 'rusty-online-20261225041500000', createdOn: '2026-12-25T04:15:48.439Z', scheduledAt: '2026-12-25T04:15:00.000Z', startedAt: '2026-12-25T04:15:48.511Z', endedAt: '2026-12-25T04:17:15.686Z', stepCount: 30 }),
  Object.freeze({ id: 'rusty-online-20261225051500000', createdOn: '2026-12-25T05:15:49.095Z', scheduledAt: '2026-12-25T05:15:00.000Z', startedAt: '2026-12-25T05:15:49.226Z', endedAt: '2026-12-25T05:16:21.160Z', stepCount: 22 }),
  Object.freeze({ id: 'rusty-online-20261225061500000', createdOn: '2026-12-25T06:15:48.355Z', scheduledAt: '2026-12-25T06:15:00.000Z', startedAt: '2026-12-25T06:15:48.431Z', endedAt: '2026-12-25T06:17:22.043Z', stepCount: 30 }),
  Object.freeze({ id: 'rusty-online-20261225071500000', createdOn: '2026-12-25T07:15:48.459Z', scheduledAt: '2026-12-25T07:15:00.000Z', startedAt: '2026-12-25T07:15:48.497Z', endedAt: '2026-12-25T07:16:38.751Z', stepCount: 30 })
]);


const readbackRecoveryErroredFixtures = Object.freeze([
  Object.freeze({
    id: 'rusty-online-20261228151500000',
    createdOn: '2026-12-28T15:15:48.386Z',
    scheduledAt: '2026-12-28T15:15:00.000Z',
    startedAt: '2026-12-28T15:15:48.433Z',
    endedAt: '2026-12-28T15:17:03.941Z',
    stepCount: 37
  }),
  Object.freeze({
    id: 'rusty-online-20261228181500000',
    createdOn: '2026-12-28T18:15:48.246Z',
    scheduledAt: '2026-12-28T18:15:00.000Z',
    startedAt: '2026-12-28T18:15:48.309Z',
    endedAt: '2026-12-28T18:17:27.807Z',
    stepCount: 40
  }),
  Object.freeze({
    id: 'rusty-online-20261228191500000',
    createdOn: '2026-12-28T19:15:48.866Z',
    scheduledAt: '2026-12-28T19:15:00.000Z',
    startedAt: '2026-12-28T19:15:48.934Z',
    endedAt: '2026-12-28T19:17:40.047Z',
    stepCount: 37
  }),
  Object.freeze({
    id: 'rusty-online-20261228211500000',
    createdOn: '2026-12-28T21:15:49.325Z',
    scheduledAt: '2026-12-28T21:15:00.000Z',
    startedAt: '2026-12-28T21:15:49.417Z',
    endedAt: '2026-12-28T21:18:19.700Z',
    stepCount: 37
  }),
  Object.freeze({
    id: 'rusty-online-20261229011500000',
    createdOn: '2026-12-29T01:15:49.237Z',
    scheduledAt: '2026-12-29T01:15:00.000Z',
    startedAt: '2026-12-29T01:15:49.706Z',
    endedAt: '2026-12-29T01:17:18.897Z',
    stepCount: 33,
    versionId: 'b8df2768-33d3-4208-ae8b-3579f28cc53b',
    workProfile: 'a'
  })
]);


const readbackRecoveryPostReleaseErroredFixtures = Object.freeze([
  Object.freeze({
    id: 'rusty-online-20261230164500000',
    createdOn: '2026-12-30T16:45:48.496Z',
    scheduledAt: '2026-12-30T16:45:00.000Z',
    startedAt: '2026-12-30T16:45:48.638Z',
    endedAt: '2026-12-30T16:47:29.360Z',
    stepCount: 33,
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    workProfile: 'b'
  }),
  Object.freeze({
    id: 'rusty-online-20261230184500000',
    createdOn: '2026-12-30T18:45:49.782Z',
    scheduledAt: '2026-12-30T18:45:00.000Z',
    startedAt: '2026-12-30T18:45:49.925Z',
    endedAt: '2026-12-30T18:46:37.714Z',
    stepCount: 20,
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    workProfile: 'b'
  }),
  Object.freeze({
    id: 'rusty-online-20261230214500000',
    createdOn: '2026-12-30T21:45:49.249Z',
    scheduledAt: '2026-12-30T21:45:00.000Z',
    startedAt: '2026-12-30T21:45:49.363Z',
    endedAt: '2026-12-30T21:47:53.998Z',
    stepCount: 34,
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    workProfile: 'b'
  }),
  Object.freeze({
    id: 'rusty-online-20261231014500000',
    createdOn: '2026-12-31T01:45:48.300Z',
    scheduledAt: '2026-12-31T01:45:00.000Z',
    startedAt: '2026-12-31T01:45:48.389Z',
    endedAt: '2026-12-31T01:47:51.287Z',
    stepCount: 35,
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    workProfile: 'b'
  }),
  Object.freeze({
    id: 'rusty-online-20261231041500000',
    createdOn: '2026-12-31T04:15:48.257Z',
    scheduledAt: '2026-12-31T04:15:00.000Z',
    startedAt: '2026-12-31T04:15:48.333Z',
    endedAt: '2026-12-31T04:17:20.588Z',
    stepCount: 37,
    versionId: '48986623-1e17-47c2-87a5-c4cc902e58e3',
    workProfile: 'a'
  })
]);

function readbackRecoveryErroredInstance(expected) {
  return {
    id: expected.id,
    created_on: expected.createdOn,
    status: 'errored',
    trigger_source: 'binding'
  };
}

function readbackRecoveryErroredWorkflowDetails(expected, overrides = {}) {
  return {
    result: {
      params: {
        heartbeatId: expected.id,
        scheduledAt: expected.scheduledAt,
        workProfile: expected.workProfile ?? 'a'
      },
      trigger: { source: 'binding' },
      versionId: expected.versionId ?? 'fc029f29-e44c-497c-9581-9b57ac5cab26',
      start: expected.startedAt,
      end: expected.endedAt,
      success: false,
      status: 'errored',
      step_count: expected.stepCount,
      error: {
        name: 'RangeError',
        message: 'Workflow request-budget lane is exhausted: readback-recovery'
      },
      steps: [],
      ...overrides
    }
  };
}

function publicActionContinuationErroredInstance(expected) {
  return {
    id: expected.id,
    created_on: expected.createdOn,
    status: 'errored',
    trigger_source: 'binding'
  };
}

function publicActionContinuationErroredWorkflowDetails(expected) {
  return {
    result: {
      params: {
        heartbeatId: expected.id,
        scheduledAt: expected.scheduledAt,
        workProfile: 'a'
      },
      trigger: { source: 'binding' },
      versionId: '55bae53e-bcea-48b6-859a-790b6ac79181',
      start: expected.startedAt,
      end: expected.endedAt,
      success: false,
      status: 'errored',
      step_count: expected.stepCount,
      error: {
        name: 'TypeError',
        message: 'active Workflow work unit is already marked complete'
      }
    }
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
  return evaluateCloudflareFreeReserve({
    graphqlResponse: graphResponse,
    workflowResponse: workflowResponseValue,
    workflowInstancesResponse: null,
    workerSettingsResponse: workerSettingsResponse(),
    since,
    until,
    cpuStart: '2026-12-20T02:30:00.000Z',
    cpuUntil,
    workflowCpuStart,
    workflowActivatedOn: Object.prototype.hasOwnProperty.call(overrides, 'workflowActivatedOn')
      ? overrides.workflowActivatedOn
      : workflowActive
        ? workflowResponseValue.result.find(workflow => workflow?.name === 'rusty-research-workflow')?.created_on
        : null,
    ...overrides
  });
}



test('allows predeployment Free-reserve checks before a Workflow exists and step CPU telemetry is available', () => {
  const noSamples = graphqlResponse({ workflowStepEvents: [] });
  const result = evaluate({ graphqlResponse: noSamples });
  assert.equal(result.scheduledCpuBaselineOnly, true);
  assert.equal(result.workflowStepCpuTargetMet, null);
  assert.equal(result.workflowStepCpuSampleCount, 0);
  assert.equal(result.workflowStepCpuP95Ms, null);
});

test('a registered but unactivated Workflow resource does not trigger post-activation CPU acceptance', () => {
  const result = evaluate({
    workflowActivatedOn: null,
    workflowResponse: activeRustyWorkflow({ created_on: '2026-12-22T02:15:00.000Z' }),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowStepEvents: buildWorkflowStepEvents({ sampleInterval: 2 })
    })
  });
  assert.equal(result.expectedWorkflowPresent, true);
  assert.equal(result.scheduledCpuBaselineOnly, true);
  assert.equal(result.scheduledCpuActivationTime, null);
  assert.equal(result.workflowStepCpuTargetMet, null);
  assert.equal(result.workflowStepCpuEvidenceStatus, 'not-activated');
});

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
  assert.equal(result.protectedCronCpuP95TargetMs, 10);
  assert.equal(result.accountWideWorkflowInstancesToday, 0);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 0);
  assert.equal(result.remainingHeartbeatsToday, 43);
  assert.equal(result.plannedRemainingStepsToday, 2_107);
  assert.equal(result.projectedWorkflowStepsToday, 2_107);
  assert.equal(result.projectedWorkflowStepHeadroom, 293);
  assert.equal(result.activeWorkflowCount, 0);
  assert.equal(result.plannedStepsPerDay, 2_352);
  assert.equal(result.workflowStepHeadroomPerDay, 648);
  assert.equal(result.workflowWorkingHeadroomPerDay, 48);
  assert.equal(result.plannedSubrequestsPerInstance, 49);
  assert.equal(result.plannedTelemetrySubrequestsPerInstance, 1);
  assert.equal(result.totalPlannedSubrequestsPerInstance, 50);
  assert.equal(result.subrequestHeadroomPerInstance, 0);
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
  assert.equal(result.workflowStepCpuTargetMet, null);
});

test('separates pre-activation Cron baseline from post-activation launcher CPU acceptance', () => {
  const cpuSamples = [
    ...Array.from({ length: 91 }, () => 650_000),
    ...Array.from({ length: 5 }, () => 1_000)
  ];
  const result = evaluate({
    workflowActivatedOn: '2026-12-22T00:15:00.000Z',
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

test('keeps current-version CPU evidence pending and non-blocking before the first natural post-deployment slot', () => {
  const result = evaluate({
    workflowActivatedOn: '2026-12-22T02:30:00.000Z',
    workflowResponse: activeRustyWorkflow({ created_on: '2026-12-22T02:30:00.000Z' }),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 45,
      workflowCpuEventType: 'worker_rpc'
    })
  });

  // The full 48-hour historical baseline remains mandatory and complete.
  assert.equal(result.scheduledCpuSampleCount, 96);
  assert.equal(result.scheduledCpuBaselineSampleCount, 96);
  assert.equal(result.scheduledCpuPostActivationSampleCount, 0);

  // No current-version CPU result is fabricated: pending is not a CPU PASS.
  assert.equal(result.scheduledCpuEvidenceStatus, 'pending-no-natural-slots-since-active-deployment');
  assert.equal(result.scheduledCpuTargetMet, null);
  assert.equal(result.scheduledCpuMedianMs, null);
  assert.equal(result.scheduledCpuP95Ms, null);
  assert.equal(result.scheduledCpuMaxMs, null);
  assert.equal(result.workflowStepCpuEvidenceStatus, 'pending-no-natural-slots-since-active-deployment');
  assert.equal(result.workflowStepCpuTargetMet, null);
  assert.equal(result.workflowStepCpuSampleCount, 0);
  assert.equal(result.workflowStepCountTotal, null);
});

test('pending post-deployment CPU evidence does not bypass the full 96-of-96 historical Cron requirement', () => {
  assert.throws(() => evaluate({
    workflowActivatedOn: '2026-12-22T02:30:00.000Z',
    workflowResponse: activeRustyWorkflow({ created_on: '2026-12-22T02:30:00.000Z' }),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      cpuSamples: Array.from({ length: 95 }, () => 1_000),
      workflowCpuRequestsPerGroup: 45,
      workflowCpuEventType: 'worker_rpc'
    })
  }), /returned 95 of 96 expected natural Cron invocations/);
});

test('still rejects unexpected Workflow events after activation when no natural Cron slot is expected', () => {
  assert.throws(() => readWorkflowStepCpu([{
    workflowName: 'rusty-research-workflow',
    instanceId: 'unexpected-instance',
    datetime: '2026-12-22T02:20:00.000Z',
    eventType: 'WORKFLOW_START',
    sampleInterval: 1
  }], {
    workflowCpuStart: '2026-12-21T20:30:00.000Z',
    cpuUntil: '2026-12-22T02:30:00.000Z',
    activationTimestamp: Date.parse('2026-12-22T02:16:00.000Z'),
    expectedCronSlots: new Set()
  }), /does not belong to an expected natural Rusty heartbeat instance/);
});

test('fails closed when an active Workflow omits its creation timestamp', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow({ created_on: undefined }),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /no valid creation timestamp/);
});

test('observe-only release preflight records over-target Cron and per-step CPU without blocking repair-forward deployment', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      cpuSamples: Array.from({ length: 96 }, () => 650_000),
      workflowCpuRequestsPerGroup: 45,
      workflowCpuEventType: 'worker_rpc',
      stepCpuMs: 10
    }),
    enforceCpuAcceptance: false
  });

  assert.equal(result.scheduledCpuEvidenceStatus, 'measured');
  assert.equal(result.scheduledCpuP95Ms, 650);
  assert.equal(result.scheduledCpuMaxMs, 650);
  assert.equal(result.scheduledCpuTargetMet, false);
  assert.equal(result.workflowStepCpuEvidenceStatus, 'complete-unsampled-step-success');
  assert.equal(result.workflowStepCpuP95Ms, 10);
  assert.equal(result.workflowStepCpuMaxMs, 10);
  assert.equal(result.workflowStepCpuTargetMet, false);
});

test('accepts an active Workflow when scheduled launcher CPU p95 and max remain below the 10 ms ceiling', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      cpuSamples: Array.from({ length: 96 }, () => 9_000),
      workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc'
    })
  });
  assert.equal(result.scheduledCpuP95Ms, 9);
  assert.equal(result.scheduledCpuMaxMs, 9);
  assert.equal(result.scheduledCpuTargetMet, true);
});

test('accepts the 9.780 ms natural Cron reading under the below-10-ms threshold', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      cpuSamples: Array.from({ length: 96 }, () => 9_780),
      workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc'
    })
  });
  assert.equal(result.scheduledCpuP95Ms, 9.78);
  assert.equal(result.scheduledCpuMaxMs, 9.78);
  assert.equal(result.scheduledCpuTargetMet, true);
  assert.equal(result.scheduledCpuEvidenceStatus, 'measured');
});

test('fails closed when an active Workflow launcher CPU sample reaches the 10 ms acceptance ceiling', () => {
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
  assert.equal(result.workflowStepCpuTargetMet, null);
  assert.equal(result.workerInvocationCpuP95Ms, 650);
  assert.equal(result.workerInvocationCpuP999MaxMs, 650);
});

test('Workflow success totals without per-step CPU rows remain NOT AVAILABLE', () => {
  const workflowLevelEvents = buildWorkflowStepEvents({
    workflowCpuStart: '2026-12-21T20:30:00.000Z',
    cpuUntil: '2026-12-22T02:30:00.000Z',
    activationTimestamp: '2026-12-20T02:30:00.000Z'
  }).filter(event => event.eventType === 'WORKFLOW_SUCCESS');
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 1,
      workflowStepEvents: workflowLevelEvents
    })
  });
  assert.equal(result.workflowStepCpuEvidenceStatus, 'not-exposed-by-cloudflare-workflows-analytics');
  assert.equal(result.workflowStepCpuTargetMet, null);
});

test('Workflow-level CPU without per-step rows remains NOT AVAILABLE', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 1,
      workflowStepEvents: buildWorkflowStepEvents({
        workflowCpuStart: '2026-12-21T20:30:00.000Z',
        cpuUntil: '2026-12-22T02:30:00.000Z',
        activationTimestamp: '2026-12-20T02:30:00.000Z',
        includePerStepCpu: false,
        includeStepStart: false
      })
    })
  });
  assert.equal(result.workflowStepCpuEvidenceStatus, 'not-exposed-by-cloudflare-workflows-analytics');
  assert.equal(result.workflowStepCpuTargetMet, null);
});

test('measures Workflow CPU against only the natural slots since activation', () => {
  const cpuUntil = '2026-12-22T02:30:00.000Z';
  const workflowCpuStart = '2026-12-22T02:15:00.000Z';
  const result = evaluate({
    cpuUntil,
    workflowCpuStart,
    workflowResponse: activeRustyWorkflow({ created_on: workflowCpuStart }),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(0, workflowCpuStart)
    ]),
    graphqlResponse: graphqlResponse({
      cpuUntil,
      workflowCpuStart,
      workflowCpuSamples: [{ p95: 1_000, p999: 1_000 }],
      workflowCpuRequestsPerGroup: 1,
      workflowCpuEventType: 'worker_rpc',
      workflowStepEvents: buildWorkflowStepEvents({
        workflowCpuStart, cpuUntil, activationTimestamp: workflowCpuStart
      })
    })
  });

  assert.equal(result.workerInvocationCpuWorkflowRequestCount, 1);
  assert.equal(result.scheduledCpuTargetMet, true);
  assert.equal(result.scheduledCpuEvidenceStatus, 'measured');
  assert.equal(result.scheduledCpuPostActivationSampleCount, 1);
  assert.equal(result.workflowCpuAggregateSampleCount, 1);
  assert.equal(result.workflowCpuInstanceCount, 1);
  assert.equal(result.workflowCpuAggregateTotalMs, 45);
  assert.equal(result.workflowStepCountTotal, 46);
  assert.equal(result.workflowCpuAverageMsPerStep, 45 / 46);
  assert.equal(result.workflowStepCpuSampleCount, 46);
  assert.equal(result.workflowStepCpuP95Ms, 1);
  assert.equal(result.workflowStepCpuMaxMs, 1);
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('matches the actual completed step count rather than assuming every heartbeat uses all 45 steps', () => {
  const events = buildWorkflowStepEvents({
    workflowCpuStart: '2026-12-21T20:30:00.000Z',
    cpuUntil: '2026-12-22T02:30:00.000Z',
    activationTimestamp: '2026-12-20T02:30:00.000Z',
    stepsPerInstance: 12,
    cpuMs: 12
  });
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({ workflowStepEvents: events })
  });
  assert.equal(result.workflowCpuAggregateSampleCount, 12);
  assert.equal(result.workflowCpuInstanceCount, 12);
  assert.equal(result.workflowStepCountTotal, 12 * 12);
  assert.equal(result.workflowCpuAverageMsPerStep, 1);
  assert.equal(result.workflowStepCpuSampleCount, 12 * 12);
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('aggregated STEP_SUCCESS intervals remain NOT AVAILABLE rather than rolling back', () => {
  const events = buildWorkflowStepEvents({
    workflowCpuStart: '2026-12-21T20:30:00.000Z',
    cpuUntil: '2026-12-22T02:30:00.000Z',
    activationTimestamp: '2026-12-20T02:30:00.000Z',
    stepsPerInstance: 12
  });
  const stepEvents = events.filter(event => event.eventType === 'STEP_SUCCESS');
  const sharedInterval = stepEvents[0].datetime;
  stepEvents[0].stepCount = 2;
  stepEvents[1].datetime = sharedInterval;
  stepEvents[1].stepCount = 2;
  const success = events.find(event => event.eventType === 'WORKFLOW_SUCCESS');
  success.datetime = sharedInterval;
  success.stepCount = 2;

  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({ workflowStepEvents: events })
  });
  assert.equal(result.workflowStepCpuEvidenceStatus, 'partial-or-sampled-step-cpu-evidence');
  assert.equal(result.workflowStepCpuTargetMet, null);
});

test('partial STEP_SUCCESS rows remain NOT AVAILABLE and never produce a CPU PASS', () => {
  const events = buildWorkflowStepEvents({
    workflowCpuStart: '2026-12-21T20:30:00.000Z',
    cpuUntil: '2026-12-22T02:30:00.000Z',
    activationTimestamp: '2026-12-20T02:30:00.000Z',
    includePerStepCpu: true
  });
  const firstStepSample = events.find(event => event.eventType === 'STEP_SUCCESS');
  const incomplete = events.filter(event => event !== firstStepSample);
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({ workflowStepEvents: incomplete })
  });
  assert.equal(result.workflowStepCpuEvidenceStatus, 'partial-or-sampled-step-cpu-evidence');
  assert.equal(result.workflowStepCpuTargetMet, null);
});

test('sampled Workflow aggregate CPU remains diagnostic while unsampled per-step evidence is used', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowStepEvents: buildWorkflowStepEvents({
        workflowCpuStart: '2026-12-21T20:30:00.000Z',
        cpuUntil: '2026-12-22T02:30:00.000Z',
        activationTimestamp: '2026-12-20T02:30:00.000Z',
        sampleInterval: 2
      })
    })
  });
  assert.equal(result.workflowCpuAggregateExact, false);
  assert.equal(result.workflowCpuAggregateTotalMs, null);
  assert.equal(result.workflowCpuSampleIntervalMax, 2);
  assert.equal(result.workflowStepCpuSampleCount, 12 * 46);
  assert.equal(result.workflowStepCpuP95Ms, 1);
  assert.equal(result.workflowStepCpuTargetMet, true);
  assert.equal(result.workflowStepCpuEvidenceStatus, 'complete-unsampled-step-success');
});

test('fails closed when any successful Workflow step reaches the 10 ms acceptance ceiling', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowStepEvents: buildWorkflowStepEvents({
        workflowCpuStart: '2026-12-21T20:30:00.000Z',
        cpuUntil: '2026-12-22T02:30:00.000Z',
        activationTimestamp: '2026-12-20T02:30:00.000Z',
        stepCpuMs: 10,
        includePerStepCpu: true
      })
    })
  }), /Cloudflare per-step CPU p95|Cloudflare per-step CPU max/);
});

test('fails closed when Workflow step CPU analytics omit an expected natural heartbeat', () => {
  assert.throws(() => evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowStepEvents: buildWorkflowStepEvents({
        workflowCpuStart: '2026-12-21T20:30:00.000Z',
        cpuUntil: '2026-12-22T02:30:00.000Z',
        activationTimestamp: '2026-12-20T02:30:00.000Z',
        omitLastSlot: true
      })
    })
  }), /missing the successful Workflow event/);
});

test('uses promotion time rather than earlier Workflow resource creation for CPU acceptance', () => {
  const resourceCreatedOn = '2026-12-22T01:45:00.000Z';
  const promotedAt = '2026-12-22T02:15:00.000Z';
  const cpuUntil = '2026-12-22T02:30:00.000Z';
  const result = evaluate({
    workflowActivatedOn: promotedAt,
    workflowResponse: activeRustyWorkflow({ created_on: resourceCreatedOn }),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(0, promotedAt)
    ]),
    cpuUntil,
    workflowCpuStart: promotedAt,
    graphqlResponse: graphqlResponse({
      cpuUntil,
      workflowCpuStart: promotedAt,
      workflowCpuSamples: [{ p95: 1_000, p999: 1_000 }],
      workflowCpuRequestsPerGroup: 1,
      workflowCpuEventType: 'worker_rpc',
      workflowStepEvents: buildWorkflowStepEvents({
        workflowCpuStart: promotedAt, cpuUntil, activationTimestamp: promotedAt
      })
    })
  });
  assert.equal(result.scheduledCpuActivationTime, promotedAt);
  assert.equal(result.scheduledCpuBaselineSampleCount, 95);
  assert.equal(result.scheduledCpuPostActivationSampleCount, 1);
  assert.equal(result.workerInvocationCpuWorkflowRequestCount, 1);
});

test('rejects a promotion timestamp that predates Workflow resource creation', () => {
  assert.throws(() => evaluate({
    workflowActivatedOn: '2026-12-22T01:30:00.000Z',
    workflowResponse: activeRustyWorkflow({ created_on: '2026-12-22T01:45:00.000Z' }),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /must be after resource creation/);
});

test('keeps non-Workflow Worker events out of Workflow invocation CPU diagnostics', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(0)
    ]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 45,
      workflowStepEvents: buildWorkflowStepEvents({
        workflowCpuStart: '2026-12-21T20:30:00.000Z',
        cpuUntil: '2026-12-22T02:30:00.000Z',
        activationTimestamp: '2026-12-20T02:30:00.000Z'
      }),
      workflowCpuEventType: 'fetch'
    })
  });
  assert.equal(result.workerInvocationCpuWorkflowRequestCount, 0);
  assert.deepEqual(result.workerInvocationCpuEventTypes, ['fetch']);
  assert.equal(result.workflowStepCpuEvidenceStatus, 'complete-unsampled-step-success');
});

test('retains Worker invocation CPU p95 as supplementary diagnostics alongside direct per-step evidence', () => {
  const result = evaluate({
    workflowResponse: activeRustyWorkflow(),
    workflowInstancesResponse: workflowInstancesResponse([]),
    graphqlResponse: graphqlResponse({
      workflowCpuRequestsPerGroup: 45, workflowCpuEventType: 'worker_rpc',
      workflowCpuSamples: Array.from({ length: 12 }, () => ({ p95: 5_000, p999: 9_000 }))
    })
  });
  assert.equal(result.workerInvocationCpuP95Ms, 5);
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('retains Worker invocation CPU p99.9 as supplementary diagnostics alongside direct per-step evidence', () => {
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

test('reports Worker invocation errors separately without substituting them for per-step CPU evidence', () => {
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
  }), /returned 95 of 96 expected natural Cron invocations/);
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ cpuSamples: Array.from({ length: 47 }, () => 1_000) })
  }), /returned 47 of 96 expected natural Cron invocations/);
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
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 98);
  assert.equal(result.projectedWorkflowStepsToday, 2_205);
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
  assert.equal(result.plannedRemainingStepsToday, 1_127);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 1_078);
  assert.equal(result.projectedWorkflowStepsToday, 2_205);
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
      workflowActivatedOn: null,
      workflowResponse: activeRustyWorkflow(),
      workflowInstancesResponse: workflowInstancesResponse([completeInstance(1, undefined, overrides)])
    }), /not complete|not created through the scheduled Worker binding|failed, paused, terminated or otherwise unsafe/);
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
  }), /supplied without the expected Rusty Workflow resource/);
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



test('reconciles only the five exact 28–29 December readback-recovery reserve failures', () => {
  const expectedIds = readbackRecoveryErroredFixtures.map(item => item.id);
  assert.equal(new Set(expectedIds).size, 5);

  for (const fixture of readbackRecoveryErroredFixtures) {
    const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item => item.id === fixture.id);
    assert.ok(expected, 'each exact Cloudflare failure must have its own allowlist entry');
    assert.equal(expected.versionId, fixture.versionId ?? 'fc029f29-e44c-497c-9581-9b57ac5cab26');
    assert.equal(expected.workProfile, fixture.workProfile ?? 'a');
    assert.equal(expected.stepCount, fixture.stepCount);
    assert.equal(verifyHistoricalWorkflowInstance(
      readbackRecoveryErroredWorkflowDetails(fixture).result,
      expected,
      '2026-12-29T02:00:00.000Z'
    ), fixture.id);

    assert.throws(() => verifyHistoricalWorkflowInstance(
      readbackRecoveryErroredWorkflowDetails(fixture, {
        error: { name: 'RangeError', message: 'different Workflow failure' }
      }).result,
      expected,
      '2026-12-29T02:00:00.000Z'
    ), /exact approved historical incident/u);
  }

  const result = evaluate({
    since: '2026-12-28T00:00:00.000Z',
    until: '2026-12-29T23:59:59.000Z',
    workflowActivatedOn: null,
    workflowResponse: activeRustyWorkflow({
      created_on: '2026-12-20T02:30:00.000Z',
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 5,
        complete: 45, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse(
      readbackRecoveryErroredFixtures.map(readbackRecoveryErroredInstance)
    ),
    verifiedHistoricalErroredWorkflowInstanceIds: expectedIds
  });
  assert.deepEqual(result.verifiedHistoricalErroredWorkflowInstanceIds, expectedIds);
  assert.equal(result.accountWideWorkflowInstancesToday, 5);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 5 * 49,
    'historical failures still consume the full conservative step allowance');

  assert.throws(() => evaluate({
    since: '2026-12-28T00:00:00.000Z',
    until: '2026-12-29T23:59:59.000Z',
    workflowActivatedOn: null,
    workflowResponse: activeRustyWorkflow({
      created_on: '2026-12-20T02:30:00.000Z',
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 4,
        complete: 45, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse(
      readbackRecoveryErroredFixtures.map(readbackRecoveryErroredInstance)
    ),
    verifiedHistoricalErroredWorkflowInstanceIds: expectedIds.slice(1)
  }), /current-day Workflow instance is failed/u,
  'one unregistered or unverified retained error must still block release');
});


test('reconciles only the exact 07:45 Profile B readback-only permission-guard failure', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261228074500000'
  );
  assert.ok(expected, 'the exact 07:45 incident must be in the narrow historical allowlist');
  assert.equal(expected.resolvedByCommit, '0cdb27aeab8a79b2a2af3a6b507f9e51bb5a4dd7');
  const error = { name: expected.errorName, message: expected.errorMessage };
  const instance = {
    params: {
      heartbeatId: expected.id,
      scheduledAt: expected.scheduledAt,
      workProfile: expected.workProfile
    },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    start: expected.startedAt,
    end: expected.endedAt,
    status: 'errored',
    success: false,
    step_count: expected.stepCount,
    error,
    steps: [{
      name: expected.failedStepName,
      success: false,
      attempts: [{ success: false, error }]
    }]
  };
  assert.equal(
    verifyHistoricalWorkflowInstance(instance, expected, '2026-12-28T10:00:00.000Z'),
    expected.id
  );
  assert.throws(() => verifyHistoricalWorkflowInstance({
    ...instance,
    steps: [{ ...instance.steps[0], name: 'wrong-failed-step' }]
  }, expected, '2026-12-28T10:00:00.000Z'), /exact approved historical incident/u);
  assert.throws(() => verifyHistoricalWorkflowInstance({
    ...instance,
    error: { ...error, message: error.message + ' changed' }
  }, expected, '2026-12-28T10:00:00.000Z'), /exact approved historical incident/u);
});

test('reconciles only the four exact 31 December D1 initialization-step failures', () => {
  const expectedIds = [
    'rusty-online-20261231054500000',
    'rusty-online-20261231064500000',
    'rusty-online-20261231081500000',
    'rusty-online-20261231091500000'
  ];
  assert.equal(
    KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.some(item => item.id === 'rusty-online-20261231051500000'),
    false,
    'the safely held 05:15 preflight has no Workflow instance and is not an errored Workflow allowance'
  );

  for (const id of expectedIds) {
    const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item => item.id === id);
    assert.ok(expected, 'each exact Cloudflare failure has its own narrow allowlist entry');
    assert.equal(expected.versionId, 'da65d955-0d89-409b-89d5-fac30d2faa50');
    assert.equal(expected.stepCount, 4);
    assert.equal(expected.failedStepNames.length, 1);
    assert.equal(expected.failedStepNames[0], 'rusty-research:' + id + ':initialize-1');
    assert.equal(expected.errorName, 'Error');
    assert.equal(expected.failedStepErrorName, 'D1DailyGovernorError');

    const instance = {
      params: {
        heartbeatId: id,
        scheduledAt: expected.scheduledAt,
        workProfile: expected.workProfile
      },
      trigger: { source: 'binding' },
      versionId: expected.versionId,
      start: expected.startedAt,
      end: expected.endedAt,
      status: 'errored',
      success: false,
      step_count: expected.stepCount,
      error: { name: expected.errorName, message: expected.errorMessage },
      steps: [{
        name: expected.failedStepNames[0],
        success: false,
        attempts: [{
          success: false,
          error: {
            name: expected.failedStepErrorName,
            message: expected.failedStepErrorMessage
          }
        }]
      }]
    };

    assert.equal(
      verifyHistoricalWorkflowInstance(instance, expected, '2026-12-31T09:30:00.000Z'),
      id
    );

    const mismatches = [
      { ...instance, steps: [{ ...instance.steps[0], name: 'wrong-initialize-step' }] },
      { ...instance, steps: [{ ...instance.steps[0], attempts: [{ success: false, error: {
        name: 'Error', message: expected.failedStepErrorMessage
      } }] }] },
      { ...instance, steps: [{ ...instance.steps[0], attempts: [{ success: false, error: {
        name: expected.failedStepErrorName, message: expected.failedStepErrorMessage + ' changed'
      } }] }] },
      { ...instance, error: { name: 'D1DailyGovernorError', message: expected.errorMessage } },
      { ...instance, error: { name: expected.errorName, message: expected.errorMessage + ' changed' } },
      { ...instance, end: '2026-12-31T04:00:00.000Z' }
    ];
    for (const mismatch of mismatches) {
      assert.throws(
        () => verifyHistoricalWorkflowInstance(mismatch, expected, '2026-12-31T09:30:00.000Z'),
        /exact approved historical incident/u
      );
    }
  }
});

test('excludes only the exact verified 07:45 historical Workflow failure from CPU acceptance', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261228074500000'
  );
  assert.ok(expected);
  const workflowCpuStart = '2026-12-28T03:50:00.000Z';
  const cpuUntil = '2026-12-28T09:50:00.000Z';
  const cpuStart = '2026-12-26T10:00:00.000Z';
  const workflowActivatedOn = '2026-12-28T00:06:36.713Z';
  const workflowStepEvents = buildWorkflowStepEvents({
    workflowCpuStart,
    cpuUntil,
    activationTimestamp: workflowActivatedOn
  }).filter(event => event.instanceId !== expected.id);
  workflowStepEvents.push({
    datetime: expected.endedAt,
    eventType: 'WORKFLOW_FAILURE',
    instanceId: expected.id,
    sampleInterval: 1,
    workflowName: 'rusty-research-workflow'
  });
  const result = evaluate({
    since: '2026-12-28T00:00:00.000Z',
    until: '2026-12-28T10:00:00.000Z',
    cpuStart,
    cpuUntil,
    workflowCpuStart,
    workflowActivatedOn,
    workflowResponse: activeRustyWorkflow({
      created_on: '2026-12-28T00:00:00.000Z',
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 1,
        complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([{
      id: expected.id,
      created_on: expected.startedAt,
      status: 'errored',
      trigger_source: 'binding'
    }]),
    verifiedHistoricalErroredWorkflowInstanceIds: [expected.id],
    graphqlResponse: graphqlResponse({
      cpuStart,
      cpuUntil,
      workflowCpuStart,
      workflowCpuSamples: Array.from({ length: 12 }, () => ({ p95: 1_000, p999: 1_000 })),
      workflowCpuRequestsPerGroup: 45,
      workflowCpuEventType: 'worker_rpc',
      workflowStepEvents
    })
  });
  assert.equal(result.workflowStepHistoricalErroredInstanceCount, 1);
  assert.equal(result.workflowCpuInstanceCount, 11);
  assert.equal(result.workflowStepCpuSampleCount, 11 * 46);
  assert.equal(result.workflowStepCpuTargetMet, true);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 49,
    'the historical failed instance remains charged at the full conservative step ceiling');
  const unverified = workflowStepEvents.map(event => ({ ...event }));
  const failureIndex = unverified.findIndex(event => event.eventType === 'WORKFLOW_FAILURE');
  unverified[failureIndex].instanceId = 'rusty-online-20261228081500000';
  assert.throws(() => evaluate({
    since: '2026-12-28T00:00:00.000Z',
    until: '2026-12-28T10:00:00.000Z',
    cpuStart,
    cpuUntil,
    workflowCpuStart,
    workflowActivatedOn,
    workflowResponse: activeRustyWorkflow({
      created_on: '2026-12-28T00:00:00.000Z',
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 1,
        complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([{
      id: expected.id,
      created_on: expected.startedAt,
      status: 'errored',
      trigger_source: 'binding'
    }]),
    verifiedHistoricalErroredWorkflowInstanceIds: [expected.id],
    graphqlResponse: graphqlResponse({
      cpuStart,
      cpuUntil,
      workflowCpuStart,
      workflowCpuSamples: Array.from({ length: 12 }, () => ({ p95: 1_000, p999: 1_000 })),
      workflowCpuRequestsPerGroup: 45,
      workflowCpuEventType: 'worker_rpc',
      workflowStepEvents: unverified
    })
  }), /failed Workflow event WORKFLOW_FAILURE/u);
});

test('reconciles only the five exact 30–31 December v48986623 readback-recovery failures', () => {
  const expectedErrorMessage = 'Workflow request-budget lane is exhausted: readback-recovery';
  const expectedIds = readbackRecoveryPostReleaseErroredFixtures.map(item => item.id);
  assert.equal(new Set(expectedIds).size, 5);

  for (const fixture of readbackRecoveryPostReleaseErroredFixtures) {
    const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item => item.id === fixture.id);
    assert.ok(expected, 'each exact v48986623 failure must have its own historical record');
    assert.equal(expected.versionId, fixture.versionId);
    assert.equal(expected.scheduledAt, fixture.scheduledAt);
    assert.equal(expected.workProfile, fixture.workProfile);
    assert.equal(expected.startedAt, fixture.startedAt);
    assert.equal(expected.endedAt, fixture.endedAt);
    assert.equal(expected.stepCount, fixture.stepCount);
    assert.deepEqual(expected.failedStepNames, [],
      'the production detail explicitly reported no failed Workflow steps');

    const instance = readbackRecoveryErroredWorkflowDetails(fixture).result;
    assert.equal(verifyHistoricalWorkflowInstance(
      instance, expected, '2026-12-31T05:00:00.000Z'
    ), fixture.id);

    const mismatches = [
      { ...instance, params: { ...instance.params, scheduledAt: fixture.scheduledAt + 'x' } },
      { ...instance, params: { ...instance.params, workProfile: fixture.workProfile === 'a' ? 'b' : 'a' } },
      { ...instance, trigger: { source: 'manual' } },
      { ...instance, versionId: 'different-workflow-version' },
      { ...instance, start: '2026-12-31T00:00:00.000Z' },
      { ...instance, end: '2026-12-31T00:00:00.000Z' },
      { ...instance, status: 'complete' },
      { ...instance, success: true },
      { ...instance, error: { name: 'RangeError', message: expectedErrorMessage + ' changed' } },
      { ...instance, step_count: fixture.stepCount + 1 },
      { ...instance, steps: [{ name: 'unexpected-failed-step', success: false,
        attempts: [{ success: false, error: { name: 'RangeError', message: expectedErrorMessage } }] }] }
    ];
    for (const mismatch of mismatches) {
      assert.throws(() => verifyHistoricalWorkflowInstance(
        mismatch, expected, '2026-12-31T05:00:00.000Z'
      ), /exact approved historical incident/u);
    }
  }

  const currentDayFailure = readbackRecoveryPostReleaseErroredFixtures.find(item =>
    item.id === 'rusty-online-20261231041500000'
  );
  const result = evaluate({
    since: '2026-12-31T00:00:00.000Z',
    until: '2026-12-31T04:55:00.000Z',
    workflowActivatedOn: null,
    workflowResponse: activeRustyWorkflow({
      created_on: '2026-12-30T02:30:00.000Z',
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 5,
        complete: 40, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([
      readbackRecoveryErroredInstance(currentDayFailure)
    ]),
    verifiedHistoricalErroredWorkflowInstanceIds: expectedIds
  });
  assert.deepEqual(result.verifiedHistoricalErroredWorkflowInstanceIds, expectedIds);
  assert.equal(result.accountWideWorkflowInstancesToday, 1);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 49,
    'the current-day failed instance remains charged at the full 49-step reserve');

  assert.throws(() => evaluate({
    since: '2026-12-31T00:00:00.000Z',
    until: '2026-12-31T04:55:00.000Z',
    workflowActivatedOn: null,
    workflowResponse: activeRustyWorkflow({
      created_on: '2026-12-30T02:30:00.000Z',
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 5,
        complete: 40, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([
      readbackRecoveryErroredInstance(currentDayFailure)
    ]),
    verifiedHistoricalErroredWorkflowInstanceIds: expectedIds.slice(1)
  }), /active or errored instances/u,
  'an unregistered exact error must still block release');
});

test('reconciles only the exact 01:45 D1 invocation-limit failure and both failed steps', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261227014500000'
  );
  assert.ok(expected, 'the exact 01:45 incident must be in the narrow historical allowlist');
  assert.equal(expected.resolvedByCommit, '3301087f6e33e978420aa1ad979e3556ffef8459');
  const error = { name: expected.errorName, message: expected.errorMessage };
  const steps = expected.failedStepNames.map(name => ({
    name,
    success: false,
    attempts: [{ success: false, error }]
  }));
  const instance = {
    params: {
      heartbeatId: expected.id,
      scheduledAt: expected.scheduledAt,
      workProfile: expected.workProfile
    },
    trigger: { source: 'binding' },
    versionId: expected.versionId,
    start: expected.startedAt,
    end: expected.endedAt,
    status: 'errored',
    success: false,
    step_count: expected.stepCount,
    error,
    steps
  };
  const until = '2026-12-27T02:10:00.000Z';
  assert.equal(verifyHistoricalWorkflowInstance(instance, expected, until), expected.id);
  assert.throws(() => verifyHistoricalWorkflowInstance({
    ...instance,
    error: { ...error, message: error.message + ' changed' }
  }, expected, until), /exact approved historical incident/u);
  assert.throws(() => verifyHistoricalWorkflowInstance({
    ...instance,
    steps: [...steps, {
      name: 'unexpected-extra-failed-step',
      success: false,
      attempts: [{ success: false, error }]
    }]
  }, expected, until), /exact approved historical incident/u);
  assert.throws(() => verifyHistoricalWorkflowInstance({
    ...instance,
    steps: steps.map((step, index) => index === 0 ? { ...step, name: 'wrong-failed-step' } : step)
  }, expected, until), /exact approved historical incident/u);
});


test('the Free-reserve gate permits only the exact reconciled 01:45 D1-limit Workflow instance', () => {
  const expected = KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES.find(item =>
    item.id === 'rusty-online-20261227014500000'
  );
  assert.ok(expected);
  const instance = {
    id: expected.id,
    created_on: expected.startedAt,
    status: 'errored',
    trigger_source: 'binding'
  };
  const window = {
    since: '2026-12-27T00:00:00.000Z',
    until: '2026-12-27T02:35:00.000Z',
    cpuStart: '2026-12-26T02:35:00.000Z',
    cpuUntil: '2026-12-27T02:35:00.000Z',
    workflowCpuStart: '2026-12-27T00:00:00.000Z',
    workflowActivatedOn: '2026-12-27T01:50:00.000Z'
  };
  const workflowStepEvents = buildWorkflowStepEvents({
    workflowCpuStart: window.workflowCpuStart,
    cpuUntil: window.cpuUntil,
    activationTimestamp: '2026-12-20T02:30:00.000Z'
  });
  const analytics = graphqlResponse({
    cpuStart: window.cpuStart,
    cpuUntil: window.cpuUntil,
    cpuSamples: Array.from({ length: 48 }, () => 1_000),
    workflowCpuSamples: Array.from({ length: 6 }, () => ({ p95: 1_000, p999: 1_000 })),
    workflowCpuStart: window.workflowCpuStart,
    workflowCpuRequestsPerGroup: 45,
    workflowCpuEventType: 'worker_rpc',
    workflowStepEvents
  });
  const result = evaluate({
    ...window,
    graphqlResponse: analytics,
    workflowResponse: activeRustyWorkflow({
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 1,
        complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([instance]),
    workflowActivatedOn: '2026-12-27T02:00:00.000Z',
    verifiedHistoricalErroredWorkflowInstanceIds: [expected.id]
  });
  assert.deepEqual(result.verifiedHistoricalErroredWorkflowInstanceIds, [expected.id]);
  assert.throws(() => evaluate({
    ...window,
    graphqlResponse: analytics,
    workflowResponse: activeRustyWorkflow({
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 1,
        complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([instance]),
    verifiedHistoricalErroredWorkflowInstanceIds: []
  }), /active or errored instances/u);
});

test('permits only the two exact independently verified pre-release Workflow failures', () => {
  const result = evaluate({
    since: '2026-12-23T00:00:00.000Z',
    until: '2026-12-23T14:15:00.000Z',
    workflowActivatedOn: null,
    workflowResponse: activeRustyWorkflow({
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 2,
        complete: 3, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([historicalErroredInstance(), preparedActionErroredInstance()]),
    verifiedHistoricalErroredWorkflowInstanceIds: [knownHistoricalErroredInstanceId, knownPreparedActionErroredInstanceId]
  });
  assert.deepEqual(result.verifiedHistoricalErroredWorkflowInstanceIds, [knownHistoricalErroredInstanceId, knownPreparedActionErroredInstanceId]);
  assert.equal(result.accountWideWorkflowInstancesToday, 2);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 98);
});

test('still blocks unknown or additional errored Workflow instances', () => {
  const workflowWithOneError = activeRustyWorkflow({
    instances: {
      queued: 0, running: 0, paused: 0, waiting: 0, errored: 1,
      complete: 3, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
    }
  });
  const currentDay = {
    since: '2026-12-23T00:00:00.000Z',
    until: '2026-12-23T12:10:00.000Z',
    workflowActivatedOn: null,
    workflowResponse: workflowWithOneError,
    workflowInstancesResponse: workflowInstancesResponse([historicalErroredInstance()])
  };
  assert.throws(() => evaluate(currentDay), /active or errored instances/);
  assert.throws(() => evaluate({
    ...currentDay,
    verifiedHistoricalErroredWorkflowInstanceIds: ['rusty-online-20261223070000000']
  }), /unrecognised instance/);
  assert.throws(() => evaluate({
    ...currentDay,
    workflowResponse: activeRustyWorkflow({
      instances: {
        queued: 0, running: 0, paused: 0, waiting: 0, errored: 2,
        complete: 3, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    verifiedHistoricalErroredWorkflowInstanceIds: [knownHistoricalErroredInstanceId]
  }), /active or errored instances/);
  // A fully verified exact historical ID may post-date the current production
  // activation; the new candidate has not yet been promoted at preflight time.
  // Unverified or additional failures remain blocked by the exact ID inventory gate.
});


test('partitions scheduled Cron CPU history and recovers one missing slot from exact Workflow plus adaptive Cron evidence', async () => {
  const now = new Date('2026-12-27T08:50:00.000Z');
  const cpuStart = '2026-12-25T08:40:00Z';
  const midpoint = '2026-12-26T08:40:00Z';
  const cpuUntil = '2026-12-27T08:40:00Z';
  const workflowCpuStart = '2026-12-27T02:40:00Z';
  const completeAnalytics = graphqlResponse({ cpuStart, cpuUntil, workflowCpuStart });
  const fullCpuGroups = completeAnalytics.data.viewer.accounts[0].workersInvocationsScheduled;
  const partialAnalytics = structuredClone(completeAnalytics);
  partialAnalytics.data.viewer.accounts[0].workersInvocationsScheduled = fullCpuGroups.slice(0, 55);
  const graphqlQueries = [];
  const adaptiveCronQueries = [];
  const observabilityQueries = [];
  const retryDelays = [];
  const workflowInstanceLookups = [];

  const adaptiveCronFixture = (scheduledAt, {
    cronOverrides = {},
    includeRpc = true,
    groups = null
  } = {}) => {
    const cronGroup = {
      sum: { requests: 1, errors: 0 },
      quantiles: { cpuTimeP95: 4_576, cpuTimeP999: 4_576 },
      dimensions: {
        datetime: new Date(scheduledAt + 46_000).toISOString(),
        scriptName: 'rusty-moltbook-live',
        status: 'success',
        eventType: 'cron',
        ...cronOverrides.dimensions
      },
      ...cronOverrides.group
    };
    const rpcGroup = {
      sum: { requests: 1, errors: 0 },
      quantiles: { cpuTimeP95: 419_132, cpuTimeP999: 419_132 },
      dimensions: {
        datetime: new Date(scheduledAt + 47_000).toISOString(),
        scriptName: 'rusty-moltbook-live',
        status: 'success',
        eventType: 'worker_rpc'
      }
    };
    if (cronOverrides.requests !== undefined) cronGroup.sum.requests = cronOverrides.requests;
    if (cronOverrides.errors !== undefined) cronGroup.sum.errors = cronOverrides.errors;
    if (cronOverrides.cpuTimeP95 !== undefined) cronGroup.quantiles.cpuTimeP95 = cronOverrides.cpuTimeP95;
    if (cronOverrides.cpuTimeP999 !== undefined) cronGroup.quantiles.cpuTimeP999 = cronOverrides.cpuTimeP999;
    if (cronOverrides.status !== undefined) cronGroup.dimensions.status = cronOverrides.status;
    if (cronOverrides.eventType !== undefined) cronGroup.dimensions.eventType = cronOverrides.eventType;
    if (cronOverrides.datetime !== undefined) cronGroup.dimensions.datetime = cronOverrides.datetime;
    if (cronOverrides.scriptName !== undefined) cronGroup.dimensions.scriptName = cronOverrides.scriptName;
    return {
      errors: [],
      data: {
        viewer: {
          accounts: [{
            rustyAdaptiveCronRecovery: groups ?? (includeRpc ? [cronGroup, rpcGroup] : [cronGroup])
          }]
        }
      }
    };
  };

  const makeFetch = ({
    cpuGroups = fullCpuGroups,
    scheduledErrors = null,
    omitSlotMinute = null,
    omitSlotMinutes = null,
    duplicateTarget = false,
    targetedResponsesByAttempt = null,
    adaptiveCronResponse = null,
    workflowInstanceResponse = null,
    authLog = []
  } = {}) => {
    const targetedAttemptCounts = new Map();
    const omittedSlots = new Set(omitSlotMinutes ?? (omitSlotMinute == null ? [] : [omitSlotMinute]));
    return async (url, options) => {
      const urlText = String(url);
      authLog.push({ url: urlText, authorization: options.headers?.Authorization });
      if (urlText.endsWith('/graphql')) {
        const body = JSON.parse(options.body);
        graphqlQueries.push(body);
        if (body.query.includes('workersInvocationsScheduled')) {
          const firstWindow = body.variables.cpuStart === cpuStart && body.variables.cpuUntil === midpoint;
          const secondWindow = body.variables.cpuStart === midpoint && body.variables.cpuUntil === cpuUntil;
          let windowGroups;
          if (firstWindow || secondWindow) {
            windowGroups = (firstWindow ? cpuGroups.slice(0, 48) : cpuGroups.slice(48, 96))
              .filter(group =>
                !omittedSlots.has(Math.floor(Date.parse(group?.scheduledDatetime ?? '') / 60_000)));
          } else {
            const requestedSlot = Math.floor(Date.parse(body.variables.cpuStart) / 60_000);
            const targetSlot = omittedSlots.has(requestedSlot)
              ? requestedSlot
              : (omittedSlots.size === 1 ? [...omittedSlots][0] : requestedSlot);
            const attempt = targetedAttemptCounts.get(targetSlot) ?? 0;
            targetedAttemptCounts.set(targetSlot, attempt + 1);
            const scripted = targetedResponsesByAttempt?.[Math.min(attempt, targetedResponsesByAttempt.length - 1)];
            windowGroups = Array.isArray(scripted)
              ? scripted
              : cpuGroups.filter(group =>
                Math.floor(Date.parse(group?.scheduledDatetime ?? '') / 60_000) === targetSlot);
            if (duplicateTarget && windowGroups.length === 1) {
              windowGroups = [...windowGroups, windowGroups[0]];
            }
          }
          return new Response(JSON.stringify({
            errors: scheduledErrors,
            data: { viewer: { accounts: [{ workersInvocationsScheduled: windowGroups }] } }
          }), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (body.query.includes('rustyAdaptiveCronRecovery')) {
          adaptiveCronQueries.push(body);
          const scheduledAt = Date.parse(body.variables.cpuStart);
          return new Response(JSON.stringify(
            adaptiveCronResponse ?? adaptiveCronFixture(scheduledAt)
          ), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        return new Response(JSON.stringify(partialAnalytics), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      if (urlText.includes('/workers/observability/telemetry/query')) {
        observabilityQueries.push(JSON.parse(options.body));
        throw new Error('Workers Observability fallback is prohibited; use exact adaptive Cron evidence.');
      }
      if (urlText.includes('/workflows/rusty-research-workflow/instances/') && urlText.includes('?simple=true')) {
        workflowInstanceLookups.push(urlText);
        const match = urlText.match(/\/instances\/(rusty-online-\d{17})\?simple=true$/u);
        if (!match) {
          return new Response(JSON.stringify({ success: false, errors: [{ message: 'invalid exact heartbeat instance path' }] }), {
            status: 400, headers: { 'content-type': 'application/json' }
          });
        }
        const heartbeatId = match[1];
        const compact = heartbeatId.slice('rusty-online-'.length);
        const scheduledAt = Date.UTC(
          Number(compact.slice(0, 4)),
          Number(compact.slice(4, 6)) - 1,
          Number(compact.slice(6, 8)),
          Number(compact.slice(8, 10)),
          Number(compact.slice(10, 12)),
          Number(compact.slice(12, 14)),
          Number(compact.slice(14, 17))
        );
        const payload = workflowInstanceResponse ?? {
          success: true,
          errors: [],
          result: {
            status: 'complete',
            params: { heartbeatId, scheduledAt: new Date(scheduledAt).toISOString(), workProfile: 'b' },
            start: new Date(scheduledAt + 49_948).toISOString(),
            end: new Date(scheduledAt + 147_185).toISOString()
          }
        };
        return new Response(JSON.stringify(payload), {
          status: 200, headers: { 'content-type': 'application/json' }
        });
      }
      if (urlText.endsWith('/settings')) {
        return new Response(JSON.stringify(workerSettingsResponse()), {
          status: 200, headers: { 'content-type': 'application/json' }
        });
      }
      if (urlText.includes('/workflows?per_page=100')) {
        return new Response(JSON.stringify(activeRustyWorkflow()), {
          status: 200, headers: { 'content-type': 'application/json' }
        });
      }
      if (urlText.includes('/instances?')) {
        return new Response(JSON.stringify(workflowInstancesResponse([])), {
          status: 200, headers: { 'content-type': 'application/json' }
        });
      }
      throw new Error('unexpected Cloudflare request: ' + urlText);
    };
  };

  const authLog = [];
  const result = await runCloudflareFreeReserveCheck({
    token: 'deployment-token',
    analyticsToken: 'analytics-read-token',
    accountId: 'test-account',
    fetchImpl: makeFetch({ authLog }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  });
  assert.equal(graphqlQueries.length, 3);
  assert.equal(adaptiveCronQueries.length, 0);
  assert.equal(observabilityQueries.length, 0);
  assert.ok(authLog.filter(entry => entry.url.endsWith('/graphql')).length > 0);
  assert.ok(authLog.filter(entry => entry.url.endsWith('/graphql'))
    .every(entry => entry.authorization === 'Bearer analytics-read-token'),
    'all GraphQL analytics reads must use the separate read-only analytics token');
  assert.ok(authLog.filter(entry => !entry.url.endsWith('/graphql'))
    .every(entry => entry.authorization === 'Bearer deployment-token'),
    'Worker settings and Workflow REST reads must retain the deployment token');
  for (const query of graphqlQueries) {
    for (const key of ['start', 'end', 'cpuStart', 'cpuUntil', 'workflowCpuStart']) {
      const value = query.variables?.[key];
      if (typeof value === 'string') assert.doesNotMatch(value, /\.\d{3}Z$/u,
        'GraphQL Time variable ' + key + ' must not include millisecond precision');
    }
  }
  assert.match(graphqlQueries[0].query, /workersInvocationsAdaptive/u);
  assert.doesNotMatch(graphqlQueries[0].query, /workersInvocationsScheduled/u);
  assert.match(graphqlQueries[1].query, /workersInvocationsScheduled/u);
  assert.match(graphqlQueries[2].query, /workersInvocationsScheduled/u);
  assert.ok(graphqlQueries.slice(1).every(query => /orderBy: \[datetime_ASC\]/u.test(query.query)));
  assert.ok(graphqlQueries.slice(1).every(query =>
    /scheduledDatetime_geq: \$cpuStart/u.test(query.query) &&
    /scheduledDatetime_lt: \$cpuUntil/u.test(query.query)));
  assert.deepEqual(graphqlQueries.slice(1).map(x => [x.variables.cpuStart, x.variables.cpuUntil]), [
    [cpuStart, midpoint],
    [midpoint, cpuUntil]
  ]);
  assert.deepEqual(retryDelays, []);
  assert.equal(result.scheduledCpuSampleCount, 96);
  assert.equal(result.scheduledCpuBaselineSampleCount, 96);

  const missingSlotMinute = Math.floor(Date.parse(fullCpuGroups[7].scheduledDatetime) / 60_000);
  const scheduledAt = missingSlotMinute * 60_000;
  const expectedHeartbeatId = 'rusty-online-' +
    new Date(scheduledAt).toISOString().slice(0, 16).replace(/[-:T]/gu, '') + '00000';

  graphqlQueries.length = 0;
  retryDelays.length = 0;
  const directRecovery = await runCloudflareFreeReserveCheck({
    token: 'deployment-token',
    analyticsToken: 'analytics-read-token',
    accountId: 'test-account',
    fetchImpl: makeFetch({ omitSlotMinute: missingSlotMinute }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  });
  assert.equal(directRecovery.scheduledCpuSampleCount, 96);
  assert.deepEqual(retryDelays, []);
  assert.equal(adaptiveCronQueries.length, 0,
    'a real exact-minute scheduled row must not invoke adaptive fallback');
  assert.equal(observabilityQueries.length, 0);

  graphqlQueries.length = 0;
  adaptiveCronQueries.length = 0;
  observabilityQueries.length = 0;
  retryDelays.length = 0;
  workflowInstanceLookups.length = 0;
  const recoveryAuthLog = [];
  const adaptiveRecovery = await runCloudflareFreeReserveCheck({
    token: 'deployment-token',
    analyticsToken: 'analytics-read-token',
    accountId: 'test-account',
    fetchImpl: makeFetch({
      omitSlotMinute: missingSlotMinute,
      targetedResponsesByAttempt: [[], [], []],
      adaptiveCronResponse: adaptiveCronFixture(scheduledAt),
      authLog: recoveryAuthLog
    }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  });
  assert.equal(adaptiveRecovery.scheduledCpuSampleCount, 96);
  assert.deepEqual(retryDelays, [20_000, 20_000]);
  assert.equal(adaptiveCronQueries.length, 1,
    'exactly one one-minute adaptive Cron query is permitted after the three exact scheduled reads');
  assert.equal(observabilityQueries.length, 0,
    'the production verifier must not call Workers Observability');
  assert.equal(workflowInstanceLookups.length, 1);
  assert.equal(workflowInstanceLookups[0],
    'https://api.cloudflare.com/client/v4/accounts/test-account/workflows/rusty-research-workflow/instances/' +
    expectedHeartbeatId + '?simple=true');
  assert.deepEqual(adaptiveCronQueries[0].variables, {
    accountTag: 'test-account',
    cpuStart: formatCloudflareGraphqlTime(scheduledAt),
    cpuUntil: formatCloudflareGraphqlTime(scheduledAt + 60_000)
  });
  assert.match(adaptiveCronQueries[0].query, /workersInvocationsAdaptive/u);
  assert.match(adaptiveCronQueries[0].query, /scriptName: "rusty-moltbook-live"/u);
  assert.match(adaptiveCronQueries[0].query, /datetime_geq: \$cpuStart/u);
  assert.match(adaptiveCronQueries[0].query, /datetime_lt: \$cpuUntil/u);
  assert.match(adaptiveCronQueries[0].query, /eventType/u);
  assert.match(adaptiveCronQueries[0].query, /limit: 10/u);
  assert.doesNotMatch(adaptiveCronQueries[0].query, /workersInvocationsScheduled/u);
  assert.ok(recoveryAuthLog.filter(entry => entry.url.endsWith('/graphql'))
    .every(entry => entry.authorization === 'Bearer analytics-read-token'),
    'adaptive and scheduled GraphQL queries must use the Account Analytics read token');
  assert.ok(recoveryAuthLog.filter(entry => !entry.url.endsWith('/graphql'))
    .every(entry => entry.authorization === 'Bearer deployment-token'),
    'exact Workflow instance and other REST reads must use the deployment token');

  graphqlQueries.length = 0;
  adaptiveCronQueries.length = 0;
  retryDelays.length = 0;
  const overTargetObserveRecovery = await runCloudflareFreeReserveCheck({
    token: 'deployment-token',
    analyticsToken: 'analytics-read-token',
    accountId: 'test-account',
    enforceCpuAcceptance: false,
    fetchImpl: makeFetch({
      omitSlotMinute: missingSlotMinute,
      targetedResponsesByAttempt: [[], [], []],
      adaptiveCronResponse: adaptiveCronFixture(scheduledAt, {
        cronOverrides: { cpuTimeP95: 12_000, cpuTimeP999: 12_000 }
      })
    }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  });
  assert.equal(overTargetObserveRecovery.scheduledCpuSampleCount, 96);
  assert.equal(overTargetObserveRecovery.scheduledCpuTargetMet, false,
    'observe-only mode must retain the measured over-target CPU result');
  assert.equal(adaptiveCronQueries.length, 1,
    'observe-only mode must still use the exact bounded adaptive recovery path');

  const assertAdaptiveRejects = async (adaptiveResponse, pattern, label) => {
    graphqlQueries.length = 0;
    adaptiveCronQueries.length = 0;
    observabilityQueries.length = 0;
    retryDelays.length = 0;
    workflowInstanceLookups.length = 0;
    await assert.rejects(() => runCloudflareFreeReserveCheck({
      token: 'deployment-token',
      analyticsToken: 'analytics-read-token',
      accountId: 'test-account',
      fetchImpl: makeFetch({
        omitSlotMinute: missingSlotMinute,
        targetedResponsesByAttempt: [[], [], []],
        adaptiveCronResponse: adaptiveResponse
      }),
      now,
      sleep: async milliseconds => retryDelays.push(milliseconds)
    }), pattern, label);
    assert.equal(adaptiveCronQueries.length, 1, label);
    assert.equal(observabilityQueries.length, 0, label);
    assert.equal(workflowInstanceLookups.length, 1, label);
  };

  const rpcOnly = adaptiveCronFixture(scheduledAt);
  rpcOnly.data.viewer.accounts[0].rustyAdaptiveCronRecovery =
    rpcOnly.data.viewer.accounts[0].rustyAdaptiveCronRecovery.filter(group =>
      group.dimensions.eventType !== 'cron');
  await assertAdaptiveRejects(rpcOnly, /returned 0 Cron groups/u, 'RPC-only evidence must not satisfy the Cron slot');

  const multipleCron = adaptiveCronFixture(scheduledAt);
  multipleCron.data.viewer.accounts[0].rustyAdaptiveCronRecovery.push(
    structuredClone(multipleCron.data.viewer.accounts[0].rustyAdaptiveCronRecovery[0])
  );
  await assertAdaptiveRejects(multipleCron, /returned 2 Cron groups/u, 'multiple Cron groups must fail closed');

  await assertAdaptiveRejects(
    adaptiveCronFixture(scheduledAt, { cronOverrides: { requests: 2 } }),
    /exactly one request and zero errors/u,
    'multiple requests must fail closed'
  );
  await assertAdaptiveRejects(
    adaptiveCronFixture(scheduledAt, { cronOverrides: { errors: 1 } }),
    /exactly one request and zero errors/u,
    'a Cron error must fail closed'
  );
  await assertAdaptiveRejects(
    adaptiveCronFixture(scheduledAt, { cronOverrides: { status: 'error' } }),
    /exact successful scheduled minute/u,
    'non-success status must fail closed'
  );
  await assertAdaptiveRejects(
    adaptiveCronFixture(scheduledAt, { cronOverrides: { cpuTimeP95: 10_000, cpuTimeP999: 10_000 } }),
    /matching p95\/p99\.9 CPU below 10 ms/u,
    'CPU at the 10 ms ceiling must fail closed'
  );
  await assertAdaptiveRejects(
    adaptiveCronFixture(scheduledAt, { cronOverrides: { cpuTimeP95: 4_576, cpuTimeP999: 5_000 } }),
    /matching p95\/p99\.9 CPU below 10 ms/u,
    'ambiguous p95/p99.9 CPU must fail closed'
  );
  await assertAdaptiveRejects(
    adaptiveCronFixture(scheduledAt, { cronOverrides: { datetime: new Date(scheduledAt + 60_000).toISOString() } }),
    /exact successful scheduled minute/u,
    'an invocation outside the exact minute must fail closed'
  );
  await assertAdaptiveRejects(
    { errors: [{ message: 'adaptive analytics unavailable' }] },
    /returned GraphQL errors/u,
    'adaptive GraphQL errors must fail closed'
  );

  graphqlQueries.length = 0;
  adaptiveCronQueries.length = 0;
  workflowInstanceLookups.length = 0;
  const mismatchedWorkflowInstance = {
    success: true,
    errors: [],
    result: {
      status: 'complete',
      params: {
        heartbeatId: 'rusty-online-wrong-instance',
        scheduledAt: new Date(scheduledAt).toISOString(),
        workProfile: 'b'
      },
      start: new Date(scheduledAt + 49_948).toISOString(),
      end: new Date(scheduledAt + 147_185).toISOString()
    }
  };
  await assert.rejects(() => runCloudflareFreeReserveCheck({
    token: 'deployment-token',
    analyticsToken: 'analytics-read-token',
    accountId: 'test-account',
    fetchImpl: makeFetch({
      omitSlotMinute: missingSlotMinute,
      targetedResponsesByAttempt: [[], [], []],
      workflowInstanceResponse: mismatchedWorkflowInstance
    }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  }), /did not confirm one completed, successful natural Rusty heartbeat/u);
  assert.equal(workflowInstanceLookups.length, 1);
  assert.equal(adaptiveCronQueries.length, 0,
    'a mismatched Workflow instance must fail before adaptive analytics');
  assert.equal(observabilityQueries.length, 0);

  graphqlQueries.length = 0;
  retryDelays.length = 0;
  const recoveredAfterRetry = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: makeFetch({
      omitSlotMinute: missingSlotMinute,
      targetedResponsesByAttempt: [[], [fullCpuGroups[7]]]
    }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  });
  assert.equal(recoveredAfterRetry.scheduledCpuSampleCount, 96);
  assert.deepEqual(retryDelays, [20_000]);
  const retryTargetedQueries = graphqlQueries.filter(query => {
    const isFirstWindow = query.variables.cpuStart === cpuStart && query.variables.cpuUntil === midpoint;
    const isSecondWindow = query.variables.cpuStart === midpoint && query.variables.cpuUntil === cpuUntil;
    return query.query.includes('workersInvocationsScheduled') && !isFirstWindow && !isSecondWindow;
  });
  assert.equal(retryTargetedQueries.length, 2);
  assert.ok(retryTargetedQueries.every(query =>
    Date.parse(query.variables.cpuUntil) - Date.parse(query.variables.cpuStart) === 60_000),
  'every targeted retry must remain confined to the exact scheduled minute');
  assert.ok(retryTargetedQueries.every(query =>
    query.variables.cpuStart === formatCloudflareGraphqlTime(scheduledAt) &&
    query.variables.cpuUntil === formatCloudflareGraphqlTime(scheduledAt + 60_000)));

  graphqlQueries.length = 0;
  retryDelays.length = 0;
  const foreignWorker = { ...fullCpuGroups[7], scriptName: 'unrelated-worker' };
  const recoveredWithForeign = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: makeFetch({
      omitSlotMinute: missingSlotMinute,
      targetedResponsesByAttempt: [[foreignWorker, fullCpuGroups[7]]]
    }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  });
  assert.equal(recoveredWithForeign.scheduledCpuSampleCount, 96,
    'an unrelated Worker row must not count as a duplicate or satisfy the missing Rusty slot');
  assert.deepEqual(retryDelays, []);

  graphqlQueries.length = 0;
  retryDelays.length = 0;
  const cappedForeignRows = Array.from({ length: 1_000 }, () => foreignWorker);
  await assert.rejects(() => runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: makeFetch({
      omitSlotMinute: missingSlotMinute,
      targetedResponsesByAttempt: [[], cappedForeignRows]
    }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  }), /1,000-row cap/u);
  const cappedQueries = graphqlQueries.filter(query => query.query.includes('workersInvocationsScheduled'));
  const targetedCappedQueries = cappedQueries.filter(query =>
    query.variables.cpuStart === formatCloudflareGraphqlTime(scheduledAt));
  assert.equal(targetedCappedQueries.length, 2);
  assert.ok(targetedCappedQueries.every(query =>
    Date.parse(query.variables.cpuUntil) - Date.parse(query.variables.cpuStart) === 60_000),
  'targeted retry windows must remain exact-minute; no 48-hour widening');
  assert.deepEqual(retryDelays, [20_000]);

  graphqlQueries.length = 0;
  retryDelays.length = 0;
  await assert.rejects(() => runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: makeFetch({
      scheduledErrors: [{ message: 'partial scheduled CPU response' }]
    }),
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  }), /scheduled CPU analytics window 1 returned GraphQL errors/u);
  assert.deepEqual(retryDelays, []);
  assert.equal(observabilityQueries.length, 0);
});

test('runCloudflareFreeReserveCheck verifies every retained historical error and tolerates expired allowlist entries', async () => {
  const calls = [];
  const now = new Date('2026-12-25T07:53:00.000Z');
  const cpuUntil = '2026-12-25T07:43:00.000Z';
  const cpuStart = '2026-12-23T07:43:00.000Z';
  const workflowCpuStart = '2026-12-25T01:43:00.000Z';
  const workflowWithTwelveErrors = activeRustyWorkflow({
    instances: {
      queued: 0, running: 0, paused: 0, waiting: 0, errored: 14,
      complete: 78, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
    }
  });
  const currentDayCompletedInstances = [
    ['rusty-online-20261225001500000', '2026-12-25T00:15:49.150Z'],
    ['rusty-online-20261225004500000', '2026-12-25T00:45:48.102Z'],
    ['rusty-online-20261225011500000', '2026-12-25T01:15:47.845Z'],
    ['rusty-online-20261225014500000', '2026-12-25T01:45:49.373Z'],
    ['rusty-online-20261225024500000', '2026-12-25T02:45:48.154Z'],
    ['rusty-online-20261225034500000', '2026-12-25T03:45:48.085Z'],
    ['rusty-online-20261225044500000', '2026-12-25T04:45:49.311Z'],
    ['rusty-online-20261225054500000', '2026-12-25T05:45:48.685Z'],
    ['rusty-online-20261225064500000', '2026-12-25T06:45:48.452Z'],
    ['rusty-online-20261225074500000', '2026-12-25T07:45:48.364Z']
  ].map(([id, createdOn], index) => completeInstance(index, createdOn, { id }));
  const currentDayInstances = [
    ...currentDayCompletedInstances,
    ...publicActionContinuationErroredFixtures.map(publicActionContinuationErroredInstance)
  ];
  // This 12-item set matches Cloudflare's complete retained status=errored inventory.
  // The resource-level aggregate includes two additional historical errors
  // whose instance details have expired under the Free-plan retention window.
  // knownHistoricalErroredInstanceId remains in the immutable allowlist but
  // Cloudflare now returns instance_not_found for it, so it is intentionally
  // absent from the current list.
  const retainedHistoricalErrors = [
    preparedActionErroredInstance(),
    completedKeyLimitErroredInstance(),
    profileB0645ErroredInstance(),
    profileB0845ErroredInstance(),
    reservationRecovery1345ErroredInstance(),
    reservationRecoveryErroredInstance(),
    ...publicActionContinuationErroredFixtures.map(publicActionContinuationErroredInstance)
  ];
  let scheduledQueryIndex = 0;
  const historicalAnalytics = graphqlResponse({ cpuStart, cpuUntil, workflowCpuStart });
  const fetchImpl = async (url, options) => {
    calls.push({ url: String(url), method: options?.method });
    const urlText = String(url);
    if (urlText.endsWith('/graphql')) {
      const request = JSON.parse(options.body);
      if (request.query.includes('workersInvocationsScheduled')) {
        if (scheduledQueryIndex === 2) scheduledQueryIndex = 0;
        const allGroups = historicalAnalytics.data.viewer.accounts[0].workersInvocationsScheduled;
        const groups = allGroups.slice(scheduledQueryIndex * 48, (scheduledQueryIndex + 1) * 48);
        scheduledQueryIndex += 1;
        return new Response(JSON.stringify({
          errors: null,
          data: { viewer: { accounts: [{ workersInvocationsScheduled: groups }] } }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify(historicalAnalytics), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    const continuationFailure = publicActionContinuationErroredFixtures.find(expected =>
      urlText.endsWith('/instances/' + expected.id)
    );
    const body = urlText.endsWith('/settings')
      ? workerSettingsResponse()
      : urlText.includes('status=errored')
        ? erroredWorkflowInstancesResponse(retainedHistoricalErrors)
        : urlText.includes('/instances?')
          ? workflowInstancesResponse(currentDayInstances)
          : urlText.endsWith('/instances/' + knownPreparedActionErroredInstanceId)
            ? preparedActionErroredWorkflowDetails()
            : urlText.endsWith('/instances/' + knownCompletedKeyLimitErroredInstanceId)
              ? completedKeyLimitErroredWorkflowDetails()
              : urlText.endsWith('/instances/' + knownProfileB0645ErroredInstanceId)
                ? profileB0645ErroredWorkflowDetails()
                : urlText.endsWith('/instances/' + knownProfileB0845ErroredInstanceId)
                  ? profileB0845ErroredWorkflowDetails()
                  : urlText.endsWith('/instances/' + knownReservationRecovery1345ErroredInstanceId)
                    ? reservationRecovery1345ErroredWorkflowDetails()
                    : urlText.endsWith('/instances/' + knownReservationRecoveryErroredInstanceId)
                      ? reservationRecoveryErroredWorkflowDetails()
                      : continuationFailure
                        ? publicActionContinuationErroredWorkflowDetails(continuationFailure)
                        : workflowWithTwelveErrors;
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };
  const result = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl,
    now
  });
  const expectedIds = [
    knownPreparedActionErroredInstanceId,
    knownCompletedKeyLimitErroredInstanceId,
    knownProfileB0645ErroredInstanceId,
    knownProfileB0845ErroredInstanceId,
    knownReservationRecovery1345ErroredInstanceId,
    knownReservationRecoveryErroredInstanceId,
    ...publicActionContinuationErroredFixtures.map(expected => expected.id)
  ];
  assert.ok(calls.some(call =>
    call.method === 'GET' && call.url.includes('/instances?per_page=100&status=errored')
  ));
  for (const id of expectedIds) {
    assert.ok(calls.some(call =>
      call.method === 'GET' && call.url.endsWith('/workflows/rusty-research-workflow/instances/' + id)
    ));
  }
  assert.equal(calls.some(call =>
    call.method === 'GET' && call.url.endsWith('/instances/' + knownHistoricalErroredInstanceId)
  ), false, 'an expired allowlist entry must not be fetched as a current error');
  assert.deepEqual(result.verifiedHistoricalErroredWorkflowInstanceIds, expectedIds);
  assert.equal(result.expiredHistoricalErroredWorkflowInstanceCount, 2);
  assert.equal(result.accountWideWorkflowInstancesToday, 16);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 784);
  assert.equal(result.projectedWorkflowStepsToday, 2_352);

  const lowerAggregateFetch = async (url, options) => {
    const response = await fetchImpl(url, options);
    if (new URL(String(url)).pathname.endsWith('/workflows')) {
      const body = await response.json();
      const workflow = body.result.find(item => item.name === 'rusty-research-workflow');
      workflow.instances.errored = 11;
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    return response;
  };
  await assert.rejects(() => runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: lowerAggregateFetch,
    now
  }), /aggregate errored count is lower than its complete retained errored list/u);

  let incompleteListCalls = 0;
  const retryDelays = [];
  const transientIncompleteListFetch = async (url, options) => {
    const response = await fetchImpl(url, options);
    if (String(url).includes('status=errored')) {
      incompleteListCalls += 1;
      if (incompleteListCalls === 1) {
        const body = await response.json();
        body.result_info.cursor = 'transient-next-page-token';
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
    }
    return response;
  };
  const recoveredAfterIncompleteList = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: transientIncompleteListFetch,
    now,
    sleep: async milliseconds => retryDelays.push(milliseconds)
  });
  assert.equal(incompleteListCalls, 2);
  assert.deepEqual(retryDelays, [1_000]);
  assert.deepEqual(recoveredAfterIncompleteList.verifiedHistoricalErroredWorkflowInstanceIds, expectedIds);

  let persistentIncompleteListCalls = 0;
  const persistentIncompleteListFetch = async (url, options) => {
    const response = await fetchImpl(url, options);
    if (String(url).includes('status=errored')) {
      persistentIncompleteListCalls += 1;
      const body = await response.json();
      body.result_info.cursor = 'persistent-next-page-token';
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    return response;
  };
  const persistentRetryDelays = [];
  await assert.rejects(() => runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: persistentIncompleteListFetch,
    now,
    sleep: async milliseconds => persistentRetryDelays.push(milliseconds)
  }), /after 2 bounded attempts.*cursor=true/u);
  assert.equal(persistentIncompleteListCalls, 2);
  assert.deepEqual(persistentRetryDelays, [1_000]);

  const mismatchedDetailsFetch = async (url, options) => {
    if (String(url).endsWith('/instances/' + knownPreparedActionErroredInstanceId)) {
      calls.push({ url: String(url), method: options?.method });
      return new Response(JSON.stringify(preparedActionErroredWorkflowDetails({
        error: { name: 'TypeError', message: 'unapproved error detail' }
      })), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    return fetchImpl(url, options);
  };
  await assert.rejects(() => runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: mismatchedDetailsFetch,
    now
  }), /unexplained errored Workflow instance/u);

  const unknownErroredInstanceId = 'rusty-online-20261226081500000';
  const additionalErrorFetch = async (url, options) => {
    if (String(url).endsWith('/instances/' + unknownErroredInstanceId)) {
      return new Response(JSON.stringify({
        result: {
          params: {
            heartbeatId: unknownErroredInstanceId,
            scheduledAt: '2026-12-26T08:15:00.000Z',
            workProfile: 'a'
          },
          trigger: { source: 'binding' },
          versionId: 'unknown-worker-version',
          start: '2026-12-26T08:15:48.000Z',
          end: '2026-12-26T08:16:10.000Z',
          status: 'errored',
          success: false,
          step_count: 7,
          error: { name: 'TypeError', message: 'token=should-not-leak' },
          steps: [{
            name: 'heartbeat:7:failed-step',
            success: false,
            attempts: [{
              success: false,
              error: { name: 'TypeError', message: 'Bearer private-value' }
            }]
          }]
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    const response = await fetchImpl(url, options);
    if (String(url).includes('status=errored')) {
      const body = await response.json();
      body.result.push({ id: unknownErroredInstanceId, status: 'errored', trigger_source: 'binding' });
      body.result_info.count += 1;
      body.result_info.total_count += 1;
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    if (String(url).includes('/workflows?per_page=100')) {
      const body = await response.json();
      body.result[0].instances.errored = 13;
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    return response;
  };
  const diagnosticLines = [];
  const originalConsoleError = console.error;
  console.error = (...args) => diagnosticLines.push(args.join(' '));
  try {
    await assert.rejects(() => runCloudflareFreeReserveCheck({
      token: 'test-token',
      accountId: 'test-account',
      fetchImpl: additionalErrorFetch,
      now
    }), new RegExp(unknownErroredInstanceId));
  } finally {
    console.error = originalConsoleError;
  }
  assert.ok(diagnosticLines.some(line =>
    line.includes(unknownErroredInstanceId) &&
    line.includes('heartbeat:7:failed-step') &&
    line.includes('token=[REDACTED]') &&
    !line.includes('should-not-leak') &&
    !line.includes('private-value')
  ));
});

test('fails closed while the Rusty Workflow has active or errored instances in inventory', () => {
  assert.throws(() => evaluate({
    workflowActivatedOn: null,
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

test('allows a naturally scheduled next heartbeat to remain in progress during post-activation analytics ingestion', () => {
  const workflowActivatedOn = '2026-12-22T02:15:00.000Z';
  const result = evaluate({
    until: '2026-12-22T02:55:00.000Z',
    cpuUntil: '2026-12-22T02:30:00.000Z',
    workflowCpuStart: '2026-12-21T20:30:00.000Z',
    workflowActivatedOn,
    workflowResponse: activeRustyWorkflow({
      created_on: workflowActivatedOn,
      instances: {
        queued: 0, running: 1, paused: 0, waiting: 0, errored: 0,
        complete: 1, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(0, '2026-12-22T02:15:00.000Z'),
      completeInstance(1, '2026-12-22T02:45:00.000Z', { status: 'running' })
    ])
  });
  assert.equal(result.accountWideWorkflowInstancesToday, 2);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 98);
  assert.equal(result.workflowStepCpuEvidenceStatus, 'complete-unsampled-step-success');
  assert.equal(result.workflowStepCpuTargetMet, true);
});

test('post-activation active Workflow counts must match the natural current-day instance list', () => {
  assert.throws(() => evaluate({
    workflowActivatedOn: '2026-12-22T02:15:00.000Z',
    workflowResponse: activeRustyWorkflow({
      instances: {
        queued: 0, running: 1, paused: 0, waiting: 0, errored: 0,
        complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([])
  }), /active Rusty Workflow inventory counts do not match/);
});

test('post-activation acceptance still rejects paused or otherwise unsafe Rusty Workflow instances', () => {
  assert.throws(() => evaluate({
    workflowActivatedOn: '2026-12-22T02:15:00.000Z',
    workflowResponse: activeRustyWorkflow({
      instances: {
        queued: 0, running: 0, paused: 1, waiting: 0, errored: 0,
        complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
      }
    }),
    workflowInstancesResponse: workflowInstancesResponse([
      completeInstance(0, '2026-12-22T02:45:00.000Z', { status: 'paused' })
    ])
  }), /active or errored instances/);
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
  const analytics = graphqlResponse();
  let scheduledQueryIndex = 0;
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/graphql')) {
      const request = JSON.parse(options.body);
      if (request.query.includes('workersInvocationsScheduled')) {
        const allGroups = analytics.data.viewer.accounts[0].workersInvocationsScheduled;
        const groups = allGroups.slice(scheduledQueryIndex * 48, (scheduledQueryIndex + 1) * 48);
        scheduledQueryIndex += 1;
        return new Response(JSON.stringify({
          errors: null,
          data: { viewer: { accounts: [{ workersInvocationsScheduled: groups }] } }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify(analytics), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    const body = url.endsWith('/settings') ? workerSettingsResponse() : workflowResponse();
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
  assert.equal(calls[0].url, 'https://api.cloudflare.com/client/v4/graphql');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer test-token');
  const graphBody = JSON.parse(calls[0].options.body);
  assert.doesNotMatch(graphBody.query, /workflowsAdaptiveGroups/);
  assert.doesNotMatch(graphBody.query, /workersInvocationsScheduled/);
  assert.match(graphBody.query, /rustyWorkerInvocationsAdaptive/);
  assert.match(graphBody.query, /cpuTimeP95/);
  assert.match(graphBody.query, /cpuTimeP999/);
  assert.match(graphBody.query, /eventType/);
  assert.match(graphBody.query, /rustyWorkflowEvents: workflowsAdaptive/);
  assert.match(graphBody.query, /cpuTime/);
  assert.match(graphBody.query, /sampleInterval/);
  assert.equal(graphBody.variables.accountTag, 'test-account');
  assert.equal(graphBody.variables.start, '2026-12-22T00:00:00Z');
  assert.equal(graphBody.variables.end, '2026-12-22T02:30:00Z');
  assert.equal(graphBody.variables.cpuUntil, '2026-12-22T02:20:00Z');
  assert.equal(graphBody.variables.workflowCpuStart, '2026-12-21T20:20:00Z');
  assert.equal(Date.parse(graphBody.variables.cpuUntil) - Date.parse(graphBody.variables.workflowCpuStart), 6 * 60 * 60 * 1000);

  const scheduledBodies = calls.slice(1, 3).map(call => JSON.parse(call.options.body));
  assert.ok(scheduledBodies.every((body, index) =>
    calls[index + 1].options.method === 'POST' &&
    /workersInvocationsScheduled/u.test(body.query) &&
    /scheduledDatetime/u.test(body.query) &&
    /cpuTimeUs/u.test(body.query) &&
    /orderBy: \[datetime_ASC\]/u.test(body.query)));
  assert.deepEqual(scheduledBodies.map(body => [body.variables.cpuStart, body.variables.cpuUntil]), [
    ['2026-12-20T02:20:00Z', '2026-12-21T02:20:00Z'],
    ['2026-12-21T02:20:00Z', '2026-12-22T02:20:00Z']
  ]);
  assert.ok(scheduledBodies.every(body => body.variables.accountTag === 'test-account'));
  assert.equal(Date.parse(scheduledBodies[0].variables.cpuUntil) - Date.parse(scheduledBodies[0].variables.cpuStart), 24 * 60 * 60 * 1000);
  assert.equal(Date.parse(scheduledBodies[1].variables.cpuUntil) - Date.parse(scheduledBodies[1].variables.cpuStart), 24 * 60 * 60 * 1000);
  assert.equal(calls[3].options.method, 'GET');
  assert.match(calls[3].url, /\/accounts\/test-account\/workers\/scripts\/rusty-moltbook-live\/settings$/);
  assert.equal(calls[4].options.method, 'GET');
  assert.match(calls[4].url, /\/accounts\/test-account\/workflows\?per_page=100$/);
  assert.equal(result.workerUsageModel, 'standard');
  assert.equal(result.plannedStepsPerDay, 2_352);
});

test('reads current-day instances only for the expected active Rusty Workflow', async () => {
  const calls = [];
  const analytics = graphqlResponse({
    workflowCpuRequestsPerGroup: 45,
    workflowCpuEventType: 'worker_rpc'
  });
  let scheduledQueryIndex = 0;
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/graphql')) {
      const request = JSON.parse(options.body);
      if (request.query.includes('workersInvocationsScheduled')) {
        const allGroups = analytics.data.viewer.accounts[0].workersInvocationsScheduled;
        const groups = allGroups.slice(scheduledQueryIndex * 48, (scheduledQueryIndex + 1) * 48);
        scheduledQueryIndex += 1;
        return new Response(JSON.stringify({
          errors: null,
          data: { viewer: { accounts: [{ workersInvocationsScheduled: groups }] } }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify(analytics), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    const body = url.endsWith('/settings')
      ? workerSettingsResponse()
      : url.includes('/instances?')
        ? workflowInstancesResponse([completeInstance(1)])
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
  assert.equal(calls.length, 6);
  assert.match(calls[5].url, /\/workflows\/rusty-research-workflow\/instances\?per_page=100/);
  assert.match(calls[5].url, /date_start=2026-12-22/);
  assert.match(calls[5].url, /date_end=2026-12-22/);
  assert.equal(result.accountWideWorkflowInstancesToday, 1);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 49);
  assert.equal(result.scheduledCpuBaselineOnly, true);
  assert.equal(result.scheduledCpuActivationTime, null);
  assert.equal(result.workflowStepCpuEvidenceStatus, 'not-activated');
});

test('reconciles a natural Workflow completion between aggregate inventory and detailed instance GET snapshots', async () => {
  const calls = [];
  const retryDelays = [];
  const analytics = graphqlResponse({
    workflowCpuRequestsPerGroup: 45,
    workflowCpuEventType: 'worker_rpc'
  });
  let scheduledQueryIndex = 0;
  let inventoryCalls = 0;
  let instanceCalls = 0;
  const runningInventory = activeRustyWorkflow({
    instances: {
      queued: 0, running: 1, paused: 0, waiting: 0, errored: 0,
      complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
    }
  });
  const completedInventory = activeRustyWorkflow();
  const fetchImpl = async (url, options) => {
    const urlText = String(url);
    calls.push({ url: urlText, method: options?.method });
    if (urlText.endsWith('/graphql')) {
      const request = JSON.parse(options.body);
      if (request.query.includes('workersInvocationsScheduled')) {
        const allGroups = analytics.data.viewer.accounts[0].workersInvocationsScheduled;
        const groups = allGroups.slice(scheduledQueryIndex * 48, (scheduledQueryIndex + 1) * 48);
        scheduledQueryIndex += 1;
        return new Response(JSON.stringify({
          errors: null,
          data: { viewer: { accounts: [{ workersInvocationsScheduled: groups }] } }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify(analytics), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    let body;
    if (urlText.endsWith('/settings')) {
      body = workerSettingsResponse();
    } else if (urlText.endsWith('/workflows?per_page=100')) {
      inventoryCalls += 1;
      body = workflowResponse([inventoryCalls === 1 ? runningInventory.result[0] : completedInventory.result[0]]);
    } else if (urlText.includes('/instances?')) {
      instanceCalls += 1;
      body = workflowInstancesResponse([completeInstance(1)]);
    } else {
      throw new Error('Unexpected read-only Cloudflare request: ' + urlText);
    }
    return new Response(JSON.stringify(body), {
      status: 200, headers: { 'content-type': 'application/json' }
    });
  };

  const result = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl,
    now: new Date(until),
    workflowActivatedOn: '2026-12-20T02:30:00.000Z',
    sleep: async milliseconds => retryDelays.push(milliseconds)
  });
  assert.equal(inventoryCalls, 2);
  assert.equal(instanceCalls, 2);
  const snapshotReads = calls.filter(call =>
    call.url.endsWith('/workflows?per_page=100') || call.url.includes('/workflows/rusty-research-workflow/instances?')
  );
  assert.equal(snapshotReads.length, 4);
  assert.ok(snapshotReads.every(call => call.method === 'GET'));
  assert.deepEqual(retryDelays, [1_000]);
  assert.equal(result.accountWideWorkflowInstancesToday, 1);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 49);
  assert.ok(calls.every(call => call.method === 'GET' || call.method === 'POST'));
  assert.equal(calls.some(call => call.method === 'POST' && !call.url.endsWith('/graphql')), false);

  // Start a fresh pair of 48-row scheduled-CPU fixtures for this independent run.
  scheduledQueryIndex = 0;
  let persistentInventoryCalls = 0;
  let persistentInstanceCalls = 0;
  let activeStatusCalls = 0;
  const persistentMismatchFetch = async (url, options) => {
    const urlText = String(url);
    if (urlText.endsWith('/workflows?per_page=100')) {
      persistentInventoryCalls += 1;
      return new Response(JSON.stringify(runningInventory), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (urlText.includes('/instances?per_page=100&status=')) {
      activeStatusCalls += 1;
      return new Response(JSON.stringify({ success: true, result: [], result_info: { count: 0, total_count: 0 } }), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (urlText.includes('/instances?')) {
      persistentInstanceCalls += 1;
      return new Response(JSON.stringify(workflowInstancesResponse([completeInstance(1)])), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    return fetchImpl(url, options);
  };
  // The successful scenario consumed both scheduled-CPU fixture windows.
  // Reset that fixture cursor so this second scenario reaches the intended
  // persistent Workflow inventory mismatch rather than failing on empty CPU rows.
  scheduledQueryIndex = 0;
  const persistentDelays = [];
  const reconciled = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: persistentMismatchFetch,
    now: new Date(until),
    workflowActivatedOn: '2026-12-20T02:30:00.000Z',
    sleep: async milliseconds => persistentDelays.push(milliseconds)
  });
  assert.equal(reconciled.workflowActiveCountReconciliation.source, 'complete-status-filtered-instance-lists-after-current-day-refresh');
  assert.deepEqual(reconciled.workflowActiveCountReconciliation.aggregateReportedCounts, {
    queued: 0, running: 1, waiting: 0
  });
  assert.deepEqual(reconciled.workflowActiveCountReconciliation.verifiedCounts, {
    queued: 0, running: 0, waiting: 0
  });
  assert.equal(persistentInventoryCalls, 3);
  assert.equal(persistentInstanceCalls, 4,
    'the current-day natural list is refreshed after the three status-filtered lists');
  assert.equal(activeStatusCalls, 3);
  assert.deepEqual(persistentDelays, [1_000, 1_000]);

  // A real running instance absent from the current-day natural list must
  // still block promotion; status-filtered reconciliation is not a bypass.
  scheduledQueryIndex = 0;
  const unsafeActiveFetch = async (url, options) => {
    if (String(url).includes('/instances?per_page=100&status=running')) {
      const running = { ...completeInstance(1), status: 'running' };
      return new Response(JSON.stringify({ success: true, result: [running], result_info: { count: 1, total_count: 1 } }), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (String(url).includes('/instances?per_page=100&status=')) {
      return new Response(JSON.stringify({ success: true, result: [], result_info: { count: 0, total_count: 0 } }), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    return persistentMismatchFetch(url, options);
  };
  await assert.rejects(() => runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl: unsafeActiveFetch,
    now: new Date(until),
    workflowActivatedOn: '2026-12-20T02:30:00.000Z'
  }), /status-filtered active Workflow instances do not match/u);
});

test('re-reads the natural current-day list after status lists when a Cron starts between GET snapshots', async () => {
  const analytics = graphqlResponse({
    workflowCpuRequestsPerGroup: 45,
    workflowCpuEventType: 'worker_rpc'
  });
  let scheduledQueryIndex = 0;
  let instanceCalls = 0;
  const runningInventory = activeRustyWorkflow({
    instances: {
      queued: 0, running: 1, paused: 0, waiting: 0, errored: 0,
      complete: 0, terminated: 0, unknown: 0, waitingForPause: 0, rollingBack: 0
    }
  });
  const runningInstance = completeInstance(2, '2026-12-22T00:45:00.000Z', { status: 'running' });
  const fetchImpl = async (url, options) => {
    const urlText = String(url);
    if (urlText.endsWith('/graphql')) {
      const request = JSON.parse(options.body);
      if (request.query.includes('workersInvocationsScheduled')) {
        const allGroups = analytics.data.viewer.accounts[0].workersInvocationsScheduled;
        const groups = allGroups.slice(scheduledQueryIndex * 48, (scheduledQueryIndex + 1) * 48);
        scheduledQueryIndex += 1;
        return new Response(JSON.stringify({
          errors: null,
          data: { viewer: { accounts: [{ workersInvocationsScheduled: groups }] } }
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify(analytics), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (urlText.endsWith('/settings')) {
      return new Response(JSON.stringify(workerSettingsResponse()), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (urlText.endsWith('/workflows?per_page=100')) {
      return new Response(JSON.stringify(runningInventory), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    if (urlText.includes('/instances?per_page=100&status=')) {
      const status = new URL(urlText).searchParams.get('status');
      const result = status === 'running' ? [runningInstance] : [];
      return new Response(JSON.stringify({
        success: true, result, result_info: { count: result.length, total_count: result.length }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (urlText.includes('/instances?')) {
      instanceCalls += 1;
      // The natural Cron starts after the third current-day snapshot but before
      // the final read. The status-filtered running list sees it first.
      const instances = instanceCalls <= 3
        ? [completeInstance(1)]
        : [completeInstance(1), runningInstance];
      return new Response(JSON.stringify(workflowInstancesResponse(instances)), {
        status: 200, headers: { 'content-type': 'application/json' }
      });
    }
    throw new Error('Unexpected read-only Cloudflare request: ' + urlText);
  };

  const result = await runCloudflareFreeReserveCheck({
    token: 'test-token',
    accountId: 'test-account',
    fetchImpl,
    now: new Date(until),
    workflowActivatedOn: '2026-12-20T02:30:00.000Z',
    sleep: async () => {}
  });
  assert.equal(instanceCalls, 4);
  assert.equal(result.workflowActiveCountReconciliation.source,
    'complete-status-filtered-instance-lists-after-current-day-refresh');
  assert.deepEqual(result.workflowActiveCountReconciliation.verifiedCounts, {
    queued: 0, running: 1, waiting: 0
  });
  assert.equal(result.accountWideWorkflowInstancesToday, 2);
  assert.equal(result.accountWideWorkflowStepsUsedTodayEstimated, 98);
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


test('post-activation Free reserve report explicitly proves the Rusty Workflow resource is present', () => {
  const result = withWorkflowResourceVerification({
    expectedWorkflowPresent: true,
    activeWorkflowCount: 1
  }, '2026-12-23T03:00:00.000Z');
  assert.equal(result.workflowResourceVerified, true);
  assert.equal(result.workflowActivationPhase, 'post-activation');
  assert.equal(result.activeWorkflowCount, 1);
});

test('post-activation Free reserve report fails closed when the Rusty Workflow resource is absent', () => {
  assert.throws(() => withWorkflowResourceVerification({
    expectedWorkflowPresent: false,
    activeWorkflowCount: 0
  }, '2026-12-23T03:00:00.000Z'), /did not verify the exact Rusty Workflow resource/);
});

test('pre-activation Free reserve report verifies resource presence without treating creation as activation', () => {
  const result = withWorkflowResourceVerification({
    expectedWorkflowPresent: true,
    activeWorkflowCount: 0
  }, null);
  assert.equal(result.workflowResourceVerified, true);
  assert.equal(result.workflowActivationPhase, 'pre-activation');
});
