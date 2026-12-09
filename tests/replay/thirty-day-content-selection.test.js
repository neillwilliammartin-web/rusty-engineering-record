import test from 'node:test';
import assert from 'node:assert/strict';
import { ideaCards } from '../../src/content/idea-cards.js';
import { POST_THEMES, reserveIdeaForPost } from '../../src/content/idea-service.js';
import { createInMemoryRepository } from '../../src/testing/in-memory-repository.js';
import { createFakeClock } from '../helpers/fakes.js';
import { createLimitTable } from '../../src/domain/limits.js';

test('30-day content replay fills all five daily themes without reusing ideas', async () => {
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
  for (let day = 0; day < 30; day += 1) {
    const date = new Date(Date.parse('2026-03-01T00:00:00.000Z') + day * 86_400_000);
    const dayKey = date.toISOString().slice(0, 10);
    for (let index = 0; index < POST_THEMES.length; index += 1) {
      const theme = POST_THEMES[index];
      const selectedAt = new Date(date.getTime() + (9 + index * 3) * 3_600_000).toISOString();
      const result = await reserveIdeaForPost(repository, ideaCards, {
        theme, postSlotKey: `${dayKey}:${theme}`, selectedAt,
      });
      assert.ok(result?.card, `No idea available for ${theme} on ${dayKey}`);
      assert.ok(result.card.postThemes.includes(theme));
      selected.push({ dayKey, theme, cardId: result.card.id, premise: result.card.premise });
    }
  }
  assert.equal(selected.length, 150);
  assert.equal(new Set(selected.map((item) => item.cardId)).size, 150);
  assert.equal(new Set(selected.map((item) => item.premise)).size, 150);
  assert.equal((await repository.listIdeaHistory(500)).length, 150);
  for (const theme of POST_THEMES) assert.equal(selected.filter((item) => item.theme === theme).length, 30);
});
