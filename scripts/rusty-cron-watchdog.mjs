import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const RUSTY_WORKER_NAME = 'rusty-balls-v1-staging-readonly';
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
  LATE_TELEMETRY_PENDING: {
    code: 'RST-WDG-007',
    description: 'Cloudflare has not published this scheduled-invocation record yet. It is pending telemetry, not a confirmed missed wake.'
  }
});

const MINUTES = 60_000;
const DEFAULT_GRACE_MINUTES = 15;
const DEFAULT_MISSING_WAKE_CONFIRMATION_MINUTES = 90;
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
          limit: 20
          filter: {
            scriptName: ${graphQLString(RUSTY_WORKER_NAME)}
            cron: ${graphQLString(RUSTY_CRON)}
            environmentName: ${graphQLString(RUSTY_ENVIRONMENT)}
            scheduledDatetime_geq: ${graphQLString(from)}
            scheduledDatetime_leq: ${graphQLString(to)}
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

function sameSlot(event, expectedSlotMs) {
  const scheduledMs = Date.parse(event?.scheduledDatetime ?? '');
  if (Number.isFinite(scheduledMs)) {
    return Math.abs(scheduledMs - expectedSlotMs) <= SCHEDULED_TIME_TOLERANCE_MS;
  }
  // Analytics may omit scheduledDatetime while retaining the actual invocation
  // time. Use this bounded fallback only when the scheduled field is absent or
  // invalid; a valid out-of-window schedule must remain a miss.
  const actualMs = Date.parse(event?.datetime ?? '');
  return Number.isFinite(actualMs) &&
    Math.abs(actualMs - expectedSlotMs) <= SCHEDULED_TIME_TOLERANCE_MS;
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

export function classifyScheduledEvents(events, slots, {
  now = new Date(),
  missingWakeConfirmationMinutes = DEFAULT_MISSING_WAKE_CONFIRMATION_MINUTES
} = {}) {
  const nowMs = asDate(now).getTime();
  if (!Number.isSafeInteger(missingWakeConfirmationMinutes) || missingWakeConfirmationMinutes < 15 || missingWakeConfirmationMinutes > 240) {
    throw new RangeError('missingWakeConfirmationMinutes must be an integer from 15 to 240');
  }
  const checks = [];
  const errors = [];
  const warnings = [];

  for (const slotMs of slots) {
    const matching = events.filter(event =>
      event?.scriptName === RUSTY_WORKER_NAME &&
      event?.cron === RUSTY_CRON &&
      event?.environmentName === RUSTY_ENVIRONMENT &&
      sameSlot(event, slotMs)
    );

    const slot = new Date(slotMs).toISOString();

    if (matching.length === 0) {
      const ageMinutes = Math.max(0, Math.floor((nowMs - slotMs) / MINUTES));
      if (ageMinutes < missingWakeConfirmationMinutes) {
        checks.push({ slot, status: 'pending', ageMinutes });
        warnings.push({
          ...WATCHDOG_ERRORS.LATE_TELEMETRY_PENDING,
          slot,
          ageMinutes,
          confirmAfterMinutes: missingWakeConfirmationMinutes
        });
        continue;
      }
      checks.push({ slot, status: 'missing', ageMinutes });
      errors.push({
        ...WATCHDOG_ERRORS.MISSING_WAKE,
        slot,
        ageMinutes,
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

    const event = matching[0];
    const cpuTimeUs = Number(event.cpuTimeUs);
    const hasCpuTime = Number.isFinite(cpuTimeUs) && cpuTimeUs >= 0;
    const cpuTimeMs = hasCpuTime ? Number((cpuTimeUs / 1_000).toFixed(3)) : null;
    const cpuOverFreeLimit = hasCpuTime && cpuTimeUs > FREE_PLAN_CRON_CPU_LIMIT_US;
    const check = {
      slot,
      status: event.status === 'success' ? 'success' : 'failed',
      scheduledDatetime: event.scheduledDatetime,
      actualDatetime: event.datetime,
      invocationStatus: event.status,
      cpuTimeUs: hasCpuTime ? cpuTimeUs : null,
      cpuTimeMs,
      freePlanCpuLimitMs: 10,
      cpuBudgetStatus: !hasCpuTime ? 'unavailable' : cpuOverFreeLimit ? 'above-free-plan-limit' : 'within-free-plan-limit'
    };
    checks.push(check);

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

  // Ignore pending trailing slots, but stop a streak at an unknown gap between known wakes.
  const latestOverrunChecks = [];
  for (let index = checks.length - 1; index >= 0; index -= 1) {
    const check = checks[index];
    if (check.status === 'pending' && latestOverrunChecks.length === 0) continue;
    if (check.cpuBudgetStatus === 'above-free-plan-limit') {
      latestOverrunChecks.push(check);
      continue;
    }
    break;
  }
  const consecutiveCpuOverruns = latestOverrunChecks.length;
  const affectedSlots = [...latestOverrunChecks].reverse().map(check => check.slot);
  const alerts = consecutiveCpuOverruns >= 2
    ? [{
        ...WATCHDOG_ERRORS.CPU_PERSISTENT_OVERRUN,
        consecutiveCpuOverruns,
        affectedSlots
      }]
    : [];
  const pendingSlots = checks.filter(check => check.status === 'pending').map(check => check.slot);
  return {
    ok: errors.length === 0 && alerts.length === 0,
    status: errors.length > 0 ? 'failed' : alerts.length > 0 ? 'attention-required' : pendingSlots.length > 0 ? 'passed-with-pending-telemetry' : warnings.length > 0 ? 'passed-with-warnings' : 'passed',
    errors,
    warnings,
    alerts,
    consecutiveCpuOverruns,
    pendingSlots,
    checks
  };
}

export async function runWatchdog({
  env = process.env,
  fetchImpl = globalThis.fetch,
  now = new Date(),
  graceMinutes = DEFAULT_GRACE_MINUTES,
  slotCount = DEFAULT_SLOT_COUNT,
  missingWakeConfirmationMinutes = DEFAULT_MISSING_WAKE_CONFIRMATION_MINUTES
} = {}) {
  const current = asDate(now);
  const nowMs = current.getTime();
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

  const fromMs = slots[0] - SCHEDULED_TIME_TOLERANCE_MS;
  const from = new Date(fromMs).toISOString();
  const to = current.toISOString();
  const body = buildScheduledInvocationsQuery(accountTag, from, to);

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
      return queryFailure(`Cloudflare returned HTTP ${response?.status ?? 'unknown'}.`);
    }
    payload = await response.json();
  } catch (error) {
    return queryFailure(`The Cloudflare query could not be completed: ${String(error?.message ?? error).slice(0, 240)}`);
  }

  if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    const messages = payload.errors.map(item => String(item?.message ?? 'Unknown GraphQL error')).join('; ');
    return queryFailure(`Cloudflare GraphQL reported an error: ${messages.slice(0, 400)}`);
  }

  const accounts = payload?.data?.viewer?.accounts;
  if (!Array.isArray(accounts) || accounts.length !== 1) {
    return queryFailure('Cloudflare did not return exactly one account for the supplied account ID.');
  }

  const events = accounts[0]?.workersInvocationsScheduled;
  if (!Array.isArray(events)) {
    return queryFailure('Cloudflare did not return the scheduled-invocation records.');
  }

  const classified = classifyScheduledEvents(events, slots, { now: current, missingWakeConfirmationMinutes });
  return {
    ...classified,
    checkedAt: current.toISOString(),
    evidenceWindow: { from, to },
    queryCost: payload.data.cost ?? null,
    remainingQueryBudget: payload.data.viewer.budget ?? null,
    message: classified.errors.length > 0
      ? 'One or more Rusty scheduled wakes need checking. The cause is not guessed.'
      : classified.alerts.length > 0
        ? 'Rusty completed the recorded wakes, but consecutive CPU overruns need urgent investigation.'
        : classified.pendingSlots?.length > 0
          ? 'Cloudflare has not published every recent invocation record yet. These slots are pending, not confirmed missed wakes; the watchdog will check again.'
          : classified.warnings.length > 0
            ? 'Cloudflare found every expected Rusty scheduled wake, but CPU time exceeded the Free-plan allowance on one or more wakes.'
            : 'Cloudflare found every expected Rusty scheduled wake in this check.'
  };
}

export function formatSummary(report) {
  const lines = [
    '# Rusty Cron wake watchdog',
    '',
    `**Result:** ${report.status === 'passed' ? 'PASS' : report.status === 'passed-with-warnings' ? 'PASS WITH CPU WARNING' : report.status === 'passed-with-pending-telemetry' ? 'PASS — TELEMETRY STILL ARRIVING' : report.status === 'attention-required' ? 'ATTENTION REQUIRED — REPEATED CPU OVERRUN' : report.status === 'not-due' ? 'NOT DUE' : 'FAIL'}`,
    report.checkedAt ? `**Checked:** ${report.checkedAt}` : '',
    report.message ?? '',
    ''
  ].filter(Boolean);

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
      if (warning.ageMinutes !== undefined) lines.push(`  - Record age: ${warning.ageMinutes} minutes; confirm a missing wake only after ${warning.confirmAfterMinutes} minutes.`);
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
