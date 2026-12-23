const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
  hourCycle: 'h23'
});

const localPartsPattern = /^(\d{2})\/(\d{2})\/(\d{4}), (\d{2}):(\d{2}):(\d{2})$/u;
const LOCAL_PARTS_CACHE = new Map();
const MAX_LOCAL_PARTS_CACHE_ENTRIES = 256;

function localParts(epoch) {
  const cached = LOCAL_PARTS_CACHE.get(epoch);
  if (cached) return cached;
  const match = localPartsPattern.exec(formatter.format(new Date(epoch)));
  const parts = match
    ? {
        year: Number(match[3]),
        month: Number(match[2]),
        day: Number(match[1]),
        hour: Number(match[4]),
        minute: Number(match[5]),
        second: Number(match[6])
      }
    : Object.fromEntries(
        formatter.formatToParts(new Date(epoch))
          .filter((part) => part.type !== 'literal')
          .map((part) => [part.type, Number(part.value)])
      );
  const result = Object.freeze(parts);
  if (LOCAL_PARTS_CACHE.size >= MAX_LOCAL_PARTS_CACHE_ENTRIES) {
    LOCAL_PARTS_CACHE.delete(LOCAL_PARTS_CACHE.keys().next().value);
  }
  LOCAL_PARTS_CACHE.set(epoch, result);
  return result;
}

function parseDate(value) {
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year ||
      check.getUTCMonth() + 1 !== month ||
      check.getUTCDate() !== day) return null;
  return { year, month, day };
}

function offsetAt(epoch) {
  const p = localParts(epoch);
  const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return (represented - epoch) / 60_000;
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
    .map((offset) => localAsUtc - offset * 60_000)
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
