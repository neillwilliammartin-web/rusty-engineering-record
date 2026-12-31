import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPostHogHeartbeatEvent,
  createPostHogHeartbeatReporter,
  withPostHogHeartbeatReporting
} from '../../src/worker/posthog-telemetry.js';

test('PostHog summary contains only bounded operational fields and no content', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-20T17:45:00.000Z'),
    result: {
      heartbeatStatus: 'completed-with-holds',
      operationMode: 'online',
      publicWrites: 2,
      stepBatch: { stepCount: 2, publicWrites: 2 },
      steps: [
        {
          researchProfileAttempted: 'a',
          ordinaryCommentsAttempted: 1,
          ordinaryCommentsSent: 0,
          publicWrites: 1,
          publicReadback: 'unavailable',
          submittedCommentId: 'comment-123',
          submittedAt: '2026-12-20T17:45:10.000Z',
          job: { kind: 'thread-participation', payload: { threadId: 'post-123', commentText: 'PRIVATE POST TEXT' } },
          research: { initialCommentsQueued: 3, initialCommentsFirstPassAccepted: 2 },
          body: 'PRIVATE POST TEXT'
        },
        {
          researchProfileCompleted: 'b',
          ordinaryCommentsAttempted: 1,
          ordinaryCommentsSent: 1,
          publicWrites: 1,
          publicReadback: 'visible-unverified',
          submittedCommentId: 'comment-456',
          submittedAt: '2026-12-20T17:45:40.000Z',
          job: { kind: 'thread-participation', payload: { threadId: 'post-456', commentText: 'PRIVATE COMMENT TEXT' } },
          notificationSync: { replyJobsCreated: 1 },
          title: 'PRIVATE COMMENT TEXT'
        }
      ]
    }
  });

  assert.equal(event.event, 'rusty_heartbeat_summary');
  assert.equal(event.distinct_id, 'rusty-moltbook-agent');
  assert.equal(event.timestamp, '2026-12-20T17:45:00.000Z');
  assert.equal(event.properties.status, 'completed-with-holds');
  assert.equal(event.properties.operation_mode, 'online');
  assert.equal(event.properties.public_writes, 2);
  assert.equal(event.properties.ordinary_comments_sent, 1);
  assert.equal(event.properties.ordinary_comments_attempted, 2);
  assert.equal(event.properties.public_writes_attempted, 2);
  assert.equal(event.properties.step_summaries[0].public_readback_status, 'unavailable');
  assert.equal(event.properties.step_summaries[0].public_action_visible, false);
  assert.equal(event.properties.step_summaries[0].public_comment_id, undefined);
  assert.equal(event.properties.step_summaries[0].thread_post_id, undefined);
  assert.equal(event.properties.step_summaries[1].public_readback_status, 'visible-unverified');
  assert.equal(event.properties.step_summaries[1].public_action_visible, true);
  assert.equal(event.properties.step_summaries[0].submitted_at, undefined);
  assert.equal(event.properties.step_summaries[1].submitted_at, undefined);
  assert.equal(event.properties.step_summaries[1].public_comment_id, undefined);
  assert.equal(event.properties.step_summaries[1].thread_post_id, undefined);
  assert.equal(event.properties.research_comments_queued, 3);
  assert.equal(event.properties.research_first_pass_accepted, 2);
  assert.equal(event.properties.notification_reply_jobs_created, 1);
  assert.equal(event.properties.profile_a_attempted, true);
  assert.equal(event.properties.profile_b_attempted, true);
  assert.equal(JSON.stringify(event).includes('PRIVATE'), false);
  assert.equal(JSON.stringify(event).includes('body'), false);
});

