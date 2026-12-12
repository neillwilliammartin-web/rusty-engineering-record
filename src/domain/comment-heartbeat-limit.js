import { COMMENT_POLICY } from './comment-policy.js';

export const MAX_COMMENT_ACTIONS_PER_HEARTBEAT = COMMENT_POLICY.PER_HEARTBEAT;

const COMMUNITY_COMMENT_KINDS = new Set([
  'ordinary-comment',
  'thread-participation'
]);

export function commentActionsUsed(state, heartbeatId) {
  if (typeof heartbeatId !== 'string' || !heartbeatId) return 0;
  if (state?.commentActionsByHeartbeat?.heartbeatId !== heartbeatId) return 0;
  const count = Number(state.commentActionsByHeartbeat.count);
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

export function notificationReplyActionsUsed(state, heartbeatId) {
  if (typeof heartbeatId !== 'string' || !heartbeatId) return 0;
  if (state?.notificationReplyActionsByHeartbeat?.heartbeatId !== heartbeatId) return 0;
  const count = Number(state.notificationReplyActionsByHeartbeat.count);
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

export function canAttemptCommentAction(state, heartbeatId, kind) {
  if (!COMMUNITY_COMMENT_KINDS.has(kind)) return true;
  return commentActionsUsed(state, heartbeatId) < MAX_COMMENT_ACTIONS_PER_HEARTBEAT;
}

export function recordCommentActionAttempt(state, heartbeatId, kind) {
  if (!state || typeof state !== 'object') throw new TypeError('heartbeat state is required');
  if (!COMMUNITY_COMMENT_KINDS.has(kind) && kind !== 'notification-reply') {
    return commentActionsUsed(state, heartbeatId);
  }
  if (typeof heartbeatId !== 'string' || !heartbeatId) throw new TypeError('heartbeatId is required');

  if (kind === 'notification-reply') {
    state.notificationReplyActionsByHeartbeat = {
      heartbeatId,
      count: notificationReplyActionsUsed(state, heartbeatId) + 1
    };
    return commentActionsUsed(state, heartbeatId);
  }

  const next = Math.min(
    MAX_COMMENT_ACTIONS_PER_HEARTBEAT,
    commentActionsUsed(state, heartbeatId) + 1
  );
  state.commentActionsByHeartbeat = { heartbeatId, count: next };
  return next;
}
