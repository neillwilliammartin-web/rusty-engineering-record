import test from 'node:test';
import assert from 'node:assert/strict';
import { ideaCards } from '../../src/content/idea-cards.js';
import {
  createLearningLedger,
  recordPostOutcome,
  scoreRepetition,
  selectFreshIdea,
  validateIdeaBank,
} from '../../src/content/idea-bank.js';

test('the original post bank contains at least 300 complete, uniquely identified cards', () => {
  const result = validateIdeaBank(ideaCards);
  assert.equal(result.valid, true, JSON.stringify(result.errors));
  assert.ok(ideaCards.length >= 300);
  assert.equal(new Set(ideaCards.map((card) => card.id)).size, ideaCards.length);
  assert.ok(ideaCards.every((card) => card.kind === 'original_post_idea'));
});

test('every card records the creative ingredients needed to spot repetition', () => {
  const required = ['premise', 'angle', 'jokeMechanism', 'openingPattern', 'structure', 'category', 'topics', 'vocabularyTags', 'postThemes', 'seed'];
  for (const card of ideaCards) {
    for (const field of required) assert.ok(card[field], `${card.id} is missing ${field}`);
    assert.ok(Array.isArray(card.topics) && card.topics.length > 0);
    assert.ok(Array.isArray(card.vocabularyTags) && card.vocabularyTags.length > 0);
  }
});

test('bank validation rejects repeated premises even when the wording differs', () => {
  const cards = [
    { id: 'a', kind: 'original_post_idea', premise: 'A council meeting treats potholes like a luxury service' },
    { id: 'b', kind: 'original_post_idea', premise: 'Local officials offer premium subscriptions for road craters' },
  ];
  const result = validateIdeaBank(cards, { minimumCards: 1 });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.includes('premise')));
});

test('repetition scoring notices the same comic idea despite rewritten wording', () => {
  const earlier = {
    premise: 'A council meeting treats potholes like a luxury service',
    angle: 'Residents pay extra for roads that are not broken',
    jokeMechanism: 'bureaucratic absurdity', openingPattern: 'mock official announcement',
    structure: 'fake policy announcement then escalating consequences',
    topics: ['local government', 'roads', 'subscriptions'], vocabularyTags: ['council', 'premium', 'pothole'],
  };
  const later = {
    premise: 'Town hall launches a VIP membership for avoiding road craters',
    angle: 'Drivers buy a pass for ordinary tarmac',
    jokeMechanism: 'bureaucratic absurdity', openingPattern: 'mock official announcement',
    structure: 'fake policy announcement then escalating consequences',
    topics: ['local government', 'roads', 'subscriptions'], vocabularyTags: ['town hall', 'VIP', 'tarmac'],
  };
  assert.ok(scoreRepetition(later, [earlier]) >= 0.65);
});

test('fresh selection skips an idea that repeats recent premises and structures', () => {
  const recent = ideaCards[0];
  const history = [{ cardId: recent.id, ...recent }];
  const selected = selectFreshIdea(ideaCards, history, { maximumSimilarity: 0.64 });
  assert.ok(selected);
  assert.notEqual(selected.card.id, recent.id);
  assert.ok(selected.repetitionScore < 0.64);
});

test('recent category balancing avoids a third post in one subject when a fresh alternative exists', () => {
  const makeCard = (id, category) => ({
    id, kind: 'original_post_idea',
    premise: `A completely distinct premise about ${id} and its consequences`,
    angle: `An unusual angle for ${id}`,
    jokeMechanism: `comic mechanism ${id}`,
    openingPattern: `opening pattern ${id}`,
    structure: `structure ${id}`,
    category, topics: [category, id], vocabularyTags: [category, id],
    postThemes: ['participation'], seed: `seed ${id}`
  });
  const history = [
    { cardId: 'used-transport-one', creativeFingerprint: { category: 'transport' } },
    { cardId: 'used-transport-two', creativeFingerprint: { category: 'transport' } },
    { cardId: 'used-food-one', creativeFingerprint: { category: 'food' } },
  ];
  const cards = [
    makeCard('transport-fresh-one', 'transport'),
    makeCard('food-fresh-one', 'food'),
  ];
  const selected = selectFreshIdea(cards, history, { theme: 'participation' });
  assert.equal(selected.card.id, 'food-fresh-one');
});

