import test from 'node:test';
import assert from 'node:assert/strict';
import * as actions from '../../src/domain/public-actions.js';
import { safePublicSubmissionResult } from '../../src/domain/public-action-submission.js';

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

test('profile attribution is internal intent metadata, not public payload', () => {
  const intent = actions.createPublicActionIntent({ id: 'profiled-comment', idempotencyKey: 'profiled-comment-key', kind: 'ordinary-comment', sourceId: 'thread-1', payload: { text: 'comment' }, createdAt: '2026-12-07T09:00:00.000Z', workProfile: 'b' });
  assert.equal(intent.workProfile, 'b'); assert.equal(intent.payload.workProfile, undefined);
  assert.throws(() => actions.createPublicActionIntent({ id: 'bad-profile', idempotencyKey: 'bad-profile-key', kind: 'ordinary-comment', sourceId: 'thread-1', payload: { text: 'comment' }, createdAt: '2026-12-07T09:00:00.000Z', workProfile: 'all' }), /workProfile/u);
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
    state: 'uncertain', retryable: false, reason: 'public-readback-confirmed-verification-pending'
  });
  const commentIntent = actions.createPublicActionIntent({
    id: 'action-comment-1', idempotencyKey: 'moltbook:comment:1', kind: 'ordinary-comment',
    sourceId: 'thread-1', payload: { text: 'comment' }, createdAt: '2026-12-07T09:00:00.000Z'
  });
  assert.deepEqual(actions.resolvePublicAction(commentIntent, 'accepted', 'visible-unverified'), {
    state: 'uncertain', retryable: false, reason: 'public-readback-confirmed-verification-pending'
  });
  assert.deepEqual(actions.resolvePublicAction(commentIntent, 'unknown-before-recovery', 'visible-unverified'), {
    state: 'uncertain', retryable: false, reason: 'public-readback-confirmed-verification-pending'
  });
  assert.deepEqual(actions.resolvePublicAction(commentIntent, 'unknown-before-recovery', 'unavailable'), {
    state: 'uncertain', retryable: false, reason: 'public-readback-unavailable'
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


test('safe public submission receipts retain only bounded verification failure codes', () => {
  const safe = safePublicSubmissionResult({
    accepted: true,
    verificationAttemptCount: 4,
    verificationFailureCodes: [
      'operand-dimensions-conflict',
      'force-direction-ambiguous',
      'operand-dimensions-conflict',
      'Bearer-secret',
      'UPPER CASE',
      'x'.repeat(80)
    ],
    challengeText: 'Never persist challenge text.',
    verificationAttempts: [{ answer: 'Never persist an answer.' }]
  });
  assert.deepEqual(safe.verificationFailureCodes, [
    'operand-dimensions-conflict',
    'force-direction-ambiguous'
  ]);
  assert.equal(safe.challengeText, undefined);
  assert.equal(safe.verificationAttempts, undefined);
});
