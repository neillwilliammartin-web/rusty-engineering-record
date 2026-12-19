import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RUSTY_CRON,
  RUSTY_ENVIRONMENT,
  RUSTY_WORKER_NAME,
  WATCHDOG_ERRORS,
  buildScheduledInvocationsQuery,
  classifyScheduledEvents,
  formatSummary,
  getExpectedSlots,
  runWatchdog
} from '../scripts/rusty-cron-watchdog.mjs';

const NOW = Date.parse('2026-12-17T23:30:00.000Z');
const ACCOUNT_ID = '48715944d273f5e3af3b714c0004de1f';
const ENV = {
  CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID,
  CLOUDFLARE_ANALYTICS_API_TOKEN: 'offline-test-token'
};

function makeEvents(slots = getExpectedSlots(NOW)) {
  return slots.map(slot => ({
    cpuTimeUs: 8_000,
    cron: RUSTY_CRON,
    datetime: new Date(slot + 47_000).toISOString(),
    environmentName: RUSTY_ENVIRONMENT,
    scheduledDatetime: new Date(slot + 46_000).toISOString(),
    scriptName: RUSTY_WORKER_NAME,
    status: 'success'
  }));
}

function mockFetch(payload, { ok = true, status = 200 } = {}) {
  return async (url, options) => {
    assert.equal(url, 'https://api.cloudflare.com/client/v4/graphql');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.authorization, 'Bearer offline-test-token');
    return { ok, status, json: async () => payload };
  };
}

function graphqlPayload(events) {
  return {
    data: {
      cost: 1066666,
      viewer: {
        budget: 947200008,
        accounts: [{ workersInvocationsScheduled: events }]
      }
    },
    errors: null
  };
}

test('expected slots follow the live UTC :15 and :45 schedule with a 15-minute grace period', () => {
  const slots = getExpectedSlots(NOW, { graceMinutes: 15, count: 4 });
  assert.deepEqual(slots.map(value => new Date(value).toISOString()), [
    '2026-12-17T21:45:00.000Z',
    '2026-12-17T22:15:00.000Z',
    '2026-12-17T22:45:00.000Z',
    '2026-12-17T23:15:00.000Z'
  ]);
});

test('query uses the dedicated exact scheduled-invocation dataset and narrow filters', () => {
  const query = buildScheduledInvocationsQuery(ACCOUNT_ID, '2026-12-17T21:43:00Z', '2026-12-17T23:30:00Z').query;
  assert.match(query, /workersInvocationsScheduled/u);
  assert.match(query, /limit: 100/u);
  assert.match(query, /scriptName: "rusty-moltbook-live"/u);
  assert.match(query, /cron: "15,45 \* \* \* \*"/u);
  assert.match(query, /environmentName: "production"/u);
  assert.match(query, /datetime_geq/u);
  assert.match(query, /datetime_leq/u);
  assert.doesNotMatch(query, /scheduledDatetime_geq|scheduledDatetime_leq/u);
  assert.doesNotMatch(query, /telemetry\/query|workersInvocationsAdaptive/u);
});

test('all expected live scheduled invocations pass with their real scheduled-time offset', async () => {
  const events = makeEvents();
  const report = await runWatchdog({
    env: ENV,
    now: new Date(NOW),
    fetchImpl: mockFetch(graphqlPayload(events))
  });

  assert.equal(report.ok, true);
  assert.equal(report.status, 'passed');
  assert.equal(report.checks.length, 4);
  assert.ok(report.checks.every(check => check.status === 'success'));
  assert.equal(report.queryCost, 1066666);
  assert.equal(report.remainingQueryBudget, 947200008);
});

test('rechecks a missing analytics row once and recovers a delayed Cloudflare wake', async () => {
  const slots = getExpectedSlots(NOW);
  const events = makeEvents(slots);
  const firstReadEvents = events.filter((_event, index) => index !== 1);
  let calls = 0;
  const waits = [];
  const report = await runWatchdog({
    env: ENV,
    now: new Date(NOW),
    sleepImpl: async milliseconds => { waits.push(milliseconds); },
    fetchImpl: async () => {
      calls += 1;
      return {
        ok: true,
        status: 200,
        json: async () => graphqlPayload(calls === 1 ? firstReadEvents : events)
      };
    }
  });

  assert.equal(calls, 2, 'a missing slot gets exactly one confirmation read');
  assert.deepEqual(waits, [10_000]);
  assert.equal(report.ok, true);
  assert.equal(report.status, 'passed-with-warnings');
  assert.equal(report.recheck.status, 'recovered');
  assert.deepEqual(report.recheck.recoveredSlots, [new Date(slots[1]).toISOString()]);
  assert.ok(report.checks.every(check => check.status === 'success'));
  assert.ok(report.warnings.some(warning => warning.code === WATCHDOG_ERRORS.ANALYTICS_LAG_RECOVERED.code));
  assert.equal(report.errors.some(error => error.code === WATCHDOG_ERRORS.MISSING_WAKE.code), false);
});

