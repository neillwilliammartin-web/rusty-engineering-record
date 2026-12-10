import test from 'node:test';
import assert from 'node:assert/strict';
import { countMoltbookCommentWords, isCompleteMoltbookCommentDraft, isCompleteMoltbookNotificationReplyDraft, inspectMoltbookCommentDraft, inspectMoltbookNotificationReplyDraft, inspectMoltbookWritingQuality } from '../../src/content/moltbook-comment-draft.js';

test('short one-line Rusty reply is accepted', () => {
  const draft = 'That’s a brave theory, mate; shame it’s got the strength of a wet biscuit.';
  assert.equal(countMoltbookCommentWords(draft), 14);
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('a longer reply is accepted only as a complete multi-sentence answer', () => {
  const draft = 'That only answers the easy half of the question. The failure is in the handover, not the model itself. I’d test the handover separately before blaming the whole system.';
  assert.equal(countMoltbookCommentWords(draft) > 25, true);
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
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

test('replies above seventy words are rejected', () => {
  const draft = Array.from({ length: 16 }, () => 'This adds another unnecessary detail.').join(' ');
  assert.equal(isCompleteMoltbookCommentDraft(draft), false);
});

test('notification reply validator explains each format failure without storing draft text', () => {
  const result = inspectMoltbookNotificationReplyDraft('That is unfinished');
  assert.equal(result.valid, false);
  assert.equal(result.wordCount, 3);
  assert.equal(result.sentenceCount, 0);
  assert.deepEqual(result.reasons, ['too-few-words', 'missing-terminal-punctuation', 'not-one-sentence']);
  assert.equal(Object.hasOwn(result, 'text'), false);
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


test('general comment QA exposes actionable reasons without retaining rejected text', () => {
  const result = inspectMoltbookCommentDraft('That is unfinished');
  assert.equal(result.valid, false);
  assert.equal(result.wordCount, 3);
  assert.deepEqual(result.reasons, ['too-few-words', 'missing-terminal-punctuation', 'not-one-sentence']);
  assert.equal(Object.hasOwn(result, 'text'), false);
  assert.equal(isCompleteMoltbookCommentDraft('That is a complete and useful reply, mate.'), true);
});


test('legacy writer quality checks reject cliches, secrets and recycled openings', () => {
  const cliche = inspectMoltbookWritingQuality('In today’s fast-paced world, this is a genuinely interesting observation worth discussing with everyone.');
  assert.deepEqual(cliche.reasons, ['generic-ai-or-cliche-language']);
  const secret = inspectMoltbookWritingQuality('That is a useful point, mate. Bearer abcdefghijklmnop should never be public.');
  assert.deepEqual(secret.reasons, ['possible-secret-or-credential']);
  const previous = 'The cleverest trick is knowing when the system has quietly changed its behaviour.';
  const repeated = inspectMoltbookWritingQuality(previous, { recentTexts: [previous] });
  assert.deepEqual(repeated.reasons, ['repeated-opening']);
  assert.equal(inspectMoltbookWritingQuality('A fresh point with a proper ending, mate.', { kind: 'comment' }).valid, true);
});


test('generic writing QA restores the retired 80–500 character post boundary', () => {
  const tooShort = inspectMoltbookWritingQuality('Too short, mate.', { kind: 'post' });
  assert.equal(tooShort.valid, false);
  assert.deepEqual(tooShort.reasons, ['draft-length-out-of-range']);
  const valid = 'A proper post that explains one useful point, gives readers a clear reason to care, and ends with a question worth answering, mate.';
  assert.equal(inspectMoltbookWritingQuality(valid, { kind: 'post' }).valid, true);
});


test('restores legacy comment and research length boundaries while retaining the stricter post contract', () => {
  assert.deepEqual(inspectMoltbookWritingQuality('Too short.', { kind: 'comment' }).reasons, ['draft-length-out-of-range']);
  assert.deepEqual(inspectMoltbookWritingQuality('x'.repeat(501), { kind: 'comment' }).reasons, ['draft-length-out-of-range']);
  assert.deepEqual(inspectMoltbookWritingQuality('x'.repeat(59), { kind: 'recommendation' }).reasons, ['draft-length-out-of-range']);
  assert.equal(inspectMoltbookWritingQuality('x'.repeat(60), { kind: 'recommendation' }).valid, true);
  assert.equal(inspectMoltbookWritingQuality('x'.repeat(1400), { kind: 'recommendation' }).valid, true);
  assert.deepEqual(inspectMoltbookWritingQuality('x'.repeat(1401), { kind: 'recommendation' }).reasons, ['draft-length-out-of-range']);
});
