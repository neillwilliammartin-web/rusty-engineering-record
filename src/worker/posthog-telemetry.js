const POSTHOG_CAPTURE_URL = 'https://eu.i.posthog.com/capture/';
const EVENT_NAME = 'rusty_heartbeat_summary';
const DISTINCT_ID = 'rusty-moltbook-agent';

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function safeStatus(value) {
  const status = String(value ?? 'unknown');
  return /^(completed|completed-with-holds|failed|allowance-exhausted|paused|paused-after-error|waiting|preflight-unavailable|in-progress|unknown)$/u.test(status)
    ? status
    : 'unknown';
}

function safeOperationMode(value) {
  return value === 'online' || value === 'offline' ? value : 'unknown';
}

function safeErrorCode(value) {
  const code = String(value ?? '');
  return /^RST-[A-Z0-9-]{1,28}$/u.test(code) ? code : null;
}

function getStepResult(step) {
  return step?.result && typeof step.result === 'object' ? step.result : step;
}

/**
 * Build a deliberately small, content-free operational event.
 * Never include Moltbook text, URLs, prompts, credentials, user IDs or raw errors.
 */
export function buildPostHogHeartbeatEvent({ result, error, scheduledTime } = {}) {
  const steps = Array.isArray(result?.steps) ? result.steps : [];
  const stepResults = steps.map(getStepResult);
  const status = error
    ? 'failed'
    : safeStatus(result?.heartbeatReport?.status ?? result?.heartbeatStatus ?? result?.status);
  const profileA = stepResults.some(step =>
    step?.researchProfileAttempted === 'a' || step?.researchProfileCompleted === 'a');
  const profileB = stepResults.some(step =>
    step?.researchProfileAttempted === 'b' || step?.researchProfileCompleted === 'b');
  const ordinaryCommentsSent = stepResults.reduce((total, step) =>
    total + safeCount(step?.ordinaryCommentsSent), 0);
  const researchCommentsQueued = stepResults.reduce((total, step) =>
    total + safeCount(step?.research?.initialCommentsQueued ?? step?.research?.commentsQueued), 0);
  const researchFirstPassAccepted = stepResults.reduce((total, step) =>
    total + safeCount(step?.research?.initialCommentsFirstPassAccepted ?? step?.research?.firstPassAccepted), 0);
  const notificationRepliesCreated = stepResults.reduce((total, step) =>
    total + safeCount(step?.notificationSync?.replyJobsCreated ?? step?.notifications?.replyJobsCreated), 0);
  const publicWrites = safeCount(result?.stepBatch?.publicWrites ?? result?.publicWrites);
  const timestampMs = Number(scheduledTime);
  const timestamp = Number.isFinite(timestampMs) && timestampMs > 0
    ? new Date(timestampMs).toISOString()
    : new Date().toISOString();

  return {
    api_key: '',
    event: EVENT_NAME,
    distinct_id: DISTINCT_ID,
    timestamp,
    properties: {
      $process_person_profile: false,
      cron: '15,45 * * * *',
      status,
      operation_mode: safeOperationMode(result?.operationMode),
      step_count: safeCount(result?.stepBatch?.stepCount ?? steps.length),
      public_writes: publicWrites,
      ordinary_comments_sent: ordinaryCommentsSent,
      research_comments_queued: researchCommentsQueued,
      research_first_pass_accepted: researchFirstPassAccepted,
      notification_reply_jobs_created: notificationRepliesCreated,
      profile_a_attempted: profileA,
      profile_b_attempted: profileB,
      error_code: safeErrorCode(error?.code ?? result?.errorCode),
      error_category: ['network', 'resource', 'storage', 'runtime', 'unknown'].includes(result?.errorCategory)
        ? result.errorCategory
        : null
    }
  };
}

export function createPostHogHeartbeatReporter({ fetchImpl = fetch } = {}) {
  if (typeof fetchImpl !== 'function') throw new TypeError('fetchImpl must be a function');

  return async function reportHeartbeat({ env, result, error, scheduledTime } = {}) {
    const apiKey = typeof env?.POSTHOG_PROJECT_API_KEY === 'string'
      ? env.POSTHOG_PROJECT_API_KEY.trim()
      : '';
    if (!apiKey) return false;

    const payload = buildPostHogHeartbeatEvent({ result, error, scheduledTime });
    payload.api_key = apiKey;
    try {
      const response = await fetchImpl(POSTHOG_CAPTURE_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return Boolean(response?.ok);
    } catch {
      // Analytics is strictly best-effort. It must never affect Rusty's work.
      return false;
    }
  };
}

/**
 * Wrap a scheduled handler so exactly one best-effort summary is queued
 * per Cron delivery. Cloudflare's waitUntil keeps the outbound request
 * alive without delaying the scheduled handler's result.
 */
export function withPostHogHeartbeatReporting(scheduled, reporter) {
  if (typeof scheduled !== 'function') throw new TypeError('scheduled must be a function');
  if (typeof reporter !== 'function') throw new TypeError('reporter must be a function');

  return function scheduledWithReporting(controller, env, context) {
    const execution = Promise.resolve().then(() => scheduled(controller, env));
    if (typeof context?.waitUntil === 'function') {
      const telemetry = execution.then(
        result => reporter({ env, result, scheduledTime: controller?.scheduledTime }),
        error => reporter({ env, error, scheduledTime: controller?.scheduledTime })
      ).catch(() => false);
      try {
        context.waitUntil(telemetry);
      } catch {
        // A missing/invalid execution context must not break Rusty's heartbeat.
      }
    }
    return execution;
  };
}
