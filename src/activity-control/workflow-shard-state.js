const SHARD_NAMES = Object.freeze(['am', 'midday', 'pm']);
const SHARDS_PER_DAY = 3;
const HEARTBEATS_PER_DAY = 48;
const HEARTBEATS_PER_SHARD = 16;
const MAX_CONTINUITY_BYTES = 131_072;

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function cloneJson(value, field) {
  let encoded;
  try {
    encoded = JSON.stringify(value);
  } catch {
    throw new Error('invalid-' + field);
  }
  if (typeof encoded !== 'string' || encoded.length > MAX_CONTINUITY_BYTES) {
    throw new Error('invalid-' + field);
  }
  return JSON.parse(encoded);
}

function containsSensitiveField(value) {
  if (Array.isArray(value)) return value.some(containsSensitiveField);
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, child]) =>
    /(?:api[_-]?key|token|secret|authorization|password|credential)/iu.test(key) ||
    containsSensitiveField(child));
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function addUtcDays(dayUtc, amount) {
  const timestamp = Date.parse(dayUtc + 'T00:00:00.000Z') + amount * 86_400_000;
  return new Date(timestamp).toISOString().slice(0, 10);
}

function isoTime(value, field) {
  const timestamp = Date.parse(value ?? '');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== value) {
    throw new Error('invalid-' + field);
  }
  return value;
}

function heartbeatIdForScheduledAt(scheduledAt) {
  return 'rusty-online-' + scheduledAt.replace(/[-:.TZ]/gu, '');
}

function slotForIndex(dayUtc, slotIndex) {
  if (!validDay(dayUtc) || !Number.isSafeInteger(slotIndex) ||
      slotIndex < 0 || slotIndex >= HEARTBEATS_PER_DAY) {
    throw new Error('invalid-heartbeat-slot');
  }
  const minute = slotIndex % 2 === 0 ? 15 : 45;
  const hour = Math.floor(slotIndex / 2);
  const scheduledAt = new Date(Date.parse(dayUtc + 'T00:00:00.000Z') +
    hour * 3_600_000 + minute * 60_000).toISOString();
  const shardIndex = Math.floor(slotIndex / HEARTBEATS_PER_SHARD);
  return {
    dayUtc,
    slotIndex,
    shardIndex,
    shardName: SHARD_NAMES[shardIndex],
    slotInShard: slotIndex % HEARTBEATS_PER_SHARD,
    scheduledAt,
    heartbeatId: heartbeatIdForScheduledAt(scheduledAt),
    workProfile: minute === 15 ? 'a' : 'b'
  };
}

export function getNaturalWorkflowHeartbeatSlot(scheduledAt) {
  if (typeof scheduledAt !== 'string') throw new Error('invalid-scheduled-at');
  const timestamp = Date.parse(scheduledAt);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== scheduledAt) {
    throw new Error('invalid-scheduled-at');
  }
  const date = new Date(timestamp);
  const minute = date.getUTCMinutes();
  if (![15, 45].includes(minute) || date.getUTCSeconds() !== 0 ||
      date.getUTCMilliseconds() !== 0) {
    throw new Error('not-a-natural-rusty-heartbeat-slot');
  }
  const slotIndex = date.getUTCHours() * 2 + (minute === 45 ? 1 : 0);
  return slotForIndex(date.toISOString().slice(0, 10), slotIndex);
}

export function getWorkflowShardSchedule(dayUtc) {
  if (!validDay(dayUtc)) throw new Error('invalid-day-utc');
  return SHARD_NAMES.map((name, shardIndex) => {
    const first = slotForIndex(dayUtc, shardIndex * HEARTBEATS_PER_SHARD);
    const last = slotForIndex(dayUtc, (shardIndex + 1) * HEARTBEATS_PER_SHARD - 1);
    return Object.freeze({
      name,
      shardIndex,
      heartbeatCount: HEARTBEATS_PER_SHARD,
      firstHeartbeatId: first.heartbeatId,
      firstScheduledAt: first.scheduledAt,
      lastHeartbeatId: last.heartbeatId,
      lastScheduledAt: last.scheduledAt,
      workflowId: 'rusty-shard:' + dayUtc + ':' + name
    });
  });
}

