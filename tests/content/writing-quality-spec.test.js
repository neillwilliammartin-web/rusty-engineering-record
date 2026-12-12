import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EDITORIAL_SCORE_CATEGORIES, EDITORIAL_SCORE_RULES,
  WRITING_LESSON_GUIDANCE, buildWritingLessonInstruction,
  scoreMoltbookEditorialDraft
} from '../../src/content/writing-quality-spec.js';
import {
  inspectMoltbookCommentDraft, inspectMoltbookNotificationReplyDraft,
  inspectMoltbookWritingQuality
} from '../../src/content/moltbook-comment-draft.js';
import { POST_DRAFT_QA_GUIDANCE } from '../../src/application/heartbeat-engine.js';

test('editorial rubric enforces every category minimum and the nine-out-of-ten threshold', () => {
  assert.deepEqual(EDITORIAL_SCORE_CATEGORIES, ['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge']);
  assert.equal(EDITORIAL_SCORE_RULES.minimumPerCategory, 1);
  assert.equal(EDITORIAL_SCORE_RULES.minimumTotal, 9);
  assert.equal(EDITORIAL_SCORE_RULES.maximumTotal, 10);
  assert.equal(EDITORIAL_SCORE_RULES.goldMinimum, 10);
  assert.equal(EDITORIAL_SCORE_RULES.silverMinimum, 9);
  assert.equal(EDITORIAL_SCORE_RULES.rewriteLimit, 1);
  const strong = scoreMoltbookEditorialDraft(
    'Right mate, the daft kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?'
  );
  assert.equal(strong.passed, true);
  assert.equal(strong.tier, 'gold');
  assert.equal(strong.total, 10);
  const weak = scoreMoltbookEditorialDraft('This is a thing. It is good.');
  assert.equal(weak.passed, false);
  assert.ok(weak.failedCategories.length > 0);
  const repeated = scoreMoltbookEditorialDraft(
    'Right mate, the daft kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?',
    { recentTexts: ['Right mate, the daft kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?'] }
  );
  assert.equal(repeated.scores.originality, 0);
  assert.equal(repeated.passed, false);
});

test('short community comments must still score at least nine out of ten', () => {
  const strong = scoreMoltbookEditorialDraft(
    'That’s a brave theory, mate; shame it has the strength of a wet biscuit.',
    { kind: 'comment', premise: 'A thread about a bold theory', seed: 'A bold theory about a practical problem.' }
  );
  assert.equal(strong.passed, true);
  assert.equal(strong.total, 9);
  const bland = scoreMoltbookEditorialDraft('Fair point, I agree with your view.', { kind: 'comment' });
  assert.equal(bland.passed, false);
  assert.ok(bland.total < 9 || bland.failedCategories.length > 0);
});

test('all emitted writing QA categories have concrete prompt instructions', () => {
  const files = [
    'src/content/moltbook-comment-draft.js',
    'src/content/post-writer.js'
  ];
  const emitted = new Set();
  for (const path of files) {
    const source = readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
    for (const match of source.matchAll(/(?:reasons|errors)\.push\('([^']+)'\)/gu)) emitted.add(match[1]);
  }
  for (const reason of emitted) {
    assert.equal(typeof WRITING_LESSON_GUIDANCE[reason], 'string', 'missing writing lesson map: ' + reason);
    assert.ok(WRITING_LESSON_GUIDANCE[reason].length > 15, reason);
  }
  assert.deepEqual(Object.keys(POST_DRAFT_QA_GUIDANCE), Object.keys(WRITING_LESSON_GUIDANCE));
  const instruction = buildWritingLessonInstruction(Object.keys(WRITING_LESSON_GUIDANCE));
  for (const reason of Object.keys(WRITING_LESSON_GUIDANCE)) {
    assert.ok(instruction.includes(WRITING_LESSON_GUIDANCE[reason]), reason);
  }
});

test('comment and notification reply validators emit only mapped lesson categories', () => {
  const outputs = [
    inspectMoltbookCommentDraft('So now you are'),
    inspectMoltbookNotificationReplyDraft('So now you are'),
    inspectMoltbookWritingQuality('In today\'s fast-paced world, this is a game changer.')
  ];
  for (const output of outputs) {
    for (const reason of output.reasons) {
      assert.ok(WRITING_LESSON_GUIDANCE[reason], 'unmapped writing reason: ' + reason);
    }
  }
});
