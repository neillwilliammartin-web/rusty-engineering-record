import test from 'node:test';
import assert from 'node:assert/strict';
import { ideaCards } from '../../src/content/idea-cards.js';
import { POST_THEMES, reserveIdeaForPost } from '../../src/content/idea-service.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createInMemoryRepository } from '../../src/testing/in-memory-repository.js';
import { createFakeClock } from '../helpers/fakes.js';
import { createLimitTable } from '../../src/domain/limits.js';

test('60-day replay uses all 300 cards across the actual five daily post slots', async () => {
  const clock = createFakeClock('2026-03-01T00:00:00.000Z');
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 },
  });
  const repository = createInMemoryRepository({ clock, limits });
  const selected = [];
  for (let day = 0; day < 60; day += 1) {
    const date = new Date(Date.parse('2026-03-01T00:00:00.000Z') + day * 86_400_000);
    const localDate = date.toISOString().slice(0, 10);
    const slots = createDailyPostSlots(localDate);
    assert.deepEqual(slots.map((slot) => slot.name), POST_THEMES);
    if (localDate === '2026-03-28') assert.equal(slots[0].scheduledAtUtc, '2026-03-28T09:00:00.000Z');
    if (localDate === '2026-03-29') assert.equal(slots[0].scheduledAtUtc, '2026-03-29T08:00:00.000Z');
    for (const slot of slots) {
      const result = await reserveIdeaForPost(repository, ideaCards, {
        theme: slot.name,
        postSlotKey: slot.key,
        selectedAt: slot.scheduledAtUtc,
        similarityHistoryLimit: 100,
      });
      assert.ok(result?.card, `Idea bank exhausted or theme missing at ${slot.key}`);
      assert.ok(result.card.postThemes.includes(slot.name));
      selected.push({ slot: slot.key, theme: slot.name, cardId: result.card.id, premise: result.card.premise });
    }
  }
  assert.equal(selected.length, 300);
  assert.equal(new Set(selected.map((item) => item.cardId)).size, 300);
  assert.equal(new Set(selected.map((item) => item.premise)).size, 300);
  assert.equal((await repository.listIdeaHistory(500)).length, 300);
  for (const theme of POST_THEMES) assert.equal(selected.filter((item) => item.theme === theme).length, 60);
});
