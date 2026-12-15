import test from 'node:test';
import assert from 'node:assert/strict';
import * as time from '../../src/domain/time.js';

test('London date follows UK local time across UTC midnight', () => {
  assert.equal(typeof time.getLondonDate, 'function');
  assert.equal(time.getLondonDate('2026-06-07T23:30:00.000Z'), '2026-06-08');
  assert.equal(time.getLondonDate('2026-12-07T00:30:00.000Z'), '2026-12-07');
});

test('converts normal, skipped and repeated London local times safely', () => {
  assert.equal(typeof time.getUtcInstantForLondonSlot, 'function');
  assert.deepEqual(time.getUtcInstantForLondonSlot('2026-03-29', 9, 0), {
    ok: true, utcIso: '2026-03-29T08:00:00.000Z'
  });
  assert.deepEqual(time.getUtcInstantForLondonSlot('2026-10-25', 9, 0), {
    ok: true, utcIso: '2026-10-25T09:00:00.000Z'
  });
  assert.deepEqual(time.getUtcInstantForLondonSlot('2026-03-29', 1, 30), {
    ok: false, reason: 'nonexistent-local-time'
  });
  assert.deepEqual(time.getUtcInstantForLondonSlot('2026-10-25', 1, 30), {
    ok: false,
    reason: 'ambiguous-local-time',
    candidates: ['2026-10-25T00:30:00.000Z', '2026-10-25T01:30:00.000Z']
  });
});

test('rejects invalid local dates and times instead of guessing', () => {
  assert.deepEqual(time.getUtcInstantForLondonSlot('2026-02-30', 9, 0), {
    ok: false, reason: 'invalid-local-date'
  });
  assert.deepEqual(time.getUtcInstantForLondonSlot('2026-12-07', 24, 0), {
    ok: false, reason: 'invalid-local-time'
  });
  assert.throws(() => time.getLondonDate('not-a-date'), /valid date/i);
});
