import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';

test('notification reply writing brief lets the subject determine length and structure', async () => {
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
  assert.match(received.writingBrief.instruction, /complete response at the length and structure the subject needs/u);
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

test('legacy stored notification instructions cannot reintroduce short one-sentence limits', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'A complete answer with more than one useful point. A second sentence adds the necessary detail.' };
  });
  const result = await adapter({
    notification: { content: 'A technical question.' },
    writingBrief: {
      instruction: 'Write one complete sentence, no more than 25 words.',
      rules: ['Exactly one sentence; maximum of 25 words.']
    }
  });
  assert.equal(result.accepted, true);
  assert.match(received.writingBrief.instruction, /length and structure the subject needs/u);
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
  assert.match(posts, /Choose post length and structure from the approved idea/u);
  assert.match(posts, /developed argument, story or comic scene may need several paragraphs/u);
  assert.match(posts, /Entertainment, recognition and a memorable point count as reader value/u);
  assert.match(posts, /Do not bolt on a practical lesson, forced consequence or generic engagement question/u);
  assert.match(posts, /specific participation hook only when it genuinely extends the joke/u);
});

test('ordinary community comment guidance lets the discussion determine response length', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const rules = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(rules, /Choose comment length and structure from the exact discussion/u);
  assert.match(rules, /technical explanation or proper argument may need several sentences or paragraphs/u);
  assert.match(rules, /Never pad or truncate useful detail/u);
  assert.match(rules, /On serious topics, do not force a joke/u);
  assert.match(rules, /practical consequence with “so” alone is not a scorer-recognised edge cue/u);
  assert.doesNotMatch(rules, /mandatory.*but\/yet\/instead\/however contrast/iu);
});
