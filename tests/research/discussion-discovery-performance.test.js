import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { rankDiscussions } from '../../src/research/autonomy.js';

test('one-shot discovery ranking handles the observed 161-source / 95-eligible workload', () => {
  const now = '2026-12-19T18:45:00.000Z';
  const nowMs = Date.parse(now);
  const discussions = Array.from({ length: 161 }, (_, index) => {
    const eligible = index < 95;
    return {
      id: `offline-discussion-${String(index).padStart(3, '0')}`,
      authorId: `offline-author-${index}`,
      community: `offline-community-${index}`,
      title: eligible
        ? `Air conditioning maintenance handover question ${index}`
        : `Garden compost and bird feeder discussion ${index}`,
      summary: eligible
        ? 'A practical discussion about HVAC servicing, maintenance handovers and the evidence that proves the job is complete.'
        : 'A practical discussion about compost, garden birds and seasonal planting in a small outdoor space.',
      tags: eligible ? ['air conditioning', 'HVAC', 'maintenance'] : ['gardening', 'wildlife'],
      createdAt: new Date(nowMs - (index % 12) * 60 * 60 * 1000).toISOString(),
      commentCount: index % 7,
      activityScore: 2 + (index % 3),
      qualityScore: 3 + (index % 4)
    };
  });
  const eligibleCount = discussions.filter(item => item.tags.includes('HVAC')).length;
  const started = performance.now();
  const ranked = rankDiscussions(discussions, {
    interests: ['air conditioning', 'HVAC', 'maintenance'],
    maxPerHeartbeat: 5,
    minScore: 1,
    maxAgeHours: 72,
    maxComments: 80,
    now
  });
  const elapsedMs = performance.now() - started;

  assert.equal(discussions.length, 161);
  assert.equal(eligibleCount, 95);
  assert.equal(ranked.length, 5);
  assert.equal(new Set(ranked.map(item => item.id)).size, 5);
  assert.ok(ranked.every(item => item.matchedInterests.length > 0));
  process.stdout.write(`Offline discovery profile: sourcePosts=161 eligible=95 selected=5 elapsedMs=${elapsedMs.toFixed(3)}\n`);
});
