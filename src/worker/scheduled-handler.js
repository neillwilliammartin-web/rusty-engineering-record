import { getD1DailyResource } from '../persistence/d1-resource-errors.js';
import { ERROR_CODE_CATALOGUE, safeErrorSourceCodeFromError } from '../application/heartbeat-reporting.js';

export const OFFICIAL_CRON = '15,45 * * * *';

const DEFAULT_MAX_STEPS_PER_CRON = 2;
const DEFAULT_PUBLIC_WRITE_GAP_MS = 21_000;

function safeErrorName(error) {
  const value = String(error?.name ?? 'Error');
  return /^[A-Za-z][A-Za-z0-9_$]{0,79}$/u.test(value) ? value : 'Error';
}


function d1DailyResourceLimitResult(scheduledTime, resourceType) {
  const current = new Date(scheduledTime);
  const resetAt = new Date(Date.UTC(
    current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 1, 0, 0, 0, 0
  )).toISOString();
  const rowWrite = resourceType === 'write';
  const resource = rowWrite
    ? 'Cloudflare D1 daily row-write allowance'
    : 'Cloudflare D1 daily row-read allowance';
  return {
    ran: false,
    action: 'stay-off',
    operationMode: 'offline',
    heartbeatStatus: 'allowance-exhausted',
    publicWrites: 0,
    reason: rowWrite
      ? 'Cloudflare D1 daily row-write allowance exhausted'
      : 'Cloudflare D1 daily row-read allowance exhausted',
    errorCode: rowWrite ? 'RST-RES-004' : 'RST-RES-001',
    errorDescription: rowWrite
      ? "Rusty has used all of today's free database saves. He will come back after midnight."
      : "Rusty has used all of today's free database reads. He will come back after midnight.",
    errorCategory: 'resource',
    severity: 'warning',
    retryable: false,
    offUntil: resetAt,
    resourceLock: { resource, resetAt }
  };
}

export function classifyScheduledError(error, stage) {
  const name = safeErrorName(error);
  const sourceCode = safeErrorSourceCodeFromError(error);
  const message = String(error?.message ?? error ?? '').slice(0, 300);
  const d1ResourceType = getD1DailyResource(error);
  if (d1ResourceType) {
    const rowWrite = d1ResourceType === 'write';
    return {
      errorCode: rowWrite ? 'RST-RES-004' : 'RST-RES-001',
      errorDescription: rowWrite
        ? "Rusty has used all of today's free database saves. He will come back after midnight."
        : "Rusty has used all of today's free database reads. He will come back after midnight.",
      errorCategory: 'resource',
      severity: 'warning',
      retryable: false
    };
  }
  if (sourceCode === 'ETIMEDOUT' || /connection timed out/iu.test(message)) {
    return {
      errorCode: 'RST-NET-003',
      errorDescription: 'Moltbook took too long to answer Rusty.',
      errorCategory: 'network',
      severity: 'warning',
      retryable: true
    };
  }
  if (sourceCode === 'ECONNRESET') {
    return {
      errorCode: 'RST-NET-005',
      errorDescription: 'Moltbook stopped answering before Rusty was finished.',
      errorCategory: 'network',
      severity: 'warning',
      retryable: true
    };
  }
  if (sourceCode === 'EAI_AGAIN') {
    return {
      errorCode: 'RST-NET-006',
      errorDescription: 'Rusty could not find Moltbook when he tried to connect.',
      errorCategory: 'network',
      severity: 'warning',
      retryable: true
    };
  }
  if (sourceCode === 'HTTP_ERROR') {
    return {
      errorCode: 'RST-NET-002',
      errorDescription: 'Moltbook sent back an error when Rusty asked for a page.',
      errorCategory: 'network',
      severity: 'warning',
      retryable: true
    };
  }
  if (sourceCode === 'CONNECTION_FAILED' || /fetch failed|network error/iu.test(message)) {
    return {
      errorCode: 'RST-NET-001',
      errorDescription: 'Rusty could not connect to Moltbook.',
      errorCategory: 'network',
      severity: 'warning',
      retryable: true
    };
  }
  if (sourceCode === '1102' || /CPU time limit exceeded/iu.test(message)) {
    return {
      errorCode: 'RST-RES-003',
      errorDescription: 'Rusty used all the computer time allowed for this work step.',
      errorCategory: 'resource',
      severity: 'warning',
      retryable: false
    };
  }
  if (sourceCode === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED') {
    return {
      errorCode: 'RST-RES-002',
      errorDescription: 'Rusty used all the website requests allowed for this work step.',
      errorCategory: 'resource',
      severity: 'warning',
      retryable: false
    };
  }
  if (/invalid job state transition/iu.test(message)) {
    return {
      errorCode: 'RST-RUN-003',
      errorDescription: 'Rusty tried to move a job into a step that was not allowed.',
      errorCategory: 'runtime',
      severity: 'error',
      retryable: false
    };
  }
  if (/D1|database|SQL|storage|record-save/iu.test(`${name} ${message}`)) {
    return {
      errorCode: 'RST-DB-001',
      errorDescription: 'Rusty could not read or save his saved work.',
      errorCategory: 'storage',
      severity: 'error',
      retryable: false
    };
  }
  if (typeof sourceCode === 'string' && sourceCode.startsWith('RST-')) {
    const known = Object.values(ERROR_CODE_CATALOGUE).find(entry => entry.errorCode === sourceCode);
    if (known) {
      return {
        errorCode: known.errorCode,
        errorDescription: known.errorDescription,
        errorCategory: known.errorCategory,
        severity: known.severity ?? 'error',
        retryable: known.retryable ?? false
      };
    }
  }
  if (stage === 'preflight') {
    return {
      errorCode: 'RST-RUN-005',
      errorDescription: 'Rusty could not check whether it was safe to start this work.',
      errorCategory: 'runtime',
      severity: 'warning',
      retryable: true
    };
  }
  return {
    errorCode: 'RST-UNK-001',
    errorDescription: 'Something went wrong, but the cause is not known yet.',
    errorCategory: 'unknown',
    severity: 'error',
    retryable: false
  };
}

