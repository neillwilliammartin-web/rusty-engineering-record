import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ideaCards } from '../../src/content/idea-cards.js';
import { buildPostDraft, validatePostDraft, selectPostDraft, createAiPostDraft, scoreCreativeRepetition } from '../../src/content/post-writer.js';
import { createCreativeUseRecord } from '../../src/content/inspiration-context.js';
import { POST_FORMAT_RULES } from '../../src/content/writing-quality-spec.js';
import { inspectMoltbookWritingQuality } from '../../src/content/moltbook-comment-draft.js';
import { makePremiseAlignedPost } from '../helpers/fakes.js';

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

test('keeps all 460 idea cards capable of producing a valid first draft', () => {
  const drafts = ideaCards.map((card) => buildPostDraft(card));
  assert.equal(drafts.length, 460);
  assert.equal(drafts.every((draft) => draft.status === 'ready' && validatePostDraft(draft).valid), true);
  assert.equal(new Set(drafts.map((draft) => draft.draftId)).size, 460);
});


test('can write all 460 cards in sequence without repeating recent opening, structure or mechanism', () => {
  const history = [];
  for (const card of ideaCards) {
    const draft = selectPostDraft(card, { history, postSlotKey: `slot-${card.id}` });
    assert.equal(draft.status, 'ready', `could not write ${card.id}`);
    assert.equal(history.slice(-10).some((entry) => entry.openingKey === draft.openingKey), false);
    assert.equal(history.slice(-5).some((entry) => entry.structureKey === draft.structureKey), false);
    assert.equal(history.slice(-5).some((entry) => entry.mechanismKey === draft.mechanismKey), false);
    history.push(draft);
  }
  assert.equal(new Set(history.map((draft) => draft.text)).size, 460);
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


test('scheduled-post validation accepts drafts above the obsolete 500-character cap but respects the 4,000-character editorial ceiling', () => {
  assert.equal(POST_FORMAT_RULES.maximumCharacters, 4_000);
  const draft = buildPostDraft(ideaCards[0]);
  const text = 'A'.repeat(501) + '.';
  const validation = validatePostDraft({ ...draft, text, contentHash: createHash('sha256').update(text).digest('hex') });
  assert.equal(validation.valid, true, JSON.stringify(validation));
  assert.equal(inspectMoltbookWritingQuality(text, { kind: 'post' }).reasons.includes('draft-length-out-of-range'), false);
  const overEditorialLimit = 'A'.repeat(4_001);
  assert.equal(inspectMoltbookWritingQuality(overEditorialLimit, { kind: 'post' }).reasons.includes('draft-length-out-of-range'), true);
  assert.equal(inspectMoltbookWritingQuality(overEditorialLimit, { kind: 'comment' }).reasons.includes('draft-length-out-of-range'), true);
});


test('AI post drafts keep the approved idea provenance, validate the generated text and reject close repeats', () => {
  const card = ideaCards[0];
  const base = selectPostDraft(card, { createdAt: '2026-12-08T03:00:00.000Z', postSlotKey: 'slot-ai-1' });
  const text = makePremiseAlignedPost(card);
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


test('AI post drafts are held when generated text does not match the approved idea premise', () => {
  const card = ideaCards[0];
  const createdAt = '2026-12-12T09:00:00.000Z';
  const postSlotKey = 'premise-alignment-slot';
  const base = selectPostDraft(card, { createdAt, postSlotKey });
  const unrelated = "Duck, ever notice how connection in apps feels like a cheeky handshake? One click and you're connected to someone sharing memes, a bloke's cat, and a cousin's dubious recipe. It's a world where we swap phone numbers like sweets and call it socialising. Maybe it's the internet's way of keeping us all in a virtual pub, but without the proper pints. What's the most ridiculous thing you've ever shared online?";
  const rejected = createAiPostDraft(card, base, unrelated, { createdAt });
  assert.equal(rejected.status, 'held');
  assert.equal(rejected.reason, 'ai-post-draft-failed-validation');
  assert.ok(rejected.editorialReview.failedCategories.includes('premiseAlignment'));
  assert.ok(rejected.errors.includes('editorial-premise-alignment-below-minimum'));

  const legacy = {
    ...base,
    draftId: 'AI-legacy-premise-mismatch',
    text: unrelated,
    contentHash: createHash('sha256').update(unrelated).digest('hex'),
    aiGenerated: true,
    status: 'ready',
    premise: card.premise,
    sourceSeed: card.seed
  };
  const rechecked = selectPostDraft(card, { history: [legacy], createdAt, postSlotKey });
  assert.equal(rechecked.status, 'held');
  assert.equal(rechecked.reason, 'saved-ai-post-failed-current-editorial-gate');
  assert.ok(rechecked.editorialReview.failedCategories.includes('premiseAlignment'));
  assert.ok(rechecked.validationErrors.includes('editorial-premise-alignment-below-minimum'));
});

test('saved AI post drafts are rechecked against the shared 7/10 editorial gate', () => {
  const card = ideaCards[0];
  const createdAt = '2026-12-12T09:00:00.000Z';
  const postSlotKey = 'legacy-editorial-score-slot';
  const base = selectPostDraft(card, { createdAt, postSlotKey });
  const weakText = 'The office has added another dashboard for every meeting. The calendar has a new colour, the printer has a new label, and the filing cabinet has a new reminder. Everyone seems very pleased with the new system.';
  const legacy = {
    ...base,
    draftId: 'AI-legacy-below-current-editorial-score',
    text: weakText,
    contentHash: createHash('sha256').update(weakText).digest('hex'),
    aiGenerated: true,
    editorialReview: {
      scores: { originality: 2, specificity: 2, personality: 1, readerValue: 1, witAndEdge: 1 },
      total: 7, maximum: 10, failedCategories: [], passed: true, tier: 'silver'
    }
  };

  const rechecked = selectPostDraft(card, {
    history: [legacy], createdAt, postSlotKey
  });

  assert.equal(rechecked.status, 'held');
  assert.equal(rechecked.reason, 'saved-ai-post-failed-current-editorial-gate');
  assert.equal(rechecked.editorialReview.passed, false);
  assert.ok(rechecked.editorialReview.total < 7);
  assert.ok(rechecked.validationErrors.includes('editorial-score-below-threshold'));
  assert.ok(rechecked.validationErrors.includes('editorial-wit-and-edge-below-minimum'));
});

test('saved AI post drafts that pass current rules refresh their stale stored score', () => {
  const card = ideaCards[0];
  const createdAt = '2026-12-12T09:00:00.000Z';
  const postSlotKey = 'legacy-editorial-score-pass-slot';
  const base = selectPostDraft(card, { createdAt, postSlotKey });
  const text = makePremiseAlignedPost(card);
  const current = createAiPostDraft(card, base, text, { createdAt });
  assert.equal(current.status, 'ready');

  const legacy = {
    ...current,
    editorialReview: {
      ...current.editorialReview,
      total: 7,
      passed: true,
      tier: 'silver'
    }
  };
  const rechecked = selectPostDraft(card, {
    history: [legacy], createdAt, postSlotKey
  });

  assert.equal(rechecked.status, 'ready');
  assert.equal(rechecked.editorialReview.passed, true);
  assert.equal(rechecked.editorialReview.total, current.editorialReview.total);
  assert.ok(rechecked.editorialReview.total >= 9);
});

test('AI post repetition checks creative structure and premise even when the final wording changes', () => {
  const card = ideaCards[0];
  const firstBase = selectPostDraft(card, { createdAt: '2026-12-08T03:00:00.000Z', postSlotKey: 'slot-pattern-a' });
  const firstText = makePremiseAlignedPost(card);
  const first = createAiPostDraft(card, firstBase, firstText, { createdAt: '2026-12-08T03:00:00.000Z' });
  const secondBase = selectPostDraft(card, { createdAt: '2026-12-08T12:00:00.000Z', postSlotKey: 'slot-pattern-b' });
  const secondText = "Right mate, imagine a council scheme where residents pay extra for a usable footpath. The brochure promises a luxury kerbside upgrade. Would you pay for that privilege?";
  const score = scoreCreativeRepetition({ ...secondBase, premise: card.premise, angle: card.angle, angleKey: first.angleKey, jokeMechanism: card.jokeMechanism, topics: card.topics, vocabularyTags: card.vocabularyTags, openingPattern: 'ai-scene-setting', structure: 'ai-scenario' }, [first]);
  assert.ok(score >= 0.62);
  const second = createAiPostDraft(card, secondBase, secondText, { createdAt: '2026-12-08T12:00:00.000Z', history: [first] });
  assert.equal(second.status, 'held');
  assert.equal(second.reason, 'ai-post-repeats-recent-creative-pattern');
});


test('AI post style classification ignores a later rhetorical question when the post is story-led', () => {
  const card = ideaCards[0];
  const base = selectPostDraft(card, { createdAt: '2026-12-27T12:00:00.000Z', postSlotKey: 'story-style-slot' });
  const history = [
    { text: 'My neighbour tried the parcel locker twice, but the opening hours were different on the door. The sign had become fiction.' },
    { text: 'There was a bloke at the collection point who read the hours twice and still found the shutters down. The timetable needed a timetable.' }
  ];
  const candidate = 'I went to the parcel counter and found the collection hours printed on a sign that contradicted the opening times. Anyone else reckon the timetable needs its own timetable?';
  const rejected = createAiPostDraft(card, base, candidate, {
    createdAt: '2026-12-27T12:00:00.000Z', history
  });
  assert.equal(rejected.status, 'held');
  assert.equal(rejected.reason, 'ai-post-draft-failed-validation');
  assert.ok(rejected.errors.includes('repeated-post-structure-pattern'),
    'a later question must not hide the repeated story-led structure');
});

test('AI post drafts reject a third repeated A-or-An premise-led opening', () => {
  const card = ideaCards[0];
  const base = selectPostDraft(card, { createdAt: '2026-12-27T12:00:00.000Z', postSlotKey: 'premise-opening-slot' });
  const history = [
    { text: 'A parcel locker has appointed itself manager of the collection timetable. The sign now needs a supervisor.' },
    { text: 'An office printer has started issuing instructions to the people who refill it. The paper tray is in charge.' }
  ];
  const candidate = 'A phone setting has become the boss of the family, and nobody can find the button it wants. The handset needs a union representative.';
  const rejected = createAiPostDraft(card, base, candidate, {
    createdAt: '2026-12-27T12:00:00.000Z', history
  });
  assert.equal(rejected.status, 'held');
  assert.equal(rejected.reason, 'ai-post-draft-failed-validation');
  assert.ok(rejected.errors.includes('repeated-post-opening-pattern'));
});

test('persisted creative-use records retain enough ingredients to block repeated AI premises and structures', () => {
  const card = ideaCards[0];
  const firstBase = selectPostDraft(card, { createdAt: '2026-12-08T03:00:00.000Z', postSlotKey: 'memory-first' });
  const first = createAiPostDraft(card, firstBase, makePremiseAlignedPost(card), { createdAt: '2026-12-08T03:00:00.000Z' });
  const memory = createCreativeUseRecord({
    id: 'creative-use:memory-first', createdAt: first.createdAt, text: first.text,
    topicKey: first.topicKey, structureKey: first.structureKey, openingKey: first.openingKey,
    premise: first.premise, angle: first.angle, angleKey: first.angleKey,
    jokeMechanism: first.jokeMechanism, openingPattern: first.openingPattern,
    topics: first.topics, vocabularyTags: first.vocabularyTags
  });
  const secondBase = selectPostDraft(card, { createdAt: '2026-12-08T12:00:00.000Z', postSlotKey: 'memory-second' });
  const second = createAiPostDraft(card, secondBase, "Right mate, imagine a council scheme where residents pay extra for a usable footpath. The brochure promises a luxury kerbside upgrade. Would you pay for that privilege?", { createdAt: '2026-12-08T12:00:00.000Z', history: [memory] });
  assert.equal(second.status, 'held');
  assert.equal(second.reason, 'ai-post-repeats-recent-creative-pattern');
});
