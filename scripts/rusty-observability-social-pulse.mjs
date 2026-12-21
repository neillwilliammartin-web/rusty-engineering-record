const text = value => typeof value === 'string' && value.trim() ? value.trim() : null;

const safeText = value => text(value)?.slice(0, 160) ?? null;
const safeCount = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const safeBoolean = value => typeof value === 'boolean' ? value : null;

function safeCountMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const output = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!/^[a-z0-9][a-z0-9_-]{0,79}$/iu.test(key)) continue;
    const count = safeCount(raw);
    if (count !== null) output[key] = count;
  }
  return Object.keys(output).length ? output : null;
}

function safeBudgetSnapshot(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const output = {};
  for (const key of ['used', 'dailyLimit', 'remaining', 'pending', 'uncertain', 'committed',
    'sharedLedgerCommitted', 'joinedDiscussionCommitted']) {
    const count = safeCount(value[key]);
    if (count !== null) output[key] = count;
  }
  for (const key of ['resetAt', 'scope', 'actionBucket', 'parentBucket', 'limitingBucket']) {
    const item = safeText(value[key]);
    if (item) output[key] = item;
  }
  return Object.keys(output).length ? output : null;
}

function safeBudget(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const output = {};
  for (const key of ['scope', 'actionBucket', 'parentBucket', 'limitingBucket']) {
    const item = safeText(value[key]);
    if (item) output[key] = item;
  }
  const actionBudget = safeBudgetSnapshot(value.actionBudget);
  const sharedBudget = safeBudgetSnapshot(value.sharedBudget);
  if (actionBudget) output.actionBudget = actionBudget;
  if (sharedBudget) output.sharedBudget = sharedBudget;
  return Object.keys(output).length ? output : null;
}

function safeResearch(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const output = {};
  for (const key of ['discussionsFound', 'threadsChecked', 'commentsQueued', 'commentsSkipped',
    'draftFailures', 'firstPassAccepted', 'firstPassFailures', 'repairedAccepted', 'unavailableSources',
    'warningCount']) {
    const count = safeCount(value[key]);
    if (count !== null) output[key] = count;
  }
  const scans = value.feedScans;
  if (scans && typeof scans === 'object' && !Array.isArray(scans)) {
    const safeScans = {};
    for (const key of ['attempted', 'checked', 'unavailable', 'deferred']) {
      const count = safeCount(scans[key]);
      if (count !== null) safeScans[key] = count;
    }
    if (Object.keys(safeScans).length) output.feedScans = safeScans;
  }
  if (Array.isArray(value.discussionSources)) {
    output.discussionSources = value.discussionSources.slice(0, 20).map(source => ({
      name: safeText(source?.name ?? source?.source ?? source?.label),
      status: safeText(source?.status),
      type: safeText(source?.type ?? source?.kind)
    })).filter(source => source.name || source.status || source.type);
  }
  const failureReasons = safeCountMap(value.failureReasons ?? value.initialCommentDraftFailureReasons);
  const qaFailures = safeCountMap(value.qaFailures ?? value.initialCommentDraftQaFailures);
  if (failureReasons) output.failureReasons = failureReasons;
  if (qaFailures) output.qaFailures = qaFailures;
  return Object.keys(output).length ? output : null;
}

function safeNotifications(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const output = {};
  for (const key of ['replyJobsCreated', 'replyJobsResumed', 'draftAttempts', 'draftAccepted',
    'draftFailures', 'pendingWork', 'pagesRead', 'postsChecked', 'commentsChecked']) {
    const count = safeCount(value[key]);
    if (count !== null) output[key] = count;
  }
  for (const [key, raw] of [
    ['pageCursorPersisted', value.pageCursorPersisted],
    ['pageCursorAdvanced', value.pageCursorAdvanced],
    ['pageCursorHasMore', value.pageCursorHasMore],
    ['inboxReadFailed', value.inboxReadFailed]
  ]) {
    const flag = safeBoolean(raw);
    if (flag !== null) output[key] = flag;
  }
  return Object.keys(output).length ? output : null;
}

