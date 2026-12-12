// Isolated release-gate runtime proofs deliberately use a local scheduled-AI stub.
// The AI-backed challenge replay endpoint is not part of the test or release gate.
import { createRustyWorkerRuntime } from './runtime-factory.js';
import { createWorker, readOperationModePreflight } from './index.js';
import { createAccountedAiRunner } from '../content/ai-writing-service.js';
import { createMoltbookVerificationHandler, createWorkersAiChallengeSolver, DEFAULT_CHALLENGE_SOLVER_MODEL } from '../platform/moltbook-verification.js';
import { REAL_MOLTBOOK_CHALLENGE_REPLAYS } from './fixtures/real-moltbook-challenge-replays.js';

let blockedFetchCalls = 0;
let lastD1ReplayAt = 0;
let lastScheduledDiagnosticAt = 0;
let lastVerificationDiagnosticAt = 0;
const blockedFetch = async () => {
  blockedFetchCalls += 1;
  throw new Error('ISOLATED_TEST_BLOCK: outbound requests are disabled');
};

function testRuntime(env, { offlineNotifications = false, clock = null, useBoundAi = false } = {}) {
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
  const ai = useBoundAi ? env.AI : testAi;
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
  }, { fetchImpl: blockedFetch, clock: clock ?? { now: () => env.RUSTY_TEST_NOW ?? new Date().toISOString() }, enforceEditorialScore: useBoundAi });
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
    useBoundAi: env.RUSTY_SCHEDULED_AI_STUB === 'true'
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