function validateDailyState(value, field = 'daily-state') {
  if (!isPlainObject(value)) throw new Error('invalid-' + field);
  const commentReplyCommitted = value.commentReplyCommitted;
  const postsCommitted = value.postsCommitted;
  if (!Number.isSafeInteger(commentReplyCommitted) || commentReplyCommitted < 0 ||
      commentReplyCommitted > 50 || !Number.isSafeInteger(postsCommitted) ||
      postsCommitted < 0 || postsCommitted > 5) {
    throw new Error('invalid-' + field + '-counts');
  }
  const heartbeatCounts = value.heartbeatCounts ?? [];
  if (!Array.isArray(heartbeatCounts) || heartbeatCounts.length > HEARTBEATS_PER_DAY) {
    throw new Error('invalid-' + field + '-heartbeat-counts');
  }
  const seen = new Set();
  const validatedCounts = heartbeatCounts.map(item => {
    const heartbeatId = item?.heartbeatId;
    const commentReplyCount = item?.commentReplyCount;
    if (typeof heartbeatId !== 'string' || !heartbeatId.startsWith('rusty-online-') ||
        !Number.isSafeInteger(commentReplyCount) || commentReplyCount < 0 ||
        commentReplyCount > 3 || seen.has(heartbeatId)) {
      throw new Error('invalid-' + field + '-heartbeat-count');
    }
    seen.add(heartbeatId);
    return { heartbeatId, commentReplyCount };
  });
  const aiAllowanceState = value.aiAllowanceState ?? null;
  if (aiAllowanceState !== null &&
      (!isPlainObject(aiAllowanceState) || containsSensitiveField(aiAllowanceState))) {
    throw new Error('invalid-' + field + '-ai-allowance');
  }
  return {
    commentReplyCommitted,
    postsCommitted,
    heartbeatCounts: validatedCounts,
    aiAllowanceState: aiAllowanceState === null ? null : cloneJson(aiAllowanceState, field + '-ai-allowance')
  };
}

function validateContinuityState(value, field = 'continuity-state') {
  if (!isPlainObject(value)) throw new Error('invalid-' + field);
  const unresolvedActions = value.unresolvedActions ?? [];
  const communityReservations = value.communityReservations ?? [];
  const aiReservations = value.aiReservations ?? [];
  if (![unresolvedActions, communityReservations, aiReservations].every(Array.isArray) ||
      unresolvedActions.length > 100 || communityReservations.length > 100 ||
      aiReservations.length > 200) {
    throw new Error('invalid-' + field + '-collections');
  }
  const safe = {
    unresolvedActions,
    communityReservations,
    aiReservations,
    lastPublicActionAt: value.lastPublicActionAt == null
      ? null : isoTime(value.lastPublicActionAt, 'last-public-action-at'),
    lastPostAttemptAt: value.lastPostAttemptAt == null
      ? null : isoTime(value.lastPostAttemptAt, 'last-post-attempt-at')
  };
  if (containsSensitiveField(safe)) throw new Error('sensitive-field-in-' + field);
  return cloneJson(safe, field);
}

function validateSeed(dayUtc, seed) {
  if (!isPlainObject(seed) || seed.verified !== true ||
      seed.postCountReadbackVerified !== true || seed.dayUtc !== dayUtc) {
    throw new Error('fresh-workflow-shard-seed-unverified');
  }
  const dailyState = validateDailyState(seed.dailyState, 'seed-daily-state');
  const continuityState = validateContinuityState(seed.continuityState ?? {}, 'seed-continuity-state');
  if (!dailyState.aiAllowanceState || dailyState.aiAllowanceState.verified !== true ||
      dailyState.aiAllowanceState.dayUtc !== dayUtc) {
    throw new Error('fresh-workflow-shard-ai-allowance-unverified');
  }
  if (continuityState.unresolvedActions.length > 0 ||
      continuityState.communityReservations.length > 0 ||
      continuityState.aiReservations.length > 0) {
    throw new Error('unresolved-actions-at-fresh-workflow-shard-seed');
  }
  return { dailyState, continuityState };
}

