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
        { researchProfileAttempted: 'a', ordinaryCommentsSent: 1, research: { initialCommentsQueued: 3, initialCommentsFirstPassAccepted: 2 }, body: 'PRIVATE POST TEXT' },
        { researchProfileCompleted: 'b', ordinaryCommentsSent: 1, notificationSync: { replyJobsCreated: 1 }, title: 'PRIVATE COMMENT TEXT' }
      ]
    }
  });

  assert.equal(event.event, 'rusty_heartbeat_summary');
  assert.equal(event.distinct_id, 'rusty-moltbook-agent');
  assert.equal(event.timestamp, '2026-12-20T17:45:00.000Z');
  assert.equal(event.properties.status, 'completed-with-holds');
  assert.equal(event.properties.operation_mode, 'online');
  assert.equal(event.properties.public_writes, 2);
  assert.equal(event.properties.ordinary_comments_sent, 2);
  assert.equal(event.properties.research_comments_queued, 3);
  assert.equal(event.properties.research_first_pass_accepted, 2);
  assert.equal(event.properties.notification_reply_jobs_created, 1);
  assert.equal(event.properties.profile_a_attempted, true);
  assert.equal(event.properties.profile_b_attempted, true);
  assert.equal(JSON.stringify(event).includes('PRIVATE'), false);
  assert.equal(JSON.stringify(event).includes('body'), false);
});