test('a wake absent from both analytics reads stays unconfirmed rather than being called a proven missed wake', async () => {
  let calls = 0;
  const report = await runWatchdog({
    env: ENV,
    now: new Date(NOW),
    sleepImpl: async () => {},
    fetchImpl: async () => {
      calls += 1;
      return {
        ok: true,
        status: 200,
        json: async () => graphqlPayload([])
      };
    }
  });

  assert.equal(calls, 2);
  assert.equal(report.ok, false);
  assert.equal(report.recheck.status, 'still-missing');
  assert.match(report.message, /not proof that Rusty failed to wake/i);
  assert.equal(report.errors.every(error => error.code === WATCHDOG_ERRORS.MISSING_WAKE.code), true);
});

test('a single successful wake above the Free CPU allowance remains a rollover warning', () => {
  const slots = getExpectedSlots(NOW, { count: 2 });
  const events = makeEvents(slots).map((event, index) => ({ ...event, cpuTimeUs: index === 0 ? 437_664 : 8_000 }));
  const report = classifyScheduledEvents(events, slots);

  assert.equal(report.ok, true);
  assert.equal(report.status, 'passed-with-warnings');
  assert.equal(report.checks.every(check => check.status === 'success'), true);
  assert.equal(report.checks[0].cpuTimeMs, 437.664);
  assert.equal(report.checks[0].cpuBudgetStatus, 'above-free-plan-limit');
  assert.equal(report.warnings.length, 1);
  assert.equal(report.warnings[0].code, WATCHDOG_ERRORS.CPU_ROLLOVER_WARNING.code);
  assert.equal(report.warnings[0].freePlanLimitUs, 10_000);
});


test('a late-arriving invocation is matched by scheduled time, not mistaken for a missed wake', () => {
  const slots = getExpectedSlots(NOW, { count: 1 });
  const event = makeEvents(slots)[0];
  event.datetime = new Date(slots[0] + 5 * 60_000).toISOString();

  const report = classifyScheduledEvents([event], slots);
  assert.equal(report.ok, true);
  assert.equal(report.checks[0].status, 'success');
  assert.equal(report.checks[0].actualDatetime, event.datetime);
});

test('actual invocation time is a bounded fallback when scheduled time is absent', () => {
  const slots = getExpectedSlots(NOW, { count: 1 });
  const event = makeEvents(slots)[0];
  delete event.scheduledDatetime;
  const report = classifyScheduledEvents([event], slots);
  assert.equal(report.ok, true);
  assert.equal(report.checks[0].status, 'success');
});

test('consecutive successful wakes above the Free CPU allowance require urgent attention', () => {
  const slots = getExpectedSlots(NOW, { count: 4 });
  const events = makeEvents(slots).map(event => ({ ...event, cpuTimeUs: 437_664 }));
  const report = classifyScheduledEvents(events, slots);
  assert.equal(report.ok, false);
  assert.equal(report.status, 'attention-required');
  assert.equal(report.checks.every(check => check.status === 'success'), true);
  assert.equal(report.consecutiveCpuOverruns, 4);
  assert.equal(report.alerts.length, 1);
  assert.equal(report.alerts[0].code, WATCHDOG_ERRORS.CPU_PERSISTENT_OVERRUN.code);
  assert.equal(report.alerts[0].affectedSlots.length, 4);
});

test('a missing scheduled event gets its own plain-English error code', () => {
  const slots = getExpectedSlots(NOW, { count: 2 });
  const report = classifyScheduledEvents([makeEvents(slots)[1]], slots);

  assert.equal(report.ok, false);
  assert.equal(report.errors[0].code, WATCHDOG_ERRORS.MISSING_WAKE.code);
  assert.equal(report.errors[0].description, "We could not find Rusty's scheduled wake. We do not know why yet.");
  assert.equal(report.errors[0].slot, new Date(slots[0]).toISOString());
});