function recordScheduledError(logger, error, stage, context = {}) {
  const classified = classifyScheduledError(error, stage);
  const nextStep = ['RST-RES-001', 'RST-RES-004'].includes(classified.errorCode)
    ? 'Rusty will wait until the daily allowance resets.'
    : classified.errorCategory === 'resource'
      ? 'Rusty will try again at his next heartbeat.'
    : classified.errorCategory === 'storage'
      ? 'Rusty will try again when his saved work can be read or saved.'
      : classified.errorCategory === 'unknown'
        ? 'The cause needs checking before Rusty tries this work again.'
        : stage === 'preflight'
          ? 'Rusty will continue only through the normal safety checks.'
          : 'Rusty will stop this step and try again at the next safe heartbeat.';
  const details = {
    ...classified,
    affectedTask: context.task ?? stage,
    nextStep,
    resolutionStatus: 'open'
  };
  const write = typeof logger?.error === 'function' ? logger.error : logger?.info;
  if (typeof write === 'function') {
    write.call(logger, {
      event: 'rusty-error-detected',
      ...details,
      stage,
      sourceErrorName: safeErrorName(error),
      ...(safeErrorSourceCodeFromError(error)
        ? { sourceErrorCode: safeErrorSourceCodeFromError(error) } : {}),
      ...context
    });
  }
  return details;
}

function failedWakeResult(details, reason) {
  return {
    ran: false,
    action: 'stop-current-wake',
    operationMode: 'online',
    heartbeatStatus: 'failed',
    status: 'failed',
    reason,
    publicWrites: 0,
    ...details
  };
}

function validateController(controller) {
  if (!controller || typeof controller !== 'object') {
    throw new TypeError('scheduled controller is required');
  }
  if (controller.cron !== OFFICIAL_CRON) {
    throw new Error(`unexpected Cron expression: ${String(controller.cron)}`);
  }
  if (!Number.isSafeInteger(controller.scheduledTime) || controller.scheduledTime <= 0) {
    throw new TypeError('scheduledTime must be a positive safe integer');
  }
  return controller.scheduledTime;
}

function defaultSleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function mayHaveWrittenPublicly(result) {
  return Number(result?.publicWrites ?? 0) > 0 ||
    Boolean(result?.conservativeWriteGapStartedAt);
}

function safeCountMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => /^[a-z0-9-]{1,80}$/u.test(key))
    .slice(0, 12)
    .map(([key, count]) => [key, Math.max(0, Math.floor(Number(count) || 0))]));
}

function safeBudgetSnapshot(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const allowedStatuses = new Set(['available', 'warning', 'exhausted', 'temporarily-held', 'unknown']);
  const result = {};
  if (allowedStatuses.has(value.status)) result.status = value.status;
  const reason = safeStepReasonCode(value.reason);
  if (reason) result.reason = reason;
  const nullableCounts = [
    'sharedLedgerUsed', 'sharedLedgerPending', 'sharedLedgerUncertain',
    'joinedDiscussionUsed', 'joinedDiscussionPending', 'joinedDiscussionUncertain'
  ];
  const numericFields = [
    'used', 'pending', 'uncertain', 'committed', 'sharedLedgerCommitted',
    'joinedDiscussionCommitted', ...nullableCounts, 'dailyLimit', 'workingLimit', 'remaining'
  ];
  for (const key of numericFields) {
    if (value[key] === null && (['dailyLimit', 'workingLimit', 'remaining'].includes(key) || nullableCounts.includes(key))) {
      result[key] = null;
    } else if (Number.isFinite(value[key]) && value[key] >= 0) {
      result[key] = Number(value[key]);
    }
  }
  if (typeof value.dayUtc === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value.dayUtc)) {
    result.dayUtc = value.dayUtc;
  }
  return Object.keys(result).length ? result : null;
}

