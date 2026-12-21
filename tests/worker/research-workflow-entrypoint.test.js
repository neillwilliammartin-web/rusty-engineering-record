import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRustyResearchWorkflowClass } from '../../src/worker/research-workflow-entrypoint.js';

test('Cloudflare Workflow adapter forwards the durable event, step and bound environment', async () => {
  const calls = [];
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
  const WorkflowClass = createRustyResearchWorkflowClass(WorkflowEntrypointStub, runner);
  assert.equal(WorkflowClass.name, 'RustyResearchWorkflow');

  const ctx = { invocation: 'cloudflare-context' };
  const env = { DB: { binding: 'isolated-test' } };
  const event = { payload: { heartbeatId: 'workflow-test-1' } };
  const step = { do() {} };
  const instance = new WorkflowClass(ctx, env);
  const result = await instance.run(event, step);

  assert.deepEqual(result, { status: 'complete', heartbeatId: 'workflow-test-1' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].event, event);
  assert.equal(calls[0].step, step);
  assert.equal(calls[0].env, env);
});

test('Workflow adapter rejects a missing platform base or runner', () => {
  assert.throws(() => createRustyResearchWorkflowClass(null), /WorkflowEntrypoint base class/u);
  assert.throws(() => createRustyResearchWorkflowClass(class {}, null), /WorkflowEntrypoint base class/u);
});

test('offline Workflow bundle config declares no remote resources or automatic triggers', async () => {
  const config = await readFile(new URL('../../wrangler.research-workflow-offline.jsonc', import.meta.url), 'utf8');
  assert.match(config, /rusty-research-workflow-offline/u);
  assert.match(config, /src\/worker\/workflow-candidate-entry\.js/u);
  assert.match(config, /"exports"\s*:/u);
  assert.match(config, /"type"\s*:\s*"workflow"/u);
  assert.match(config, /"steps"\s*:\s*46/u,
    'the offline export reserves one platform initialization step plus 45 envelope work units');
  assert.doesNotMatch(config, /"(?:workflows|triggers|d1_databases|kv_namespaces|ai|routes|services)"\s*:/u);
  assert.doesNotMatch(config, /MOLTBOOK_API_KEY|CLOUDFLARE_API_TOKEN|database_id|workers\.dev/u);
});
