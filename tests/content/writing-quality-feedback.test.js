import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWritingQualityFeedbackRules } from '../../src/content/writing-quality-feedback.js';

test('shared writing feedback carries editorial lessons into later writing prompts', () => {
  const rules = buildWritingQualityFeedbackRules([
    { diagnosticReasons: ['editorial-wit-and-edge-below-minimum'] },
    { diagnosticReasons: ['editorial-score-below-threshold'] },
    { diagnosticReasons: ['editorial-specificity-below-minimum'] }
  ]);
  assert.equal(rules.length, 2);
  assert.match(rules[0], /fresh, specific twist/u);
  assert.match(rules[1], /at least 9\/10/u);
});

test('unknown writing feedback reasons are ignored without weakening the quality gate', () => {
  assert.deepEqual(buildWritingQualityFeedbackRules([
    { diagnosticReasons: ['unknown-editorial-reason'] }
  ]), []);
});