function safeResourceBudgetDiagnostics(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      value.scope !== 'rusty-internal-daily-action-budget') return null;
  const allowedBuckets = new Set(['ordinaryComments', 'notificationReplies', 'joinedDiscussionComments', 'commentReplyAttempts']);
  const allowedKinds = new Set(['ordinary-comment', 'notification-reply', 'thread-participation']);
  const limitingBuckets = Array.isArray(value.limitingBuckets)
    ? [...new Set(value.limitingBuckets.filter(bucket => allowedBuckets.has(bucket)))].slice(0, 2)
    : [];
  const result = {
    scope: value.scope,
    resourceClass: 'application-policy',
    actionKind: allowedKinds.has(value.actionKind) ? value.actionKind : 'unknown',
    reservationBucket: allowedBuckets.has(value.reservationBucket) ? value.reservationBucket : 'unknown',
    parentBucket: allowedBuckets.has(value.parentBucket) ? value.parentBucket : null,
    reservationReason: safeStepReasonCode(value.reservationReason) ?? 'unknown',
    limitingBuckets,
    attributionStatus: value.attributionStatus === 'identified' && limitingBuckets.length
      ? 'identified' : 'unconfirmed',
    actionBudget: safeBudgetSnapshot(value.actionBudget),
    sharedBudget: safeBudgetSnapshot(value.sharedBudget)
  };
  if (typeof value.resetAt === 'string' && Number.isFinite(Date.parse(value.resetAt))) {
    result.resetAt = new Date(Date.parse(value.resetAt)).toISOString();
  }
  return result;
}

function safeResearchRequestBudget(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const allowedNames = new Set(['research-optional', 'research-discovery', 'research-thread-reads']);
  if (!Number.isSafeInteger(value.limit) || value.limit < 0 ||
      !Number.isSafeInteger(value.used) || value.used < 0 ||
      !Number.isSafeInteger(value.remaining) || value.remaining < 0) return null;
  return {
    name: allowedNames.has(value.name) ? value.name : 'unknown',
    limit: value.limit, used: value.used, remaining: value.remaining
  };
}

function summariseFeedScans(value) {
  if (!Array.isArray(value)) return null;
  return {
    attempted: value.length,
    checked: value.filter(scan => scan?.status === 'checked').length,
    unavailable: value.filter(scan => scan?.status === 'unavailable').length,
    deferred: value.filter(scan => scan?.status === 'deferred').length,
    feeds: value.slice(0, 20).map(scan => ({
      feedId: typeof scan?.feedId === 'string' && /^[a-z0-9_-]{1,64}$/iu.test(scan.feedId) ? scan.feedId : 'unknown',
      lane: ['rusty_self', 'owner_factory', 'owner_stocks_shares', 'owner_other'].includes(scan?.lane) ? scan.lane : 'unknown',
      status: ['checked', 'unavailable', 'deferred'].includes(scan?.status) ? scan.status : 'unknown',
      errorCode: safeStepReasonCode(scan?.errorCode)
    }))
  };}

function safeScoreMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([key, score]) => /^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/u.test(key) && Number.isFinite(score))
    .slice(0, 8)
    .map(([key, score]) => [key, Number(score)]));
}

function safeSubrequestBudgetSnapshot(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const number = candidate => Number.isSafeInteger(candidate) && candidate >= 0 ? candidate : null;
  return {
    name: safeStepReasonCode(value.name) ?? 'unknown',
    limit: number(value.limit),
    used: number(value.used),
    remaining: number(value.remaining)
  };
}

function safeDiscussionSourceDetails(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 8).map(source => ({
    source: typeof source?.source === 'string' ? source.source.slice(0, 100) : 'unknown',
    status: ['available', 'unavailable', 'deferred'].includes(source?.status) ? source.status : 'unknown',
    itemCount: Number.isSafeInteger(source?.itemCount) && source.itemCount >= 0 ? source.itemCount : 0,
    ...(safeStepReasonCode(source?.errorCode) ? { errorCode: safeStepReasonCode(source.errorCode) } : {}),
    ...(safeStepReasonCode(source?.reason) ? { reason: safeStepReasonCode(source.reason) } : {}),
    ...(source?.fallbackUsed === true ? {
      fallbackUsed: true,
      fallbackErrorCode: safeStepReasonCode(source.fallbackErrorCode) ?? 'transient-read-failed'
    } : {})
  }));
}

function safeFeedScanDetails(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 10).map(scan => ({
    feedId: safeStepReasonCode(scan?.feedId ?? scan?.id) ?? 'unknown',
    status: ['checked', 'unavailable', 'deferred'].includes(scan?.status) ? scan.status : 'unknown',
    itemCount: Number.isSafeInteger(scan?.itemCount ?? scan?.itemsFound) &&
      (scan.itemCount ?? scan.itemsFound) >= 0 ? (scan.itemCount ?? scan.itemsFound) : 0,
    ...(safeStepReasonCode(scan?.errorCode) ? { errorCode: safeStepReasonCode(scan.errorCode) } : {}),
    ...(safeStepReasonCode(scan?.reason) ? { reason: safeStepReasonCode(scan.reason) } : {})
  }));
}

function summariseFeedScans(value) {
  if (!Array.isArray(value)) return null;
  return {
    attempted: value.length,
    checked: value.filter(scan => scan?.status === 'checked').length,
    unavailable: value.filter(scan => scan?.status === 'unavailable').length,
    deferred: value.filter(scan => scan?.status === 'deferred').length
  };
}

function safeScoreMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([key, score]) => /^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/u.test(key) && Number.isFinite(score))
    .slice(0, 8)
    .map(([key, score]) => [key, Number(score)]));
}

