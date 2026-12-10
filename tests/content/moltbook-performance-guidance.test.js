import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';

test('notification reply writing brief enforces one complete sentence of no more than 25 words', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'A complete short reply.' };
  });
  const result = await adapter({ notification: { content: 'A comment.' } });
  assert.equal(result.accepted, true);
  assert.equal(received.maxOutputTokens, 80);
  assert.equal(received.writingBrief.maxWords, 25);
  assert.equal(received.writingBrief.preferredWords, '8–20 words');
  assert.match(received.writingBrief.instruction, /one complete sentence of 4–25 words/u);
  assert.doesNotMatch(received.writingBrief.rules.join(' '), /26–70 words/iu);
});


test('notification reply adapter uses a shorter repair brief on its one retry', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'Fair point, mate; show us the evidence.' };
  });
  const result = await adapter({ retryAttempt: 1, notification: { content: 'Any thoughts?' } });
  assert.equal(result.accepted, true);
  assert.equal(received.maxOutputTokens, 56);
  assert.equal(received.retryAttempt, 1);
  assert.equal(received.writingBrief.preferredWords, '6–14 words');
  assert.match(received.writingBrief.instruction, /format-repair attempt/u);
});

test('notification reply adapter rejects multi-sentence output even when the general comment writer accepts it', async () => {
  const adapter = createMoltbookCommentDraftAdapter(async () => ({
    accepted: true,
    text: 'That is one useful point. Here is another separate point.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'format-check', usageVerified: true }
  }));
  const result = await adapter({ notification: { content: 'Any thoughts?' } });
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'reply-format-check-failed');
  assert.ok(result.draftDiagnostics.reasons.includes('not-one-sentence'));
  assert.equal(result.aiWriting.reservationId, 'format-check');
});


test('notification repair brief uses the exact prior QA findings without retaining rejected draft text', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'Fair point, mate; show us the evidence.' };
  });
  const rejectedDraft = 'This is the original rejected draft and must never be retained.';
  const result = await adapter({
    retryAttempt: 1,
    notification: { content: 'What is the evidence?' },
    previousDraftFeedback: {
      failureReason: 'writing-quality-rejected',
      diagnostics: {
        reasons: ['too-many-words', 'missing-terminal-punctuation', 'not-one-sentence',
          'generic-ai-or-cliche-language', 'repeated-opening', 'unknown-private-detail'],
        wordCount: 38
      },
      rejectedDraft
    }
  });
  assert.equal(result.accepted, true);
  assert.match(received.writingBrief.instruction, /previous reply exceeded the word limit/u);
  assert.match(received.writingBrief.instruction, /did not end with punctuation/u);
  assert.match(received.writingBrief.instruction, /not exactly one sentence/u);
  assert.match(received.writingBrief.instruction, /Remove generic AI or cliché wording/u);
  assert.match(received.writingBrief.instruction, /Choose a different opening/u);
  assert.doesNotMatch(received.writingBrief.instruction, /unknown-private-detail|original rejected draft/u);
  assert.doesNotMatch(JSON.stringify(received.writingBrief), /original rejected draft/u);
});
