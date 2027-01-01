import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreparedSubmission, transitionSubmission } from '../../src/activity-control/submission-protocol.js';

const at = '2027-01-01T18:00:00.000Z';
const identity = {
  dayUtc: '2027-01-01', profile: 'a', actionId: 'no-send-sanitize-1',
  jobId: 'no-send-job-1', idempotencyKey: 'no-send-idem-1',
  kind: 'ordinary-comment', targetId: 'post-1',
  contentHash: 'b'.repeat(64), reservationId: 'comment-reservation-1'
};

test('pre-submit no-send stores only the D1 fields needed for exact reconciliation', () => {
  const prepared = createPreparedSubmission(identity, { commandId: 'prepare-1', at });
  const transitioned = transitionSubmission(prepared, {
    type: 'record-no-send', commandId: 'no-send-1', at,
    transportOutcome: 'not-sent',
    reason: 'logical-heartbeat-deadline-before-public-submit',
    outcome: {
      actionId: identity.actionId,
      idempotencyKey: identity.idempotencyKey,
      transportOutcome: 'not-sent',
      publicReadback: 'not-visible',
      publicReadbackEvidence: { available: false, visible: false, rawBody: 'secret' },
      submissionEvidence: { usageReservationId: identity.reservationId, responseBody: 'secret' },
      resolution: { state: 'not-visible', retryable: true, challengeAnswer: 'secret' },
      recordedAt: at,
      apiKey: 'secret',
      challengeAnswer: 'secret'
    }
  });
  const saved = transitioned.state.events.at(-1).outcome;
  assert.deepEqual(Object.keys(saved).sort(), [
    'actionId', 'idempotencyKey', 'publicReadback', 'publicReadbackEvidence',
    'recordedAt', 'resolution', 'submissionEvidence', 'transportOutcome'
  ]);
  assert.deepEqual(saved.publicReadbackEvidence, { available: false, visible: false });
  assert.deepEqual(saved.submissionEvidence, { usageReservationId: identity.reservationId });
  assert.deepEqual(saved.resolution, { state: 'not-visible' });
  assert.equal(saved.apiKey, undefined);
  assert.equal(saved.challengeAnswer, undefined);
  assert.equal(transitioned.state.status, 'readback-saved');
  assert.equal(transitioned.result.postAllowed, false);
});

test('pre-submit no-send rejects free-form reason text and mismatched owner evidence', () => {
  const prepared = createPreparedSubmission(identity, { commandId: 'prepare-1', at });
  const outcome = {
    actionId: identity.actionId, idempotencyKey: identity.idempotencyKey,
    transportOutcome: 'not-sent', publicReadback: 'not-visible',
    publicReadbackEvidence: { available: false, visible: false },
    submissionEvidence: { usageReservationId: identity.reservationId },
    resolution: { state: 'not-visible' }, recordedAt: at
  };
  assert.throws(() => transitionSubmission(prepared, {
    type: 'record-no-send', commandId: 'unsafe-reason', at, transportOutcome: 'not-sent',
    reason: 'API key abc123 was missing', outcome
  }), /invalid-no-send-reason/);
  assert.throws(() => transitionSubmission(prepared, {
    type: 'record-no-send', commandId: 'wrong-owner', at, transportOutcome: 'not-sent',
    reason: 'logical-heartbeat-deadline-before-public-submit',
    outcome: { ...outcome, actionId: 'another-action' }
  }), /pre-submit-no-send-outcome-evidence-mismatch/);
});
