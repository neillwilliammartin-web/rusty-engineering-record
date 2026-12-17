import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const WATCHDOG_CONFIG = Object.freeze({
  accountId: '48715944d273f5e3af3b714c0004de1f',
  scriptName: 'rusty-moltbook-live',
  cron: '15,45 * * * *',
  lookbackHours: 26,
  ingestionLagMinutes: 5,
  slotWindowMinutes: 5
});

const ERROR_MESSAGES = Object.freeze({
  missing: {
    code: 'RST-SCHED-001',
    description: "Cloudflare has not shown Rusty's scheduled wake. We do not know why yet. Resource exhaustion has not been confirmed.",
    nextStep: 'The watchdog will check again at the next check. The cause still needs checking.'
  },
  exception: {
    code: 'RST-RUN-001',
    description: "Rusty's scheduled work stopped because part of his system broke.",
    nextStep: 'Check the matching Worker error details before trying the work again.'
  },
  exceededCpu: {
    code: 'RST-RES-003',
    description: "Rusty's work step used more computer resources than Cloudflare allows.",
    nextStep: 'Rusty will try again at his next heartbeat.'
  },
  canceled: {
    code: 'RST-RUN-006',
    description: "Cloudflare stopped Rusty's scheduled work before it finished.",
    nextStep: 'Check the scheduled invocation details before retrying.'
  },
  timeout: {
    code: 'RST-RUN-007',
    description: "Rusty's scheduled work took too long and was stopped.",
    nextStep: 'Check which work step took too long before retrying.'
  },
  unknown: {
    code: 'RST-UNK-001',
    description: 'Something went wrong, but we do not know why yet.',
    nextStep: 'Check the Cloudflare scheduled invocation details.'
  },
  watchdog: {
    code: 'RST-WATCH-001',
    description: "The watchdog could not check Cloudflare's scheduled history. Rusty's wake is not confirmed.",
    nextStep: 'Check the Cloudflare read permission used by the watchdog. Do not assume Rusty ran out of resources.'
  }
});

export function utcMinute(value) {
  const milliseconds = value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(milliseconds)) throw new TypeError('A valid date is required.');
  const date = new Date(milliseconds);
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes()
  );
}

export function expectedWakeSlots(from, through) {
  const start = utcMinute(from);
  const end = utcMinute(through);
  const slots = [];
  for (let at = start; at <= end; at += 60_000) {
    const minute = new Date(at).getUTCMinutes();
    if (minute === 15 || minute === 45) slots.push(at);
  }
  return slots;
}

function alertForMissing(slot, missingCount) {
  return {
    ...ERROR_MESSAGES.missing,
    scheduledAt: new Date(slot).toISOString(),
    affectedTask: 'scheduled heartbeat',
    evidence: 'No scheduled invocation was found for the ' + new Date(slot).toISOString() + ' UTC slot.',
    missingCount
  };
}

function alertForFailedInvocation(row, slot) {
  const status = String(row.status ?? '').toLowerCase();
  const message = status === 'exceededcpu' || status === 'exceededmemory'
    ? ERROR_MESSAGES.exceededCpu
    : status === 'exception'
      ? ERROR_MESSAGES.exception
      : status === 'canceled' || status === 'cancelled'
        ? ERROR_MESSAGES.canceled
        : status === 'timeout'
          ? ERROR_MESSAGES.timeout
          : ERROR_MESSAGES.unknown;
  return {
    ...message,
    scheduledAt: new Date(slot).toISOString(),
    affectedTask: 'scheduled heartbeat',
    evidence: 'Cloudflare recorded the scheduled invocation with status "' + String(row.status ?? 'unknown') + '".'
  };
}

