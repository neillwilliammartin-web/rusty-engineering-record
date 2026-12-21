import test from 'node:test';
import assert from 'node:assert/strict';
import { getLondonDate, getUtcInstantForLondonSlot } from '../../src/domain/time.js';

test('repeated modern London slot conversion stays correct across a full year', () => {
  const start = Date.UTC(2026, 0, 1);
  const dayMs = 24 * 60 * 60 * 1000;
  let checked = 0;

  for (let repeat = 0; repeat < 4; repeat += 1) {
    for (let day = 0; day < 365; day += 1) {
      const localDate = new Date(start + day * dayMs).toISOString().slice(0, 10);
      const slot = getUtcInstantForLondonSlot(localDate, 9, 0);
      assert.equal(slot.ok, true, localDate);
      assert.equal(getLondonDate(slot.utcIso), localDate);
      checked += 1;
    }
  }

  assert.equal(checked, 1_460);
});
