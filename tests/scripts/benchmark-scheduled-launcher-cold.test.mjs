import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('cold scheduled launcher measures module import and first Workflow-backed invocation offline', () => {
  const script = fileURLToPath(new URL('../../scripts/benchmark-scheduled-launcher-cold.mjs', import.meta.url));
  const child = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    timeout: 20_000,
    env: {
      ...process.env,
      CLOUDFLARE_API_TOKEN: '',
      CLOUDFLARE_ACCOUNT_ID: '',
      MOLTBOOK_API_KEY: '',
      MOLTBOOK_API_TOKEN: ''
    }
  });

  assert.equal(child.error, undefined, child.error?.message);
  assert.equal(child.status, 0, child.stderr);
  const result = JSON.parse(child.stdout);
  assert.equal(result.evidenceClass, 'offline-node-cold-start-microbenchmark');
  assert.equal(result.liveCredentialsAvailable, false);
  assert.equal(result.externalNetworkUsed, false);
  assert.equal(result.productionResourcesTouched, false);
  assert.equal(result.d1Reads, 1);
  assert.equal(result.workflowCreates, 1);
  assert.equal(result.waitUntilCallbacks, 1);
  assert.equal(result.heartbeatId, 'rusty-online-20261226001500000');
  assert.equal(result.action, 'workflow-started');
  assert.ok(Number.isFinite(result.moduleImportCpuUs) && result.moduleImportCpuUs >= 0);
  assert.ok(Number.isFinite(result.firstInvocationCpuUs) && result.firstInvocationCpuUs >= 0);
  assert.ok(Number.isFinite(result.totalMeasuredCpuUs) && result.totalMeasuredCpuUs >= 0);
});
