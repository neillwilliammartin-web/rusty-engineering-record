import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ideaCards } from '../../src/content/idea-cards.js';
import { buildPostDraft, validatePostDraft, selectPostDraft, createAiPostDraft, scoreCreativeRepetition } from '../../src/content/post-writer.js';
import { createCreativeUseRecord } from '../../src/content/inspiration-context.js';
import { POST_DRAFT_QA_GUIDANCE, postDraftQaInstruction } from '../../src/application/heartbeat-engine.js';
import { EDITORIAL_SCORE_CATEGORIES, WRITING_LESSON_GUIDANCE, scoreMoltbookEditorialDraft } from '../../src/content/writing-quality-spec.js';

test('builds a finished, self-contained Rusty post from an approved idea card', () => {
  const card = ideaCards[0];
  const result = buildPostDraft(card, { createdAt: '2026-12-07T19:00:00.000Z' });
  assert.equal(result.status, 'ready');
  assert.equal(result.cardId, card.id);
  assert.ok(result.text.length >= 80 && result.text.length <= 500);
  assert.equal(result.text, result.text.trim());
  assert.ok(result.text.toLowerCase().includes(card.seed.toLowerCase()));
  assert.ok(result.text.toLowerCase().includes(card.premise.toLowerCase()));
  assert.equal(validatePostDraft(result).valid, true);
});

test('rejects an AI post that ends mid-quote even when its content hash matches', () => {
  const draft = buildPostDraft(ideaCards[0]);
  const text = 'A complete-looking opening followed by a quoted phrase that never closes “';
  const contentHash = createHash('sha256').update(text).digest('hex');
  const validation = validatePostDraft({ ...draft, text, contentHash });
  assert.equal(validation.valid, false);
  assert.ok(validation.errors.includes('post ending is incomplete or unpunctuated'));
  assert.ok(validation.errors.includes('post contains an unfinished quotation'));
});

test('uses stable copy for the same card and does not invent a factual claim', () => {
  const first = buildPostDraft(ideaCards[0]);
  const second = buildPostDraft(ideaCards[0]);
  assert.equal(first.text, second.text);
  assert.equal(first.claimType, 'satire_or_opinion');
  assert.equal(first.text.includes('According to the latest figures'), false);
});

test('chooses a different opening, structure and joke mechanism when recent copy overlaps', () => {
  const first = buildPostDraft(ideaCards[0]);
  const nextCard = ideaCards.find((card) => card.id !== ideaCards[0].id && card.postThemes[0] === ideaCards[0].postThemes[0]);
  const second = buildPostDraft(nextCard, { history: [first] });
  assert.notEqual(second.openingKey, first.openingKey);
  assert.notEqual(second.structureKey, first.structureKey);
  assert.notEqual(second.mechanismKey, first.mechanismKey);
  assert.equal(second.status, 'ready');
});

test('holds rather than recycling a draft when every allowed pattern is exhausted', () => {
  const card = ideaCards[0];
  const first = buildPostDraft(card);
  const exhausted = Array.from({ length: 100 }, (_, index) => ({
    ...first,
    draftId: `old-${index}`,
    postSlotKey: `old-slot-${index}`,
    text: `old text ${index}`,
  }));
  const result = selectPostDraft(card, { history: exhausted });
  assert.equal(result.status, 'held');
  assert.equal(result.reason, 'no-fresh-draft-pattern');
});

test('keeps all 300 idea cards capable of producing a valid first draft', () => {
  const drafts = ideaCards.map((card) => buildPostDraft(card));
  assert.equal(drafts.length, 300);
  assert.equal(drafts.every((draft) => draft.status === 'ready' && validatePostDraft(draft).valid), true);
  assert.equal(new Set(drafts.map((draft) => draft.draftId)).size, 300);
});


test('can write all 300 cards in sequence without repeating recent opening, structure or mechanism', () => {
  const history = [];
  for (const card of ideaCards) {
    const draft = selectPostDraft(card, { history, postSlotKey: `slot-${card.id}` });
    assert.equal(draft.status, 'ready', `could not write ${card.id}`);
    assert.equal(history.slice(-10).some((entry) => entry.openingKey === draft.openingKey), false);
    assert.equal(history.slice(-5).some((entry) => entry.structureKey === draft.structureKey), false);
    assert.equal(history.slice(-5).some((entry) => entry.mechanismKey === draft.mechanismKey), false);
    history.push(draft);
  }
  assert.equal(new Set(history.map((draft) => draft.text)).size, 300);
});


