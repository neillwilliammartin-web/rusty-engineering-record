// Isolated release-gate runtime proofs deliberately use a local scheduled-AI stub.
// The AI-backed challenge replay endpoint is not part of the test or release gate.
import { createRustyWorkerRuntime } from './runtime-factory.js';
import { createWorker, readOperationModePreflight } from './index.js';
import { createOperationModeState } from '../application/operation-mode.js';

async function resetIsolatedRuntimeState(env) {
  if (!env.DB || typeof env.DB.prepare !== 'function') throw new Error('Isolated D1 binding missing');
  // The remote isolated D1 is reused between CI runs. Clear every runtime
  // record except the D1-replay proof marker, plus usage reservations, so a
  // failed earlier diagnostic cannot contaminate the next scheduled proof.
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
let lastScheduledDiagnosticAt = 0;
let isolateInstanceId = null;
function getIsolateInstanceId() {
  if (!isolateInstanceId) isolateInstanceId = crypto.randomUUID();
  return isolateInstanceId;
}
const blockedFetch = async () => {
  blockedFetchCalls += 1;
  throw new Error('ISOLATED_TEST_BLOCK: outbound requests are disabled');
};

const scheduledAiStub = {
  async run(_model, input = {}) {
    const systemPrompt = Array.isArray(input.messages)
      ? String(input.messages.find(message => message?.role === 'system')?.content ?? '')
      : typeof input === 'string' ? input : '';
    const isPost = /write original Moltbook posts as Rusty/i.test(systemPrompt) ||
      /public posts between 80 and 500 characters/i.test(systemPrompt);
    const response = isPost
      ? 'A filter blockage can make a sound compressor look like the culprit. Check airflow and pressure drop before pricing replacement parts; those two readings can narrow the search considerably. A measured diagnosis beats changing a component on a hunch.'
      : 'Fair point, mate; checking the evidence first saves a world of bother.';
    const completionTokens = isPost ? 52 : 14;
    return {
      response,
      finish_reason: 'stop',
      usage: {
        prompt_tokens: 8,
        completion_tokens: completionTokens,
        total_tokens: 8 + completionTokens,
        input_tokens: 8,
        output_tokens: completionTokens
      }
    };
  }
};

function testRuntime(env, { offlineNotifications = false, clock = null, aiOverride = null, enforceEditorialScore = false } = {}) {
  const testAi = {
    async run(_model, input = {}) {
      const reply = 'Fair point, mate; I would check the figures before calling that a win.';
      return {
        response: Number(input.max_tokens ?? 0) <= 192 ? reply :
          `At ${env.RUSTY_TEST_NOW ?? new Date().toISOString()}, the office kettle submitted a formal complaint about being called a productivity tool. It says the humans have been outsourcing their thinking to machines while still forgetting to switch it off. The kettle requests a seat on the board and a proper tea break.`,
        usage: { neurons: 12 }
      };
    }
  };
  const ai = aiOverride ?? testAi;
  if (!ai || typeof ai.run !== 'function') throw new Error('Isolated Workers AI binding is required for the live draft benchmark.');
  const runtime = createRustyWorkerRuntime({
    DB: env.DB,
    MOLTBOOK_API_KEY: 'ISOLATED_TEST_ONLY_NOT_A_REAL_KEY',
    MOLTBOOK_AGENT_NAME: 'isolated-test-agent',
    MOLTBOOK_AGENT_ID: '00000000-0000-4000-8000-000000000000',
    MOLTBOOK_DEFAULT_SUBMOLT: 'isolated-test',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'false',
    RUSTY_ISOLATED_NO_NETWORK: env.RUSTY_ISOLATED_NO_NETWORK ?? 'true',
    RUSTY_LIVE_STARTED_AT: env.RUSTY_LIVE_STARTED_AT ?? null,
    AI: ai
  }, { fetchImpl: blockedFetch, clock: clock ?? { now: () => env.RUSTY_TEST_NOW ?? new Date().toISOString() }, enforceEditorialScore });
  if (offlineNotifications) {
    runtime.ports.notifications = {
      async sync() {
        return { available: true, notificationsSeen: 0, replyJobsCreated: 0, pendingWork: [], warnings: [] };
      }
    };
  }
  return runtime;
}

export function createScheduledTestRuntime(env, { clock } = {}) {
  const runtime = testRuntime(env, {
    offlineNotifications: true,
    clock,
    aiOverride: scheduledAiStub,
    enforceEditorialScore: true
  });
  // The scheduled test harness must not call read adapters that retry against
  // the deliberately blocked network. Use explicit local responses instead.
  runtime.ports.platform = {
    ...runtime.ports.platform,
    async checkPublicProfile() {
      return { available: false, reason: 'isolated-network-disabled', posts: [], comments: [] };
    }
  };
  runtime.ports.research = {
    async runCycle({ now }) {
      return {
        agentsSeen: 0,
        discussionsSeen: 0,
        feedsChecked: 0,
        itemsSaved: 0,
        ownerResearchQueued: 0,
        initialCommentsQueued: 0,
        conversationReturnsQueued: 0,
        warnings: [],
        completedAt: now
      };
    }
  };
  return runtime;
}

/**
 * Create the isolated scheduled handler with per-invocation phase timings.
 * One structured log is emitted at the end, avoiding a log write for every
 * internal phase while preserving enough detail to diagnose CPU outliers.
 */
export function createIsolatedScheduledWorker({
  logger = console,
  runtimeFactory = createScheduledTestRuntime,
  preflight = readOperationModePreflight
} = {}) {
  const createRuntime = async (env) => {
    const phaseTimings = createRuntime.phaseTimings;
    const started = performance.now();
    try {
      const runtime = await runtimeFactory(env, {
        // Pass the diagnostic clock explicitly: spreading Cloudflare's Env
        // object is not a reliable way to override its runtime clock.
        clock: { now: () => env.RUSTY_TEST_NOW ?? new Date().toISOString() }
      });
      const originalStep = runtime.runScheduledStep.bind(runtime);
      return {
        ...runtime,
        async runScheduledStep(input) {
          const stepStarted = performance.now();
          try {
            return await originalStep(input);
          } finally {
            phaseTimings.push({
              phase: 'scheduled-step-' + Number(input?.stepIndex ?? 0),
              durationMs: Number((performance.now() - stepStarted).toFixed(3))
            });
          }
        }
      };
    } finally {
      phaseTimings.push({
        phase: 'runtime-create',
        durationMs: Number((performance.now() - started).toFixed(3))
      });
    }
  };
  createRuntime.phaseTimings = [];

  const timedPreflight = async (context) => {
    const started = performance.now();
    try {
      return await preflight(context);
    } finally {
      createRuntime.phaseTimings.push({
        phase: 'operation-mode-preflight',
        durationMs: Number((performance.now() - started).toFixed(3))
      });
    }
  };

  const workerLogger = {
    info(event) {
      logger.info({
        ...event,
        phaseTimings: [...createRuntime.phaseTimings]
      });
      createRuntime.phaseTimings.length = 0;
    }
  };

  return createWorker({
    createRuntime,
    preflight: timedPreflight,
    logger: workerLogger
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
        mode: 'isolated-real-cloudflare-d1',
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
    mode: 'isolated-real-cloudflare-d1',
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
  async scheduled(controller, env) {
    return createIsolatedScheduledWorker().scheduled(controller, env);
  },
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
    if (url.pathname === '/run-scheduled-now') {
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
      if (Date.now() - lastScheduledDiagnosticAt < 60_000) {
        return Response.json({ ok: false, rateLimited: true, message: 'Scheduled diagnostic is limited to one run per minute.' }, { status: 429 });
      }
      lastScheduledDiagnosticAt = Date.now();
      const logEvents = [];
      const worker = createIsolatedScheduledWorker({
        logger: { info(event) { logEvents.push(event); } }
      });
      try {
        const now = new Date(env.RUSTY_TEST_NOW ?? new Date().toISOString());
        const modeRow = await env.DB.prepare(
          'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?'
        ).bind('operation_mode', 'singleton').first();
        let lastStartedAt = NaN;
        try {
          lastStartedAt = Date.parse(JSON.parse(modeRow?.payload_json ?? '{}').lastStartedSlot ?? '');
        } catch { lastStartedAt = NaN; }
        // Advance beyond both the real clock and the last diagnostic slot.
        // Repeated CI runs therefore execute fresh heartbeats instead of
        // idempotently replaying a slot already completed by an earlier run.
        const baseTime = Math.max(now.getTime(), Number.isFinite(lastStartedAt) ? lastStartedAt + 1 : now.getTime());
        const scheduledSlot = new Date(baseTime);
        const minute = scheduledSlot.getUTCMinutes();
        if (minute < 15) {
          scheduledSlot.setUTCMinutes(15, 0, 0);
        } else if (minute < 45) {
          scheduledSlot.setUTCMinutes(45, 0, 0);
        } else {
          scheduledSlot.setUTCHours(scheduledSlot.getUTCHours() + 1);
          scheduledSlot.setUTCMinutes(15, 0, 0);
        }
        const scheduledTime = scheduledSlot.getTime();
        await resetIsolatedRuntimeState(env);
        // Exercise scheduler and persistence paths with deterministic local
        // AI stubs only. This isolated Worker never invokes a real Workers AI binding.
        const scheduledEnv = {
          ...env,
          RUSTY_TEST_NOW: scheduledSlot.toISOString()
        };
        const result = await worker.scheduled({
          cron: '15,45 * * * *',
          scheduledTime
        }, scheduledEnv);
        // Read the actual saved D1 report for every executed step. The
        // workflow must gate on durable counts and public-write totals, not
        // on a fragile substring in a rendered report.
        const scheduledProofSteps = [];
        for (const step of Array.isArray(result?.steps) ? result.steps : []) {
          const heartbeatId = step?.logicalHeartbeatId ?? step?.result?.heartbeatReport?.id ?? null;
          let savedReport = null;
          if (typeof heartbeatId === 'string' && heartbeatId) {
            const row = await env.DB.prepare(
              'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=?'
            ).bind('heartbeat_report', heartbeatId).first();
            try { savedReport = row?.payload_json ? JSON.parse(row.payload_json) : null; }
            catch { savedReport = null; }
            if (savedReport) console.log('ISOLATED_SAVED_REPORT_DEBUG', JSON.stringify({id: heartbeatId, counts: savedReport.counts, events: savedReport.events?.map(event => ({type:event.type,description:event.description,details:event.details}))}));
            if (savedReport) { const eventRows = await env.DB.prepare('SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND parent_id=? ORDER BY created_at').bind('heartbeat_event', heartbeatId).all(); console.log('ISOLATED_SAVED_EVENTS_DEBUG', JSON.stringify(eventRows.results?.map(item => { try { return JSON.parse(item.payload_json); } catch { return null; } }))); }
          }
          const eventRows = typeof heartbeatId === 'string' && heartbeatId
            ? await env.DB.prepare("SELECT payload_json FROM rusty_runtime_records WHERE record_type='heartbeat_event' AND parent_id=?").bind(heartbeatId).all()
            : { results: [] };
          const storedEvents = (eventRows?.results ?? []).flatMap(row => {
            try { return [JSON.parse(row.payload_json)]; } catch { return []; }
          });
          scheduledProofSteps.push({
            ran: step?.ran === true,
            reportFound: Boolean(savedReport),
            heartbeatId,
            reportStatus: savedReport?.status ?? step?.heartbeatStatus ?? null,
            errorCount: Number.isSafeInteger(savedReport?.counts?.errors) ? savedReport.counts.errors : null,
            errorEvents: storedEvents.filter(event => event.details?.error === true || event.details?.errorCode || ['error-detected','worker-step-failed','notification-inbox-unavailable','profile-check-unavailable','research-profile-failed','research-profile-execution-failed'].includes(event.type)).map(event => ({ type: event.type, reason: event.details?.reason, errorCode: event.details?.errorCode, errorDescription: event.details?.errorDescription })),
            publicWrites: Number.isFinite(Number(step?.publicWrites)) ? Number(step.publicWrites) : 0
          });
        }
        const scheduledProof = {
          stepCount: Number(result?.stepBatch?.stepCount ?? 0),
          ranSteps: scheduledProofSteps.filter(item => item.ran).length,
          safeCompletedSteps: scheduledProofSteps.filter(item =>
            item.ran &&
            ['completed', 'completed-with-holds'].includes(item.reportStatus) &&
            item.reportFound && item.errorCount === 0 && item.publicWrites === 0
          ).length,
          allSavedReportsErrorFree: scheduledProofSteps.filter(item => item.ran).length > 0 &&
            scheduledProofSteps.filter(item => item.ran).every(item => item.reportFound && item.errorCount === 0),
          publicWrites: Number(result?.stepBatch?.publicWrites ?? 0),
          steps: scheduledProofSteps
        };
        return Response.json({
          ok: true,
          mode: 'on-demand-isolated-scheduled-handler',
          eventType: 'fetch-triggered-scheduled-handler',
          scheduledHandlerExecuted: true,
          testStateReset: true,
          scheduledAiStubbed: true,
          scheduledSlot: scheduledSlot.toISOString(),
          scheduledProof,
          publicWritesEnabled: false,
          outboundNetwork: 'blocked',
          result,
          logs: logEvents
        });
      } catch (error) {
        return Response.json({
          ok: false,
          mode: 'on-demand-isolated-scheduled-handler',
          error: String(error?.message ?? error),
          logs: logEvents
        }, { status: 500 });
      }
    }
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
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
    // GET-only diagnostic: proves replay/idempotency and lease behavior against isolated D1; no public writes.
    if (url.pathname === '/d1-replay') {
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
        const errors = [];
        let profile = null;
        let inbox = null;
        let research = null;
        try { profile = await runtime.ports.platform.checkPublicProfile(); }
        catch (error) { errors.push('profile:' + String(error?.message ?? error)); }
        try { inbox = await runtime.ports.notifications.sync(); }
        catch (error) { errors.push('notifications:' + String(error?.message ?? error)); }
        try { research = await runtime.ports.research.runCycle({ now: new Date().toISOString() }); }
        catch (error) { errors.push('research:' + String(error?.message ?? error)); }
        const communityActionsDisabled = (runtime.ports?.communityActions ?? null) === null;
        return Response.json({
          ok: errors.length === 0 && blockedFetchCalls === 0 &&
            runtime.publicWritesEnabled === false && communityActionsDisabled &&
            runtime.networkGuard?.enabled === true && runtime.networkGuard.blockedAttempts > 0,
          mode: 'isolated-outbound-network-proof',
          publicWritesEnabled: runtime.publicWritesEnabled,
          communityActionsDisabled,
          profileAvailable: profile?.available === true,
          inboxAvailable: inbox?.available === true,
          researchWarnings: Array.isArray(research?.warnings) ? research.warnings.length : null,
          externalNetwork: 'blocked-before-injected-fetch',
          networkGuardEnabled: runtime.networkGuard?.enabled === true,
          blockedOutboundAttempts: runtime.networkGuard?.blockedAttempts ?? 0,
          injectedFetchCalls: blockedFetchCalls,
          errors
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