function validateState(state) {
  if (!isPlainObject(state) || state.version !== 1 || !validDay(state.dayUtc) ||
      !Number.isSafeInteger(state.shardIndex) || state.shardIndex < 0 ||
      state.shardIndex >= SHARDS_PER_DAY || state.shardName !== SHARD_NAMES[state.shardIndex] ||
      !Number.isSafeInteger(state.nextSlotInShard) || state.nextSlotInShard < 0 ||
      state.nextSlotInShard > HEARTBEATS_PER_SHARD ||
      !Array.isArray(state.bufferedEvents) || !Array.isArray(state.processedEvents) ||
      !Array.isArray(state.completedHeartbeatIds) || !Array.isArray(state.previousDayHeartbeatIds)) {
    throw new Error('invalid-workflow-shard-state');
  }
}

function normaliseEvent(event) {
  if (!isPlainObject(event)) throw new Error('invalid-heartbeat-event');
  const slot = getNaturalWorkflowHeartbeatSlot(event.scheduledAt);
  if (event.heartbeatId !== slot.heartbeatId || event.workProfile !== slot.workProfile) {
    throw new Error('heartbeat-event-identity-mismatch');
  }
  return {
    heartbeatId: slot.heartbeatId,
    scheduledAt: slot.scheduledAt,
    workProfile: slot.workProfile,
    slotIndex: slot.slotIndex,
    shardIndex: slot.shardIndex,
    slotInShard: slot.slotInShard
  };
}

function sameEvent(left, right) {
  return left.heartbeatId === right.heartbeatId &&
    left.scheduledAt === right.scheduledAt &&
    left.workProfile === right.workProfile &&
    left.slotIndex === right.slotIndex;
}

function reservedActionCounts(continuityState) {
  let commentReplies = 0;
  let posts = 0;
  for (const action of continuityState.unresolvedActions) {
    if (!isPlainObject(action)) throw new Error('invalid-unresolved-action');
    const kind = action.kind;
    const status = action.status;
    if (!['prepared', 'started', 'quarantined'].includes(status)) continue;
    if (['comment', 'reply', 'thread', 'ordinary-comment', 'notification-reply', 'thread-participation'].includes(kind)) {
      commentReplies += 1;
    } else if (kind === 'post') {
      posts += 1;
    }
  }
  return { commentReplies, posts };
}

function createState({
  dayUtc, shardIndex, dailyState, continuityState, previousHandoffId = null,
  completedHeartbeatIds = [], previousDayUtc = null, previousDayHeartbeatIds = []
}) {
  return {
    version: 1, dayUtc, shardIndex, shardName: SHARD_NAMES[shardIndex],
    workflowId: 'rusty-shard:' + dayUtc + ':' + SHARD_NAMES[shardIndex],
    nextSlotInShard: 0, bufferedEvents: [], processedEvents: [],
    completedHeartbeatIds: [...completedHeartbeatIds],
    previousDayUtc, previousDayHeartbeatIds: [...previousDayHeartbeatIds],
    dailyState: cloneJson(dailyState, 'daily-state'),
    continuityState: cloneJson(continuityState, 'continuity-state'),
    previousHandoffId
  };
}

export function createInitialWorkflowShardState({ dayUtc, seed } = {}) {
  if (!validDay(dayUtc)) throw new Error('invalid-day-utc');
  const validated = validateSeed(dayUtc, seed);
  return createState({ dayUtc, shardIndex: 0, ...validated });
}