export function evaluateScheduledHistory({
  rows,
  now = new Date(),
  lookbackHours = WATCHDOG_CONFIG.lookbackHours,
  ingestionLagMinutes = WATCHDOG_CONFIG.ingestionLagMinutes,
  slotWindowMinutes = WATCHDOG_CONFIG.slotWindowMinutes
} = {}) {
  if (!Array.isArray(rows)) throw new TypeError('Scheduled invocation rows must be an array.');
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(nowMs)) throw new TypeError('A valid current time is required.');
  const cutoffMs = nowMs - ingestionLagMinutes * 60_000;
  const fromMs = nowMs - lookbackHours * 60 * 60_000;
  const lastEligibleSlotMs = cutoffMs - slotWindowMinutes * 60_000;
  const slots = expectedWakeSlots(fromMs, lastEligibleSlotMs);
  if (slots.length === 0) return null;

  const bySlot = new Map();
  for (const row of rows) {
    const scheduledAt = Date.parse(row?.scheduledDatetime ?? '');
    if (!Number.isFinite(scheduledAt)) continue;
    const slot = utcMinute(scheduledAt);
    const minute = new Date(slot).getUTCMinutes();
    if (minute !== 15 && minute !== 45) continue;
    if (scheduledAt < slot || scheduledAt > slot + slotWindowMinutes * 60_000) continue;
    const existing = bySlot.get(slot);
    if (!existing || String(row.status).toLowerCase() !== 'success') bySlot.set(slot, row);
  }

  const missing = slots.filter(slot => !bySlot.has(slot));
  if (missing.length > 0) return alertForMissing(missing[0], missing.length);

  for (const slot of slots) {
    const row = bySlot.get(slot);
    if (String(row.status ?? '').toLowerCase() !== 'success') {
      return alertForFailedInvocation(row, slot);
    }
  }
  return null;
}

export function buildGraphqlQuery({ accountId, scriptName, from, to }) {
  if (!accountId || !scriptName || !from || !to) throw new TypeError('Account, Worker and time range are required.');
  return 'query { viewer { accounts(filter: { accountTag: ' + JSON.stringify(accountId) + ' }) {' +
    ' workersInvocationsScheduled(limit: 100, filter: { scriptName: ' + JSON.stringify(scriptName) +
    ', scheduledDatetime_geq: ' + JSON.stringify(from) +
    ', scheduledDatetime_leq: ' + JSON.stringify(to) +
    ' }) { cpuTimeUs cron datetime scheduledDatetime scriptName status } } } }';
}

export function createWatchdogAlert(error) {
  return {
    ...ERROR_MESSAGES.watchdog,
    scheduledAt: null,
    affectedTask: 'heartbeat monitoring',
    evidence: "The watchdog could not read Cloudflare's scheduled-invocation history.",
    monitorError: String(error?.name ?? 'Error')
  };
}

function setOutput(name, value) {
  if (!process.env.GITHUB_OUTPUT) return;
  const safe = String(value ?? '')
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
  appendFileSync(process.env.GITHUB_OUTPUT, name + '=' + safe + '\n');
}

async function main() {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) {
    const alert = createWatchdogAlert(new Error('Missing Cloudflare API token.'));
    setOutput('alert', JSON.stringify(alert));
    setOutput('status', 'watchdog-error');
    process.stdout.write(alert.code + ': ' + alert.description + '\n');
    return;
  }

  const now = new Date();
  const from = new Date(now.getTime() - WATCHDOG_CONFIG.lookbackHours * 60 * 60_000).toISOString();
  const to = new Date(now.getTime() - WATCHDOG_CONFIG.ingestionLagMinutes * 60_000).toISOString();
  const query = buildGraphqlQuery({
    accountId: WATCHDOG_CONFIG.accountId,
    scriptName: WATCHDOG_CONFIG.scriptName,
    from,
    to
  });

  try {
    const response = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + token,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(20_000)
    });
    if (!response.ok) throw new Error('Cloudflare analytics returned HTTP ' + response.status + '.');
    const payload = await response.json();
    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      throw new Error('Cloudflare analytics did not return scheduled invocation history.');
    }
    const rows = payload?.data?.viewer?.accounts?.[0]?.workersInvocationsScheduled;
    if (!Array.isArray(rows)) throw new Error('Cloudflare scheduled invocation history was missing.');
    const alert = evaluateScheduledHistory({ rows, now });
    setOutput('alert', alert ? JSON.stringify(alert) : '');
    setOutput('status', alert ? 'alert' : 'healthy');
    process.stdout.write(alert
      ? alert.code + ': ' + alert.description + '\n'
      : 'Rusty heartbeat watchdog: all expected scheduled wakes were found.\n');
  } catch (error) {
    const alert = createWatchdogAlert(error);
    setOutput('alert', JSON.stringify(alert));
    setOutput('status', 'watchdog-error');
    process.stdout.write(alert.code + ': ' + alert.description + '\n');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