test('recent category balancing falls back rather than blocking a slot when all fresh ideas share one category', () => {
  const makeCard = (id) => ({
    id, kind: 'original_post_idea',
    premise: `A unique premise for ${id}`, angle: `Angle ${id}`,
    jokeMechanism: `mechanism ${id}`, openingPattern: `opening ${id}`,
    structure: `structure ${id}`, category: 'transport',
    topics: ['transport', id], vocabularyTags: ['transport', id],
    postThemes: ['participation'], seed: `seed ${id}`
  });
  const history = [
    { cardId: 'used-transport-one', creativeFingerprint: { category: 'transport' } },
    { cardId: 'used-transport-two', creativeFingerprint: { category: 'transport' } },
  ];
  const selected = selectFreshIdea([makeCard('transport-fresh-one'), makeCard('transport-fresh-two')], history, {
    theme: 'participation'
  });
  assert.equal(selected.card.id, 'transport-fresh-one');
});

test('selection returns no card when every available idea is too similar', () => {
  const card = {
    id: 'one', kind: 'original_post_idea', premise: 'The same premise', angle: 'The same angle',
    jokeMechanism: 'deadpan', openingPattern: 'question', structure: 'setup then punchline',
    category: 'daily-life', topics: ['queues'], vocabularyTags: ['queue'], seed: 'A seed',
  };
  const result = selectFreshIdea([card], [{ cardId: 'used', ...card }]);
  assert.equal(result, null);
});

test('performance learning records the idea and observed result without changing the card', () => {
  const card = ideaCards[0];
  const before = structuredClone(card);
  const ledger = createLearningLedger();
  const updated = recordPostOutcome(ledger, card, {
    postId: 'public-post-123', observedAt: '2026-12-07T12:00:00.000Z',
    impressions: 100, likes: 8, comments: 3, replies: 2, outcome: 'published_and_verified',
  });
  assert.equal(updated.entries.length, 1);
  assert.equal(updated.entries[0].cardId, card.id);
  assert.equal(updated.entries[0].creativeFingerprint.premise, card.premise);
  assert.equal(updated.entries[0].performance.likes, 8);
  assert.deepEqual(card, before);
});

test('performance learning rejects unverified public results and impossible counts', () => {
  const card = ideaCards[0];
  assert.throws(() => recordPostOutcome(createLearningLedger(), card, { outcome: 'sent_but_not_checked', likes: 1 }), /verified/);
  assert.throws(() => recordPostOutcome(createLearningLedger(), card, { outcome: 'published_and_verified', postId: 'verified-2', observedAt: '2026-12-07T12:00:00.000Z', likes: -1 }), /non-negative/);
});

test('learning ledger refuses to record the same idea or public post twice', () => {
  const card = ideaCards[0];
  const ledger = recordPostOutcome(createLearningLedger(), card, {
    postId: 'public-post-repeat', observedAt: '2026-12-07T12:00:00.000Z', outcome: 'published_and_verified',
  });
  assert.throws(() => recordPostOutcome(ledger, card, {
    postId: 'public-post-second', observedAt: '2026-12-07T13:00:00.000Z', outcome: 'published_and_verified',
  }), /already been used/);
  assert.throws(() => recordPostOutcome({ version: 1, entries: [{ cardId: 'other-card', postId: 'public-post-repeat' }] }, { ...card, id: 'third-card' }, {
    postId: 'public-post-repeat', observedAt: '2026-12-07T13:00:00.000Z', outcome: 'published_and_verified',
  }), /already been recorded/);
});