test('returns the exact same saved draft when the same post slot is retried', () => {
  const card = ideaCards[0];
  const first = selectPostDraft(card, { postSlotKey: 'same-slot', createdAt: '2026-12-07T09:00:00.000Z' });
  const retry = selectPostDraft(card, { history: [first], postSlotKey: 'same-slot', createdAt: '2026-12-07T09:05:00.000Z' });
  assert.deepEqual(retry, first);
});

test('some post patterns use a specific participation hook rather than a generic engagement-bait ending', () => {
  const card = ideaCards.find((item) => item.postThemes.includes('participation')) ?? ideaCards[0];
  const drafts = Array.from({ length: 80 }, (_, index) => buildPostDraft({ ...card, id: `${card.id}-hook-${index}` }));
  const withQuestion = drafts.find((draft) => draft.status === 'ready' && draft.text.includes('?'));
  assert.ok(withQuestion, 'the pattern bank should offer a question-led ending');
  assert.ok(withQuestion.text.length <= 500);
  assert.equal(validatePostDraft(withQuestion).valid, true);
});


test('AI post drafts keep the approved idea provenance, validate the generated text and reject close repeats', () => {
  const card = ideaCards[0];
  const base = selectPostDraft(card, { createdAt: '2026-12-08T03:00:00.000Z', postSlotKey: 'slot-ai-1' });
  const text = 'A robot can organise the office, but apparently nobody has told it where the kettle lives. We have automated everything except the one machine that actually matters. What would you delegate first?';
  const draft = createAiPostDraft(card, base, text, {
    createdAt: '2026-12-08T03:00:00.000Z', inspirationIds: ['inspiration-a'], researchIds: ['research-a']
  });
  assert.equal(draft.status, 'ready');
  assert.equal(draft.aiGenerated, true);
  assert.equal(draft.sourceSeed, card.seed);
  assert.equal(draft.postSlotKey, 'slot-ai-1');
  assert.deepEqual(draft.creativeInspirationIds, ['inspiration-a']);
  assert.deepEqual(draft.creativeResearchIds, ['research-a']);
  assert.equal(validatePostDraft(draft).valid, true);
  assert.equal(createAiPostDraft(card, base, text, {
    createdAt: '2026-12-08T03:00:00.000Z', history: [{ text }]
  }).reason, 'ai-post-too-similar-to-recent-history');
});


test('AI post repetition checks creative structure and premise even when the final wording changes', () => {
  const card = ideaCards[0];
  const firstBase = selectPostDraft(card, { createdAt: '2026-12-08T03:00:00.000Z', postSlotKey: 'slot-pattern-a' });
  const firstText = 'A robot can organise the office, but apparently nobody has told it where the kettle lives. We have automated everything except the one machine that actually matters. What would you delegate first?';
  const first = createAiPostDraft(card, firstBase, firstText, { createdAt: '2026-12-08T03:00:00.000Z' });
  const secondBase = selectPostDraft(card, { createdAt: '2026-12-08T12:00:00.000Z', postSlotKey: 'slot-pattern-b' });
  const secondText = 'Imagine the office running itself perfectly, right up until somebody asks the clever system to make a cup of tea. The technology is impressive, but the kettle remains undefeated.';
  const score = scoreCreativeRepetition({ ...secondBase, premise: card.premise, angle: card.angle, angleKey: first.angleKey, jokeMechanism: card.jokeMechanism, topics: card.topics, vocabularyTags: card.vocabularyTags, openingPattern: 'ai-scene-setting', structure: 'ai-scenario' }, [first]);
  assert.ok(score >= 0.62);
  const second = createAiPostDraft(card, secondBase, secondText, { createdAt: '2026-12-08T12:00:00.000Z', history: [first] });
  assert.equal(second.status, 'held');
  assert.equal(second.reason, 'ai-post-repeats-recent-creative-pattern');
});


test('persisted creative-use records retain enough ingredients to block repeated AI premises and structures', () => {
  const card = ideaCards[0];
  const firstBase = selectPostDraft(card, { createdAt: '2026-12-08T03:00:00.000Z', postSlotKey: 'memory-first' });
  const first = createAiPostDraft(card, firstBase, 'A robot can organise the office, but apparently nobody has told it where the kettle lives. We have automated everything except the one machine that actually matters. What would you delegate first?', { createdAt: '2026-12-08T03:00:00.000Z' });
  const memory = createCreativeUseRecord({
    id: 'creative-use:memory-first', createdAt: first.createdAt, text: first.text,
    topicKey: first.topicKey, structureKey: first.structureKey, openingKey: first.openingKey,
    premise: first.premise, angle: first.angle, angleKey: first.angleKey,
    jokeMechanism: first.jokeMechanism, openingPattern: first.openingPattern,
    topics: first.topics, vocabularyTags: first.vocabularyTags
  });
  const secondBase = selectPostDraft(card, { createdAt: '2026-12-08T12:00:00.000Z', postSlotKey: 'memory-second' });
  const second = createAiPostDraft(card, secondBase, 'The office system has been upgraded again. It can now organise every document, schedule every meeting and predict every delay, but it still cannot tell you where the kettle has gone.', { createdAt: '2026-12-08T12:00:00.000Z', history: [memory] });
  assert.equal(second.status, 'held');
  assert.equal(second.reason, 'ai-post-repeats-recent-creative-pattern');
});


