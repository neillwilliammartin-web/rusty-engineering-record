import { COMMENT_POLICY } from './comment-policy.js';

export const MAX_COMMENT_ACTIONS_PER_HEARTBEAT = COMMENT_POLICY.PER_HEARTBEAT;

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

export function recordCommentActionAttempt(state, heartbeatId, kind, at = null) {
  if (!state || typeof state !== 'object') throw new TypeError('heartbeat state is required');
  if (!COMMENT_ACTION_KINDS.has(kind)) return commentActionsUsed(state, heartbeatId);
  if (typeof heartbeatId !== 'string' || !heartbeatId) throw new TypeError('heartbeatId is required');

  const communityCount = storedCount(state, 'commentActionsByHeartbeat', heartbeatId);
  const notificationCount = storedCount(state, 'notificationReplyActionsByHeartbeat', heartbeatId);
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
  const atMs = typeof at === 'string' ? Date.parse(at) : Number.NaN;
  if (Number.isFinite(atMs)) {
    const timestamp = new Date(atMs).toISOString();
    state.lastCommentLane = {
      dayUtc: timestamp.slice(0, 10),
      lane: kind === 'notification-reply' ? 'notification' : 'discussion',
      at: timestamp
    };
  }
  return commentActionsUsed(state, heartbeatId);
}
