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
        authoritative: true,
        visible: true,
        verified: true,
        verificationStatus: 'verified',
        remoteId: 'remote-comment-1',
        threadListed: true,
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'remote-comment-1', found: true, verified: true },
        evidence: 'exact public reply and rendered green badge found'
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
  assert.equal(observed.publicReadbackEvidence.authoritative, true);
  assert.equal(readbackInput.verificationAnswerSubmitted, undefined);
  assert.equal(readbackInput.responseBody, undefined);
  assert.equal(JSON.stringify(observed).includes(secretChallengeAnswer), false);
  assert.equal(JSON.stringify(observed).includes(privateResponseBody), false);
});

test('ordinary comment reads the exact source post before its public POST', async () => {
  const events = [];
  const intent = {
    id: 'workflow-source-post-preflight',
    idempotencyKey: 'moltbook:workflow-source-post-preflight',
    kind: 'ordinary-comment',
    sourceId: 'post-source-1',
    payload: { postId: 'post-source-1', text: 'A source-grounded comment.' }
  };
  const platform = {
    async readSourcePost(postId) {
      events.push(['source-read', postId]);
      return { available: true, postId, contentLength: 48 };
    },
    async submit() {
      events.push(['POST']);
      return { accepted: true, status: 201, remoteId: 'comment-source-1' };
    }
  };

  const result = await submitPublicActionWorkUnit({ platform, intent });

  assert.deepEqual(events, [
    ['source-read', 'post-source-1'],
    ['POST']
  ]);
  assert.equal(result.transportOutcome, 'accepted');
});

