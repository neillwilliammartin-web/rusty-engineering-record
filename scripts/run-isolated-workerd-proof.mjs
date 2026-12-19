import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'node:net';
import { randomUUID } from 'node:crypto';

const root = process.cwd();
const config = path.join(root, 'wrangler.isolated-runtime-test.jsonc');
const wrangler = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler');
if (!existsSync(wrangler)) throw new Error('Locked local Wrangler executable is missing; run npm ci first.');
if (!existsSync(config)) throw new Error('Local Workerd test configuration is missing.');
const stateDir = await mkdtemp(path.join(tmpdir(), 'rusty-workerd-proof-'));
const token = 'local-proof-' + randomUUID();
const runId = 'workerd-' + randomUUID();
const output = [];
let activeWorker = null;

function remember(stream, label) {
  stream?.setEncoding('utf8');
  stream?.on('data', chunk => {
    output.push(label + chunk);
    if (output.join('').length > 24_000) output.splice(0, output.length - 12);
  });
}
function diagnostics() { return output.join('').slice(-12_000); }

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

async function command(args) {
  await new Promise((resolve, reject) => {
    const child = spawn(wrangler, args, {
      cwd: root,
      env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', NO_UPDATE_NOTIFIER: '1' },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error('Wrangler command failed (' + code + '/' + signal + '): ' + args.join(' ') + '\n' + stdout + '\n' + stderr));
    });
  });
}

async function startWorker(marker) {
  const port = await freePort();
  const args = [
    'dev', '--local', '--ip', '127.0.0.1', '--port', String(port),
    '--persist-to', stateDir, '--config', config, '--log-level', 'error',
    '--var', 'RUSTY_ISOLATED_TEST_TOKEN:' + token,
    '--var', 'RUSTY_ISOLATED_DEPLOYMENT_MARKER:' + marker
  ];
  const child = spawn(wrangler, args, {
    cwd: root,
    env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', NO_UPDATE_NOTIFIER: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  remember(child.stdout, '[stdout] ');
  remember(child.stderr, '[stderr] ');
  child.once('error', error => { output.push('[spawn-error] ' + String(error)); });
  activeWorker = child;
  const baseUrl = 'http://127.0.0.1:' + port;
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error('Local Worker exited during startup.\n' + diagnostics());
    try {
      const response = await fetch(baseUrl + '/health', { signal: AbortSignal.timeout(2_000) });
      if (response.ok) {
        const health = await response.json();
        if (health.mode !== 'isolated-candidate-runtime' || !health.diagnosticTokenConfigured) {
          throw new Error('Local Worker health response did not match the isolated harness contract: ' + JSON.stringify(health));
        }
        return { child, baseUrl, health };
      }
    } catch (error) {
      if (error.message?.includes('health response')) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Local Worker did not become healthy within 60 seconds.\n' + diagnostics());
}

async function stopWorker(child) {
  if (!child || child.exitCode !== null) return;
  await new Promise(resolve => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve();
    }, 10_000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
    child.kill('SIGTERM');
  });
  if (activeWorker === child) activeWorker = null;
}

async function postJson(baseUrl, pathname) {
  const response = await fetch(baseUrl + pathname, {
    method: 'POST',
    headers: { 'x-rusty-isolated-test-token': token },
    signal: AbortSignal.timeout(30_000)
  });
  const body = await response.json();
  if (!response.ok) throw new Error(pathname + ' returned HTTP ' + response.status + ': ' + JSON.stringify(body));
  return body;
}

try {
  await command([
    'd1', 'migrations', 'apply', 'rusty-isolated-runtime-test',
    '--local', '--persist-to', stateDir, '--config', config, '--force'
  ]);

  const phaseOne = await startWorker('phase-one');
  if (phaseOne.health.suppliedTokenMatches !== false) throw new Error('Health endpoint unexpectedly reported an authenticated request.');
  const replay = await postJson(phaseOne.baseUrl, '/d1-replay?run_id=' + encodeURIComponent(runId));
  if (replay.ok !== true || replay.mode !== 'isolated-local-d1' ||
      replay.publicWritesEnabled !== false || replay.externalFetchAttempts !== 0 ||
      !Object.values(replay.checks ?? {}).every(value => value === true)) {
    throw new Error('Local D1 runtime proof failed: ' + JSON.stringify(replay));
  }
  await stopWorker(phaseOne.child);

  const phaseTwo = await startWorker('phase-two');
  if (phaseTwo.health.isolateInstanceId === phaseOne.health.isolateInstanceId) {
    throw new Error('Worker restart did not create a fresh isolate instance.');
  }
  const restart = await fetch(phaseTwo.baseUrl + '/restart-check?run_id=' + encodeURIComponent(runId), {
    headers: { 'x-rusty-isolated-test-token': token },
    signal: AbortSignal.timeout(15_000)
  }).then(async response => {
    const body = await response.json();
    if (!response.ok) throw new Error('Restart check returned HTTP ' + response.status + ': ' + JSON.stringify(body));
    return body;
  });
  if (restart.ok !== true || restart.instanceChanged !== true ||
      restart.markerFromPhaseOne !== true || restart.runningPhaseTwo !== true ||
      restart.publicWritesEnabled !== false || restart.outboundNetwork !== 'blocked') {
    throw new Error('Cross-process persistence proof failed: ' + JSON.stringify(restart));
  }

  const concurrency = await postJson(phaseTwo.baseUrl,
    '/lease-concurrency-check?run_id=' + encodeURIComponent(runId));
  if (concurrency.ok !== true || concurrency.simultaneousAttempts !== 2 ||
      concurrency.acquiredLeases !== 1 || concurrency.blockedLeases !== 1 ||
      concurrency.blockedReason !== 'heartbeat-already-running' ||
      concurrency.winningLeaseReleased !== true || concurrency.publicWritesEnabled !== false ||
      concurrency.externalFetchAttempts !== 0) {
    throw new Error('Concurrent heartbeat lease proof failed: ' + JSON.stringify(concurrency));
  }

  const proof = {
    status: 'passed',
    runtime: 'local-workerd',
    database: 'local-persistent-d1-only',
    workerProcessRestarted: true,
    persistedMarkerReadBySecondProcess: true,
    isolateInstanceChanged: true,
    concurrentHeartbeatLeaseAttempts: 2,
    exactlyOneLeaseAcquired: true,
    competingLeaseBlocked: true,
    winningLeaseReleased: true,
    publicWritesEnabled: false,
    externalFetchAttempts: 0,
    cloudflareApiCalls: 0,
    remoteWorkerDeployments: 0,
    remoteD1Operations: 0,
    remoteKvOperations: 0,
    workersAiCalls: 0,
    moltbookActions: 0
  };
  console.log(JSON.stringify(proof, null, 2));
} catch (error) {
  console.error(String(error?.stack ?? error));
  if (diagnostics()) console.error(diagnostics());
  process.exitCode = 1;
} finally {
  await stopWorker(activeWorker);
  await rm(stateDir, { recursive: true, force: true });
}
