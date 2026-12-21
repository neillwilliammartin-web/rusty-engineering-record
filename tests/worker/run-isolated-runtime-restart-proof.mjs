import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, resolve } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';

const root = process.cwd();
const stateDir = resolve(process.env.RUSTY_LOCAL_RUNTIME_STATE || '.tmp/rusty-local-runtime-state');
const token = 'local-restart-proof-only';
const runId = 'local-restart-' + randomUUID().replaceAll('-', '').slice(0, 24);
const baseUrl = 'http://127.0.0.1:8787';
const configs = [
  resolve(root, '.github/configs/wrangler.local-runtime-phase-one.jsonc'),
  resolve(root, '.github/configs/wrangler.local-runtime-phase-two.jsonc')
];

for (const path of configs) {
  const config = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(config.workers_dev, false, 'local proof must not expose a workers.dev Worker');
  assert.equal(config.preview_urls, false, 'local proof must not expose preview URLs');
  assert.equal(config.vars.RUSTY_PUBLIC_ACTIONS_ENABLED, 'false');
  assert.equal(config.vars.RUSTY_ISOLATED_NO_NETWORK, 'true');
  assert.equal(config.d1_databases?.length, 1);
  assert.equal(config.d1_databases[0].database_name, 'rusty-local-restart-proof');
  assert.equal(config.d1_databases[0].database_id, '00000000-0000-4000-8000-000000000001');
  assert.equal(config.kv_namespaces?.length, 1);
  assert.equal(config.kv_namespaces[0].id, '00000000000000000000000000000001');
  assert.equal(config.ai, undefined, 'local proof must not bind Workers AI');
  assert.equal(config.triggers?.crons, undefined, 'local proof must not schedule heartbeats');
  assert.equal(config.routes, undefined, 'local proof must not configure routes');
  assert.equal(config.workers_dev, false);
}
assert.equal(process.env.CLOUDFLARE_API_TOKEN || '', '', 'Cloudflare API token must be absent');
assert.equal(process.env.CLOUDFLARE_ACCOUNT_ID || '', '', 'Cloudflare account ID must be absent');
mkdirSync(stateDir, { recursive: true });

let activeChild;
const logs = [];
function startWorker(config) {
  const executable = resolve(root, 'node_modules/wrangler/bin/wrangler.js');
  const child = spawn(process.execPath, [
    executable, 'dev', '--local', '--config', config,
    '--persist-to', stateDir, '--ip', '127.0.0.1', '--port', '8787',
    '--log-level', 'error'
  ], {
    cwd: root,
    env: {
      ...process.env,
      CLOUDFLARE_API_TOKEN: '',
      CLOUDFLARE_ACCOUNT_ID: '',
      WRANGLER_SEND_METRICS: 'false',
      CI: 'true'
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32'
  });
  child.stdout.on('data', chunk => logs.push(String(chunk)));
  child.stderr.on('data', chunk => logs.push(String(chunk)));
  child.on('error', error => logs.push(String(error)));
  activeChild = child;
  return child;
}

async function waitForHealth(child, phase) {
  const deadline = Date.now() + 45_000;
  let lastError = 'Worker did not start';
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error('Local Worker exited during ' + phase + ': ' + logs.join('').slice(-12000));
    }
    try {
      const response = await fetch(baseUrl + '/health', { signal: AbortSignal.timeout(1500) });
      if (response.ok) {
        const body = await response.json();
        assert.equal(body.mode, 'isolated-candidate-runtime');
        assert.equal(body.scheduled, false);
        assert.equal(body.deploymentMarker, phase);
        return body;
      }
      lastError = 'health returned HTTP ' + response.status;
    } catch (error) {
      lastError = String(error?.message ?? error);
    }
    await delay(300);
  }
  throw new Error('Local Worker failed health check during ' + phase + ': ' + lastError + '\n' + logs.join('').slice(-12000));
}

async function stopWorker(child) {
  if (!child || child.exitCode !== null) return;
  const exited = new Promise(resolveExit => child.once('exit', resolveExit));
  try {
    if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGTERM');
    else child.kill('SIGTERM');
  } catch {}
  const stopped = await Promise.race([exited.then(() => true), delay(10_000).then(() => false)]);
  if (!stopped) {
    try {
      if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGKILL');
      else child.kill('SIGKILL');
    } catch {}
    await exited;
  }
}

try {
  const first = startWorker(configs[0]);
  const firstHealth = await waitForHealth(first, 'phase-one');
  const writeResponse = await fetch(baseUrl + '/d1-replay?run_id=' + encodeURIComponent(runId), {
    method: 'POST',
    headers: { 'x-rusty-isolated-test-token': token },
    signal: AbortSignal.timeout(20_000)
  });
  const writeResult = await writeResponse.json();
  assert.equal(writeResponse.status, 200, JSON.stringify(writeResult));
  assert.equal(writeResult.ok, true, JSON.stringify(writeResult));
  assert.equal(writeResult.publicWritesEnabled, false);
  assert.equal(writeResult.externalFetchAttempts, 0);
  assert.ok(Object.values(writeResult.checks).length > 0);
  assert.ok(Object.values(writeResult.checks).every(value => value === true));
  assert.equal(writeResult.isolateInstanceId, firstHealth.isolateInstanceId);

  await stopWorker(first);
  activeChild = null;

  const second = startWorker(configs[1]);
  const secondHealth = await waitForHealth(second, 'phase-two');
  assert.notEqual(secondHealth.isolateInstanceId, firstHealth.isolateInstanceId,
    'second phase must run in a fresh Worker process/isolate');

  const readResponse = await fetch(baseUrl + '/restart-check?run_id=' + encodeURIComponent(runId), {
    method: 'GET',
    headers: { 'x-rusty-isolated-test-token': token },
    signal: AbortSignal.timeout(10_000)
  });
  const readResult = await readResponse.json();
  assert.equal(readResponse.status, 200, JSON.stringify(readResult));
  assert.equal(readResult.ok, true, JSON.stringify(readResult));
  assert.equal(readResult.mode, 'isolated-restart-persistence');
  assert.equal(readResult.markerStatus, 'completed');
  assert.equal(readResult.markerChecksPassed, true);
  assert.equal(readResult.markerFromPhaseOne, true);
  assert.equal(readResult.runningPhaseTwo, true);
  assert.equal(readResult.instanceChanged, true);
  assert.equal(readResult.publicWritesEnabled, false);
  assert.equal(readResult.outboundNetwork, 'blocked');

  console.log(JSON.stringify({
    ok: true,
    proof: 'isolated-worker-process-restart-and-d1-persistence',
    runId,
    phaseOneInstanceId: firstHealth.isolateInstanceId,
    phaseTwoInstanceId: secondHealth.isolateInstanceId,
    persistedMarkerId: readResult.markerId,
    checks: writeResult.checks,
    publicWritesEnabled: false,
    outboundNetwork: 'blocked',
    cloudflareApiCalls: 0,
    remoteD1Operations: 0,
    remoteKvOperations: 0,
    workersAiCalls: 0,
    productionWorkerDeployments: 0
  }, null, 2));
} finally {
  await stopWorker(activeChild);
}
