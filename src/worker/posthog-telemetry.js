import { safeErrorSourceCodeFromError, safeErrorSourceFrameFromError } from '../application/error-catalogue.js';

const POSTHOG_CAPTURE_URL = 'https://eu.i.posthog.com/capture/';
const EVENT_NAME = 'rusty_heartbeat_summary';
const DISTINCT_ID = 'rusty-moltbook-agent';
const PRIVATE_PROPERTY = /(content|body|prompt|text|message|title|headline|summary|excerpt|preview|premise|angle|topic|vocabulary|tag|url|actor|author|agent|profile|name|handle|username|display|identity|publicActivity|publicFeed|recentPost|recentComment|token|secret|password|email|user|description|reason|hint|detail|notificationId|postId|commentId|parentCommentId|eventId)/iu;
const SAFE_KEY = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/u;
const SAFE_CODE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/u;
const REPORT_COUNT_KEYS = new Set([
  'workerRuns', 'publicActionsAttempted', 'publicActionsVisible', 'publicActionsConfirmed',
  'commentActionsAttempted', 'commentActionsVisible', 'commentActionsUnconfirmed',
  'commentActionsNotVisible', 'commentActionsNotVerified', 'verificationChallengeFailures',
  'postsVisible', 'postsVerified', 'postsVisibleButUnverified', 'postsConfirmed',
  'commentsConfirmed', 'commentsVerified', 'notificationRepliesConfirmed', 'followsConfirmed',
  'profileChecks', 'profileChecksVerified', 'profileChecksUnavailable', 'notificationsSeen',
  'notificationsReplied', 'notificationsAcknowledged', 'notificationsRetired',
  'notificationRetirementFailures', 'unclassifiedNotificationsHeld', 'unreadNotificationsReported',
  'notificationPagesRead', 'notificationPageContinuations', 'notificationPostsAvailable',
  'notificationPostsSelected', 'notificationPostsChecked', 'notificationPostContinuations',
  'notificationCommentsChecked', 'notificationCommentsMatched', 'notificationDraftAttempts',
  'notificationDraftAccepted', 'notificationDraftFailures', 'initialCommentsDraftFailures', 'initialCommentsFirstPassAccepted',
  'initialCommentsFirstPassFailures', 'initialCommentsRepairedAccepted', 'notificationReplyJobsCreated',
  'notificationPendingWork', 'notificationWarnings', 'notificationDraftCooldownPauses',
  'researchItemsSaved', 'researchWarnings', 'researchProfilesAttempted', 'researchProfilesCompleted',
  'researchProfilesFailed', 'heldItems', 'errors', 'resourceWarnings',
  'initialCommentsFirstPassAcceptancePercent'
]);

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function optionalCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function safeStatus(value) {
  const status = String(value ?? 'unknown');
  if (status === 'complete' || status === 'completed') return 'completed';
  if (['step-ceiling', 'step-limit', 'incomplete', 'safe-work-pending', 'partial'].includes(status)) return 'completed-with-holds';
  if (status === 'workflow-started' || status === 'workflow-already-exists') return 'in-progress';
  return /^(completed-with-holds|failed|allowance-exhausted|paused|paused-after-error|waiting|preflight-unavailable|d1-budget-deferred|in-progress|unknown|available|unavailable|deferred|checked|not-supported)$/u.test(status)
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

function safeCode(value) {
  return typeof value === 'string' && SAFE_CODE.test(value) ? value : null;
}

function safeD1QueryCosts(value) {
  if (!Array.isArray(value)) return null;
  return value.slice(0, 32).map(item => {
    const query = safeCode(item?.queryId);
    const phase = safeCode(item?.phase);
    const workUnit = item?.workUnitKind === 'none' ? 'none' : safeCode(item?.workUnitKind);
    if (!query || !phase || !workUnit) return null;
    return {
      query,
      phase,
      work_unit: workUnit,
      calls: optionalCount(item.calls),
      reserved_rows_read: optionalCount(item.reservedRowsRead),
      reserved_rows_written: optionalCount(item.reservedRowsWritten),
      actual_rows_read: optionalCount(item.actualRowsRead),
      actual_rows_written: optionalCount(item.actualRowsWritten),
      max_actual_rows_read: optionalCount(item.maxActualRowsRead),
      max_actual_rows_written: optionalCount(item.maxActualRowsWritten),
      max_bound_rows_read: optionalCount(item.maxBoundRowsRead),
      max_bound_rows_written: optionalCount(item.maxBoundRowsWritten),
      unknown_metadata_count: optionalCount(item.unknownMetadataCount),
      over_bound_count: optionalCount(item.overBoundCount)
    };
  }).filter(Boolean);
}

function safePublicReadback(value) {
  return ['visible', 'visible-unverified', 'not-visible', 'unavailable'].includes(value) ? value : null;
}

function getStepResult(step) {
  return step?.result && typeof step.result === 'object' ? step.result : step;
}

function sumOptional(values) {
  const present = values.filter(Number.isSafeInteger).filter(value => value >= 0);
  return present.length ? present.reduce((total, value) => total + value, 0) : null;
}

function safeNumericMap(value, allowedKeys = null) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value)
    .filter(([key, item]) => SAFE_KEY.test(key) && (!allowedKeys || allowedKeys.has(key)) &&
      Number.isFinite(item) && item >= 0)
    .slice(0, 80);
  return entries.length ? Object.fromEntries(entries.map(([key, item]) => [key, Number(item)])) : null;
}