test('content-free event exposes exact heartbeat, research, notification and budget totals', () => {
  const event = buildPostHogHeartbeatEvent({
    scheduledTime: Date.parse('2026-12-21T02:45:00.000Z'),
    result: {
      operationMode: 'online',
      stepBatch: {
        heartbeatId: 'rusty-online-20261221-024500',
        scheduledTime: '2026-12-21T02:45:00.000Z',
        stepCount: 2,
        publicWrites: 2,
        finished: true,
        preflightDurationMs: 2,
        runtimeInitDurationMs: 7,
        stepBatchDurationMs: 30,
        stepDurationMsTotal: 25,
        stepDurationMsMax: 15,
        durationMs: 37,
        stepSummaries: [{
          status: 'completed-with-holds',
          durationMs: 15,
          publicWrites: 2,
          ordinaryCommentsSent: 1,
          researchProfile: 'b',
          researchProfileStatus: 'completed-with-warnings',
          research: {
            discussionsFound: 5,
            threadsChecked: 3,
            commentsQueued: 2,
            commentsSkipped: 1,
            draftFailures: 1,
            firstPassAccepted: 1,
            firstPassFailures: 1,
            repairedAccepted: 0,
            feedScans: { attempted: 3, checked: 2, unavailable: 0, deferred: 1 },
            discussionSources: [
              { status: 'available' }, { status: 'available' },
              { status: 'available' }, { status: 'deferred' }
            ]
          },
          notifications: {
            replyJobsCreated: 1,
            replyJobsResumed: 0,
            draftAttempts: 1,
            draftAccepted: 0,
            draftFailures: 1,
            pendingWork: 2,
            pageCursorPersisted: true,
            pageCursorAdvanced: false,
            pageCursorHasMore: true,
            inboxReadFailed: false
          },
          socialPulse: {
            interactions: 4,
            repeatActors: 1,
            newFollowers: 1,
            pendingCount: 2,
            recentInteractions: [{
              actorId: 'private-actor-id',
              actorName: 'Private Name',
              contentPreview: 'PRIVATE MESSAGE TEXT'
            }]
          },
          internalActionBudget: {
            actionBudget: { used: 12, dailyLimit: 45, remaining: 33 },
            sharedBudget: { used: 40, dailyLimit: 55, remaining: 15 }
          },
          notificationReplyBudget: {
            actionBudget: { used: 3, dailyLimit: 15, remaining: 12 }
          },
          sharedCommentReplyBudget: {
            actionBudget: { used: 40, dailyLimit: 55, remaining: 15 },
            sharedBudget: { used: 40, dailyLimit: 55, remaining: 15 }
          },
          scheduledPost: {
            editorialTotal: 8.5,
            editorialPassed: true,
            qaFailures: { repeatedOpening: 1, specificity: 2 }
          }
        }]
      }
    }
  });

  assert.equal(event.properties.heartbeat_id, 'rusty-online-20261221-024500');
  assert.equal(event.properties.scheduled_time, '2026-12-21T02:45:00.000Z');
  assert.equal(event.properties.batch_finished, true);
  assert.equal(event.properties.preflight_wall_ms, 2);
  assert.equal(event.properties.runtime_init_wall_ms, 7);
  assert.equal(event.properties.step_batch_wall_ms, 30);
  assert.equal(event.properties.runtime_and_steps_wall_ms, 37);
  assert.equal(event.properties.step_wall_ms_total, 25);
  assert.equal(event.properties.step_wall_ms_max, 15);
  assert.equal(event.properties.profile_b_wall_ms, 15);
  assert.equal(event.properties.profile_a_wall_ms, null);
  assert.equal(event.properties.profile_b_attempted, true);
  assert.equal(event.properties.profile_b_status, 'completed-with-warnings');
  assert.equal(event.properties.profile_a_attempted, false);
  assert.equal(event.properties.profile_a_status, 'not-run');
  assert.equal(event.properties.profile_b_feed_scans_attempted, 3);
  assert.equal(event.properties.profile_b_discussion_sources_checked, 4);
  assert.equal(event.properties.research_discussions_found, 5);
  assert.equal(event.properties.research_threads_checked, 3);
  assert.equal(event.properties.research_comments_queued, 2);
  assert.equal(event.properties.research_first_pass_accepted, 1);
  assert.equal(event.properties.research_first_pass_failed, 1);
  assert.equal(event.properties.research_repaired_accepted, 0);
  assert.equal(event.properties.notification_reply_jobs_created, 1);
  assert.equal(event.properties.notification_reply_draft_attempts, 1);
  assert.equal(event.properties.notification_reply_draft_failures, 1);
  assert.equal(event.properties.notification_pending_work, 2);
  assert.equal(event.properties.notification_cursor_persisted, true);
  assert.equal(event.properties.notification_cursor_advanced, false);
  assert.equal(event.properties.notification_has_more_pages, true);
  assert.equal(event.properties.social_pulse_interactions, 4);
  assert.equal(event.properties.social_pulse_repeat_actors, 1);
  assert.equal(event.properties.social_pulse_new_followers, 1);
  assert.equal(event.properties.internal_action_budget_used, 12);
  assert.equal(event.properties.internal_action_budget_limit, 45);
  assert.equal(event.properties.internal_action_budget_remaining, 33);
  assert.equal(event.properties.notification_reply_budget_used, 3);
  assert.equal(event.properties.notification_reply_budget_limit, 15);
  assert.equal(event.properties.notification_reply_budget_remaining, 12);
  assert.equal(event.properties.shared_comment_reply_budget_used, 40);
  assert.equal(event.properties.shared_comment_reply_budget_limit, 55);
  assert.equal(event.properties.shared_comment_reply_budget_remaining, 15);
  assert.equal(event.properties.scheduled_post_editorial_score, 8.5);
  assert.equal(event.properties.scheduled_post_editorial_passed, true);
  assert.equal(event.properties.scheduled_post_qa_failure_count, 3);
  const encoded = JSON.stringify(event);
  assert.equal(encoded.includes('PRIVATE MESSAGE TEXT'), false);
  assert.equal(encoded.includes('private-actor-id'), false);
  assert.equal(encoded.includes('Private Name'), false);
});

test('missing measurements remain null rather than being reported as zero', () => {
  const event = buildPostHogHeartbeatEvent({
    result: {
      stepBatch: {
        stepCount: 0,
        publicWrites: 0,
        finished: false,
        stepSummaries: []
      },
      steps: []
    }
  });
  assert.equal(event.properties.step_count, 0);
  assert.equal(event.properties.public_writes, 0);
  assert.equal(event.properties.profile_a_attempted, false);
  assert.equal(event.properties.profile_a_status, 'not-run');
  assert.equal(event.properties.ordinary_comments_sent, null);
  assert.equal(event.properties.research_comments_queued, null);
  assert.equal(event.properties.notification_reply_jobs_created, null);
});

test('unknown operation mode stays unknown instead of being reported as online', () => {
  const event = buildPostHogHeartbeatEvent({
    result: { heartbeatStatus: 'failed', operationMode: 'indeterminate' }
  });
  assert.equal(event.properties.operation_mode, 'unknown');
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
