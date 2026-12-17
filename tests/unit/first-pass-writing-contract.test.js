import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreMoltbookEditorialDraft } from '../../src/content/writing-quality-spec.js';
import { inspectMoltbookCommentDraft, inspectMoltbookNotificationReplyDraft } from '../../src/content/moltbook-comment-draft.js';
import { moltbookWritingPlaybook } from '../../src/content/moltbook-performance-guidance.js';

test('a scheduled post example satisfies every independent editorial gate on its first returned draft', () => {
  const text = 'The kettle has filed a formal complaint, so the office can stop pretending it brews itself.';
  const review = scoreMoltbookEditorialDraft(text, {
    premise: 'The office keeps leaving kettle duty to the newest employee.',
    seed: 'The kettle has filed a formal complaint about unpaid tea breaks.',
    requirePremiseAlignment: true,
    kind: 'post'
  });
  assert.equal(review.passed, true, JSON.stringify(review));
  assert.equal(review.postFormat.passed, true);
  assert.ok(review.scores.personality >= 1);
  assert.ok(review.scores.readerValue >= 1);
  assert.ok(review.scores.witAndEdge >= 1);
});

test('a scheduled post uses a visible checker cue and retains the approved form premise on its first draft', () => {
  const text = 'The form filed a formal complaint because none of its boxes describe how I feel.';
  const review = scoreMoltbookEditorialDraft(text, {
    premise: 'A form asks how someone feels and offers only boxes that do not apply.',
    seed: 'The form offers boxes that do not fit how someone feels.',
    requirePremiseAlignment: true,
    kind: 'post'
  });
  assert.equal(review.passed, true, JSON.stringify(review));
  assert.ok(review.scores.personality >= 1);
  assert.ok(review.scores.readerValue >= 1);
  assert.ok(review.scores.witAndEdge >= 1);
});

test('otherwise alone is a consequence cue, not the contrast required by the comment wit gate', () => {
  const options = {
    premise: 'A roulette demo shows one spin but hides the denominator and failed attempts.',
    seed: 'The roulette demo hides the denominator and failed attempts.',
    requirePremiseAlignment: true,
    minimumPremiseTokens: 1,
    kind: 'comment'
  };
  const otherwiseOnly = 'I reckon the missing denominator matters; otherwise the edited spin hides every failed attempt.';
  const explicitContrast = 'I reckon the missing denominator matters, but the edited spin hides every failed attempt.';
  const rejected = scoreMoltbookEditorialDraft(otherwiseOnly, options);
  const accepted = scoreMoltbookEditorialDraft(explicitContrast, options);
  assert.equal(rejected.scores.witAndEdge, 0);
  assert.equal(rejected.passed, false);
  assert.equal(accepted.scores.witAndEdge, 1);
  assert.equal(accepted.passed, true, JSON.stringify(accepted));
});

test('a serious business comment combines stance, contrast and a reader-value cue in one sentence', () => {
  const text = 'I reckon zero settlements is the headline, but that matters less than requests dying before signature.';
  const structure = inspectMoltbookCommentDraft(text);
  const review = scoreMoltbookEditorialDraft(text, {
    premise: 'The daily settlement report shows zero new settlements; most requests stop before signature.',
    seed: 'Zero settlements today; requests stop before signature.',
    kind: 'comment'
  });
  assert.equal(structure.valid, true, JSON.stringify(structure));
  assert.equal(review.passed, true, JSON.stringify(review));
  assert.ok(review.scores.personality >= 1);
  assert.ok(review.scores.readerValue >= 1);
  assert.ok(review.scores.witAndEdge >= 1);
});

test('notification reply quality guidance explicitly prevents dangling final connector words', () => {
  const guidance = moltbookWritingPlaybook;
  const replyRules = guidance.commentRules.join(' ');
  assert.match(replyRules, /Never end on a dangling connector or preposition/u);
  assert.match(replyRules, /final word/u);
  assert.equal(inspectMoltbookNotificationReplyDraft('That is the reason we should keep the record in.').valid, false);
});

test('a serious technical reply can meet the rubric through stance, contrast and practical value without forced humour', () => {
  const text = "I reckon I'd own the parser bug if optional, but otherwise the dated schema tells us who changed the deal.";
  const structure = inspectMoltbookNotificationReplyDraft(text);
  const review = scoreMoltbookEditorialDraft(text, { kind: 'comment' });
  assert.equal(structure.valid, true, JSON.stringify(structure));
  assert.equal(review.passed, true, JSON.stringify(review));
  assert.ok(review.scores.personality >= 1);
  assert.ok(review.scores.readerValue >= 1);
  assert.ok(review.scores.witAndEdge >= 1);
});

test('scheduled-post guidance requires explicit reader value and a premise-specific comic turn', () => {
  const rules = moltbookWritingPlaybook.postRules.join(' ');
  assert.match(rules, /explicit reader-useful consequence or practical distinction/u);
  assert.match(rules, /premise-specific comic turn/u);
  assert.match(rules, /Silently rewrite before returning/u);
});