export function bufferWorkflowHeartbeatEvent(state, event) {
  validateState(state);
  const normalized = normaliseEvent(event);
  const eventDayUtc = normalized.scheduledAt.slice(0, 10);
  if (eventDayUtc === state.previousDayUtc &&
      state.previousDayHeartbeatIds.includes(normalized.heartbeatId)) {
    return { status: 'duplicate-previous-day', state };
  }
  if (eventDayUtc === state.dayUtc && normalized.slotIndex < state.shardIndex * HEARTBEATS_PER_SHARD &&
      state.completedHeartbeatIds.includes(normalized.heartbeatId)) {
    return { status: 'duplicate-processed', state };
  }
  if (normalized.shardIndex !== state.shardIndex || eventDayUtc !== state.dayUtc) {
    throw new Error('heartbeat-event-outside-active-shard');
  }
  if (normalized.slotInShard < state.nextSlotInShard) {
    const processed = state.processedEvents.find(item => item.heartbeatId === normalized.heartbeatId);
    if (processed && sameEvent(processed, normalized)) {
      return { status: 'duplicate-processed', state };
    }
    throw new Error('conflicting-or-stale-heartbeat-event');
  }
  const existing = state.bufferedEvents.find(item => item.slotInShard === normalized.slotInShard);
  if (existing) {
    if (sameEvent(existing, normalized)) return { status: 'duplicate-buffered', state };
    throw new Error('conflicting-buffered-heartbeat-event');
  }
  const bufferedEvents = [...state.bufferedEvents, normalized]
    .sort((left, right) => left.slotInShard - right.slotInShard);
  return {
    status: normalized.slotInShard === state.nextSlotInShard ? 'ready' : 'buffered',
    state: { ...state, bufferedEvents }
  };
}

export function completeNextWorkflowHeartbeatEvent(state, outcome = {}) {
  validateState(state);
  if (!isPlainObject(outcome)) throw new Error('invalid-heartbeat-outcome');
  const event = state.bufferedEvents.find(item => item.slotInShard === state.nextSlotInShard);
  if (!event) return { status: 'waiting', state };
  const commentReplyStarts = outcome.commentReplyStarts ?? 0;
  const postsStarted = outcome.postsStarted ?? 0;
  const publicWrites = outcome.publicWrites ?? 0;
  const commentReplyCommitted = outcome.commentReplyCommitted ?? 0;
  const postsCommitted = outcome.postsCommitted ?? 0;
  for (const [value, max, field] of [
    [commentReplyStarts, 3, 'comment-reply-starts'],
    [postsStarted, 1, 'posts-started'],
    [publicWrites, 4, 'public-writes'],
    [commentReplyCommitted, 50, 'comment-reply-committed'],
    [postsCommitted, 5, 'posts-committed']
  ]) {
    if (!Number.isSafeInteger(value) || value < 0 || value > max) {
      throw new Error('invalid-heartbeat-' + field);
    }
  }
  if (publicWrites > commentReplyStarts + postsStarted) {
    throw new Error('heartbeat-outcome-exceeds-started-actions');
  }
  if (outcome.aiAllowanceState !== undefined &&
      (!isPlainObject(outcome.aiAllowanceState) || outcome.aiAllowanceState.verified !== true ||
        outcome.aiAllowanceState.dayUtc !== state.dayUtc)) {
    throw new Error('updated-workflow-shard-ai-allowance-unverified');
  }
  const dailyState = validateDailyState({
    ...state.dailyState,
    commentReplyCommitted: state.dailyState.commentReplyCommitted + commentReplyCommitted,
    postsCommitted: state.dailyState.postsCommitted + postsCommitted,
    heartbeatCounts: [
      ...state.dailyState.heartbeatCounts,
      { heartbeatId: event.heartbeatId, commentReplyCount: commentReplyStarts }
    ],
    ...(outcome.aiAllowanceState !== undefined
      ? { aiAllowanceState: outcome.aiAllowanceState } : {})
  }, 'updated-daily-state');
  const continuityState = outcome.continuityState === undefined
    ? cloneJson(state.continuityState, 'continuity-state')
    : validateContinuityState(outcome.continuityState, 'updated-continuity-state');
  const reserved = reservedActionCounts(continuityState);
  if (dailyState.commentReplyCommitted + reserved.commentReplies > 50 ||
      dailyState.postsCommitted + reserved.posts > 5) {
    throw new Error('workflow-shard-daily-cap-exceeded');
  }
  if (outcome.lastPublicActionAt !== undefined) {
    const next = outcome.lastPublicActionAt === null ? null
      : isoTime(outcome.lastPublicActionAt, 'last-public-action-at');
    if (state.continuityState.lastPublicActionAt !== null &&
        (next === null || Date.parse(next) < Date.parse(state.continuityState.lastPublicActionAt))) {
      throw new Error('workflow-shard-public-pacing-regressed');
    }
    continuityState.lastPublicActionAt = next;
  }
  if (outcome.lastPostAttemptAt !== undefined) {
    const next = outcome.lastPostAttemptAt === null ? null
      : isoTime(outcome.lastPostAttemptAt, 'last-post-attempt-at');
    if (state.continuityState.lastPostAttemptAt !== null &&
        (next === null || Date.parse(next) < Date.parse(state.continuityState.lastPostAttemptAt))) {
      throw new Error('workflow-shard-post-pacing-regressed');
    }
    continuityState.lastPostAttemptAt = next;
  }
  if (state.continuityState.lastPublicActionAt !== null &&
      (continuityState.lastPublicActionAt === null ||
        Date.parse(continuityState.lastPublicActionAt) < Date.parse(state.continuityState.lastPublicActionAt))) {
    throw new Error('workflow-shard-public-pacing-regressed');
  }
  if (state.continuityState.lastPostAttemptAt !== null &&
      (continuityState.lastPostAttemptAt === null ||
        Date.parse(continuityState.lastPostAttemptAt) < Date.parse(state.continuityState.lastPostAttemptAt))) {
    throw new Error('workflow-shard-post-pacing-regressed');
  }
  const processedEvents = [...state.processedEvents, {
    ...event,
    outcome: {
      commentReplyStarts,
      postsStarted,
      publicWrites,
      commentReplyCommitted,
      postsCommitted
    }
  }];
  const bufferedEvents = state.bufferedEvents.filter(item => item.heartbeatId !== event.heartbeatId);
  return {
    status: 'completed',
    event,
    state: {
      ...state,
      nextSlotInShard: state.nextSlotInShard + 1,
      bufferedEvents,
      processedEvents,
      completedHeartbeatIds: [...state.completedHeartbeatIds, event.heartbeatId],
      dailyState,
      continuityState
    }
  };
}