/**
 * Keep only small operational scalars. This deliberately drops prose, public
 * content, URLs, actor identities, notification IDs and credentials.
 */
function safeOperationalSnapshot(value, depth = 0) {
  if (depth > 3 || value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    return value.length <= 120 && /^[A-Za-z0-9@._:/-]+$/u.test(value) ? value : null;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 12).map(item => safeOperationalSnapshot(item, depth + 1))
      .filter(item => item !== null);
  }
  if (typeof value !== 'object') return null;
  const entries = Object.entries(value)
    .filter(([key]) => SAFE_KEY.test(key) && !PRIVATE_PROPERTY.test(key) &&
      !/(?:^id$|ID|IDs|Id|Ids|_id|_ids)$/u.test(key))
    .slice(0, 40)
    .map(([key, item]) => [key, safeOperationalSnapshot(item, depth + 1)])
    .filter(([, item]) => item !== null);
  return entries.length ? Object.fromEntries(entries) : null;
}

function safeDiscoverySource(source, index) {
  const value = typeof source === 'string' ? source : source?.source;
  if (typeof value !== 'string') return 'source-' + (index + 1);
  if (/^posts:(new|hot|rising)$/u.test(value)) return value;
  if (value.startsWith('search:')) return 'search-' + (index + 1);
  if (value.startsWith('submolt:')) return 'community-feed-' + (index + 1);
  return safeCode(value) ?? 'source-' + (index + 1);
}

function safeDiscoverySources(research) {
  const diagnostics = research?.discussionSourceDiagnostics;
  const sources = Array.isArray(diagnostics?.sources)
    ? diagnostics.sources
    : Array.isArray(research?.discussionSources) ? research.discussionSources : [];
  return sources.slice(0, 7).map((source, index) => ({
    source: safeDiscoverySource(source, index),
    status: safeStatus(source?.status),
    item_count: optionalCount(source?.itemCount)
  }));
}

