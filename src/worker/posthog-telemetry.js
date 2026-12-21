const POSTHOG_CAPTURE_URL = 'https://eu.i.posthog.com/capture/';
const EVENT_NAME = 'rusty_heartbeat_summary';
const DISTINCT_ID = 'rusty-moltbook-agent';

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function sumKnown(items, select) {
  let found = false;
  let total = 0;
  for (const item of items) {
    const value = safeCount(select(item));
    if (value === null) continue;
    found = true;
    total += value;
  }
  return found ? total : null;
}

function safeBoolean(value) {
  return typeof value === 'boolean' ? value : null;
}

function safeStatus(value) {
  const status = String(value ?? 'unknown');
  return /^(completed|completed-with-holds|failed|allowance-exhausted|paused|paused-after-error|waiting|preflight-unavailable|in-progress|unknown)$/u.test(status)
    ? status : 'unknown';
}

function safeProfileStatus(value) {
  const status = String(value ?? 'unknown');
  return /^(completed|completed-with-warnings|failed|deferred|unavailable|not-run|unknown)$/u.test(status)
    ? status : 'unknown';
}

function safeOperationMode(value) {
  return value === 'online' || value === 'offline' ? value : 'unknown';
}

function safeErrorCode(value) {
  const code = String(value ?? '');
  return /^RST-[A-Z0-9-]{1,28}$/u.test(code) ? code : null;
}

function safeHeartbeatId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,160}$/u.test(value) ? value : null;
}

function safeIso(value) {
  const ms = value instanceof Date ? value.getTime()
    : typeof value === 'number' ? value
      : typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null;
}

function getStepResult(step) {
  return step?.result && typeof step.result === 'object' ? step.result : step;
}

function getSteps(result) {
  if (Array.isArray(result?.stepBatch?.stepSummaries)) return result.stepBatch.stepSummaries;
  return Array.isArray(result?.steps) ? result.steps.map(getStepResult) : [];
}

function lastKnown(steps, select) {
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    const value = select(steps[index]);
    if (value !== null && value !== undefined) return value;
  }
  return null;
}

function sumField(steps, select) {
  return sumKnown(steps, select);
}

function researchOf(step) {
  return step?.research && typeof step.research === 'object' ? step.research : null;
}

function notificationsOf(step) {
  const value = step?.notifications ?? step?.notificationSync;
  return value && typeof value === 'object' ? value : null;
}

function feedCount(research, status) {
  const scans = research?.feedScans;
  if (scans && typeof scans === 'object' && !Array.isArray(scans)) {
    return safeCount(scans[status]);
  }
  if (!Array.isArray(scans)) return null;
  if (status === 'attempted') return scans.length;
  return scans.filter(scan => scan?.status === status).length;
}

function sources(research) {
  if (Array.isArray(research?.discussionSources)) return research.discussionSources;
  if (Array.isArray(research?.discussionSourceDiagnostics?.sources)) return research.discussionSourceDiagnostics.sources;
  return null;
}

function sourceCount(research, status = null) {
  const list = sources(research);
  if (!list) return null;
  return status ? list.filter(item => item?.status === status).length : list.length;
}

function researchCount(research, summaryKey, rawKey = null) {
  return safeCount(research?.[summaryKey] ?? (rawKey ? research?.[rawKey] : undefined));
}

function notificationCount(notification, summaryKey, rawKey = null) {
  return safeCount(notification?.[summaryKey] ?? (rawKey ? notification?.[rawKey] : undefined));
}

function profileStep(steps, profile) {
  return steps.find(step => step?.researchProfile === profile ||
    step?.researchProfileAttempted === profile ||
    step?.researchProfileCompleted === profile) ?? null;
}

function profileStatus(steps, profile, sourceAvailable) {
  const step = profileStep(steps, profile);
  if (!step) return sourceAvailable ? 'not-run' : 'unknown';
  return safeProfileStatus(step.researchProfileStatus ??
    (step.researchProfileCompleted === profile ? 'completed' : undefined));
}

function budgetValue(value, key, fallbackKey = null, prefer = 'actionBudget') {
  if (!value || typeof value !== 'object') return null;
  const snapshot = value[prefer] && typeof value[prefer] === 'object'
    ? value[prefer]
    : value.sharedBudget && typeof value.sharedBudget === 'object'
      ? value.sharedBudget : value;
  return safeCount(snapshot[key] ?? (fallbackKey ? snapshot[fallbackKey] : undefined));
}

function socialPulseOf(step) {
  if (step?.socialPulse && typeof step.socialPulse === 'object') return step.socialPulse;
  const pulse = step?.heartbeatReport?.socialPulse;
  if (!pulse || typeof pulse !== 'object') return null;
  return {
    interactions: Array.isArray(pulse.events) ? pulse.events.length : null,
    repeatActors: Array.isArray(pulse.repeatActorsThisHeartbeat) ? pulse.repeatActorsThisHeartbeat.length : null,
    newFollowers: Array.isArray(pulse.newFollowers) ? pulse.newFollowers.length : null,
    pendingCount: pulse.pendingCount
  };
}

