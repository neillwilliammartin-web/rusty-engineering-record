const MINUTE_MS = 60_000;
const LEGACY_RULES_START_YEAR = 1996;
const ARITHMETIC_RULES_END_YEAR = 2035;
let legacyFormatter = null;

const localPartsPattern = /^(\\d{2})\\/(\\d{2})\\/(\\d{4}), (\\d{2}):(\\d{2}):(\\d{2})$/u;

function getLegacyFormatter() {
  if (!legacyFormatter) {
    legacyFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hourCycle: 'h23'
    });
  }
  return legacyFormatter;
}

function legacyLocalParts(epoch) {
  const formatter = getLegacyFormatter();
  const match = localPartsPattern.exec(formatter.format(new Date(epoch)));
  if (match) {
    return {
      year: Number(match[3]),
      month: Number(match[2]),
      day: Number(match[1]),
      hour: Number(match[4]),
      minute: Number(match[5]),
      second: Number(match[6])
    };
  }

  return Object.fromEntries(
    formatter.formatToParts(new Date(epoch))
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)])
  );
}

function lastSundayUtc(year, monthIndex) {
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0));
  const day = lastDay.getUTCDate() - lastDay.getUTCDay();
  return Date.UTC(year, monthIndex, day, 1, 0, 0, 0);
}

function londonOffsetMinutes(epoch) {
  const utcYear = new Date(epoch).getUTCFullYear();
  if (utcYear < LEGACY_RULES_START_YEAR || utcYear > ARITHMETIC_RULES_END_YEAR) {
    const parts = legacyLocalParts(epoch);
    const represented = Date.UTC(
      parts.year, parts.month - 1, parts.day,
      parts.hour, parts.minute, parts.second
    );
    return (represented - epoch) / MINUTE_MS;
  }

  // Since 1996, UK summer time starts at 01:00 UTC on the last Sunday
  // in March and ends at 01:00 UTC on the last Sunday in October.
  const summerStarts = lastSundayUtc(utcYear, 2);
  const summerEnds = lastSundayUtc(utcYear, 9);
  return epoch >= summerStarts && epoch < summerEnds ? 60 : 0;
}

function localParts(epoch) {
  const local = new Date(epoch + londonOffsetMinutes(epoch) * MINUTE_MS);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
    second: local.getUTCSeconds()
  };
}

function parseDate(value) {
  const match = typeof value === 'string' && /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year ||
      check.getUTCMonth() + 1 !== month ||
      check.getUTCDate() !== day) return null;
  return { year, month, day };
}

function offsetAt(epoch) {
  return londonOffsetMinutes(epoch);
}

export function getLondonDate(instant) {
  const epoch = new Date(instant).getTime();
  if (!Number.isFinite(epoch)) throw new TypeError('instant must be a valid date');
  const p = localParts(epoch);
  return [p.year, String(p.month).padStart(2, '0'), String(p.day).padStart(2, '0')].join('-');
}

export function getUtcInstantForLondonSlot(localDate, hour, minute) {
  const date = parseDate(localDate);
  if (!date) return { ok: false, reason: 'invalid-local-date' };
  if (!Number.isInteger(hour) || !Number.isInteger(minute) ||
      hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { ok: false, reason: 'invalid-local-time' };
  }

  const localAsUtc = Date.UTC(date.year, date.month - 1, date.day, hour, minute);
  const sample = 36 * 60 * 60 * 1000;
  const offsets = new Set([
    offsetAt(localAsUtc - sample),
    offsetAt(localAsUtc + sample)
  ]);
  const candidates = [...offsets]
    .map((offset) => localAsUtc - offset * MINUTE_MS)
    .filter((epoch) => {
      const p = localParts(epoch);
      return p.year === date.year && p.month === date.month && p.day === date.day &&
        p.hour === hour && p.minute === minute && p.second === 0;
    })
    .sort((a, b) => a - b)
    .map((epoch) => new Date(epoch).toISOString());

  if (candidates.length === 0) return { ok: false, reason: 'nonexistent-local-time' };
  if (candidates.length > 1) {
    return { ok: false, reason: 'ambiguous-local-time', candidates };
  }
  return { ok: true, utcIso: candidates[0] };
}
