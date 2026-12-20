import test from 'node:test';
import assert from 'node:assert/strict';

const telemetry = await import('../../src/platform/posthog-heartbeat-telemetry.js').catch(() => ({}));
const { buildPostHogHeartbeatEvent, schedulePostHogHeartbeatSummary, withPostHogHeartbeatTelemetry } = telemetry;

const controller = {
  cron: '15,45 * * * *',
  scheduledTime: Date.parse('2026-12-20T17:15:00.000Z')
};

test('builds a bounded heartbeat event from allow-listed operational fields only', () => {
  assert.equal(typeof buildPostHogHeartbeatEvent, 'function');
  if (typeof buildPostHogHeartbeatEvent !== 'function') return;

  const event = buildPostHogHeartbeatEvent({
    controller,
    result: {
      heartbeatReport: { status: 'completed-with-holds', statusText: 'PRIVATE REPORT TEXT' },
      stepBatch: { stepCount: 2 },
      errorCode: 'RST-RES-001',
      errorCategory: 'resource',
      events: [{ content: 'PRIVATE COMMENT TEXT' }]
    },
    durationMs: 1234
  });

  assert.deepEqual(event, {
    event: 'rusty_heartbeat_summary',
    distinct_id: 'rusty-agent',
    timestamp: '2026-12-20T17:15:00.000Z',
    properties: {
      schema_version: 1,
      $insert_id: 'rusty-heartbeat-1797786900000',
      profile: 'A',
      scheduled_at_utc: '2026-12-20T17:15:00.000Z',
      outcome: 'completed-with-holds',
      step_count: 2,
      duration_ms: 1234,
      error_code: 'RST-RES-001',
      error_category: 'resource'
    }
  });
  assert.equal(JSON.stringify(event).includes('PRIVATE'), false);
});

test('does not build telemetry for an unexpected cron or invalid scheduled time', () => {
  assert.equal(typeof buildPostHogHeartbeatEvent, 'function');
  if (typeof buildPostHogHeartbeatEvent !== 'function') return;
  assert.equal(buildPostHogHeartbeatEvent({
    controller: { cron: '*/5 * * * *', scheduledTime: controller.scheduledTime },
    result: {}, durationMs: 1
  }), null);
  assert.equal(buildPostHogHeartbeatEvent({
    controller: { cron: controller.cron, scheduledTime: NaN },
    result: {}, durationMs: 1
  }), null);
  assert.equal(buildPostHogHeartbeatEvent({
    controller: { cron: controller.cron, scheduledTime: Date.parse('2026-12-20T17:30:00.000Z') },
    result: {}, durationMs: 1
  }), null);
});

test('schedules exactly one EU PostHog capture through waitUntil without awaiting it', async () => {
  assert.equal(typeof schedulePostHogHeartbeatSummary, 'function');
  if (typeof schedulePostHogHeartbeatSummary !== 'function') return;

  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const waitUntilPromises = [];
  const requests = [];
  const ctx = { waitUntil(promise) { waitUntilPromises.push(promise); } };
  const scheduled = schedulePostHogHeartbeatSummary({
    ctx,
    env: { POSTHOG_API_KEY: 'project-write-token' },
    controller,
    result: { heartbeatStatus: 'completed', stepBatch: { stepCount: 1 } },
    durationMs: 42,
    fetchImpl: (url, init) => { requests.push({ url, init }); return pending; }
  });

  assert.equal(scheduled, true);
  assert.equal(waitUntilPromises.length, 1);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://eu.i.posthog.com/capture/');
  assert.equal(requests[0].init.method, 'POST');
  const payload = JSON.parse(requests[0].init.body);
  assert.equal(payload.api_key, 'project-write-token');
  assert.equal(payload.event, 'rusty_heartbeat_summary');
  assert.equal(payload.distinct_id, 'rusty-agent');
  assert.equal(payload.properties.outcome, 'completed');

  release({ ok: true });
  await waitUntilPromises[0];
});

test('does not send without a configured project token or valid execution context', () => {
  assert.equal(typeof schedulePostHogHeartbeatSummary, 'function');
  if (typeof schedulePostHogHeartbeatSummary !== 'function') return;

  let requests = 0;
  const fetchImpl = async () => { requests += 1; return { ok: true }; };
  assert.equal(schedulePostHogHeartbeatSummary({
    ctx: { waitUntil() {} }, env: {}, controller, result: {}, fetchImpl
  }), false);
  assert.equal(schedulePostHogHeartbeatSummary({
    ctx: null, env: { POSTHOG_API_KEY: 'project-write-token' }, controller, result: {}, fetchImpl
  }), false);
  assert.equal(requests, 0);
});

test('swallows PostHog transport and HTTP failures without retrying or affecting Rusty', async () => {
  assert.equal(typeof schedulePostHogHeartbeatSummary, 'function');
  if (typeof schedulePostHogHeartbeatSummary !== 'function') return;

  const promises = [];
  let requests = 0;
  const scheduled = schedulePostHogHeartbeatSummary({
    ctx: { waitUntil(promise) { promises.push(promise); } },
    env: { POSTHOG_API_KEY: 'project-write-token' },
    controller,
    result: { heartbeatStatus: 'failed' },
    fetchImpl: async () => { requests += 1; throw new Error('PRIVATE TRANSPORT DETAIL'); }
  });
  assert.equal(scheduled, true);
  await promises[0];
  assert.equal(requests, 1);
});

