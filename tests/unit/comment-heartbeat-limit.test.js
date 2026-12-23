import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COMMENT_ACTIONS_PER_HEARTBEAT,
  canAttemptCommentAction,
  commentActionsUsed,
  notificationReplyActionsUsed,
  recordCommentActionAttempt
} from '../../src/domain/comment-heartbeat-limit.js';

test('discussion comments and notification replies share a three-action heartbeat cap', () => {
  const state = {};
  const heartbeatId = 'logical-heartbeat-1';

  assert.equal(MAX_COMMENT_ACTIONS_PER_HEARTBEAT, 3);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'thread-participation'), true);
  recordCommentActionAttempt(state, heartbeatId, 'thread-participation');
  recordCommentActionAttempt(state, heartbeatId, 'ordinary-comment');
  assert.equal(commentActionsUsed(state, heartbeatId), 2);
  assert.equal(canAttemptCommentAction(state, heartbeatId, 'notification-reply'), true);

  recordCommentActionAttempt(state, heartbeatId, 'notification-reply');
  assert.equal(commentActionsUsed(state, heartbeatId), 3);
  assert.equal(notificationReplyActionsUsed(state, heartbeatId), 1);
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


test('comment attempts record the last served category for same-day fair rotation', () => {
  const state = {};
  recordCommentActionAttempt(state, 'hb-notification', 'notification-reply', '2026-12-23T10:00:00.000Z');
  assert.deepEqual(state.lastCommentLane, {
    dayUtc: '2026-12-23', lane: 'notification', at: '2026-12-23T10:00:00.000Z'
  });
  recordCommentActionAttempt(state, 'hb-discussion', 'thread-participation', '2026-12-23T10:30:00.000Z');
  assert.deepEqual(state.lastCommentLane, {
    dayUtc: '2026-12-23', lane: 'discussion', at: '2026-12-23T10:30:00.000Z'
  });
});