function safeSocialPulse(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const output = {};
  for (const key of ['interactions', 'repeatActors', 'newFollowers', 'pendingCount',
    'unclassifiedNotificationsHeld', 'recentInteractionsOmitted']) {
    const count = safeCount(value[key]);
    if (count !== null) output[key] = count;
  }
  const recent = Array.isArray(value.recentInteractions) ? value.recentInteractions.slice(-5) : [];
  if (recent.length) {
    output.recentInteractions = recent.map(item => ({
      actorName: safeText(item?.actorName),
      type: safeText(item?.type),
      contentPreview: safePreview(item?.contentPreview),
      replyStatus: safeText(item?.replyStatus),
      receivedAt: timestamp(item?.receivedAt)
    }));
  }
  return Object.keys(output).length ? output : null;
}

function safeScheduledPost(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const output = {};
  if (Number.isFinite(value.editorialTotal)) output.editorialTotal = Number(value.editorialTotal);
  const passed = safeBoolean(value.editorialPassed);
  if (passed !== null) output.editorialPassed = passed;
  const qaFailures = safeCountMap(value.qaFailures);
  const failedCategories = safeCountMap(value.failedCategories);
  if (qaFailures) output.qaFailures = qaFailures;
  if (failedCategories) output.failedCategories = failedCategories;
  if (Array.isArray(value.models)) {
    output.models = value.models.map(safeText).filter(Boolean).slice(0, 4);
  }
  return Object.keys(output).length ? output : null;
}

function safeStepSummary(step) {
  if (!step || typeof step !== 'object' || Array.isArray(step)) return null;
  const output = {};
  const stepNumber = safeCount(step.step);
  if (stepNumber !== null) output.step = stepNumber;
  const durationMs = safeCount(step.durationMs ?? step.stepDurationMs);
  if (durationMs !== null) output.durationMs = durationMs;
  for (const key of ['status', 'action', 'reasonCode', 'jobKind', 'researchProfile', 'researchProfileStatus']) {
    const item = safeText(step[key]);
    if (item) output[key] = item;
  }
  for (const key of ['publicWrites', 'ordinaryCommentsSent']) {
    const count = safeCount(step[key]);
    if (count !== null) output[key] = count;
  }
  const research = safeResearch(step.research);
  const notifications = safeNotifications(step.notifications);
  const socialPulse = safeSocialPulse(step.socialPulse);
  const scheduledPost = safeScheduledPost(step.scheduledPost);
  const internalActionBudget = safeBudget(step.internalActionBudget);
  const notificationReplyBudget = safeBudget(step.notificationReplyBudget);
  const sharedCommentReplyBudget = safeBudget(step.sharedCommentReplyBudget);
  if (research) output.research = research;
  if (notifications) output.notifications = notifications;
  if (socialPulse) output.socialPulse = socialPulse;
  if (scheduledPost) output.scheduledPost = scheduledPost;
  if (internalActionBudget) output.internalActionBudget = internalActionBudget;
  if (notificationReplyBudget) output.notificationReplyBudget = notificationReplyBudget;
  if (sharedCommentReplyBudget) output.sharedCommentReplyBudget = sharedCommentReplyBudget;
  return output;
}

function safeHeartbeatSummary(source, row, observedAt, truncated) {
  const steps = Array.isArray(source.stepSummaries) ? source.stepSummaries.slice(0, 4) : [];
  const heartbeatId = text(source.heartbeatId);
  const scheduledTime = timestamp(source.scheduledTime);
  return {
    eventId: text(source.eventId) ?? text(row?.$metadata?.id),
    heartbeatId,
    scheduledTime,
    observedAt,
    cron: safeText(source.cron),
    status: safeText(source.status),
    operationMode: safeText(source.operationMode),
    finished: safeBoolean(source.finished),
    stepCount: safeCount(source.stepCount),
    publicWrites: safeCount(source.publicWrites),
    preflightDurationMs: safeCount(source.preflightDurationMs),
    runtimeInitDurationMs: safeCount(source.runtimeInitDurationMs),
    stepBatchDurationMs: safeCount(source.stepBatchDurationMs),
    stepDurationMsTotal: safeCount(source.stepDurationMsTotal),
    stepDurationMsMax: safeCount(source.stepDurationMsMax),
    durationMs: safeCount(source.durationMs),
    truncated,
    stepSummaries: steps.map(safeStepSummary).filter(Boolean)
  };
}
const timestamp = value => {
  const parsed = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
};
const dateOrder = value => value ? Date.parse(value) : Number.POSITIVE_INFINITY;
function safePreview(value) {
  return text(value)
    ?.replace(/\bBearer\s+[A-Za-z0-9._~+/-]+/giu, 'Bearer [redacted]')
    .replace(/\b(api[_-]?key|access[_-]?token|refresh[_-]?token|password|secret)\b\s*[:=]\s*[^\s,;]+/giu, '$1=[redacted]')
    .replace(/\bmoltbook_[A-Za-z0-9._-]{16,}/giu, '[redacted-token]')
    .slice(0, 500) ?? null;
}

