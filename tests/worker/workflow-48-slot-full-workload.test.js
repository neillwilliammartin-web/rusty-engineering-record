import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { runResearchWorkflowInstance } from '../../src/worker/research-workflow-instance.js';
import { createRustyResearchWorkflowClass } from '../../src/worker/research-workflow-entrypoint.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createJob } from '../../src/domain/jobs.js';
import { selectRunnablePublicActionJob } from '../../src/application/heartbeat-engine.js';
import { createD1 } from '../helpers/d1.js';
import { createFakeClock, createFakePlatform, makePremiseAlignedPost } from '../helpers/fakes.js';

const DAY = '2026-12-09';
const ACCOUNT_ID = 'rusty-account';
const AGENT_ID = 'b682038d-a0c4-4db3-bda4-79bb7a103918';

function durableStepStore(clock) {
  const results = new Map();
  const calls = [];
  return {
    calls,
    async do(name, options, callback) {
      calls.push({ kind: 'do', name, options });
      if (results.has(name)) return structuredClone(results.get(name));
      const value = await callback();
      results.set(name, structuredClone(value));
      return value;
    },
    async sleep(name, duration) {
      calls.push({ kind: 'sleep', name, duration });
      const seconds = Number.parseInt(String(duration), 10);
      if (!Number.isSafeInteger(seconds) || seconds < 1) throw new TypeError('offline Workflow sleep duration must be positive whole seconds');
      clock.advanceBy(seconds * 1_000);
    }
  };
}

test('aged notification replies yield into the discussion band and alternate fairly', () => {
  const nowMs = Date.parse('2026-12-09T00:45:00.000Z');
  const ordinary = {
    id: 'ordinary-comment',
    kind: 'ordinary-comment',
    priority: 2,
    state: 'queued',
    createdAt: '2026-12-09T00:45:00.000Z',
    scheduledAt: '2026-12-09T00:45:00.000Z'
  };
  const agedNotification = {
    id: 'aged-notification-reply',
    kind: 'notification-reply',
    priority: 1,
    state: 'queued',
    createdAt: '2026-12-09T00:15:00.000Z',
    scheduledAt: '2026-12-09T00:15:00.000Z'
  };
  const isRunnableNow = () => true;
  const isReadbackRecoveryJob = () => false;

  // A fresh notification remains urgent and keeps priority 1.
  const freshNotification = { ...agedNotification, id: 'fresh-notification-reply', createdAt: '2026-12-09T00:30:00.000Z' };
  assert.equal(selectRunnablePublicActionJob({
    jobs: [ordinary, freshNotification],
    nowMs,
    isRunnableNow,
    isReadbackRecoveryJob,
    lastServedLane: 'discussion'
  })?.id, 'fresh-notification-reply');

  // After a fresh notification was served, discussion gets the next
  // opportunity even while another fresh notification is waiting.
  assert.equal(selectRunnablePublicActionJob({
    jobs: [ordinary, freshNotification],
    nowMs,
    isRunnableNow,
    isReadbackRecoveryJob,
    lastServedLane: 'notification'
  })?.id, 'ordinary-comment');

  // After discussion was served, a fresh notification gets the next turn.
  assert.equal(selectRunnablePublicActionJob({
    jobs: [ordinary, freshNotification],
    nowMs,
    isRunnableNow,
    isReadbackRecoveryJob,
    lastServedLane: 'discussion'
  })?.id, 'fresh-notification-reply');

  // Once 30 minutes old, a priority-1 reply moves to priority 2. The lane
  // alternation can then give the next opportunity to ordinary discussion.
  assert.equal(selectRunnablePublicActionJob({
    jobs: [ordinary, agedNotification],
    nowMs,
    isRunnableNow,
    isReadbackRecoveryJob,
    lastServedLane: 'notification'
  })?.id, 'ordinary-comment');
  assert.equal(selectRunnablePublicActionJob({
    jobs: [ordinary, agedNotification],
    nowMs,
    isRunnableNow,
    isReadbackRecoveryJob,
    lastServedLane: 'discussion'
  })?.id, 'aged-notification-reply');
});