test('PostHog D1 query-cost summary is bounded, content-free and marks truncated coverage', () => {
  const queryCosts = Array.from({ length: 33 }, (_, index) => ({
    queryId: 'research-discussion-discovery-context-with-candidates-read',
    phase: 'discussion-discovery',
    workUnitKind: 'discussion-discovery',
    calls: index + 1,
    reservedRowsRead: 10_000,
    reservedRowsWritten: 0,
    actualRowsRead: 250,
    actualRowsWritten: 0,
    maxActualRowsRead: 250,
    maxActualRowsWritten: 0,
    maxBoundRowsRead: 10_000,
    maxBoundRowsWritten: 0,
    unknownMetadataCount: 0,
    overBoundCount: 0,
    sql: 'PRIVATE SQL',
    bindings: ['PRIVATE BINDING'],
    postText: 'PRIVATE POST TEXT'
  }));
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-31T10:15:00.000Z'),
    result: {
      heartbeatStatus: 'completed-with-holds',
      statusOnly: true,
      d1WorkAdmissionStatus: 'held',
      heartbeatReportStatus: 'persisted',
      heartbeatReportPersisted: true,
      reportDurability: 'd1-status-report',
      statusReportPoolStatus: 'saved',
      statusReportPoolUsage: {
        status: 'complete',
        rowsRead: 5,
        rowsWritten: 6,
        queryCount: 3,
        unknownMetadataCount: 0,
        overBoundCount: 0,
        queryCosts: [{
          queryId: 'heartbeat-report-upsert-returning',
          phase: 'status-only',
          workUnitKind: 'status-report',
          calls: 1,
          reservedRowsRead: 1,
          reservedRowsWritten: 5,
          actualRowsRead: 1,
          actualRowsWritten: 5,
          maxActualRowsRead: 1,
          maxActualRowsWritten: 5,
          maxBoundRowsRead: 1,
          maxBoundRowsWritten: 5,
          unknownMetadataCount: 0,
          overBoundCount: 0
        }]
      },
      d1Usage: {
        version: 1,
        status: 'complete',
        rowsRead: 8_250,
        rowsWritten: 0,
        queryCount: 33,
        unknownMetadataCount: 0,
        queryCosts,
        queryCostCount: 33,
        queryCostSummaryIncomplete: true
      }
    }
  });

  assert.equal(event.properties.d1_rows_read, 8_250);
  assert.equal(event.properties.d1_query_cost_count, 33);
  assert.equal(event.properties.d1_query_cost_summary_incomplete, true);
  assert.equal(event.properties.d1_query_costs.length, 32);
  assert.equal(event.properties.status_only, true);
  assert.equal(event.properties.d1_work_admission_status, 'held');
  assert.equal(event.properties.heartbeat_report_status, 'persisted');
  assert.equal(event.properties.heartbeat_report_persisted, true);
  assert.equal(event.properties.report_durability, 'd1-status-report');
  assert.equal(event.properties.status_report_pool_status, 'saved');
  assert.equal(event.properties.status_report_pool_rows_read, 5);
  assert.equal(event.properties.status_report_pool_rows_written, 6);
  assert.equal(event.properties.status_report_pool_query_costs.length, 1);
  assert.deepEqual(event.properties.d1_query_costs[0], {
    query: 'research-discussion-discovery-context-with-candidates-read',
    phase: 'discussion-discovery',
    work_unit: 'discussion-discovery',
    calls: 1,
    reserved_rows_read: 10_000,
    reserved_rows_written: 0,
    actual_rows_read: 250,
    actual_rows_written: 0,
    max_actual_rows_read: 250,
    max_actual_rows_written: 0,
    max_bound_rows_read: 10_000,
    max_bound_rows_written: 0,
    unknown_metadata_count: 0,
    over_bound_count: 0
  });
  const serialized = JSON.stringify(event);
  assert.doesNotMatch(serialized, /PRIVATE SQL|PRIVATE BINDING|PRIVATE POST TEXT|bindings|postText/u);
  assert.ok(serialized.length < 16_384, 'query-cost details stay within the existing event-size guard');
});

