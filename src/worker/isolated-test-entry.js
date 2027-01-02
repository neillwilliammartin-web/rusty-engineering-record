// Isolated release-gate runtime proofs deliberately use a local scheduled-AI stub.
// The AI-backed challenge replay endpoint is not part of the test or release gate.
import { createRustyWorkerRuntime } from './runtime-factory.js';
import { createOperationModeState } from '../application/operation-mode.js';

async function resetIsolatedRuntimeState(env) {
  if (!env.DB || typeof env.DB.prepare !== 'function') throw new Error('Isolated D1 binding missing');
  // Clear runtime records except the D1-replay proof marker, plus usage
  // reservations, so an earlier diagnostic cannot contaminate this proof.
  await env.DB.prepare("DELETE FROM rusty_runtime_records WHERE record_type <> ?")
    .bind('isolated_d1_replay').run();
  await env.DB.prepare('DELETE FROM rusty_usage_reservations').run();
  const resetAt = new Date(env.RUSTY_TEST_NOW ?? new Date().toISOString()).toISOString();
  await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
    .bind('operation_mode', 'singleton', resetAt, resetAt, JSON.stringify({ ...createOperationModeState(), version: 0 })).run();

  if (env.TEST_KV && typeof env.TEST_KV.list === 'function' && typeof env.TEST_KV.delete === 'function') {
    let cursor;
    do {
      const page = await env.TEST_KV.list(cursor ? { cursor } : {});
      for (const key of page.keys ?? []) await env.TEST_KV.delete(key.name);
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  }
}

let blockedFetchCalls = 0;
let lastD1ReplayAt = 0;
let isolateInstanceId = null;
function getIsolateInstanceId() {
  if (!isolateInstanceId) isolateInstanceId = crypto.randomUUID();
  return isolateInstanceId;
}
const blockedFetch = async () => {
  blockedFetchCalls += 1;
  throw new Error('ISOLATED_TEST_BLOCK: outbound requests are disabled');
};

function testRuntime(env) {
  const ai = {
    async run() {
      throw new Error('Workers AI is disabled in isolated D1 and network proofs.');
    }
  };
  return createRustyWorkerRuntime({
    DB: env.DB,
    MOLTBOOK_API_KEY: 'ISOLATED_TEST_ONLY_NOT_A_REAL_KEY',
    MOLTBOOK_AGENT_NAME: 'isolated-test-agent',
    MOLTBOOK_AGENT_ID: '00000000-0000-4000-8000-000000000000',
    MOLTBOOK_DEFAULT_SUBMOLT: 'isolated-test',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'false',
    RUSTY_ISOLATED_NO_NETWORK: env.RUSTY_ISOLATED_NO_NETWORK ?? 'true',
    RUSTY_LIVE_STARTED_AT: env.RUSTY_LIVE_STARTED_AT ?? null,
    AI: ai
  }, {
    fetchImpl: blockedFetch,
    clock: { now: () => env.RUSTY_TEST_NOW ?? new Date().toISOString() }
  });
}

async function runD1Replay(env, diagnosticRunId = null) {
  await resetIsolatedRuntimeState(env);
  blockedFetchCalls = 0;
  const runtime = testRuntime(env);
  const repository = runtime.repository;
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  const markerId = 'd1-replay-' + (diagnosticRunId || day);
  const markerPayload = {
    day, runId: diagnosticRunId, startedAt: now, status: 'running',
    isolateInstanceId: getIsolateInstanceId(),
    deploymentMarker: env.RUSTY_ISOLATED_DEPLOYMENT_MARKER ?? null
  };
  const marker = await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json)
    VALUES ('isolated_d1_replay',?,?,?,?)
    ON CONFLICT(record_type,record_id) DO NOTHING`)
    .bind(markerId, now, now, JSON.stringify(markerPayload)).run();
  const markerChanges = marker.meta?.changes ?? marker.changes ?? 0;
  if (markerChanges !== 1) {
    const existing = await env.DB.prepare(`SELECT payload_json,updated_at FROM rusty_runtime_records
      WHERE record_type='isolated_d1_replay' AND record_id=?`).bind(markerId).first();
    let previous = {};
    try { previous = JSON.parse(existing?.payload_json ?? '{}'); } catch { previous = {}; }
    if (previous.status === 'completed' && previous.checks) {
      return {
        ok: Object.values(previous.checks).every(value => value === true),
        alreadyRunToday: true,
        runId: diagnosticRunId,
        markerId,
        mode: env.RUSTY_LOCAL_TEST_MODE === 'true' ? 'isolated-local-d1' : 'isolated-real-cloudflare-d1',
        checks: previous.checks,
        publicWritesEnabled: false,
        externalFetchAttempts: 0,
        note: 'Returning the verified result from today’s completed isolated D1 replay.'
      };
    }
    const previousUpdate = Date.parse(existing?.updated_at ?? '');
    if (previous.status === 'running' && Number.isFinite(previousUpdate) &&
        Date.now() - previousUpdate < 5 * 60_000) {
      return { ok: false, alreadyRunning: true, message: 'The isolated D1 replay is already running.' };
    }
    await env.DB.prepare(`UPDATE rusty_runtime_records SET updated_at=?,payload_json=?
      WHERE record_type='isolated_d1_replay' AND record_id=?`)
      .bind(now, JSON.stringify(markerPayload), markerId).run();
  }

  const prefix = 'isolated-d1-' + crypto.randomUUID();
  const jobId = prefix + '-job';
  const runId = prefix + '-heartbeat';
  const job = {
    id: jobId,
    idempotencyKey: prefix + '-idempotency',
    kind: 'post',
    state: 'queued',
    priority: 10,
    createdAt: now,
    scheduledAt: now,
    nextAttemptAt: null,
    payload: { text: 'Isolated D1 persistence test. Never publish this.' }
  };
  let checks = {};
  let cleanupConfirmed = false;
  try {
    const firstSave = await repository.saveJob(job);
    const secondSave = await repository.saveJob(job);
    const saved = await repository.getJob(jobId);
    const openBefore = await repository.listOpenJobs(500);
    checks.jobSaved = firstSave?.id === jobId && saved?.id === jobId;
    checks.duplicateSaveReturnsSameJob = secondSave?.id === jobId;
    checks.jobListedOnce = openBefore.filter(item => item.id === jobId).length === 1;

    const deferred = {
      ...job,
      state: 'deferred',
      nextAttemptAt: new Date(Date.parse(now) + 60_000).toISOString(),
      reason: 'isolated-replay-retry'
    };
    const updated = await repository.updateJob(deferred);
    const reread = await repository.getJob(jobId);
    const openAfter = await repository.listOpenJobs(500);
    checks.jobUpdateConfirmed = updated === true && reread?.state === 'deferred';
    checks.deferredJobRemainsOpen = openAfter.some(item => item.id === jobId && item.state === 'deferred');

    const lease = await repository.acquireHeartbeatLease(runId, now, 60_000);
    const secondLease = await repository.acquireHeartbeatLease(prefix + '-overlap', now, 60_000);
    checks.heartbeatLeaseAcquired = lease.acquired === true;
    checks.overlappingHeartbeatBlocked = secondLease.acquired === false &&
      secondLease.reason === 'heartbeat-already-running';
    const completed = await repository.completeHeartbeat(runId, new Date().toISOString(), {
      status: 'completed', reason: 'isolated-d1-replay-complete'
    }, null);
    const finalState = await repository.getHeartbeatState();
    checks.heartbeatLeaseReleased = completed?.runId === runId && !finalState?.activeRun;
    checks.heartbeatCompletionSaved = finalState?.lastRun?.runId === runId &&
      finalState?.lastRun?.status === 'completed';

    const row = await env.DB.prepare(`SELECT COUNT(*) AS total FROM rusty_runtime_records
      WHERE record_type='job' AND record_id=?`).bind(jobId).first();
    checks.onePhysicalJobRecord = Number(row?.total) === 1;
  } finally {
    await env.DB.prepare(`DELETE FROM rusty_runtime_records
      WHERE record_type='job' AND record_id=?`).bind(jobId).run();
    const remaining = await env.DB.prepare(`SELECT COUNT(*) AS total FROM rusty_runtime_records
      WHERE record_type='job' AND record_id=?`).bind(jobId).first();
    cleanupConfirmed = Number(remaining?.total) === 0;
  }
  checks.testJobCleanedUp = cleanupConfirmed;
  const allPassed = Object.values(checks).every(value => value === true) && blockedFetchCalls === 0;
  const finishedAt = new Date().toISOString();
  await env.DB.prepare(`UPDATE rusty_runtime_records SET updated_at=?,payload_json=?
    WHERE record_type='isolated_d1_replay' AND record_id=?`)
    .bind(finishedAt, JSON.stringify({
      ...markerPayload,
      status: allPassed ? 'completed' : 'failed',
      finishedAt,
      checks
    }), markerId).run();
  return {
    ok: allPassed,
    mode: env.RUSTY_LOCAL_TEST_MODE === 'true' ? 'isolated-local-d1' : 'isolated-real-cloudflare-d1',
    runId: diagnosticRunId,
    markerId,
    isolateInstanceId: markerPayload.isolateInstanceId,
    checks,
    externalNetwork: 'blocked-by-test-adapter',
    externalFetchAttempts: blockedFetchCalls,
    publicWritesEnabled: runtime.publicWritesEnabled,
    heartbeatWasTestOnly: true,
    note: 'Only isolated D1 test records were written. No Moltbook action, live Worker, live database or KV write was used.'
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // All diagnostic endpoints except the read-only health check require a
    // per-run secret. The workers.dev hostname is public; rate limits alone
    // must not allow strangers to burn Workers AI or write isolated D1 rows.
    if (url.pathname !== '/health') {
      const expectedToken = env.RUSTY_ISOLATED_TEST_TOKEN;
      const suppliedToken = request.headers.get('x-rusty-isolated-test-token');
      if (!expectedToken || suppliedToken !== expectedToken) {
        return new Response('Not found', { status: 404 });
      }
    }
    if (url.pathname === '/version-probe') {
      // Authenticated, side-effect-free check that the secret-bearing version
      // is receiving POST requests before the one-shot scheduled diagnostic.
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      return new Response(null, { status: 204 });
    }

    // Test-only proof of the one-way D1 public-action authority fence. This
    // entrypoint is referenced only by local Wrangler integration configs.
    if (url.pathname === '/authority-fence-check') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      const prefix = 'authority-fence-' + crypto.randomUUID();
      const at = new Date().toISOString();
      const metrics = [];
      const run = async (label, statement) => {
        const result = await statement.run();
        metrics.push({
          label,
          rowsRead: result.meta?.rows_read ?? null,
          rowsWritten: result.meta?.rows_written ?? null,
          changes: result.meta?.changes ?? result.changes ?? null
        });
        return result;
      };
      const expectBlocked = async (label, operation) => {
        try {
          await operation();
          return { label, blocked: false };
        } catch (error) {
          return {
            label,
            blocked: true,
            error: String(error?.message ?? error).slice(0, 240)
          };
        }
      };
      try {
        if (url.searchParams.get('order') === 'concurrent') {
          const generation = prefix + ':generation';
          const submissionId = prefix + ':submission';
          let completionOrder = 0;
          const [fenceOutcome, submissionOutcome] = await Promise.all([
            run('concurrent-fence-activation', env.DB.prepare(`INSERT INTO rusty_public_action_authority_fence
              (fence_id,generation,activated_at) VALUES (1,?,?)`).bind(generation, at))
              .then(value => ({ status: 'fulfilled', value, order: ++completionOrder }),
                reason => ({ status: 'rejected', reason, order: ++completionOrder })),
            run('concurrent-submission-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
              (record_type,record_id,state,created_at,updated_at,payload_json)
              VALUES ('action_submission',?,'prepared',?,?,?)`)
              .bind(submissionId, at, at, JSON.stringify({ proof: 'concurrent' })))
              .then(value => ({ status: 'fulfilled', value, order: ++completionOrder }),
                reason => ({ status: 'rejected', reason, order: ++completionOrder }))
          ]);
          const fence = await env.DB.prepare(`SELECT generation FROM rusty_public_action_authority_fence
            WHERE fence_id=1`).first();
          const submission = await env.DB.prepare(`SELECT record_id,state FROM rusty_runtime_records
            WHERE record_type='action_submission' AND record_id=? LIMIT 1`).bind(submissionId).first();
          const submissionError = submissionOutcome.status === 'rejected'
            ? String(submissionOutcome.reason?.message ?? submissionOutcome.reason).slice(0, 400)
            : null;
          const submissionRejectedByFence = submissionOutcome.status === 'rejected' &&
            /rusty-public-action-authority-fenced/u.test(submissionError ?? '');
          const submissionCommitted = submissionOutcome.status === 'fulfilled';
          const fenceCommitted = fenceOutcome.status === 'fulfilled' && fence?.generation === generation;
          const submissionOutcomeIsSeriallyConsistent = submissionCommitted
            ? submissionOutcome.order < fenceOutcome.order &&
              submission?.record_id === submissionId && submission?.state === 'prepared'
            : submissionRejectedByFence && fenceOutcome.order < submissionOutcome.order && !submission;
          const checks = {
            fenceCommitted,
            submissionOutcomeIsSeriallyConsistent
          };
          return Response.json({
            ok: Object.values(checks).every(Boolean),
            checks,
            outcomes: {
              fence: fenceOutcome.status,
              fenceCompletionOrder: fenceOutcome.order,
              submission: submissionCommitted ? 'committed' : 'rejected',
              submissionCompletionOrder: submissionOutcome.order,
              submissionError,
              submissionRejectedByFence
            },
            d1Metadata: metrics,
            localOnly: true,
            publicWritesEnabled: false,
            note: 'Concurrent local workerd D1 API calls; accepts only the two legal serialized outcomes and is not production concurrency or billing evidence.'
          });
        }

        if (url.searchParams.get('order') === 'fence-first') {
          await run('activate-fence-first', env.DB.prepare(`INSERT INTO rusty_public_action_authority_fence
            (fence_id,generation,activated_at) VALUES (1,?,?)`)
            .bind(prefix + ':generation', at));
          const blockedPrepared = await expectBlocked('fence-first-prepared-insert', () =>
            run('fence-first-prepared-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
              (record_type,record_id,state,created_at,updated_at,payload_json)
              VALUES ('action_submission',?,'prepared',?,?,?)`)
              .bind(prefix + ':prepared', at, at, '{}')));
          const blockedStarted = await expectBlocked('fence-first-started-insert', () =>
            run('fence-first-started-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
              (record_type,record_id,state,created_at,updated_at,payload_json)
              VALUES ('action_submission',?,'started',?,?,?)`)
              .bind(prefix + ':started', at, at, '{}')));
          const blockedReceipt = await expectBlocked('fence-first-receipt-saved-insert', () =>
            run('fence-first-receipt-saved-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
              (record_type,record_id,state,created_at,updated_at,payload_json)
              VALUES ('action_submission',?,'receipt-saved',?,?,?)`)
              .bind(prefix + ':receipt', at, at, '{}')));
          const rows = await env.DB.prepare(`SELECT record_id FROM rusty_runtime_records
            WHERE record_type='action_submission' AND record_id IN (?,?,?)`)
            .bind(prefix + ':prepared', prefix + ':started', prefix + ':receipt').all();
          const fence = await env.DB.prepare(`SELECT generation FROM rusty_public_action_authority_fence
            WHERE fence_id=1`).first();
          const checks = {
            fenceActivatedFirst: fence?.generation === prefix + ':generation',
            preparedInsertBlocked: blockedPrepared.blocked,
            startedInsertBlocked: blockedStarted.blocked,
            receiptSavedInsertBlocked: blockedReceipt.blocked,
            noSubmissionRowsCreated: (rows.results ?? []).length === 0
          };
          return Response.json({
            ok: Object.values(checks).every(Boolean),
            checks,
            blockedOperations: [blockedPrepared, blockedStarted, blockedReceipt],
            d1Metadata: metrics,
            localOnly: true,
            publicWritesEnabled: false,
            note: 'Fence-first serialized ordering under local workerd D1; not simultaneous concurrency or production billing evidence.'
          });
        }

        // Write-before-fence ordering: this prepared row is durable inventory.
        await run('pre-fence-prepared-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,state,created_at,updated_at,payload_json)
          VALUES ('action_submission',?,'prepared',?,?,?)`)
          .bind(prefix + ':prepared', at, at, JSON.stringify({ proof: 'pre-fence' })));
        await run('pre-fence-started-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,state,created_at,updated_at,payload_json)
          VALUES ('action_submission',?,'started',?,?,?)`)
          .bind(prefix + ':started', at, at, JSON.stringify({ proof: 'pre-fence' })));

        await run('activate-fence-once', env.DB.prepare(`INSERT INTO rusty_public_action_authority_fence
          (fence_id,generation,activated_at) VALUES (1,?,?)`)
          .bind(prefix + ':generation', at));

        const blockedPrepared = await expectBlocked('post-fence-prepared-insert', () =>
          run('post-fence-prepared-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
            (record_type,record_id,state,created_at,updated_at,payload_json)
            VALUES ('action_submission',?,'prepared',?,?,?)`)
            .bind(prefix + ':new-prepared', at, at, '{}')));
        const blockedStarted = await expectBlocked('post-fence-started-insert', () =>
          run('post-fence-started-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
            (record_type,record_id,state,created_at,updated_at,payload_json)
            VALUES ('action_submission',?,'started',?,?,?)`)
            .bind(prefix + ':new-started', at, at, '{}')));
        const blockedReceiptInsert = await expectBlocked('post-fence-receipt-saved-insert', () =>
          run('post-fence-receipt-saved-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
            (record_type,record_id,state,created_at,updated_at,payload_json)
            VALUES ('action_submission',?,'receipt-saved',?,?,?)`)
            .bind(prefix + ':new-receipt', at, at, '{}')));
        const blockedPreparedStart = await expectBlocked('pre-fence-prepared-start-after-fence', () =>
          run('pre-fence-prepared-start-after-fence', env.DB.prepare(`UPDATE rusty_runtime_records
            SET state='started',updated_at=?
            WHERE record_type='action_submission' AND record_id=? AND state='prepared'`)
            .bind(at, prefix + ':prepared')));
        const blockedGenericInsert = await expectBlocked('generic-insert-on-conflict-do-nothing', () =>
          run('generic-insert-on-conflict-do-nothing', env.DB.prepare(`INSERT INTO rusty_runtime_records
            (record_type,record_id,state,created_at,updated_at,payload_json)
            VALUES ('action_submission',?,'prepared',?,?,?)
            ON CONFLICT(record_type,record_id) DO NOTHING`)
            .bind(prefix + ':generic-insert', at, at, '{}')));
        const blockedEvidenceDelete = await expectBlocked('pre-fence-evidence-delete-after-fence', () =>
          run('pre-fence-evidence-delete-after-fence', env.DB.prepare(`DELETE FROM rusty_runtime_records
            WHERE record_type='action_submission' AND record_id=?`)
            .bind(prefix + ':prepared')));
        const blockedEvidenceRetype = await expectBlocked('pre-fence-evidence-retype-after-fence', () =>
          run('pre-fence-evidence-retype-after-fence', env.DB.prepare(`UPDATE rusty_runtime_records
            SET record_type='retired_action_evidence'
            WHERE record_type='action_submission' AND record_id=?`)
            .bind(prefix + ':prepared')));
        const blockedFenceUpdate = await expectBlocked('fence-generation-update', () =>
          run('fence-generation-update', env.DB.prepare(`UPDATE rusty_public_action_authority_fence
            SET generation=? WHERE fence_id=1`).bind(prefix + ':replacement')));
        const blockedFenceDelete = await expectBlocked('fence-delete', () =>
          run('fence-delete', env.DB.prepare('DELETE FROM rusty_public_action_authority_fence WHERE fence_id=1')));
        const blockedFenceReplay = await expectBlocked('fence-replay', () =>
          run('fence-replay', env.DB.prepare(`INSERT INTO rusty_public_action_authority_fence
            (fence_id,generation,activated_at) VALUES (1,?,?)`).bind(prefix + ':replay', at)));
        const blockedFenceReplace = await expectBlocked('fence-replace', () =>
          run('fence-replace', env.DB.prepare(`INSERT OR REPLACE INTO rusty_public_action_authority_fence
            (fence_id,generation,activated_at) VALUES (1,?,?)`).bind(prefix + ':replacement', at)));

        // Evidence-only transitions for a pre-fence started action stay writable.
        // The proposed fence validates the receipt/readback payload as well as
        // the state column, so this local proof must exercise the full contract.
        await run('started-to-receipt-saved', env.DB.prepare(`UPDATE rusty_runtime_records
          SET state='receipt-saved',updated_at=?,
              payload_json=json_set(payload_json,'$.state','receipt-saved',
                '$.receipt',json_object('accepted',1,'remoteId','local-proof-receipt'),
                '$.receiptSavedAt',?)
          WHERE record_type='action_submission' AND record_id=? AND state='started'`)
          .bind(at, at, prefix + ':started'));
        await run('pre-fence-action-outcome-insert', env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,state,created_at,updated_at,payload_json)
          VALUES ('action_outcome',?,'completed',?,?,json_object('resolution',json_object('state','visible')))`)
          .bind(prefix + ':started', at, at));
        await run('receipt-saved-to-readback-saved', env.DB.prepare(`UPDATE rusty_runtime_records
          SET state='readback-saved',updated_at=?,
              payload_json=json_set(payload_json,'$.state','readback-saved',
                '$.resolutionState','visible','$.completedAt',?)
          WHERE record_type='action_submission' AND record_id=? AND state='receipt-saved'`)
          .bind(at, at, prefix + ':started'));

        const rows = await env.DB.prepare(`SELECT record_id,state FROM rusty_runtime_records
          WHERE record_type='action_submission' AND record_id IN (?,?)
          ORDER BY record_id`).bind(prefix + ':prepared', prefix + ':started').all();
        const states = Object.fromEntries((rows.results ?? []).map(row => [row.record_id, row.state]));
        const fence = await env.DB.prepare(`SELECT generation FROM rusty_public_action_authority_fence
          WHERE fence_id=1`).first();
        const checks = {
          preFencePreparedPreserved: states[prefix + ':prepared'] === 'prepared',
          preFenceStartedEvidenceAdvanced: states[prefix + ':started'] === 'readback-saved',
          newPreparedBlocked: blockedPrepared.blocked,
          newStartedBlocked: blockedStarted.blocked,
          newReceiptSavedBlocked: blockedReceiptInsert.blocked,
          oldPreparedCannotStart: blockedPreparedStart.blocked,
          repositoryGenericInsertBlocked: blockedGenericInsert.blocked,
          preFenceEvidenceCannotBeDeleted: blockedEvidenceDelete.blocked,
          preFenceEvidenceCannotBeRetyped: blockedEvidenceRetype.blocked,
          fenceGenerationImmutable: blockedFenceUpdate.blocked,
          fenceCannotBeDeleted: blockedFenceDelete.blocked,
          fenceReplayBlocked: blockedFenceReplay.blocked,
          fenceReplacementBlocked: blockedFenceReplace.blocked,
          generationPreserved: fence?.generation === prefix + ':generation'
        };
        return Response.json({
          ok: Object.values(checks).every(Boolean),
          checks,
          blockedOperations: [
            blockedPrepared, blockedStarted, blockedReceiptInsert, blockedPreparedStart,
            blockedGenericInsert, blockedEvidenceDelete, blockedEvidenceRetype, blockedFenceUpdate,
            blockedFenceDelete, blockedFenceReplay, blockedFenceReplace
          ],
          d1Metadata: metrics,
          localOnly: true,
          publicWritesEnabled: false,
          note: 'Local workerd D1 trigger semantics only; not production billing or concurrency evidence.'
        });
      } catch (error) {
        return Response.json({
          ok: false,
          error: String(error?.message ?? error).slice(0, 500),
          d1Metadata: metrics,
          localOnly: true,
          publicWritesEnabled: false
        }, { status: 500 });
      }
    }
    // POST-only diagnostic: writes and deletes isolated D1 proof rows; never exposes this as a read-only GET.
    if (url.pathname === '/d1-replay') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      // Reject malformed run IDs before consuming the one-shot diagnostic rate limit.
      const diagnosticRunId = url.searchParams.get('run_id');
      if (diagnosticRunId !== null && !/^[A-Za-z0-9_-]{1,80}$/u.test(diagnosticRunId)) {
        return Response.json({ ok: false, error: 'Invalid isolated D1 diagnostic run id' }, { status: 400 });
      }
      if (Date.now() - lastD1ReplayAt < 30_000) {
        return Response.json({ ok: false, rateLimited: true, message: 'Please wait before running the isolated replay again.' }, { status: 429 });
      }
      lastD1ReplayAt = Date.now();
      try {
        return Response.json(await runD1Replay(env, diagnosticRunId));
      } catch (error) {
        return Response.json({
          ok: false,
          error: String(error?.message ?? error),
          externalNetwork: 'blocked-by-test-adapter',
          externalFetchAttempts: blockedFetchCalls
        }, { status: 500 });
      }
    }
    if (request.method !== 'GET' &&
        !['/d1-replay', '/lease-concurrency-check', '/workflow-start', '/workflow-continue'].includes(url.pathname)) {
      return new Response('Method not allowed', { status: 405 });
    }
    if (url.pathname === '/health') {
      const diagnosticToken = env.RUSTY_ISOLATED_TEST_TOKEN;
      return Response.json({
        ok: true,
        mode: 'isolated-candidate-runtime',
        scheduled: false,
        diagnosticTokenConfigured: typeof diagnosticToken === 'string' && diagnosticToken.length > 0,
        suppliedTokenMatches: Boolean(diagnosticToken && request.headers.get('x-rusty-isolated-test-token') === diagnosticToken),
        isolateInstanceId: getIsolateInstanceId(),
        deploymentMarker: env.RUSTY_ISOLATED_DEPLOYMENT_MARKER ?? null
      });
    }

    if (url.pathname === '/workflow-start') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      if (!env.WORKFLOW_TEST || typeof env.WORKFLOW_TEST.create !== 'function') {
        return Response.json({ ok: false, error: 'Local Workflow binding missing' }, { status: 500 });
      }
      let body;
      try { body = await request.json(); } catch {
        return Response.json({ ok: false, error: 'Invalid Workflow start payload' }, { status: 400 });
      }
      const instanceId = body?.instanceId;
      const markerId = body?.markerId;
      const now = body?.now;
      if (typeof instanceId !== 'string' || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(instanceId) ||
          typeof markerId !== 'string' || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(markerId) ||
          typeof now !== 'string' || !Number.isFinite(Date.parse(now))) {
        return Response.json({ ok: false, error: 'Invalid local Workflow proof identifiers or timestamp' }, { status: 400 });
      }
      try {
        const instance = await env.WORKFLOW_TEST.create({ id: instanceId, params: { markerId, now } });
        return Response.json({ ok: true, instanceId: instance.id });
      } catch (error) {
        return Response.json({ ok: false, error: String(error?.message ?? error) }, { status: 409 });
      }
    }
    if (url.pathname === '/workflow-wait') {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
      if (!env.WORKFLOW_TEST || typeof env.WORKFLOW_TEST.get !== 'function' ||
          !env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Local Workflow or D1 binding missing' }, { status: 500 });
      }
      const instanceId = url.searchParams.get('instance_id');
      const markerId = url.searchParams.get('marker_id');
      if (!instanceId || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(instanceId) ||
          !markerId || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(markerId)) {
        return Response.json({ ok: false, error: 'Invalid local Workflow wait parameters' }, { status: 400 });
      }
      try {
        const instance = await env.WORKFLOW_TEST.get(instanceId);
        const [phaseOne, phaseOneError] = await Promise.all([
          env.DB.prepare("SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test' AND record_id=?")
            .bind(markerId + ':phase-one').first(),
          env.DB.prepare("SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test_error' AND record_id=?")
            .bind(markerId + ':phase-one-error').first()
        ]);
        const phaseOnePayload = phaseOne?.payload_json ? JSON.parse(phaseOne.payload_json) : null;
        const phaseOneErrorPayload = phaseOneError?.payload_json ? JSON.parse(phaseOneError.payload_json) : null;
        const phaseOneMarkerCount = phaseOnePayload?.continuationEnvelope ? 1 : 0;
        // Workflow subscriptions replay retained events, so subscribing after
        // the phase-one marker is race-safe even if waitForEvent has already fired.
        const subscription = await instance.subscribe({
          filter: ['wait_started', 'workflow_errored', 'workflow_completed', 'workflow_terminated']
        });
        let timeoutId;
        let eventResult;
        try {
          eventResult = await Promise.race([
            subscription.next(),
            new Promise(resolve => {
              timeoutId = setTimeout(() => resolve({ timedOut: true }), 30_000);
            })
          ]);
        } finally {
          if (timeoutId !== undefined) clearTimeout(timeoutId);
          subscription[Symbol.dispose]?.();
        }
        const event = eventResult?.value ?? null;
        const workflowStatus = await instance.status();
        const eventType = event?.type ?? null;
        const terminal = eventResult?.done === true ||
          ['workflow_errored', 'workflow_completed', 'workflow_terminated'].includes(eventType);
        if (phaseOneMarkerCount !== 1 || terminal || eventType !== 'wait_started') {
          const workflowError = phaseOneErrorPayload ?? event?.error ?? workflowStatus?.error ?? null;
          return Response.json({
            ok: false,
            error: 'Workflow did not emit its durable wait_started event before termination or timeout',
            eventType,
            timedOut: eventResult?.timedOut === true,
            workflowStatus: workflowStatus?.status ?? 'unknown',
            workflowError: workflowError ? {
              name: typeof workflowError.name === 'string' ? workflowError.name.slice(0, 80) : null,
              message: typeof workflowError.message === 'string' ? workflowError.message.slice(0, 300) : null
            } : null,
            phaseOneMarkerCount,
            phaseOneEnvelope: phaseOnePayload?.continuationEnvelope ?? null
          }, { status: 409 });
        }
        return Response.json({
          ok: true,
          eventType: 'wait_started',
          workflowStatus: workflowStatus?.status ?? 'unknown',
          phaseOneMarkerCount,
          phaseOneEnvelope: phaseOnePayload.continuationEnvelope,
          phaseOneStubbedReadRequests: phaseOnePayload?.stubbedReadRequests ?? 0,
          phaseOnePublicWritesEnabled: phaseOnePayload?.publicWritesEnabled ?? null,
          publicWritesEnabled: env.RUSTY_PUBLIC_ACTIONS_ENABLED === 'true',
          externalFetchAttempts: blockedFetchCalls
        });
      } catch (error) {
        return Response.json({ ok: false, error: String(error?.message ?? error) }, { status: 409 });
      }
    }

    if (url.pathname === '/workflow-continue') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      if (!env.WORKFLOW_TEST || typeof env.WORKFLOW_TEST.get !== 'function') {
        return Response.json({ ok: false, error: 'Local Workflow binding missing' }, { status: 500 });
      }
      let body;
      try { body = await request.json(); } catch {
        return Response.json({ ok: false, error: 'Invalid Workflow continuation payload' }, { status: 400 });
      }
      const instanceId = body?.instanceId;
      if (typeof instanceId !== 'string' || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(instanceId)) {
        return Response.json({ ok: false, error: 'Invalid local Workflow continuation identifier' }, { status: 400 });
      }
      try {
        const instance = await env.WORKFLOW_TEST.get(instanceId);
        await instance.sendEvent({
          type: 'continue-local-proof',
          payload: { resumedAfterRestart: true }
        });
        return Response.json({ ok: true, instanceId });
      } catch (error) {
        return Response.json({ ok: false, error: String(error?.message ?? error) }, { status: 409 });
      }
    }
    if (url.pathname === '/workflow-status') {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
      if (!env.DB || typeof env.DB.prepare !== 'function' ||
          !env.WORKFLOW_TEST || typeof env.WORKFLOW_TEST.get !== 'function') {
        return Response.json({ ok: false, error: 'Local Workflow or D1 binding missing' }, { status: 500 });
      }
      const instanceId = url.searchParams.get('instance_id');
      const markerId = url.searchParams.get('marker_id');
      if (!instanceId || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(instanceId) ||
          !markerId || !/^local_workflow_[A-Za-z0-9_-]{1,80}$/u.test(markerId)) {
        return Response.json({ ok: false, error: 'Invalid local Workflow status parameters' }, { status: 400 });
      }
      try {
        const [instance, phaseOne, phaseTwo, phaseOneError, phaseTwoError, waitMarker] = await Promise.all([
          env.WORKFLOW_TEST.get(instanceId),
          env.DB.prepare("SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test' AND record_id=?")
            .bind(markerId + ':phase-one').first(),
          env.DB.prepare("SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test' AND record_id=?")
            .bind(markerId + ':phase-two').first(),
          env.DB.prepare("SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test_error' AND record_id=?")
            .bind(markerId + ':phase-one-error').first(),
          env.DB.prepare("SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test_error' AND record_id=?")
            .bind(markerId + ':phase-two-error').first(),
          env.DB.prepare("SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_workflow_test' AND record_id=?")
            .bind(markerId + ':waiting').first()
        ]);
        const status = await instance.status();
        const phaseOnePayload = phaseOne?.payload_json ? JSON.parse(phaseOne.payload_json) : null;
        const phaseTwoPayload = phaseTwo?.payload_json ? JSON.parse(phaseTwo.payload_json) : null;
        const phaseOneErrorPayload = phaseOneError?.payload_json ? JSON.parse(phaseOneError.payload_json) : null;
        const phaseTwoErrorPayload = phaseTwoError?.payload_json ? JSON.parse(phaseTwoError.payload_json) : null;
        const waitMarkerPayload = waitMarker?.payload_json ? JSON.parse(waitMarker.payload_json) : null;
        return Response.json({
          ok: true,
          workflowStatus: status?.status ?? 'unknown',
          workflowError: status?.error ? {
            name: typeof status.error.name === 'string' ? status.error.name.slice(0, 80) : null,
            message: typeof status.error.message === 'string' ? status.error.message.slice(0, 500) : null,
            stack: typeof status.error.stack === 'string' ? status.error.stack.slice(0, 2_000) : null
          } : null,
          phaseOneError: phaseOneErrorPayload,
          phaseOneMarkerCount: phaseOnePayload?.continuationEnvelope ? 1 : 0,
          waitMarkerCount: waitMarkerPayload?.phase === 'waiting' ? 1 : 0,
          phaseTwoMarkerCount: phaseTwoPayload?.continuationEnvelope ? 1 : 0,
          phaseOneEnvelope: phaseOnePayload?.continuationEnvelope ?? null,
          phaseTwoEnvelope: phaseTwoPayload?.continuationEnvelope ?? null,
          phaseTwoError: phaseTwoErrorPayload ?? null,
          phaseOneStubbedReadRequests: phaseOnePayload?.stubbedReadRequests ?? 0,
          phaseTwoStubbedReadRequests: phaseTwoPayload?.stubbedReadRequests ?? 0,
          phaseOnePublicWritesEnabled: phaseOnePayload?.publicWritesEnabled ?? null,
          phaseTwoPublicWritesEnabled: phaseTwoPayload?.publicWritesEnabled ?? null,
          publicWritesEnabled: env.RUSTY_PUBLIC_ACTIONS_ENABLED === 'true',
          externalFetchAttempts: blockedFetchCalls
        });
      } catch (error) {
        return Response.json({ ok: false, error: String(error?.message ?? error) }, { status: 404 });
      }
    }

    if (url.pathname === '/restart-check') {
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      const diagnosticRunId = url.searchParams.get('run_id');
      if (!diagnosticRunId || !/^[A-Za-z0-9_-]{1,80}$/u.test(diagnosticRunId)) {
        return Response.json({ ok: false, error: 'Invalid restart-persistence proof parameters' }, { status: 400 });
      }
      const markerId = 'd1-replay-' + diagnosticRunId;
      const row = await env.DB.prepare(
        "SELECT payload_json FROM rusty_runtime_records WHERE record_type='isolated_d1_replay' AND record_id=?"
      ).bind(markerId).first();
      let marker = null;
      try { marker = row?.payload_json ? JSON.parse(row.payload_json) : null; } catch { marker = null; }
      const checks = marker?.checks && typeof marker.checks === 'object' ? marker.checks : {};
      const checksPassed = Object.keys(checks).length > 0 && Object.values(checks).every(value => value === true);
      const persisted = marker?.status === 'completed' && checksPassed;
      const writerInstanceId = typeof marker?.isolateInstanceId === 'string' ? marker.isolateInstanceId : null;
      const instanceChanged = Boolean(writerInstanceId && writerInstanceId !== getIsolateInstanceId());
      const markerFromPhaseOne = marker?.deploymentMarker === 'phase-one';
      const runningPhaseTwo = env.RUSTY_ISOLATED_DEPLOYMENT_MARKER === 'phase-two';
      const publicWritesEnabled = env.RUSTY_PUBLIC_ACTIONS_ENABLED === 'true';
      const outboundNetwork = env.RUSTY_ISOLATED_NO_NETWORK === 'true' ? 'blocked' : 'not-guarded';
      return Response.json({
        ok: persisted && instanceChanged && markerFromPhaseOne && runningPhaseTwo &&
          !publicWritesEnabled && outboundNetwork === 'blocked',
        mode: 'isolated-restart-persistence',
        markerId,
        markerStatus: marker?.status ?? 'missing',
        markerChecksPassed: checksPassed,
        markerFromPhaseOne,
        runningPhaseTwo,
        instanceChanged,
        writerInstanceId,
        isolateInstanceId: getIsolateInstanceId(),
        publicWritesEnabled,
        outboundNetwork
      });
    }
    if (url.pathname === '/lease-concurrency-check') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      const diagnosticRunId = url.searchParams.get('run_id');
      if (!diagnosticRunId || !/^[A-Za-z0-9_-]{1,80}$/u.test(diagnosticRunId)) {
        return Response.json({ ok: false, error: 'Invalid concurrency proof parameters' }, { status: 400 });
      }
      try {
        await resetIsolatedRuntimeState(env);
        const now = new Date().toISOString();
        const initialState = { activeRun: null, recoveryAlarm: null, nextHeartbeatAt: null, lastRun: null };
        await env.DB.prepare(`INSERT INTO rusty_runtime_records
          (record_type,record_id,created_at,updated_at,payload_json) VALUES (?,?,?,?,?)`)
          .bind('heartbeat_state', 'singleton', now, now, JSON.stringify(initialState)).run();
        const runtime = testRuntime(env);
        const attempts = await Promise.all([
          runtime.repository.acquireHeartbeatLease(diagnosticRunId + '-one', now, 60_000),
          runtime.repository.acquireHeartbeatLease(diagnosticRunId + '-two', now, 60_000)
        ]);
        const winners = attempts.filter(result => result.acquired === true);
        const blocked = attempts.filter(result => result.acquired !== true);
        let completed = false;
        if (winners.length === 1) {
          await runtime.repository.completeHeartbeat(winners[0].runId, new Date().toISOString(), {
            status: 'completed', reason: 'isolated-concurrent-lease-proof'
          }, null);
          const finalState = await runtime.repository.getHeartbeatState();
          completed = finalState?.activeRun === null &&
            finalState?.lastRun?.runId === winners[0].runId &&
            finalState?.lastRun?.status === 'completed';
        }
        const ok = winners.length === 1 && blocked.length === 1 &&
          blocked[0].reason === 'heartbeat-already-running' && completed;
        return Response.json({
          ok,
          mode: 'isolated-concurrent-heartbeat-lease-proof',
          simultaneousAttempts: attempts.length,
          acquiredLeases: winners.length,
          blockedLeases: blocked.length,
          blockedReason: blocked[0]?.reason ?? null,
          winningRunId: winners[0]?.runId ?? null,
          winningLeaseReleased: completed,
          publicWritesEnabled: runtime.publicWritesEnabled,
          externalNetwork: 'blocked-by-test-adapter',
          externalFetchAttempts: blockedFetchCalls
        });
      } catch (error) {
        return Response.json({
          ok: false,
          error: String(error?.message ?? error),
          publicWritesEnabled: false,
          externalNetwork: 'blocked-by-test-adapter',
          externalFetchAttempts: blockedFetchCalls
        }, { status: 500 });
      }
    }

    if (url.pathname === '/network-self-test') {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
      const now = new Date().toISOString();
      const cutoff = new Date(Date.now() - 30_000).toISOString();
      let rateLimitChanges = 0;
      try {
        const rateLimit = await env.DB.prepare(`
          INSERT INTO rusty_runtime_records (
            record_type, record_id, state, created_at, updated_at, payload_json
          ) VALUES ('diagnostic_rate_limit', 'network-self-test', 'active', ?, ?, '{}')
          ON CONFLICT(record_type, record_id) DO UPDATE SET updated_at=excluded.updated_at
          WHERE rusty_runtime_records.updated_at <= ?
        `).bind(now, now, cutoff).run();
        rateLimitChanges = rateLimit.meta?.changes ?? rateLimit.changes ?? 0;
      } catch {
        return Response.json({ ok: false, reason: 'network-self-test-rate-limit-store-unavailable' }, { status: 503 });
      }
      if (rateLimitChanges !== 1) {
        return Response.json({ ok: false, reason: 'network-self-test-rate-limited' }, { status: 429 });
      }
      try {
        if (!env.DB || typeof env.DB.prepare !== 'function') throw new Error('Isolated D1 binding missing');
        const runtime = testRuntime(env);
        // Exercise one real read adapter only. The earlier version also ran
        // notification pagination and a full research cycle, which made this
        // diagnostic unnecessarily expensive against remote D1 and could
        // resemble live work. No heartbeat, inbox sync, research cycle or AI
        // call belongs in this network-guard proof.
        let profile = null;
        let profileError = null;
        try {
          profile = await runtime.ports.platform.checkPublicProfile();
        } catch (error) {
          profileError = String(error?.message ?? error);
        }
        const communityActionsDisabled = (runtime.ports?.communityActions ?? null) === null;
        const blockedOutboundAttempts = runtime.networkGuard?.blockedAttempts ?? 0;
        const networkGuardEnabled = runtime.networkGuard?.enabled === true;
        const profileRequestBlocked = blockedOutboundAttempts > 0 &&
          (profile?.available !== true || Boolean(profileError));
        return Response.json({
          ok: runtime.publicWritesEnabled === false &&
            communityActionsDisabled &&
            networkGuardEnabled &&
            profileRequestBlocked &&
            blockedFetchCalls === 0,
          mode: 'isolated-outbound-network-proof',
          publicWritesEnabled: runtime.publicWritesEnabled,
          communityActionsDisabled,
          profileAvailable: profile?.available === true,
          profileRequestBlocked,
          profileError: profileError ? 'blocked-by-isolated-network-guard' : null,
          externalNetwork: 'blocked-before-injected-fetch',
          networkGuardEnabled,
          blockedOutboundAttempts,
          injectedFetchCalls: blockedFetchCalls
        });
      } catch (error) {
        return Response.json({
          ok: false,
          error: String(error?.message ?? error),
          externalNetwork: 'blocked-before-injected-fetch',
          blockedOutboundAttempts: 0,
          injectedFetchCalls: blockedFetchCalls
        }, { status: 500 });
      }
    }

    if (url.pathname === '/self-test') {
      return Response.json({
        ok: false,
        reason: 'real-ai-self-test-disabled-in-isolated-worker',
        publicWritesEnabled: false,
        externalFetchAttempts: blockedFetchCalls
      }, { status: 410 });
    }
    return new Response('Not found', { status: 404 });
  }
};

