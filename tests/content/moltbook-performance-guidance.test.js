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
  assert.equal(received.maxOutputTokens, 256);
  assert.equal(received.maxInputChars, 1_800);
  assert.equal(received.writingBrief.maxWords, 25);
  assert.equal(received.writingBrief.preferredWords, '8–20 words');
  assert.match(received.writingBrief.instruction, /one complete sentence of 4–25 words/u);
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
  assert.equal(result.aiWriting.reservationId, 'format-check');
});

test('ordinary community comment guidance preserves the retired one-sentence 8–18-word target and 25-word ceiling', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const rules = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(rules, /one complete, punchy sentence/u);
  assert.match(rules, /8–18 words/u);
  assert.match(rules, /never more than 25/u);
  assert.doesNotMatch(rules, /26–70 words/u);
  assert.match(rules, /When the thread suits humour, use a fresh, thread-specific dry aside/u);
  assert.doesNotMatch(rules, /mandatory.*but\/yet\/instead\/however contrast/iu);
});


test('comment and notification prompts request recognisable Rusty wit without forcing humour on serious topics', async () => {
  const { createMoltbookCommentDraftAdapter, getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const comments = getMoltbookWritingGuidance('comment').join(' ');
  let notificationInput;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    notificationInput = input;
    return { accepted: true, text: 'A complete short reply.' };
  });
  await adapter({ notification: { content: 'A comment.' } });
  const notifications = notificationInput.writingBrief.rules.join(' ');
  for (const rules of [comments, notifications]) {
    assert.match(rules, /one natural British personality marker/u);
    assert.match(rules, /one clear dry comic turn/u);
    assert.match(rules, /on serious topics, stay useful and plain without forcing humour/u);
  }
});