test('PostHog drops malformed query-cost detail without hiding aggregate D1 usage', () => {
  const valid = {
    queryId: 'research-discussion-discovery-context-with-candidates-read',
    phase: 'discussion-discovery',
    workUnitKind: 'discussion-discovery',
    calls: 1,
    reservedRowsRead: 10_000,
    reservedRowsWritten: 0,
    actualRowsRead: 250,
    actualRowsWritten: 0,
    maxActualRowsRead: 250,
    maxActualRowsWritten: 0,
    maxBoundRowsRead: 10_000,
    maxBoundRowsWritten: 0,
    unknownMetadataCount: 0,
    overBoundCount: 0
  };
  const malformed = {
    ...valid,
    queryId: 'DROP TABLE secrets',
    calls: -1,
    sql: 'PRIVATE SQL'
  };
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-31T10:15:00.000Z'),
    result: {
      heartbeatStatus: 'completed',
      d1Usage: {
        version: 1,
        status: 'complete',
        rowsRead: 500,
        rowsWritten: 10,
        queryCount: 2,
        unknownMetadataCount: 0,
        queryCosts: [valid, malformed],
        queryCostCount: 2,
        queryCostSummaryIncomplete: true
      }
    }
  });

  assert.equal(event.properties.d1_rows_read, 500);
  assert.equal(event.properties.d1_rows_written, 10);
  assert.equal(event.properties.d1_query_cost_count, 2);
  assert.equal(event.properties.d1_query_cost_summary_incomplete, true);
  assert.equal(event.properties.d1_query_costs.length, 1);
  const serialized = JSON.stringify(event);
  assert.doesNotMatch(serialized, /DROP TABLE|PRIVATE SQL/u);
});

test('unknown operation mode stays unknown instead of being reported as online', () => {
  const event = buildPostHogHeartbeatEvent({
    result: { heartbeatStatus: 'failed', operationMode: 'indeterminate' }
  });
  assert.equal(event.properties.operation_mode, 'unknown');
});

test('D1 budget deferral remains an explicit content-free PostHog status', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-31T09:45:00.000Z'),
    result: {
      ran: false,
      heartbeatStatus: 'd1-budget-deferred',
      operationMode: 'online',
      statusOnly: true,
      workflowStarted: false,
      publicWrites: 0,
      stepBatch: { stepCount: 0, publicWrites: 0 },
      steps: []
    }
  });
  assert.equal(event.properties.status, 'd1-budget-deferred');
  assert.equal(event.properties.public_writes, 0);
  assert.equal(JSON.stringify(event).includes('statusOnly'), false);
});

test('reporter does not make a request without the PostHog project secret', async () => {
  let calls = 0;
  const reporter = createPostHogHeartbeatReporter({
    fetchImpl: async () => { calls += 1; return { ok: true }; }
  });
  assert.equal(await reporter({ env: {} }), false);
  assert.equal(calls, 0);
});

test('reporter sends one event to the EU capture endpoint and never retries', async () => {
  const requests = [];
  const reporter = createPostHogHeartbeatReporter({
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      return { ok: true };
    }
  });
  assert.equal(await reporter({
    env: { POSTHOG_PROJECT_API_KEY: 'test-project-token' },
    scheduledTime: Date.parse('2026-12-20T17:45:00.000Z'),
    result: { heartbeatStatus: 'completed', operationMode: 'online', stepBatch: { stepCount: 1, publicWrites: 0 }, steps: [] }
  }), true);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://eu.i.posthog.com/capture/');
  assert.equal(requests[0].options.method, 'POST');
  const payload = JSON.parse(requests[0].options.body);
  assert.equal(payload.api_key, 'test-project-token');
  assert.equal(payload.event, 'rusty_heartbeat_summary');
  assert.equal(payload.properties.status, 'completed');
});

test('reporter swallows network failures and does not retry', async () => {
  let calls = 0;
  const reporter = createPostHogHeartbeatReporter({
    fetchImpl: async () => { calls += 1; throw new Error('network failure with secret-like data'); }
  });
  assert.equal(await reporter({ env: { POSTHOG_PROJECT_API_KEY: 'test' } }), false);
  assert.equal(calls, 1);
});

test('scheduled wrapper queues one best-effort report and returns the original result', async () => {
  const result = { ran: true, heartbeatStatus: 'completed' };
  const pending = [];
  const calls = [];
  const scheduled = withPostHogHeartbeatReporting(
    async () => result,
    async input => { calls.push(input); return true; }
  );
  const actual = await scheduled(
    { cron: '15,45 * * * *', scheduledTime: 1_797_803_100_000 },
    { POSTHOG_PROJECT_API_KEY: 'test' },
    { waitUntil(promise) { pending.push(promise); } }
  );
  assert.equal(actual, result);
  await Promise.all(pending);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].result, result);
});