/**
 * One bounded, content-free event per natural Cron delivery. Missing source
 * values stay null; they are never silently converted into zero. No text,
 * URLs, prompts, credentials, actor IDs, comment IDs or raw errors are sent.
 */
export function buildPostHogHeartbeatEvent({ result, error, scheduledTime } = {}) {
  const steps = getSteps(result);
  const sourceAvailable = Array.isArray(result?.stepBatch?.stepSummaries) || Array.isArray(result?.steps);
  const status = error ? 'failed' : safeStatus(
    result?.heartbeatReport?.status ?? result?.heartbeatStatus ?? result?.status
  );
  const profileA = sourceAvailable ? Boolean(profileStep(steps, 'a')) : null;
  const profileB = sourceAvailable ? Boolean(profileStep(steps, 'b')) : null;
  const timestamp = safeIso(result?.stepBatch?.scheduledTime ?? scheduledTime) ?? new Date().toISOString();
  const heartbeatId = safeHeartbeatId(result?.stepBatch?.heartbeatId ??
    result?.logicalHeartbeatId ?? steps.find(step => safeHeartbeatId(step?.logicalHeartbeatId))?.logicalHeartbeatId);
  const notificationBudget = lastKnown(steps, step => step?.notificationReplyBudget ?? null);
  const internalBudget = lastKnown(steps, step => step?.internalActionBudget ?? null);
  const sharedBudget = lastKnown(steps, step => step?.sharedCommentReplyBudget ?? null);
  const socialPulse = lastKnown(steps, socialPulseOf);
  const scheduledPost = lastKnown(steps, step => step?.scheduledPost ?? null);
  const stepDurationValues = steps.map(step => safeCount(step?.durationMs)).filter(value => value !== null);
  const stepDurationTotal = stepDurationValues.length
    ? stepDurationValues.reduce((total, value) => total + value, 0) : null;
  const stepDurationMax = stepDurationValues.length ? Math.max(...stepDurationValues) : null;
  const qaFailures = scheduledPost?.qaFailures && typeof scheduledPost.qaFailures === 'object'
    ? Object.values(scheduledPost.qaFailures).reduce((total, value) => total + (safeCount(value) ?? 0), 0)
    : null;

  return {
    api_key: '',
    event: EVENT_NAME,
    distinct_id: DISTINCT_ID,
    timestamp,
    properties: {
      $process_person_profile: false,
      cron: '15,45 * * * *',
      heartbeat_id: heartbeatId,
      scheduled_time: timestamp,
      status,
      operation_mode: safeOperationMode(result?.operationMode),
      batch_finished: safeBoolean(result?.stepBatch?.finished),
      step_count: safeCount(result?.stepBatch?.stepCount) ??
        (Array.isArray(result?.steps) ? result.steps.length : null),
      public_writes: safeCount(result?.stepBatch?.publicWrites ?? result?.publicWrites),
      preflight_wall_ms: safeCount(result?.stepBatch?.preflightDurationMs),
      runtime_init_wall_ms: safeCount(result?.stepBatch?.runtimeInitDurationMs),
      step_batch_wall_ms: safeCount(result?.stepBatch?.stepBatchDurationMs),
      runtime_and_steps_wall_ms: safeCount(result?.stepBatch?.durationMs),
      step_wall_ms_total: safeCount(result?.stepBatch?.stepDurationMsTotal) ?? stepDurationTotal,
      step_wall_ms_max: safeCount(result?.stepBatch?.stepDurationMsMax) ?? stepDurationMax,
      profile_a_wall_ms: safeCount(profileStep(steps, 'a')?.durationMs),
      profile_b_wall_ms: safeCount(profileStep(steps, 'b')?.durationMs),
      ordinary_comments_sent: sumField(steps, step => step?.ordinaryCommentsSent),
      profile_a_attempted: profileA,
      profile_b_attempted: profileB,
      profile_a_status: profileStatus(steps, 'a', sourceAvailable),
      profile_b_status: profileStatus(steps, 'b', sourceAvailable),
      profile_a_feed_scans_attempted: feedCount(researchOf(profileStep(steps, 'a') ?? {}), 'attempted'),
      profile_a_discussion_sources_checked: sourceCount(researchOf(profileStep(steps, 'a') ?? {})),
      profile_b_feed_scans_attempted: feedCount(researchOf(profileStep(steps, 'b') ?? {}), 'attempted'),
      profile_b_discussion_sources_checked: sourceCount(researchOf(profileStep(steps, 'b') ?? {})),
      research_discussions_found: sumField(steps, step => researchCount(researchOf(step), 'discussionsFound')),
      research_threads_checked: sumField(steps, step => researchCount(researchOf(step), 'threadsChecked', 'initialThreadsChecked')),
      research_comments_queued: sumField(steps, step => researchCount(researchOf(step), 'commentsQueued', 'initialCommentsQueued')),
      research_comments_skipped: sumField(steps, step => researchCount(researchOf(step), 'commentsSkipped', 'initialCommentsSkipped')),
      research_draft_failures: sumField(steps, step => researchCount(researchOf(step), 'draftFailures', 'initialCommentsDraftFailures')),
      research_first_pass_accepted: sumField(steps, step => researchCount(researchOf(step), 'firstPassAccepted', 'initialCommentsFirstPassAccepted')),
      research_first_pass_failed: sumField(steps, step => researchCount(researchOf(step), 'firstPassFailures', 'initialCommentsFirstPassFailures')),
      research_repaired_accepted: sumField(steps, step => researchCount(researchOf(step), 'repairedAccepted', 'initialCommentsRepairedAccepted')),
      research_feed_scans_attempted: sumField(steps, step => feedCount(researchOf(step), 'attempted')),
      research_feed_scans_checked: sumField(steps, step => feedCount(researchOf(step), 'checked')),
      research_feed_scans_deferred: sumField(steps, step => feedCount(researchOf(step), 'deferred')),
      research_sources_checked: sumField(steps, step => sourceCount(researchOf(step))),
      research_sources_unavailable: sumField(steps, step => sourceCount(researchOf(step), 'unavailable')),
      notification_reply_jobs_created: sumField(steps, step => notificationCount(notificationsOf(step), 'replyJobsCreated')),
      notification_reply_jobs_resumed: sumField(steps, step => notificationCount(notificationsOf(step), 'replyJobsResumed')),
      notification_reply_draft_attempts: sumField(steps, step => notificationCount(notificationsOf(step), 'draftAttempts')),
      notification_reply_draft_accepted: sumField(steps, step => notificationCount(notificationsOf(step), 'draftAccepted')),
      notification_reply_draft_failures: sumField(steps, step => notificationCount(notificationsOf(step), 'draftFailures')),
      notification_pending_work: sumField(steps, step => notificationCount(notificationsOf(step), 'pendingWork', 'pendingWorkCount')),
      notification_cursor_persisted: lastKnown(steps, step => safeBoolean(notificationsOf(step)?.pageCursorPersisted ?? notificationsOf(step)?.notificationPageCursorPersisted)),
      notification_cursor_advanced: lastKnown(steps, step => safeBoolean(notificationsOf(step)?.pageCursorAdvanced ?? notificationsOf(step)?.notificationPageCursorAdvanced)),
      notification_has_more_pages: lastKnown(steps, step => safeBoolean(notificationsOf(step)?.pageCursorHasMore ?? notificationsOf(step)?.notificationPageCursorHasMore)),
      notification_inbox_read_failed: lastKnown(steps, step => safeBoolean(notificationsOf(step)?.inboxReadFailed ?? notificationsOf(step)?.notificationInboxReadFailed)),
      social_pulse_interactions: safeCount(socialPulse?.interactions),
      social_pulse_repeat_actors: safeCount(socialPulse?.repeatActors),
      social_pulse_new_followers: safeCount(socialPulse?.newFollowers),
      social_pulse_pending: safeCount(socialPulse?.pendingCount),
      internal_action_budget_used: budgetValue(internalBudget, 'used'),
      internal_action_budget_limit: budgetValue(internalBudget, 'dailyLimit'),
      internal_action_budget_remaining: budgetValue(internalBudget, 'remaining'),
      notification_reply_budget_used: budgetValue(notificationBudget, 'used'),
      notification_reply_budget_limit: budgetValue(notificationBudget, 'dailyLimit'),
      notification_reply_budget_remaining: budgetValue(notificationBudget, 'remaining'),
      shared_comment_reply_budget_used: budgetValue(sharedBudget, 'used', 'committed', 'sharedBudget'),
      shared_comment_reply_budget_limit: budgetValue(sharedBudget, 'dailyLimit', null, 'sharedBudget'),
      shared_comment_reply_budget_remaining: budgetValue(sharedBudget, 'remaining', null, 'sharedBudget'),
      scheduled_post_editorial_score: Number.isFinite(scheduledPost?.editorialTotal) ? Number(scheduledPost.editorialTotal) : null,
      scheduled_post_editorial_passed: safeBoolean(scheduledPost?.editorialPassed),
      scheduled_post_qa_failure_count: qaFailures,
      error_code: safeErrorCode(error?.code ?? result?.errorCode),
      error_category: ['network', 'resource', 'storage', 'runtime', 'unknown'].includes(result?.errorCategory)
        ? result.errorCategory : null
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