test('does not retry an HTTP rejection from PostHog', async () => {
  assert.equal(typeof schedulePostHogHeartbeatSummary, 'function');
  if (typeof schedulePostHogHeartbeatSummary !== 'function') return;

  const promises = [];
  let requests = 0;
  schedulePostHogHeartbeatSummary({
    ctx: { waitUntil(promise) { promises.push(promise); } },
    env: { POSTHOG_API_KEY: 'project-write-token' },
    controller,
    result: { heartbeatStatus: 'completed' },
    fetchImpl: async () => { requests += 1; return { ok: false, status: 429 }; }
  });
  await promises[0];
  assert.equal(requests, 1);
});

test('the scheduled-handler wrapper preserves the result and forwards only the execution summary', async () => {
  assert.equal(typeof withPostHogHeartbeatTelemetry, 'function');
  if (typeof withPostHogHeartbeatTelemetry !== 'function') return;

  const result = { heartbeatStatus: 'completed', stepBatch: { stepCount: 1 } };
  let telemetryArgs;
  const ctx = { waitUntil() {} };
  const env = { POSTHOG_API_KEY: 'not-used-by-the-wrapper-test' };
  const wrapped = withPostHogHeartbeatTelemetry(
    async (receivedController, receivedEnv) => {
      assert.equal(receivedController, controller);
      assert.equal(receivedEnv, env);
      return result;
    },
    args => { telemetryArgs = args; }
  );
  const returned = await wrapped(controller, env, ctx);

  assert.equal(returned, result);
  assert.equal(telemetryArgs.ctx, ctx);
  assert.equal(telemetryArgs.env, env);
  assert.equal(telemetryArgs.controller, controller);
  assert.equal(telemetryArgs.result, result);
  assert.equal(telemetryArgs.error, null);
  assert.equal(Number.isInteger(telemetryArgs.durationMs), true);
});

test('the scheduled-handler wrapper preserves failures and still records a safe failure summary', async () => {
  assert.equal(typeof withPostHogHeartbeatTelemetry, 'function');
  if (typeof withPostHogHeartbeatTelemetry !== 'function') return;

  const failure = new Error('PRIVATE ERROR MESSAGE');
  let telemetryArgs;
  const wrapped = withPostHogHeartbeatTelemetry(
    async () => { throw failure; },
    args => { telemetryArgs = args; }
  );
  await assert.rejects(wrapped(controller, {}, { waitUntil() {} }), error => error === failure);
  assert.equal(telemetryArgs.result, null);
  assert.equal(telemetryArgs.error, failure);
});

test('a telemetry scheduling exception never changes Rusty handler output', async () => {
  assert.equal(typeof withPostHogHeartbeatTelemetry, 'function');
  if (typeof withPostHogHeartbeatTelemetry !== 'function') return;

  const result = { heartbeatStatus: 'completed' };
  const wrapped = withPostHogHeartbeatTelemetry(
    async () => result,
    () => { throw new Error('PRIVATE TELEMETRY ERROR'); }
  );
  assert.equal(await wrapped(controller, {}, { waitUntil() {} }), result);
});

test('maps the 45-minute slot to Profile B and clamps numeric fields', () => {
  assert.equal(typeof buildPostHogHeartbeatEvent, 'function');
  if (typeof buildPostHogHeartbeatEvent !== 'function') return;
  const event = buildPostHogHeartbeatEvent({
    controller: { cron: controller.cron, scheduledTime: Date.parse('2026-12-20T17:45:00.000Z') },
    result: { heartbeatStatus: 'completed', stepBatch: { stepCount: 999 } },
    durationMs: 999_999
  });
  assert.equal(event.properties.profile, 'B');
  assert.equal(event.properties.$insert_id, 'rusty-heartbeat-1797788700000');
  assert.equal(event.properties.step_count, 8);
  assert.equal(event.properties.duration_ms, 300_000);
});

test('never includes an untrusted error message or an unrecognised error code', () => {
  assert.equal(typeof buildPostHogHeartbeatEvent, 'function');
  if (typeof buildPostHogHeartbeatEvent !== 'function') return;
  const event = buildPostHogHeartbeatEvent({
    controller,
    error: Object.assign(new Error('PRIVATE STACK AND PROVIDER DETAIL'), { code: 'PROVIDER_SECRET_123' }),
    durationMs: 2
  });
  assert.equal(event.properties.outcome, 'failed');
  assert.equal(event.properties.error_code, 'RST-UNK-001');
  assert.equal(event.properties.error_category, 'unknown');
  assert.equal(JSON.stringify(event).includes('PRIVATE'), false);
  assert.equal(JSON.stringify(event).includes('PROVIDER_SECRET'), false);
});
