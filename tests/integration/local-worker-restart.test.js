import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planDiscussionDiscoverySources } from '../../src/platform/moltbook-research-sources.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const phaseOneConfig = resolve(root, 'wrangler.local-test.phase-one.jsonc');
const phaseTwoConfig = resolve(root, 'wrangler.local-test.phase-two.jsonc');
const token = 'local-worker-restart-test-only';

async function unusedPort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolveClose, reject) => server.close(error => error ? reject(error) : resolveClose()));
  return port;
}

function cleanEnvironment() {
  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', NO_UPDATE_NOTIFIER: '1', NO_COLOR: '1' };
  delete env.CLOUDFLARE_API_TOKEN;
  delete env.CF_API_TOKEN;
  delete env.CLOUDFLARE_API_KEY;
  delete env.CLOUDFLARE_EMAIL;
  return env;
}

function applyLocalMigrations(persistDir) {
  const result = spawnSync('npx', [
    'wrangler', 'd1', 'migrations', 'apply', 'rusty-local-worker-test',
    '--local', '--config', phaseOneConfig, '--persist-to', persistDir
  ], { cwd: root, env: cleanEnvironment(), encoding: 'utf8', timeout: 120_000 });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error('Local-only Wrangler D1 migrations failed. ' + (result.stderr || result.stdout || 'No command output.'));
  }

  // The production-release branch intentionally does not carry separately
  // activated migrations 0010–0012. Apply exact local-only fixture copies so
  // this integration test exercises the same indexes and cursor schema that
  // the candidate Worker requires, without bundling a production migration.
  for (const migration of [
    '0010_d1_recovery_path_indexes.sql',
    '0011_pending_action_submission_order_index.sql',
    '0012_research_scan_cursors_and_generations.sql'
  ]) {
    const file = resolve(root, 'tests/fixtures/d1-migrations', migration);
    const applied = spawnSync('npx', [
      'wrangler', 'd1', 'execute', 'rusty-local-worker-test',
      '--local', '--config', phaseOneConfig, '--persist-to', persistDir,
      '--file', file
    ], { cwd: root, env: cleanEnvironment(), encoding: 'utf8', timeout: 120_000 });
    if (applied.error) throw applied.error;
    if (applied.status !== 0) {
      throw new Error('Local-only D1 schema fixture failed for ' + migration + '. ' +
        (applied.stderr || applied.stdout || 'No command output.'));
    }
  }

  // Apply the separately reviewed 0013 index only to this isolated local D1.
  const terminalIndexFile = resolve(root, 'tests/fixtures/d1/terminal-job-updated-index.sql');
  const terminalIndex = spawnSync('npx', [
    'wrangler', 'd1', 'execute', 'rusty-local-worker-test',
    '--local', '--config', phaseOneConfig, '--persist-to', persistDir,
    '--file', terminalIndexFile
  ], { cwd: root, env: cleanEnvironment(), encoding: 'utf8', timeout: 120_000 });
  if (terminalIndex.error) throw terminalIndex.error;
  if (terminalIndex.status !== 0) {
    throw new Error('Local-only terminal-job index fixture failed. ' +
      (terminalIndex.stderr || terminalIndex.stdout || 'No command output.'));
  }

  // Test-only one-way public-action authority fence. The fixture creates
  // triggers but deliberately leaves the singleton fence row absent/inactive.
  const authorityFenceFile = resolve(root, 'tests/fixtures/d1/public-action-authority-fence.sql');
  const authorityFence = spawnSync('npx', [
    'wrangler', 'd1', 'execute', 'rusty-local-worker-test',
    '--local', '--config', phaseOneConfig, '--persist-to', persistDir,
    '--file', authorityFenceFile
  ], { cwd: root, env: cleanEnvironment(), encoding: 'utf8', timeout: 120_000 });
  if (authorityFence.error) throw authorityFence.error;
  if (authorityFence.status !== 0) {
    throw new Error('Local-only authority-fence fixture failed. ' +
      (authorityFence.stderr || authorityFence.stdout || 'No command output.'));
  }
}

function startWorker(config, persistDir, port) {
  const child = spawn('npx', [
    'wrangler', 'dev', '--local', '--config', config,
    '--persist-to', persistDir, '--ip', '127.0.0.1', '--port', String(port)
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
  const url = 'http://127.0.0.1:' + port + '/health';
  const deadline = Date.now() + 30_000;
  let lastError = 'Worker did not become ready';
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error('Local Wrangler Worker exited before becoming ready.');
    }
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return response;
      lastError = 'Health endpoint returned HTTP ' + response.status;
    } catch (error) {
      lastError = String(error?.message ?? error);
    }
    await new Promise(resolveWait => setTimeout(resolveWait, 250));
  }
  throw new Error('Local Wrangler Worker did not become ready: ' + lastError);
}

