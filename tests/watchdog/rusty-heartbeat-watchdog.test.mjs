import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGraphqlQuery,
  createWatchdogAlert,
  evaluateScheduledHistory,
  expectedWakeSlots,
  utcMinute
} from '../../scripts/rusty-heartbeat-watchdog.mjs';

test('expected wake slots use the two UTC quarter-hour schedules', () => {
  const slots = expectedWakeSlots('2026-12-17T22:00:00.000Z', '2026-12-17T23:00:00.000Z');
  assert.deepEqual(slots.map(value => new Date(value).toISOString()), [
    '2026-12-17T22:15:00.000Z',
    '2026-12-17T22:45:00.000Z'
  ]);
});

test('Cloudflare scheduled timestamps are matched to their minute slot', () => {
  assert.equal(
    new Date(utcMinute('2026-12-17T22:15:46.000Z')).toISOString(),
    '2026-12-17T22:15:00.000Z'
  );
});

test('all successful scheduled wakes produce no alert', () => {
  const result = evaluateScheduledHistory({
    now: '2026-12-17T23:00:00.000Z',
    lookbackHours: 1,
    rows: [
      { scheduledDatetime: '2026-12-17T22:15:46.000Z', status: 'success' },
      { scheduledDatetime: '2026-12-17T22:45:46.000Z', status: 'success' }
    ]
  });
  assert.equal(result, null);
});

test('a missing wake has its own code and never claims resource exhaustion', () => {
  const result = evaluateScheduledHistory({
    now: '2026-12-17T23:00:00.000Z',
    lookbackHours: 1,
    rows: [
      { scheduledDatetime: '2026-12-17T22:45:46.000Z', status: 'success' }
    ]
  });
  assert.equal(result.code, 'RST-SCHED-001');
  assert.equal(result.scheduledAt, '2026-12-17T22:15:00.000Z');
  assert.match(result.description, /do not know why yet/);
  assert.match(result.description, /not proved he ran out of his free allowance/);
  assert.equal(result.missingCount, 1);
});

test('Cloudflare CPU exhaustion is reported as a resource error', () => {
  const result = evaluateScheduledHistory({
    now: '2026-12-17T23:00:00.000Z',
    lookbackHours: 1,
    rows: [
      { scheduledDatetime: '2026-12-17T22:15:46.000Z', status: 'exceededCpu' },
      { scheduledDatetime: '2026-12-17T22:45:46.000Z', status: 'success' }
    ]
  });
  assert.equal(result.code, 'RST-RES-003');
  assert.match(result.description, /computer resources/);
});

test('a failed scheduled invocation is not reported as a missing wake', () => {
  const result = evaluateScheduledHistory({
    now: '2026-12-17T23:00:00.000Z',
    lookbackHours: 1,
    rows: [
      { scheduledDatetime: '2026-12-17T22:15:46.000Z', status: 'exception' },
      { scheduledDatetime: '2026-12-17T22:45:46.000Z', status: 'success' }
    ]
  });
  assert.equal(result.code, 'RST-RUN-001');
  assert.match(result.description, /system broke/);
});

test('a slot inside the five-minute ingestion window is not called missing', () => {
  const result = evaluateScheduledHistory({
    now: '2026-12-17T22:50:00.000Z',
    lookbackHours: 1,
    rows: [
      { scheduledDatetime: '2026-12-17T22:15:46.000Z', status: 'success' }
    ]
  });
  assert.equal(result, null);
});

test('the GraphQL query reads scheduled invocation history for the live Worker', () => {
  const query = buildGraphqlQuery({
    accountId: 'account',
    scriptName: 'rusty-moltbook-live',
    from: '2026-12-17T00:00:00.000Z',
    to: '2026-12-17T23:00:00.000Z'
  });
  assert.match(query, /workersInvocationsScheduled/);
  assert.match(query, /scheduledDatetime_geq/);
  assert.match(query, /scheduledDatetime_leq/);
  assert.match(query, /rusty-moltbook-live/);
});

test('a watchdog access failure has its own code and does not claim Rusty failed', () => {
  const result = createWatchdogAlert(new Error('403 Forbidden'));
  assert.equal(result.code, 'RST-WATCH-001');
  assert.match(result.description, /could not read Cloudflare's schedule/);
  assert.match(result.nextStep, /Do not guess that Rusty ran out of his free allowance/);
});
