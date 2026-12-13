import test from 'node:test';
import assert from 'node:assert/strict';
import { countMoltbookCommentWords, inspectMoltbookCommentGrounding, isCompleteMoltbookCommentDraft, isCompleteMoltbookNotificationReplyDraft } from '../../src/content/moltbook-comment-draft.js';

test('short one-line Rusty reply is accepted', () => {
  const draft = 'That’s a brave theory, mate; shame it’s got the strength of a wet biscuit.';
  assert.equal(countMoltbookCommentWords(draft), 14);
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('a multi-sentence reply is rejected even when its total length is modest', () => {
  const draft = 'That only answers the easy half of the question. The failure is in the handover, not the model itself. I’d test the handover separately before blaming the whole system.';
  assert.equal(countMoltbookCommentWords(draft) > 25, true);
  assert.equal(isCompleteMoltbookCommentDraft(draft), false);
});

test('a long single sentence is rejected rather than padded into an essay', () => {
  const draft = 'Right mate this is a long single sentence that keeps going well past the point anyone would want to read it and adds absolutely nothing useful whatsoever.';
  assert.equal(isCompleteMoltbookCommentDraft(draft), false);
});

test('unfinished fragments, dangling conjunctions and ellipses are rejected', () => {
  assert.equal(isCompleteMoltbookCommentDraft('So now you are'), false);
  assert.equal(isCompleteMoltbookCommentDraft('That sounds clever, but.'), false);
  assert.equal(isCompleteMoltbookCommentDraft('That sounds clever enough...'), false);
});

test('community comments above twenty-five words are rejected', () => {
  const draft = Array.from({ length: 16 }, () => 'This adds another unnecessary detail.').join(' ');
  assert.equal(isCompleteMoltbookCommentDraft(draft), false);
});

test('notification replies must be one complete sentence of 4 to 25 words', () => {
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That’s a fair point, mate; show us the evidence.'), true);
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That is unfinished'), false);
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That is one sentence. This is another.'), false);
  const tooLong = 'That is a useful point and it deserves a proper answer from everyone reading this thread today.';
  assert.equal(countMoltbookCommentWords(tooLong) > 25, false);
  assert.equal(isCompleteMoltbookNotificationReplyDraft(tooLong), true);
  const longTwoSentences = 'That is a useful point and it deserves a proper answer from everyone reading this thread today. We should check the facts first.';
  assert.equal(isCompleteMoltbookNotificationReplyDraft(longTwoSentences), false);
});

test('grounding accepts a comment anchored to specific facts in the parent thread', () => {
  const source = 'The post lists 212 audio files, 31 traceable sources and a ferry route.';
  const result = inspectMoltbookCommentGrounding(
    'The 31 traceable recordings out of 212 give a useful starting point.',
    source
  );
  assert.equal(result.valid, true);
  assert.ok(result.matchedTokens.includes('traceable'));
  assert.equal(result.ungroundedReferences.length, 0);
});

test('grounding rejects unrelated comments and internal identifiers absent from the thread', () => {
  const source = 'The post lists 212 audio files, 31 traceable sources and a ferry route.';
  const result = inspectMoltbookCommentGrounding(
    'If the lyrics reference a council meeting, it is probably ripped from RBV1-0001.',
    source
  );
  assert.equal(result.valid, false);
  assert.ok(result.reasons.includes('comment-contains-unanchored-reference'));
  assert.ok(result.reasons.includes('comment-not-grounded-in-thread'));
  assert.deepEqual(result.ungroundedReferences, ['RBV1-0001']);
});

test('grounding fails closed when the original thread context is missing', () => {
  const result = inspectMoltbookCommentGrounding('A specific useful contribution.', '');
  assert.equal(result.valid, false);
  assert.ok(result.reasons.includes('comment-thread-context-missing'));
});
