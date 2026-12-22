import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateCloudflareFreeReserve,
  runCloudflareFreeReserveCheck
} from '../../scripts/verify-rusty-d1-free-reserve.mjs';

const since = '2026-12-22T00:00:00.000Z';
const until = '2026-12-22T02:30:00.000Z';

function graphqlResponse({
  neurons = 250.4,
  requests = [95],
  workflowSteps = [0],
  otherWorkflowEvents = []
} = {}) {
  return {
    errors: null,
    data: {
      viewer: {
        accounts: [{
          aiInferenceAdaptiveGroups: [{ sum: { totalNeurons: neurons } }],
          workersInvocationsAdaptive: requests.map(value => ({ sum: { requests: value } })),
          workflowStepGroups: [
            ...workflowSteps.map(count => ({ count, dimensions: { eventType: 'STEP_START' } })),
            ...otherWorkflowEvents.map(({ count, eventType }) => ({
              count, dimensions: { eventType }
            }))
          ]
        }]
      }
    }
  };
}

function workflowResponse(workflows = [{
  name: 'rusty-diagnostics-workflow-20261125',
  script_deleted: true,
  instances: { total: 0, queued: 0, running: 0, waiting: 0, errored: 0, complete: 0, terminated: 0 }
}]) {
  return {
    success: true,
    result: workflows,
    result_info: { total_count: workflows.length }
  };
}

function evaluate(overrides = {}) {
  return evaluateCloudflareFreeReserve({
    graphqlResponse: graphqlResponse(),
    workflowResponse: workflowResponse(),
    since,
    until,
    ...overrides
  });
}

test('accepts account-wide AI, Worker request and Workflow usage with protected Free reserves', () => {
  const result = evaluate();
  assert.equal(result.accountWideWorkersAiNeurons, 250.4);
  assert.equal(result.protectedWorkersAiNeuronReserve, 3_179);
  assert.equal(result.accountWideWorkersRequests, 95);
  assert.equal(result.protectedWorkersRequestReserve, 25_000);
  assert.equal(result.accountWideWorkflowStepsUsedToday, 0);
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

test('sums every account-wide Workers AI, Worker request and Workflow step analytics group', () => {
  const result = evaluate({
    graphqlResponse: graphqlResponse({
      neurons: 100.25, requests: [100, 200, 300], workflowSteps: [20, 30, 40]
    })
  });
  assert.equal(result.accountWideWorkersAiNeurons, 100.25);
  assert.equal(result.accountWideWorkersRequests, 600);
  assert.equal(result.accountWideWorkflowStepsUsedToday, 90);
  assert.equal(result.projectedWorkflowStepsToday, 2_025);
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

test('fails closed when existing Workflow steps leave insufficient account-wide headroom', () => {
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ workflowSteps: [500] })
  }), /Workflow steps used today/);
});

test('counts only STEP_START events and ignores Workflow lifecycle, success and retry events', () => {
  const result = evaluate({
    graphqlResponse: graphqlResponse({
      workflowSteps: [20, 30],
      otherWorkflowEvents: [
        { count: 400, eventType: 'WORKFLOW_START' },
        { count: 800, eventType: 'STEP_SUCCESS' },
        { count: 50, eventType: 'ATTEMPT_START' },
        { count: 25, eventType: 'ROLLBACK_STEP_START' }
      ]
    })
  });
  assert.equal(result.accountWideWorkflowStepsUsedToday, 50);
  assert.equal(result.projectedWorkflowStepsToday, 1_985);
});

test('fails closed when a Workflow analytics group omits its event type', () => {
  const malformed = graphqlResponse();
  malformed.data.viewer.accounts[0].workflowStepGroups[0].dimensions = {};
  assert.throws(() => evaluate({ graphqlResponse: malformed }), /event-type dimensions/);
});

test('projects only the remaining natural Cron steps for the current UTC day', () => {
  const result = evaluate({
    until: '2026-12-22T12:20:00.000Z',
    graphqlResponse: graphqlResponse({ workflowSteps: [1_000] })
  });
  assert.equal(result.remainingHeartbeatsToday, 23);
  assert.equal(result.plannedRemainingStepsToday, 1_035);
  assert.equal(result.projectedWorkflowStepsToday, 2_035);
});

test('fails closed when Workflow step analytics are missing or truncated', () => {
  const missing = graphqlResponse();
  delete missing.data.viewer.accounts[0].workflowStepGroups;
  assert.throws(() => evaluate({ graphqlResponse: missing }), /Workflow step usage data is missing/);
  assert.throws(() => evaluate({
    graphqlResponse: graphqlResponse({ workflowSteps: Array.from({ length: 10000 }, () => 0) })
  }), /Workflow step usage data is missing/);
});

