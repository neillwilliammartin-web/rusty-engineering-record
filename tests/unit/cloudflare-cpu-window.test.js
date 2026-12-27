import test from 'node:test';
import assert from 'node:assert/strict';
import {
  minuteAlignedCpuWindow,
  expectedNaturalCronSlots,
  requestAccountAnalyticsWithCpuHistory
} from '../../scripts/verify-rusty-d1-free-reserve.mjs';

test('48-hour CPU window aligns to minutes and retains ten-minute ingestion delay', () => {
  const now = new Date('2026-12-25T09:55:46.000Z');
  const window = minuteAlignedCpuWindow(now, { ingestionDelayMinutes: 10, lookbackHours: 48 });
  assert.equal(window.cpuUntil, '2026-12-25T09:45:00.000Z');
  assert.equal(window.cpuStart, '2026-12-23T09:45:00.000Z');
  assert.equal(Date.parse(window.cpuStart) % 60_000, 0);
  assert.equal(Date.parse(window.cpuUntil) % 60_000, 0);
  assert.equal(Date.parse(window.cpuUntil) - Date.parse(window.cpuStart), 48 * 60 * 60_000);
  assert.ok(Date.parse(window.cpuUntil) <= now.getTime() - 10 * 60_000);
});

test('expected Cron slots include start minute and exclude end minute', () => {
  const window = minuteAlignedCpuWindow('2026-12-25T09:55:46.000Z', {
    ingestionDelayMinutes: 10,
    lookbackHours: 48
  });
  const slots = expectedNaturalCronSlots(window.cpuStart, window.cpuUntil);
  assert.equal(slots.size, 96);
  const first = Date.parse('2026-12-23T09:45:46.000Z');
  const end = Date.parse('2026-12-25T09:45:46.000Z');
  assert.ok(first >= Date.parse(window.cpuStart) && first < Date.parse(window.cpuUntil));
  assert.ok(slots.has(Math.floor(first / 60_000)));
  assert.ok(end >= Date.parse(window.cpuUntil));
  assert.ok(!slots.has(Math.floor(end / 60_000)));
});

function analyticsResponse(count, slots) {
  return {
    data: {
      viewer: {
        accounts: [{
          workersInvocationsScheduled: slots.slice(0, count).map(slot => ({
            scheduledDatetime: new Date(slot * 60_000).toISOString(),
            scriptName: 'rusty-moltbook-live',
            status: 'success',
            cron: '15,45 * * * *',
            cpuTimeUs: 4_000
          }))
        }]
      }
    }
  };
}

test('incomplete scheduled CPU analytics is retried read-only until all 96 natural slots arrive', async () => {
  const cpuStart = '2026-12-25T08:40:00.000Z';
  const cpuUntil = '2026-12-27T08:40:00.000Z';
  const slots = [...expectedNaturalCronSlots(cpuStart, cpuUntil)];
  const responses = [analyticsResponse(95, slots), analyticsResponse(96, slots)];
  let calls = 0;
  const waits = [];
  const result = await requestAccountAnalyticsWithCpuHistory(
    async () => ({
      ok: true,
      async json() { return responses[calls++]; }
    }),
    'https://api.cloudflare.com/client/v4/graphql',
    { method: 'POST', body: '{}' },
    {
      cpuStart,
      cpuUntil,
      retryDelayMs: 20_000,
      sleep: async milliseconds => waits.push(milliseconds)
    }
  );
  assert.equal(calls, 2);
  assert.deepEqual(waits, [20_000]);
  assert.equal(result.data.viewer.accounts[0].workersInvocationsScheduled.length, 96);
});

test('persistently incomplete CPU analytics returns the final response for fail-closed validation', async () => {
  const cpuStart = '2026-12-25T08:40:00.000Z';
  const cpuUntil = '2026-12-27T08:40:00.000Z';
  const slots = [...expectedNaturalCronSlots(cpuStart, cpuUntil)];
  let calls = 0;
  const waits = [];
  const result = await requestAccountAnalyticsWithCpuHistory(
    async () => ({
      ok: true,
      async json() { calls += 1; return analyticsResponse(95, slots); }
    }),
    'https://api.cloudflare.com/client/v4/graphql',
    { method: 'POST', body: '{}' },
    {
      cpuStart,
      cpuUntil,
      maxAttempts: 3,
      retryDelayMs: 20_000,
      sleep: async milliseconds => waits.push(milliseconds)
    }
  );
  assert.equal(calls, 3);
  assert.deepEqual(waits, [20_000, 20_000]);
  assert.equal(result.data.viewer.accounts[0].workersInvocationsScheduled.length, 95);
});

test('an overfull analytics response is returned immediately for duplicate-slot rejection', async () => {
  const cpuStart = '2026-12-25T08:40:00.000Z';
  const cpuUntil = '2026-12-27T08:40:00.000Z';
  const slots = [...expectedNaturalCronSlots(cpuStart, cpuUntil)];
  let calls = 0;
  const result = await requestAccountAnalyticsWithCpuHistory(
    async () => ({
      ok: true,
      async json() { calls += 1; return analyticsResponse(96, [...slots, slots[0]]); }
    }),
    'https://api.cloudflare.com/client/v4/graphql',
    { method: 'POST', body: '{}' },
    { cpuStart, cpuUntil, sleep: async () => assert.fail('overfull data must not be retried') }
  );
  assert.equal(calls, 1);
  assert.equal(result.data.viewer.accounts[0].workersInvocationsScheduled.length, 97);
});
