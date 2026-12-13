import test from 'node:test';
import assert from 'node:assert/strict';
import * as actions from '../../src/domain/public-actions.js';

function makeIntent() {
  return actions.createPublicActionIntent({
    id: 'action-1',
    idempotencyKey: 'moltbook:post:1',
    kind: 'post',
    sourceId: 'slot-1',
    payload: { text: 'fresh', meta: { topic: 'daily life' } },
    createdAt: '2026-12-07T09:00:00.000Z'
  });
}

test('creates a deeply immutable intent before a public write', () => {
  assert.equal(typeof actions.createPublicActionIntent, 'function');
  const intent = makeIntent();
  assert.equal(intent.state, 'intent-saved');
  assert.equal(Object.isFrozen(intent), true);
  assert.equal(Object.isFrozen(intent.payload.meta), true);
});

test('only independent public readback proves a write is visible', () => {
  assert.equal(typeof actions.resolvePublicAction, 'function');
  assert.deepEqual(actions.resolvePublicAction(makeIntent(), 'accepted', 'visible'), {
    state: 'visible', retryable: false, reason: 'public-readback-confirmed'
  });
  assert.deepEqual(actions.resolvePublicAction(makeIntent(), 'accepted', 'not-visible'), {
    state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed'
  });
  assert.deepEqual(actions.resolvePublicAction(makeIntent(), 'timeout', 'unavailable'), {
    state: 'uncertain', retryable: false, reason: 'public-readback-unavailable'
  });
  assert.deepEqual(actions.resolvePublicAction(makeIntent(), 'accepted', 'visible-unverified'), {
    state: 'visible', retryable: false, reason: 'public-readback-confirmed-verification-pending'
  });
  const commentIntent = actions.createPublicActionIntent({
    id: 'action-comment-1', idempotencyKey: 'moltbook:comment:1', kind: 'ordinary-comment',
    sourceId: 'thread-1', payload: { text: 'comment' }, createdAt: '2026-12-07T09:00:00.000Z'
  });
  assert.deepEqual(actions.resolvePublicAction(commentIntent, 'accepted', 'visible-unverified'), {
    state: 'visible', retryable: false, reason: 'public-readback-confirmed-verification-pending'
  });
  assert.deepEqual(actions.resolvePublicAction(commentIntent, 'unknown-before-recovery', 'visible-unverified'), {
    state: 'visible', retryable: false, reason: 'public-readback-confirmed-verification-pending'
  });
  assert.deepEqual(actions.resolvePublicAction(commentIntent, 'unknown-before-recovery', 'unavailable'), {
    state: 'uncertain', retryable: false, reason: 'public-readback-unavailable'
  });
  assert.deepEqual(actions.resolvePublicAction(commentIntent, 'accepted', 'visible-parent-mismatch'), {
    state: 'uncertain', retryable: false, reason: 'public-comment-visible-but-parent-mismatch'
  });
  assert.deepEqual(actions.resolvePublicAction(commentIntent, 'unknown-before-recovery', 'visible-parent-mismatch'), {
    state: 'uncertain', retryable: false, reason: 'public-comment-visible-but-parent-mismatch'
  });
});

test('confirmed no-send may retry, but rejected and uncertain writes never auto-retry', () => {
  assert.deepEqual(actions.resolvePublicAction(makeIntent(), 'not-sent', 'not-visible'), {
    state: 'not-visible', retryable: true, reason: 'submission-not-sent'
  });
  assert.deepEqual(actions.resolvePublicAction(makeIntent(), 'rejected', 'not-visible'), {
    state: 'not-visible', retryable: false, reason: 'platform-rejected'
  });
});

test('an environment-disabled action is held without being counted as an attempt', () => {
  assert.deepEqual(actions.resolvePublicAction(makeIntent(), 'disabled', 'unavailable'), {
    state: 'not-visible', retryable: false, reason: 'public-actions-disabled'
  });
});

test('rejects malformed intents and unknown transport/readback states', () => {
  assert.throws(() => actions.createPublicActionIntent({ id: '', payload: {} }), /id/i);
  assert.throws(() => actions.resolvePublicAction(makeIntent(), 'unknown', 'visible'), /transport/i);
  assert.throws(() => actions.resolvePublicAction(makeIntent(), 'timeout', 'unknown'), /readback/i);
});