function safeStepSummary(step, index) {
  const result = getStepResult(step);
  const research = result?.research && typeof result.research === 'object' ? result.research : null;
  const notification = result?.notificationSync ?? result?.notifications;
  const budget = research?.requestBudgets?.discussionDiscovery;
  return {
    step: optionalCount(result?.step ?? step?.step) ?? index + 1,
    status: safeStatus(step?.heartbeatReport?.status ?? result?.heartbeatReport?.status ??
      result?.heartbeatStatus ?? result?.status),
    action: safeCode(result?.action ?? step?.action),
    job_kind: safeCode(result?.job?.kind ?? result?.jobKind ?? step?.jobKind),
    profile: ['a', 'b'].includes(result?.researchProfileAttempted) ? result.researchProfileAttempted
      : ['a', 'b'].includes(result?.researchProfileCompleted) ? result.researchProfileCompleted : null,
    public_writes: optionalCount(result?.publicWrites),
    ordinary_comments_sent: optionalCount(result?.ordinaryCommentsSent),
    ordinary_comments_attempted: optionalCount(result?.ordinaryCommentsAttempted ?? result?.ordinaryCommentsSent),
    public_action_kind: safeCode(result?.job?.kind ?? result?.jobKind),
    public_action_attempted: optionalCount(result?.publicWrites),
    public_action_visible: ['visible', 'visible-unverified'].includes(result?.publicReadback),
    public_readback_status: safePublicReadback(result?.publicReadback),
    research: research ? {
      discussions_found: optionalCount(research.discussionsFound),
      source_posts: optionalCount(research.discussionSourceDiagnostics?.sourcePostCount),
      eligible_discussions: optionalCount(research.discussionSourceDiagnostics?.eligibleDiscussionCount),
      unavailable_sources: Array.isArray(research.discussionSourceDiagnostics?.sources)
        ? research.discussionSourceDiagnostics.sources.filter(item => item?.status === 'unavailable').length : null,
      threads_checked: optionalCount(research.initialThreadsChecked),
      comments_queued: optionalCount(research.initialCommentsQueued),
      comments_skipped: optionalCount(research.initialCommentsSkipped),
      draft_failures: optionalCount(research.initialCommentsDraftFailures),
      first_pass_accepted: optionalCount(research.initialCommentsFirstPassAccepted),
      first_pass_failures: optionalCount(research.initialCommentsFirstPassFailures),
      repaired_accepted: optionalCount(research.initialCommentsRepairedAccepted),
      discovery_requests_used: optionalCount(budget?.used),
      discovery_requests_limit: optionalCount(budget?.limit),
      discovery_requests_remaining: optionalCount(budget?.remaining),
      optional_research_budget: safeOperationalSnapshot(research.requestBudgets?.optionalResearch),
      fresh_thread_reads_budget: safeOperationalSnapshot(research.requestBudgets?.freshThreadReads),
      sources: safeDiscoverySources(research)
    } : null,
    internal_action_budget: safeOperationalSnapshot(
      result?.resourceBudgetDiagnostics ?? step?.resourceBudgetDiagnostics
    ),
    notification_reply_budget: safeOperationalSnapshot(
      result?.notificationReplyBudgetDiagnostics ?? step?.notificationReplyBudgetDiagnostics
    ),
    shared_comment_reply_budget: safeOperationalSnapshot(
      result?.sharedCommentReplyBudget ?? step?.sharedCommentReplyBudget
    ),
    notifications: notification && typeof notification === 'object' ? {
      available: typeof notification.available === 'boolean' ? notification.available : null,
      reply_jobs_created: optionalCount(notification.replyJobsCreated),
      reply_jobs_resumed: optionalCount(notification.replyJobsResumed),
      draft_attempts: optionalCount(notification.draftAttempts),
      draft_accepted: optionalCount(notification.draftAccepted),
      draft_failures: optionalCount(notification.draftFailures),
      pending_work: optionalCount(notification.pendingWorkCount ?? notification.pendingWork),
      posts_remaining_in_page: typeof notification.postsRemainingInPage === 'boolean'
        ? notification.postsRemainingInPage : null,
      cursor_advanced: typeof notification.notificationPageCursorAdvanced === 'boolean'
        ? notification.notificationPageCursorAdvanced
        : typeof notification.pageCursorAdvanced === 'boolean' ? notification.pageCursorAdvanced : null,
      cursor_has_more: typeof notification.notificationPageCursorHasMore === 'boolean'
        ? notification.notificationPageCursorHasMore
        : typeof notification.pageCursorHasMore === 'boolean' ? notification.pageCursorHasMore : null,
      inbox_read_failed: typeof notification.notificationInboxReadFailed === 'boolean'
        ? notification.notificationInboxReadFailed
        : typeof notification.inboxReadFailed === 'boolean' ? notification.inboxReadFailed : null,
      inbox_deferred_for_budget: typeof notification.notificationInboxReadDeferredForBudget === 'boolean'
        ? notification.notificationInboxReadDeferredForBudget
        : typeof notification.inboxReadDeferredForBudget === 'boolean' ? notification.inboxReadDeferredForBudget : null
    } : null,
    error_code: safeErrorCode(result?.errorCode ?? step?.errorCode)
  };
}

