import test from 'node:test';
import assert from 'node:assert/strict';
import {
  submitPublicActionWorkUnit,
  readPublicActionWorkUnit
} from '../../src/application/heartbeat-engine.js';

test('public submission checkpoint excludes challenge answers and raw response bodies', async () => {
  const secretChallengeAnswer = 'challenge-answer-must-not-enter-workflow-state';
  const privateResponseBody = 'private-response-body-must-not-enter-workflow-state';
  const intent = {
    id: 'workflow-public-action-sanitization',
    idempotencyKey: 'moltbook:workflow-public-action-sanitization',
    kind: 'notification-reply',
    sourceId: 'post-1',
    payload: { postId: 'post-1', parentCommentId: 'parent-1', text: 'A public reply.' }
  };
  let readbackInput = null;
  const platform = {
    async submit() {
      return {
        accepted: true,
        status: 201,
        remoteId: 'remote-comment-1',
        submittedAt: '2026-12-22T00:30:00.000Z',
        verificationRequired: true,
        verificationStatus: 'verified',
        verified: true,
        verificationAnswerSubmitted: secretChallengeAnswer,
        responseBody: { content: privateResponseBody },
        verificationFeedback: {
          statusCode: 422,
          error: 'Bearer feedback-token-must-not-leak',
          hint: 'API key=feedback-key-must-not-leak',
          message: 'The verification prompt was rejected.',
          raw: 'unapproved feedback field must be dropped'
        }
      };
    },
    async readPublic(_actionId, _intent, submissionResult) {
      readbackInput = submissionResult;
      return {
        available: true,
        visible: true,
        verified: true,
        verificationStatus: 'verified',
        remoteId: 'remote-comment-1',
        threadListed: true,
        readbackSource: 'authenticated-thread-comments',
        evidence: 'exact public reply found'
      };
    }
  };

  const submitted = await submitPublicActionWorkUnit({ platform, intent });
  assert.equal(submitted.transportOutcome, 'accepted');
  assert.deepEqual(submitted.submissionResult, {
    accepted: true,
    status: 201,
    remoteId: 'remote-comment-1',
    submittedAt: '2026-12-22T00:30:00.000Z',
    verificationRequired: true,
    verificationStatus: 'verified',
    verified: true,
    verificationFeedback: {
      statusCode: 422,
      error: 'Bearer [redacted]',
      hint: 'API key [redacted]',
      message: 'The verification prompt was rejected.'
    }
  });
  assert.equal(JSON.stringify(submitted).includes(secretChallengeAnswer), false);
  assert.equal(JSON.stringify(submitted).includes(privateResponseBody), false);

  const observed = await readPublicActionWorkUnit({
    platform,
    intent,
    submissionResult: submitted.submissionResult,
    transportOutcome: submitted.transportOutcome,
    nowProvider: () => '2026-12-22T00:30:02.000Z'
  });
  assert.equal(observed.publicReadback, 'visible');
  assert.equal(readbackInput.verificationAnswerSubmitted, undefined);
  assert.equal(readbackInput.responseBody, undefined);
  assert.equal(JSON.stringify(observed).includes(secretChallengeAnswer), false);
  assert.equal(JSON.stringify(observed).includes(privateResponseBody), false);
});

test('public submission checkpoint redacts bearer and API-key rejection details', async () => {
  const platform = {
    async submit() {
      return {
        accepted: false,
        status: 403,
        reason: 'Bearer do-not-leak-token API key=do-not-leak-key'
      };
    }
  };
  const result = await submitPublicActionWorkUnit({
    platform,
    intent: {
      id: 'workflow-public-action-redaction',
      idempotencyKey: 'moltbook:workflow-public-action-redaction',
      kind: 'notification-reply',
      sourceId: 'post-1',
      payload: { postId: 'post-1', text: 'A public reply.' }
    }
  });
  assert.equal(result.transportOutcome, 'rejected');
  assert.equal(result.submissionResult.reason, 'Bearer [redacted] API key [redacted]');
  assert.equal(JSON.stringify(result).includes('do-not-leak-token'), false);
  assert.equal(JSON.stringify(result).includes('do-not-leak-key'), false);
});
