import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWritingQualityFeedbackRules } from '../../src/content/writing-quality-feedback.js';

test('shared writing feedback carries editorial lessons into later writing prompts', () => {
  const rules = buildWritingQualityFeedbackRules([
    { diagnosticReasons: ['editorial-wit-and-edge-below-minimum'] },
    { diagnosticReasons: ['editorial-score-below-threshold'] },
    { diagnosticReasons: ['editorial-specificity-below-minimum'] }
  ]);
  assert.equal(rules.length, 3);
  assert.match(rules[0], /dry, unexpected turn tied to the thread/u);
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
  assert.match(rules[0], /cheeky, opinionated British bloke chatting naturally/u);
  assert.match(rules[1], /specific dry turn, relatable comparison or playful disagreement/u);
  assert.match(rules[2], /precise detail/u);
  assert.match(rules[3], /useful consequence, distinction or fair challenge/u);
});