const earlier = (a, b) => !a ? b : !b ? a : dateOrder(a) <= dateOrder(b) ? a : b;
const later = (a, b) => !a ? b : !b ? a : dateOrder(a) >= dateOrder(b) ? a : b;

function interactionKey(item) {
  const notificationId = text(item?.notificationId);
  if (notificationId) return 'notification:' + notificationId;
  const eventId = text(item?.eventId);
  if (eventId) return 'event:' + eventId;
  return null;
}

function replyRank(value) {
  const status = (text(value) ?? '').toLowerCase();
  if (/confirmed visible|publicly confirmed|reply confirmed/u.test(status)) return 4;
  if (/attempted/u.test(status)) return 3;
  if (/held/u.test(status)) return 2;
  if (/unanswered|awaiting reply|reply pending/u.test(status)) return 1;
  return 0;
}

function explicitlyUnanswered(item) {
  if (item?.unanswered === true || item?.awaitingReply === true) return true;
  const status = (text(item?.replyStatus) ?? '').toLowerCase();
  return /(^|[^a-z])(unanswered|awaiting reply|reply pending)([^a-z]|$)/u.test(status);
}

function conversationReference(item) {
  const id = text(item?.parentCommentId) ?? text(item?.commentId) ?? text(item?.postId);
  return id ? { type: 'public-thread', id } : { type: 'interaction', id: item.key };
}

/**
 * Convert Workers Observability event rows into the bounded heartbeat shape
 * consumed by aggregateObservabilitySocialPulse. The caller must supply rows
 * returned by a query already scoped to cloudflare-workers and the Rusty Worker.
 */
export function normalizeObservabilitySocialPulseRows(rows) {
  if (!Array.isArray(rows)) throw new TypeError('Observability rows must be an array');
  const heartbeats = [];
  const heartbeatSummaries = [];
  let ignoredRows = 0;
  let invalidSourceRows = 0;
  let rowsWithoutSocialPulse = 0;
  let rowsWithoutHeartbeatId = 0;
  let rowsWithoutScheduledTime = 0;
  let rowsWithoutObservationTime = 0;
  let truncatedRows = 0;

  for (const row of rows) {
    let source = row?.source;
    if (typeof source === 'string') {
      try { source = JSON.parse(source); }
      catch { invalidSourceRows += 1; continue; }
    }
    if (!source || typeof source !== 'object' ||
        source.event !== 'rusty-worker-step-batch-finished') {
      ignoredRows += 1;
      continue;
    }

    const rowTruncated = row?.$workers?.truncated === true;
    if (rowTruncated) truncatedRows += 1;
    const observedAt = Number.isFinite(row.timestamp) ? new Date(row.timestamp).toISOString() : null;
    const summary = safeHeartbeatSummary(source, row, observedAt, rowTruncated);
    heartbeatSummaries.push(summary);
    if (!summary.heartbeatId) rowsWithoutHeartbeatId += 1;
    if (!summary.scheduledTime) rowsWithoutScheduledTime += 1;
    if (!summary.observedAt) rowsWithoutObservationTime += 1;

    const steps = Array.isArray(source.stepSummaries) ? source.stepSummaries : [];
    const socialSteps = steps.filter(step => step?.socialPulse && typeof step.socialPulse === 'object');
    if (socialSteps.length === 0) rowsWithoutSocialPulse += 1;

    const recentInteractions = [];
    let recentInteractionsOmitted = 0;
    for (const step of socialSteps) {
      const pulse = step.socialPulse;
      if (Array.isArray(pulse.recentInteractions)) recentInteractions.push(...pulse.recentInteractions);
      if (Number.isSafeInteger(pulse.recentInteractionsOmitted) && pulse.recentInteractionsOmitted > 0) {
        recentInteractionsOmitted += pulse.recentInteractionsOmitted;
      }
    }
    if (socialSteps.length > 0) {
      heartbeats.push({
        eventId: text(source.eventId) ?? text(row?.$metadata?.id),
        heartbeatId: text(source.heartbeatId),
        observedAt,
        hasSocialPulse: true,
        truncated: rowTruncated,
        recentInteractions,
        recentInteractionsOmitted
      });
    }
  }

  return {
    heartbeats,
    heartbeatSummaries,
    stats: {
      inputRows: rows.length,
      normalisedHeartbeats: heartbeats.length,
      normalisedSummaryRows: heartbeatSummaries.length,
      ignoredRows,
      invalidSourceRows,
      rowsWithoutSocialPulse,
      rowsWithoutHeartbeatId,
      rowsWithoutScheduledTime,
      rowsWithoutObservationTime,
      truncatedRows,
      normalizationIncomplete: invalidSourceRows > 0 || rowsWithoutHeartbeatId > 0 ||
        rowsWithoutScheduledTime > 0 || rowsWithoutObservationTime > 0 || truncatedRows > 0
    }
  };
}

