import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COMMENT_ACTIONS_PER_HEARTBEAT,
  canAttemptCommentAction,
  commentActionsUsed,
  notificationReplyActionsUsed,
  recordCommentActionAttempt
} from '../../src/domain/comment-heartbeat-limit.js';

test('comment actions have no artificial three-per-heartbeat throttle below the shared 50/day ceiling', () => {
  const state = {};
  const heartbeatId = 'logical-heartbeat-1';

  assert.equal(MAX_COMMENT_ACTIONS_PER_HEARTBEAT, 50);
  for (let index = 0; index < 49; index += 1) {
    recordCommentActionAttempt(state, heartbeatId, index % 2 ? 'thread-participation' : 'notification-reply');
  }
  assert.equal(commentActionsUsed(state, heartbeatId), 49);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'notification-reply'), true);
  recordCommentActionAttempt(state, heartbeatId, 'notification-reply');
  assert.equal(commentActionsUsed(state, heartbeatId), 50);
  assert.equal(notificationReplyActionsUsed(state, heartbeatId), 25);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'ordinary-comment'), false);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'thread-participation'), false);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'notification-reply'), false);
});

test('shared comment action count resets on a new logical heartbeat', () => {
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
});
