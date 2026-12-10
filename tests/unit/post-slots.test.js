import test from 'node:test';
import assert from 'node:assert/strict';
import * as slots from '../../src/domain/post-slots.js';

test('creates five named post slots with UK local times and UTC timestamps', () => {
  assert.equal(typeof slots.createDailyPostSlots, 'function');
  const winter = slots.createDailyPostSlots('2026-12-07');
  assert.deepEqual(winter.map((slot) => [slot.name, slot.localTime, slot.scheduledAtUtc]), [
    ['participation', '09:00', '2026-12-07T09:00:00.000Z'],
    ['provocative-opinion', '12:00', '2026-12-07T12:00:00.000Z'],
    ['interesting-discovery', '14:00', '2026-12-07T14:00:00.000Z'],
    ['everyday-verdict', '18:00', '2026-12-07T18:00:00.000Z'],
    ['mischief-humour', '21:00', '2026-12-07T21:00:00.000Z']
  ]);
  const summer = slots.createDailyPostSlots('2026-06-07');
  assert.equal(summer[0].scheduledAtUtc, '2026-06-07T08:00:00.000Z');
  assert.equal(summer[4].scheduledAtUtc, '2026-06-07T20:00:00.000Z');
});

test('allows queued or deferred slots below five posts but blocks a sixth', () => {
  assert.equal(typeof slots.canPublishPost, 'function');
  assert.deepEqual(slots.canPublishPost({ utcDateCount: 4, slotState: 'queued' }), {
    allowed: true, reason: 'slot-ready'
  });
  assert.deepEqual(slots.canPublishPost({ utcDateCount: 4, slotState: 'deferred' }), {
    allowed: true, reason: 'slot-ready'
  });
  assert.deepEqual(slots.canPublishPost({ utcDateCount: 5, slotState: 'queued' }), {
    allowed: false, reason: 'utc-daily-post-limit-reached'
  });
  assert.deepEqual(slots.canPublishPost({ utcDateCount: 2, slotState: 'completed' }), {
    allowed: false, reason: 'slot-not-retryable'
  });
});
