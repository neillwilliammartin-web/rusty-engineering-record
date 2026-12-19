import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';

test('notification reply writing brief leaves length and paragraph structure to the subject', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'A complete short reply.' };
  });
  const result = await adapter({
    notification: { content: 'A comment.' },
    writingBrief: {
      instruction: 'Write exactly one complete 8–18-word sentence, never more than 25 words. Answer the last message directly and add a useful counterpoint.',
      rules: ['Use one sentence only; no more than 25 words.'],
      writingFeedbackRules: ['Use a single sentence only; maximum of 25 words.'],
      recentHistory: [{ text: 'That is daft because the same point keeps returning.' }],
      recentStyleGuard: { avoidTerms: ['daft'], avoidFrames: ['because-led explanation'], avoidOpenings: ['That-opening'] },
      researchContext: [{ title: 'Fresh source', summary: 'Independent evidence.' }]
    }
  });
  assert.equal(result.accepted, true);
  assert.equal(received.maxOutputTokens, 256);
  assert.equal(received.maxInputChars, 1_800);
  assert.equal(received.writingBrief.maxWords, 500);
  assert.equal(received.writingBrief.preferredWords, 'length determined by the subject');
  assert.equal(received.writingBrief.maxSentences, null);
  assert.equal(received.writingBrief.instruction.includes('Answer the last message directly'), true);
  assert.doesNotMatch(received.writingBrief.instruction, /8–18-word sentence|never more than 25 words|single sentence only|maximum of 25 words/u);
  assert.doesNotMatch(received.writingBrief.rules.join(' '), /one sentence only|25 words/u);
  assert.doesNotMatch(received.writingBrief.writingFeedbackRules.join(' '), /single sentence only|25 words/u);
  assert.deepEqual(received.writingBrief.recentHistory, [{ text: 'That is daft because the same point keeps returning.' }]);
  assert.deepEqual(received.writingBrief.recentStyleGuard.avoidTerms, ['daft']);
  assert.deepEqual(received.writingBrief.researchContext, [{ title: 'Fresh source', summary: 'Independent evidence.' }]);
  assert.match(received.writingBrief.instruction, /substantive reply may need several sentences or paragraphs/u);
  assert.doesNotMatch(received.writingBrief.instruction, /4–25 words|8–20 words|one complete sentence/u);
});


test('notification reply adapter uses a shorter repair brief on its one retry', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'Fair point, mate; show us the evidence.' };
  });
  const result = await adapter({ retryAttempt: 1, notification: { content: 'Any thoughts?' } });
  assert.equal(result.accepted, true);
  assert.equal(received.maxOutputTokens, 256);
  assert.equal(received.retryAttempt, 1);
  assert.equal(received.writingBrief.preferredWords, 'length determined by the subject');
  assert.match(received.writingBrief.instruction, /format-repair attempt/u);
});

test('notification reply adapter accepts multi-sentence output when it is complete', async () => {
  const adapter = createMoltbookCommentDraftAdapter(async () => ({
    accepted: true,
    text: 'That is one useful point. Here is another separate point.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'format-check', usageVerified: true }
  }));
  const result = await adapter({ notification: { content: 'Any thoughts?' } });
  assert.equal(result.accepted, true);
  assert.equal(result.aiWriting.reservationId, 'format-check');
});

test('scheduled posts require a natural premise-specific comic payoff while serious comments may stay plain', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const posts = getMoltbookWritingGuidance('post').join(' ');
  const comments = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(posts, /Every scheduled original post must still have a natural, premise-specific comic payoff/u);
  assert.match(posts, /if the seed cannot support one, hold it and choose a different idea/u);
  assert.match(comments, /humour is optional on serious topics/u);
});

test('ordinary community comment guidance lets the subject determine response length', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const rules = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(rules, /quick observation can be one line/u);
  assert.match(rules, /technical explanation, proper argument or story can use several sentences or paragraphs/u);
  assert.doesNotMatch(rules, /8–18 words|25 words|one complete, punchy sentence/u);
  assert.match(rules, /When humour fits, use a distinctive observation/u);
  assert.doesNotMatch(rules, /mandatory.*but\/yet\/instead\/however contrast/iu);
});