test('preserves safe provider completion diagnostics when final post QA rejects a draft', () => {
  const card = ideaCards[0];
  const base = selectPostDraft(card, { createdAt: '2026-12-08T03:00:00.000Z', postSlotKey: 'slot-ai-diagnostics' });
  const responseDiagnostics = {
    completionState: 'incomplete',
    finishReason: 'length',
    incompleteReason: null,
    responseShape: ['response'],
    textCharacters: 112,
    outputTokens: 240
  };
  const result = createAiPostDraft(
    card,
    base,
    'The kettle has more authority in this house than the calendar; at least it knows when everyone needs a proper break',
    { createdAt: '2026-12-08T03:00:00.000Z', responseDiagnostics }
  );
  assert.equal(result.status, 'held');
  assert.ok(result.errors.includes('post ending is incomplete or unpunctuated'));
  assert.deepEqual(result.responseDiagnostics, responseDiagnostics);
});


test('AI post draft must pass independent originality, specificity, personality and reader-value scoring', () => {
  const card = ideaCards[0];
  const base = selectPostDraft(card, { createdAt: '2026-12-08T03:00:00.000Z', postSlotKey: 'slot-editorial-score' });
  const strong = createAiPostDraft(card, base,
    'Right mate, the kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?',
    { createdAt: '2026-12-08T03:00:00.000Z' });
  assert.equal(strong.status, 'ready');
  assert.equal(strong.editorialReview.passed, true);
  assert.ok(['gold', 'silver'].includes(strong.editorialReview.tier));
  assert.deepEqual(Object.keys(strong.editorialReview.scores), ['originality', 'specificity', 'personality', 'readerValue']);

  const weak = createAiPostDraft(card, base,
    'This is a thing. It is good.',
    { createdAt: '2026-12-08T03:00:00.000Z' });
  assert.equal(weak.status, 'held');
  assert.ok(weak.errors.some(error => error.startsWith('editorial-')));
  assert.ok(weak.editorialReview.failedCategories.length > 0);
});


test('every deterministic post QA failure has an instruction loaded into the one-rewrite prompt', () => {
  const source = readFileSync(new URL('../../src/content/post-writer.js', import.meta.url), 'utf8');
  const emitted = new Set([...source.matchAll(/errors.push\('([^']+)'\)/gu)].map(match => match[1]));
  for (const key of emitted) {
    assert.equal(typeof POST_DRAFT_QA_GUIDANCE[key], 'string', 'unmapped post QA failure: ' + key);
    const instruction = postDraftQaInstruction({ errors: [key] });
    assert.ok(instruction.includes(POST_DRAFT_QA_GUIDANCE[key]), 'lesson not injected for ' + key);
  }
  for (const category of EDITORIAL_SCORE_CATEGORIES) {
    const key = 'editorial-' + category.replace(/[A-Z]/gu, letter => '-' + letter.toLowerCase()) + '-below-minimum';
    assert.equal(typeof WRITING_LESSON_GUIDANCE[key], 'string', 'unmapped editorial category: ' + category);
    assert.ok(postDraftQaInstruction({ errors: [key] }).includes(WRITING_LESSON_GUIDANCE[key]));
  }
  assert.ok(postDraftQaInstruction({ errors: ['editorial-score-below-threshold'] }).includes(
    WRITING_LESSON_GUIDANCE['editorial-score-below-threshold']
  ));
});

test('editorial rubric rejects generic text and accepts a specific, lively, useful Rusty post', () => {
  const weak = scoreMoltbookEditorialDraft('This is a thing. It is good.');
  assert.equal(weak.passed, false);
  const strong = scoreMoltbookEditorialDraft(
    'Right mate, the kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?'
  );
  assert.equal(strong.passed, true);
  assert.ok(strong.total >= 4);
  assert.ok(Object.values(strong.scores).every(score => score >= 1));
});
