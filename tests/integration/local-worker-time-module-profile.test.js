import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const config = resolve(root, 'wrangler.time-module-profile.jsonc');

async function unusedPort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolveClose, reject) =>
    server.close(error => error ? reject(error) : resolveClose()));
  return port;
}

function cleanEnvironment() {
  const env = {
    ...process.env,
    WRANGLER_SEND_METRICS: 'false',
    NO_UPDATE_NOTIFIER: '1',
    NO_COLOR: '1'
  };
  delete env.CLOUDFLARE_API_TOKEN;
  delete env.CF_API_TOKEN;
  delete env.CLOUDFLARE_API_KEY;
  delete env.CLOUDFLARE_EMAIL;
  delete env.CLOUDFLARE_ACCOUNT_ID;
  return env;
}

function startWorker(port, persistDir) {
  const child = spawn('npx', [
    'wrangler', 'dev', '--local', '--config', config, '--persist-to', persistDir,
    '--ip', '127.0.0.1', '--port', String(port)
  ], { cwd: root, env: cleanEnvironment(), detached: true, stdio: 'ignore' });
  child.on('error', () => {});
  return child;
}

async function stopWorker(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  try { process.kill(-child.pid, 'SIGTERM'); }
  catch { child.kill('SIGTERM'); }
  const stopped = await Promise.race([
    exited.then(() => true),
    new Promise(resolveStop => setTimeout(() => resolveStop(false), 5_000))
  ]);
  if (!stopped && child.exitCode === null && child.signalCode === null) {
    try { process.kill(-child.pid, 'SIGKILL'); }
    catch { child.kill('SIGKILL'); }
    await exited;
  }
}

async function waitForHealth(port, child) {
  const deadline = Date.now() + 30_000;
  let lastError = 'Worker did not become ready';
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error('Local Wrangler Worker exited before becoming ready.');
    }
    try {
      const response = await fetch('http://127.0.0.1:' + port + '/health', {
        signal: AbortSignal.timeout(1_000)
      });
      if (response.ok) return;
      lastError = 'Health endpoint returned HTTP ' + response.status;
    } catch (error) {
      lastError = String(error?.message ?? error);
    }
    await new Promise(resolveWait => setTimeout(resolveWait, 250));
  }
  throw new Error('Local Wrangler Worker did not become ready: ' + lastError);
}

test('local Workerd measures runtime construction and London-time paths without production access', { timeout: 90_000 }, async () => {
  const port = await unusedPort();
  const temp = await mkdtemp(resolve(tmpdir(), 'rusty-time-module-profile-'));
  let worker;
  try {
    worker = startWorker(port, temp);
    await waitForHealth(port, worker);

    const entrypoint = await (await fetch('http://127.0.0.1:' + port + '/entrypoint-profile', {
      signal: AbortSignal.timeout(20_000)
    })).json();
    assert.equal(entrypoint.runtime, 'local-workerd');
    assert.equal(entrypoint.scheduledHandlerReady, true);
    assert.ok(Number.isFinite(entrypoint.importMs) && entrypoint.importMs >= 0);
    console.log('RUSTY_WORKER_ENTRYPOINT_PROFILE ' + JSON.stringify({
      coldWorkerEntrypointImportMs: Number(entrypoint.importMs.toFixed(3)),
      scheduledHandlerReady: entrypoint.scheduledHandlerReady
    }));

    const runtime = await (await fetch('http://127.0.0.1:' + port + '/runtime-profile', {
      signal: AbortSignal.timeout(20_000)
    })).json();
    assert.equal(runtime.runtime, 'local-workerd');
    assert.equal(runtime.runtimeReady, true);
    assert.ok(runtime.portCount > 0);
    assert.equal(runtime.queryCalls, 0, 'runtime construction must not read or write D1');
    assert.ok(Number.isFinite(runtime.importMs) && runtime.importMs >= 0);
    assert.ok(Number.isFinite(runtime.createMs) && runtime.createMs >= 0);
    console.log('RUSTY_WORKER_RUNTIME_PROFILE ' + JSON.stringify({
      coldRuntimeModuleImportMs: Number(runtime.importMs.toFixed(3)),
      runtimeConstructionMs: Number(runtime.createMs.toFixed(3)),
      d1StatementPreparations: runtime.prepareCalls,
      d1QueriesOrWrites: runtime.queryCalls,
      runtimePorts: runtime.portCount
    }));

    const first = await (await fetch('http://127.0.0.1:' + port + '/profile', {
      signal: AbortSignal.timeout(15_000)
    })).json();
    const second = await (await fetch('http://127.0.0.1:' + port + '/profile', {
      signal: AbortSignal.timeout(15_000)
    })).json();

    for (const sample of [first, second]) {
      assert.equal(sample.runtime, 'local-workerd');
      assert.ok(Number.isFinite(sample.importMs) && sample.importMs >= 0);
      assert.ok(Number.isFinite(sample.dateMs) && sample.dateMs >= 0);
      assert.ok(Number.isFinite(sample.slotMs) && sample.slotMs >= 0);
      assert.equal(sample.londonDate, '2026-06-08');
      assert.deepEqual(sample.normalSlot, { ok: true, utcIso: '2026-03-29T08:00:00.000Z' });
      assert.deepEqual(sample.springGap, { ok: false, reason: 'nonexistent-local-time' });
      assert.deepEqual(sample.autumnRepeat, {
        ok: false,
        reason: 'ambiguous-local-time',
        candidates: ['2026-10-25T00:30:00.000Z', '2026-10-25T01:30:00.000Z']
      });
    }

    console.log('RUSTY_WORKER_TIME_PROFILE ' + JSON.stringify({
      timeImportAfterRuntimeLoadMs: Number(first.importMs.toFixed(3)),
      secondCachedImportMs: Number(second.importMs.toFixed(3)),
      firstDateCalculationMs: Number(first.dateMs.toFixed(3)),
      firstSlotCalculationMs: Number(first.slotMs.toFixed(3))
    }));
  } finally {
    await stopWorker(worker);
    await rm(temp, { recursive: true, force: true });
  }
});
