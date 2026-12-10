var MAX_COMMENT_ACTIONS_PER_HEARTBEAT = 3;
var COMMUNITY_COMMENT_KINDS = /* @__PURE__ */ new Set([
  "ordinary-comment",
  "thread-participation"
]);
function commentActionsUsed(state, heartbeatId) {
  if (typeof heartbeatId !== "string" || !heartbeatId) return 0;
  if (state?.commentActionsByHeartbeat?.heartbeatId !== heartbeatId) return 0;
  const count2 = Number(state.commentActionsByHeartbeat.count);
  return Number.isFinite(count2) ? Math.max(0, Math.floor(count2)) : 0;
}
__name(commentActionsUsed, "commentActionsUsed");
function notificationReplyActionsUsed(state, heartbeatId) {
  if (typeof heartbeatId !== "string" || !heartbeatId) return 0;
  if (state?.notificationReplyActionsByHeartbeat?.heartbeatId !== heartbeatId) return 0;
  const count2 = Number(state.notificationReplyActionsByHeartbeat.count);
  return Number.isFinite(count2) ? Math.max(0, Math.floor(count2)) : 0;
}
__name(notificationReplyActionsUsed, "notificationReplyActionsUsed");
function canAttemptCommentAction(state, heartbeatId, kind) {
  if (!COMMUNITY_COMMENT_KINDS.has(kind)) return true;
  return commentActionsUsed(state, heartbeatId) < MAX_COMMENT_ACTIONS_PER_HEARTBEAT;
}
__name(canAttemptCommentAction, "canAttemptCommentAction");
function recordCommentActionAttempt(state, heartbeatId, kind) {
  if (!state || typeof state !== "object") throw new TypeError("heartbeat state is required");
  if (!COMMUNITY_COMMENT_KINDS.has(kind) && kind !== "notification-reply") {
    return commentActionsUsed(state, heartbeatId);
  }
  if (typeof heartbeatId !== "string" || !heartbeatId) throw new TypeError("heartbeatId is required");
  if (kind === "notification-reply") {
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
__name(recordCommentActionAttempt, "recordCommentActionAttempt");