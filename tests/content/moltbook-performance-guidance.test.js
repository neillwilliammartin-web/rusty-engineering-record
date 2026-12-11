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
  assert.match(received.writingBrief.instruction, /One complete sentence, 8–20 words/u);
  assert.match(received.writingBrief.instruction, /No second sentence/u);
  assert.ok(received.writingBrief.instruction.length <= 180);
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
  assert.match(received.writingBrief.instruction, /Format repair: one complete sentence, 6–14 words/u);
  assert.match(received.writingBrief.instruction, /End with punctuation/u);
  assert.ok(received.writingBrief.instruction.length <= 180);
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
  assert.equal(result.aiWriting.reservationId, 'format-check');
});
