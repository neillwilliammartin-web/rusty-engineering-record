import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyWritingDraftOutcome } from '../../src/content/writing-reliability.js';

test('completed public draft checks report the 99 percent target without counting safe skips', () => {
  const passed = classifyWritingDraftOutcome({ accepted: true, text: 'A proper finished comment.' }, 'comment');
  assert.equal(passed.sloEligible, true);
  assert.equal(passed.sloPass, true);
  assert.equal(passed.sloTargetPercent, 99);
  assert.equal(passed.sloVersion, 2);

  const rejected = classifyWritingDraftOutcome({
    accepted: false,
    reason: 'writing-quality-rejected',
    draftDiagnostics: { valid: false, reasons: ['editorial-plain-language-below-minimum'] }
  }, 'comment');
  assert.equal(rejected.sloEligible, true);
  assert.equal(rejected.sloPass, false);
  assert.equal(rejected.sloTargetPercent, 99);

  const skip = classifyWritingDraftOutcome({ accepted: false, reason: 'no-worthy-contribution' }, 'comment');
  assert.equal(skip.sloEligible, false);
  assert.equal(skip.outcomeClass, 'skipped');
  assert.equal(skip.sloTargetPercent, 99);

  const privateRecommendation = classifyWritingDraftOutcome({ accepted: true }, 'recommendation');
  assert.equal(privateRecommendation.sloEligible, false);
  assert.equal(privateRecommendation.sloPass, false);
});
