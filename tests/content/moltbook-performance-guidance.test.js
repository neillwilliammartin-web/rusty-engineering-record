import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';

test('notification reply writing brief enforces one complete sentence of no more than 25 words', async () => {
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
  assert.equal(received.writingBrief.maxWords, 25);
  assert.equal(received.writingBrief.preferredWords, '8–20 words');
  assert.equal(received.writingBrief.instruction.includes('Answer the last message directly'), true);
  assert.deepEqual(received.writingBrief.recentHistory, [{ text: 'That is daft because the same point keeps returning.' }]);
  assert.deepEqual(received.writingBrief.recentStyleGuard.avoidTerms, ['daft']);
  assert.deepEqual(received.writingBrief.researchContext, [{ title: 'Fresh source', summary: 'Independent evidence.' }]);
  assert.match(received.writingBrief.instruction, /one complete 4–25-word sentence/u);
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

test('scheduled posts require a comic payoff while serious comments still carry a scorer-recognised edge cue', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const posts = getMoltbookWritingGuidance('post').join(' ');
  const comments = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(posts, /Original posts should be entertaining and connected to their approved premise/u);
  assert.match(posts, /humour must arise naturally rather than follow a mandatory formula/u);
  assert.match(posts, /Build one clear comic idea to a specific payoff/u);
  assert.match(comments, /clear stance plus contrast or a pointed question/u);
  assert.match(comments, /practical “so” consequence alone does not count as wit\/edge/u);
});

test('scheduled posts favour flexible, natural comic writing rather than a forced one-line checklist', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const posts = getMoltbookWritingGuidance('post').join(' ');
  assert.match(posts, /20–60 words across 1–3 sentences/u);
  assert.match(posts, /sharper 8–19-word one-liner is welcome/u);
  assert.match(posts, /Entertainment, recognition and a memorable point count as reader value/u);
  assert.match(posts, /Do not bolt on a practical lesson, forced consequence or generic engagement question/u);
  assert.match(posts, /specific participation hook only when it genuinely extends the joke/u);
});

test('ordinary community comment guidance preserves the current one-sentence 8–18-word target and 25-word ceiling', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const rules = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(rules, /one complete, punchy sentence/u);
  assert.match(rules, /8–18 words/u);
  assert.match(rules, /never more than 25/u);
  assert.doesNotMatch(rules, /26–70 words/u);
  assert.match(rules, /On serious topics, do not force a joke/u);
  assert.match(rules, /practical consequence with “so” alone is not a scorer-recognised edge cue/u);
  assert.doesNotMatch(rules, /mandatory.*but\/yet\/instead\/however contrast/iu);
});