function getLatestReport(result, rawSteps, stepResults) {
  const direct = result?.heartbeatReport;
  if (direct && typeof direct === 'object') return direct;
  for (let index = rawSteps.length - 1; index >= 0; index -= 1) {
    const report = rawSteps[index]?.heartbeatReport ?? stepResults[index]?.heartbeatReport;
    if (report && typeof report === 'object') return report;
  }
  return null;
}

function safeHeartbeatId(result, rawSteps, stepResults) {
  const values = [
    result?.heartbeatId, result?.logicalHeartbeatId,
    ...rawSteps.flatMap(step => [step?.logicalHeartbeatId, step?.heartbeatId]),
    ...stepResults.flatMap(step => [step?.logicalHeartbeatId, step?.heartbeatId])
  ];
  return values.find(value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,160}$/u.test(value)) ?? null;
}

/**
 * Build one bounded, content-free operational event per natural Cron delivery.
 * Never include Moltbook text, URLs, prompts, actor identities, credentials or raw errors.
 */
export function buildPostHogHeartbeatEvent({ result, error, scheduledTime } = {}) {
  const rawSteps = Array.isArray(result?.steps) ? result.steps : [];
  const workflowNotificationSummary = result?.notificationSummary ?? (result?.workflowResult === true ? {
    replyJobsCreated: result?.notificationReplyJobsPersisted ??
      (typeof result?.notificationReplyJobId === 'string' && result.notificationReplyJobId.trim() ? 1 : null),
    draftAttempts: result?.notificationReplyDraftAttempts ?? null,
    draftAccepted: result?.notificationReplyDraftAccepted ?? null,
    pendingWorkCount: result?.replyWorkPendingCount ?? null,
    notificationPageCursorHasMore: typeof result?.notificationPageHasMore === 'boolean'
      ? result.notificationPageHasMore : null,
    notificationPageCursorAdvanced: typeof result?.notificationPageCursorAdvanced === 'boolean'
      ? result.notificationPageCursorAdvanced
      : result?.notificationPageCursorStatus === 'committed' ? true
        : result?.notificationPageCursorStatus === 'held' ? false : null,
    notificationInboxReadFailed: result?.notificationInboxReadStatus === 'unavailable'
      ? true : result?.notificationInboxReadStatus === 'available' ? false : null
  } : null);
  const workflowStep = result?.workflowResult === true ? [{
    step: result?.executedSteps ?? result?.envelope?.stepCount ?? null,
    status: result?.heartbeatStatus ?? result?.status,
    heartbeatReport: result?.heartbeatReport ?? null,
    researchProfileAttempted: result?.workProfile ?? null,
    publicWrites: result?.publicActionEvidence?.attempted === true
      ? Math.max(1, optionalCount(result?.publicActionWrites ?? result?.publicWrites) ?? 0)
      : result?.publicActionWrites ?? result?.publicWrites ?? null,
    ordinaryCommentsAttempted: result?.ordinaryCommentsAttempted ?? null,
    ordinaryCommentsSent: result?.ordinaryCommentsSent ?? null,
    research: result?.researchSummary ?? null,
    notificationSync: workflowNotificationSummary
  }] : [];
  const effectiveSteps = rawSteps.length ? rawSteps : workflowStep;
  const stepResults = effectiveSteps.map(getStepResult);
  const status = error
    ? 'failed'
    : safeStatus(result?.heartbeatReport?.status ?? result?.heartbeatStatus ?? result?.status);
  const hasProfileEvidence = stepResults.some(step =>
    ['a', 'b'].includes(step?.researchProfileAttempted) || ['a', 'b'].includes(step?.researchProfileCompleted));
  const profileA = hasProfileEvidence ? stepResults.some(step =>
    step?.researchProfileAttempted === 'a' || step?.researchProfileCompleted === 'a')
    : result?.workProfile === 'a' ? true : result?.workProfile === 'b' ? false : null;
  const profileB = hasProfileEvidence ? stepResults.some(step =>
    step?.researchProfileAttempted === 'b' || step?.researchProfileCompleted === 'b')
    : result?.workProfile === 'b' ? true : result?.workProfile === 'a' ? false : null;
  const ordinaryCommentsSent = stepResults.length
    ? sumOptional(stepResults.map(step => optionalCount(step?.ordinaryCommentsSent))) : null;
  const ordinaryCommentsAttempted = stepResults.length
    ? sumOptional(stepResults.map(step => optionalCount(step?.ordinaryCommentsAttempted ?? step?.ordinaryCommentsSent))) : null;
  const researchCommentsQueued = stepResults.length ? sumOptional(stepResults.map(step =>
    optionalCount(step?.research?.initialCommentsQueued ?? step?.research?.commentsQueued))) : null;
  const researchFirstPassAccepted = stepResults.length ? sumOptional(stepResults.map(step =>
    optionalCount(step?.research?.initialCommentsFirstPassAccepted ?? step?.research?.firstPassAccepted))) : null;
  const notificationRepliesCreated = stepResults.length ? sumOptional(stepResults.map(step =>
    optionalCount(step?.notificationSync?.replyJobsCreated ?? step?.notifications?.replyJobsCreated)))
    : optionalCount(result?.notificationReplyJobsPersisted ?? result?.notificationReplyJobsCreated ??
      (result?.notificationReplyJobId ? 1 : null));
  const reportedPublicWrites = result?.stepBatch?.publicWrites ?? result?.publicWrites ?? result?.publicActionWrites;
  const publicWrites = result?.publicActionEvidence?.attempted === true
    ? Math.max(1, optionalCount(reportedPublicWrites) ?? 0)
    : optionalCount(reportedPublicWrites);
  const publicSubmissionsAccepted = result?.publicActionEvidence?.attempted === true
    ? result.publicActionEvidence.publicReadbackVisible === true ? 1 : null
    : result?.publicActionEvidence?.attempted === false ? 0 : null;
  const timestampMs = Number(scheduledTime);
  const timestamp = Number.isFinite(timestampMs) && timestampMs > 0
    ? new Date(timestampMs).toISOString()
    : new Date().toISOString();
  const report = getLatestReport(result, rawSteps, stepResults);
  const reportCounts = safeNumericMap(report?.counts, REPORT_COUNT_KEYS);
  const maxKnownCount = (...values) => {
    const known = values.map(optionalCount).filter(value => value !== null);
    return known.length ? Math.max(...known) : null;
  };
  const publicActionEvidence = result?.publicActionEvidence;
  const publicActionsAttempted = maxKnownCount(reportCounts?.publicActionsAttempted, publicWrites);
  const publicActionsVisible = maxKnownCount(
    reportCounts?.publicActionsVisible,
    publicActionEvidence?.publicReadbackVisible === true ? 1 : null
  );
  const publicActionsConfirmed = maxKnownCount(
    reportCounts?.publicActionsConfirmed,
    publicActionEvidence?.publicVerificationStatus === 'verified' ||
      publicActionEvidence?.renderedBadgeEvidence?.verified === true ? 1 : null
  );
  const publicActionsUnverified = maxKnownCount(
    reportCounts?.commentActionsNotVerified,
    publicActionEvidence?.publicVerificationStatus === 'unverified' ? 1 : null
  );
  const latestResearch = [...stepResults].reverse().find(step => step?.research)?.research ??
    (result?.researchSummary && typeof result.researchSummary === 'object' ? result.researchSummary : null);
  const latestNotification = [...stepResults].reverse().find(step =>
    step?.notificationSync || step?.notifications)?.notificationSync ??
    [...stepResults].reverse().find(step => step?.notifications)?.notifications ?? null;
  const workflowBudgetLanes = result?.envelope?.subrequestBudgetSnapshot?.lanes ?? null;
  const discoveryBudget = latestResearch?.requestBudgets?.discussionDiscovery ??
    workflowBudgetLanes?.['research-discovery'];
  const optionalResearchBudget = latestResearch?.requestBudgets?.optionalResearch ??
    workflowBudgetLanes?.['research-optional'];
  const freshThreadReadsBudget = latestResearch?.requestBudgets?.freshThreadReads ??
    workflowBudgetLanes?.['research-thread-reads'];
  const latestRawStep = rawSteps.at(-1);
  const latestStepResult = stepResults.at(-1);
  const notification = latestNotification && typeof latestNotification === 'object' ? latestNotification
    : workflowNotificationSummary && typeof workflowNotificationSummary === 'object' ? workflowNotificationSummary : {};
  const notificationDraftAttempts = optionalCount(reportCounts?.notificationDraftAttempts) ??
    sumOptional(stepResults.map(step => optionalCount(step?.notificationSync?.draftAttempts ?? step?.notifications?.draftAttempts))) ??
    optionalCount(notification.draftAttempts ?? result?.notificationReplyDraftAttempts);
  const notificationDraftAccepted = optionalCount(reportCounts?.notificationDraftAccepted) ??
    sumOptional(stepResults.map(step => optionalCount(step?.notificationSync?.draftAccepted ?? step?.notifications?.draftAccepted))) ??
    optionalCount(notification.draftAccepted ?? result?.notificationReplyDraftAccepted);
  const notificationDraftFailures = optionalCount(reportCounts?.notificationDraftFailures) ??
    sumOptional(stepResults.map(step => optionalCount(step?.notificationSync?.draftFailures ?? step?.notifications?.draftFailures))) ??
    optionalCount(notification.draftFailures ?? result?.notificationReplyDraftFailures);
  const researchInitialCommentDraftFailures = optionalCount(reportCounts?.initialCommentsDraftFailures) ??
    sumOptional(stepResults.map(step => optionalCount(step?.research?.initialCommentsDraftFailures ?? step?.initialCommentsDraftFailures)));
  const researchInitialCommentFirstPassFailures = optionalCount(reportCounts?.initialCommentsFirstPassFailures) ??
    sumOptional(stepResults.map(step => optionalCount(step?.research?.initialCommentsFirstPassFailures ?? step?.initialCommentsFirstPassFailures)));
  const researchInitialCommentRepairedAccepted = optionalCount(reportCounts?.initialCommentsRepairedAccepted) ??
    sumOptional(stepResults.map(step => optionalCount(step?.research?.initialCommentsRepairedAccepted ?? step?.initialCommentsRepairedAccepted)));
  const scheduledPost = report?.counts ? safeOperationalSnapshot({
    models: report.counts.scheduledPostModels,
    qa_failures: report.counts.scheduledPostQaFailures,
    failed_categories: report.counts.scheduledPostFailedCategories,
    editorial_scores: report.counts.scheduledPostEditorialScores
  }) : null;
  const startedAt = Date.parse(report?.startedAt ?? '');
  const finishedAt = Date.parse(report?.finishedAt ?? report?.updatedAt ?? '');
  const durationMs = Number.isFinite(startedAt) && Number.isFinite(finishedAt) && finishedAt >= startedAt
    ? finishedAt - startedAt : null;
  const heartbeatId = safeHeartbeatId(result, rawSteps, stepResults);
  const d1Usage = result?.d1Usage ?? error?.d1UsageSnapshot ?? null;
  const d1UsageStatus = ['complete', 'unknown'].includes(d1Usage?.status)
    ? d1Usage.status : null;
  const statusReportPoolUsage = result?.statusReportPoolUsage ?? null;
  const statusReportPoolStatus = [
    'saved', 'saved-usage-unknown', 'unknown', 'unavailable', 'expired', 'consumed'
  ].includes(result?.statusReportPoolStatus) ? result.statusReportPoolStatus : null;
  const heartbeatReportStatus = [
    'persisted', 'persisted-usage-unknown', 'observability-only', 'unknown'
  ].includes(result?.heartbeatReportStatus) ? result.heartbeatReportStatus : null;
  const reportDurability = ['d1-status-report', 'cloudflare-worker-observability']
    .includes(result?.reportDurability) ? result.reportDurability : null;
  const d1WorkAdmissionStatus = ['held', 'reserved'].includes(result?.d1WorkAdmissionStatus)
    ? result.d1WorkAdmissionStatus : null;
  const observabilityEventTimestampMs = optionalCount(result?.observabilityEventTimestampMs);
  const allErrorCodes = [...new Set([
    safeErrorCode(error?.code), safeErrorCode(result?.errorCode),
    ...rawSteps.map(step => safeErrorCode(step?.errorCode ?? step?.result?.errorCode))
  ].filter(Boolean))].slice(0, 8);

  return {
    api_key: '',
    event: EVENT_NAME,
    distinct_id: DISTINCT_ID,
    timestamp,
    properties: {
      $process_person_profile: false,
      report_version: 2,
      cron: '15,45 * * * *',
      status,
      operation_mode: safeOperationMode(result?.operationMode),
      heartbeat_id: heartbeatId,
      // This is only the Worker-bound Rusty database, not the account-wide D1 allowance.
      d1_usage_scope: d1Usage && typeof d1Usage === 'object' ? 'worker-bound-database' : null,
      d1_usage_status: d1UsageStatus,
      d1_rows_read: optionalCount(d1Usage?.rowsRead),
      d1_rows_written: optionalCount(d1Usage?.rowsWritten),
      d1_query_count: optionalCount(d1Usage?.queryCount),
      d1_unknown_metadata_count: optionalCount(d1Usage?.unknownMetadataCount),
      d1_usage_version: optionalCount(d1Usage?.version),
      d1_query_cost_count: optionalCount(d1Usage?.queryCostCount),
      d1_query_cost_summary_incomplete: d1Usage?.queryCostSummaryIncomplete === true,
      d1_query_costs: safeD1QueryCosts(d1Usage?.queryCosts),
      d1_work_admission_status: d1WorkAdmissionStatus,
      status_only: result?.statusOnly === true,
      heartbeat_report_status: heartbeatReportStatus,
      heartbeat_report_persisted: result?.heartbeatReportPersisted === true,
      report_durability: reportDurability,
      status_report_pool_status: statusReportPoolStatus,
      status_report_pool_poison_status: ['poisoned', 'unknown', 'unavailable']
        .includes(result?.statusReportPoolPoisonStatus) ? result.statusReportPoolPoisonStatus : null,
      status_report_pool_usage_status: ['complete', 'unknown'].includes(statusReportPoolUsage?.status)
        ? statusReportPoolUsage.status : null,
      status_report_pool_rows_read: optionalCount(statusReportPoolUsage?.rowsRead),
      status_report_pool_rows_written: optionalCount(statusReportPoolUsage?.rowsWritten),
      status_report_pool_query_count: optionalCount(statusReportPoolUsage?.queryCount),
      status_report_pool_unknown_metadata_count: optionalCount(statusReportPoolUsage?.unknownMetadataCount),
      status_report_pool_over_bound_count: optionalCount(statusReportPoolUsage?.overBoundCount),
      status_report_pool_query_costs: safeD1QueryCosts(statusReportPoolUsage?.queryCosts),
      scheduled_time_ms: optionalCount(timestampMs),
      observability_event_timestamp_ms: observabilityEventTimestampMs,
      heartbeat_duration_ms: durationMs,
      step_count: optionalCount(result?.stepBatch?.stepCount ?? result?.envelope?.stepCount ?? result?.executedSteps ?? (rawSteps.length ? rawSteps.length : null)),
      public_writes: publicWrites,
      public_writes_attempted: publicWrites,
      public_submission_attempts: publicWrites,
      public_submissions_accepted: publicSubmissionsAccepted,
      ordinary_comments_sent: ordinaryCommentsSent,
      ordinary_comments_attempted: ordinaryCommentsAttempted,
      research_comments_queued: researchCommentsQueued,
      research_first_pass_accepted: researchFirstPassAccepted,
      research_initial_comment_draft_failures: researchInitialCommentDraftFailures,
      research_initial_comment_first_pass_failures: researchInitialCommentFirstPassFailures,
      research_initial_comment_repaired_accepted: researchInitialCommentRepairedAccepted,
      notification_reply_jobs_created: notificationRepliesCreated,
      profile_a_attempted: profileA,
      profile_b_attempted: profileB,
      research_discovery_requests_used: optionalCount(discoveryBudget?.used),
      research_discovery_requests_limit: optionalCount(discoveryBudget?.limit),
      research_discovery_requests_remaining: optionalCount(discoveryBudget?.remaining),
      research_optional_requests_used: optionalCount(optionalResearchBudget?.used),
      research_optional_requests_limit: optionalCount(optionalResearchBudget?.limit),
      research_optional_requests_remaining: optionalCount(optionalResearchBudget?.remaining),
      research_fresh_thread_reads_used: optionalCount(freshThreadReadsBudget?.used),
      research_fresh_thread_reads_limit: optionalCount(freshThreadReadsBudget?.limit),
      research_fresh_thread_reads_remaining: optionalCount(freshThreadReadsBudget?.remaining),
      research_request_budget_snapshot: safeOperationalSnapshot(result?.envelope?.subrequestBudgetSnapshot),
      research_discovery_sources: latestResearch ? safeDiscoverySources(latestResearch) : null,
      internal_action_budget: safeOperationalSnapshot(
        latestStepResult?.resourceBudgetDiagnostics ?? latestRawStep?.resourceBudgetDiagnostics
      ),
      notification_reply_budget: safeOperationalSnapshot(
        latestStepResult?.notificationReplyBudgetDiagnostics ?? latestRawStep?.notificationReplyBudgetDiagnostics
      ),
      shared_comment_reply_budget: safeOperationalSnapshot(
        latestStepResult?.sharedCommentReplyBudget ?? latestRawStep?.sharedCommentReplyBudget
      ),
      notification_draft_attempts: notificationDraftAttempts,
      notification_draft_accepted: notificationDraftAccepted,
      notification_draft_failures: notificationDraftFailures,
      notification_pending_work: optionalCount(notification.pendingWorkCount ?? notification.pendingWork ?? result?.replyWorkPendingCount),
      notification_cursor_advanced: typeof notification.notificationPageCursorAdvanced === 'boolean'
        ? notification.notificationPageCursorAdvanced
        : typeof notification.pageCursorAdvanced === 'boolean' ? notification.pageCursorAdvanced : null,
      notification_cursor_has_more: typeof notification.notificationPageCursorHasMore === 'boolean'
        ? notification.notificationPageCursorHasMore
        : typeof notification.pageCursorHasMore === 'boolean' ? notification.pageCursorHasMore
          : typeof result?.notificationPageHasMore === 'boolean' ? result.notificationPageHasMore : null,
      notification_inbox_read_failed: typeof notification.notificationInboxReadFailed === 'boolean'
        ? notification.notificationInboxReadFailed
        : typeof notification.inboxReadFailed === 'boolean' ? notification.inboxReadFailed : null,
      notification_inbox_deferred_for_budget: typeof notification.notificationInboxReadDeferredForBudget === 'boolean'
        ? notification.notificationInboxReadDeferredForBudget
        : typeof notification.inboxReadDeferredForBudget === 'boolean' ? notification.inboxReadDeferredForBudget : null,
      public_actions_attempted: publicActionsAttempted,
      public_actions_visible: publicActionsVisible,
      public_actions_confirmed: publicActionsConfirmed,
      public_actions_unverified: publicActionsUnverified,
      verification_challenge_failures: optionalCount(reportCounts?.verificationChallengeFailures),
      profile_checks_verified: optionalCount(reportCounts?.profileChecksVerified),
      report_counts: reportCounts,
      step_summaries: effectiveSteps.slice(0, 8).map(safeStepSummary),
      scheduled_post: scheduledPost,
      daily_activity: safeOperationalSnapshot(report?.dailyActivity),
      resource_usage: safeOperationalSnapshot(report?.resourceUsage),
      profile_check: safeOperationalSnapshot(report?.profileCheck),
      error_codes: allErrorCodes,
      error_code: safeErrorCode(error?.code ?? result?.errorCode ?? rawSteps.at(-1)?.errorCode),
      source_error_code: safeErrorSourceCodeFromError(error),
      source_error_frame: safeErrorSourceFrameFromError(error),
      error_category: ['network', 'resource', 'storage', 'runtime', 'unknown'].includes(
        result?.errorCategory ?? rawSteps.at(-1)?.errorCategory
      ) ? (result?.errorCategory ?? rawSteps.at(-1)?.errorCategory) : null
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
        result => (result?.workflowInstanceId || result?.action === 'workflow-started' || result?.action === 'workflow-already-exists')
        ? false
        : reporter({ env, result, scheduledTime: controller?.scheduledTime }),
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
