import test from 'node:test';
import assert from 'node:assert/strict';
import { runThirtyDayReplay } from '../helpers/thirty-day-replay.js';

test('30-day replay meets the complete daily workload through UK daylight-saving change', async () => {
  const result = await runThirtyDayReplay({
    startUtc: '2026-03-01T00:00:00.000Z',
    days: 30
  });

  assert.equal(result.heartbeatChecks, 2_880);
  assert.equal(result.profileChecks, 2_880);
  assert.equal(result.posts, 150);
  assert.equal(result.ordinaryComments, 900);
  assert.equal(result.notificationReplies, 450);
  assert.equal(result.heldSixthPosts, 30);
  assert.equal(result.totalPublicWrites, 1_500);
  assert.equal(result.duplicateWrites, 0);
  assert.equal(result.minimumWriteGapMs >= 21_000, true);
  assert.equal(result.maxOrdinaryCommentsPerHeartbeat <= 3, true);
  assert.equal(result.daysWithExpectedResourceBudgets, 30);
  assert.equal(result.dailyBudgetViolations, 0);
  assert.equal(result.daysWithFivePosts, 30);
  assert.equal(result.postCapViolations, 0);

  assert.equal(result.neonEstimate.computeHours, 60);
  assert.equal(result.neonEstimate.computeWithin75PercentWorkingLimit, true);
  assert.equal(result.neonEstimate.functionCapacityHours, 240);
  assert.equal(result.neonEstimate.functionsWithin75PercentWorkingLimit, true);
  assert.equal(result.neonEstimate.invocations, 2_880);
  assert.equal(result.neonEstimate.invocationsWithin75PercentWorkingLimit, true);

  assert.equal(result.aiEstimate.neuronsPerDay, 2_073);
  assert.equal(result.aiEstimate.neuronsOverThirtyDays, 62_190);
  assert.equal(result.aiEstimate.withinRustyWorkingLimit, true);
  assert.equal(result.aiEstimate.accountWideGate, 'not-verified');
});

test('30-day replay crosses the UK spring clock change without losing or duplicating post slots', async () => {
  const result = await runThirtyDayReplay({
    startUtc: '2026-03-01T00:00:00.000Z',
    days: 30
  });

  assert.equal(result.springClockChange.postSlotsBeforeUtc, '2026-03-28T09:00:00.000Z');
  assert.equal(result.springClockChange.postSlotsAfterUtc, '2026-03-29T08:00:00.000Z');
  assert.equal(result.uniquePostSlotKeys, 150);
});
