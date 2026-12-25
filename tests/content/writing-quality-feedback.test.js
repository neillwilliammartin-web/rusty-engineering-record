import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWritingQualityFeedbackRules } from '../../src/content/writing-quality-feedback.js';
import { WRITING_LESSON_GUIDANCE } from '../../src/content/writing-quality-spec.js';

test('shared writing feedback carries editorial lessons into later writing prompts', () => {
  const rules = buildWritingQualityFeedbackRules([
    { contentType: 'comment', diagnosticReasons: ['editorial-wit-and-edge-below-minimum'] },
    { contentType: 'comment', diagnosticReasons: ['editorial-score-below-threshold'] },
    { contentType: 'comment', diagnosticReasons: ['editorial-specificity-below-minimum'] },
    { contentType: 'comment', diagnosticReasons: ['editorial-question-alignment-below-minimum'] }
  ]);
  assert.equal(rules.length, 4);
  assert.match(rules[0], /explicit contrast, a fair why\/evidence challenge/u);
  assert.match(rules[0], /“so” consequence alone does not count/u);
  assert.match(rules[1], /Comments pass from 6\/10/u);
  assert.match(rules[1], /personality and wit are coaching/u);
  assert.match(rules[2], /concrete detail/u);
  assert.match(rules[3], /direct follow-up to a concrete point/u);
  assert.match(rules[3], /generic engagement question/u);
});

test('post score feedback retains the 7/10 category floor', () => {
  const rules = buildWritingQualityFeedbackRules([
    { contentType: 'post', diagnosticReasons: ['editorial-score-below-threshold'] }
  ]);
  assert.equal(rules.length, 1);
  assert.match(rules[0], /7\/10/u);
  assert.doesNotMatch(rules[0], /6\/10/u);
});

test('shared writing feedback carries specific post lessons into later prompts', () => {
  const rules = buildWritingQualityFeedbackRules([
    { contentType: 'post', diagnosticReasons: [
      'post is too short',
      'post contains an unsupported factual framing',
      'forced-humour',
      'essay-like-post',
      'stock-opening'
    ] }
  ]);
  assert.equal(rules.length, 4);
  assert.match(rules[0], /a concise observation is acceptable/u);
  assert.doesNotMatch(rules[0], /at least 40 characters|minimum word count/u);
  assert.match(rules[1], /Remove unsupported factual claims/u);
  assert.match(rules[2], /never force a joke/u);
  assert.match(rules[3], /reflective essays/u);
});

test('repeated-opening feedback avoids stock stance openers', () => {
  const rules = buildWritingQualityFeedbackRules([
    { diagnosticReasons: ['repeated-opening'] }
  ]);
  assert.equal(rules.length, 1);
  assert.match(rules[0], /do not begin with I reckon, I think or I do not buy/u);
  assert.match(rules[0], /put the stance after the thread detail/u);
});

test('application integrity and provenance failures are not sent back to the writing model', () => {
  assert.deepEqual(buildWritingQualityFeedbackRules([
    { diagnosticReasons: [
      'draft must be an object',
      'card ID is missing',
      'draft ID is missing',
      'post has no approved idea seed',
      'post content hash does not match its text'
    ] }
  ]), []);
});

test('every model-actionable historical writing lesson reaches a later prompt', () => {
  const applicationOnlyReasons = new Set([
    'draft must be an object',
    'card ID is missing',
    'draft ID is missing',
    'post has no approved idea seed',
    'post content hash does not match its text'
  ]);
  for (const reason of Object.keys(WRITING_LESSON_GUIDANCE)) {
    const rules = buildWritingQualityFeedbackRules([{ diagnosticReasons: [reason] }]);
    if (applicationOnlyReasons.has(reason)) {
      assert.deepEqual(rules, [], reason);
    } else {
      assert.equal(rules.length, 1, reason);
      assert.equal(typeof rules[0], 'string', reason);
      assert.ok(rules[0].length > 12, reason);
    }
  }
});

test('post prompts receive approved-idea guidance instead of comment-thread wording', () => {
  const rules = buildWritingQualityFeedbackRules([
    { contentType: 'post', diagnosticReasons: [
      'editorial-premise-alignment-below-minimum',
      'editorial-wit-and-edge-below-minimum'
    ] },
    { contentType: 'comment', diagnosticReasons: [
      'editorial-premise-alignment-below-minimum',
      'editorial-wit-and-edge-below-minimum'
    ] }
  ], 'post');
  assert.match(rules[0], /approved idea/u);
  assert.match(rules[1], /scheduled original post/u);
  assert.doesNotMatch(rules.join(' '), /exact discussion point|thread-specific/u);
});

test('comment prompts ignore post-only lessons and retain discussion-specific guidance', () => {
  const rules = buildWritingQualityFeedbackRules([
    { contentType: 'post', diagnosticReasons: ['editorial-premise-alignment-below-minimum'] },
    { contentType: 'comment', diagnosticReasons: ['editorial-premise-alignment-below-minimum'] }
  ], 'comment');
  assert.deepEqual(rules, [
    'Stay anchored to the exact discussion point; do not introduce unrelated material.'
  ]);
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
  assert.match(rules[1], /explicit contrast/u);
  assert.match(rules[1], /“so” consequence alone is not enough/u);
  assert.match(rules[2], /precise detail/u);
  assert.match(rules[3], /useful implication/u);
});

test('sentence feedback allows the complete response shape the subject needs', () => {
  const rules = buildWritingQualityFeedbackRules([
    { diagnosticReasons: ['not-one-sentence', 'sentence-count-out-of-range'] }
  ]);
  assert.equal(rules.length, 2);
  for (const rule of rules) {
    assert.match(rule, /as many complete sentences or paragraphs as the subject needs/u);
    assert.doesNotMatch(rule, /8–18|25 words|exactly one complete sentence/u);
  }
});