test('current durable Workflow completes the full 50 comment/reply cap and five posts across 48 natural slots', async t => {
  const db = createD1();
  const clock = createFakeClock(`${DAY}T00:15:00.000Z`);
  const platform = createFakePlatform();
  // Use the runtime's metered source-reader fallback, not the fake platform's
  // in-memory stub, so the replay observes real bounded GETs.
  delete platform.readSourcePost;
  const aiCalls = [];
  const writeTimes = [];
  const writeEvents = [];
  const fetchPaths = [];
  const notificationReadTimes = [];
  const notificationPageTrace = [];
  const notificationQueueTrace = [];
  const notificationCursorCommitTrace = [];
  const notificationInboxCommitTrace = [];
  let postDraft = 0;
  let postRepair = 0;
  let postCritique = 0;
  let postAiCallIndex = 0;
  let notificationDraft = 0;

  const notificationSourceComments = [
    'Case 1: The kettle goes cold before the meeting ends; would a lid help?',
    'Case 2: A payment retry after a timeout can charge the customer twice; would an idempotency key prevent it?',
    'Case 3: The pointer can go stale after the database transaction; when should it be updated?',
    'Case 4: The queue keeps backing up because arrival times are not recorded; what should we track?',
    'Case 5: The service warning appeared after the repair; is it safe to use?',
    'Case 6: A review says this battery lasts twice as long; is that comparison fair?',
    'Case 7: Sales rose after the advert; does that prove the advert worked?',
    'Case 8: Response times improved but the sample is smaller; is that meaningful?',
    'Case 9: The heating bill fell 20% after a thermostat change; is that enough evidence?',
    'Case 10: A post says the new law changed yesterday; where can we verify it?',
    'Case 11: One phone battery doubled after an update; does that generalise?',
    'Case 12: Complaints fell after a policy change; what else should be checked?',
    'Case 13: The article quotes a study but not its sample size; should we trust it?',
    'Case 14: A company says its new filter removes 99% of particles; what should we ask?',
    'Case 15: The claim says the new system is faster; what should count as proof?'
  ];
  const notificationReplies = [
    'A lid slows the heat loss; otherwise that cuppa is cold before the agenda gets going.',
    'For retries, an idempotency key prevents the second charge; a timeout alone cannot confirm the first.',
    'Update the pointer only after the transaction commits; otherwise it can still reference stale state.',
    'Track arrival time and queue age; without those two, the backlog is guesswork with a clipboard.',
    'Start with the repair log; a green light means little if the warning’s original cause remains.',
    'Compare the test conditions and cycle count; twice the life means nowt if they changed the workload.',
    'A sales bump after an advert is not proof; check the baseline and what else changed.',
    'Keep the sample window and traffic mix equal; otherwise that faster response figure is a dodgy comparison.',
    'Weather and occupancy matter too; the thermostat cannot claim credit for an empty building.',
    'Check the official legislation page and its commencement date; a headline is not the law.',
    'One phone is a clue, not a trend; I’d compare several devices on the same update.',
    'Look at reporting volume and definitions; fewer complaints can mean fewer reports, not fewer problems.',
    'Find the original study and its sample size; a tidy quote can hide a wobbly result.',
    'Ask which particle sizes and test conditions; 99% without a method is a shiny number.',
    'Measure the same task before and after; otherwise “faster” is marketing with a stopwatch.'
  ];

  const baseSubmit = platform.submit.bind(platform);
  const baseReadPublic = platform.readPublic.bind(platform);
  const remoteIdFor = actionId => `remote-${String(actionId).replace(/[^A-Za-z0-9_-]/gu, '-')}`;
  platform.submit = async action => {
    writeTimes.push(clock.now());
    writeEvents.push({ at: clock.now(), kind: action.kind ?? null, id: action.id ?? null, sourceId: action.sourceId ?? null, postId: action.payload?.postId ?? null });
    const result = await baseSubmit(action);
    if (typeof action.id === 'string') platform.readbacks.push(action.id);
    return { ...result, remoteId: remoteIdFor(action.id) };
  };
  platform.readPublic = async (actionId, intent) => {
    const result = await baseReadPublic(actionId, intent);
    if (result.visible !== true) return result;
    const remoteId = remoteIdFor(actionId);
    return {
      ...result,
      remoteId,
      ...(result.renderedBadgeEvidence ? {
        renderedBadgeEvidence: {
          ...result.renderedBadgeEvidence,
          commentId: remoteId
        }
      } : {})
    };
  };

  // Notifications arrive across the day. The two overlap slots (23 and 24)
  // align with the two daily paced-allowance increments that permit a second
  // comment/reply in one heartbeat without exceeding the 50/day ceiling.
  const notificationSlots = [1, 4, 8, 11, 15, 18, 21, 23, 24, 28, 31, 35, 38, 42, 46];
  const notificationSlotSet = new Set(notificationSlots);
  const ordinarySlots = new Set(Array.from({ length: 48 }, (_, index) => index + 1)
    .filter(slot => !notificationSlotSet.has(slot) || slot === 23 || slot === 24));
  const notifications = Array.from({ length: 15 }, (_, index) => ({
    id: `notice-event-${index + 1}`,
    type: 'comment_reply',
    post_id: `notice-post-${index + 1}`,
    comment_id: `notice-comment-${index + 1}`,
    sourceComment: notificationSourceComments[index],
    availableSlot: notificationSlots[index]
  }));

  const ai = {
    async run(model, input) {
      aiCalls.push({ model, input, at: clock.now() });
      const prompt = JSON.stringify(input);
      const sourceMatch = prompt.match(/Case\s+(\d+):/i);
      if (sourceMatch) {
        notificationDraft += 1;
        return {
          response: notificationReplies[Number(sourceMatch[1]) - 1],
          usage: { neurons: 12 }
        };
      }
      postAiCallIndex += 1;
      if (model === '@cf/zai-org/glm-4.7-flash') postCritique += 1;
      else if (prompt.includes('Repair attempt 1 of 1')) postRepair += 1;
      else postDraft += 1;
      return { response: makePremiseAlignedPost(input, postAiCallIndex), usage: { neurons: 12 } };
    }
  };

  const fetchImpl = async (url, options = {}) => {
    const target = new URL(url);
    const method = options.method ?? 'GET';
    assert.equal(method, 'GET', 'offline notification and thread reads must remain GET-only');
    assert.equal(target.pathname.includes('/agents/dm'), false, 'DM routes are forbidden');
    fetchPaths.push(target.pathname);
    if (target.pathname === '/api/v1/notifications') {
      // New notifications appear in the current inbox page over the day.
      // All 15 fit within the API's 50-item page limit, so do not invent
      // future pagination pages or return a non-advancing cursor.
      notificationReadTimes.push(clock.now());
      const cursor = target.searchParams.get('cursor');
      const trace = { at: clock.now(), cursor };
      notificationPageTrace.push(trace);
      const slotNumber = Math.floor(
        (Date.parse(clock.now()) - Date.parse(`${DAY}T00:15:00.000Z`)) / (30 * 60_000)
      ) + 1;
      trace.slotNumber = slotNumber;
      const available = notifications.filter(item => item.availableSlot <= slotNumber);
      for (const item of available) {
        item.deliveredAt ??= clock.now();
        item.receivedAt ??= clock.now();
      }
      // The Workflow may lower its requested page size to preserve room for
      // the remaining durable steps. Honour that exact limit and return a
      // stable offset cursor rather than an oversized current-inbox snapshot.
      const requestedLimit = Number(target.searchParams.get('limit'));
      assert.ok(Number.isInteger(requestedLimit) && requestedLimit > 0,
        'notification GET must carry a positive bounded page limit');
      const offset = cursor === null ? 0 : Number(cursor);
      assert.ok(Number.isSafeInteger(offset) && offset >= 0 && offset <= available.length,
        'notification cursor must be a valid available-page offset');
      const pageItems = available.slice(offset, offset + requestedLimit);
      const hasMore = offset + pageItems.length < available.length;
      const nextCursor = hasMore ? String(offset + pageItems.length) : null;
      trace.result = 'current-inbox-page';
      trace.notificationIds = pageItems.map(item => item.id);
      trace.hasMore = hasMore;
      trace.nextCursor = nextCursor;
      trace.requestedLimit = requestedLimit;
      trace.offset = offset;
      return new Response(JSON.stringify({
        success: true,
        data: {
          notifications: pageItems.map(item => ({ ...item, created_at: item.receivedAt })),
          next_cursor: nextCursor,
          has_more: hasMore
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    const ordinaryPostPrefix = '/api/v1/posts/community-post-';
    if (target.pathname.startsWith(ordinaryPostPrefix)) {
      const index = Number(target.pathname.slice(ordinaryPostPrefix.length));
      if (!Number.isSafeInteger(index) || index < 1 || index > 35) {
        throw new Error('unexpected offline ordinary discussion post ID');
      }
      return new Response(JSON.stringify({
        success: true,
        data: {
          post: {
            id: `community-post-${index}`,
            content: `A useful discussion about topic ${index}.`,
            created_at: clock.now(),
            author: { name: `DiscussionAgent${index}` }
          }
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    const prefix = '/api/v1/posts/notice-post-';
    const suffix = '/comments';
    if (target.pathname.startsWith(prefix) && target.pathname.endsWith(suffix)) {
      const index = Number(target.pathname.slice(prefix.length, -suffix.length));
      if (!Number.isSafeInteger(index) || index < 1 || index > notifications.length) {
        throw new Error('unexpected offline notification comment ID');
      }
      return new Response(JSON.stringify({
        success: true,
        data: {
          comments: [{
            id: `notice-comment-${index}`,
            content: notifications[index - 1].sourceComment,
            author: { name: `OtherAgent${index}` },
            created_at: clock.now()
          }]
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`unexpected offline read route: ${target.pathname}`);
  };

  // The runtime supplies the live metered source reader when the fake platform
  // does not override it. Ordinary source GETs therefore use the same bounded
  // discussion-read lane as production; notification replies keep their own reads.

  const runtimeEnv = {
    DB: db,
    AI: ai,
    MOLTBOOK_API_KEY: 'offline-test-key',
    MOLTBOOK_AGENT_NAME: 'rustybollocks',
    MOLTBOOK_AGENT_ID: AGENT_ID,
    MOLTBOOK_ACCOUNT_ID: ACCOUNT_ID,
    MOLTBOOK_DEFAULT_SUBMOLT: 'general',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'true'
  };

  const runtimeFactory = (_env, options = {}) => {
    const runtime = createRustyWorkerRuntime(runtimeEnv, {
      ...options,
      clock,
      fetchImpl,
      platformOverride: platform,
      researchOverride: {
        async runCycle() { return { discussionsFound: 0, feedItemsFound: 0 }; }
      }
    });
    const notificationPorts = runtime.ports.notifications;
    const wrappedNotificationPorts = {
      ...notificationPorts,
      async selectPostQueueWorkUnit(input = {}) {
        const result = await notificationPorts.selectPostQueueWorkUnit(input);
        notificationQueueTrace.push({
          at: clock.now(),
          pageCursor: input.pageCursor ?? null,
          currentPagePostIds: Array.isArray(input.currentPagePostIds)
            ? [...input.currentPagePostIds] : [],
          result: {
            status: result.status,
            reason: result.reason ?? null,
            posts: (result.posts ?? []).map(post => ({
              postId: post.postId,
              isPrioritizedRetry: post.isPrioritizedRetry === true,
              pendingNotificationCount: post.pendingNotificationCount ?? 0
            })),
            currentPagePendingPostIds: [...(result.currentPagePendingPostIds ?? [])],
            pagePostIds: [...(result.pagePostIds ?? [])],
            nextScanCursor: result.nextScanCursor ?? null,
            hasMore: result.hasMore === true,
            remainingCount: result.remainingCount ?? null
          }
        });
        return result;
      },
      async commitPostQueueWorkUnit(input = {}) {
        const result = await notificationPorts.commitPostQueueWorkUnit(input);
        notificationCursorCommitTrace.push({
          at: clock.now(),
          input: {
            nextScanCursor: input.nextScanCursor ?? null,
            pageCursor: input.pageCursor ?? null,
            pagePostIds: [...(input.pagePostIds ?? [])]
          },
          result
        });
        return result;
      },
      async commitInboxPageWorkUnit(input = {}) {
        const result = await notificationPorts.commitInboxPageWorkUnit(input);
        notificationInboxCommitTrace.push({
          at: clock.now(),
          input: {
            pageCursor: input.pageCursor ?? null,
            nextCursor: input.nextCursor ?? null,
            hasMore: input.hasMore === true,
            pageFullyProcessed: input.pageFullyProcessed === true
          },
          result
        });
        return result;
      }
    };
    return {
      ...runtime,
      ports: {
        ...runtime.ports,
        notifications: wrappedNotificationPorts
      }
    };
  };

  const wakeTimes = Array.from({ length: 48 }, (_, index) => {
    const halfHourIndex = index;
    const hour = Math.floor(halfHourIndex / 2);
    const minute = halfHourIndex % 2 === 0 ? '15' : '45';
    return `${DAY}T${String(hour).padStart(2, '0')}:${minute}:00.000Z`;
  });
  class WorkflowEntrypointStub {
    constructor(_ctx, env) { this.env = env; }
  }
  let posthogReports = 0;
  const WorkflowClass = createRustyResearchWorkflowClass(
    WorkflowEntrypointStub,
    input => runResearchWorkflowInstance({
      ...input,
      runtimeFactory,
      nowProvider: () => Date.parse(clock.now()),
      includeContinuationDiagnostics: true
    }),
    async () => { posthogReports += 1; return true; }
  );
  const seedRuntime = runtimeFactory({}, {});
  const outcomes = [];
  const perSlotSteps = [];
  let ordinaryIndex = 0;

  for (const [slotIndex, scheduledAt] of wakeTimes.entries()) {
    clock.set(scheduledAt);
    // Ordinary discussion work is paced across the day, with only the two
    // designated overlap slots requiring a second comment/reply.
    if (ordinarySlots.has(slotIndex + 1)) {
      ordinaryIndex += 1;
      const index = ordinaryIndex;
      await seedRuntime.repository.saveJob(createJob({
        id: `community-comment-${index}`,
        idempotencyKey: `community-comment-${index}-key`,
        priority: 2,
        reason: 'join a useful discussion',
        kind: 'ordinary-comment',
        sourceId: `community-post-${index}`,
        payload: { text: `A short, useful contribution about topic ${index}.` },
        createdAt: clock.now(),
        scheduledAt: clock.now()
      }));
    }
    const heartbeatId = 'rusty-online-' + scheduledAt.replace(/[-:.TZ]/gu, '');
    const workProfile = scheduledAt.slice(14, 16) === '15' ? 'a' : 'b';
    const step = durableStepStore(clock);
    const writesBeforeSlot = writeEvents.length;
    const profileChecksBeforeSlot = platform.profileChecks.length;
    const workflow = new WorkflowClass({}, {});
    const outcome = await workflow.run({
      payload: {
        heartbeatId,
        scopeId: heartbeatId,
        scheduledAt,
        workProfile,
        preflightD1Usage: {
          version: 1,
          rowsRead: 0,
          rowsWritten: 0,
          queryCount: 0,
          unknownMetadataCount: 0,
          status: 'complete'
        }
      }
    }, step);
    outcomes.push(outcome);
    perSlotSteps.push({
      heartbeatId,
      workProfile,
      profileChecks: platform.profileChecks.length - profileChecksBeforeSlot,
      envelopeSteps: outcome.envelope.stepCount,
      durableCalls: step.calls.length,
      posthogSteps: step.calls.filter(call => call.kind === 'do' && call.name.endsWith(':posthog-summary')).length,
      status: outcome.heartbeatReportStatus ?? outcome.status,
      clockAfterSlot: clock.now(),
      writes: writeEvents.slice(writesBeforeSlot),
      continuation: outcome.continuationDiagnostics ?? null,
      notificationStatus: outcome.notificationStatus ?? null,
      notificationReplyStatus: outcome.notificationReplyStatus ?? null,
      notificationReplyAcknowledgementStatus: outcome.notificationReplyAcknowledgementStatus ?? null,
      notificationPageCursorStatus: outcome.notificationPageCursorStatus ?? null,
      postQueueStatus: outcome.postQueueStatus ?? null,
      postQueuePostsProcessed: outcome.postQueuePostsProcessed ?? null,
      postQueueSelectedPostIds: outcome.postQueueSelectedPostIds ?? [],
      postQueueSelectedPostDetails: outcome.postQueueSelectedPostDetails ?? [],
      postQueueCurrentPagePendingPostIds: outcome.postQueueCurrentPagePendingPostIds ?? [],
      postQueueCurrentPageRemainingCount: outcome.postQueueCurrentPageRemainingCount ?? null,
      postQueuePagePostIds: outcome.postQueuePagePostIds ?? [],
      postQueueInboxPageCursor: outcome.postQueueInboxPageCursor ?? null,
      postQueueNextScanCursor: outcome.postQueueNextScanCursor ?? null,
      postQueueCursorCheckpointed: outcome.postQueueCursorCheckpointed ?? false,
      notificationPersistedPageCursor: outcome.notificationPersistedPageCursor ?? null,
      notificationLaneDeferredReason: outcome.notificationLaneDeferredReason ?? null,
      notificationDeferredWorkUnits: outcome.notificationDeferredWorkUnits ?? [],
      notificationSyncSummary: outcome.notificationSync ?? null,
      postScheduling: outcome.postScheduling ?? null
    });
    assert.equal(outcome.heartbeatId, heartbeatId);
    assert.equal(outcome.workProfile, workProfile);
    assert.equal(step.calls.length, outcome.envelope.stepCount + 1,
      'the recorded durable calls must include every instance step, sleep, and the separate PostHog summary');
    assert.equal(step.calls.filter(call => call.kind === 'do' && call.name.endsWith(':posthog-summary')).length, 1,
      'the real Workflow entrypoint must execute exactly one durable PostHog summary step per natural slot');
  }

  const finalRuntime = runtimeFactory({}, {});
  const slots = createDailyPostSlots(DAY);
  const postJobs = await Promise.all(slots.map(slot =>
    finalRuntime.repository.getJob(`scheduled-post:${DAY}:${slot.name}`)
  ));
  const ordinaryJobs = await Promise.all(Array.from({ length: 35 }, (_, index) =>
    finalRuntime.repository.getJob(`community-comment-${index + 1}`)
  ));
  const notificationJobs = await Promise.all(Array.from({ length: 15 }, (_, index) =>
    finalRuntime.repository.getJob(`notification-reply:notice-comment-${index + 1}`)
  ));
  const notificationsSaved = await Promise.all(Array.from({ length: 15 }, (_, index) =>
    finalRuntime.repository.getNotification(`moltbook-notification:notice-comment-${index + 1}`)
  ));
  const notificationPublicActionStates = await finalRuntime.repository.listPublicActionStatesForJobs(
    notificationJobs.filter(Boolean).map(job => job.id)
  );

  const dailyWorkflowSteps = perSlotSteps.reduce((total, slot) => total + slot.durableCalls, 0);
  const maximumHeartbeatSteps = Math.max(...perSlotSteps.map(slot => slot.envelopeSteps));
  t.diagnostic('Full 48-slot workload through the real entrypoint: maximum instance envelope=' + maximumHeartbeatSteps +
    ', actual durable calls including PostHog=' + dailyWorkflowSteps +
    ', per-slot=' + JSON.stringify(perSlotSteps.map(slot => ({ id: slot.heartbeatId, steps: slot.envelopeSteps }))));
  const inboxReadsByWake = new Map();
  for (const read of notificationPageTrace) {
    inboxReadsByWake.set(read.at, (inboxReadsByWake.get(read.at) ?? 0) + 1);
  }

  assert.ok([...inboxReadsByWake.values()].every(count => count <= 1),
    'each natural heartbeat must perform at most one inbox GET: ' +
    JSON.stringify(notificationPageTrace.filter(read => (inboxReadsByWake.get(read.at) ?? 0) > 1)));
  assert.equal(posthogReports, 48,
    'the real entrypoint must invoke its offline PostHog reporter once per natural slot');
  assert.equal(outcomes.length, 48);
  assert.equal(new Set(outcomes.map(item => item.heartbeatId)).size, 48);
  assert.ok(ordinaryJobs.every(job => job?.state === 'completed'),
    'all 35 ordinary comments must complete: ' + JSON.stringify({
      jobs: ordinaryJobs.map(job => ({
        id: job?.id,
        state: job?.state,
        reason: job?.reason,
        nextAttemptAt: job?.nextAttemptAt
      })),
      writes: platform.writes.length,
      writeEvents,
      writeTimes,
      perSlotSteps,
      notificationStates: notificationJobs.map(job => ({ id: job?.id, state: job?.state, reason: job?.reason })),
      postStates: postJobs.map(job => ({ id: job?.id, state: job?.state, reason: job?.reason })),
      heartbeatStatuses: perSlotSteps.map(slot => ({
        id: slot.heartbeatId,
        status: slot.status,
        postScheduling: slot.postScheduling,
        notificationStatus: slot.notificationStatus,
        notificationReplyStatus: slot.notificationReplyStatus,
        notificationPageCursorStatus: slot.notificationPageCursorStatus,
        postQueueStatus: slot.postQueueStatus,
        postQueuePostsProcessed: slot.postQueuePostsProcessed,
        postQueueSelectedPostIds: slot.postQueueSelectedPostIds,
        postQueueSelectedPostDetails: slot.postQueueSelectedPostDetails,
        postQueueCurrentPagePendingPostIds: slot.postQueueCurrentPagePendingPostIds,
        postQueueCurrentPageRemainingCount: slot.postQueueCurrentPageRemainingCount,
        postQueuePagePostIds: slot.postQueuePagePostIds,
        postQueueInboxPageCursor: slot.postQueueInboxPageCursor,
        postQueueNextScanCursor: slot.postQueueNextScanCursor,
        postQueueCursorCheckpointed: slot.postQueueCursorCheckpointed,
        notificationPersistedPageCursor: slot.notificationPersistedPageCursor,
        notificationLaneDeferredReason: slot.notificationLaneDeferredReason,
        notificationDeferredWorkUnits: slot.notificationDeferredWorkUnits,
        notificationSyncSummary: slot.notificationSyncSummary ? {
          postsAvailableInPage: slot.notificationSyncSummary.postsAvailableInPage,
          postsSelected: slot.notificationSyncSummary.postsSelected,
          postsRemainingInPage: slot.notificationSyncSummary.postsRemainingInPage,
          postScanBlocked: slot.notificationSyncSummary.postScanBlocked,
          postScanIncomplete: slot.notificationSyncSummary.postScanIncomplete,
          postScanDeferredForBudget: slot.notificationSyncSummary.postScanDeferredForBudget,
          notificationPageCursorPersisted: slot.notificationSyncSummary.notificationPageCursorPersisted,
          notificationPageCursorAdvanced: slot.notificationSyncSummary.notificationPageCursorAdvanced,
          notificationPageCursorHasMore: slot.notificationSyncSummary.notificationPageCursorHasMore,
          pendingWork: slot.notificationSyncSummary.pendingWork
        } : null
      }))
    }));
  assert.ok(notificationJobs.every(job => job?.state === 'completed'),
    'all 15 notification replies must complete: ' + JSON.stringify({
      jobs: notificationJobs.map(job => ({
        id: job?.id,
        state: job?.state,
        reason: job?.reason,
        reason: job?.reason,
        payload: job?.payload
      })),
      notificationDeliveries: notifications.map(item => ({
        id: item.id,
        availableSlot: item.availableSlot,
        deliveredAt: item.deliveredAt ?? null,
        receivedAt: item.receivedAt ?? null
      })),
      notificationReadTimes,
      notificationScanByHeartbeat: perSlotSteps.map(slot => ({
        heartbeatId: slot.heartbeatId,
        notificationStatus: slot.notificationStatus,
        notificationReplyStatus: slot.notificationReplyStatus,
        notificationReplyAcknowledgementStatus: slot.notificationReplyAcknowledgementStatus,
        notificationPageCursorStatus: slot.notificationPageCursorStatus,
        postQueueStatus: slot.postQueueStatus,
        postQueuePostsProcessed: slot.postQueuePostsProcessed,
        postQueueSelectedPostIds: slot.postQueueSelectedPostIds,
        postQueueSelectedPostDetails: slot.postQueueSelectedPostDetails,
        postQueueCurrentPagePendingPostIds: slot.postQueueCurrentPagePendingPostIds,
        postQueueCurrentPageRemainingCount: slot.postQueueCurrentPageRemainingCount,
        postQueuePagePostIds: slot.postQueuePagePostIds,
        postQueueInboxPageCursor: slot.postQueueInboxPageCursor,
        postQueueNextScanCursor: slot.postQueueNextScanCursor,
        postQueueCursorCheckpointed: slot.postQueueCursorCheckpointed,
        notificationPersistedPageCursor: slot.notificationPersistedPageCursor,
        notificationLaneDeferredReason: slot.notificationLaneDeferredReason,
        notificationDeferredWorkUnits: slot.notificationDeferredWorkUnits,
        envelopeSteps: slot.envelopeSteps,
        durableCalls: slot.durableCalls,
        continuation: slot.continuation
      })),
      notificationPageTrace,
      notificationQueueTrace: notificationQueueTrace.slice(-18),
      notificationCursorCommitTrace: notificationCursorCommitTrace.slice(-18),
      notificationInboxCommitTrace: notificationInboxCommitTrace.slice(-18),
      publicActionStates: notificationPublicActionStates.map(state => ({
        jobId: state?.jobId ?? null,
        intentId: state?.intent?.id ?? null,
        intentKind: state?.intent?.kind ?? null,
        intentNotificationId: state?.intent?.payload?.notificationId ?? null,
        resolutionState: state?.outcome?.resolution?.state ?? null,
        publicReadback: state?.outcome?.publicReadback ?? null,
        submissionRemoteId: state?.outcome?.submissionEvidence?.remoteId ?? null,
        evidence: {
          remoteId: state?.outcome?.publicReadbackEvidence?.remoteId ?? null,
          available: state?.outcome?.publicReadbackEvidence?.available ?? null,
          authoritative: state?.outcome?.publicReadbackEvidence?.authoritative ?? null,
          visible: state?.outcome?.publicReadbackEvidence?.visible ?? null,
          threadListed: state?.outcome?.publicReadbackEvidence?.threadListed ?? null,
          readbackSource: state?.outcome?.publicReadbackEvidence?.readbackSource ?? null,
          readbackAt: state?.outcome?.publicReadbackEvidence?.readbackAt ?? null,
          badgeSource: state?.outcome?.publicReadbackEvidence?.renderedBadgeEvidence?.source ?? null,
          badgeFound: state?.outcome?.publicReadbackEvidence?.renderedBadgeEvidence?.found ?? null,
          badgeCommentId: state?.outcome?.publicReadbackEvidence?.renderedBadgeEvidence?.commentId ?? null
        }
      })),
      notifications: notificationsSaved.map(item => ({
        id: item?.id,
        source: item?.source,
        postId: item?.postId,
        commentId: item?.commentId,
        receivedAt: item?.receivedAt,
        acknowledgedAt: item?.acknowledgedAt,
        expiredAt: item?.expiredAt,
        replyJobId: item?.replyJobId
      })),
      notificationDraft,
      postDraft,
      aiCallCount: aiCalls.length,
      writes: platform.writes.length,
      postStates: postJobs.map((job, index) => ({ id: `scheduled-post:${DAY}:${createDailyPostSlots(DAY)[index].name}`, state: job?.state, reason: job?.reason })),
      heartbeatStatuses: perSlotSteps.map(slot => ({ id: slot.heartbeatId, status: slot.status, postScheduling: slot.postScheduling }))
    }));
  assert.ok(notificationsSaved.every(item => item?.acknowledgedAt),
    `notification cursors are acknowledged only after verified public replies: ${JSON.stringify({
      notifications: notificationsSaved.map(item => ({
        id: item?.id,
        acknowledgedAt: item?.acknowledgedAt ?? null,
        replyJobId: item?.replyJobId ?? null
      })),
      acknowledgementByHeartbeat: perSlotSteps.map(slot => ({
        heartbeatId: slot.heartbeatId,
        notificationStatus: slot.notificationStatus,
        notificationReplyStatus: slot.notificationReplyStatus,
        notificationReplyAcknowledgementStatus: slot.notificationReplyAcknowledgementStatus,
        notificationPageCursorStatus: slot.notificationPageCursorStatus
      })),
      publicActionStates: notificationPublicActionStates.map(state => ({
        jobId: state?.jobId ?? null,
        intentId: state?.intent?.id ?? null,
        intentKind: state?.intent?.kind ?? null,
        intentNotificationId: state?.intent?.payload?.notificationId ?? null,
        resolutionState: state?.outcome?.resolution?.state ?? null,
        publicReadback: state?.outcome?.publicReadback ?? null,
        submissionRemoteId: state?.outcome?.submissionEvidence?.remoteId ?? null,
        evidence: {
          remoteId: state?.outcome?.publicReadbackEvidence?.remoteId ?? null,
          available: state?.outcome?.publicReadbackEvidence?.available ?? null,
          authoritative: state?.outcome?.publicReadbackEvidence?.authoritative ?? null,
          visible: state?.outcome?.publicReadbackEvidence?.visible ?? null,
          threadListed: state?.outcome?.publicReadbackEvidence?.threadListed ?? null,
          readbackSource: state?.outcome?.publicReadbackEvidence?.readbackSource ?? null,
          readbackAt: state?.outcome?.publicReadbackEvidence?.readbackAt ?? null,
          badgeSource: state?.outcome?.publicReadbackEvidence?.renderedBadgeEvidence?.source ?? null,
          badgeFound: state?.outcome?.publicReadbackEvidence?.renderedBadgeEvidence?.found ?? null,
          badgeCommentId: state?.outcome?.publicReadbackEvidence?.renderedBadgeEvidence?.commentId ?? null
        }
      })),
      notificationPageTrace
    })}`);
  assert.ok(postJobs.every(job => job?.state === 'completed'),
    'all five scheduled original posts must complete');
  assert.equal(platform.writes.length, 55,
    'the full daily workload is 50 comments/replies plus five original posts');
  assert.equal(platform.profileChecks.length, 48,
    'both profiles must be checked once on every natural :15/:45 slot');
  assert.ok(perSlotSteps.every(slot => slot.profileChecks === 1),
    'each natural slot must reuse its profile check across same-heartbeat continuations, including idle slots: ' +
      JSON.stringify(perSlotSteps.map(slot => ({
        heartbeatId: slot.heartbeatId,
        workProfile: slot.workProfile,
        profileChecks: slot.profileChecks,
        publicWrites: slot.writes.length,
        continuation: slot.continuation
      }))));
  assert.equal(postDraft, 5, 'the five scheduled posts each receive one initial draft');
  assert.ok(postRepair <= 5, 'each scheduled post may receive at most one bounded repair');
  assert.ok(postCritique <= 5, 'each scheduled post may receive at most one independent critic call');
  assert.equal(notificationDraft, 15);
  assert.equal(aiCalls.length, notificationDraft + postDraft + postRepair + postCritique,
    'all AI calls must be classified as notification drafts, post drafts, repairs or critics');
  assert.ok(aiCalls.length <= 30,
    'the offline workload must stay within 15 notification drafts plus five posts, repairs and critics');
  assert.equal(fetchPaths.includes('/api/v1/notifications'), true);
  const ordinaryCommentWrites = writeEvents.filter(event => event.kind === 'ordinary-comment');
  assert.equal(ordinaryCommentWrites.length, 35);
  const sourcePostGets = fetchPaths.filter(path =>
    /^\/api\/v1\/posts\/community-post-[1-9]\d*$/u.test(path)
  );
  assert.equal(sourcePostGets.length, 35,
    'each new ordinary comment must perform one exact source-post GET through the metered runtime reader: ' +
      JSON.stringify({ sourcePostGets, fetchPaths }));
  assert.deepEqual(
    [...new Set(sourcePostGets)].sort(),
    Array.from({ length: 35 }, (_, index) => `/api/v1/posts/community-post-${index + 1}`).sort(),
    'the source-post GETs must match the exact 35 discovered discussion posts'
  );
  assert.deepEqual(
    ordinaryCommentWrites.map(event => event.sourceId),
    Array.from({ length: 35 }, (_, index) => `community-post-${index + 1}`),
    'each ordinary comment must retain the exact discovered source-post ID as its publication target'
  );
  assert.ok(ordinaryCommentWrites.every(event => event.postId === null || event.postId === event.sourceId),
    'an explicit postId must never conflict with the durable source-post ID');
  assert.equal(fetchPaths.some(path => path.includes('/agents/dm')), false);
  assert.ok(perSlotSteps.every(slot => slot.envelopeSteps <= 42),
    'the full workload must stay within the enforced 42-step heartbeat envelope: ' +
      JSON.stringify({ maximumHeartbeatSteps, perSlotSteps }));
  assert.ok(dailyWorkflowSteps <= 2_064,
    'the actual 48-slot successful workload, including 48 executed entrypoint PostHog steps, must stay within the successful-path daily bound: ' +
      JSON.stringify({ dailyWorkflowSteps, maximumHeartbeatSteps, perSlotSteps }));
  assert.ok(writeTimes.every((time, index) =>
    index === 0 || Date.parse(time) - Date.parse(writeTimes[index - 1]) >= 21_000),
  'public writes must retain the shared 21-second minimum gap');

  const report = {
    heartbeatCount: outcomes.length,
    maximumHeartbeatSteps,
    dailyWorkflowSteps,
    commentsAndReplies: ordinaryJobs.length + notificationJobs.length,
    originalPosts: postJobs.length,
    publicWrites: platform.writes.length,
    aiCalls: aiCalls.length
  };
  assert.equal(report.commentsAndReplies, 50);
  assert.equal(report.originalPosts, 5);
});