test('local Wrangler Worker persists isolated D1 proof across a full process restart', { timeout: 150_000 }, async () => {
  const temp = await mkdtemp(resolve(tmpdir(), 'rusty-local-worker-restart-'));
  const persistDir = resolve(temp, 'wrangler-state');
  const port = await unusedPort();
  const runId = 'local_restart_' + process.pid + '_' + Date.now();
  let phaseOne;
  let phaseTwo;
  try {
    applyLocalMigrations(persistDir);

    phaseOne = startWorker(phaseOneConfig, persistDir, port);
    await waitForHealth(port, phaseOne);
    const firstHealth = await (await fetch('http://127.0.0.1:' + port + '/health')).json();
    assert.equal(firstHealth.ok, true);
    assert.equal(firstHealth.deploymentMarker, 'phase-one');

    const writeResponse = await fetch('http://127.0.0.1:' + port + '/d1-replay?run_id=' + runId, {
      method: 'POST',
      headers: { 'x-rusty-isolated-test-token': token },
      signal: AbortSignal.timeout(30_000)
    });
    const writeProof = await writeResponse.json();
    assert.equal(writeResponse.status, 200, JSON.stringify(writeProof));
    assert.equal(writeProof.ok, true, JSON.stringify(writeProof));
    assert.equal(writeProof.mode, 'isolated-local-d1');
    assert.equal(writeProof.publicWritesEnabled, false);
    assert.equal(writeProof.externalFetchAttempts, 0);

    await stopWorker(phaseOne);
    phaseOne = null;

    phaseTwo = startWorker(phaseTwoConfig, persistDir, port);
    await waitForHealth(port, phaseTwo);
    const secondHealth = await (await fetch('http://127.0.0.1:' + port + '/health')).json();
    assert.equal(secondHealth.ok, true);
    assert.equal(secondHealth.deploymentMarker, 'phase-two');
    assert.notEqual(secondHealth.isolateInstanceId, firstHealth.isolateInstanceId);

    const restartResponse = await fetch('http://127.0.0.1:' + port + '/restart-check?run_id=' + runId, {
      headers: { 'x-rusty-isolated-test-token': token },
      signal: AbortSignal.timeout(10_000)
    });
    const restartProof = await restartResponse.json();
    assert.equal(restartResponse.status, 200, JSON.stringify(restartProof));
    assert.equal(restartProof.ok, true, JSON.stringify(restartProof));
    assert.equal(restartProof.markerStatus, 'completed');
    assert.equal(restartProof.markerChecksPassed, true);
    assert.equal(restartProof.markerFromPhaseOne, true);
    assert.equal(restartProof.runningPhaseTwo, true);
    assert.equal(restartProof.instanceChanged, true);
    assert.equal(restartProof.publicWritesEnabled, false);
    assert.equal(restartProof.outboundNetwork, 'blocked');

    const concurrencyResponse = await fetch('http://127.0.0.1:' + port +
      '/lease-concurrency-check?run_id=' + runId, {
        method: 'POST',
        headers: { 'x-rusty-isolated-test-token': token },
        signal: AbortSignal.timeout(15_000)
      });
    const concurrencyProof = await concurrencyResponse.json();
    assert.equal(concurrencyResponse.status, 200, JSON.stringify(concurrencyProof));
    assert.equal(concurrencyProof.ok, true, JSON.stringify(concurrencyProof));
    assert.equal(concurrencyProof.mode, 'isolated-concurrent-heartbeat-lease-proof');
    assert.equal(concurrencyProof.simultaneousAttempts, 2);
    assert.equal(concurrencyProof.acquiredLeases, 1);
    assert.equal(concurrencyProof.blockedLeases, 1);
    assert.equal(concurrencyProof.blockedReason, 'heartbeat-already-running');
    assert.equal(concurrencyProof.winningLeaseReleased, true);
    assert.equal(concurrencyProof.publicWritesEnabled, false);
    assert.equal(concurrencyProof.externalFetchAttempts, 0);
  } finally {
    await stopWorker(phaseOne);
    await stopWorker(phaseTwo);
    await rm(temp, { recursive: true, force: true });
  }
});


