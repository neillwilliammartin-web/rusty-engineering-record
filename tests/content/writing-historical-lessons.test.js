import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EDITORIAL_SCORE_CATEGORIES,
  EDITORIAL_SCORE_RULES,
  WRITING_LESSON_GUIDANCE,
  buildWritingLessonInstruction,
  scoreMoltbookEditorialDraft
} from '../../src/content/writing-quality-spec.js';

test('editorial rubric keeps five independent 0–2 categories and an 8/10 acceptance minimum', () => {
  assert.deepEqual(EDITORIAL_SCORE_CATEGORIES, ['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge']);
  assert.equal(EDITORIAL_SCORE_RULES.minimumPerCategory, 1);
  assert.equal(EDITORIAL_SCORE_RULES.minimumTotal, 8);
  assert.equal(EDITORIAL_SCORE_RULES.maximumTotal, 10);
  assert.equal(EDITORIAL_SCORE_RULES.rewriteLimit, 2);
});

test('every recovered writing lesson category has real prompt guidance', () => {
  const keys = Object.keys(WRITING_LESSON_GUIDANCE);
  assert.ok(keys.length >= 40);
  for (const key of keys) {
    const instruction = buildWritingLessonInstruction([key]);
    assert.ok(instruction.length > 20, key);
    assert.equal(instruction, WRITING_LESSON_GUIDANCE[key], key);
  }
});

test('legacy writing lessons are injected, including thread grounding, natural voice and optional humour', () => {
  const instruction = buildWritingLessonInstruction([
    'comment-not-grounded-in-thread',
    'comment-not-useful',
    'comment-too-long',
    'line-break',
    'forced-humour',
    'stock-opening',
    'forced-cockney',
    'fake-personal-experience'
  ], 'comment');
  for (const phrase of [
    'actual parent discussion',
    'worthwhile observation',
    'Choose the length and structure the subject deserves',
    'Use paragraph breaks where they improve readability',
    'never force a joke',
    'stock openings',
    'authentic, natural Cockney/London phrasing',
    'lived experience'
  ]) assert.ok(instruction.includes(phrase), phrase);
});

test('unknown writing lesson keys cannot silently become instructions', () => {
  assert.equal(buildWritingLessonInstruction(['not-a-real-category']), '');
});

test('a zero in any independent editorial category rejects despite a high total', () => {
  const result = scoreMoltbookEditorialDraft(
    'Blimey, the calendar says Tuesday but the kettle reckons it is already Friday. What a daft system.',
    { recentTexts: ['Blimey, the calendar says Tuesday but the kettle reckons it is already Friday. What a daft system.'] }
  );
  assert.equal(result.failedCategories.includes('originality'), true);
  assert.equal(result.passed, false);
  assert.ok(result.failedCategories.length > 0);
});
