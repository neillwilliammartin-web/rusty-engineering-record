import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const RUSTY_WORKER_NAME = 'rusty-moltbook-live';
export const RUSTY_CRON = '15,45 * * * *';
export const RUSTY_ENVIRONMENT = 'production';
export const FREE_PLAN_CRON_CPU_LIMIT_US = 10_000;
export const GRAPHQL_ENDPOINT = 'https://api.cloudflare.com/client/v4/graphql';

export const WATCHDOG_ERRORS = Object.freeze({
  MISSING_WAKE: {
    code: 'RST-WDG-001',
    description: "We could not find Rusty's scheduled wake. We do not know why yet."
  },
  QUERY_UNAVAILABLE: {
    code: 'RST-WDG-002',
    description: "The watchdog could not read Cloudflare's wake-up records."
  },
  INVOCATION_FAILED: {
    code: 'RST-WDG-003',
    description: "Cloudflare says Rusty's scheduled wake ended with a problem."
  },
  DUPLICATE_EVIDENCE: {
    code: 'RST-WDG-004',
    description: 'Cloudflare gave more than one record for the same wake, so the result is not clear.'
  },
  CPU_ROLLOVER_WARNING: {
    code: 'RST-WDG-005',
    description: 'Rusty completed its wake, but CPU time exceeded the Free-plan 10 ms allowance. Occasional rollover is possible; repeated overruns risk termination.'
  },
  CPU_PERSISTENT_OVERRUN: {
    code: 'RST-WDG-006',
    description: 'Several consecutive Rusty wakes exceeded the Free-plan 10 ms CPU allowance. Cloudflare recorded them as successful, but this repeated overrun needs urgent investigation because future wakes may be terminated.'
  },
  SCHEDULE_TIMESTAMP_MISMATCH: {
    code: 'RST-WDG-007',
    description: 'Cloudflare returned different scheduled and actual timestamps. The wake is matched only when at least one timestamp is within the bounded slot window; inspect the timestamp evidence before treating it as a missed wake.'
  },
  ANALYTICS_LAG_RECOVERED: {
    code: 'RST-WDG-008',
    description: "Cloudflare's first analytics read did not include a scheduled wake, but a delayed recheck found it. This was a data-availability delay, not a missed wake."
  }
});

const MINUTES = 60_000;
const DEFAULT_GRACE_MINUTES = 15;
const DEFAULT_SLOT_COUNT = 4;
const SCHEDULE_MINUTES = [45, 15];
const SCHEDULED_TIME_TOLERANCE_MS = 120_000;

function asDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new TypeError('now must be a valid date');
  return date;
}

function graphQLString(value) {
  return JSON.stringify(String(value));
}

export function getExpectedSlots(nowValue, {
  graceMinutes = DEFAULT_GRACE_MINUTES,
  count = DEFAULT_SLOT_COUNT
} = {}) {
  const now = asDate(nowValue).getTime();
  if (!Number.isSafeInteger(graceMinutes) || graceMinutes < 1 || graceMinutes > 60) {
    throw new RangeError('graceMinutes must be an integer from 1 to 60');
  }
  if (!Number.isSafeInteger(count) || count < 1 || count > 12) {
    throw new RangeError('count must be an integer from 1 to 12');
  }

  const cutoff = now - graceMinutes * MINUTES;
  const currentHour = Math.floor(now / (60 * MINUTES)) * 60 * MINUTES;
  const slots = [];

  for (let hoursBack = 0; hoursBack < 24 && slots.length < count; hoursBack += 1) {
    const hourStart = currentHour - hoursBack * 60 * MINUTES;
    for (const minute of SCHEDULE_MINUTES) {
      const slot = hourStart + minute * MINUTES;
      if (slot <= cutoff) slots.push(slot);
      if (slots.length === count) break;
    }
  }

  return slots.sort((a, b) => a - b);
}

export function buildScheduledInvocationsQuery(accountTag, from, to) {
  const query = `query {
    cost
    viewer {
      budget
      accounts(filter: { accountTag: ${graphQLString(accountTag)} }) {
        workersInvocationsScheduled(
          limit: 100
          filter: {
            scriptName: ${graphQLString(RUSTY_WORKER_NAME)}
            cron: ${graphQLString(RUSTY_CRON)}
            environmentName: ${graphQLString(RUSTY_ENVIRONMENT)}
            datetime_geq: ${graphQLString(from)}
            datetime_leq: ${graphQLString(to)}
          }
        ) {
          cpuTimeUs
          cron
          datetime
          environmentName
          scheduledDatetime
          scriptName
          status
        }
      }
    }
  }`;
  return { query };
}