test('fails closed on GraphQL errors, missing account data or truncated analytics', () => {
  assert.throws(() => evaluate({
    graphqlResponse: { errors: [{ message: 'analytics permission denied' }], data: {} }
  }), /GraphQL returned errors/);
  assert.throws(() => evaluate({
    graphqlResponse: { errors: 'malformed', data: { viewer: { accounts: [] } } }
  }), /GraphQL returned errors/);
  assert.throws(() => evaluate({
    graphqlResponse: { data: { viewer: { accounts: [] } } }
  }), /exactly one account/);
  assert.throws(() => evaluate({
    graphqlResponse: {
      data: { viewer: { accounts: [{
        aiInferenceAdaptiveGroups: [{ sum: { totalNeurons: 0 } }],
        workersInvocationsAdaptive: Array.from({ length: 1_000 }, () => ({ sum: { requests: 0 } }))
      }] } }
    }
  }), /missing or may be truncated/);
});

test('fails closed when another active Workflow could consume account step allowance', () => {
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      name: 'unrelated-active-workflow',
      script_deleted: false,
      instances: {
        total: 0, queued: 0, running: 0, waiting: 0, paused: 0,
        waitingForPause: 0, rollingBack: 0, unknown: 0, errored: 0
      }
    }])
  }), /Another active Cloudflare Workflow exists/);
});

test('accepts an idle Rusty Workflow when optional state counters are omitted by Cloudflare', () => {
  const result = evaluate({
    workflowResponse: workflowResponse([{
      name: 'rusty-research-workflow',
      script_deleted: false,
      instances: { total: 0, queued: 0, running: 0, waiting: 0, errored: 0 }
    }])
  });
  assert.equal(result.activeWorkflowCount, 1);
});

test('fails closed while the Rusty Workflow has active or errored instances', () => {
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      name: 'rusty-research-workflow',
      script_deleted: false,
      instances: {
        total: 1, queued: 0, running: 1, waiting: 0, paused: 0,
        waitingForPause: 0, rollingBack: 0, unknown: 0, errored: 0
      }
    }])
  }), /active or errored instances/);
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      name: 'rusty-research-workflow',
      script_deleted: false,
      instances: {
        total: 1, queued: 0, running: 0, waiting: 0, paused: 0,
        waitingForPause: 0, rollingBack: 0, unknown: 0, errored: 1
      }
    }])
  }), /active or errored instances/);
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      name: 'rusty-research-workflow',
      script_deleted: false,
      instances: {
        total: 0, queued: 0, running: 0, waiting: 0, paused: 0,
        waitingForPause: 0, rollingBack: 0, unknown: 0
      }
    }])
  }), /invalid Workflow errored instance count/);
});

test('fails closed when a paused or transitioning Workflow instance remains', () => {
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      name: 'rusty-research-workflow',
      script_deleted: false,
      instances: {
        total: 1, queued: 0, running: 0, waiting: 0, paused: 1,
        waitingForPause: 0, rollingBack: 0, unknown: 0, errored: 0
      }
    }])
  }), /active or errored instances/);
  assert.throws(() => evaluate({
    workflowResponse: workflowResponse([{
      name: 'rusty-research-workflow',
      script_deleted: false,
      instances: {
        total: 1, queued: 0, running: 0, waiting: 0, paused: 0,
        waitingForPause: 0, rollingBack: 1, unknown: 0, errored: 0
      }
    }])
  }), /active or errored instances/);
});

test('fails closed when Workflow inventory is incomplete or malformed', () => {
  assert.throws(() => evaluate({
    workflowResponse: { success: false, result: [], result_info: { total_count: 0 } }
  }), /complete account Workflow list/);
  assert.throws(() => evaluate({
    workflowResponse: {
      success: true, result: [],
      result_info: { total_count: 1 }
    }
  }), /Workflow list is incomplete/);
});

test('performs read-only GraphQL and Workflow inventory requests for the current UTC day', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const body = url.endsWith('/graphql') ? graphqlResponse() : workflowResponse();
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
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://api.cloudflare.com/client/v4/graphql');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer test-token');
  const graphBody = JSON.parse(calls[0].options.body);
  assert.match(graphBody.query, /workflowsAdaptiveGroups/);
  assert.match(graphBody.query, /dimensions \{ eventType \}/);
  assert.doesNotMatch(graphBody.query, /filter: \{[^}]*eventType/);
  assert.match(graphBody.query, /datetimeHour_geq: \$start/);
  assert.match(graphBody.query, /datetimeHour_leq: \$end/);
  assert.equal(graphBody.variables.accountTag, 'test-account');
  assert.equal(graphBody.variables.start, since);
  assert.equal(graphBody.variables.end, until);
  assert.equal(calls[1].options.method, 'GET');
  assert.match(calls[1].url, /\/accounts\/test-account\/workflows\?per_page=100$/);
  assert.equal(result.plannedStepsPerDay, 2_160);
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
