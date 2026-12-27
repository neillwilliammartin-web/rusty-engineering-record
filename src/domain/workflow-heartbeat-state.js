function laterWorkflowStateTimestamp(current, candidate) {
  if (typeof candidate !== 'string') return current;
  const candidateMs = Date.parse(candidate);
  if (!Number.isFinite(candidateMs)) return current;
  const currentMs = typeof current === 'string' ? Date.parse(current) : NaN;
  return !Number.isFinite(currentMs) || candidateMs > currentMs ? candidate : current;
}

function mergeWorkflowHeartbeatCounter(current, candidate, heartbeatId, historyCount = 0) {
  const candidateCount = candidate?.heartbeatId === heartbeatId
    ? Number(candidate.count) : 0;
  const safeCandidateCount = Number.isSafeInteger(candidateCount) && candidateCount >= 0
    ? candidateCount : 0;
  const currentCount = current?.heartbeatId === heartbeatId &&
    Number.isSafeInteger(current.count) && current.count >= 0 ? current.count : 0;
  const safeHistoryCount = Number.isSafeInteger(historyCount) && historyCount >= 0
    ? historyCount : 0;
  const mergedCount = Math.max(currentCount, safeCandidateCount, safeHistoryCount);
  return mergedCount > currentCount
    ? { heartbeatId, count: mergedCount }
    : current;
}

function countAttemptedWorkflowActions(history, allowedKinds) {
  if (!Array.isArray(history)) return 0;
  const attemptedActionIds = new Set();
  for (const item of history) {
    const actionId = typeof item?.actionId === 'string' ? item.actionId : item?.jobId;
    const actionKind = item?.actionKind ?? item?.kind;
    const hasPublicWrite = Number.isSafeInteger(item?.publicWrites) && item.publicWrites > 0;
    if (typeof actionId !== 'string' || !actionId.trim() ||
        !allowedKinds.has(actionKind) ||
        (item?.attempted !== true && !hasPublicWrite)) continue;
    attemptedActionIds.add(actionId);
  }
  return attemptedActionIds.size;
}

/**
 * Merge the latest in-Workflow mutable heartbeat state into a fresh D1 read.
 * D1 remains authoritative for the active-run lease; counters use max-not-add
 * so replaying a durable Workflow step cannot double-count a public action.
 */
export function mergeWorkflowPublicActionHeartbeatState(persistedState, workflowState, heartbeatId, publicActionHistory = []) {
  if (!persistedState || persistedState.activeRun?.runId !== heartbeatId ||
      !workflowState || workflowState.activeRun?.runId !== heartbeatId) {
    return persistedState;
  }

  const merged = { ...persistedState };
  const lastPublicWriteAt = laterWorkflowStateTimestamp(
    persistedState.lastPublicWriteAt, workflowState.lastPublicWriteAt
  );
  if (lastPublicWriteAt !== persistedState.lastPublicWriteAt) {
    merged.lastPublicWriteAt = lastPublicWriteAt;
  }
  const lastPostAttemptAt = laterWorkflowStateTimestamp(
    persistedState.lastPostAttemptAt, workflowState.lastPostAttemptAt
  );
  if (lastPostAttemptAt !== persistedState.lastPostAttemptAt) {
    merged.lastPostAttemptAt = lastPostAttemptAt;
  }

  const candidateLane = workflowState.lastCommentLane;
  const persistedLane = persistedState.lastCommentLane;
  const candidateLaneAt = Date.parse(candidateLane?.at ?? '');
  const persistedLaneAt = Date.parse(persistedLane?.at ?? '');
  if (candidateLane && ['notification', 'discussion'].includes(candidateLane.lane) &&
      typeof candidateLane.dayUtc === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(candidateLane.dayUtc) &&
      Number.isFinite(candidateLaneAt) &&
      (!Number.isFinite(persistedLaneAt) || candidateLaneAt >= persistedLaneAt)) {
    merged.lastCommentLane = {
      dayUtc: candidateLane.dayUtc,
      lane: candidateLane.lane,
      at: new Date(candidateLaneAt).toISOString()
    };
  }

  const workflowReadbackSlots = workflowState.postCountReadbackSlotAtByUtcDate;
  if (workflowReadbackSlots && typeof workflowReadbackSlots === 'object' &&
      !Array.isArray(workflowReadbackSlots)) {
    const slots = { ...(persistedState.postCountReadbackSlotAtByUtcDate ?? {}) };
    const statuses = { ...(persistedState.postCountReadbackStatusByUtcDate ?? {}) };
    for (const [utcDate, slotAt] of Object.entries(workflowReadbackSlots)) {
      if (!/^\d{4}-\d{2}-\d{2}$/u.test(utcDate) ||
          typeof slotAt !== 'string' || !Number.isFinite(Date.parse(slotAt))) continue;
      const persistedSlotAt = slots[utcDate];
      if (typeof persistedSlotAt !== 'string' || slotAt > persistedSlotAt) {
        slots[utcDate] = new Date(Date.parse(slotAt)).toISOString();
        const status = workflowState.postCountReadbackStatusByUtcDate?.[utcDate];
        if (['available', 'unavailable'].includes(status)) statuses[utcDate] = status;
      }
    }
    merged.postCountReadbackSlotAtByUtcDate = slots;
    merged.postCountReadbackStatusByUtcDate = statuses;
  }

  if (workflowState.postCountByUtcDate &&
      typeof workflowState.postCountByUtcDate === 'object' &&
      !Array.isArray(workflowState.postCountByUtcDate)) {
    const postCounts = { ...(persistedState.postCountByUtcDate ?? {}) };
    for (const [utcDate, count] of Object.entries(workflowState.postCountByUtcDate)) {
      if (typeof utcDate !== 'string' || utcDate.length !== 10 ||
          utcDate[4] !== '-' || utcDate[7] !== '-' ||
          !Number.isFinite(Date.parse(utcDate + 'T00:00:00Z')) ||
          !Number.isSafeInteger(count) || count < 0) continue;
      const previous = Number.isSafeInteger(postCounts[utcDate]) && postCounts[utcDate] >= 0
        ? postCounts[utcDate] : 0;
      postCounts[utcDate] = Math.max(previous, count);
    }
    merged.postCountByUtcDate = postCounts;
  }

  const commentHistoryCount = countAttemptedWorkflowActions(
    publicActionHistory,
    new Set(['ordinary-comment', 'thread-participation'])
  );
  const commentActions = mergeWorkflowHeartbeatCounter(
    persistedState.commentActionsByHeartbeat,
    workflowState.commentActionsByHeartbeat,
    heartbeatId,
    commentHistoryCount
  );
  if (commentActions !== persistedState.commentActionsByHeartbeat) {
    merged.commentActionsByHeartbeat = commentActions;
  }

  const notificationReplyHistoryCount = countAttemptedWorkflowActions(
    publicActionHistory,
    new Set(['notification-reply'])
  );
  const notificationReplyActions = mergeWorkflowHeartbeatCounter(
    persistedState.notificationReplyActionsByHeartbeat,
    workflowState.notificationReplyActionsByHeartbeat,
    heartbeatId,
    notificationReplyHistoryCount
  );
  if (notificationReplyActions !== persistedState.notificationReplyActionsByHeartbeat) {
    merged.notificationReplyActionsByHeartbeat = notificationReplyActions;
  }

  if (Object.prototype.hasOwnProperty.call(workflowState, 'notificationReplyDailyLimitHold') &&
      workflowState.notificationReplyDailyLimitHold === null) {
    merged.notificationReplyDailyLimitHold = null;
  }

  return merged;
}