test('scheduled wrapper reports a failed execution without swallowing the original error', async () => {
  const error = Object.assign(new Error('private failure detail'), { code: 'RST-NET-001' });
  const reports = [];
  const pending = [];
  const scheduled = withPostHogHeartbeatReporting(
    async () => { throw error; },
    async input => { reports.push(input); return true; }
  );
  await assert.rejects(scheduled(
    { scheduledTime: 1_797_803_100_000 },
    { POSTHOG_PROJECT_API_KEY: 'test' },
    { waitUntil(promise) { pending.push(promise); } }
  ), /private failure detail/u);
  await Promise.all(pending);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].error, error);
});


test('heartbeat summary exposes exact, plain operational evidence without public content or identities', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-21T02:45:00.000Z'),
    result: {
      heartbeatStatus: 'completed-with-holds',
      operationMode: 'online',
      heartbeatId: 'rusty-online-20261221024500000',
      observabilityEventTimestampMs: 1797821274405,
      stepBatch: { stepCount: 1, publicWrites: 2 },
      heartbeatReport: {
        status: 'completed-with-holds',
        startedAt: '2026-12-21T02:45:47.000Z',
        finishedAt: '2026-12-21T02:47:54.000Z',
        counts: {
          publicActionsAttempted: 2,
          publicActionsVisible: 2,
          publicActionsConfirmed: 1,
          commentActionsNotVerified: 1,
          verificationChallengeFailures: 1,
          profileChecksVerified: 1,
          initialCommentsFirstPassAccepted: 1,
          initialCommentsFirstPassFailures: 2
        },
        dailyActivity: {
          combinedCommentReplies: { used: 12, limit: 55, remaining: 43 },
          notificationReplies: { used: 4, limit: 15, remaining: 11 }
        },
        resourceUsage: {
          d1: { rowsRead: 1200, rowsWritten: 12 },
          aiUsage: { model: '@cf/google/gemma-4-26b', neuronsUsed: 900 },
          requestId: 'request-123',
          agentIds: ['agent-1'],
          id: 'post-987',
          valid: true,
          invalid: false
        },
        profileCheck: {
          status: 'verified', checkedAt: '2026-12-21T02:47:00.000Z', profileName: 'rustybollocks', agentName: 'Rusty',
          publicActivitySnapshot: {
            recentPosts: [{ id: 'post-987', title: 'PRIVATE TITLE', content: 'PRIVATE POST BODY' }],
            recentComments: [{ id: 'comment-987', content: 'PRIVATE COMMENT BODY' }]
          }
        }
      },
      steps: [{
        logicalHeartbeatId: 'rusty-online-20261221024500000',
        researchProfileAttempted: 'b',
        publicWrites: 2,
        ordinaryCommentsSent: 1,
        research: {
          discussionsFound: 5,
          initialThreadsChecked: 3,
          initialCommentsQueued: 2,
          initialCommentsSkipped: 1,
          initialCommentsDraftFailures: 1,
          initialCommentsFirstPassAccepted: 1,
          initialCommentsFirstPassFailures: 1,
          initialCommentsRepairedAccepted: 0,
          requestBudgets: {
            discussionDiscovery: { used: 7, limit: 7, remaining: 0 },
            optionalResearch: { used: 1, limit: 3, remaining: 2 },
            freshThreadReads: { used: 2, limit: 10, remaining: 8 }
          },
          discussionSourceDiagnostics: {
            sourcePostCount: 184,
            eligibleDiscussionCount: 95,
            sources: [
              { source: 'posts:new', status: 'available', itemCount: 50 },
              { source: 'posts:hot', status: 'available', itemCount: 50 },
              { source: 'posts:rising', status: 'available', itemCount: 50 },
              { source: 'search:PRIVATE SEARCH QUERY', status: 'available', itemCount: 10 },
              { source: 'submolt:todayilearned', status: 'available', itemCount: 12 }
            ]
          }
        },
        resourceBudgetDiagnostics: {
          bucket: 'shared-comment-reply', used: 15, pending: 2,
          uncertain: 0, committed: 12, remaining: 28,
          resetAt: '2026-12-22T00:00:00.000Z'
        },
        notificationReplyBudgetDiagnostics: {
          bucket: 'notification-reply', used: 4, limit: 15, remaining: 11,
          resetAt: '2026-12-22T00:00:00.000Z'
        },
        sharedCommentReplyBudget: {
          used: 12, limit: 55, remaining: 43,
          resetAt: '2026-12-22T00:00:00.000Z'
        },
        notificationSync: {
          available: true,
          replyJobsCreated: 2,
          draftAttempts: 1,
          draftAccepted: 0,
          draftFailures: 1,
          pendingWorkCount: 6,
          notificationPageCursorAdvanced: false,
          notificationPageCursorHasMore: true,
          notificationInboxReadFailed: false,
          notificationInboxReadDeferredForBudget: true,
          content: 'PRIVATE NOTIFICATION TEXT',
          actorId: 'actor-42'
        },
        socialPulse: {
          recentInteractions: [{ content: 'PRIVATE PUBLIC COMMENT TEXT', actorId: 'actor-42' }]
        }
      }]
    }
  });

  const properties = event.properties;
  assert.equal(properties.heartbeat_id, 'rusty-online-20261221024500000');
  assert.equal(properties.observability_event_timestamp_ms, 1797821274405);
  assert.equal(properties.scheduled_time_ms, Date.parse('2026-12-21T02:45:00.000Z'));
  assert.equal(properties.heartbeat_duration_ms, 127000);
  assert.equal(properties.research_discovery_requests_used, 7);
  assert.equal(properties.research_discovery_requests_limit, 7);
  assert.equal(properties.research_discovery_requests_remaining, 0);
  assert.equal(properties.research_optional_requests_used, 1);
  assert.equal(properties.research_fresh_thread_reads_remaining, 8);
  assert.equal(properties.internal_action_budget.used, 15);
  assert.equal(properties.notification_reply_budget.used, 4);
  assert.equal(properties.shared_comment_reply_budget.limit, 55);
  assert.deepEqual(properties.research_discovery_sources.map(source => source.source), [
    'posts:new', 'posts:hot', 'posts:rising', 'search-4', 'community-feed-5'
  ]);
  assert.equal(properties.notification_draft_attempts, 1);
  assert.equal(properties.notification_pending_work, 6);
  assert.equal(properties.notification_cursor_advanced, false);
  assert.equal(properties.notification_cursor_has_more, true);
  assert.equal(properties.public_actions_attempted, 2);
  assert.equal(properties.public_actions_visible, 2);
  assert.equal(properties.public_actions_unverified, 1);
  assert.equal(properties.verification_challenge_failures, 1);
  assert.equal(properties.report_counts.profileChecksVerified, 1);
  assert.equal(properties.daily_activity.combinedCommentReplies.remaining, 43);
  assert.equal(properties.resource_usage.d1.rowsRead, 1200);
  assert.equal(properties.resource_usage.requestId, undefined);
  assert.equal(properties.resource_usage.agentIds, undefined);
  assert.equal(properties.resource_usage.id, undefined);
  assert.equal(properties.resource_usage.valid, true);
  assert.equal(properties.resource_usage.invalid, false);
  assert.equal(properties.profile_check.status, 'verified');
  assert.equal(properties.profile_check.profileName, undefined);
  assert.equal(properties.profile_check.agentName, undefined);
  assert.equal(properties.profile_check.publicActivitySnapshot, undefined);
  assert.equal(properties.step_summaries[0].research.discovery_requests_used, 7);
  assert.equal(properties.step_summaries[0].internal_action_budget.used, 15);
  assert.equal(properties.step_summaries[0].notification_reply_budget.used, 4);

  const serialized = JSON.stringify(event);
  assert.doesNotMatch(serialized, /PRIVATE|actor-42|agent-1|request-123|rustybollocks|comment-123|post-123|comment-456|post-456|comment-987|post-987|https:\/\//u);
  assert.doesNotMatch(serialized, /notificationSync|socialPulse|recentInteractions|content|actorId/u);
  assert.ok(serialized.length < 16_384, 'one heartbeat event stays bounded');
});

