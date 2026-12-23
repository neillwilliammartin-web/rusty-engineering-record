import { COMMENT_POLICY } from './comment-policy.js';

export const MAX_COMMENT_ACTIONS_PER_HEARTBEAT = COMMENT_POLICY.PER_HEARTBEAT;

const COMMENT_PACING_INTERVAL_MS = 30 * 60_000;
const UTC_DAY_MS = 24 * 60 * 60_000;

export function dailyCommentPacingAllowance(now, limit = COMMENT_POLICY.PER_DAY) {
  const atMs = Date.parse(now ?? '');
  if (!Number.isFinite(atMs) || !Number.isSafeInteger(limit) || limit < 0) {
    throw new TypeError('comment pacing requires a valid time and non-negative daily limit');
  }
  const dayStartMs = Date.parse(new Date(atMs).toISOString().slice(0, 10) + 'T00:00:00.000Z');
  const elapsedMs = Math.min(UTC_DAY_MS, Math.max(0, atMs - dayStartMs));
  return Math.min(limit, Math.floor(((elapsedMs + COMMENT_PACING_INTERVAL_MS) * limit) / UTC_DAY_MS));
}

export function lastCommentCategoryForUtcDate(state, utcDate) {
  const category = state?.lastCommentCategoryByUtcDate?.[utcDate];
  return category === 'notification' || category === 'discussion' ? category : null;
}

const COMMUNITY_COMMENT_KINDS = new Set([
  'ordinary-comment',
  'thread-participation'
]);
const COMMENT_ACTION_KINDS = new Set([...COMMUNITY_COMMENT_KINDS, 'notification-reply']);

function storedCount(state, key, heartbeatId) {
  if (state?.[key]?.heartbeatId !== heartbeatId) return 0;
  const count = Number(state[key].count);
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

export function commentActionsUsed(state, heartbeatId) {
  if (typeof heartbeatId !== 'string' || !heartbeatId) return 0;
  return storedCount(state, 'commentActionsByHeartbeat', heartbeatId) +
    storedCount(state, 'notificationReplyActionsByHeartbeat', heartbeatId);
}

export function notificationReplyActionsUsed(state, heartbeatId) {
  if (typeof heartbeatId !== 'string' || !heartbeatId) return 0;
  return storedCount(state, 'notificationReplyActionsByHeartbeat', heartbeatId);
}

export function canAttemptCommentAction(state, heartbeatId, kind) {
  if (!COMMENT_ACTION_KINDS.has(kind)) return true;
  return commentActionsUsed(state, heartbeatId) < MAX_COMMENT_ACTIONS_PER_HEARTBEAT;
}

export function recordCommentActionAttempt(state, heartbeatId, kind, utcDate = null) {
  if (!state || typeof state !== 'object') throw new TypeError('heartbeat state is required');
  if (!COMMENT_ACTION_KINDS.has(kind)) return commentActionsUsed(state, heartbeatId);
  if (typeof heartbeatId !== 'string' || !heartbeatId) throw new TypeError('heartbeatId is required');

  const communityCount = storedCount(state, 'commentActionsByHeartbeat', heartbeatId);
  const notificationCount = storedCount(state, 'notificationReplyActionsByHeartbeat', heartbeatId);
  const category = kind === 'notification-reply' ? 'notification' : 'discussion';
  if (typeof utcDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(utcDate) &&
      Number.isFinite(Date.parse(utcDate + 'T00:00:00.000Z'))) {
    state.lastCommentCategoryByUtcDate ??= {};
    state.lastCommentCategoryByUtcDate[utcDate] = category;
  }
  if (kind === 'notification-reply') {
    state.notificationReplyActionsByHeartbeat = {
      heartbeatId,
      count: Math.min(MAX_COMMENT_ACTIONS_PER_HEARTBEAT - communityCount, notificationCount + 1)
    };
  } else {
    state.commentActionsByHeartbeat = {
      heartbeatId,
      count: Math.min(MAX_COMMENT_ACTIONS_PER_HEARTBEAT - notificationCount, communityCount + 1)
    };
  }
  return commentActionsUsed(state, heartbeatId);
}
