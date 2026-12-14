import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyWritingDraftOutcome } from '../../src/content/writing-reliability.js';

test('accepted first-pass and repaired drafts count as completed SLO passes', () => {
  for (const result of [
    { accepted: true, text: 'A checked draft.', repairAttempts: 0 },
    { accepted: true, text: 'A repaired checked draft.', repairAttempts: 1 }
  ]) {
    const outcome = classifyWritingDraftOutcome(result, 'comment');
    assert.equal(outcome.candidateProduced, true);
    assert.equal(outcome.qualityCheckCompleted, true);
    assert.equal(outcome.qualityCheckPassed, true);
    assert.equal(outcome.sloEligible, true);
    assert.equal(outcome.sloPass, true);
    assert.equal(outcome.outcomeClass, 'passed');
  }
});

test('a completed editorial rejection counts as an eligible draft-check failure', () => {
  const outcome = classifyWritingDraftOutcome({
    accepted: false,
    reason: 'writing-quality-rejected',
    repairAttempts: 1,
    draftDiagnostics: { valid: true, reasons: ['editorial-reader-value-below-minimum'] },
    firstAttemptDiagnostics: { reasons: ['editorial-reader-value-below-minimum'] }
  }, 'post');
  assert.equal(outcome.candidateProduced, true);
  assert.equal(outcome.qualityCheckCompleted, true);
  assert.equal(outcome.qualityCheckPassed, false);
  assert.equal(outcome.sloEligible, true);
  assert.equal(outcome.sloPass, false);
  assert.equal(outcome.outcomeClass, 'quality-failure');
});

test('a provider failure during repair is recorded separately, not as a completed failed draft check', () => {
  const outcome = classifyWritingDraftOutcome({
    accepted: false,
    reason: 'ai-provider-timeout',
    repairAttempts: 1,
    firstAttemptDiagnostics: { reasons: ['editorial-wit-and-edge-below-minimum'] },
    responseDiagnostics: { failureClass: 'provider-timeout' }
  }, 'comment');
  assert.equal(outcome.candidateProduced, true);
  assert.equal(outcome.qualityCheckCompleted, false);
  assert.equal(outcome.sloEligible, false);
  assert.equal(outcome.sloPass, false);
  assert.equal(outcome.outcomeClass, 'technical-failure');
});

test('deliberate skips and non-public writing purposes are excluded from the draft-check SLO', () => {
  const skipped = classifyWritingDraftOutcome({
    accepted: false, reason: 'no-worthy-contribution', text: '[SKIP]'
  }, 'comment');
  assert.equal(skipped.outcomeClass, 'skipped');
  assert.equal(skipped.sloEligible, false);

  const privateRecommendation = classifyWritingDraftOutcome({
    accepted: true, text: 'A complete recommendation.'
  }, 'recommendation');
  assert.equal(privateRecommendation.qualityCheckPassed, true);
  assert.equal(privateRecommendation.sloEligible, false);
});