test('missing exact heartbeat identifiers remain missing instead of being invented', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-21T03:15:00.000Z'),
    result: { heartbeatStatus: 'completed', operationMode: 'online', steps: [] }
  });
  assert.equal(event.properties.heartbeat_id, null);
  assert.equal(event.properties.observability_event_timestamp_ms, null);
  assert.equal(event.properties.step_count, null);
  assert.equal(event.properties.public_writes, null);
  assert.equal(event.properties.profile_a_attempted, null);
  assert.equal(event.properties.profile_b_attempted, null);
  assert.equal(event.properties.ordinary_comments_sent, null);
  assert.equal(event.properties.research_discovery_sources, null);
});


test('workflow launch defers the single summary until the durable Workflow finishes', async () => {
  const reports = [];
  const pending = [];
  const scheduled = withPostHogHeartbeatReporting(
    async () => ({ action: 'workflow-started', workflowInstanceId: 'rusty-online-1', status: 'workflow-started' }),
    async input => { reports.push(input); return true; }
  );
  const result = await scheduled({ scheduledTime: 1_797_803_100_000 }, {}, { waitUntil(promise) { pending.push(promise); } });
  await Promise.all(pending);
  assert.equal(result.workflowInstanceId, 'rusty-online-1');
  assert.equal(reports.length, 0);
});

