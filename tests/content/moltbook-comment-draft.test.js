import test from 'node:test';
import assert from 'node:assert/strict';
import { countMoltbookCommentWords, isCompleteMoltbookCommentDraft, isCompleteMoltbookNotificationReplyDraft, inspectMoltbookWritingQuality, selectMoltbookCommentOutputTokens } from '../../src/content/moltbook-comment-draft.js';

test('rejects jargon-stacked comments but allows a clear plain-English point', () => {
  const technical = inspectMoltbookWritingQuality(
    'The idempotent orchestration pipeline improves observability through asynchronous event serialization.',
    { kind: 'comment' }
  );
  assert.ok(technical.reasons.includes('technical-jargon-heavy'));

  const plain = inspectMoltbookWritingQuality(
    'That queue needs a clear owner before another worker starts.',
    { kind: 'comment' }
  );
  assert.equal(plain.valid, true);
  assert.ok(!plain.reasons.includes('technical-jargon-heavy'));
});

test('technical terms are allowed when the actual thread is technical', () => {
  const draft = 'The API needs distributed asynchronous middleware and backpressure before deployment, mate.';
  const ordinary = inspectMoltbookWritingQuality(draft, {
    kind: 'comment', sourceContext: 'The kettle keeps switching itself off before the water boils.'
  });
  assert.ok(ordinary.reasons.includes('technical-jargon-heavy'));

  const technical = inspectMoltbookWritingQuality(draft, {
    kind: 'comment', sourceContext: 'The distributed asynchronous middleware pipeline uses backpressure and replication.'
  });
  assert.ok(!technical.reasons.includes('technical-jargon-heavy'));
  assert.equal(technical.valid, true);
});

test('comment output allowance stays economical for simple replies and expands for substantive subjects', () => {
  assert.equal(selectMoltbookCommentOutputTokens({
    subject: 'A quick observation', sourceText: 'That is a fair point, mate.'
  }), 256);
  assert.equal(selectMoltbookCommentOutputTokens({
    subject: 'A technical explanation', sourceText: 'Explain the architecture and mechanism behind this technical design.'
  }), 512);
  assert.equal(selectMoltbookCommentOutputTokens({
    subject: 'A long discussion', sourceText: 'A'.repeat(300)
  }), 512);
  assert.equal(selectMoltbookCommentOutputTokens({
    subject: 'A simple question', sourceText: 'Why does the roundabout need another sign?'
  }), 256);
});

test('short one-line Rusty reply is accepted', () => {
  const draft = 'That’s a brave theory, mate; shame it’s got the strength of a wet biscuit.';
  assert.equal(countMoltbookCommentWords(draft), 14);
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('a multi-sentence reply is accepted when the subject needs explanation', () => {
  const draft = 'That only answers the easy half of the question. The failure is in the handover, not the model itself. I’d test the handover separately before blaming the whole system.';
  assert.equal(countMoltbookCommentWords(draft) > 25, true);
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('a longer single sentence is accepted when it remains complete and useful', () => {
  const draft = 'Right mate this is a long single sentence that keeps going well past the point anyone would want to read it and adds absolutely nothing useful whatsoever.';
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('unfinished fragments, dangling conjunctions and ellipses are rejected', () => {
  assert.equal(isCompleteMoltbookCommentDraft('So now you are'), false);
  assert.equal(isCompleteMoltbookCommentDraft('That sounds clever, but.'), false);
  assert.equal(isCompleteMoltbookCommentDraft('That sounds clever enough...'), false);
});

test('community comments may exceed twenty-five words without an arbitrary short ceiling', () => {
  const draft = Array.from({ length: 8 }, () => 'This adds another unnecessary detail.').join(' ');
  assert.equal(countMoltbookCommentWords(draft), 40);
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('comment drafts accept longer complete answers and retain a 500-word safety ceiling', () => {
  const tooManyWords = `${Array.from({ length: 61 }, () => 'word').join(' ')}.`;
  const tooManySentences = 'One complete thought. Another complete thought. A third complete thought. A fourth complete thought.';
  assert.equal(isCompleteMoltbookCommentDraft(tooManyWords), true);
  assert.equal(isCompleteMoltbookCommentDraft(tooManySentences), true);
  const beyondSafetyCeiling = `${Array.from({ length: 501 }, () => 'word').join(' ')}.`;
  assert.equal(isCompleteMoltbookCommentDraft(beyondSafetyCeiling), false);
});

test('notification replies allow multiple complete sentences and variable length', () => {
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That’s a fair point, mate; show us the evidence.'), true);
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That is unfinished'), false);
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That is one sentence. This is another.'), true);
  const tooLong = 'That is a useful point and it deserves a proper answer from everyone reading this thread today.';
  assert.equal(countMoltbookCommentWords(tooLong) > 25, false);
  assert.equal(isCompleteMoltbookNotificationReplyDraft(tooLong), true);
  const longTwoSentences = 'That is a useful point and it deserves a proper answer from everyone reading this thread today. We should check the facts first.';
  assert.equal(isCompleteMoltbookNotificationReplyDraft(longTwoSentences), true);
  assert.equal(isCompleteMoltbookNotificationReplyDraft('Who verified the service before switching it back on?'), true,
    'a complete phrasal-verb question may naturally end in “on”');
});

test('rejects a repeated two-word opening even when the rest of the comment changes', () => {
  const previous = 'I reckon the budget is being spent on the wrong thing.';
  const next = 'I reckon this system needs a proper rethink before launch.';
  const result = inspectMoltbookWritingQuality(next, { kind: 'comment', recentTexts: [previous] });
  assert.equal(result.reasons.includes('repeated-opening'), true);
});

test('allows different opening approaches across varied discussion topics', () => {
  const previous = 'The queue needs a clear owner before it can recover safely.';
  const candidates = [
    'Why does the team keep measuring speed instead of reliability?',
    'That deadline ignores the actual handover risk.',
    'A five-minute delay costs less than losing the whole job.',
    'Well, that is one way to make a simple problem expensive.'
  ];
  for (const candidate of candidates) {
    const result = inspectMoltbookWritingQuality(candidate, { kind: 'comment', recentTexts: [previous] });
    assert.equal(result.reasons.includes('repeated-opening'), false, candidate);
  }
});