// Separate from the D1 marker proof above: this exercises Workflow instance state and durable event-wait recovery.
test('local Wrangler Workflow state survives a two-process restart and resumes from its saved step', { timeout: 150_000 }, async () => {
  const temp = await mkdtemp(resolve(tmpdir(), 'rusty-local-workflow-restart-'));
  const persistDir = resolve(temp, 'wrangler-state');
  const port = await unusedPort();
  const instanceId = 'local_workflow_' + process.pid + '_' + Date.now();
  const markerId = instanceId;
  let phaseOne;
  let phaseTwo;

  async function readWorkflowStatus(child) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error('Local Wrangler Worker exited during Workflow persistence proof.');
    }
    const url = 'http://127.0.0.1:' + port + '/workflow-status?instance_id=' +
      encodeURIComponent(instanceId) + '&marker_id=' + encodeURIComponent(markerId);
    const response = await fetch(url, {
      headers: { 'x-rusty-isolated-test-token': token },
      signal: AbortSignal.timeout(2_000)
    });
    const body = await response.json();
    if (!response.ok) throw new Error('Workflow status returned HTTP ' + response.status + ': ' + JSON.stringify(body));
    return body;
  }

  async function waitForStatus(child, predicate, label, timeoutMs = 30_000) {
    const deadline = Date.now() + timeoutMs;
    let last = null;
    while (Date.now() < deadline) {
      last = await readWorkflowStatus(child);
      if (predicate(last)) return last;
      await new Promise(resolveWait => setTimeout(resolveWait, 200));
    }
    throw new Error('Workflow did not reach ' + label + ': ' + JSON.stringify(last));
  }

  try {
    applyLocalMigrations(persistDir);

    phaseOne = startWorker(phaseOneConfig, persistDir, port);
    await waitForHealth(port, phaseOne);
    const firstHealth = await (await fetch('http://127.0.0.1:' + port + '/health')).json();

    const startResponse = await fetch('http://127.0.0.1:' + port + '/workflow-start', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-rusty-isolated-test-token': token
      },
      body: JSON.stringify({ instanceId, markerId, now: '2026-12-31T14:00:00.000Z' }),
      signal: AbortSignal.timeout(10_000)
    });
    const startProof = await startResponse.json();
    assert.equal(startResponse.status, 200, JSON.stringify(startProof));
    assert.equal(startProof.ok, true, JSON.stringify(startProof));
    assert.equal(startProof.instanceId, instanceId);

    const waiting = await waitForStatus(
      phaseOne,
      status => status.workflowStatus === 'running' &&
        status.phaseOneMarkerCount === 1 && status.waitMarkerCount === 1,
      'durable event wait',
      35_000
    );
    assert.equal(waiting.ok, true, JSON.stringify(waiting));
    assert.equal(waiting.waitMarkerCount, 1);
    assert.equal(waiting.phaseOneMarkerCount, 1);
    assert.equal(waiting.phaseOneEnvelope.heartbeatId, markerId);
    assert.equal(waiting.phaseOneEnvelope.scopeId, markerId);
    assert.equal(waiting.phaseOneEnvelope.workProfile, 'b');
    assert.equal(waiting.phaseOneEnvelope.phase, 'discussion-discovery');
    assert.equal(waiting.phaseOneEnvelope.stepCount, 1);
    const scanId = 'scan-' + Date.parse(waiting.phaseOneEnvelope.scheduledAt) + '-b';
    assert.deepEqual(waiting.phaseOneEnvelope.workUnit, {
      kind: 'discussion-source',
      recordId: scanId + ':posts:hot'
    });
    assert.deepEqual(waiting.phaseOneEnvelope.completedWorkUnitKeys, [
      'discussion-source:' + scanId + ':posts:new'
    ]);
    const sourcePlan = planDiscussionDiscoverySources({
      now: waiting.phaseOneEnvelope.scheduledAt,
      workProfile: 'b',
      hasSearch: true
    });
    assert.equal(sourcePlan.length, 7);
    assert.equal(waiting.phaseOneEnvelope.publicWrites, 0);
    assert.equal(waiting.phaseOneEnvelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 1);
    assert.equal(waiting.phaseOneEnvelope.subrequestBudgetSnapshot.lanes['research-discovery'].remaining, 6);
    assert.equal(waiting.phaseOneEnvelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 0);
    assert.ok(waiting.phaseOneStubbedReadRequests >= 1);
    assert.equal(waiting.phaseOnePublicWritesEnabled, false);
    assert.equal(waiting.publicWritesEnabled, false);
    assert.equal(waiting.externalFetchAttempts, 0);

    await stopWorker(phaseOne);
    phaseOne = null;

    phaseTwo = startWorker(phaseTwoConfig, persistDir, port);
    await waitForHealth(port, phaseTwo);
    const secondHealth = await (await fetch('http://127.0.0.1:' + port + '/health')).json();
    assert.notEqual(secondHealth.isolateInstanceId, firstHealth.isolateInstanceId);

    const continueResponse = await fetch('http://127.0.0.1:' + port + '/workflow-continue', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-rusty-isolated-test-token': token
      },
      body: JSON.stringify({ instanceId }),
      signal: AbortSignal.timeout(10_000)
    });
    const continueProof = await continueResponse.json();
    assert.equal(continueResponse.status, 200, JSON.stringify(continueProof));
    assert.equal(continueProof.ok, true, JSON.stringify(continueProof));

    const completed = await waitForStatus(
      phaseTwo,
      status => status.workflowStatus === 'errored' ||
        (status.workflowStatus === 'complete' &&
          status.phaseOneMarkerCount === 1 && status.phaseTwoMarkerCount === 1),
      'completion after the second process starts',
      60_000
    );
    assert.equal(completed.ok, true, JSON.stringify(completed));
    assert.equal(completed.phaseOneMarkerCount, 1);
    assert.equal(completed.phaseTwoMarkerCount, 1, JSON.stringify(completed));
    assert.equal(completed.phaseTwoEnvelope.heartbeatId, markerId);
    assert.equal(completed.phaseTwoEnvelope.scopeId, markerId);
    assert.equal(completed.phaseTwoEnvelope.workProfile, 'b');
    assert.equal(completed.phaseTwoEnvelope.phase, 'discussion-discovery');
    assert.equal(completed.phaseTwoEnvelope.stepCount, 2);
    assert.deepEqual(completed.phaseTwoEnvelope.workUnit, {
      kind: 'discussion-source',
      recordId: scanId + ':posts:rising'
    });
    assert.equal(completed.phaseTwoEnvelope.cursor, null);
    assert.deepEqual(completed.phaseTwoEnvelope.completedWorkUnitKeys, [
      ...sourcePlan.slice(0, 2).map(source => 'discussion-source:' + scanId + ':' + source.sourceId)
    ]);
    assert.equal(completed.phaseTwoEnvelope.publicWrites, 0);
    assert.equal(completed.phaseTwoEnvelope.sideEffectRetries, 0);
    assert.equal(completed.phaseTwoEnvelope.subrequestBudgetSnapshot.lanes['research-discovery'].used, 2);
    assert.equal(completed.phaseTwoEnvelope.subrequestBudgetSnapshot.lanes['research-discovery'].remaining, 5);
    assert.equal(completed.phaseTwoEnvelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].used, 0);
    assert.equal(completed.phaseTwoEnvelope.subrequestBudgetSnapshot.lanes['research-thread-reads'].remaining, 3);
    assert.ok(completed.phaseTwoStubbedReadRequests >= 1);
    assert.equal(completed.phaseTwoPublicWritesEnabled, false);
    assert.equal(completed.publicWritesEnabled, false);
    assert.equal(completed.externalFetchAttempts, 0);
  } finally {
    await stopWorker(phaseOne);
    await stopWorker(phaseTwo);
    await rm(temp, { recursive: true, force: true });
  }
});