test('Workflow result maps to a final content-free heartbeat summary', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-22T12:15:00.000Z'),
    result: {
      workflowResult: true,
      heartbeatId: 'rusty-online-20261222121500000',
      heartbeatStatus: 'complete',
      workProfile: 'a',
      operationMode: 'online',
      envelope: { stepCount: 12 },
      publicActionWrites: 1,
      notificationSummary: { pendingWorkCount: 9, draftAttempts: 1, draftAccepted: 0, draftFailures: 1, notificationPageCursorAdvanced: false, notificationPageCursorHasMore: true }
    }
  });
  assert.equal(event.properties.heartbeat_id, 'rusty-online-20261222121500000');
  assert.equal(event.properties.status, 'completed');
  assert.equal(event.properties.step_count, 12);
  assert.equal(event.properties.public_writes, 1);
  assert.equal(event.properties.profile_a_attempted, true);
  assert.equal(event.properties.profile_b_attempted, false);
  assert.equal(event.properties.notification_pending_work, 9);
  assert.equal(event.properties.notification_draft_attempts, 1);
  assert.equal(event.properties.notification_cursor_advanced, false);
  assert.equal(JSON.stringify(event).includes('content'), false);
});


test('Workflow failure summary records only allow-listed source code and a safe source frame', () => {
  const cause = Object.assign(new Error('private nested D1 failure detail'), { code: 'D1_ERROR' });
  cause.stack = 'Error: private nested D1 failure detail\n    at query (file:///worker/src/heartbeat.js:42:7)';
  const error = new Error('private wrapper failure', { cause });
  error.stack = 'Error: private wrapper failure\n    at run (file:///worker/index.js:12:34)';

  const event = buildPostHogHeartbeatEvent({ error });
  assert.equal(event.properties.source_error_code, 'D1_ERROR');
  assert.equal(event.properties.source_error_frame, 'index.js:12:34');
  const serialized = JSON.stringify(event);
  assert.doesNotMatch(serialized, /private|file:\/\/|heartbeat\.js/u);
  assert.ok(serialized.length < 16_384);
});


test('notification draft counters aggregate across steps while pending work uses the latest snapshot', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-23T04:45:00.000Z'),
    result: {
      heartbeatId: 'rusty-online-20261223044500000',
      heartbeatStatus: 'completed-with-holds',
      operationMode: 'online',
      steps: [
        {
          notificationSync: { draftAttempts: 1, draftAccepted: 0, draftFailures: 1, pendingWorkCount: 8 },
          research: { initialCommentsDraftFailures: 3, initialCommentsFirstPassFailures: 3, initialCommentsFirstPassAccepted: 0, initialCommentsRepairedAccepted: 0 }
        },
        {
          notificationSync: { draftAttempts: 0, draftAccepted: 0, draftFailures: 0, pendingWorkCount: 2, notificationPageCursorAdvanced: false },
          research: { initialCommentsDraftFailures: 0, initialCommentsFirstPassFailures: 0, initialCommentsFirstPassAccepted: 0, initialCommentsRepairedAccepted: 0 }
        }
      ]
    }
  });
  assert.equal(event.properties.notification_draft_attempts, 1);
  assert.equal(event.properties.notification_draft_accepted, 0);
  assert.equal(event.properties.notification_draft_failures, 1);
  assert.equal(event.properties.notification_pending_work, 2);
  assert.equal(event.properties.notification_cursor_advanced, false);
  assert.equal(event.properties.report_counts, null);
  assert.equal(event.properties.research_initial_comment_draft_failures, 3);
  assert.equal(event.properties.research_initial_comment_first_pass_failures, 3);
  assert.equal(event.properties.research_initial_comment_repaired_accepted, 0);
  const serialized = JSON.stringify(event);
  assert.doesNotMatch(serialized, /PRIVATE|prompt|commentText|notificationSync/u);
  assert.ok(serialized.length < 16_384);
});