export function createWorkflowShardHandoff(state) {
  validateState(state);
  if (state.nextSlotInShard !== HEARTBEATS_PER_SHARD ||
      state.bufferedEvents.length !== 0 || state.processedEvents.length !== HEARTBEATS_PER_SHARD) {
    throw new Error('workflow-shard-handoff-incomplete');
  }
  const expectedIds = Array.from({ length: HEARTBEATS_PER_SHARD }, (_, index) =>
    slotForIndex(state.dayUtc, state.shardIndex * HEARTBEATS_PER_SHARD + index).heartbeatId);
  const processedIds = state.processedEvents.map(item => item.heartbeatId);
  if (JSON.stringify(processedIds) !== JSON.stringify(expectedIds)) {
    throw new Error('workflow-shard-handoff-slot-mismatch');
  }
  const expectedCompletedIds = Array.from({ length: (state.shardIndex + 1) * HEARTBEATS_PER_SHARD }, (_, index) =>
    slotForIndex(state.dayUtc, index).heartbeatId);
  if (JSON.stringify(state.completedHeartbeatIds) !== JSON.stringify(expectedCompletedIds)) {
    throw new Error('workflow-shard-handoff-completed-history-mismatch');
  }
  return {
    version: 1,
    handoffId: 'rusty-handoff:' + state.dayUtc + ':' + state.shardName,
    dayUtc: state.dayUtc,
    sourceShardIndex: state.shardIndex,
    sourceShardName: state.shardName,
    sourceWorkflowId: state.workflowId,
    completedSlotCount: HEARTBEATS_PER_SHARD,
    processedHeartbeatIds: processedIds,
    completedHeartbeatIds: [...state.completedHeartbeatIds],
    dailyState: cloneJson(state.dailyState, 'handoff-daily-state'),
    continuityState: cloneJson(state.continuityState, 'handoff-continuity-state')
  };
}

