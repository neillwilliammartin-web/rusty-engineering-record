import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyWritingDraftOutcome } from '../../src/content/writing-reliability.js';

test('completed draft checks expose the 100 percent first-pass target and separate first-pass from repaired success', () => {
  const firstPass = classifyWritingDraftOutcome({
    accepted: true, text: 'A finished comment.', repairAttempts: 0
  }, 'comment');
  assert.equal(firstPass.sloEligible, true);
  assert.equal(firstPass.sloPass, true);
  assert.equal(firstPass.sloFirstPass, true);
  assert.equal(firstPass.sloRepairedPass, false);
  assert.equal(firstPass.sloTargetPercent, 100);

  const repaired = classifyWritingDraftOutcome({
    accepted: true, text: 'A repaired comment.', firstAttemptFailure: 'writing-quality-rejected', repairAttempts: 1
  }, 'comment');
  assert.equal(repaired.sloEligible, true);
  assert.equal(repaired.sloPass, true);
  assert.equal(repaired.sloFirstPass, false);
  assert.equal(repaired.sloRepairedPass, true);

  const rejected = classifyWritingDraftOutcome({
    accepted: false, reason: 'writing-quality-rejected',
    firstAttemptFailure: 'writing-quality-rejected',
    firstAttemptDiagnostics: { valid: false, reasons: ['editorial-score-below-threshold'] }
  }, 'comment');
  assert.equal(rejected.sloEligible, true);
  assert.equal(rejected.sloPass, false);
  assert.equal(rejected.sloTargetPercent, 100);

  const repairProviderFailure = classifyWritingDraftOutcome({
    accepted: false, reason: 'ai-provider-unavailable',
    firstAttemptDiagnostics: { valid: false, reasons: ['editorial-score-below-threshold'] }
  }, 'comment');
  assert.equal(repairProviderFailure.sloEligible, true,
    'the completed first-pass rejection remains in the denominator even if repair later fails technically');
  assert.equal(repairProviderFailure.sloPass, false);
  assert.equal(repairProviderFailure.outcomeClass, 'quality-failure');

  const safeSkip = classifyWritingDraftOutcome({
    accepted: false, reason: 'no-worthy-contribution'
  }, 'comment');
  assert.equal(safeSkip.sloEligible, false);
  assert.equal(safeSkip.outcomeClass, 'skipped');

  const providerFailure = classifyWritingDraftOutcome({
    accepted: false, reason: 'ai-provider-unavailable'
  }, 'comment');
  assert.equal(providerFailure.sloEligible, false);
  assert.equal(providerFailure.outcomeClass, 'technical-failure');
});

test('output-limit diagnostics without a completed quality review stay technical and out of the draft SLO', () => {
  const result = classifyWritingDraftOutcome({
    accepted: false,
    reason: 'ai-response-output-limited',
    firstAttemptDiagnostics: { reasons: ['output-limit'] },
    repairAttempts: 0
  }, 'comment');
  assert.equal(result.candidateProduced, true);
  assert.equal(result.qualityCheckCompleted, false);
  assert.equal(result.sloEligible, false);
  assert.equal(result.sloPass, false);
  assert.equal(result.outcomeClass, 'technical-failure');
  assert.equal(result.sloVersion, 8);
});


test('a later repair review cannot make an output-limited first attempt eligible', () => {
  const result = classifyWritingDraftOutcome({
    accepted: false,
    reason: 'writing-quality-rejected',
    firstAttemptFailure: 'ai-response-output-limited',
    firstAttemptDiagnostics: { reasons: ['output-limit'] },
    draftDiagnostics: {
      valid: false,
      editorialReview: {
        total: 7,
        scores: { originality: 2, specificity: 2, personality: 1, readerValue: 1, witAndEdge: 1 }
      }
    },
    repairAttempts: 1
  }, 'comment');
  assert.equal(result.candidateProduced, true);
  assert.equal(result.firstAttemptQualityCheckCompleted, false);
  assert.equal(result.finalQualityCheckCompleted, true);
  assert.equal(result.qualityCheckCompleted, false);
  assert.equal(result.sloEligible, false);
  assert.equal(result.sloPass, false);
  assert.equal(result.sloRepairedPass, false);
  assert.equal(result.outcomeClass, 'technical-failure');
  assert.equal(result.sloVersion, 8);
});

test('an explicit first-attempt editorial rejection stays eligible when repair reservation is denied', () => {
  const result = classifyWritingDraftOutcome({
    accepted: false,
    reason: 'exhausted',
    firstAttemptFailure: 'writing-quality-rejected',
    firstAttemptDiagnostics: { reasons: ['editorial-score-below-threshold'] },
    reservationDiagnostics: {
      stage: 'pre-inference-reservation',
      providerInvoked: false,
      reason: 'exhausted'
    },
    repairAttempts: 1
  }, 'comment');
  assert.equal(result.firstAttemptQualityCheckCompleted, true);
  assert.equal(result.finalQualityCheckCompleted, false);
  assert.equal(result.qualityCheckCompleted, true);
  assert.equal(result.sloEligible, true);
  assert.equal(result.sloPass, false);
  assert.equal(result.sloFirstPass, false);
  assert.equal(result.outcomeClass, 'quality-failure');
});


test('deterministic first-attempt validator failures remain eligible misses', () => {
  for (const failure of [
    'notification-reply-incomplete-or-too-long',
    'comment-too-long',
    'comment-incomplete-or-unpunctuated',
    'post-incomplete-or-unpunctuated'
  ]) {
    const result = classifyWritingDraftOutcome({
      accepted: false,
      reason: failure,
      firstAttemptFailure: failure,
      repairAttempts: 0
    }, failure === 'post-incomplete-or-unpunctuated' ? 'post' : 'comment');
    assert.equal(result.firstAttemptQualityCheckCompleted, true, failure);
    assert.equal(result.qualityCheckCompleted, true, failure);
    assert.equal(result.sloEligible, true, failure);
    assert.equal(result.sloFirstPass, false, failure);
    assert.equal(result.outcomeClass, 'quality-failure', failure);
    assert.equal(result.sloVersion, 8, failure);
  }
});

test('a repair accepted after an output-limited first attempt is technical recovery, not an SLO pass', () => {
  const result = classifyWritingDraftOutcome({
    accepted: true,
    reason: 'accepted-after-repair',
    firstAttemptFailure: 'ai-response-output-limited',
    firstAttemptDiagnostics: { reasons: ['output-limit'] },
    draftDiagnostics: {
      valid: true,
      editorialReview: {
        total: 9,
        scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 1 }
      }
    },
    repairAttempts: 1
  }, 'comment');
  assert.equal(result.firstAttemptQualityCheckCompleted, false);
  assert.equal(result.finalQualityCheckCompleted, true);
  assert.equal(result.sloEligible, false);
  assert.equal(result.sloPass, false);
  assert.equal(result.sloRepairedPass, false);
  assert.equal(result.qualityCheckPassed, true);
  assert.equal(result.outcomeClass, 'technical-recovery');
  assert.equal(result.sloVersion, 8);
});