test('PostHog summary maps the authentic Workflow envelope and top-level counters', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-25T10:15:00.000Z'),
    result: {
      workflowResult: true, heartbeatStatus: 'completed-with-holds', operationMode: 'online',
      heartbeatId: 'rusty-online-20261225101500000', workProfile: 'a', executedSteps: 31,
      publicActionWrites: 1,
      publicActionEvidence: { attempted: true, publicReadbackVisible: true, publicVerificationStatus: 'unverified' },
      heartbeatReport: { counts: {
        publicActionsAttempted: 0, publicActionsVisible: 1,
        publicActionsConfirmed: 0, commentActionsNotVerified: 0
      } },
      notificationReplyJobId: 'notification-reply:test', notificationReplyJobsPersisted: 1,
      notificationReplyDraftAttempts: 1, notificationReplyDraftAccepted: 1,
      replyWorkPendingCount: 4, notificationPageHasMore: true,
      notificationPageCursorStatus: 'held',
      notificationPageFullyProcessed: true, notificationInboxReadStatus: 'available',
      envelope: {
        stepCount: 32,
        subrequestBudgetSnapshot: {
          version: 1, workProfile: 'a',
          lanes: {
            'research-discovery': { name: 'research-discovery', limit: 4, used: 0, remaining: 4 },
            'research-optional': { name: 'research-optional', limit: 4, used: 1, remaining: 3 },
            'research-thread-reads': { name: 'research-thread-reads', limit: 3, used: 3, remaining: 0 }
          }
        }
      }
    }
  });
  assert.equal(event.properties.public_writes, 1);
  assert.equal(event.properties.public_writes_attempted, 1);
  assert.equal(event.properties.public_submission_attempts, 1);
  assert.equal(event.properties.public_submissions_accepted, 1);
  assert.equal(event.properties.public_actions_attempted, 1);
  assert.equal(event.properties.public_actions_visible, 1);
  assert.equal(event.properties.public_actions_unverified, 1);
  assert.equal(event.properties.notification_reply_jobs_created, 1);
  assert.equal(event.properties.notification_draft_attempts, 1);
  assert.equal(event.properties.notification_draft_accepted, 1);
  assert.equal(event.properties.notification_pending_work, 4);
  assert.equal(event.properties.notification_cursor_has_more, true);
  assert.equal(event.properties.notification_cursor_advanced, false);
  assert.equal(event.properties.research_discovery_requests_used, 0);
  assert.equal(event.properties.research_discovery_requests_limit, 4);
  assert.equal(event.properties.research_optional_requests_used, 1);
  assert.equal(event.properties.research_fresh_thread_reads_used, 3);
  assert.equal(event.properties.research_fresh_thread_reads_remaining, 0);
  assert.equal(event.properties.profile_a_attempted, true);
  assert.equal(event.properties.profile_b_attempted, false);
});