async function runD1Replay(env, runId) {
  const runtime = testRuntime(env);
  const repository = runtime.repository;
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  // Use the immutable GitHub Actions run+attempt identity, not a daily marker.
  // A new workflow attempt gets a new record; a duplicate call in the same
  // attempt can only read the prior result and can never silently replay it.
  const markerId = 'd1-replay-' + runId;
  const markerPayload = { day, runId, startedAt: now, status: 'running' };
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
        runId,
        markerId,
        alreadyRunToday: true,
        mode: 'isolated-real-cloudflare-d1',
        checks: previous.checks,
        publicWritesEnabled: false,
        externalFetchAttempts: 0,
        note: 'Returning the persisted result for this exact isolated workflow attempt.'
      };
    }
    const previousUpdate = Date.parse(existing?.updated_at ?? '');
    if (previous.status === 'running' && Number.isFinite(previousUpdate) &&
        Date.now() - previousUpdate < 5 * 60_000) {
      return { ok: false, runId, markerId, alreadyRunning: true, message: 'This isolated D1 replay is already running.' };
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
    runId,
    markerId,
    alreadyRunToday: false,
    mode: 'isolated-real-cloudflare-d1',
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
        const now = new Date();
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
        // Exercise the scheduler and persistence paths without spending the
        // real Workers AI daily budget. The separate /self-test route below
        // still uses the bound AI service for genuine post/comment/reply drafts.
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
        const scheduledEnv = {
          ...env,
          AI: scheduledAiStub,
          RUSTY_SCHEDULED_AI_STUB: 'true',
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
          }
          scheduledProofSteps.push({
            ran: step?.ran === true,
            reportFound: Boolean(savedReport),
            heartbeatId,
            reportStatus: savedReport?.status ?? step?.heartbeatStatus ?? null,
            errorCount: Number.isSafeInteger(savedReport?.counts?.errors) ? savedReport.counts.errors : null,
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
          allSavedReportsErrorFree: scheduledProofSteps.length > 0 &&
            scheduledProofSteps.every(item => item.reportFound && item.errorCount === 0),
          publicWrites: Number(result?.stepBatch?.publicWrites ?? 0),
          steps: scheduledProofSteps
        };
        return Response.json({
          ok: true,
          mode: 'on-demand-isolated-scheduled-handler',
          eventType: 'fetch-triggered-scheduled-handler',
          scheduledHandlerExecuted: true,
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
        suppliedTokenMatches: Boolean(diagnosticToken && request.headers.get('x-rusty-isolated-test-token') === diagnosticToken)
      });
    }
    // GET-only diagnostic: proves replay/idempotency and lease behavior against isolated D1; no public writes.
    if (url.pathname === '/d1-replay') {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      const runId = url.searchParams.get('run_id') ?? '';
      if (!/^[0-9]{1,20}-[0-9]{1,4}$/.test(runId)) {
        return Response.json({ ok: false, error: 'A valid workflow run and attempt ID is required.' }, { status: 400 });
      }
      if (Date.now() - lastD1ReplayAt < 30_000) {
        return Response.json({ ok: false, rateLimited: true, message: 'Please wait before running the isolated replay again.' }, { status: 429 });
      }
      lastD1ReplayAt = Date.now();
      try {
        return Response.json(await runD1Replay(env, runId));
      } catch (error) {
        return Response.json({
          ok: false,
          runId,
          markerId: 'd1-replay-' + runId,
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

    if (url.pathname === '/verification-self-test') {
      if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      if (!env.AI || typeof env.AI.run !== 'function') {
        return Response.json({ ok: false, error: 'Isolated Workers AI binding missing' }, { status: 500 });
      }
      if (Date.now() - lastVerificationDiagnosticAt < 60_000) {
        return Response.json({ ok: false, rateLimited: true }, { status: 429 });
      }
      lastVerificationDiagnosticAt = Date.now();
      const blockedBefore = blockedFetchCalls;
      let aiCalls = 0;
      let verificationCalls = 0;
      const submittedAnswers = [];
      let expectedAnswerForSubmission = null;
      let currentFixtureId = null;
      const learningRecords = [];
      const rawSolverDiagnostics = [];
      try {
        const runtime = testRuntime(env, { useBoundAi: true });
        const aiClock = { now: () => new Date().toISOString() };
        const accountedAi = createAccountedAiRunner({
          ai: {
            async run(model, input) {
              aiCalls += 1;
              return env.AI.run(model, input);
            }
          },
          repository: runtime.repository,
          clock: aiClock,
          purpose: 'verification',
          model: DEFAULT_CHALLENGE_SOLVER_MODEL,
          maxInputChars: 2_500,
          maxOutputTokens: 512
        });
        const solver = createWorkersAiChallengeSolver(accountedAi, { model: DEFAULT_CHALLENGE_SOLVER_MODEL });
        const describeShape = value => {
          if (Array.isArray(value)) return {
            type: 'array', length: value.length,
            itemTypes: value.slice(0, 8).map(item => item === null ? 'null' : Array.isArray(item) ? 'array' : typeof item),
            itemKeys: value.slice(0, 8).map(item => Object.keys(item && typeof item === 'object' ? item : {}).slice(0, 10))
          };
          if (value === null) return { type: 'null' };
          if (value && typeof value === 'object') return { type: 'object', keys: Object.keys(value).slice(0, 12) };
          return { type: typeof value };
        };
        const classifySolverError = error => {
          const message = String(error?.message ?? error ?? '').toLowerCase();
          const category = /timeout|deadline|abort/u.test(message) ? 'timeout'
            : /rate.?limit|\\b429\\b/u.test(message) ? 'rate-limit'
              : /neuron|budget|quota/u.test(message) ? 'usage-budget'
                : /auth|\\b401\\b|\\b403\\b/u.test(message) ? 'authentication'
                  : /network|fetch|connect|upstream|unavailable/u.test(message) ? 'network-or-provider'
                    : 'unclassified';
          const name = typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,60}$/u.test(error.name)
            ? error.name : null;
          const code = typeof error?.code === 'string' && /^[A-Za-z0-9_.-]{1,60}$/u.test(error.code)
            ? error.code : null;
          const status = Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599
            ? error.status : null;
          return { category, name, code, status, messageLength: message.length };
        };
        const solveAndRecord = async (...args) => {
          try {
            const output = await solver(...args);
            let rawParsed = null;
            try { rawParsed = typeof output?._rawResponse === 'string' ? JSON.parse(output._rawResponse) : null; } catch { rawParsed = null; }
            rawSolverDiagnostics.push({
              threw: false,
              outputKeys: Object.keys(output && typeof output === 'object' ? output : {}).slice(0, 20),
              responseDiagnosticsPresent: Boolean(output?._responseDiagnostics),
              rawResponseLength: typeof output?._rawResponse === 'string' ? output._rawResponse.length : null,
              parseFailed: output?._parseFailed === true,
              operandA: describeShape(output?.operandA),
              operandB: describeShape(output?.operandB),
              confidence: describeShape(output?.confidence),
              rawResponseKeys: Object.keys(rawParsed && typeof rawParsed === 'object' ? rawParsed : {}).slice(0, 12),
              rawOperandA: describeShape(rawParsed?.operandA),
              rawOperandB: describeShape(rawParsed?.operandB),
              rawConfidence: describeShape(rawParsed?.confidence)
            });
            return output;
          } catch (error) {
            rawSolverDiagnostics.push({ threw: true, error: classifySolverError(error) });
            throw error;
          }
        };
        const directSolverPreflight = {
          attempted: false,
          solverAvailable: typeof solver === 'function',
          skippedReason: 'two independent passes per captured challenge are the verification proof'
        };
        const handler = createMoltbookVerificationHandler({
          apiKey: 'ISOLATED_TEST_ONLY_NOT_A_REAL_KEY',
          solveChallenge: solveAndRecord,
          clock: () => Date.now(),
          saveAttempt: async record => {
            learningRecords.push(record);
            return true;
          },
          fetchImpl: async (url, init = {}) => {
            const target = new URL(url);
            if (target.protocol !== 'https:' || target.pathname !== '/api/v1/verify') {
              throw new Error('Unexpected isolated verification URL');
            }
            verificationCalls += 1;
            const answer = JSON.parse(init.body ?? '{}').answer ?? null;
            submittedAnswers.push(answer);
            const accepted = Number(answer) === Number(expectedAnswerForSubmission);
            return new Response(JSON.stringify({
              success: accepted,
              content_type: 'comment',
              content_id: 'isolated-' + currentFixtureId
            }), { status: 200, headers: { 'content-type': 'application/json' } });
          }
        });
        const challengeResults = [];
        for (const fixture of REAL_MOLTBOOK_CHALLENGE_REPLAYS) {
          expectedAnswerForSubmission = fixture.expected.answer;
          currentFixtureId = fixture.id;
          const aiCallsBefore = aiCalls;
          const verificationCallsBefore = verificationCalls;
          const learningRecordsBefore = learningRecords.length;
          const result = await handler({
            success: true,
            data: {
              verification_required: true,
              verification: {
                verification_code: 'moltbook_verify_isolated_' + fixture.id,
                challenge_text: fixture.challengeText,
                expires_at: new Date(Date.now() + 4 * 60_000).toISOString()
              }
            }
          }, { actionId: fixture.id, kind: 'comment' });
          const saved = learningRecords.slice(learningRecordsBefore).at(-1) ?? null;
          const interpretation = saved?.verifiedInterpretation ?? null;
          const verificationAttempts = result.verificationAttempts ?? [];
          const finalPasses = verificationAttempts.slice(-2);
          const finalIndependentParsesAccepted = finalPasses.length === 2 &&
            finalPasses.every(item => item.acceptedByLocalChecks === true);
          const answer = submittedAnswers.at(-1) ?? null;
          const answerMatched = Number(answer) === Number(fixture.expected.answer);
          const operandsMatched = interpretation?.operandA === fixture.expected.operandA &&
            interpretation?.operandB === fixture.expected.operandB &&
            interpretation?.operator === fixture.expected.operator;
          const learningRecordSavedForChallenge = result.learningRecordSaved === true && Boolean(saved);
          const passed = result.status === 'verified' && saved?.status === 'verified' &&
            answerMatched && operandsMatched && learningRecordSavedForChallenge &&
            finalIndependentParsesAccepted;
          challengeResults.push({
            fixtureId: fixture.id,
            capturedAt: fixture.capturedAt,
            status: result.status,
            answer,
            answerMatched,
            operandsMatched,
            operandA: interpretation?.operandA ?? null,
            operandB: interpretation?.operandB ?? null,
            operator: interpretation?.operator ?? null,
            verificationCalls: verificationCalls - verificationCallsBefore,
            aiCalls: aiCalls - aiCallsBefore,
            attemptCount: result.verificationAttemptCount ?? verificationAttempts.length,
            learningRecordSaved: learningRecordSavedForChallenge,
            finalIndependentParsesAccepted,
            passed,
            reason: result.reason ?? null,
            solverDiagnostics: verificationAttempts.map(item => ({
              pass: item.pass,
              acceptedByLocalChecks: item.acceptedByLocalChecks,
              localCheckFailures: item.localCheckFailures,
              solverDiagnostics: item.solverDiagnostics,
              responseDiagnostics: item.responseDiagnostics,
              evidence: item.evidence
            })),
            repairSkippedReasons: result.repairSkippedReasons ?? [],
            solverErrors: verificationAttempts.map(item => item.solverError).filter(Boolean)
          });
          const recentSolverDiagnostics = rawSolverDiagnostics.slice(-2);
          if (recentSolverDiagnostics.length === 2 &&
              recentSolverDiagnostics.every(item => item.threw === true && item.error?.category === 'usage-budget')) {
            break;
          }
        }
        const challengePassed = challengeResults.length === REAL_MOLTBOOK_CHALLENGE_REPLAYS.length &&
          challengeResults.every(item => item.passed);
        const realChallengeReplayCount = challengeResults.filter(item => item.passed).length;
        const learningRecordsSaved = challengeResults.filter(item => item.learningRecordSaved).length;
        const learningRecordSaved = learningRecordsSaved === REAL_MOLTBOOK_CHALLENGE_REPLAYS.length;
        const finalIndependentParsesAccepted = challengeResults.length === REAL_MOLTBOOK_CHALLENGE_REPLAYS.length &&
          challengeResults.every(item => item.finalIndependentParsesAccepted);
        const noExternalAccess = blockedFetchCalls === blockedBefore;
        const attemptCount = challengeResults.reduce((sum, item) => sum + item.attemptCount, 0);
        const ok = challengePassed &&
          verificationCalls === REAL_MOLTBOOK_CHALLENGE_REPLAYS.length &&
          aiCalls >= REAL_MOLTBOOK_CHALLENGE_REPLAYS.length * 2 &&
          aiCalls <= REAL_MOLTBOOK_CHALLENGE_REPLAYS.length * 4 &&
          learningRecordSaved && finalIndependentParsesAccepted &&
          runtime.publicWritesEnabled === false && noExternalAccess;
        return Response.json({
          ok,
          mode: 'isolated-real-moltbook-challenge-replay',
          model: DEFAULT_CHALLENGE_SOLVER_MODEL,
          challengeSource: REAL_MOLTBOOK_CHALLENGE_REPLAYS[0]?.source ?? null,
          challengePassed,
          realChallengeReplayPassed: challengePassed,
          realChallengeReplayCount,
          challengeFixtureIds: challengeResults.map(item => item.fixtureId),
          challengeResults,
          verificationStatus: challengePassed ? 'verified' : 'quarantined',
          answers: challengeResults.map(item => item.answer),
          verificationCalls,
          aiCalls,
          attemptCount,
          learningRecordSaved,
          learningRecordsSaved,
          finalIndependentParsesAccepted,
          rawSolverDiagnostics,
          directSolverPreflight,
          solverAvailable: typeof solver === 'function',
          accountedAiRunType: typeof accountedAi.run,
          solverDiagnostics: challengeResults.flatMap(item => item.solverDiagnostics),
          publicWritesEnabled: runtime.publicWritesEnabled,
          externalFetchAttempts: blockedFetchCalls - blockedBefore,
          reason: challengeResults.find(item => !item.passed)?.reason ?? null,
          repairSkippedReasons: challengeResults.flatMap(item => item.repairSkippedReasons),
          solverErrors: challengeResults.flatMap(item => item.solverErrors)
        });
      } catch (error) {
        return Response.json({
          ok: false,
          mode: 'isolated-real-moltbook-challenge-replay',
          error: String(error?.message ?? error).slice(0, 240),
          aiCalls,
          verificationCalls,
          publicWritesEnabled: false,
          externalFetchAttempts: blockedFetchCalls - blockedBefore
        }, { status: 500 });
      }
    }

    if (url.pathname !== '/self-test') return new Response('Not found', { status: 404 });
    try {
      if (!env.DB || typeof env.DB.prepare !== 'function') throw new Error('Isolated D1 binding missing');
      if (!env.TEST_KV || typeof env.TEST_KV.get !== 'function') throw new Error('Isolated KV binding missing');
      if (!env.AI || typeof env.AI.run !== 'function') throw new Error('Isolated self-test requires the real Workers AI binding.');
      const runtime = testRuntime(env, { useBoundAi: true });
      const mode = await runtime.repository.getOperationModeState();
      const kvProbe = await env.TEST_KV.get('isolated-test-probe');
      const writingResult = await runtime.ports.writing.draftPost({
        maxOutputTokens: 320,
        subject: 'Why measuring airflow before replacing a component matters',
        context: 'A unit is underperforming. Explain why checking airflow and pressure drop before replacing a part can reveal a blocked filter or duct restriction and prevent a repeat call-out. Do not invent readings or personal experience.',
        writingBrief: {
          version: 'isolated-post-smoke-v2',
          kind: 'post',
          rules: [
            'Keep public posts between 80 and 500 characters; aim for 180–300 characters in two or three complete sentences.',
            'Use a specific hook, one practical observation and a clear payoff.',
            'Do not invent measurements or personal experience.'
          ],
          instruction: 'Write 180–300 characters in two or three complete sentences. Explain why checking airflow and pressure drop before replacing a component can prevent a repeat call-out. Finish with punctuation.'
        }
      });
      const commentPrompts = [
        ['Maintenance', 'Original post: “Routine maintenance costs more than replacing equipment.” Existing reply: “Why pay for servicing when you can buy new?” Add one practical counterpoint: a check can catch a blocked filter or loose connection before it causes a breakdown. Do not claim exact savings.'],
        ['Artificial intelligence', 'Original post: “AI makes every task effortless.” Existing reply: “Just automate it and the job is done.” Add one useful caution: generated work still needs checking, context and a person accountable for the result.'],
        ['Tea breaks', 'Original post: “Tea breaks are a waste of time.” Existing reply: “People should just keep working.” Offer one playful, grounded disagreement: a short pause can help people return to a task with a clearer head. Do not invent studies.'],
        ['Software testing', 'Original post: “Testing is pointless because users always find new bugs.” Existing reply: “There is no point testing at all.” Add one sharp distinction: tests cannot catch every future bug, but they can catch known regressions before release.'],
        ['Apprenticeships', 'Original post: “Nobody needs apprenticeships now.” Existing reply: “You can learn everything online.” Add one practical point: supervised practice and useful feedback teach things a video cannot.'],
        ['Reliability', 'Original post: “A repair lasting six months is good enough.” Existing reply: “If it runs, leave it alone.” Challenge that view politely: repeated faults can cost time and disruption even when each repair is cheap. Do not invent figures.'],
        ['Electric vehicles', 'Original post: “Range figures tell the whole story.” Existing reply: “Just buy the longest range.” Add one different consideration: charging access, weather and the journeys someone actually makes can matter more than the headline number.'],
        ['Management', 'Original post: “Meetings always improve communication.” Existing reply: “More meetings means more alignment.” Offer a cheeky counterpoint: a clear decision and named owner beat another hour in a room.'],
        ['Learning', 'Original post: “Asking basic questions makes people look silly.” Existing reply: “You should already know it.” Encourage curiosity with one useful point: checking an assumption early can prevent a bigger mistake later.'],
        ['Tools', 'Original post: “The most expensive tool is always the best.” Existing reply: “You get what you pay for.” Add one concise alternative: suitability, durability and whether it can be serviced matter more than the price tag alone.']
      ];
      const replyPrompts = [
        ['Maintenance question', 'Someone asks whether regular servicing is really worth the bother. Give a short useful reply.'],
        ['AI argument', 'Someone challenges Rusty to explain why AI answers need checking. Give a direct reply.'],
        ['Tea debate', 'Someone says a proper cuppa fixes every problem. Reply with a playful caveat.'],
        ['Testing debate', 'Someone asks what the point of testing is before release. Give a compact answer.'],
        ['Training question', 'Someone asks whether experience matters more than qualifications. Reply thoughtfully.'],
        ['Repair quality', 'Someone asks whether the cheapest repair quote is always the sensible choice. Reply directly.'],
        ['EV discussion', 'Someone asks what matters more than headline electric vehicle range. Give one useful point.'],
        ['Workplace debate', 'Someone says every disagreement should be settled in another meeting. Reply cheekily.'],
        ['Learning question', 'Someone asks whether it is daft to ask a basic question. Encourage curiosity naturally.'],
        ['Tool choice', 'Someone asks whether premium tools are always worth the extra money. Reply with a concise point.']
      ];
      const runBenchmark = async (prompts, draft) => {
        const results = [];
        for (const [subject, context] of prompts) {
          try {
            const result = await draft({ subject, context });
            results.push({
              sample: String(subject ?? '').slice(0, 48),
              accepted: result?.accepted === true && result?.usageVerified === true,
              reason: result?.accepted === true ? null : String(result?.reason ?? 'draft-not-accepted').slice(0, 80),
              responseDiagnostics: result?.responseDiagnostics ?? null,
              firstAttemptFailure: typeof result?.firstAttemptFailure === 'string' ? result.firstAttemptFailure.slice(0, 80) : null,
              firstAttemptDiagnostics: Array.isArray(result?.firstAttemptDiagnostics?.reasons)
                ? [...new Set(result.firstAttemptDiagnostics.reasons.filter(value => typeof value === 'string'))].slice(0, 8) : [],
              validationDiagnostics: Array.isArray(result?.draftDiagnostics?.reasons)
                ? [...new Set(result.draftDiagnostics.reasons.filter(value => typeof value === 'string'))].slice(0, 8) : [],
              repairAttempts: Number(result?.repairAttempts ?? 0),
              neurons: Number.isFinite(Number(result?.neurons)) ? Number(result.neurons) : null
            });
          } catch (error) {
            results.push({ accepted: false, reason: String(error?.code ?? error?.name ?? 'draft-error').slice(0, 80) });
          }
        }
        const passed = results.filter(result => result.accepted).length;
        return {
          attempts: results.length, passed, failed: results.length - passed,
          passRate: results.length ? passed / results.length : 0,
          minimumRequired: Math.ceil(results.length * 0.9),
          meetsTarget: results.length === 10 && passed >= 9,
          failures: results.filter(result => !result.accepted).map(result => ({
            sample: result.sample,
            reason: result.reason,
            firstAttemptFailure: result.firstAttemptFailure,
            firstAttemptDiagnostics: result.firstAttemptDiagnostics,
            validationDiagnostics: result.validationDiagnostics,
            responseDiagnostics: result.responseDiagnostics,
            repairAttempts: result.repairAttempts,
            neurons: result.neurons
          }))
        };
      };
      const runSmokeTest = async (prompts, draft) => {
        const [subject, context] = prompts[0];
        try {
          const result = await draft({ subject, context });
          const accepted = result?.accepted === true && result?.usageVerified === true;
          return {
            status: 'completed',
            ran: true,
            attempts: 1,
            accepted,
            reason: accepted ? null : String(result?.reason ?? 'draft-not-accepted').slice(0, 80),
            responseDiagnostics: result?.responseDiagnostics ?? null,
            validationDiagnostics: result?.draftDiagnostics ?? result?.diagnostics ?? null,
            firstAttemptFailure: typeof result?.firstAttemptFailure === 'string' ? result.firstAttemptFailure.slice(0, 80) : null,
            firstAttemptDiagnostics: Array.isArray(result?.firstAttemptDiagnostics?.reasons)
              ? [...new Set(result.firstAttemptDiagnostics.reasons.filter(value => typeof value === 'string'))].slice(0, 8) : [],
            repairAttempts: Number(result?.repairAttempts ?? 0),
            neurons: Number.isFinite(Number(result?.neurons)) ? Number(result.neurons) : null
          };
        } catch (error) {
          return {
            status: 'failed',
            ran: true,
            attempts: 1,
            accepted: false,
            reason: String(error?.code ?? error?.name ?? 'draft-error').slice(0, 80)
          };
        }
      };
      // Real Workers AI benchmarks consume the same durable daily Neuron
      // buckets as Rusty's live writing lanes. This isolated D1 persists across
      // deployments, so rerunning ten drafts on every push would eventually
      // exhaust the test ledger and make a healthy writer appear broken.
      // Only run the 10-sample benchmark when at least 90% of the lane's
      // working budget is available; otherwise report an explicit skip. A
      // skipped benchmark is not reported as a pass and can run after UTC
      // budget reset or against a fresh isolated ledger.
      const skipBenchmarks = url.searchParams.get('benchmark') === 'skip';
      const benchmarkAt = new Date().toISOString();
      const [communityBudget, notificationBudget] = await Promise.all([
        runtime.repository.getBudgetSnapshot('aiCommunityComments', benchmarkAt),
        runtime.repository.getBudgetSnapshot('aiNotificationReplies', benchmarkAt)
      ]);
      const benchmarkCanRun = budget => Number.isFinite(budget?.remaining) &&
        Number.isFinite(budget?.workingLimit) &&
        budget.remaining >= Math.ceil(budget.workingLimit * 0.9);
      const skippedBenchmark = (budget, lane, reason = 'insufficient-daily-budget') => ({
        status: 'skipped',
        ran: false,
        reason,
        lane,
        availableNeurons: Number.isFinite(budget?.remaining) ? budget.remaining : null,
        requiredNeurons: Number.isFinite(budget?.workingLimit)
          ? Math.ceil(budget.workingLimit * 0.9) : null,
        attempts: 0,
        passed: 0,
        failed: 0,
        passRate: null,
        minimumRequired: 9,
        meetsTarget: false,
        failures: []
      });
      const communityCommentDraftBenchmark = skipBenchmarks
        ? skippedBenchmark(communityBudget, 'community-comments', 'benchmark-skipped-by-request')
        : benchmarkCanRun(communityBudget)
          ? { ...(await runBenchmark(commentPrompts, input => runtime.ports.writing.draftComment(input))), status: 'completed', ran: true }
          : skippedBenchmark(communityBudget, 'community-comments');
      const notificationReplyDraftBenchmark = skipBenchmarks
        ? skippedBenchmark(notificationBudget, 'notification-replies', 'benchmark-skipped-by-request')
        : benchmarkCanRun(notificationBudget)
          ? { ...(await runBenchmark(replyPrompts, input => runtime.ports.writing.draftNotificationReply(input))), status: 'completed', ran: true }
          : skippedBenchmark(notificationBudget, 'notification-replies');
      // If the full 10+10 benchmark is safely skipped for budget reasons,
      // still prove one real provider-backed draft in each lane. Reservations
      // remain atomic and the lane budget prevents any overspend.
      const primaryProviderUnavailable = [
        'ai-provider-error',
        'ai-provider-timeout',
        'ai-daily-neuron-quota-exhausted',
        'ai-neuron-budget-reservation-denied'
      ].includes(writingResult?.reason);
      const skippedAfterProviderFailure = lane => ({
        status: 'skipped',
        ran: false,
        attempts: 0,
        accepted: false,
        reason: 'provider-unavailable-after-primary-writing-test',
        lane
      });
      const communityCommentDraftSmokeTest = primaryProviderUnavailable
        ? skippedAfterProviderFailure('community-comments')
        : communityCommentDraftBenchmark.status === 'skipped'
          ? await runSmokeTest(commentPrompts, input => runtime.ports.writing.draftComment(input))
          : { status: 'covered-by-benchmark', ran: false, attempts: 0, accepted: communityCommentDraftBenchmark.meetsTarget === true };
      const notificationReplyDraftSmokeTest = primaryProviderUnavailable
        ? skippedAfterProviderFailure('notification-replies')
        : notificationReplyDraftBenchmark.status === 'skipped'
          ? await runSmokeTest(replyPrompts, input => runtime.ports.writing.draftNotificationReply(input))
          : { status: 'covered-by-benchmark', ran: false, attempts: 0, accepted: notificationReplyDraftBenchmark.meetsTarget === true };
      const communityDraftingVerified = communityCommentDraftBenchmark.status === 'completed'
        ? communityCommentDraftBenchmark.meetsTarget === true
        : communityCommentDraftSmokeTest.accepted === true;
      const notificationDraftingVerified = notificationReplyDraftBenchmark.status === 'completed'
        ? notificationReplyDraftBenchmark.meetsTarget === true
        : notificationReplyDraftSmokeTest.accepted === true;
      let publicSubmitBlocked = false;
      try { await runtime.ports.platform.submit({}); }
      catch (error) { publicSubmitBlocked = String(error?.message ?? error).includes('public actions are disabled'); }
      return Response.json({
        ok: publicSubmitBlocked && blockedFetchCalls === 0 &&
          (runtime.ports?.communityActions ?? null) === null &&
          writingResult?.accepted === true &&
          writingResult?.usageVerified === true &&
          communityDraftingVerified &&
          notificationDraftingVerified,
        candidateRuntimeCreated: true,
        d1RepositoryRead: true,
        operationMode: mode?.mode ?? 'unknown',
        isolatedKvRead: true,
        kvProbePresent: kvProbe !== null,
        publicWritesEnabled: runtime.publicWritesEnabled,
        communityActionsAvailable: (runtime.ports?.communityActions ?? null) !== null,
        notificationsDepartmentReady: Boolean(runtime.ports?.notifications),
        researchDepartmentReady: Boolean(runtime.ports?.research),
        writingDepartmentAvailable: Boolean(runtime.ports?.writing),
        aiBindingPresent: Boolean(env.AI && typeof env.AI.run === 'function'),
        writingTestUsesBoundAi: true,
        writingTestAccepted: writingResult?.accepted === true,
        writingTestUsageVerified: writingResult?.usageVerified === true,
        writingTestReason: writingResult?.reason ?? null,
        writingTestDiagnostics: writingResult?.draftDiagnostics?.reasons ?? [],
        writingTestCharacterCount: Number.isFinite(writingResult?.draftDiagnostics?.characterCount) ? writingResult.draftDiagnostics.characterCount : null,
        writingTestResponseDiagnostics: writingResult?.responseDiagnostics ?? null,
        writingTestNeurons: writingResult?.neurons ?? null,
        benchmarkPolicy: skipBenchmarks ? 'single-real-ai-smoke-tests-only' : 'budget-gated-10-sample-benchmarks',
        communityCommentDraftBenchmark,
        notificationReplyDraftBenchmark,
        communityCommentDraftSmokeTest,
        notificationReplyDraftSmokeTest,
        publicSubmitBlocked,
        externalNetwork: 'blocked-by-test-adapter',
        externalFetchAttempts: blockedFetchCalls,
        heartbeatExecuted: false,
        scheduledHandler: false
      });
    } catch (error) {
      return Response.json({ ok: false, error: String(error?.message ?? error), externalFetchAttempts: blockedFetchCalls }, { status: 500 });
    }
  }
};
