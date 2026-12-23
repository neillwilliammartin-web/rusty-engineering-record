import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createWorker } from '../../src/worker/index.js';
import { OFFICIAL_CRON } from '../../src/worker/scheduled-handler.js';

test('Workflow-required Cron path starts the Workflow without a second PostHog report', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (...args) => { requests.push(args); return { ok: true }; };
  try {
    const created = [];
    const pending = [];
    const app = createWorker({
      createRuntime: async () => { throw new Error('Workflow mode must not construct the legacy runtime'); },
      logger: { info() {} }
    });
    const env = {
      RUSTY_WORKFLOW_REQUIRED: 'true',
      POSTHOG_PROJECT_API_KEY: 'test-project-token',
      RUSTY_RESEARCH_WORKFLOW: {
        async create({ id }) { created.push(id); return { id }; },
        async get(id) { return { id, async status() { return { status: 'running' }; } }; }
      }
    };
    const result = await app.scheduled({
      cron: OFFICIAL_CRON,
      scheduledTime: Date.parse('2026-12-23T17:15:00.000Z')
    }, env, { waitUntil(promise) { pending.push(promise); } });

    assert.equal(result.action, 'workflow-started');
    assert.equal(created.length, 1);
    assert.equal(pending.length, 1);
    await Promise.all(pending);
    assert.equal(requests.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Worker and Workflow entrypoints do not statically import PostHog telemetry', async () => {
  const workerSource = await readFile(new URL('../../src/worker/index.js', import.meta.url), 'utf8');
  const workflowSource = await readFile(new URL('../../src/worker/research-workflow-entrypoint.js', import.meta.url), 'utf8');
  assert.equal(workerSource.includes("from './posthog-telemetry.js'"), false);
  assert.equal(workflowSource.includes("from './posthog-telemetry.js'"), false);
  assert.equal(workerSource.includes("import('./posthog-telemetry.js')"), true);
  assert.equal(workflowSource.includes("import('./posthog-telemetry.js')"), true);
});
