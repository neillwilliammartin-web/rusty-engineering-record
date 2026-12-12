import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COMMENT_ACTIONS_PER_HEARTBEAT,
  canAttemptCommentAction,
  commentActionsUsed,
  notificationReplyActionsUsed,
  recordCommentActionAttempt
} from '../../src/domain/comment-heartbeat-limit.js';

test('five community comments per heartbeat do not consume the separate notification allowance', () => {
  const state = {};
  const heartbeatId = 'logical-heartbeat-1';

  assert.equal(MAX_COMMENT_ACTIONS_PER_HEARTBEAT, 5);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'thread-participation'), true);
  recordCommentActionAttempt(state, heartbeatId, 'thread-participation');
  recordCommentActionAttempt(state, heartbeatId, 'ordinary-comment');
  recordCommentActionAttempt(state, heartbeatId, 'thread-participation');
  recordCommentActionAttempt(state, heartbeatId, 'ordinary-comment');
  recordCommentActionAttempt(state, heartbeatId, 'thread-participation');

  assert.equal(commentActionsUsed(state, heartbeatId), 5);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'ordinary-comment'), false);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'thread-participation'), false);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'notification-reply'), true);

  recordCommentActionAttempt(state, heartbeatId, 'notification-reply');
  recordCommentActionAttempt(state, heartbeatId, 'notification-reply');
  assert.equal(commentActionsUsed(state, heartbeatId), 5);
  assert.equal(notificationReplyActionsUsed(state, heartbeatId), 2);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'notification-reply'), true);
});

test('community and notification heartbeat counters reset independently on a new logical heartbeat', () => {
  const state = {
    commentActionsByHeartbeat: { heartbeatId: 'old-heartbeat', count: 5 },
    notificationReplyActionsByHeartbeat: { heartbeatId: 'old-heartbeat', count: 2 }
  };
  assert.equal(commentActionsUsed(state, 'new-heartbeat'), 0);
  assert.equal(notificationReplyActionsUsed(state, 'new-heartbeat'), 0);
  assert.equal(canAttemptCommentAction(state, 'new-heartbeat', 'ordinary-comment'), true);
  assert.equal(canAttemptCommentAction(state, 'new-heartbeat', 'notification-reply'), true);
  recordCommentActionAttempt(state, 'new-heartbeat', 'notification-reply');
  assert.equal(commentActionsUsed(state, 'new-heartbeat'), 0);
  assert.equal(notificationReplyActionsUsed(state, 'new-heartbeat'), 1);
});