test('PostHog summary includes content-free D1 usage counters scoped only to the Worker-bound database', () => {
  const event = buildPostHogHeartbeatEvent({
    result: {
      workflowResult: true,
      heartbeatStatus: 'completed',
      d1Usage: {
        version: 1,
        rowsRead: 1250,
        rowsWritten: 42,
        queryCount: 19,
        unknownMetadataCount: 0,
        status: 'complete'
      }
    }
  });

  assert.equal(event.properties.d1_usage_scope, 'worker-bound-database');
  assert.equal(event.properties.d1_usage_status, 'complete');
  assert.equal(event.properties.d1_rows_read, 1250);
  assert.equal(event.properties.d1_rows_written, 42);
  assert.equal(event.properties.d1_query_count, 19);
  assert.equal(event.properties.d1_unknown_metadata_count, 0);
  assert.equal(event.properties.d1_usage_version, 1);
  assert.equal(JSON.stringify(event).includes('SELECT'), false);
  assert.equal(JSON.stringify(event).includes('Moltbook'), false);
});

test('PostHog failure summary preserves partial D1 usage as unknown rather than zero', () => {
  const error = new Error('private raw exception text must not be captured');
  error.d1UsageSnapshot = {
    version: 1,
    rowsRead: 7,
    rowsWritten: 0,
    queryCount: 3,
    unknownMetadataCount: 1,
    status: 'unknown'
  };
  const event = buildPostHogHeartbeatEvent({ error });

  assert.equal(event.properties.d1_usage_scope, 'worker-bound-database');
  assert.equal(event.properties.d1_usage_status, 'unknown');
  assert.equal(event.properties.d1_rows_read, 7);
  assert.equal(event.properties.d1_rows_written, 0);
  assert.equal(event.properties.d1_query_count, 3);
  assert.equal(event.properties.d1_unknown_metadata_count, 1);
  assert.equal(JSON.stringify(event).includes('private raw exception text'), false);
});

test('PostHog summary leaves D1 usage absent when no measured snapshot exists', () => {
  const event = buildPostHogHeartbeatEvent({ result: { heartbeatStatus: 'failed' } });
  assert.equal(event.properties.d1_usage_scope, null);
  assert.equal(event.properties.d1_usage_status, null);
  assert.equal(event.properties.d1_rows_read, null);
  assert.equal(event.properties.d1_rows_written, null);
});


test('PostHog reports bounded per-query D1 costs without exposing content or identifiers', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-31T10:15:00.000Z'),
    result: {
      heartbeatStatus: 'completed-with-holds',
      d1Usage: {
        version: 1,
        status: 'complete',
        rowsRead: 9500,
        rowsWritten: 2,
        queryCount: 1,
        unknownMetadataCount: 0,
        queryCostCount: 1,
        queryCostSummaryIncomplete: false,
        queryCosts: [{
          queryId: 'research-discussion-discovery-context-with-candidates-read',
          phase: 'discussion-discovery',
          workUnitKind: 'discussion-source',
          calls: 1,
          reservedRowsRead: 10000,
          reservedRowsWritten: 0,
          actualRowsRead: 9500,
          actualRowsWritten: 0,
          maxActualRowsRead: 9500,
          maxActualRowsWritten: 0,
          maxBoundRowsRead: 10000,
          maxBoundRowsWritten: 0,
          unknownMetadataCount: 0,
          overBoundCount: 0,
          prompt: 'PRIVATE PROMPT',
          publicText: 'PRIVATE PUBLIC CONTENT',
          jobId: 'private-job-id'
        }]
      },
      stepBatch: { stepCount: 1, publicWrites: 0 },
      steps: []
    }
  });

  assert.equal(event.properties.d1_rows_read, 9500);
  assert.equal(event.properties.d1_query_cost_count, 1);
  assert.equal(event.properties.d1_query_cost_summary_incomplete, false);
  assert.deepEqual(event.properties.d1_query_costs, [{
    query: 'research-discussion-discovery-context-with-candidates-read',
    phase: 'discussion-discovery',
    work_unit: 'discussion-source',
    calls: 1,
    reserved_rows_read: 10000,
    reserved_rows_written: 0,
    actual_rows_read: 9500,
    actual_rows_written: 0,
    max_actual_rows_read: 9500,
    max_actual_rows_written: 0,
    max_bound_rows_read: 10000,
    max_bound_rows_written: 0,
    unknown_metadata_count: 0,
    over_bound_count: 0
  }]);
  assert.equal(JSON.stringify(event).includes('PRIVATE'), false);
  assert.equal(JSON.stringify(event).includes('private-job-id'), false);
});
