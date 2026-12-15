import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyWritingDraftOutcome } from '../../src/content/writing-reliability.js';

test('completed draft checks expose the 99 percent target and separate first-pass from repaired success', () => {
  const firstPass = classifyWritingDraftOutcome({
    accepted: true, text: 'A finished comment.', repairAttempts: 0
  }, 'comment');
  assert.equal(firstPass.sloEligible, true);
  assert.equal(firstPass.sloPass, true);
  assert.equal(firstPass.sloFirstPass, true);
  assert.equal(firstPass.sloRepairedPass, false);
  assert.equal(firstPass.sloTargetPercent, 99);

  const repaired = classifyWritingDraftOutcome({
    accepted: true, text: 'A repaired comment.', repairAttempts: 1
  }, 'comment');
  assert.equal(repaired.sloEligible, true);
  assert.equal(repaired.sloPass, false, 'a repaired draft is not a first-pass SLO success');
  assert.equal(repaired.sloFinalPass, true);
  assert.equal(repaired.sloFirstPass, false);
  assert.equal(repaired.sloRepairedPass, true);

  const rejected = classifyWritingDraftOutcome({
    accepted: false, reason: 'writing-quality-rejected',
    draftDiagnostics: { valid: false, reasons: ['editorial-score-below-threshold'] }
  }, 'comment');
  assert.equal(rejected.sloEligible, true);
  assert.equal(rejected.sloPass, false);
  assert.equal(rejected.sloTargetPercent, 99);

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