/**
 * Aggregate already-normalised recentInteractions from bounded Workers Observability
 * heartbeat events. This function performs no network, D1, KV or Cloudflare calls.
 *
 * Each heartbeat input is { heartbeatId, observedAt, recentInteractions,
 * recentInteractionsOmitted }. observedAt must come from the Observability row timestamp.
 * Contact dates come only from receivedAt; observation dates remain separate.
 */
export function aggregateObservabilitySocialPulse(heartbeats, {
  from = null, to = null, queryTruncated = false, historyLimitReached = false, historyGap = false, normalizationIncomplete = false, maxActors = 25
} = {}) {
  if (!Array.isArray(heartbeats)) throw new TypeError('heartbeats must be an array');
  if (!Number.isSafeInteger(maxActors) || maxActors < 1 || maxActors > 100) {
    throw new RangeError('maxActors must be an integer from 1 to 100');
  }
  const fromMs = timestamp(from) ? Date.parse(timestamp(from)) : null;
  const toMs = timestamp(to) ? Date.parse(timestamp(to)) : null;
  if (fromMs !== null && toMs !== null && toMs < fromMs) {
    throw new RangeError('Observability query end must not precede its start');
  }
  if (fromMs !== null && toMs !== null && toMs - fromMs > 7 * 24 * 60 * 60 * 1000) {
    throw new RangeError('Observability relationship history is limited to a seven-day window');
  }
  const deduplicated = new Map();
  let nonDeduplicableRecords = 0;
  let observedRecordCount = 0;
  let omittedInteractions = 0;
  let heartbeatsWithSocialPulse = 0;
  let truncatedHeartbeats = 0;

  for (const heartbeat of heartbeats) {
    if (!heartbeat || typeof heartbeat !== 'object') continue;
    const heartbeatId = text(heartbeat.heartbeatId);
    const observedAt = timestamp(heartbeat.observedAt);
    const interactions = Array.isArray(heartbeat.recentInteractions) ? heartbeat.recentInteractions : [];
    if (heartbeat.hasSocialPulse === true || interactions.length || Number(heartbeat.recentInteractionsOmitted) > 0) heartbeatsWithSocialPulse += 1;
    if (heartbeat.truncated === true) truncatedHeartbeats += 1;
    omittedInteractions += Number.isSafeInteger(heartbeat.recentInteractionsOmitted) && heartbeat.recentInteractionsOmitted > 0
      ? heartbeat.recentInteractionsOmitted : 0;

    for (const item of interactions) {
      observedRecordCount += 1;
      const key = interactionKey(item);
      if (!key) {
        nonDeduplicableRecords += 1;
        continue;
      }
      const receivedAt = timestamp(item?.receivedAt);
      const observed = {
        key,
        notificationId: text(item?.notificationId),
        eventId: text(item?.eventId),
        type: text(item?.type) ?? 'unknown',
        actorId: text(item?.actorId),
        actorName: text(item?.actorName),
        receivedAt,
        observedAt,
        postId: text(item?.postId),
        commentId: text(item?.commentId),
        parentCommentId: text(item?.parentCommentId),
        replyStatus: text(item?.replyStatus),
        unanswered: explicitlyUnanswered(item),
        contentPreview: safePreview(item?.contentPreview),
        heartbeatId
      };
      const existing = deduplicated.get(key);
      if (!existing) {
        deduplicated.set(key, {
          ...observed,
          firstContactAt: receivedAt,
          lastContactAt: receivedAt,
          firstObservedAt: observedAt,
          lastObservedAt: observedAt,
          heartbeatIds: heartbeatId ? [heartbeatId] : [],
          duplicateObservations: 0,
          actorIdentityConflict: false
        });
        continue;
      }

      existing.duplicateObservations += 1;
      if (heartbeatId && !existing.heartbeatIds.includes(heartbeatId)) existing.heartbeatIds.push(heartbeatId);
      const knownActorIds = new Set([existing.actorId, observed.actorId].filter(Boolean));
      if (knownActorIds.size > 1) {
        existing.actorIdentityConflict = true;
        existing.actorId = null;
      } else if (!existing.actorId && observed.actorId && !existing.actorIdentityConflict) {
        existing.actorId = observed.actorId;
      }
      if (!existing.actorName && observed.actorName) existing.actorName = observed.actorName;
      if (!existing.postId && observed.postId) existing.postId = observed.postId;
      if (!existing.commentId && observed.commentId) existing.commentId = observed.commentId;
      if (!existing.parentCommentId && observed.parentCommentId) existing.parentCommentId = observed.parentCommentId;
      if (!existing.contentPreview && observed.contentPreview) existing.contentPreview = observed.contentPreview;
      if (replyRank(observed.replyStatus) > replyRank(existing.replyStatus)) {
        existing.replyStatus = observed.replyStatus;
        existing.unanswered = observed.unanswered;
      } else if (observed.unanswered && replyRank(existing.replyStatus) <= 1) {
        existing.unanswered = true;
      }
      existing.firstContactAt = earlier(existing.firstContactAt, receivedAt);
      existing.lastContactAt = later(existing.lastContactAt, receivedAt);
      existing.firstObservedAt = earlier(existing.firstObservedAt, observedAt);
      existing.lastObservedAt = later(existing.lastObservedAt, observedAt);
    }
  }

  const interactions = [...deduplicated.values()].sort((a, b) =>
    dateOrder(a.firstContactAt ?? a.firstObservedAt) - dateOrder(b.firstContactAt ?? b.firstObservedAt) ||
    a.key.localeCompare(b.key));
  const byActor = new Map();
  for (const item of interactions) {
    if (!item.actorId || item.actorIdentityConflict) continue;
    const actor = byActor.get(item.actorId) ?? {
      actorId: item.actorId,
      actorName: item.actorName ?? item.actorId,
      interactions: 0,
      firstContactAt: null,
      lastContactAt: null,
      firstObservedAt: null,
      lastObservedAt: null,
      heartbeatIds: new Set(),
      interactionKeys: [],
      unansweredConversations: [],
      interactionTypes: new Set(),
      threadReferences: new Map(),
      lastReplyStatus: null,
      lastInteractionAt: null
    };
    actor.interactions += 1;
    actor.firstContactAt = earlier(actor.firstContactAt, item.firstContactAt);
    actor.lastContactAt = later(actor.lastContactAt, item.lastContactAt);
    actor.firstObservedAt = earlier(actor.firstObservedAt, item.firstObservedAt);
    actor.lastObservedAt = later(actor.lastObservedAt, item.lastObservedAt);
    for (const id of item.heartbeatIds) actor.heartbeatIds.add(id);
    actor.interactionKeys.push(item.key);
    actor.interactionTypes.add(item.type);
    const thread = conversationReference(item);
    actor.threadReferences.set(thread.type + ':' + thread.id, thread);
    if (!actor.lastInteractionAt || dateOrder(item.lastContactAt) >= dateOrder(actor.lastInteractionAt)) {
      actor.lastInteractionAt = item.lastContactAt;
      actor.lastReplyStatus = item.replyStatus;
    }
    if (item.actorName) actor.actorName = item.actorName;
    byActor.set(item.actorId, actor);
  }

  const unansweredConversations = new Map();
  for (const item of interactions.filter(explicitlyUnanswered)) {
    const reference = conversationReference(item);
    const identityKey = item.actorId && !item.actorIdentityConflict
      ? 'actor:' + item.actorId : 'unverified:' + item.key;
    const key = identityKey + ':' + reference.type + ':' + reference.id;
    const conversation = unansweredConversations.get(key) ?? {
      actorId: item.actorIdentityConflict ? null : item.actorId,
      actorName: item.actorName,
      identityStatus: item.actorIdentityConflict ? 'conflicting_actor_ids' : item.actorId ? 'verified' : 'identity_unverified',
      threadType: reference.type,
      threadId: reference.id,
      interactionCount: 0,
      firstContactAt: null,
      lastContactAt: null,
      interactionKeys: []
    };
    conversation.interactionCount += 1;
    conversation.firstContactAt = earlier(conversation.firstContactAt, item.firstContactAt);
    conversation.lastContactAt = later(conversation.lastContactAt, item.lastContactAt);
    conversation.interactionKeys.push(item.key);
    if (item.actorName && !conversation.actorName) conversation.actorName = item.actorName;
    unansweredConversations.set(key, conversation);
  }

  const unanswered = [...unansweredConversations.values()].sort((a, b) =>
    dateOrder(a.lastContactAt) - dateOrder(b.lastContactAt) ||
    String(a.actorId ?? a.actorName ?? '').localeCompare(String(b.actorId ?? b.actorName ?? '')));
  const actors = [...byActor.values()]
    .map(actor => {
      actor.heartbeatIds = [...actor.heartbeatIds].sort();
      actor.interactionTypes = [...actor.interactionTypes].sort();
      actor.threadReferences = [...actor.threadReferences.values()];
      actor.unansweredConversations = unanswered.filter(item => item.actorId === actor.actorId);
      actor.unansweredConversationCount = actor.unansweredConversations.length;
      return actor;
    })
    .sort((a, b) => b.interactions - a.interactions || a.actorId.localeCompare(b.actorId));
  const omittedActors = Math.max(0, actors.length - maxActors);
  const visibleActors = actors.slice(0, maxActors);
  const identityUnverifiedInteractions = interactions
    .filter(item => !item.actorId || item.actorIdentityConflict)
    .map(item => ({
      eventId: item.eventId,
      notificationId: item.notificationId,
      actorName: item.actorName,
      identityStatus: item.actorIdentityConflict ? 'conflicting_actor_ids' : 'actor_id_not_supplied',
      firstContactAt: item.firstContactAt,
      lastContactAt: item.lastContactAt,
      firstObservedAt: item.firstObservedAt,
      lastObservedAt: item.lastObservedAt
    }));
  const coverageStatus = !fromMs || !toMs || queryTruncated || historyLimitReached || historyGap || normalizationIncomplete || truncatedHeartbeats > 0 || omittedActors > 0 || omittedInteractions > 0 ||
    nonDeduplicableRecords > 0 || identityUnverifiedInteractions.some(item => item.identityStatus === 'conflicting_actor_ids')
    ? 'partial' : 'bounded-query-complete';

  return {
    source: 'cloudflare-workers-observability',
    queryWindow: { from: timestamp(from), to: timestamp(to) },
    coverageStatus,
    queriedHeartbeats: heartbeats.length,
    heartbeatsWithSocialPulse,
    observedRecordCount,
    uniqueInteractionCount: interactions.length,
    duplicateObservationsSuppressed: observedRecordCount - nonDeduplicableRecords - interactions.length,
    nonDeduplicableRecords,
    omittedInteractions,
    queryTruncated: queryTruncated === true,
    historyLimitReached: historyLimitReached === true,
    historyGap: historyGap === true,
    normalizationIncomplete: normalizationIncomplete === true,
    truncatedHeartbeats,
    interactions,
    actors: visibleActors,
    omittedActors,
    repeatActors: visibleActors.filter(actor => actor.interactions > 1),
    unansweredConversations: unanswered,
    identityUnverifiedInteractions,
    identityRule: 'Accounts are grouped only by stable actorId. Display names are labels and are never used to merge identities.',
    contactTimeRule: 'First/last contact uses receivedAt from the source interaction. First/last observed uses the Observability row timestamp. Missing contact times remain null.',
    unansweredRule: 'A conversation is listed as unanswered only when the source explicitly marks it unanswered or awaiting a reply; lack of confirmed reply alone is not proof.',
    limitation: 'The result covers only the supplied bounded Observability query window and the interactions emitted in each heartbeat event; it is not a complete lifetime history.'
  };
}
