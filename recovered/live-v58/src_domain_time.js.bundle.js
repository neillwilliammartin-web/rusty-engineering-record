var formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
});
function localParts(epoch) {
  const values = Object.fromEntries(
    formatter.formatToParts(new Date(epoch)).filter((part) => part.type !== "literal").map((part) => [part.type, Number(part.value)])
  );
  return values;
}
__name(localParts, "localParts");
function parseDate(value) {
  const match = typeof value === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) return null;
  return { year, month, day };
}
__name(parseDate, "parseDate");
function offsetAt(epoch) {
  const p = localParts(epoch);
  const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return (represented - epoch) / 6e4;
}
__name(offsetAt, "offsetAt");
function getLondonDate(instant) {
  const epoch = new Date(instant).getTime();
  if (!Number.isFinite(epoch)) throw new TypeError("instant must be a valid date");
  const p = localParts(epoch);
  return [p.year, String(p.month).padStart(2, "0"), String(p.day).padStart(2, "0")].join("-");
}
__name(getLondonDate, "getLondonDate");
function getUtcInstantForLondonSlot(localDate, hour, minute) {
  const date2 = parseDate(localDate);
  if (!date2) return { ok: false, reason: "invalid-local-date" };
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { ok: false, reason: "invalid-local-time" };
  }
  const localAsUtc = Date.UTC(date2.year, date2.month - 1, date2.day, hour, minute);
  const sample = 36 * 60 * 60 * 1e3;
  const offsets = /* @__PURE__ */ new Set([
    offsetAt(localAsUtc - sample),
    offsetAt(localAsUtc + sample)
  ]);
  const candidates = [...offsets].map((offset) => localAsUtc - offset * 6e4).filter((epoch) => {
    const p = localParts(epoch);
    return p.year === date2.year && p.month === date2.month && p.day === date2.day && p.hour === hour && p.minute === minute && p.second === 0;
  }).sort((a, b) => a - b).map((epoch) => new Date(epoch).toISOString());
  if (candidates.length === 0) return { ok: false, reason: "nonexistent-local-time" };
  if (candidates.length > 1) {
    return { ok: false, reason: "ambiguous-local-time", candidates };
  }
  return { ok: true, utcIso: candidates[0] };
}
__name(getUtcInstantForLondonSlot, "getUtcInstantForLondonSlot");