function isTerminalStep(result) {
  if (result?.ran !== true) return true;
  const reportStatus = result?.heartbeatReport?.status;
  const stepStatus = result?.heartbeatStatus ?? result?.status;
  // A safe hold is a step result, not a reason to abandon the logical heartbeat.
  // Keep the bounded Cron batch moving so independent jobs get another chance.
  return ['completed', 'allowance-exhausted', 'failed', 'paused'].includes(reportStatus) ||
    ['completed', 'allowance-exhausted', 'failed', 'paused-after-error', 'stay-off'].includes(stepStatus);
}


function safeStepReasonCode(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  return value.trim().split(':', 1)[0].replace(/[^a-z0-9_-]/giu, '-').slice(0, 64);
}

function safeEditorialScoreSummary(value) {
  if (!value || typeof value !== 'object') return null;
  const categories = ['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge'];
  const categoryScoreSums = {};
  const failedCategories = [];
  for (const category of categories) {
    const score = value.categoryScoreSums?.[category];
    if (Number.isFinite(score)) categoryScoreSums[category] = Number(score.toFixed(2));
    if (Number(value.failedCategories?.[category]) > 0) failedCategories.push(category);
  }
  return {
    attempts: Number.isSafeInteger(value.attempts) && value.attempts >= 0 ? value.attempts : 0,
    totalScoreSum: Number.isFinite(value.totalScoreSum) ? Number(value.totalScoreSum.toFixed(2)) : null,
    categoryScoreSums,
    failedCategories,
  };
}

