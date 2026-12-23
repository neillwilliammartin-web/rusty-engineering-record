import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';

test('notification reply writing brief leaves length and structure to the subject', async () => {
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
  assert.equal(received.writingBrief.instruction.includes('Answer the last message directly'), true);
  assert.deepEqual(received.writingBrief.recentHistory, [{ text: 'That is daft because the same point keeps returning.' }]);
  assert.deepEqual(received.writingBrief.recentStyleGuard.avoidTerms, ['daft']);
  assert.deepEqual(received.writingBrief.researchContext, [{ title: 'Fresh source', summary: 'Independent evidence.' }]);
  assert.match(received.writingBrief.instruction, /complete response at the length the subject requires/u);
  assert.doesNotMatch(received.writingBrief.instruction, /4–25|8–20|one complete sentence/u);
});


test('notification reply adapter keeps enough output capacity on its one repair', async () => {
  let received;
  const adapter = createMoltbookCommentDraftAdapter(async input => {
    received = input;
    return { accepted: true, text: 'Fair point, mate; show us the evidence.' };
  });
  const result = await adapter({ retryAttempt: 1, notification: { content: 'Any thoughts?' } });
  assert.equal(result.accepted, true);
  assert.equal(received.maxOutputTokens, 256);
  assert.equal(received.retryAttempt, 1);
  assert.match(received.writingBrief.instruction, /format-repair attempt/u);
});

test('notification reply adapter accepts multiple complete sentences when the answer needs them', async () => {
  const adapter = createMoltbookCommentDraftAdapter(async () => ({
    accepted: true,
    text: 'That is one useful point. Here is another separate point.',
    aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'format-check', usageVerified: true }
  }));
  const result = await adapter({ notification: { content: 'Any thoughts?' } });
  assert.equal(result.accepted, true);
  assert.equal(result.aiWriting.reservationId, 'format-check');
});

test('scheduled posts allow a strong argument without requiring a comic payoff', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const posts = getMoltbookWritingGuidance('post').join(' ');
  const comments = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(posts, /Use only the approved premise and supported everyday details/u);
  assert.match(posts, /A premise-specific comic turn is welcome but not compulsory/u);
  assert.match(posts, /sharp observation, argued opinion, recognisable truth or pointed question can provide wit, edge and reader value/u);
  assert.doesNotMatch(posts, /mandatory comic payoff|Build a visible comic turn from setup/u);
  assert.match(posts, /Use two precise details from the approved premise; add a third only when the seed naturally supports it/u);
  assert.doesNotMatch(posts, /at least three concrete details|if the seed cannot support them, choose another approved seed or hold/u);
  assert.match(posts, /confident point of view sharpened by natural contrast/u);
  assert.match(comments, /clear, varied stance in Rusty’s natural London voice/u);
  assert.match(comments, /make reader value explicit with a reason/u);
  assert.match(comments, /visible, natural edge through contrast/u);
  assert.match(comments, /Serious topics need no gag/u);
  assert.match(comments, /No fixed word count, mandatory first-person phrasing or forced joke/u);
  assert.match(comments, /practical consequence with “so” alone may not add much by itself/u);
});

test('scheduled posts favour flexible, natural comic writing rather than a forced one-line checklist', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const posts = getMoltbookWritingGuidance('post').join(' ');
  assert.match(posts, /Choose post length and structure from the approved idea/u);
  assert.match(posts, /multi-paragraph comic scene/u);
  assert.match(posts, /Entertainment, recognition and a memorable point count as reader value/u);
  assert.match(posts, /Do not bolt on a practical lesson, forced consequence or generic engagement question/u);
  assert.match(posts, /specific participation hook only when it genuinely extends the joke/u);
});

test('ordinary community comment guidance leaves length and sentence count to the subject', async () => {
  const { getMoltbookWritingGuidance } = await import('../../src/content/moltbook-performance-guidance.js');
  const rules = getMoltbookWritingGuidance('comment').join(' ');
  assert.match(rules, /Choose comment length and structure from the subject, question and value Rusty can add/u);
  assert.match(rules, /several sentences or paragraphs/u);
  assert.doesNotMatch(rules, /8–18 words|25 words|one complete, punchy sentence/u);
  assert.match(rules, /when a technical explanation is genuinely useful, explain it fully in everyday words/u);
  assert.doesNotMatch(rules, /Prefer one clear, human observation over a technical explanation/u);
  assert.match(rules, /On serious topics, do not force a joke/u);
  assert.match(rules, /practical consequence with “so” alone may not add much by itself/u);
  assert.match(rules, /reason, distinction, risk, trade-off, benefit or genuine question/u);
  assert.match(rules, /visible, natural edge/u);
  assert.match(rules, /direct follow-up to a concrete point in the exact thread/u);
  assert.match(rules, /never tack on a generic engagement question/u);
  assert.doesNotMatch(rules, /mandatory.*but\/yet\/instead\/however contrast/iu);
});
