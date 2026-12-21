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

test('uses exact UK daylight-saving transition instants', () => {
  assert.equal(time.getLondonDate('2026-03-29T00:59:59.000Z'), '2026-03-29');
  assert.equal(time.getLondonDate('2026-03-29T01:00:00.000Z'), '2026-03-29');
  assert.equal(time.getLondonDate('2026-10-25T00:59:59.000Z'), '2026-10-25');
  assert.equal(time.getLondonDate('2026-10-25T01:00:00.000Z'), '2026-10-25');
});

test('arithmetic daylight-saving rules cover the first and last supported years', () => {
  assert.deepEqual(time.getUtcInstantForLondonSlot('1996-03-31', 1, 30), {
    ok: false, reason: 'nonexistent-local-time'
  });
  assert.deepEqual(time.getUtcInstantForLondonSlot('1996-10-27', 1, 30), {
    ok: false,
    reason: 'ambiguous-local-time',
    candidates: ['1996-10-27T00:30:00.000Z', '1996-10-27T01:30:00.000Z']
  });
  assert.deepEqual(time.getUtcInstantForLondonSlot('2035-03-25', 1, 30), {
    ok: false, reason: 'nonexistent-local-time'
  });
  assert.deepEqual(time.getUtcInstantForLondonSlot('2035-10-28', 1, 30), {
    ok: false,
    reason: 'ambiguous-local-time',
    candidates: ['2035-10-28T00:30:00.000Z', '2035-10-28T01:30:00.000Z']
  });
});

test('retains timezone-database fallback outside the arithmetic rule window', () => {
  assert.deepEqual(time.getUtcInstantForLondonSlot('1995-07-01', 9, 0), {
    ok: true, utcIso: '1995-07-01T08:00:00.000Z'
  });
  assert.deepEqual(time.getUtcInstantForLondonSlot('2036-06-01', 9, 0), {
    ok: true, utcIso: '2036-06-01T08:00:00.000Z'
  });
});

test('arithmetic London timezone rules match the timezone database for every date from 1996 through 2035', () => {
  const reference = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23'
  });
  const dayMs = 24 * 60 * 60 * 1000;
  let checked = 0;

  for (let year = 1996; year <= 2035; year += 1) {
    const start = Date.UTC(year, 0, 1);
    const days = (Date.UTC(year + 1, 0, 1) - start) / dayMs;
    for (let day = 0; day < days; day += 1) {
      const localDate = new Date(start + day * dayMs).toISOString().slice(0, 10);
      const slot = time.getUtcInstantForLondonSlot(localDate, 9, 0);
      assert.equal(slot.ok, true, localDate);
      const parts = Object.fromEntries(
        reference.formatToParts(new Date(slot.utcIso))
          .filter(part => part.type !== 'literal')
          .map(part => [part.type, Number(part.value)])
      );
      assert.deepEqual(
        [parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second],
        [year, Number(localDate.slice(5, 7)), Number(localDate.slice(8, 10)), 9, 0, 0],
        localDate
      );
      assert.equal(time.getLondonDate(slot.utcIso), localDate);
      checked += 1;
    }
  }

  assert.ok(checked >= 14_600);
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

test('optimized London slot conversion remains correct across the full calendar year', () => {
  const reference = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23'
  });
  const start = Date.UTC(2026, 0, 1);
  const dayMs = 24 * 60 * 60 * 1000;

  for (let day = 0; day < 365; day += 1) {
    const localDate = new Date(start + day * dayMs).toISOString().slice(0, 10);
    const slot = time.getUtcInstantForLondonSlot(localDate, 9, 0);
    assert.equal(slot.ok, true, localDate);
    const parts = Object.fromEntries(
      reference.formatToParts(new Date(slot.utcIso))
        .filter(part => part.type !== 'literal')
        .map(part => [part.type, Number(part.value)])
    );
    assert.equal(time.getLondonDate(slot.utcIso), localDate);
    assert.deepEqual(
      [parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second],
      [2026, Number(localDate.slice(5, 7)), Number(localDate.slice(8, 10)), 9, 0, 0],
      localDate
    );
  }

  const leapDay = time.getUtcInstantForLondonSlot('2028-02-29', 9, 0);
  assert.equal(leapDay.ok, true);
  assert.equal(time.getLondonDate(leapDay.utcIso), '2028-02-29');
});
