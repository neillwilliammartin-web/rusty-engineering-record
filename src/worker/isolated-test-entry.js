import { createRustyWorkerRuntime } from './runtime-factory.js';
import { createScheduledHandler } from './scheduled-handler.js';

let blockedFetchCalls = 0;
let lastD1ReplayAt = 0;
let isolatedCpuDiagnosticInFlight = false;
const blockedFetch = async () => {
  blockedFetchCalls += 1;
  throw new Error('ISOLATED_TEST_BLOCK: outbound requests are disabled');
};

function testRuntime(env, { fetchImpl = blockedFetch, draftNotificationReply = null, clock = { now: () => new Date().toISOString() } } = {}) {
  return createRustyWorkerRuntime({
    DB: env.DB,
    MOLTBOOK_API_KEY: 'ISOLATED_TEST_ONLY_NOT_A_REAL_KEY',
    MOLTBOOK_AGENT_NAME: 'isolated-test-agent',
    MOLTBOOK_AGENT_ID: '00000000-0000-4000-8000-000000000000',
    MOLTBOOK_DEFAULT_SUBMOLT: 'isolated-test',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'false',
    AI: {
      async run() {
        return {
          response: 'A proper isolated test post: the kettle is on, the checks are done, and no one has been bothered.',
          usage: { neurons: 12 }
        };
      }
    }
  }, { fetchImpl, clock, draftNotificationReply });
}

function fixtureResponse(value, contentType = 'application/json') {
  return new Response(contentType === 'application/json' ? JSON.stringify(value) : value, {
    status: 200,
    headers: { 'content-type': contentType }
  });
}

async function isolatedCpuFixtureFetch(input, init = {}, fixtureRunId = 'default') {
  const url = new URL(input);
  if ((init.method ?? 'GET').toUpperCase() !== 'GET') {
    blockedFetchCalls += 1;
    throw new Error('ISOLATED_TEST_BLOCK: non-GET outbound requests are disabled');
  }
  if (url.pathname === '/u/isolated-test-agent') {
    return fixtureResponse('<html><head><title>u/isolated-test-agent | moltbook</title><meta property="og:title" content="u/isolated-test-agent | moltbook"><meta property="og:url" content="https://www.moltbook.com/u/isolated-test-agent"></head></html>', 'text/html');
  }
  if (url.pathname === '/api/v1/agents/me' || url.pathname === '/api/v1/agents/profile') {
    return fixtureResponse({ success: true, data: { agent: {
      id: '00000000-0000-4000-8000-000000000000', name: 'isolated-test-agent'
    } } });
  }
  const fixturePrefix = 'cpu-' + fixtureRunId;
  if (url.pathname === '/api/v1/home') {
    return fixtureResponse({ success: true, data: { activity_on_your_posts: Array.from({ length: 10 }, (_, index) => ({
      post_id: fixturePrefix + '-post-' + index, new_notification_count: 2
    })) } });
  }
  if (url.pathname === '/api/v1/notifications') {
    return fixtureResponse({ success: true, data: { notifications: Array.from({ length: 10 }, (_, index) => [
      { post_id: fixturePrefix + '-post-' + index, comment_id: fixturePrefix + '-comment-' + index + '-a' },
      { post_id: fixturePrefix + '-post-' + index, comment_id: fixturePrefix + '-comment-' + index + '-b' }
    ]).flat() } });
  }
  if (url.pathname === '/api/v1/posts' || url.pathname === '/api/v1/agents/isolated-test-agent/comments') {
    return fixtureResponse({ success: true, data: { posts: [], comments: [] } });
  }
  const commentsMatch = url.pathname.match(/^\/api\/v1\/posts\/(cpu-[A-Za-z0-9-]+-post-\d+)\/comments$/);
  if (commentsMatch) {
    const post = commentsMatch[1];
    const index = post.match(/-post-(\d+)$/)?.[1] ?? '0';
    const prefix = post.replace(/-post-\d+$/u, '');
    return fixtureResponse({ success: true, data: { comments: [
      { id: prefix + '-comment-' + index + '-a', content: 'First isolated inbox target.', author: { name: 'OtherAgent' }, created_at: new Date().toISOString() },
      { id: prefix + '-comment-' + index + '-b', content: 'Second isolated inbox target.', author: { name: 'OtherAgent' }, created_at: new Date().toISOString() },
      ...Array.from({ length: 9 }, (_, index) => ({
        id: post + '-older-' + index, content: 'An older unrelated comment.',
        author: { name: 'OtherAgent' }, created_at: '2026-12-09T11:00:00.000Z'
      }))
    ] } });
  }
  return fixtureResponse({ success: true, data: {} });
}

