const CLOUDFLARE_API_BASE = 'https://api.cloudflare.com/client/v4';
const EXPECTED_WORKFLOW_NAME = 'rusty-research-workflow';

export const FREE_PLAN_LIMITS = Object.freeze({
  workersAiNeuronsPerDay: 10_000,
  workersAiWorkingLimit: 6_821,
  workersRequestsPerDay: 100_000,
  workersRequestsWorkingLimit: 75_000,
  workflowStepsPerDay: 3_000,
  workflowStepsWorkingLimit: 2_400,
  workflowStepsPerHeartbeat: 45,
  heartbeatsPerDay: 48,
  workflowSubrequestsPerInstance: 50,
  workflowSubrequestsWorkingLimit: 49
});

const GRAPHQL_QUERY = `
query($accountTag: String!, $start: Time!, $end: Time!) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      aiInferenceAdaptiveGroups(
        limit: 100,
        filter: { datetime_geq: $start, datetime_lt: $end }
      ) {
        sum { totalNeurons }
      }
      workersInvocationsAdaptive(
        limit: 1000,
        filter: { datetime_geq: $start, datetime_lt: $end }
      ) {
        sum { requests }
      }
    }
  }
}`;

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

function finiteNonNegative(value, field) {
  requireCondition(typeof value === 'number' && Number.isFinite(value) && value >= 0,
    `Cloudflare returned a missing or invalid ${field} value.`);
  return value;
}

function safeInteger(value, field) {
  requireCondition(Number.isSafeInteger(value) && value >= 0,
    `Cloudflare returned a missing or invalid ${field} count.`);
  return value;
}

async function requestJson(fetchImpl, url, options, label) {
  const response = await fetchImpl(url, options);
  requireCondition(response && response.ok === true,
    `Cloudflare ${label} request failed (HTTP ${response?.status ?? 'unknown'}); Free-reserve check fails closed.`);
  return response.json();
}

function utcDayWindow(now) {
  const date = new Date(now);
  requireCondition(Number.isFinite(date.getTime()), 'Free-reserve check requires a valid current timestamp.');
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  return { since: start.toISOString(), until: date.toISOString() };
}

function readAnalytics(graphqlResponse) {
  requireCondition(Array.isArray(graphqlResponse?.errors) === false || graphqlResponse.errors.length === 0,
    'Cloudflare GraphQL returned errors; account-wide usage cannot be verified.');
  const accounts = graphqlResponse?.data?.viewer?.accounts;
  requireCondition(Array.isArray(accounts) && accounts.length === 1,
    'Cloudflare GraphQL did not return exactly one account for the reserve check.');
  const account = accounts[0];
  const aiGroups = account?.aiInferenceAdaptiveGroups;
  const requestGroups = account?.workersInvocationsAdaptive;
  requireCondition(Array.isArray(aiGroups) && aiGroups.length < 100,
    'Cloudflare Workers AI usage data is missing or may be truncated.');
  requireCondition(Array.isArray(requestGroups) && requestGroups.length < 1000,
    'Cloudflare Workers request usage data is missing or may be truncated.');

  const aiNeurons = aiGroups.reduce((total, group) =>
    total + finiteNonNegative(group?.sum?.totalNeurons, 'account-wide Workers AI neurons'), 0);
  const workerRequests = requestGroups.reduce((total, group) =>
    total + safeInteger(group?.sum?.requests, 'account-wide Workers requests'), 0);
  return { aiNeurons, workerRequests };
}

function readWorkflowReserve(workflowResponse, {
  expectedWorkflowName = EXPECTED_WORKFLOW_NAME,
  workflowStepsPerHeartbeat = FREE_PLAN_LIMITS.workflowStepsPerHeartbeat,
  heartbeatsPerDay = FREE_PLAN_LIMITS.heartbeatsPerDay
} = {}) {
  requireCondition(workflowResponse?.success === true && Array.isArray(workflowResponse.result) &&
    workflowResponse.result_info,
    'Cloudflare did not return a complete account Workflow list.');
  const total = safeInteger(workflowResponse.result_info.total_count, 'Workflow resource');
  requireCondition(total === workflowResponse.result.length,
    'Cloudflare Workflow list is incomplete; refusing to guess account step usage.');

  const active = workflowResponse.result.filter(workflow => workflow?.script_deleted !== true);
  requireCondition(active.every(workflow => workflow?.name === expectedWorkflowName),
    'Another active Cloudflare Workflow exists; account-wide step usage requires review before release.');
  for (const workflow of active) {
    const instances = workflow.instances;
    requireCondition(instances && typeof instances === 'object',
      'Cloudflare omitted Workflow instance counts; reserve check fails closed.');
    const activeCount = ['queued', 'running', 'waiting', 'paused'].reduce((sum, key) => {
      const value = instances[key] ?? 0;
      return sum + safeInteger(value, `Workflow ${key} instance`);
    }, 0);
    const errored = safeInteger(instances.errored ?? 0, 'Workflow errored instance');
    requireCondition(activeCount === 0 && errored === 0,
      'The Rusty Workflow has active or errored instances; wait for clean completion before release.');
  }

  const plannedStepsPerDay = workflowStepsPerHeartbeat * heartbeatsPerDay;
  requireCondition(plannedStepsPerDay <= FREE_PLAN_LIMITS.workflowStepsWorkingLimit &&
    plannedStepsPerDay <= FREE_PLAN_LIMITS.workflowStepsPerDay,
    'Planned Rusty Workflow steps exceed the protected Free-plan working reserve.');
  const plannedSubrequestsPerInstance = FREE_PLAN_LIMITS.workflowSubrequestsWorkingLimit;
  requireCondition(plannedSubrequestsPerInstance < FREE_PLAN_LIMITS.workflowSubrequestsPerInstance,
    'Planned Workflow subrequests do not leave a Free-plan per-instance reserve.');

  return {
    activeWorkflowCount: active.length,
    plannedStepsPerHeartbeat: workflowStepsPerHeartbeat,
    plannedStepsPerDay,
    freeWorkflowStepsPerDay: FREE_PLAN_LIMITS.workflowStepsPerDay,
    workflowStepHeadroomPerDay: FREE_PLAN_LIMITS.workflowStepsPerDay - plannedStepsPerDay,
    plannedSubrequestsPerInstance,
    freeSubrequestsPerInstance: FREE_PLAN_LIMITS.workflowSubrequestsPerInstance,
    subrequestHeadroomPerInstance: FREE_PLAN_LIMITS.workflowSubrequestsPerInstance - plannedSubrequestsPerInstance
  };
}

