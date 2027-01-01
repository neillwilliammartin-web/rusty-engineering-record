import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRustyResearchWorkflowClass } from '../../src/worker/research-workflow-entrypoint.js';

test('Cloudflare Workflow adapter forwards the durable event, step and bound environment', async () => {
  const calls = [];
  const stepCalls = [];
  const reports = [];
  class WorkflowEntrypointStub {
    constructor(ctx, env) {
      this.ctx = ctx;
      this.env = env;
    }
  }
  const runner = async (input) => {
    calls.push(input);
    return { status: 'complete', heartbeatId: input.event.payload.heartbeatId };
  };
  const reporter = async input => { reports.push(input); };
  const WorkflowClass = createRustyResearchWorkflowClass(WorkflowEntrypointStub, runner, reporter);
  assert.equal(WorkflowClass.name, 'RustyResearchWorkflow');

  const ctx = { invocation: 'cloudflare-context' };
  const env = { DB: { binding: 'isolated-test' } };
  const event = { payload: { heartbeatId: 'workflow-test-1' } };
  const step = { async do(name, options, callback) { stepCalls.push({ name, options }); return callback(); } };
  const instance = new WorkflowClass(ctx, env);
  const result = await instance.run(event, step);

  assert.deepEqual(result, { status: 'complete', heartbeatId: 'workflow-test-1' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].event, event);
  assert.equal(calls[0].step, step);
  assert.equal(calls[0].env, env);
  assert.equal(stepCalls.length, 1);
  assert.match(stepCalls[0].name, /posthog-summary/u);
  assert.equal(stepCalls[0].options.retries.limit, 0);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].result.workflowResult, true);
  assert.equal(reports[0].result.heartbeatId, 'workflow-test-1');
});

