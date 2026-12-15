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
  assert.match(rules[0], /thread-specific observation/u);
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
  assert.match(rules[0], /natural dry, cheeky British voice/u);
  assert.match(rules[1], /dry observation or fair challenge/u);
  assert.match(rules[2], /precise detail/u);
  assert.match(rules[3], /useful implication/u);
});

test('sentence feedback never asks for multi-sentence public comments', () => {
  const rules = buildWritingQualityFeedbackRules([
    { diagnosticReasons: ['not-one-sentence', 'sentence-count-out-of-range'] }
  ]);
  assert.equal(rules.length, 2);
  for (const rule of rules) {
    assert.match(rule, /exactly one complete sentence/u);
    assert.match(rule, /8–18 words/u);
    assert.doesNotMatch(rule, /2–4|longer comments/u);
  }
});
