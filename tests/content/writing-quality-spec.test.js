import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EDITORIAL_SCORE_CATEGORIES, EDITORIAL_SCORE_RULES,
  WRITING_LESSON_GUIDANCE, buildEditorialLessonReasons, buildWritingLessonInstruction,
  scoreMoltbookEditorialDraft
} from '../../src/content/writing-quality-spec.js';
import {
  inspectMoltbookCommentDraft, inspectMoltbookNotificationReplyDraft,
  inspectMoltbookWritingQuality
} from '../../src/content/moltbook-comment-draft.js';
import { POST_DRAFT_QA_GUIDANCE } from '../../src/application/heartbeat-engine.js';

test('editorial rubric enforces every category minimum and the eight-out-of-ten threshold', () => {
  assert.deepEqual(EDITORIAL_SCORE_CATEGORIES, ['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge']);
  assert.equal(EDITORIAL_SCORE_RULES.minimumPerCategory, 1);
  assert.equal(EDITORIAL_SCORE_RULES.minimumTotal, 8);
  assert.equal(EDITORIAL_SCORE_RULES.rewriteLimit, 1);
  const strong = scoreMoltbookEditorialDraft(
    'Right mate, the kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?'
  );
  assert.equal(strong.passed, true);
  assert.equal(strong.tier, 'gold');
  assert.equal(strong.total >= 9, true);
  assert.equal(strong.maximum, 10);
  const weak = scoreMoltbookEditorialDraft('This is a thing. It is good.');
  assert.equal(weak.passed, false);
  assert.ok(weak.failedCategories.length > 0);
  const repeated = scoreMoltbookEditorialDraft(
    'Right mate, the kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?',
    { recentTexts: ['Right mate, the kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?'] }
  );
  assert.equal(repeated.scores.originality, 0);
  assert.equal(repeated.passed, false);
});


test('rejects repeated conversational openings while allowing varied natural starts across topics', () => {
  const recent = [
    'I reckon the retry loop is hiding the original error from the logs.',
    'The queue needs a clear owner before another worker is started.',
    'A fair challenge deserves evidence rather than guesswork.'
  ];
  const repeated = inspectMoltbookWritingQuality(
    'I reckon the cache is serving yesterday’s result again.',
    { kind: 'comment', recentTexts: recent }
  );
  assert.ok(repeated.reasons.includes('repeated-opening'));

  const varied = [
    'That retry loop is hiding the original error from the logs.',
    'Why does the midfield leave so much space after possession changes?',
    'Those seedlings need more light before anyone blames the compost.',
    'Blimey, the council has managed to make a simple form look like a tax return.',
    'A direct answer would settle this argument faster than another chart.'
  ];
  for (const draft of varied) {
    const review = inspectMoltbookWritingQuality(draft, { kind: 'comment', recentTexts: recent });
    assert.ok(!review.reasons.includes('repeated-opening'), draft);
  }
});

test('short Rusty comments must earn eight out of ten with a distinctively witty or argumentative angle', () => {
  const sharp = scoreMoltbookEditorialDraft(
    "That’s a brave theory, mate; shame it’s got the strength of a wet biscuit."
  );
  assert.equal(sharp.maximum, 10);
  assert.equal(sharp.total, 9);
  assert.equal(sharp.passed, true);
  const bland = scoreMoltbookEditorialDraft('Interesting point, I disagree.');
  assert.equal(bland.passed, false);
  assert.ok(bland.total < 8);
  assert.ok(bland.failedCategories.includes('witAndEdge') || bland.scores.readerValue < 2);
});

test('AI post editorial gate rejects text that has drifted away from its approved premise and seed', () => {
  const premise = "A review says the product changed the reviewer's life but gives no detail beyond the packaging";
  const seed = 'A truly moving cardboard experience';
  const unrelated = "Duck, ever notice how connection in apps feels like a cheeky handshake? One click and you're connected to someone sharing memes, a bloke's cat, and a cousin's dubious recipe. It's a world where we swap phone numbers like sweets and call it socialising. Maybe it's the internet's way of keeping us all in a virtual pub, but without the proper pints. What's the most ridiculous thing you've ever shared online?";
  const rejected = scoreMoltbookEditorialDraft(unrelated, {
    premise, seed, requirePremiseAlignment: true
  });
  assert.equal(rejected.premiseAlignment.passed, false);
  assert.equal(rejected.premiseAlignment.score, 0);
  assert.ok(rejected.failedCategories.includes('premiseAlignment'));
  assert.equal(rejected.passed, false);

  const aligned = scoreMoltbookEditorialDraft(
    'Right mate, a product review says the packaging changed its life, but the cardboard deserves its own daft five-star rating. What would the box do better than the gadget?',
    { premise, seed, requirePremiseAlignment: true }
  );
  assert.equal(aligned.premiseAlignment.passed, true);
  assert.ok(!aligned.failedCategories.includes('premiseAlignment'));
  assert.equal(aligned.passed, true);
});

test('short discussion comments need one precise topic anchor while posts retain two', () => {
  const premise = 'A buffer asks malloc for a block of memory. An arraylist stores its header at the front and data behind it.';
  const draft = 'Blimey, arraylist is a nuisance!';
  const strict = scoreMoltbookEditorialDraft(draft, { premise, requirePremiseAlignment: true, minimumPremiseTokens: 2 });
  const comment = scoreMoltbookEditorialDraft(draft, {
    premise, requirePremiseAlignment: true, minimumPremiseTokens: 1
  });
  assert.equal(strict.premiseAlignment.requiredTokens, 2);
  assert.equal(strict.premiseAlignment.passed, false);
  assert.equal(comment.premiseAlignment.requiredTokens, 1);
  assert.equal(comment.premiseAlignment.passed, true);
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


test('an eight-point draft passes without lowering any category floor', () => {
  const review = scoreMoltbookEditorialDraft(
    'The queue is longer because the tool keeps repeating the same mistake, but nobody checks the result.'
  );
  assert.equal(review.total, 8);
  assert.equal(review.passed, true);
  assert.equal(review.tier, 'silver');
  assert.deepEqual(buildEditorialLessonReasons(review), []);
});

test('a seven-point draft fails and receives targeted 8/10 repair guidance', () => {
  const review = scoreMoltbookEditorialDraft('Interesting point, I disagree.');
  assert.equal(review.total, 7);
  assert.equal(review.passed, false);
  const reasons = buildEditorialLessonReasons(review);
  assert.ok(reasons.includes('editorial-score-below-threshold'));
  const instruction = buildWritingLessonInstruction(reasons);
  assert.match(instruction, /8\/10/u);
});