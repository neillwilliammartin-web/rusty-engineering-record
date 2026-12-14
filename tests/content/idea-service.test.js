import test from 'node:test';
import assert from 'node:assert/strict';
import { ideaCards } from '../../src/content/idea-cards.js';
import { reserveIdeaForPost, recordVerifiedIdeaOutcome, POST_THEMES } from '../../src/content/idea-service.js';
import { createInMemoryRepository } from '../../src/testing/in-memory-repository.js';
import { createFakeClock } from '../helpers/fakes.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';

function fixture() {
  const clock = createFakeClock('2026-12-07T09:00:00.000Z');
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 },
  });
  return createInMemoryRepository({ clock, limits });
}

test('all five scheduled post themes match the real daily slots and have suitable original ideas', async () => {
  const repository = fixture();
  const slots = createDailyPostSlots('2026-12-07');
  assert.deepEqual(slots.map((slot) => slot.name), POST_THEMES);
  for (const slot of slots) {
    const result = await reserveIdeaForPost(repository, ideaCards, {
      theme: slot.name, postSlotKey: slot.key, selectedAt: slot.scheduledAtUtc,
    });
    assert.ok(result?.card, `No idea selected for ${slot.name}`);
    assert.ok(result.card.postThemes.includes(slot.name));
    assert.equal(result.ideaUse.theme, slot.name);
  }
});

test('old original-post material stays excluded even beyond the most recent one hundred reservations', async () => {
  const repository = fixture();
  const repeated = ideaCards[0];
  for (let index = 0; index < 100; index += 1) {
    await repository.saveIdeaUse({
      id: `recent-use-${index}`,
      cardId: `unrelated-card-${index}`,
      postSlotKey: `recent-slot-${index}`,
      theme: 'participation',
      selectedAt: new Date(Date.parse('2026-12-14T12:00:00.000Z') - index * 60_000).toISOString(),
      creativeFingerprint: {
        premise: `Unrelated archived premise ${index}`,
        angle: `A distinct angle ${index}`,
        jokeMechanism: 'dry observation',
        openingPattern: `opening-${index}`,
        structure: `structure-${index}`,
        category: 'archive',
        topics: [`archive-${index}`],
        vocabularyTags: [`word-${index}`]
      },
      status: 'reserved'
    });
  }
  await repository.saveIdeaUse({
    id: 'legacy-rewritten-material',
    cardId: 'different-legacy-card-id',
    postSlotKey: 'legacy-old-slot',
    theme: 'participation',
    selectedAt: '2026-12-01T09:00:00.000Z',
    creativeFingerprint: {
      premise: repeated.premise,
      angle: repeated.angle,
      jokeMechanism: repeated.jokeMechanism,
      openingPattern: repeated.openingPattern,
      structure: repeated.structure,
      category: repeated.category,
      topics: repeated.topics,
      vocabularyTags: repeated.vocabularyTags
    },
    status: 'reserved'
  });

  const selected = await reserveIdeaForPost(repository, ideaCards, {
    theme: 'participation',
    postSlotKey: 'new-slot-after-archive',
    selectedAt: '2026-12-14T13:00:00.000Z'
  });
  assert.ok(selected?.card);
  assert.notEqual(selected.card.id, repeated.id);
});

test('a selected card is reserved before it can be selected for another slot', async () => {
  const repository = fixture();
  const first = await reserveIdeaForPost(repository, ideaCards, {
    theme: 'participation', postSlotKey: 'slot-a', selectedAt: '2026-12-07T09:00:00.000Z',
  });
  const second = await reserveIdeaForPost(repository, ideaCards, {
    theme: 'participation', postSlotKey: 'slot-b', selectedAt: '2026-12-07T10:00:00.000Z',
  });
  assert.notEqual(first.card.id, second.card.id);
  assert.equal((await repository.listIdeaHistory(10)).length, 2);
});

test('repeating the same post slot returns its original reserved idea', async () => {
  const repository = fixture();
  const args = { theme: 'interesting-discovery', postSlotKey: 'same-slot', selectedAt: '2026-12-07T14:00:00.000Z' };
  const first = await reserveIdeaForPost(repository, ideaCards, args);
  const retry = await reserveIdeaForPost(repository, ideaCards, args);
  assert.equal(retry.card.id, first.card.id);
  assert.equal(retry.reusedSlot, true);
  assert.equal((await repository.listIdeaHistory(10)).length, 1);
});

test('verified post outcome is linked to its reserved idea in repository history', async () => {
  const repository = fixture();
  const selected = await reserveIdeaForPost(repository, ideaCards, {
    theme: 'mischief-humour', postSlotKey: 'slot-mischief-humour', selectedAt: '2026-12-07T21:00:00.000Z',
  });
  const saved = await recordVerifiedIdeaOutcome(repository, selected.card.id, {
    postId: 'public-mischief-humour-1', observedAt: '2026-12-07T21:15:00.000Z',
    outcome: 'published_and_verified', metrics: { impressions: 50, likes: 5, comments: 2, replies: 1 },
  });
  assert.equal(saved.status, 'published_and_verified');
  assert.equal(saved.cardId, selected.card.id);
  assert.equal((await repository.listIdeaHistory(10))[0].performance.metrics.likes, 5);
});

test('a reused slot cannot silently change its scheduled theme', async () => {
  const repository = fixture();
  await reserveIdeaForPost(repository, ideaCards, {
    theme: 'interesting-discovery', postSlotKey: 'fixed-slot', selectedAt: '2026-12-07T14:00:00.000Z',
  });
  await assert.rejects(reserveIdeaForPost(repository, ideaCards, {
    theme: 'mischief-humour', postSlotKey: 'fixed-slot', selectedAt: '2026-12-07T14:00:00.000Z',
  }), /different theme/);
});