test('local Wrangler D1 enforces serial and concurrent one-way public-action authority fence ordering', { timeout: 210_000 }, async () => {
  const temp = await mkdtemp(resolve(tmpdir(), 'rusty-local-d1-authority-fence-'));
  const persistDir = resolve(temp, 'write-first-state');
  const fenceFirstPersistDir = resolve(temp, 'fence-first-state');
  const concurrentPersistDir = resolve(temp, 'concurrent-state');
  const port = await unusedPort();
  let fenceFirstPort;
  let concurrentPort;
  let worker;
  let fenceFirstWorker;
  let concurrentWorker;
  try {
    applyLocalMigrations(persistDir);
    worker = startWorker(phaseOneConfig, persistDir, port);
    await waitForHealth(port, worker);
    // Allocate the second port only after the first Worker is listening, so
    // the operating system cannot hand the same ephemeral port back to us.
    fenceFirstPort = await unusedPort();
    const response = await fetch('http://127.0.0.1:' + port + '/authority-fence-check', {
      method: 'POST',
      headers: { 'x-rusty-isolated-test-token': token },
      signal: AbortSignal.timeout(30_000)
    });
    const proof = await response.json();
    assert.equal(response.status, 200, JSON.stringify(proof));
    assert.equal(proof.ok, true, JSON.stringify(proof));
    assert.equal(proof.localOnly, true);
    assert.equal(proof.publicWritesEnabled, false);
    assert.deepEqual(proof.checks, {
      preFencePreparedPreserved: true,
      preFenceStartedEvidenceAdvanced: true,
      newPreparedBlocked: true,
      newStartedBlocked: true,
      newReceiptSavedBlocked: true,
      oldPreparedCannotStart: true,
      repositoryGenericInsertBlocked: true,
      preFenceEvidenceCannotBeDeleted: true,
      preFenceEvidenceCannotBeRetyped: true,
      fenceGenerationImmutable: true,
      fenceCannotBeDeleted: true,
      fenceReplayBlocked: true,
      fenceReplacementBlocked: true,
      generationPreserved: true
    });
    assert.ok(Array.isArray(proof.d1Metadata));
    assert.ok(proof.d1Metadata.some(item => item.label === 'activate-fence-once'));
    for (const item of proof.d1Metadata) {
      assert.ok(item.rowsRead === null || Number.isFinite(item.rowsRead), JSON.stringify(item));
      assert.ok(item.rowsWritten === null || Number.isFinite(item.rowsWritten), JSON.stringify(item));
    }

    // A second clean local D1 proves the opposite serialization: fence first,
    // then all later submission inserts are rejected by the database trigger.
    applyLocalMigrations(fenceFirstPersistDir);
    fenceFirstWorker = startWorker(phaseOneConfig, fenceFirstPersistDir, fenceFirstPort);
    await waitForHealth(fenceFirstPort, fenceFirstWorker);
    const fenceFirstResponse = await fetch('http://127.0.0.1:' + fenceFirstPort + '/authority-fence-check?order=fence-first', {
      method: 'POST',
      headers: { 'x-rusty-isolated-test-token': token },
      signal: AbortSignal.timeout(30_000)
    });
    const fenceFirstProof = await fenceFirstResponse.json();
    assert.equal(fenceFirstResponse.status, 200, JSON.stringify(fenceFirstProof));
    assert.equal(fenceFirstProof.ok, true, JSON.stringify(fenceFirstProof));
    assert.equal(fenceFirstProof.localOnly, true);
    assert.equal(fenceFirstProof.publicWritesEnabled, false);
    assert.deepEqual(fenceFirstProof.checks, {
      fenceActivatedFirst: true,
      preparedInsertBlocked: true,
      startedInsertBlocked: true,
      receiptSavedInsertBlocked: true,
      noSubmissionRowsCreated: true
    });
    assert.ok(fenceFirstProof.d1Metadata.some(item => item.label === 'activate-fence-first'));

    // A third clean local D1 issues the fence INSERT and submission INSERT
    // concurrently. Either legal serial order is accepted, but no other error.
    applyLocalMigrations(concurrentPersistDir);
    concurrentPort = await unusedPort();
    concurrentWorker = startWorker(phaseOneConfig, concurrentPersistDir, concurrentPort);
    await waitForHealth(concurrentPort, concurrentWorker);
    const concurrentResponse = await fetch('http://127.0.0.1:' + concurrentPort + '/authority-fence-check?order=concurrent', {
      method: 'POST',
      headers: { 'x-rusty-isolated-test-token': token },
      signal: AbortSignal.timeout(30_000)
    });
    const concurrentProof = await concurrentResponse.json();
    assert.equal(concurrentResponse.status, 200, JSON.stringify(concurrentProof));
    assert.equal(concurrentProof.ok, true, JSON.stringify(concurrentProof));
    assert.equal(concurrentProof.localOnly, true);
    assert.equal(concurrentProof.publicWritesEnabled, false);
    assert.deepEqual(concurrentProof.checks, {
      fenceCommitted: true,
      submissionOutcomeIsSeriallyConsistent: true
    });
    assert.ok(['committed', 'rejected'].includes(concurrentProof.outcomes.submission));
    if (concurrentProof.outcomes.submission === 'rejected') {
      assert.equal(concurrentProof.outcomes.submissionRejectedByFence, true, JSON.stringify(concurrentProof));
    }
  } finally {
    await stopWorker(worker);
    await stopWorker(fenceFirstWorker);
    await stopWorker(concurrentWorker);
    await rm(temp, { recursive: true, force: true });
  }
});