export function evaluateCloudflareFreeReserve({
  graphqlResponse,
  workflowResponse,
  since,
  until,
  expectedWorkflowName = EXPECTED_WORKFLOW_NAME
}) {
  const from = Date.parse(since);
  const to = Date.parse(until);
  requireCondition(Number.isFinite(from) && Number.isFinite(to) && to > from,
    'Free-reserve query window is invalid.');

  const { aiNeurons, workerRequests } = readAnalytics(graphqlResponse);
  requireCondition(aiNeurons <= FREE_PLAN_LIMITS.workersAiWorkingLimit,
    `Account-wide Workers AI usage ${aiNeurons} exceeds the protected working limit ${FREE_PLAN_LIMITS.workersAiWorkingLimit} neurons/day.`);
  requireCondition(workerRequests <= FREE_PLAN_LIMITS.workersRequestsWorkingLimit,
    `Account-wide Workers request usage ${workerRequests} exceeds the protected working limit ${FREE_PLAN_LIMITS.workersRequestsWorkingLimit} requests/day.`);

  const workflow = readWorkflowReserve(workflowResponse, { expectedWorkflowName });
  return {
    queryWindow: { from: since, to: until },
    analyticsSource: 'Cloudflare GraphQL Analytics estimate; not a billing meter',
    accountWideWorkersAiNeurons: aiNeurons,
    freeWorkersAiNeuronsPerDay: FREE_PLAN_LIMITS.workersAiNeuronsPerDay,
    protectedWorkersAiNeuronReserve: FREE_PLAN_LIMITS.workersAiNeuronsPerDay - FREE_PLAN_LIMITS.workersAiWorkingLimit,
    estimatedWorkersAiNeuronsRemaining: Math.max(0, FREE_PLAN_LIMITS.workersAiNeuronsPerDay - aiNeurons),
    accountWideWorkersRequests: workerRequests,
    freeWorkersRequestsPerDay: FREE_PLAN_LIMITS.workersRequestsPerDay,
    protectedWorkersRequestReserve: FREE_PLAN_LIMITS.workersRequestsPerDay - FREE_PLAN_LIMITS.workersRequestsWorkingLimit,
    estimatedWorkersRequestsRemaining: Math.max(0, FREE_PLAN_LIMITS.workersRequestsPerDay - workerRequests),
    ...workflow
  };
}

export async function runCloudflareFreeReserveCheck({
  token,
  accountId,
  fetchImpl = fetch,
  now = new Date(),
  expectedWorkflowName = EXPECTED_WORKFLOW_NAME
} = {}) {
  requireCondition(typeof token === 'string' && token.trim(), 'CLOUDFLARE_API_TOKEN is required.');
  requireCondition(typeof accountId === 'string' && accountId.trim(), 'CLOUDFLARE_ACCOUNT_ID is required.');
  requireCondition(typeof fetchImpl === 'function', 'fetch implementation is required.');
  const { since, until } = utcDayWindow(now);
  const headers = {
    Authorization: 'Bearer ' + token.trim(),
    'Content-Type': 'application/json'
  };
  const graphqlResponse = await requestJson(fetchImpl, CLOUDFLARE_API_BASE + '/graphql', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { accountTag: accountId.trim(), start: since, end: until }
    })
  }, 'account analytics');
  const workflowResponse = await requestJson(fetchImpl,
    CLOUDFLARE_API_BASE + '/accounts/' + encodeURIComponent(accountId.trim()) + '/workflows?per_page=100',
    { method: 'GET', headers },
    'Workflow inventory');
  return evaluateCloudflareFreeReserve({
    graphqlResponse,
    workflowResponse,
    since,
    until,
    expectedWorkflowName
  });
}

if (process.argv[1]?.endsWith('verify-rusty-cloudflare-free-reserve.mjs')) {
  const result = await runCloudflareFreeReserveCheck({
    token: process.env.CLOUDFLARE_API_TOKEN,
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID
  });
  process.stdout.write(JSON.stringify(result) + '\n');
}
