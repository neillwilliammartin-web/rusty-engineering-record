import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';

test('notification reply brief lets the model choose a natural length for the exchange', async () => {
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
  assert.match(received.writingBrief.instruction, /length determined by the subject|Choose the response length|natural length and sentence count the exchange needs/u);
});


test('notification reply adapter preserves full output room on its one repair', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'Fair point, mate; show us the evidence.' };
  });
  const result = await adapter({ retryAttempt: 1, notification: { content: 'Any thoughts?' } });
  assert.equal(result.accepted, true);
  assert.equal(received.maxOutputTokens, 512);
  assert.equal(received.retryAttempt, 1);
  assert.equal(received.writingBrief.preferredWords, 'length determined by the subject');
  assert.match(received.writingBrief.instruction, /format-repair attempt/u);
});

test('notification adapter neutralises legacy one-sentence and word-cap instructions', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'A complete reply with enough room for the useful point.' };
  });
  await adapter({
    notification: { content: 'A detailed technical question.' },
    maxOutputTokens: 128,
    writingBrief: {
      instruction: 'Write one complete 8–18-word sentence, never over 25 words; use up to 3 complete sentences.',
      maxWords: 25,
      preferredWords: '8–20 words',
      rules: ['Keep to one sentence and no more than 25 words.'],
      writingFeedbackRules: ['Use a single sentence only; maximum of 25 words.']
    }
  });
  assert.equal(received.maxOutputTokens, 512);
  assert.equal(received.writingBrief.maxWords, 500);
  assert.equal(received.writingBrief.preferredWords, 'length determined by the subject');
  assert.doesNotMatch(received.writingBrief.instruction, /one complete sentence|8–18-word|never over 25 words|up to 3 complete sentences|25 words|8–20 words/u);
  assert.doesNotMatch(received.writingBrief.rules.join(' '), /one sentence|25 words/u);
  assert.doesNotMatch(received.writingBrief.writingFeedbackRules.join(' '), /one sentence|single sentence|three sentences|25 words|maximum of 25 words/u);
  assert.equal(received.writingBrief.maxSentences, null);
  assert.doesNotMatch(received.writingBrief.writingFeedbackRules.join(' '), /single sentence/u);
  assert.match(received.writingBrief.instruction, /complete response|natural length and sentence count/u);
});

test('notification reply adapter accepts multi-sentence output when the exchange needs it', async () => {
  const adapter = createMoltbookCommentDraftAdapter(async () => ({
    accepted: true,
    text: 'That is one useful point. Here is another separate point.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'format-check', usageVerified: true }
  }));
  const result = await adapter({ notification: { content: 'Any thoughts?' } });
  assert.equal(result.accepted, true, JSON.stringify(result));
  assert.equal(result.reason, undefined);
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
  assert.match(posts, /Choose the post’s length and structure from the approved idea/u);
  assert.match(posts, /go longer when the idea needs room/iu);
  assert.match(posts, /Entertainment, recognition and a memorable point count as reader value/u);
  assert.match(posts, /Do not bolt on a practical lesson, forced consequence or generic engagement question/u);
  assert.match(posts, /specific participation hook only when it genuinely extends the joke/u);
});

test('ordinary community comment guidance lets the point determine reply length', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const rules = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(rules, /A quick observation can be one line/u);
  assert.match(rules, /several complete sentences and paragraphs when needed/u);
  assert.match(rules, /Never pad or truncate useful detail/u);
  assert.doesNotMatch(rules, /one complete, punchy sentence|never more than 25/u);
  assert.match(rules, /On serious topics, do not force a joke/u);
  assert.match(rules, /practical consequence with “so” alone is not a scorer-recognised edge cue/u);
  assert.doesNotMatch(rules, /mandatory.*but\/yet\/instead\/however contrast/iu);
});
