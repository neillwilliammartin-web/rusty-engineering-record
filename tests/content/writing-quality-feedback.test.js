import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWritingQualityFeedbackRules } from '../../src/content/writing-quality-feedback.js';
import { classifyWritingDraftOutcome } from '../../src/content/writing-reliability.js';

test('shared writing feedback carries editorial lessons into later writing prompts', () => {
  const rules = buildWritingQualityFeedbackRules([
    { diagnosticReasons: ['editorial-wit-and-edge-below-minimum'] },
    { diagnosticReasons: ['editorial-score-below-threshold'] },
    { diagnosticReasons: ['editorial-specificity-below-minimum'] }
  ]);
  assert.equal(rules.length, 3);
  assert.match(rules[0], /thread-specific cheeky observation/u);
  assert.match(rules[1], /at least 8\/10/u);
  assert.match(rules[2], /concrete detail/u);
});

test('unknown writing feedback reasons are ignored without weakening the quality gate', () => {
  assert.deepEqual(buildWritingQualityFeedbackRules([
    { diagnosticReasons: ['unknown-editorial-reason'] }
  ]), []);
});


test('shared writing feedback retains several category-specific improvement lessons', () => {
  const rules = buildWritingQualityFeedbackRules([
    { diagnosticReasons: [
      'editorial-personality-needs-improvement',
      'editorial-wit-and-edge-needs-improvement',
      'editorial-specificity-needs-improvement',
      'editorial-reader-value-needs-improvement'
    ] }
  ]);
  assert.equal(rules.length, 4);
  assert.match(rules[0], /cheeky, plain-spoken British phrasing/u);
  assert.match(rules[1], /cheeky observation, everyday comparison or dry punchline/u);
  assert.match(rules[2], /precise detail/u);
  assert.match(rules[3], /useful implication/u);
});


test('the 99 percent draft SLO counts first-pass acceptance, not a repaired pass', () => {
  const firstPass = classifyWritingDraftOutcome({
    accepted: true,
    repairAttempts: 0,
    editorialReview: { total: 8, scores: { originality: 2, specificity: 2, personality: 1, readerValue: 1, witAndEdge: 2 } }
  }, 'comment');
  assert.equal(firstPass.sloEligible, true);
  assert.equal(firstPass.sloPass, true);
  assert.equal(firstPass.sloFirstPass, true);
  assert.equal(firstPass.sloFinalPass, true);
  assert.equal(firstPass.sloRepairedPass, false);
  assert.equal(firstPass.sloTargetMetric, 'first-pass-draft-quality');
  assert.equal(firstPass.sloVersion, 3);

  const repaired = classifyWritingDraftOutcome({
    accepted: true,
    repairAttempts: 1,
    editorialReview: { total: 8, scores: { originality: 2, specificity: 2, personality: 1, readerValue: 1, witAndEdge: 2 } },
    firstAttemptDiagnostics: { editorialReview: { total: 6, scores: { originality: 2, specificity: 2, personality: 1, readerValue: 1, witAndEdge: 0 } } }
  }, 'comment');
  assert.equal(repaired.sloEligible, true);
  assert.equal(repaired.sloPass, true, 'legacy sloPass records eventual acceptance');
  assert.equal(repaired.sloFirstPass, false);
  assert.equal(repaired.sloFinalPass, true, 'final recovery remains separately visible');
  assert.equal(repaired.sloFirstPass, false, 'the first-pass SLO excludes a repaired draft');
  assert.equal(repaired.sloRepairedPass, true);
});