test('Workflow entrypoint does not statically load the full heartbeat runtime', async () => {
  const source = await readFile(new URL('../../src/worker/research-workflow-entrypoint.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from ['"]\.\/research-workflow-instance\.js['"]/u);
  assert.match(source, /import\(['"]\.\/research-workflow-instance\.js['"]\)/u);
});

test('Workflow adapter rejects a missing platform base or runner', () => {
  assert.throws(() => createRustyResearchWorkflowClass(null), /WorkflowEntrypoint base class/u);
  assert.throws(() => createRustyResearchWorkflowClass(class {}, 42), /WorkflowEntrypoint base class/u);
});

test('offline Workflow bundle config declares no remote resources or automatic triggers', async () => {
  const config = await readFile(new URL('../../wrangler.research-workflow-offline.jsonc', import.meta.url), 'utf8');
  assert.match(config, /rusty-research-workflow-offline/u);
  assert.match(config, /src\/worker\/research-workflow-worker\.js/u);
  assert.doesNotMatch(config, /"(?:exports|workflows|triggers|d1_databases|kv_namespaces|ai|routes|services)"\s*:/u,
    'the offline bundle proof must not declare a Workflow resource or remote binding');
  assert.doesNotMatch(config, /MOLTBOOK_API_KEY|CLOUDFLARE_API_TOKEN|database_id|workers\.dev/u);
});



test('48-slot entrypoint accounting includes PostHog for successful, status-only and failed runs', async () => {
  const { HEARTBEAT_DURABLE_STEP_ADMISSION_LIMITS: limits } =
    await import('../../src/worker/workflow-step-admission.js');
  class WorkflowEntrypointStub {
    constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  }

  const runCohort = async ({ mixed = false } = {}) => {
    const reports = [];
    const WorkflowClass = createRustyResearchWorkflowClass(
      WorkflowEntrypointStub,
      async ({ event, step }) => {
        const slot = Number(event.payload.heartbeatId.slice(-2));
        const statusOnly = mixed && slot === 1;
        const failing = mixed && slot === 2;
        const instanceSteps = statusOnly ? 1 : limits.maxDurableStepsPerHeartbeat;
        for (let index = 0; index < instanceSteps; index += 1) {
          await step.do('instance:' + event.payload.heartbeatId + ':' + index, {}, async () => index);
        }
        if (failing) throw new Error('offline slot failure');
        return {
          status: statusOnly ? 'status-only' : 'complete',
          heartbeatId: event.payload.heartbeatId,
          executedSteps: instanceSteps
        };
      },
      async input => { reports.push(input); return true; }
    );

    let dailySteps = 0;
    let statusOnlyCount = 0;
    let failureCount = 0;
    for (let slot = 1; slot <= 48; slot += 1) {
      const heartbeatId = 'rusty-accounting-slot-' + String(slot).padStart(2, '0');
      const calls = [];
      const step = {
        async do(name, options, callback) {
          calls.push({ name, options });
          return callback();
        }
      };
      const workflow = new WorkflowClass({}, {});
      const event = {
        payload: {
          heartbeatId,
          scheduledAt: '2027-01-01T00:00:00.000Z'
        }
      };
      if (mixed && slot === 2) {
        await assert.rejects(workflow.run(event, step), /offline slot failure/u);
        failureCount += 1;
      } else {
        const result = await workflow.run(event, step);
        if (result.status === 'status-only') statusOnlyCount += 1;
      }
      const summaryCalls = calls.filter(call => call.name.endsWith(':posthog-summary'));
      assert.equal(summaryCalls.length, 1,
        'every natural slot, including a failed run, must persist exactly one PostHog summary step');
      assert.equal(calls.length, (mixed && slot === 1 ? 1 : limits.maxDurableStepsPerHeartbeat) + 1,
        'the separate summary must be counted after all instance durable steps');
      dailySteps += calls.length;
    }
    assert.equal(reports.length, 48);
    return { dailySteps, statusOnlyCount, failureCount };
  };

  const ceiling = await runCohort();
  assert.equal(ceiling.dailySteps, 48 * (limits.maxDurableStepsPerHeartbeat + 1));
  assert.equal(ceiling.dailySteps, limits.maxDailySteps);
  assert.equal(limits.dailyWorkingSteps, 2_250);
  assert.equal(limits.dailyHeadroom, 42);

  const mixed = await runCohort({ mixed: true });
  assert.equal(mixed.statusOnlyCount, 1);
  assert.equal(mixed.failureCount, 1);
  assert.equal(mixed.dailySteps, 47 * (limits.maxDurableStepsPerHeartbeat + 1) + 2);
  assert.ok(mixed.dailySteps <= limits.maxDailySteps);
});

test('Workflow adapter reports one failure summary then preserves the original failure', async () => {
  class WorkflowEntrypointStub { constructor(ctx, env) { this.env = env; } }
  const error = Object.assign(new Error('private failure'), { code: 'RST-RUN-001' });
  const reports = [];
  const step = { async do(_name, _options, callback) { return callback(); } };
  const WorkflowClass = createRustyResearchWorkflowClass(WorkflowEntrypointStub, async () => { throw error; }, async input => { reports.push(input); return false; });
  const instance = new WorkflowClass({}, { POSTHOG_PROJECT_API_KEY: 'test' });
  await assert.rejects(instance.run({ payload: { heartbeatId: 'rusty-online-failure', scheduledAt: '2026-12-22T12:15:00.000Z' } }, step), /private failure/u);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].error, error);
  assert.equal(reports[0].result, null);
});


test('default Workflow runner is lazy-loaded only when the Workflow starts', async () => {
  let loads = 0;
  const calls = [];
  class WorkflowEntrypointStub {
    constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  }
  const runner = async input => {
    calls.push(input);
    return { status: 'complete', heartbeatId: input.event.payload.heartbeatId };
  };
  const WorkflowClass = createRustyResearchWorkflowClass(
    WorkflowEntrypointStub,
    null,
    async () => true,
    async () => {
      loads += 1;
      return runner;
    }
  );
  assert.equal(loads, 0, 'creating the Worker class must not load the large heartbeat runtime');
  const instance = new WorkflowClass({}, { DB: { binding: 'deferred-test' } });
  assert.equal(loads, 0, 'constructing a Workflow instance must not load the large heartbeat runtime');
  const event = { payload: { heartbeatId: 'lazy-workflow-runner-test' } };
  const step = { async do(_name, _options, callback) { return callback(); } };
  const result = await instance.run(event, step);
  assert.equal(loads, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].event, event);
  assert.equal(result.heartbeatId, 'lazy-workflow-runner-test');
});

test('default PostHog reporter is lazy-loaded inside the Workflow runtime', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return { ok: true };
  };
  try {
    class WorkflowEntrypointStub {
      constructor(ctx, env) { this.ctx = ctx; this.env = env; }
    }
    const WorkflowClass = createRustyResearchWorkflowClass(
      WorkflowEntrypointStub,
      async ({ event }) => ({ status: 'complete', heartbeatId: event.payload.heartbeatId })
    );
    const instance = new WorkflowClass({}, { POSTHOG_PROJECT_API_KEY: 'test-project-token' });
    const step = { async do(_name, _options, callback) { return callback(); } };
    await instance.run({
      payload: {
        heartbeatId: 'lazy-posthog-workflow-test',
        scheduledAt: '2026-12-23T17:15:00.000Z'
      }
    }, step);

    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'https://eu.i.posthog.com/capture/');
    assert.equal(JSON.parse(requests[0].options.body).event, 'rusty_heartbeat_summary');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