test('a Cloudflare-reported failed invocation is not mislabeled as a missing wake', () => {
  const slots = getExpectedSlots(NOW, { count: 1 });
  const [event] = makeEvents(slots);
  event.status = 'scriptThrewException';

  const report = classifyScheduledEvents([event], slots);
  assert.equal(report.ok, false);
  assert.equal(report.errors[0].code, WATCHDOG_ERRORS.INVOCATION_FAILED.code);
  assert.equal(report.errors[0].invocationStatus, 'scriptThrewException');
});

test('wrong Worker, Cron expression or environment cannot count as Rusty evidence', () => {
  const slots = getExpectedSlots(NOW, { count: 1 });
  const [event] = makeEvents(slots);
  event.scriptName = 'another-worker';

  const report = classifyScheduledEvents([event], slots);
  assert.equal(report.ok, false);
  assert.equal(report.errors[0].code, WATCHDOG_ERRORS.MISSING_WAKE.code);

  event.scriptName = RUSTY_WORKER_NAME;
  event.cron = '* * * * *';
  assert.equal(classifyScheduledEvents([event], slots).errors[0].code, WATCHDOG_ERRORS.MISSING_WAKE.code);

  event.cron = RUSTY_CRON;
  event.environmentName = 'preview';
  assert.equal(classifyScheduledEvents([event], slots).errors[0].code, WATCHDOG_ERRORS.MISSING_WAKE.code);
});

test('duplicate evidence for one scheduled slot is reported as unclear', () => {
  const slots = getExpectedSlots(NOW, { count: 1 });
  const [event] = makeEvents(slots);
  const report = classifyScheduledEvents([event, { ...event }], slots);

  assert.equal(report.ok, false);
  assert.equal(report.errors[0].code, WATCHDOG_ERRORS.DUPLICATE_EVIDENCE.code);
});

test('events outside the two-minute tolerance on both timestamps do not count', () => {
  const slots = getExpectedSlots(NOW, { count: 1 });
  const events = makeEvents(slots).map(event => ({
    ...event,
    scheduledDatetime: new Date(Date.parse(event.scheduledDatetime) + 3 * 60_000).toISOString(),
    datetime: new Date(Date.parse(event.datetime) + 3 * 60_000).toISOString()
  }));
  const report = classifyScheduledEvents(events, slots);
  assert.equal(report.ok, false);
  assert.equal(report.checks[0].status, 'missing');
  assert.equal(report.errors[0].code, WATCHDOG_ERRORS.MISSING_WAKE.code);
});

test('an actual timestamp inside the slot window reconciles a disagreeing scheduled timestamp', () => {
  const slots = getExpectedSlots(NOW, { count: 1 });
  const events = makeEvents(slots).map(event => ({
    ...event,
    scheduledDatetime: new Date(Date.parse(event.scheduledDatetime) + 3 * 60_000).toISOString()
  }));
  const report = classifyScheduledEvents(events, slots);
  assert.equal(report.checks[0].status, 'success');
  assert.equal(report.checks[0].matchedBy, 'datetime');
  assert.equal(report.checks[0].timestampDisagreement, true);
  assert.equal(report.warnings.some(warning => warning.code === WATCHDOG_ERRORS.SCHEDULE_TIMESTAMP_MISMATCH.code), true);
});


test('a GraphQL error is reported as a watchdog query problem, not a missing Rusty wake', async () => {
  const report = await runWatchdog({
    env: ENV,
    now: new Date(NOW),
    fetchImpl: mockFetch({ data: null, errors: [{ message: 'not authorized for that account' }] })
  });

  assert.equal(report.ok, false);
  assert.equal(report.errors[0].code, WATCHDOG_ERRORS.QUERY_UNAVAILABLE.code);
  assert.doesNotMatch(report.errors[0].code, /RST-WDG-001/u);
});

test('missing analytics credentials are reported without making a network request', async () => {
  let calls = 0;
  const report = await runWatchdog({
    env: {},
    now: new Date(NOW),
    fetchImpl: async () => { calls += 1; }
  });

  assert.equal(calls, 0);
  assert.equal(report.errors[0].code, WATCHDOG_ERRORS.QUERY_UNAVAILABLE.code);
});

