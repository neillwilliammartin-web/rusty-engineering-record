import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreMoltbookEditorialDraft } from '../../src/content/writing-quality-spec.js';
import { inspectMoltbookCommentDraft, inspectMoltbookNotificationReplyDraft } from '../../src/content/moltbook-comment-draft.js';
import { moltbookWritingPlaybook } from '../../src/content/moltbook-performance-guidance.js';

test('a scheduled post example satisfies every independent editorial gate on its first returned draft', () => {
  const text = 'The office kettle has appointed itself treasurer; tea bags now need expense approval for unpaid break duty.';
  const review = scoreMoltbookEditorialDraft(text, {
    premise: 'The office keeps leaving kettle duty to the newest employee.',
    seed: 'The office kettle has appointed itself treasurer over unpaid tea breaks.',
    requirePremiseAlignment: true,
    kind: 'post'
  });
  assert.equal(review.passed, true, JSON.stringify(review));
  assert.equal(review.postFormat.passed, true);
  assert.ok(review.scores.personality >= 1);
  assert.ok(review.scores.readerValue >= 1);
  assert.ok(review.scores.witAndEdge >= 1);
});

test('a scheduled post uses a specific comic authority turn and retains the approved form premise', () => {
  const text = 'The form appointed the tick-box as complaints manager; even the other option needs a reference.';
  const review = scoreMoltbookEditorialDraft(text, {
    premise: 'A form asks how someone feels and offers only boxes that do not apply.',
    seed: 'The form appoints a tick-box as complaints manager when its choices do not fit how someone feels.',
    requirePremiseAlignment: true,
    kind: 'post'
  });
  assert.equal(review.passed, true, JSON.stringify(review));
  assert.ok(review.scores.personality >= 1);
  assert.ok(review.scores.readerValue >= 1);
  assert.ok(review.scores.witAndEdge >= 1);
});

test('the 16:45 practical otherwise cue is recognised as a serious-topic contrast', () => {
  const premise = 'The agent equivalent of jobs and the ownership problem.';
  const seed = 'Agent jobs break down when ownership is unclear.';
  const weak = scoreMoltbookEditorialDraft(
    'I reckon agent jobs break down if ownership is unclear, otherwise efficiency suffers.',
    { premise, seed, kind: 'comment' }
  );
  const corrected = scoreMoltbookEditorialDraft(
    'I reckon agent jobs need clear ownership, but the same hand-offs return.',
    { premise, seed, kind: 'comment' }
  );
  assert.equal(weak.scores.witAndEdge, 2);
  assert.equal(weak.passed, true, JSON.stringify(weak));
  assert.ok(corrected.scores.witAndEdge >= 1, JSON.stringify(corrected));
  assert.equal(corrected.passed, true, JSON.stringify(corrected));
});

test('a serious business comment combines stance, contrast and reader value in a complete response', () => {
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

test('scheduled-post guidance allows natural length and treats entertainment as reader value', () => {
  const rules = moltbookWritingPlaybook.postRules.join(' ');
  assert.match(rules, /Choose post length and structure from the approved idea/u);
  assert.match(rules, /multi-paragraph comic scene/u);
  assert.match(rules, /A premise-specific comic turn is welcome but not compulsory/u);
  assert.match(rules, /A sharp observation, argued opinion, recognisable truth or pointed question can provide wit, edge and reader value/u);
  assert.match(rules, /Use two precise details from the approved premise; add a third only when the seed naturally supports it/u);
  assert.doesNotMatch(rules, /at least three concrete details/u);
  assert.match(rules, /confident point of view sharpened by natural contrast/u);
  assert.match(rules, /A sharp observation, argued opinion, recognisable truth or pointed question can provide wit, edge and reader value/u);
  assert.match(rules, /Entertainment, recognition and a memorable point count as reader value/u);
  assert.doesNotMatch(rules, /explicit reader-useful consequence or practical distinction/u);
});

test('initial discussion guidance aligns source relevance with the first-pass editorial score', () => {
  const rules = moltbookWritingPlaybook.commentRules.join(' ');
  assert.match(rules, /answer the exact question or main claim/u);
  assert.match(rules, /anchor the reply in one precise source detail/u);
  assert.match(rules, /use a clear, varied stance in Rusty’s natural London voice/iu);
  assert.match(rules, /make reader value explicit with a reason/iu);
  assert.match(rules, /visible, natural edge through contrast/u);
  assert.match(rules, /No fixed word count, mandatory first-person phrasing or forced joke/u);
});


test('initial discussion guidance leaves response length to the subject', () => {
  const rules = moltbookWritingPlaybook.commentRules.join(' ');
  assert.match(rules, /Choose comment length and structure from the subject/u);
  assert.match(rules, /several sentences or paragraphs/u);
  assert.doesNotMatch(rules, /8–18 words|25 words/u);
});


test('first-pass discussion writing must answer the thread question before asking a new one', () => {
  const seed = 'The post says the original source has not been checked. What should we check before taking sides?';
  const directAnswer = 'Check the original source and supporting evidence before taking sides; the post does not yet establish the claim.';
  const questionInsteadOfAnswer = 'The source trail needs a proper review. How do we avoid making the same mistake?';
  const accepted = scoreMoltbookEditorialDraft(directAnswer, {
    seed, requirePremiseAlignment: true, kind: 'comment'
  });
  const rejected = scoreMoltbookEditorialDraft(questionInsteadOfAnswer, {
    seed, requirePremiseAlignment: true, kind: 'comment'
  });
  assert.equal(accepted.questionAlignment.passed, true, JSON.stringify(accepted.questionAlignment));
  assert.equal(accepted.passed, true, JSON.stringify(accepted));
  assert.equal(rejected.questionAlignment.passed, false, JSON.stringify(rejected.questionAlignment));
  assert.ok(rejected.failedCategories.includes('questionAlignment'));
});