export function acceptWorkflowShardHandoff({ dayUtc, shardIndex, handoff, newDayAiAllowanceState = null } = {}) {
  if (!validDay(dayUtc) || !Number.isSafeInteger(shardIndex) ||
      shardIndex < 0 || shardIndex >= SHARDS_PER_DAY || !isPlainObject(handoff)) {
    throw new Error('invalid-workflow-shard-handoff');
  }
  const sourceShardIndex = handoff.sourceShardIndex;
  if (!Number.isSafeInteger(sourceShardIndex) || sourceShardIndex < 0 ||
      sourceShardIndex >= SHARDS_PER_DAY || handoff.sourceShardName !== SHARD_NAMES[sourceShardIndex] ||
      handoff.handoffId !== 'rusty-handoff:' + handoff.dayUtc + ':' + handoff.sourceShardName ||
      handoff.completedSlotCount !== HEARTBEATS_PER_SHARD ||
      handoff.sourceWorkflowId !== 'rusty-shard:' + handoff.dayUtc + ':' + handoff.sourceShardName ||
      !Array.isArray(handoff.processedHeartbeatIds) ||
      handoff.processedHeartbeatIds.length !== HEARTBEATS_PER_SHARD ||
      !Array.isArray(handoff.completedHeartbeatIds) ||
      handoff.completedHeartbeatIds.length !== (sourceShardIndex + 1) * HEARTBEATS_PER_SHARD) {
    throw new Error('invalid-workflow-shard-handoff');
  }
  const expectedIds = Array.from({ length: HEARTBEATS_PER_SHARD }, (_, index) =>
    slotForIndex(handoff.dayUtc, sourceShardIndex * HEARTBEATS_PER_SHARD + index).heartbeatId);
  if (JSON.stringify(handoff.processedHeartbeatIds) !== JSON.stringify(expectedIds)) {
    throw new Error('workflow-shard-handoff-slot-mismatch');
  }
  const expectedCompletedIds = Array.from({ length: (sourceShardIndex + 1) * HEARTBEATS_PER_SHARD }, (_, index) =>
    slotForIndex(handoff.dayUtc, index).heartbeatId);
  if (JSON.stringify(handoff.completedHeartbeatIds) !== JSON.stringify(expectedCompletedIds)) {
    throw new Error('workflow-shard-handoff-completed-history-mismatch');
  }
  const dailyState = validateDailyState(handoff.dailyState, 'handoff-daily-state');
  const continuityState = validateContinuityState(handoff.continuityState, 'handoff-continuity-state');
  const reserved = reservedActionCounts(continuityState);
  if (dailyState.commentReplyCommitted + reserved.commentReplies > 50 ||
      dailyState.postsCommitted + reserved.posts > 5) {
    throw new Error('workflow-shard-handoff-cap-exceeded');
  }

  if (handoff.dayUtc === dayUtc && sourceShardIndex + 1 === shardIndex) {
    if (newDayAiAllowanceState !== null) throw new Error('unexpected-new-day-ai-allowance');
    return createState({
      dayUtc,
      shardIndex,
      dailyState,
      continuityState,
      previousHandoffId: handoff.handoffId,
      completedHeartbeatIds: handoff.completedHeartbeatIds
    });
  }

  const expectedPreviousDay = addUtcDays(dayUtc, -1);
  if (shardIndex !== 0 || sourceShardIndex !== 2 || handoff.dayUtc !== expectedPreviousDay) {
    throw new Error('workflow-shard-handoff-day-or-order-mismatch');
  }
  if (!isPlainObject(newDayAiAllowanceState) || containsSensitiveField(newDayAiAllowanceState) ||
      newDayAiAllowanceState.verified !== true || newDayAiAllowanceState.dayUtc !== dayUtc) {
    throw new Error('new-day-ai-allowance-unverified');
  }
  const nextDayDailyState = {
    commentReplyCommitted: 0,
    postsCommitted: 0,
    heartbeatCounts: [],
    aiAllowanceState: cloneJson(newDayAiAllowanceState, 'new-day-ai-allowance')
  };
  return createState({
    dayUtc,
    shardIndex: 0,
    dailyState: nextDayDailyState,
    continuityState,
    previousHandoffId: handoff.handoffId,
    previousDayUtc: handoff.dayUtc,
    previousDayHeartbeatIds: handoff.completedHeartbeatIds
  });
}

export const WORKFLOW_SHARD_LIMITS = Object.freeze({
  shardsPerDay: SHARDS_PER_DAY,
  heartbeatsPerDay: HEARTBEATS_PER_DAY,
  heartbeatsPerShard: HEARTBEATS_PER_SHARD,
  shardNames: SHARD_NAMES
});