test('ordinary comment source-read failure is definitively not-sent and never POSTs', async () => {
  let publicPosts = 0;
  const platform = {
    async readSourcePost() {
      const error = new Error('source post unavailable');
      error.code = 'SOURCE_POST_READ_FAILED';
      error.notSent = true;
      throw error;
    },
    async submit() {
      publicPosts += 1;
      return { accepted: true, status: 201, remoteId: 'must-not-exist' };
    }
  };
  const result = await submitPublicActionWorkUnit({
    platform,
    intent: {
      id: 'workflow-source-post-failure',
      idempotencyKey: 'moltbook:workflow-source-post-failure',
      kind: 'ordinary-comment',
      sourceId: 'post-unavailable',
      payload: { postId: 'post-unavailable', text: 'A comment.' }
    }
  });

  assert.equal(result.transportOutcome, 'not-sent');
  assert.equal(result.submissionResult?.notSent, true);
  assert.equal(result.submissionResult?.reason, 'SOURCE_POST_READ_FAILED');
  assert.equal(publicPosts, 0);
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


test('durable submission marker is claimed before POST and stores a bounded receipt', async () => {
  const events = [];
  const intent = {
    id: 'workflow-public-action-marker-start',
    idempotencyKey: 'moltbook:workflow-public-action-marker-start',
    kind: 'notification-reply',
    sourceId: 'post-1',
    payload: { postId: 'post-1', parentCommentId: 'parent-1', text: 'A public reply.' }
  };
  let savedReceipt = null;
  const storage = {
    async savePublicActionPreparation(actionId, preparedAt, reservationId) {
      events.push('marker-prepare');
      assert.equal(actionId, intent.id);
      assert.equal(preparedAt, '2026-12-22T00:40:00.000Z');
      assert.equal(reservationId, 'usage-marker-1');
      return { status: 'prepared' };
    },
    async beginPublicActionSubmission(actionId, startedAt, reservationId) {
      events.push('marker-start');
      assert.equal(actionId, intent.id);
      assert.equal(startedAt, '2026-12-22T00:40:00.000Z');
      assert.equal(reservationId, 'usage-marker-1');
      return { status: 'started', submission: { actionId, state: 'started' } };
    },
    async savePublicActionSubmissionReceipt(actionId, receipt, savedAt) {
      events.push('receipt-save');
      assert.equal(actionId, intent.id);
      assert.equal(savedAt, '2026-12-22T00:40:00.000Z');
      savedReceipt = receipt;
      return true;
    }
  };
  const platform = {
    async submit() {
      events.push('POST');
      return {
        accepted: true, status: 201, remoteId: 'remote-marker-1',
        verificationStatus: 'verified', verified: true
      };
    }
  };
  const result = await submitPublicActionWorkUnit({
    platform, intent, storage,
    reservation: { id: 'usage-marker-1' },
    nowProvider: () => '2026-12-22T00:40:00.000Z'
  });
  assert.deepEqual(events, ['marker-prepare', 'marker-start', 'POST', 'receipt-save']);
  assert.equal(result.transportOutcome, 'accepted');
  assert.equal(result.submissionMarkerStatus, 'started');
  assert.equal(result.receiptSaved, true);
  assert.equal(savedReceipt.submissionResult.remoteId, 'remote-marker-1');
});

test('an already-started submission marker forces GET-only recovery without overwriting the first writer receipt', async () => {
  const events = [];
  const intent = {
    id: 'workflow-public-action-marker-replay',
    idempotencyKey: 'moltbook:workflow-public-action-marker-replay',
    kind: 'notification-reply',
    sourceId: 'post-1',
    payload: { postId: 'post-1', parentCommentId: 'parent-1', text: 'A public reply.' }
  };
  const storage = {
    async savePublicActionPreparation() {
      events.push('prepare-already-started');
      return { status: 'already-started' };
    },
    async beginPublicActionSubmission() {
      events.push('marker-already-started');
      return { status: 'already-started', submission: { actionId: intent.id, state: 'started' } };
    },
    async savePublicActionSubmissionReceipt() {
      events.push('receipt-save');
      throw new Error('the in-flight owner must retain receipt ownership');
    }
  };
  const platform = {
    async submit() {
      events.push('POST');
      throw new Error('a started marker must never submit again');
    }
  };
  const result = await submitPublicActionWorkUnit({
    platform, intent, storage,
    nowProvider: () => '2026-12-22T00:41:00.000Z'
  });
  assert.deepEqual(events, ['prepare-already-started', 'marker-already-started']);
  assert.equal(result.transportOutcome, 'unknown-before-recovery');
  assert.equal(result.submissionMarkerStatus, 'already-started');
  assert.equal(result.receiptSaved, false);
});

test('a saved submission receipt is reused without issuing another POST', async () => {
  let submissions = 0;
  const intent = {
    id: 'workflow-public-action-receipt-replay',
    idempotencyKey: 'moltbook:workflow-public-action-receipt-replay',
    kind: 'notification-reply',
    sourceId: 'post-1',
    payload: { postId: 'post-1', parentCommentId: 'parent-1', text: 'A public reply.' }
  };
  const storage = {
    async savePublicActionPreparation() {
      return { status: 'receipt-saved' };
    },
    async beginPublicActionSubmission() {
      return {
        status: 'receipt-saved',
        submission: {
          actionId: intent.id,
          state: 'receipt-saved',
          receipt: {
            transportOutcome: 'accepted',
            submissionResult: { accepted: true, status: 201, remoteId: 'saved-remote-id' }
          }
        }
      };
    },
    async savePublicActionSubmissionReceipt() {
      throw new Error('an existing receipt must be reused');
    }
  };
  const result = await submitPublicActionWorkUnit({
    platform: { async submit() { submissions += 1; } },
    intent, storage,
    nowProvider: () => '2026-12-22T00:42:00.000Z'
  });
  assert.equal(result.transportOutcome, 'accepted');
  assert.equal(result.submissionResult.remoteId, 'saved-remote-id');
  assert.equal(result.submissionMarkerStatus, 'receipt-saved');
  assert.equal(result.receiptSaved, true);
  assert.equal(submissions, 0);
});


test('public readback evidence preserves explicit false authority without inventing missing authority', async () => {
  const intent = {
    id: 'workflow-public-action-authority-false',
    idempotencyKey: 'moltbook:workflow-public-action-authority-false',
    kind: 'notification-reply',
    sourceId: 'post-1',
    payload: { postId: 'post-1', parentCommentId: 'parent-1', text: 'A public reply.' }
  };
  const observed = await readPublicActionWorkUnit({
    platform: { async readPublic() {
      return { available: true, authoritative: false, visible: false, verificationStatus: 'unknown' };
    } },
    intent,
    transportOutcome: 'accepted',
    nowProvider: () => '2026-12-22T00:30:02.000Z'
  });
  assert.equal(observed.publicReadbackEvidence.authoritative, false);
  const withoutAuthority = await readPublicActionWorkUnit({
    platform: { async readPublic() {
      return { available: true, visible: false, verificationStatus: 'unknown' };
    } },
    intent,
    transportOutcome: 'accepted',
    nowProvider: () => '2026-12-22T00:30:02.000Z'
  });
  assert.equal(Object.hasOwn(withoutAuthority.publicReadbackEvidence, 'authoritative'), false);
});
