const text = value => typeof value === 'string' && value.trim() ? value.trim() : null;
const timestamp = value => {
  const parsed = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
};
const dateOrder = value => value ? Date.parse(value) : Number.POSITIVE_INFINITY;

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
  if (/unanswered/u.test(status)) return 1;
  return 0;
}

/**
 * Aggregate already-normalised recentInteractions from bounded Workers Observability
 * heartbeat events. This function performs no network, D1, KV or Cloudflare calls.
 *
 * Each heartbeat input is { heartbeatId, observedAt, recentInteractions,
 * recentInteractionsOmitted }. observedAt must come from the Observability row timestamp.
 */
export function aggregateObservabilitySocialPulse(heartbeats, {
  from = null, to = null, queryTruncated = false, historyLimitReached = false
} = {}) {
  if (!Array.isArray(heartbeats)) throw new TypeError('heartbeats must be an array');
  const deduplicated = new Map();
  let nonDeduplicableRecords = 0;
  let observedRecordCount = 0;
  let omittedInteractions = 0;
  let heartbeatsWithSocialPulse = 0;

  for (const heartbeat of heartbeats) {
    if (!heartbeat || typeof heartbeat !== 'object') continue;
    const heartbeatId = text(heartbeat.heartbeatId);
    const observedAt = timestamp(heartbeat.observedAt);
    const interactions = Array.isArray(heartbeat.recentInteractions) ? heartbeat.recentInteractions : [];
    if (interactions.length || Number(heartbeat.recentInteractionsOmitted) > 0) heartbeatsWithSocialPulse += 1;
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
        contentPreview: text(item?.contentPreview)?.slice(0, 500) ?? null,
        heartbeatId
      };
      const existing = deduplicated.get(key);
      if (!existing) {
        deduplicated.set(key, {
          ...observed,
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
      } else if (!existing.actorId && observed.actorId) {
        existing.actorId = observed.actorId;
      }
      if (!existing.actorName && observed.actorName) existing.actorName = observed.actorName;
      if (!existing.postId && observed.postId) existing.postId = observed.postId;
      if (!existing.commentId && observed.commentId) existing.commentId = observed.commentId;
      if (!existing.parentCommentId && observed.parentCommentId) existing.parentCommentId = observed.parentCommentId;
      if (!existing.contentPreview && observed.contentPreview) existing.contentPreview = observed.contentPreview;
      if (replyRank(observed.replyStatus) > replyRank(existing.replyStatus)) existing.replyStatus = observed.replyStatus;
      if (observed.observedAt && (!existing.firstObservedAt || dateOrder(observed.observedAt) < dateOrder(existing.firstObservedAt))) {
        existing.firstObservedAt = observed.observedAt;
      }
      if (observed.observedAt && (!existing.lastObservedAt || dateOrder(observed.observedAt) > dateOrder(existing.lastObservedAt))) {
        existing.lastObservedAt = observed.observedAt;
      }
    }
  }

  const interactions = [...deduplicated.values()].sort((a, b) =>
    dateOrder(a.firstObservedAt) - dateOrder(b.firstObservedAt) || a.key.localeCompare(b.key));
  const byActor = new Map();
  for (const item of interactions) {
    if (!item.actorId || item.actorIdentityConflict) continue;
    const actor = byActor.get(item.actorId) ?? {
      actorId: item.actorId, actorName: item.actorName ?? item.actorId,
      interactions: 0, firstObservedAt: item.firstObservedAt, lastObservedAt: item.lastObservedAt,
      heartbeatIds: new Set(), interactionKeys: []
    };
    actor.interactions += 1;
    if (item.firstObservedAt && (!actor.firstObservedAt || dateOrder(item.firstObservedAt) < dateOrder(actor.firstObservedAt))) actor.firstObservedAt = item.firstObservedAt;
    if (item.lastObservedAt && (!actor.lastObservedAt || dateOrder(item.lastObservedAt) > dateOrder(actor.lastObservedAt))) actor.lastObservedAt = item.lastObservedAt;
    for (const id of item.heartbeatIds) actor.heartbeatIds.add(id);
    actor.interactionKeys.push(item.key);
    if (item.actorName) actor.actorName = item.actorName;
    byActor.set(item.actorId, actor);
  }

  const actors = [...byActor.values()]
    .map(actor => ({ ...actor, heartbeatIds: [...actor.heartbeatIds].sort() }))
    .sort((a, b) => b.interactions - a.interactions || a.actorId.localeCompare(b.actorId));
  const identityUnverifiedInteractions = interactions
    .filter(item => !item.actorId || item.actorIdentityConflict)
    .map(item => ({
      eventId: item.eventId, notificationId: item.notificationId,
      actorName: item.actorName, identityStatus: item.actorIdentityConflict ? 'conflicting_actor_ids' : 'actor_id_not_supplied',
      firstObservedAt: item.firstObservedAt, lastObservedAt: item.lastObservedAt
    }));
  const coverageStatus = queryTruncated || historyLimitReached || omittedInteractions > 0 ||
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
    interactions,
    actors,
    repeatActors: actors.filter(actor => actor.interactions > 1),
    identityUnverifiedInteractions,
    identityRule: 'Accounts are grouped only by stable actorId. Display names are labels and are never used to merge identities.',
    limitation: 'The result covers only the supplied bounded Observability query window and the interactions emitted in each heartbeat event; it is not a complete lifetime history.'
  };
}