function summariseScheduledStep(step, index) {
  const result = step?.result && typeof step.result === 'object' ? step.result : step;
  const research = result?.research && typeof result.research === 'object' ? result.research : null;
  const diagnostics = research?.discussionSourceDiagnostics && typeof research.discussionSourceDiagnostics === 'object'
    ? research.discussionSourceDiagnostics : null;
  const sources = Array.isArray(diagnostics?.sources) ? diagnostics.sources : [];
  const warnings = Array.isArray(research?.warnings) ? research.warnings : [];
  const notification = result?.notificationSync && typeof result.notificationSync === 'object'
    ? result.notificationSync : null;
  const internalActionBudget = safeResourceBudgetDiagnostics(
    result?.resourceBudgetDiagnostics ?? step?.resourceBudgetDiagnostics
  );
  const notificationReplyBudgetHold = safeResourceBudgetDiagnostics(
    result?.notificationReplyBudgetHold ?? step?.notificationReplyBudgetHold
  );
  const sharedCommentReplyBudget = safeBudgetSnapshot(
    result?.sharedCommentReplyBudget ?? step?.sharedCommentReplyBudget
  );
  const notificationReplyBudget = safeResourceBudgetDiagnostics(
    result?.notificationReplyBudgetDiagnostics ?? step?.notificationReplyBudgetDiagnostics
  );
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
  const report = step?.heartbeatReport ?? result?.heartbeatReport;
  const reportCounts = report?.counts && typeof report.counts === 'object' && !Array.isArray(report.counts)
    ? report.counts : {};
  const resultEditorialReview = result?.editorialReview && typeof result.editorialReview === 'object'
    ? result.editorialReview : null;
  const resultValidationErrors = Array.isArray(result?.validationErrors) ? result.validationErrors : [];
  const resultPostQaFailures = {};
  for (const value of resultValidationErrors) {
    const code = safeStepReasonCode(typeof value === 'string' ? value : value?.code ?? value?.reason);
    if (code) resultPostQaFailures[code] = (resultPostQaFailures[code] ?? 0) + 1;
  }
  const scheduledPostModels = Array.isArray(reportCounts.scheduledPostModels)
    ? [...new Set(reportCounts.scheduledPostModels.filter(model =>
      typeof model === 'string' && /^@cf\/[a-z0-9._/-]{1,120}$/iu.test(model)))].slice(0, 3)
    : [];
  const scheduledPostQaFailures = safeCountMap(reportCounts.scheduledPostQaFailures);
  for (const [code, count] of Object.entries(resultPostQaFailures)) {
    scheduledPostQaFailures[code] = (scheduledPostQaFailures[code] ?? 0) + count;
  }
  const scheduledPostFailedCategories = safeCountMap(reportCounts.scheduledPostFailedCategories);
  const resultFailedCategories = Array.isArray(resultEditorialReview?.failedCategories)
    ? resultEditorialReview.failedCategories.filter(category =>
      ['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge'].includes(category))
    : [];
  const reportPostEditorialScores = safeScoreMap(reportCounts.scheduledPostEditorialScores);
  const scheduledPostEditorialScores = Object.keys(reportPostEditorialScores).length > 0
    ? reportPostEditorialScores
    : safeScoreMap(resultEditorialReview?.scores);
  const hasScheduledPostDiagnostics = scheduledPostModels.length > 0 ||
    Object.keys(scheduledPostQaFailures).length > 0 ||
    Object.keys(scheduledPostFailedCategories).length > 0 ||
    Object.keys(scheduledPostEditorialScores).length > 0 ||
    Boolean(resultEditorialReview) ||
    resultValidationErrors.length > 0;
  return {
    step: index + 1,
    status: step?.heartbeatReport?.status ?? result?.heartbeatReport?.status ?? result?.heartbeatStatus ?? step?.heartbeatStatus ?? step?.status ?? 'unknown',
    action: step?.action ?? result?.action ?? null,
    reasonCode: safeStepReasonCode(step?.reason ?? result?.reason ?? step?.heartbeatReport?.reason),
    jobKind: result?.job?.kind ?? step?.job?.kind ?? result?.jobKind ?? step?.jobKind ?? null,
    publicWrites: count(result?.publicWrites ?? step?.publicWrites) ?? 0,
    ordinaryCommentsSent: count(result?.ordinaryCommentsSent ?? step?.ordinaryCommentsSent) ?? 0,
    researchProfileStatus: result?.researchProfileStatus ?? step?.researchProfileStatus ?? null,
    research: research ? {
      discussionsFound: count(research.discussionsFound),
      sourcePosts: count(diagnostics?.sourcePostCount),
      eligibleDiscussions: count(diagnostics?.eligibleDiscussionCount),
      unavailableSources: sources.filter(source => source?.status === 'unavailable').length,
      discussionSources: sources.slice(0, 8).map(source => ({
        source: typeof source?.source === 'string' && /^[a-z0-9:_-]{1,64}$/iu.test(source.source) ? source.source : 'unknown',
        status: ['available', 'unavailable'].includes(source?.status) ? source.status : 'unknown',
        itemCount: count(source?.itemCount) ?? 0,
        errorCode: safeStepReasonCode(source?.errorCode)
      })),
      requestBudgets: research.requestBudgets ? {
        optionalResearch: safeResearchRequestBudget(research.requestBudgets.optionalResearch),
        discussionDiscovery: safeResearchRequestBudget(research.requestBudgets.discussionDiscovery),
        discussionThreadReads: safeResearchRequestBudget(research.requestBudgets.discussionThreadReads)
      } : null,
      sharedCommentReplyBudget: safeBudgetSnapshot(research.sharedCommentReplyBudget),
      initialThreadsDeferredForBudget: count(research.initialThreadsDeferredForBudget) ?? 0,
      initialThreadsDeferredForSharedDailyCap: count(research.initialThreadsDeferredForSharedDailyCap) ?? 0,
      feedCursor: research.feedCursor && typeof research.feedCursor === 'object' ? {
        nextFeedId: typeof research.feedCursor.nextFeedId === 'string' && /^[a-z0-9_-]{1,64}$/iu.test(research.feedCursor.nextFeedId) ? research.feedCursor.nextFeedId : null,
        lastScannedFeedId: typeof research.feedCursor.lastScannedFeedId === 'string' && /^[a-z0-9_-]{1,64}$/iu.test(research.feedCursor.lastScannedFeedId) ? research.feedCursor.lastScannedFeedId : null,
        budgetDeferred: research.feedCursor.budgetDeferred === true,
        persisted: research.feedCursor.persisted === true
      } : null,
      threadsChecked: count(research.initialThreadsChecked),
      commentsQueued: count(research.initialCommentsQueued),
      commentsSkipped: count(research.initialCommentsSkipped),
      draftFailures: count(research.initialCommentsDraftFailures),
      firstPassAccepted: count(research.initialCommentsFirstPassAccepted),
      firstPassFailures: count(research.initialCommentsFirstPassFailures),
      repairedAccepted: count(research.initialCommentsRepairedAccepted),
      failureReasons: safeCountMap(research.initialCommentDraftFailureReasons),
      qaFailures: safeCountMap(research.initialCommentDraftQaFailures),
      editorialScores: safeEditorialScoreSummary(research.initialCommentDraftEditorialScores),
      feedScans: summariseFeedScans(research.feedScans),
      feedScanDetails: safeFeedScanDetails(research.feedScans),
      discussionSources: safeDiscussionSourceDetails(sources),
      requestBudgets: {
        optionalResearch: safeSubrequestBudgetSnapshot(research.requestBudgets?.optionalResearch),
        discussionDiscovery: safeSubrequestBudgetSnapshot(research.requestBudgets?.discussionDiscovery),
        freshThreadReads: safeSubrequestBudgetSnapshot(research.requestBudgets?.freshThreadReads)
      },
      warningCodes: [...new Set(warnings.map(safeStepReasonCode).filter(Boolean))].slice(0, 6)
    } : null,
    ...(internalActionBudget ? { internalActionBudget } : {}),
    ...(notificationReplyBudgetHold ? { notificationReplyBudgetHold } : {}),
    ...(sharedCommentReplyBudget ? { sharedCommentReplyBudget } : {}),
    ...(notificationReplyBudget ? { notificationReplyBudget } : {}),
    notifications: notification ? {
      available: notification.available === true,
      replyJobsCreated: count(notification.replyJobsCreated),
      replyJobsResumed: count(notification.replyJobsResumed),
      draftAttempts: count(notification.draftAttempts),
      draftAccepted: count(notification.draftAccepted),
      draftFailures: count(notification.draftFailures),
      draftFailureReasons: safeCountMap(notification.draftFailureReasons),
      pendingWork: Array.isArray(result?.pendingNotificationWork ?? step?.pendingNotificationWork)
        ? (result?.pendingNotificationWork ?? step?.pendingNotificationWork).length : 0,
      pendingWorkCount: count(notification.pendingWorkCount),
      pendingNotificationRecordsLoaded: count(notification.pendingNotificationRecordsLoaded),
      notificationPageCursorAtStartPresent: notification.notificationPageCursorAtStartPresent === true,
      notificationPageCursorPersisted: typeof notification.notificationPageCursorPersisted === 'boolean'
        ? notification.notificationPageCursorPersisted : null,
      notificationPageCursorAdvanced: notification.notificationPageCursorAdvanced === true,
      notificationPageCursorHasMore: notification.notificationPageCursorHasMore === true
    } : null,
    socialPulse: report?.socialPulse ? {
      status: safeStepReasonCode(report.socialPulse.status),
      interactions: count(report.socialPulse.events?.length),
      repeatActors: count(report.socialPulse.repeatActorsThisHeartbeat?.length),
      repeatedDisplayNamesUnverified: count(report.socialPulse.repeatDisplayNamesUnverified?.length),
      newFollowers: count(report.socialPulse.newFollowers?.length),
      pendingCount: count(report.socialPulse.pendingCount),
      unclassifiedNotificationsHeld: count(report.socialPulse.unclassifiedNotificationsHeld),
      unclassifiedNotificationTypes: Array.isArray(report.socialPulse.unclassifiedNotificationTypes)
        ? report.socialPulse.unclassifiedNotificationTypes.slice(0, 10).map(safeStepReasonCode).filter(Boolean) : [],
      recentInteractions: Array.isArray(report.socialPulse.events)
        ? report.socialPulse.events.slice(-5).map(item => ({
          eventId: typeof item.eventId === 'string' ? item.eventId.slice(0, 200) : null,
          heartbeatId: typeof item.heartbeatId === 'string' ? item.heartbeatId.slice(0, 160) : null,
          observedAt: typeof item.observedAt === 'string' ? item.observedAt : null,
          notificationId: typeof item.notificationId === 'string' ? item.notificationId.slice(0, 160) : null,
          type: safeStepReasonCode(item.type),
          actorName: typeof item.authorName === 'string' ? item.authorName.slice(0, 100) : null,
          actorId: item.actorId === null || item.actorId === undefined ? null : String(item.actorId).slice(0, 160),
          receivedAt: typeof item.receivedAt === 'string' ? item.receivedAt : null,
          postId: typeof item.postId === 'string' ? item.postId.slice(0, 120) : null,
          commentId: typeof item.commentId === 'string' ? item.commentId.slice(0, 120) : null,
          parentCommentId: typeof item.parentCommentId === 'string' ? item.parentCommentId.slice(0, 120) : null,
          replyStatus: typeof item.replyStatus === 'string' ? item.replyStatus.slice(0, 160) : null,
          contentPreview: typeof item.content === 'string'
            ? item.content
              .replace(/\bBearer\s+[^\s,;]+/giu, 'Bearer [redacted]')
              .replace(/\b(?:api[_ -]?key|access[_ -]?token|refresh[_ -]?token|password|secret)\s*[:=]\s*[^\s,;]+/giu, '[redacted]')
              .replace(/\bmoltbook_[A-Za-z0-9._-]{16,}/giu, '[redacted-token]').slice(0, 500) : null,
          contentTruncated: typeof item.content === 'string' && item.content.length > 500
        })) : [],
      recentInteractionsOmitted: Math.max(0, (report.socialPulse.events?.length ?? 0) - 5)
    } : null,
    scheduledPost: hasScheduledPostDiagnostics ? {
      models: scheduledPostModels,
      qaFailures: scheduledPostQaFailures,
      failedCategories: scheduledPostFailedCategories,
      editorialScores: scheduledPostEditorialScores,
      ...(resultEditorialReview ? {
        editorialTotal: Number.isFinite(resultEditorialReview.total) ? Number(resultEditorialReview.total.toFixed(2)) : null,
        editorialPassed: typeof resultEditorialReview.passed === 'boolean' ? resultEditorialReview.passed : null,
        editorialFailedCategories: resultFailedCategories
      } : {}),
      ...(Object.keys(resultPostQaFailures).length > 0 ? { validationErrors: resultPostQaFailures } : {})
    } : null
  };
}