async function runD1Replay(env) {
  const runtime = testRuntime(env);
  const repository = runtime.repository;
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  const markerId = 'd1-replay-' + day;
  const marker = await env.DB.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json)
    VALUES ('isolated_d1_replay',?,?,?,?)
    ON CONFLICT(record_type,record_id) DO NOTHING`)
    .bind(markerId, now, now, JSON.stringify({ day, startedAt: now })).run();
  const markerChanges = marker.meta?.changes ?? marker.changes ?? 0;
  if (markerChanges !== 1) {
    return { ok: false, alreadyRunToday: true, message: 'The isolated D1 replay has already been run today.' };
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
  const allPassed = Object.values(checks).every(value => value === true);
  return {
    ok: allPassed && blockedFetchCalls === 0,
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
    const scheduledSlot = new Date(controller.scheduledTime).toISOString();
    const fixtureRunId = 'cron-' + String(controller.scheduledTime);
    const handler = createScheduledHandler({
      createRuntime: async () => testRuntime(env, {
        fetchImpl: (input, init) => isolatedCpuFixtureFetch(input, init, fixtureRunId),
        draftNotificationReply: async () => ({ accepted: false, reason: 'isolated-cron-fixture-draft-disabled' }),
        clock: { now: () => scheduledSlot }
      }),
      logger: null,
      maxStepsPerCron: 2,
      publicWriteGapMs: 21_000,
      sleep: async () => {}
    });
    await handler(controller, env);
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
    if (url.pathname === '/health') return Response.json({ ok: true, mode: 'isolated-candidate-runtime', scheduled: false });
    if (url.pathname === '/profile-check' || url.pathname === '/notification-sync') {
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      if (isolatedCpuDiagnosticInFlight) {
        return Response.json({ ok: false, busy: true, message: 'Another isolated CPU diagnostic is already running.' }, { status: 409 });
      }
      isolatedCpuDiagnosticInFlight = true;
      const fixtureRunId = crypto.randomUUID();
      const runtime = testRuntime(env, {
        fetchImpl: (input, init) => isolatedCpuFixtureFetch(input, init, fixtureRunId),
        draftNotificationReply: async () => ({ accepted: false, reason: 'isolated-cpu-fixture-draft-disabled' })
      });
      try {
        const result = url.pathname === '/profile-check'
          ? await runtime.ports.platform.checkPublicProfile()
          : await runtime.ports.notifications.sync();
        return Response.json({
          ok: true,
          mode: url.pathname === '/profile-check' ? 'isolated-profile-check-only' : 'isolated-notification-sync-only',
          result,
          publicWritesEnabled: runtime.publicWritesEnabled,
          externalNetwork: 'fixture-GET-only; non-GET blocked',
          blockedOutboundAttempts: blockedFetchCalls
        });
      } catch (error) {
        return Response.json({
          ok: false,
          error: String(error?.message ?? error),
          externalNetwork: 'fixture-GET-only; non-GET blocked',
          blockedOutboundAttempts: blockedFetchCalls
        }, { status: 500 });
      } finally {
        isolatedCpuDiagnosticInFlight = false;
      }
    }
    if (url.pathname === '/active-heartbeat') {
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      const fixtureRunId = crypto.randomUUID();
      const runtime = testRuntime(env, {
        fetchImpl: (input, init) => isolatedCpuFixtureFetch(input, init, fixtureRunId),
        draftNotificationReply: async () => ({ accepted: false, reason: 'isolated-cpu-fixture-draft-disabled' })
      });
      const now = new Date().toISOString();
      const runId = 'isolated-cpu-' + crypto.randomUUID();
      try {
        const result = await runtime.run({
          runId,
          logicalHeartbeatId: runId,
          scheduledSlot: now,
          operationMode: 'on'
        });
        const summary = {
          status: result?.status ?? null,
          reason: result?.reason ?? null,
          publicWrites: result?.publicWrites ?? 0,
          profileCheck: result?.profileCheck ? {
            available: result.profileCheck.available === true,
            checkedAt: result.profileCheck.checkedAt ?? null
          } : null,
          notificationSync: result?.notificationSync ? {
            postsChecked: result.notificationSync.postsChecked ?? 0,
            commentsChecked: result.notificationSync.commentsChecked ?? 0,
            notificationsSeen: result.notificationSync.notificationsSeen ?? 0,
            alreadyHandled: result.notificationSync.alreadyHandled ?? 0,
            replyJobsCreated: result.notificationSync.replyJobsCreated ?? 0,
            warnings: (result.notificationSync.warnings ?? []).length,
            pendingWork: (result.notificationSync.pendingWork ?? []).length
          } : null
        };
        return Response.json({
          ok: blockedFetchCalls === 0 && runtime.publicWritesEnabled === false,
          mode: 'isolated-active-heartbeat-cpu-fixture',
          summary,
          fixture: { notificationPosts: 10, notificationTargets: 20, commentsPerPost: 11, postsProcessedPerHeartbeat: 1 },
          publicWritesEnabled: runtime.publicWritesEnabled,
          externalNetwork: 'fixture-GET-only; non-GET blocked',
          blockedOutboundAttempts: blockedFetchCalls
        });
      } catch (error) {
        return Response.json({
          ok: false,
          error: String(error?.message ?? error),
          externalNetwork: 'fixture-GET-only; non-GET blocked',
          blockedOutboundAttempts: blockedFetchCalls
        }, { status: 500 });
      }
    }
    if (url.pathname === '/d1-replay') {
      if (!env.DB || typeof env.DB.prepare !== 'function') {
        return Response.json({ ok: false, error: 'Isolated D1 binding missing' }, { status: 500 });
      }
      if (Date.now() - lastD1ReplayAt < 30_000) {
        return Response.json({ ok: false, rateLimited: true, message: 'Please wait before running the isolated replay again.' }, { status: 429 });
      }
      lastD1ReplayAt = Date.now();
      try {
        return Response.json(await runD1Replay(env));
      } catch (error) {
        return Response.json({
          ok: false,
          error: String(error?.message ?? error),
          externalNetwork: 'blocked-by-test-adapter',
          externalFetchAttempts: blockedFetchCalls
        }, { status: 500 });
      }
    }
    if (url.pathname !== '/self-test') return new Response('Not found', { status: 404 });
    try {
      if (!env.DB || typeof env.DB.prepare !== 'function') throw new Error('Isolated D1 binding missing');
      if (!env.TEST_KV || typeof env.TEST_KV.get !== 'function') throw new Error('Isolated KV binding missing');
      const runtime = testRuntime(env);
      const mode = await runtime.repository.getOperationModeState();
      const kvProbe = await env.TEST_KV.get('isolated-test-probe');
      const writingResult = await runtime.ports.writing.draftPost({
        subject: 'Isolated writing test',
        context: 'Write a short test post. Do not publish it.'
      });
      let publicSubmitBlocked = false;
      try { await runtime.ports.platform.submit({}); }
      catch (error) { publicSubmitBlocked = String(error?.message ?? error).includes('public actions are disabled'); }
      return Response.json({
        ok: publicSubmitBlocked && blockedFetchCalls === 0 &&
          (runtime.ports?.communityActions ?? null) === null &&
          writingResult?.accepted === true,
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
        writingTestAccepted: writingResult?.accepted === true,
        writingTestUsageVerified: writingResult?.usageVerified === true,
        writingTestText: writingResult?.text ?? null,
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