test('HTTP and network failures are reported separately from missing wake evidence', async () => {
  const httpReport = await runWatchdog({
    env: ENV,
    now: new Date(NOW),
    fetchImpl: mockFetch({}, { ok: false, status: 403 })
  });
  assert.equal(httpReport.errors[0].code, WATCHDOG_ERRORS.QUERY_UNAVAILABLE.code);
  assert.match(httpReport.errors[0].detail, /403/u);

  const networkReport = await runWatchdog({
    env: ENV,
    now: new Date(NOW),
    fetchImpl: async () => { throw new Error('network down'); }
  });
  assert.equal(networkReport.errors[0].code, WATCHDOG_ERRORS.QUERY_UNAVAILABLE.code);
  assert.match(networkReport.errors[0].detail, /network down/u);
});

test('summary makes CPU rollover visible without turning a successful wake into a failure', () => {
  const summary = formatSummary({
    ok: true,
    status: 'passed-with-warnings',
    checkedAt: new Date(NOW).toISOString(),
    message: 'All expected wakes were found, but CPU exceeded the Free-plan allowance.',
    checks: [{
      slot: '2026-12-17T23:15:00.000Z',
      status: 'success',
      actualDatetime: '2026-12-17T23:15:46.000Z',
      invocationStatus: 'success',
      cpuTimeMs: 437.664,
      freePlanCpuLimitMs: 10
    }],
    warnings: [{
      ...WATCHDOG_ERRORS.CPU_ROLLOVER_WARNING,
      slot: '2026-12-17T23:15:00.000Z',
      cpuTimeMs: 437.664,
      freePlanLimitUs: 10_000
    }],
    errors: []
  });

  assert.match(summary, /PASS WITH CPU WARNING/u);
  assert.match(summary, /437\.664 ms/u);
  assert.match(summary, /Free-plan Cron allowance: 10 ms/u);
  assert.match(summary, /RST-WDG-005/u);
});

test('summary makes repeated CPU overruns an urgent alert', () => {
  const summary = formatSummary({
    ok: false,
    status: 'attention-required',
    checkedAt: new Date(NOW).toISOString(),
    message: 'Repeated CPU overrun.',
    checks: [],
    warnings: [],
    alerts: [{
      ...WATCHDOG_ERRORS.CPU_PERSISTENT_OVERRUN,
      consecutiveCpuOverruns: 2,
      affectedSlots: ['2026-12-17T22:45:00.000Z', '2026-12-17T23:15:00.000Z']
    }],
    errors: []
  });
  assert.match(summary, /ATTENTION REQUIRED — REPEATED CPU OVERRUN/u);
  assert.match(summary, /RST-WDG-006/u);
  assert.match(summary, /Consecutive over-limit wakes: 2/u);
});

test('summary distinguishes a recovered analytics row from a missed wake', () => {
  const slot = '2026-12-17T22:45:00.000Z';
  const summary = formatSummary({
    ok: true,
    status: 'passed-with-warnings',
    checkedAt: new Date(NOW).toISOString(),
    message: 'The delayed read recovered a scheduled wake.',
    checks: [],
    warnings: [{
      ...WATCHDOG_ERRORS.ANALYTICS_LAG_RECOVERED,
      slot
    }],
    errors: [],
    recheck: {
      attempted: true,
      status: 'recovered',
      delayMs: 10_000,
      initialMissingSlots: [slot],
      recoveredSlots: [slot],
      stillMissingSlots: []
    }
  });

  assert.match(summary, /Delayed analytics confirmation/u);
  assert.match(summary, /delayed analytics evidence, not a missed wake/u);
  assert.match(summary, /Wait before confirmation read: 10000 ms/u);
  assert.match(summary, /Recovered slot: 2026-12-17T22:45:00.000Z/u);
});

test('summary explains that a successful Cron wake does not prove internal heartbeat completion', () => {
  const summary = formatSummary({
    ok: false,
    status: 'failed',
    checkedAt: new Date(NOW).toISOString(),
    message: 'One or more Rusty scheduled wakes need checking.',
    checks: [{ slot: '2026-12-17T23:15:00.000Z', status: 'missing' }],
    errors: [{
      ...WATCHDOG_ERRORS.MISSING_WAKE,
      slot: '2026-12-17T23:15:00.000Z',
      nextStep: 'Check Cloudflare Cron Events.'
    }]
  });

  assert.match(summary, /RST-WDG-001/u);
  assert.match(summary, /does not prove that every internal heartbeat task/u);
});
