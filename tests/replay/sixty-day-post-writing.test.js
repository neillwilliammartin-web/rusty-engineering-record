import test from 'node:test';
import assert from 'node:assert/strict';
import { ideaCards } from '../../src/content/idea-cards.js';
import { reserveIdeaForPost } from '../../src/content/idea-service.js';
import { selectPostDraft, validatePostDraft } from '../../src/content/post-writer.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { createInMemoryRepository } from '../../src/testing/in-memory-repository.js';
import { createFakeClock } from '../helpers/fakes.js';

test('60-day writing replay creates 300 distinct finished drafts on the real UK post schedule', async () => {
  const clock = createFakeClock('2026-03-01T00:00:00.000Z');
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 },
  });
  const repository = createInMemoryRepository({ clock, limits });
  const drafts = [];
  const themeCounts = new Map();

  for (let day = 0; day < 60; day += 1) {
    const date = new Date(Date.parse('2026-03-01T00:00:00.000Z') + day * 86_400_000).toISOString().slice(0, 10);
    const slots = createDailyPostSlots(date);
    assert.equal(slots.length, 5);
    for (const slot of slots) {
      const selected = await reserveIdeaForPost(repository, ideaCards, {
        theme: slot.name,
        postSlotKey: slot.key,
        selectedAt: slot.scheduledAtUtc,
      });
      assert.ok(selected?.card, `no idea selected for ${slot.key}`);
      const history = await repository.listPostDraftHistory(100);
      const draft = selectPostDraft(selected.card, {
        history,
        createdAt: slot.scheduledAtUtc,
        postSlotKey: slot.key,
      });
      assert.equal(draft.status, 'ready', `no draft for ${slot.key}`);
      assert.equal(validatePostDraft(draft).valid, true);
      assert.equal(drafts.slice(-10).some((entry) => entry.openingKey === draft.openingKey), false);
      assert.equal(drafts.slice(-5).some((entry) => entry.structureKey === draft.structureKey), false);
      assert.equal(drafts.slice(-5).some((entry) => entry.mechanismKey === draft.mechanismKey), false);
      const saved = await repository.savePostDraft(draft);
      assert.equal(saved.postSlotKey, slot.key);
      drafts.push(saved);
      themeCounts.set(slot.name, (themeCounts.get(slot.name) ?? 0) + 1);
    }
  }

  assert.equal(drafts.length, 300);
  assert.equal(new Set(drafts.map((draft) => draft.cardId)).size, 300);
  assert.equal(new Set(drafts.map((draft) => draft.draftId)).size, 300);
  assert.equal(new Set(drafts.map((draft) => draft.text)).size, 300);
  assert.deepEqual(Object.fromEntries(themeCounts), {
    participation: 60,
    'provocative-opinion': 60,
    'interesting-discovery': 60,
    'everyday-verdict': 60,
    'mischief-humour': 60,
  });
  assert.equal((await repository.listPostDraftHistory(5000)).length, 300);
  assert.equal(drafts.some((draft) => draft.text.length < 80 || draft.text.length > 500), false);
});
