import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';

test('notification reply writing brief lets the exchange determine length and structure', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'A complete short reply.' };
  });
  const result = await adapter({
    notification: { content: 'A comment.' },
    writingBrief: {
      instruction: 'Answer the last message directly and add a useful counterpoint.',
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
  assert.equal(received.writingBrief.instruction.includes('Answer the last message directly'), true);
  assert.deepEqual(received.writingBrief.recentHistory, [{ text: 'That is daft because the same point keeps returning.' }]);
  assert.deepEqual(received.writingBrief.recentStyleGuard.avoidTerms, ['daft']);
  assert.deepEqual(received.writingBrief.researchContext, [{ title: 'Fresh source', summary: 'Independent evidence.' }]);
  assert.match(received.writingBrief.instruction, /response length and paragraph structure/u);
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

test('legacy stored notification instructions cannot reintroduce one-sentence or short-word limits', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'A complete answer with useful detail. A second sentence adds the necessary explanation.' };
  });
  const result = await adapter({
    notification: { content: 'A technical question.' },
    writingBrief: {
      instruction: 'Write one complete 8–18-word sentence; never more than 25 words.',
      rules: ['Exactly one sentence; maximum of 25 words.']
    }
  });
  assert.equal(result.accepted, true);
  assert.match(received.writingBrief.instruction, /Choose the response length and paragraph structure/u);
  assert.doesNotMatch(received.writingBrief.instruction, /one complete sentence|25 words|exactly one sentence/iu);
  assert.doesNotMatch(received.writingBrief.rules.join(' '), /one sentence|25 words/iu);
});

test('notification reply adapter accepts a complete multi-sentence answer', async () => {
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
  assert.match(rules, /Choose comment length and structure from the exact discussion/u);
  assert.match(rules, /technical explanation or proper argument may need several sentences or paragraphs/u);
  assert.match(rules, /Never pad or truncate useful detail/u);
  assert.match(rules, /When humour fits, use a distinctive observation/u);
  assert.doesNotMatch(rules, /mandatory.*but\/yet\/instead\/however contrast/iu);
});