function matchSlot(event, expectedSlotMs) {
  const scheduledMs = Date.parse(event?.scheduledDatetime ?? '');
  const actualMs = Date.parse(event?.datetime ?? '');
  const scheduledMatches = Number.isFinite(scheduledMs) &&
    Math.abs(scheduledMs - expectedSlotMs) <= SCHEDULED_TIME_TOLERANCE_MS;
  const actualMatches = Number.isFinite(actualMs) &&
    Math.abs(actualMs - expectedSlotMs) <= SCHEDULED_TIME_TOLERANCE_MS;
  return {
    matches: scheduledMatches || actualMatches,
    matchedBy: scheduledMatches && actualMatches ? 'scheduled-and-actual' :
      scheduledMatches ? 'scheduledDatetime' : actualMatches ? 'datetime' : null,
    // A delayed invocation is normal when the scheduled timestamp matches.
    // Flag only the suspicious case where actual time rescues a mismatched schedule.
    disagreement: Number.isFinite(scheduledMs) && Number.isFinite(actualMs) &&
      !scheduledMatches && actualMatches
  };
}

function sameSlot(event, expectedSlotMs) {
  return matchSlot(event, expectedSlotMs).matches;
}

function queryFailure(message, details = {}) {
  return {
    ok: false,
    status: 'failed',
    errors: [{
      ...WATCHDOG_ERRORS.QUERY_UNAVAILABLE,
      detail: message,
      nextStep: 'Check the dedicated Cloudflare Account Analytics Read token and the GraphQL response.'
    }],
    checks: [],
    ...details
  };
}

export function classifyScheduledEvents(events, slots) {
  const checks = [];
  const errors = [];
  const warnings = [];

  for (const slotMs of slots) {
    const matching = events.map(event => ({ event, slotMatch: matchSlot(event, slotMs) })).filter(({ event, slotMatch }) =>
      event?.scriptName === RUSTY_WORKER_NAME &&
      event?.cron === RUSTY_CRON &&
      event?.environmentName === RUSTY_ENVIRONMENT &&
      slotMatch.matches
    );

    const slot = new Date(slotMs).toISOString();

    if (matching.length === 0) {
      checks.push({ slot, status: 'missing' });
      errors.push({
        ...WATCHDOG_ERRORS.MISSING_WAKE,
        slot,
        nextStep: 'Check Cloudflare Cron Events and the Worker schedule. Do not assume why the wake is missing.'
      });
      continue;
    }

    if (matching.length > 1) {
      checks.push({ slot, status: 'unclear', records: matching.length });
      errors.push({
        ...WATCHDOG_ERRORS.DUPLICATE_EVIDENCE,
        slot,
        nextStep: 'Inspect the matching Cloudflare scheduled-invocation records before changing Rusty.'
      });
      continue;
    }

    const { event, slotMatch } = matching[0];
    const cpuTimeUs = Number(event.cpuTimeUs);
    const hasCpuTime = Number.isFinite(cpuTimeUs) && cpuTimeUs >= 0;
    const cpuTimeMs = hasCpuTime ? Number((cpuTimeUs / 1_000).toFixed(3)) : null;
    const cpuOverFreeLimit = hasCpuTime && cpuTimeUs > FREE_PLAN_CRON_CPU_LIMIT_US;
    const check = {
      slot,
      status: event.status === 'success' ? 'success' : 'failed',
      scheduledDatetime: event.scheduledDatetime,
      actualDatetime: event.datetime,
      matchedBy: slotMatch.matchedBy,
      timestampDisagreement: slotMatch.disagreement,
      invocationStatus: event.status,
      cpuTimeUs: hasCpuTime ? cpuTimeUs : null,
      cpuTimeMs,
      freePlanCpuLimitMs: 10,
      cpuBudgetStatus: !hasCpuTime ? 'unavailable' : cpuOverFreeLimit ? 'above-free-plan-limit' : 'within-free-plan-limit'
    };
    checks.push(check);

    if (slotMatch.disagreement) {
      warnings.push({
        ...WATCHDOG_ERRORS.SCHEDULE_TIMESTAMP_MISMATCH,
        slot,
        detail: `Scheduled timestamp ${event.scheduledDatetime}; actual timestamp ${event.datetime}; matched by ${slotMatch.matchedBy}.`
      });
    }

    if (cpuOverFreeLimit) {
      warnings.push({
        ...WATCHDOG_ERRORS.CPU_ROLLOVER_WARNING,
        slot,
        cpuTimeUs,
        cpuTimeMs,
        freePlanLimitUs: FREE_PLAN_CRON_CPU_LIMIT_US
      });
    }

    if (event.status !== 'success') {
      errors.push({
        ...WATCHDOG_ERRORS.INVOCATION_FAILED,
        slot,
        invocationStatus: String(event.status ?? 'unknown'),
        nextStep: 'Open the matching Cloudflare Cron event and inspect its failure details.'
      });
    }
  }

  // One isolated rollover can occur; consecutive over-limit wakes require
  // explicit attention even when Cloudflare marks each invocation successful.
  let consecutiveCpuOverruns = 0;
  for (const check of checks) {
    if (check.cpuBudgetStatus === 'above-free-plan-limit') consecutiveCpuOverruns += 1;
    else consecutiveCpuOverruns = 0;
  }
  const alerts = consecutiveCpuOverruns >= 2
    ? [{
        ...WATCHDOG_ERRORS.CPU_PERSISTENT_OVERRUN,
        consecutiveCpuOverruns,
        affectedSlots: checks.slice(-consecutiveCpuOverruns).map(check => check.slot)
      }]
    : [];
  return {
    ok: errors.length === 0 && alerts.length === 0,
    status: errors.length > 0 ? 'failed' : alerts.length > 0 ? 'attention-required' : warnings.length > 0 ? 'passed-with-warnings' : 'passed',
    errors,
    warnings,
    alerts,
    consecutiveCpuOverruns,
    checks
  };
}