export function createScheduledHandler({
  createRuntime,
  logger = console,
  preflight = null,
  maxStepsPerCron = DEFAULT_MAX_STEPS_PER_CRON,
  publicWriteGapMs = DEFAULT_PUBLIC_WRITE_GAP_MS,
  sleep = defaultSleep
} = {}) {
  if (typeof createRuntime !== 'function') {
    throw new TypeError('createRuntime must be a function');
  }
  if (logger !== null && typeof logger.info !== 'function') {
    throw new TypeError('logger must expose an info function');
  }
  if (preflight !== null && typeof preflight !== 'function') {
    throw new TypeError('preflight must be a function or null');
  }
  if (!Number.isSafeInteger(maxStepsPerCron) || maxStepsPerCron < 1 || maxStepsPerCron > 8) {
    throw new RangeError('maxStepsPerCron must be an integer from 1 to 8');
  }
  if (!Number.isSafeInteger(publicWriteGapMs) || publicWriteGapMs < 21_000) {
    throw new RangeError('publicWriteGapMs must be at least 21000 milliseconds');
  }
  if (typeof sleep !== 'function') throw new TypeError('sleep must be a function');

  return async function scheduled(controller, env) {
    let scheduledTime;
    try {
      scheduledTime = validateController(controller);
    } catch (error) {
      recordScheduledError(logger, error, 'scheduled-controller', {
        cron: controller?.cron ?? null,
        scheduledTime: controller?.scheduledTime ?? null,
        heartbeatId: null
      });
      throw error;
    }
    if (!env || typeof env !== 'object' || Array.isArray(env)) {
      const error = new TypeError('Worker environment bindings are required');
      recordScheduledError(logger, error, 'worker-environment', {
        cron: controller.cron, scheduledTime, heartbeatId: null
      });
      throw error;
    }

    if (preflight) {
      let early = null;
      try {
        early = await preflight({ env, controller, scheduledTime, maxStepsPerCron, publicWriteGapMs });
      } catch (error) {
        // A D1 daily row-read limit is a real resource lock, not a failed
        // optimisation. Do not construct the runtime after error 7500.
        if (getD1DailyResource(error)) {
          const result = d1DailyResourceLimitResult(scheduledTime, getD1DailyResource(error));
          recordScheduledError(logger, error, 'preflight', {
            cron: controller.cron, scheduledTime, heartbeatId: null
          });
          early = { skip: true, result };
        } else {
          recordScheduledError(logger, error, 'preflight', {
            cron: controller.cron, scheduledTime, heartbeatId: null
          });
          early = null;
        }
      }
      if (early?.skip === true) {
        const last = early.result && typeof early.result === 'object'
          ? early.result
          : { ran: false, action: 'wait-for-normal-slot', operationMode: 'online', heartbeatStatus: 'waiting', publicWrites: 0 };
        const batch = {
          stepCount: 0,
          publicWrites: 0,
          maxStepsPerCron,
          publicWriteGapMs,
          finished: false
        };
        if (typeof logger?.info === 'function') {
          logger.info({
            event: 'rusty-worker-step-batch-finished',
            cron: controller.cron,
            scheduledTime,
            stepCount: 0,
            publicWrites: 0,
            maxStepsPerCron,
            action: last.action ?? 'wait-for-normal-slot',
            ran: false,
            operationMode: last.operationMode ?? 'online',
            status: last.heartbeatStatus ?? last.status ?? 'waiting',
            reason: last.reason ?? last.pauseReason ?? null,
            heartbeatId: null,
            errorCode: last.errorCode ?? null,
            errorDescription: last.errorDescription ?? null,
            preflight: true
          });
        }
        return { ...last, preflight: true, stepBatch: batch, steps: [] };
      }
    }

    let runtime;
    try {
      runtime = await createRuntime(env);
    } catch (error) {
      if (getD1DailyResource(error)) {
        recordScheduledError(logger, error, 'runtime-start', {
          cron: controller.cron, scheduledTime, heartbeatId: null
        });
      } else {
        const details = recordScheduledError(logger, error, 'runtime-start', {
          cron: controller.cron, scheduledTime, heartbeatId: null
        });
        const last = failedWakeResult(details, 'worker-runtime-start-failed');
        const batch = {
          stepCount: 0,
          publicWrites: 0,
          maxStepsPerCron,
          publicWriteGapMs,
          finished: false
        };
        if (typeof logger?.info === 'function') {
          logger.info({
            event: 'rusty-worker-step-batch-finished',
            cron: controller.cron,
            scheduledTime,
            stepCount: 0,
            publicWrites: 0,
            maxStepsPerCron,
            action: last.action,
            ran: false,
            operationMode: last.operationMode,
            status: last.heartbeatStatus,
            reason: last.reason,
            errorCode: last.errorCode,
            errorDescription: last.errorDescription,
            heartbeatId: null,
            preflight: false
          });
        }
        return { ...last, stepBatch: batch, steps: [] };
      }
      const last = d1DailyResourceLimitResult(scheduledTime, getD1DailyResource(error));
      const batch = {
        stepCount: 0,
        publicWrites: 0,
        maxStepsPerCron,
        publicWriteGapMs,
        finished: false
      };
      if (typeof logger?.info === 'function') {
        logger.info({
          event: 'rusty-worker-step-batch-finished',
          cron: controller.cron,
          scheduledTime,
          stepCount: 0,
          publicWrites: 0,
          maxStepsPerCron,
          action: last.action,
          ran: false,
          operationMode: last.operationMode,
          status: last.heartbeatStatus,
          reason: last.reason,
          errorCode: last.errorCode ?? null,
          errorDescription: last.errorDescription ?? null,
          heartbeatId: null,
          preflight: false
        });
      }
      return { ...last, stepBatch: batch, steps: [] };
    }
    if (!runtime || typeof runtime.runScheduledStep !== 'function') {
      const error = new TypeError('runtime must expose runScheduledStep');
      const details = recordScheduledError(logger, error, 'runtime-validation', {
        cron: controller.cron, scheduledTime, heartbeatId: null
      });
      const last = failedWakeResult(details, 'worker-runtime-invalid');
      const batch = {
        stepCount: 0,
        publicWrites: 0,
        maxStepsPerCron,
        publicWriteGapMs,
        finished: false
      };
      if (typeof logger?.info === 'function') {
        logger.info({
          event: 'rusty-worker-step-batch-finished',
          cron: controller.cron, scheduledTime, stepCount: 0, publicWrites: 0,
          maxStepsPerCron, action: last.action, ran: false,
          operationMode: last.operationMode, status: last.heartbeatStatus,
          reason: last.reason, errorCode: last.errorCode,
          errorDescription: last.errorDescription, heartbeatId: null
        });
      }
      return { ...last, stepBatch: batch, steps: [] };
    }

    const steps = [];
    const executionId = crypto.randomUUID();
    let waitBeforeNextStep = false;
    for (let stepIndex = 0; stepIndex < maxStepsPerCron; stepIndex += 1) {
      if (waitBeforeNextStep) await sleep(publicWriteGapMs);
      let result;
      try {
        result = await runtime.runScheduledStep({
          runId: `rusty-worker-${scheduledTime}-${executionId}-step-${stepIndex + 1}`,
          stepIndex,
          scheduledTime
        });
      } catch (error) {
        // The preflight can consume the final available D1 read successfully;
        // a later runtime read may then be the one that receives error 7500.
        // Catch it here too, stop this Cron batch and expose a clean OFFLINE
        // resource lock rather than letting the scheduled invocation crash.
        if (getD1DailyResource(error)) {
          recordScheduledError(logger, error, 'heartbeat-step', {
            cron: controller.cron, scheduledTime, stepIndex,
            heartbeatId: null
          });
          result = d1DailyResourceLimitResult(scheduledTime, getD1DailyResource(error));
        } else {
          const details = recordScheduledError(logger, error, 'heartbeat-step', {
            cron: controller.cron, scheduledTime, stepIndex,
            heartbeatId: null
          });
          result = failedWakeResult(details, 'worker-step-failed');
        }
      }
      steps.push(result);
      const heartbeatResult = result?.result && typeof result.result === 'object' ? result.result : result;
      const researchProfile = heartbeatResult?.researchProfileAttempted ??
        (['a', 'b'].includes(heartbeatResult?.researchProfileCompleted) ? heartbeatResult.researchProfileCompleted : null);
      if (['a', 'b'].includes(researchProfile) && typeof logger?.info === 'function') {
        const research = heartbeatResult.research ?? {};
        logger.info({
          event: 'rusty-research-profile-finished',
          heartbeatId: result.logicalHeartbeatId ?? heartbeatResult.logicalHeartbeatId ?? null,
          stepIndex,
          profile: researchProfile,
          status: heartbeatResult.researchProfileStatus ??
            (heartbeatResult.researchProfileCompleted === researchProfile ? 'completed' : 'failed'),
          discussionsFound: Number(research.discussionsFound ?? 0),
          initialThreadsChecked: Number(research.initialThreadsChecked ?? 0),
          initialCommentsQueued: Number(research.initialCommentsQueued ?? 0),
          initialCommentsSkipped: Number(research.initialCommentsSkipped ?? 0),
          initialCommentsDraftFailures: Number(research.initialCommentsDraftFailures ?? 0),
          initialCommentsFirstPassAccepted: Number(research.initialCommentsFirstPassAccepted ?? 0),
          initialCommentsFirstPassFailures: Number(research.initialCommentsFirstPassFailures ?? 0),
          initialCommentsRepairedAccepted: Number(research.initialCommentsRepairedAccepted ?? 0),
          initialCommentDraftFailureReasons: safeCountMap(research.initialCommentDraftFailureReasons),
          initialCommentDraftQaFailures: safeCountMap(research.initialCommentDraftQaFailures),
          feedScans: summariseFeedScans(research.feedScans),
          feedItemsFound: Number(research.feedItemsFound ?? 0)
        });
      }
      if (isTerminalStep(result)) break;
      waitBeforeNextStep = mayHaveWrittenPublicly(result);
    }

    const last = steps[steps.length - 1] ?? {};
    const batch = {
      stepCount: steps.length,
      publicWrites: steps.reduce((total, step) => total + Math.max(0, Number(step?.publicWrites ?? 0)), 0),
      maxStepsPerCron,
      publicWriteGapMs,
      finished: ['completed', 'completed-with-holds'].includes(last?.heartbeatReport?.status) ||
        ['completed', 'completed-with-holds'].includes(last?.heartbeatStatus ?? last?.status)
    };

    if (typeof logger?.info === 'function') {
      logger.info({
        event: 'rusty-worker-step-batch-finished',
        cron: controller.cron,
        scheduledTime,
        stepCount: batch.stepCount,
        publicWrites: batch.publicWrites,
        maxStepsPerCron,
        action: last?.action ?? 'unknown',
        ran: steps.some((step) => step?.ran === true),
        operationMode: last?.operationMode ?? 'online',
        status: last?.heartbeatReport?.status ?? last?.heartbeatStatus ?? last?.status ?? 'unknown',
        finished: batch.finished,
        reason: safeStepReasonCode(last?.reason),
        stepSummaries: steps.map(summariseScheduledStep),
        errorName: last?.errorName ?? null,
        errorCode: last?.errorCode ?? null,
        errorDescription: last?.errorDescription ?? null,
        heartbeatId: last?.logicalHeartbeatId ?? null
      });
    }

    return { ...last, stepBatch: batch, steps };
  };
}
