import test from 'node:test';
import assert from 'node:assert/strict';
import { minuteAlignedCpuWindow, expectedNaturalCronSlots } from '../../scripts/verify-rusty-d1-free-reserve.mjs';

test('48-hour CPU window aligns to minutes and retains a 30-minute ingestion buffer', () => {
  const now = new Date('2026-12-25T09:55:46.000Z');
  const window = minuteAlignedCpuWindow(now, { lookbackHours: 48 });
  assert.equal(window.cpuUntil, '2026-12-25T09:25:00.000Z');
  assert.equal(window.cpuStart, '2026-12-23T09:25:00.000Z');
  assert.equal(Date.parse(window.cpuStart) % 60_000, 0);
  assert.equal(Date.parse(window.cpuUntil) % 60_000, 0);
  assert.equal(Date.parse(window.cpuUntil) - Date.parse(window.cpuStart), 48 * 60 * 60_000);
  assert.ok(Date.parse(window.cpuUntil) <= now.getTime() - 30 * 60_000);
});

test('expected Cron slots include start minute and exclude end minute', () => {
  const window = minuteAlignedCpuWindow('2026-12-25T09:55:46.000Z', { lookbackHours: 48 });
  const slots = expectedNaturalCronSlots(window.cpuStart, window.cpuUntil);
  assert.equal(slots.size, 96);
  const first = Date.parse('2026-12-23T09:45:46.000Z');
  const end = Date.parse('2026-12-25T09:15:46.000Z');
  assert.ok(first >= Date.parse(window.cpuStart) && first < Date.parse(window.cpuUntil));
  assert.ok(slots.has(Math.floor(first / 60_000)));
  assert.ok(end >= Date.parse(window.cpuUntil));
  assert.ok(!slots.has(Math.floor(end / 60_000)));
});

test('a 48-hour Cron CPU window splits into two non-overlapping 24-hour windows of 48 slots', () => {
  const window = minuteAlignedCpuWindow('2026-12-25T09:55:46.000Z', { lookbackHours: 48 });
  const midpoint = new Date(Date.parse(window.cpuStart) + 24 * 60 * 60_000).toISOString();
  const first = expectedNaturalCronSlots(window.cpuStart, midpoint);
  const second = expectedNaturalCronSlots(midpoint, window.cpuUntil);
  assert.equal(first.size, 48);
  assert.equal(second.size, 48);
  assert.equal([...first].filter(slot => second.has(slot)).length, 0);
  assert.equal(new Set([...first, ...second]).size, 96);
});
