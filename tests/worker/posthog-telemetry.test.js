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
