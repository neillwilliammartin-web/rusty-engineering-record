import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COMMENT_ACTIONS_PER_HEARTBEAT,
  canAttemptCommentAction,
  commentActionsUsed,
  notificationReplyActionsUsed,
  recordCommentActionAttempt
} from '../../src/domain/comment-heartbeat-limit.js';

test('three public comment actions per heartbeat are shared across community and notification replies', () => {
  const state = {};
  const heartbeatId = 'logical-heartbeat-1';

  assert.equal(MAX_COMMENT_ACTIONS_PER_HEARTBEAT, 3);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'thread-participation'), true);
  recordCommentActionAttempt(state, heartbeatId, 'thread-participation');
  recordCommentActionAttempt(state, heartbeatId, 'notification-reply');
  recordCommentActionAttempt(state, heartbeatId, 'ordinary-comment');

  assert.equal(commentActionsUsed(state, heartbeatId), 3);
  assert.equal(notificationReplyActionsUsed(state, heartbeatId), 1);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'ordinary-comment'), false);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'thread-participation'), false);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'notification-reply'), false);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'follow-agent'), true);
});

test('shared comment count resets on a new logical heartbeat while retaining separate notification diagnostics', () => {
  const state = {
    commentActionsByHeartbeat: { heartbeatId: 'old-heartbeat', count: 2 },
    notificationReplyActionsByHeartbeat: { heartbeatId: 'old-heartbeat', count: 1 }
  };
  assert.equal(commentActionsUsed(state, 'new-heartbeat'), 0);
  assert.equal(notificationReplyActionsUsed(state, 'new-heartbeat'), 0);
  assert.equal(canAttemptCommentAction(state, 'new-heartbeat', 'ordinary-comment'), true);
  assert.equal(canAttemptCommentAction(state, 'new-heartbeat', 'notification-reply'), true);

  recordCommentActionAttempt(state, 'new-heartbeat', 'notification-reply');
  assert.equal(commentActionsUsed(state, 'new-heartbeat'), 1);
  assert.equal(notificationReplyActionsUsed(state, 'new-heartbeat'), 1);
  recordCommentActionAttempt(state, 'new-heartbeat', 'ordinary-comment');
  assert.equal(commentActionsUsed(state, 'new-heartbeat'), 2);
  assert.equal(notificationReplyActionsUsed(state, 'new-heartbeat'), 1);
});