async function queryScheduledInvocations({ fetchImpl, token, body }) {
  let response;
  let payload;
  try {
    response = await fetchImpl(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        accept: 'application/json'
      },
      body: JSON.stringify(body)
    });
    if (!response?.ok) {
      return { error: `Cloudflare returned HTTP ${response?.status ?? 'unknown'}.` };
    }
    payload = await response.json();
  } catch (error) {
    return { error: `The Cloudflare query could not be completed: ${String(error?.message ?? error).slice(0, 240)}` };
  }

  if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    const messages = payload.errors.map(item => String(item?.message ?? 'Unknown GraphQL error')).join('; ');
    return { error: `Cloudflare GraphQL reported an error: ${messages.slice(0, 400)}` };
  }
  const accounts = payload?.data?.viewer?.accounts;
  if (!Array.isArray(accounts) || accounts.length !== 1) {
    return { error: 'Cloudflare did not return exactly one account for the supplied account ID.' };
  }
  const events = accounts[0]?.workersInvocationsScheduled;
  if (!Array.isArray(events)) {
    return { error: 'Cloudflare did not return the scheduled-invocation records.' };
  }
  return { payload, events };
}

export async function runWatchdog({
  env = process.env,
  fetchImpl = globalThis.fetch,
  now = new Date(),
  graceMinutes = DEFAULT_GRACE_MINUTES,
  slotCount = DEFAULT_SLOT_COUNT,
  sleepImpl = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)),
  missingWakeRetryDelayMs = 10_000
} = {}) {
  const current = asDate(now);
  const slots = getExpectedSlots(current, { graceMinutes, count: slotCount });

  if (slots.length === 0) {
    return {
      ok: true,
      status: 'not-due',
      message: 'No Rusty Cron wake has passed the safety waiting period yet.',
      checks: [],
      errors: []
    };
  }

  const token = env.CLOUDFLARE_ANALYTICS_API_TOKEN;
  const accountTag = env.CLOUDFLARE_ACCOUNT_ID;

  if (!token || !accountTag) {
    return queryFailure('The dedicated read-only Cloudflare token or account ID is missing.');
  }
  if (!/^[a-f0-9]{32}$/iu.test(accountTag)) {
    return queryFailure('The Cloudflare account ID is not in the expected 32-character format.');
  }
  if (typeof fetchImpl !== 'function') {
    return queryFailure('This runner does not have a working HTTP request function.');
  }
  if (typeof sleepImpl !== 'function' ||
      !Number.isSafeInteger(missingWakeRetryDelayMs) ||
      missingWakeRetryDelayMs < 0 || missingWakeRetryDelayMs > 60_000) {
    return queryFailure('The missing-wake confirmation delay is not configured safely.');
  }

  const fromMs = slots[0] - SCHEDULED_TIME_TOLERANCE_MS;
  const from = new Date(fromMs).toISOString();
  const to = current.toISOString();
  const body = buildScheduledInvocationsQuery(accountTag, from, to);
  const firstRead = await queryScheduledInvocations({ fetchImpl, token, body });
  if (firstRead.error) return queryFailure(firstRead.error);

  let payload = firstRead.payload;
  let classified = classifyScheduledEvents(firstRead.events, slots);
  let recheck = null;
  const initialMissingSlots = classified.errors
    .filter(error => error.code === WATCHDOG_ERRORS.MISSING_WAKE.code)
    .map(error => error.slot);

  // Cloudflare's analytics dataset can briefly omit a row that appears on a
  // later read. Recheck only when a slot is absent; do not turn one delayed
  // analytics response into a missed-wake alert.
  if (initialMissingSlots.length > 0) {
    await sleepImpl(missingWakeRetryDelayMs);
    const secondRead = await queryScheduledInvocations({ fetchImpl, token, body });
    if (secondRead.error) {
      recheck = {
        attempted: true,
        status: 'unavailable',
        delayMs: missingWakeRetryDelayMs,
        initialMissingSlots,
        detail: secondRead.error
      };
    } else {
      const secondClassification = classifyScheduledEvents(secondRead.events, slots);
      const stillMissingSlots = secondClassification.errors
        .filter(error => error.code === WATCHDOG_ERRORS.MISSING_WAKE.code)
        .map(error => error.slot);
      const recoveredSlots = initialMissingSlots.filter(slot => !stillMissingSlots.includes(slot));
      if (recoveredSlots.length > 0) {
        secondClassification.warnings.push(...recoveredSlots.map(slot => ({
          ...WATCHDOG_ERRORS.ANALYTICS_LAG_RECOVERED,
          slot
        })));
        if (secondClassification.errors.length === 0 && secondClassification.alerts.length === 0) {
          secondClassification.ok = true;
          secondClassification.status = 'passed-with-warnings';
        }
      }
      classified = secondClassification;
      payload = secondRead.payload;
      recheck = {
        attempted: true,
        status: stillMissingSlots.length === 0 ? 'recovered' : 'still-missing',
        delayMs: missingWakeRetryDelayMs,
        initialMissingSlots,
        recoveredSlots,
        stillMissingSlots
      };
    }
  }

  return {
    ...classified,
    checkedAt: current.toISOString(),
    evidenceWindow: { from, to },
    queryCost: payload.data.cost ?? null,
    remainingQueryBudget: payload.data.viewer.budget ?? null,
    recheck,
    message: classified.errors.length > 0
      ? recheck?.status === 'still-missing'
        ? 'One or more expected wakes were absent from both Cloudflare reads. This remains missing analytics evidence, not proof that Rusty failed to wake.'
        : recheck?.status === 'unavailable'
          ? 'Cloudflare’s first read omitted one or more wakes and the delayed confirmation read was unavailable. The watchdog cannot determine whether the wake was missed.'
          : 'One or more Rusty scheduled wakes need checking. The cause is not guessed.'
      : classified.warnings.some(warning => warning.code === WATCHDOG_ERRORS.ANALYTICS_LAG_RECOVERED.code)
        ? 'Cloudflare’s first analytics read was incomplete; the delayed recheck recovered the missing scheduled wake.'
        : classified.alerts.length > 0
          ? 'Rusty completed the recorded wakes, but consecutive CPU overruns need urgent investigation.'
          : classified.warnings.some(warning => warning.code === WATCHDOG_ERRORS.CPU_ROLLOVER_WARNING.code)
            ? 'Cloudflare found the expected Rusty wakes, but CPU time exceeded the Free-plan allowance on one or more wakes.'
            : classified.warnings.length > 0
              ? 'Cloudflare found the expected Rusty wakes, but scheduled and actual timestamps disagreed on one or more records.'
              : 'Cloudflare found every expected Rusty scheduled wake in this check.'
  };
}
export function formatSummary(report) {
  const lines = [
    '# Rusty Cron wake watchdog',
    '',
    `**Result:** ${report.status === 'passed' ? 'PASS' : report.status === 'passed-with-warnings' ? (report.warnings?.some(warning => warning.code === WATCHDOG_ERRORS.CPU_ROLLOVER_WARNING.code) ? 'PASS WITH CPU WARNING' : 'PASS WITH WARNING') : report.status === 'attention-required' ? 'ATTENTION REQUIRED — REPEATED CPU OVERRUN' : report.status === 'not-due' ? 'NOT DUE' : 'FAIL'}`,
    report.checkedAt ? `**Checked:** ${report.checkedAt}` : '',
    report.message ?? '',
    ''
  ].filter(Boolean);

  if (report.recheck?.attempted) {
    lines.push('## Delayed analytics confirmation');
    lines.push(report.recheck.status === 'recovered'
      ? 'The first Cloudflare read omitted one or more wakes; the delayed read found them. This was delayed analytics evidence, not a missed wake.'
      : report.recheck.status === 'still-missing'
        ? 'One or more wake records were still absent from the second read. This is missing analytics evidence, not proof that Rusty failed to wake.'
        : 'The second Cloudflare read was unavailable, so the watchdog cannot confirm whether the missing row has appeared.');
    lines.push(`- Wait before confirmation read: ${report.recheck.delayMs} ms.`);
    for (const slot of report.recheck.recoveredSlots ?? []) lines.push(`- Recovered slot: ${slot}`);
    for (const slot of report.recheck.stillMissingSlots ?? []) lines.push(`- Still absent after recheck: ${slot}`);
    if (report.recheck.detail) lines.push(`- Confirmation read detail: ${report.recheck.detail}`);
    lines.push('');
  }

  if (report.checks?.length) {
    lines.push('| Expected UTC slot | Result | Event time | Invocation | CPU time | Free CPU allowance |');
    lines.push('|---|---|---|---|---:|---:|');
    for (const check of report.checks) {
      lines.push(`| ${check.slot} | ${check.status} | ${check.actualDatetime ?? '—'} | ${check.invocationStatus ?? '—'} | ${Number.isFinite(check.cpuTimeMs) ? `${check.cpuTimeMs} ms` : 'unknown'} | 10 ms |`);
    }
    lines.push('');
  }

  if (report.warnings?.length) {
    lines.push('## Resource warnings');
    for (const warning of report.warnings) {
      lines.push(`- **${warning.code}** — ${warning.description}`);
      if (warning.slot) lines.push(`  - Expected slot: ${warning.slot}`);
      if (warning.detail) lines.push(`  - Evidence: ${warning.detail}`);
      if (warning.cpuTimeMs !== undefined) lines.push(`  - Observed CPU: ${warning.cpuTimeMs} ms; Free-plan Cron allowance: 10 ms.`);
    }
    lines.push('');
  }

  if (report.alerts?.length) {
    lines.push('## Urgent resource alerts');
    for (const alert of report.alerts) {
      lines.push(`- **${alert.code}** — ${alert.description}`);
      lines.push(`  - Consecutive over-limit wakes: ${alert.consecutiveCpuOverruns}`);
      for (const slot of alert.affectedSlots ?? []) lines.push(`  - Affected slot: ${slot}`);
    }
    lines.push('');
  }

  if (report.errors?.length) {
    lines.push('## What needs attention');
    for (const error of report.errors) {
      lines.push(`- **${error.code}** — ${error.description}`);
      if (error.slot) lines.push(`  - Expected slot: ${error.slot}`);
      if (error.detail) lines.push(`  - Check detail: ${error.detail}`);
      if (error.nextStep) lines.push(`  - Next step: ${error.nextStep}`);
    }
    lines.push('');
  }

  if (report.queryCost !== undefined && report.queryCost !== null) {
    lines.push(`Cloudflare GraphQL query cost: ${report.queryCost}; remaining query budget reported: ${report.remainingQueryBudget ?? 'not supplied'}.`);
  }

  lines.push('');
  lines.push('This checks whether Cloudflare recorded the scheduled Worker invocation. A successful Cron invocation does not prove that every internal heartbeat task or public Moltbook action succeeded.');
  return lines.join('\n');
}

async function main() {
  const report = await runWatchdog();
  const summary = formatSummary(report);
  process.stdout.write(`${JSON.stringify(report)}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  } else {
    process.stdout.write(`\n${summary}\n`);
  }
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
