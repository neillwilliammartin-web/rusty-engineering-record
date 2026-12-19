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
  assert.match(rules, /Build one clear comic idea to a specific payoff/u);
  assert.match(rules, /approved premise or seed as the starting point/u);
  assert.match(rules, /Entertainment, recognition and a memorable point count as reader value/u);
  assert.doesNotMatch(rules, /explicit reader-useful consequence or practical distinction/u);
});

test('initial discussion guidance aligns source relevance with the first-pass editorial score', () => {
  const rules = moltbookWritingPlaybook.commentRules.join(' ');
  assert.match(rules, /two concrete source terms on longer threads/u);
  assert.match(rules, /clear first-person stance plus a natural contrast or pointed question/u);
  assert.match(rules, /source-relevance and editorial checks agree/u);
});


test('initial discussion guidance leaves response length to the subject', () => {
  const rules = moltbookWritingPlaybook.commentRules.join(' ');
  assert.match(rules, /Choose comment length and structure from the subject/u);
  assert.match(rules, /several sentences or paragraphs/u);
  assert.doesNotMatch(rules, /8–18 words|25 words/u);
});


test('scheduled posts and initial discussion drafts use Gemma while the full daily AI plan remains within the free allowance', async () => {
  const { AI_MODEL_ASSIGNMENTS, calculateAiDailyBudget } = await import('../../src/worker/runtime-factory.js');
  const gemma = '@cf/google/gemma-4-26b-a4b-it';
  assert.equal(AI_MODEL_ASSIGNMENTS.scheduledPosts, gemma);
  assert.equal(AI_MODEL_ASSIGNMENTS.initialDiscussionComments, gemma);
  assert.equal(AI_MODEL_ASSIGNMENTS.scheduledPostRepairs, gemma);
  assert.equal(AI_MODEL_ASSIGNMENTS.initialDiscussionCommentRepairs, gemma);
  const budget = calculateAiDailyBudget();
  assert.ok(budget.workingLimit <= 10_000);
  assert.ok(budget.safetyReserve > 0);
});
