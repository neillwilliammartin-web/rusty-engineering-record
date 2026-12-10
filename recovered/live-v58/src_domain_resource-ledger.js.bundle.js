function nowIso(ledger, supplied) {
  const value = supplied ?? ledger.clock.now();
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError("now must be a valid date");
  return new Date(ms).toISOString();
}
__name(nowIso, "nowIso");
function requireBucket(ledger, name) {
  if (!Object.hasOwn(ledger.limits, name)) throw new TypeError(`unknown resource bucket: ${name}`);
}
__name(requireBucket, "requireBucket");
function dayState(ledger, dayUtc) {
  if (!ledger.days.has(dayUtc)) {
    const buckets = {};
    for (const name of Object.keys(ledger.limits)) buckets[name] = { used: 0, pending: 0, uncertain: 0 };
    ledger.days.set(dayUtc, { dayUtc, buckets });
  }
  return ledger.days.get(dayUtc);
}
__name(dayState, "dayState");
function chainFor(ledger, name) {
  const chain = [];
  for (let current = name; current !== null; current = ledger.limits[current].parent) chain.push(current);
  return chain;
}
__name(chainFor, "chainFor");
function getBudgetDecision(ledger, name, suppliedNow) {
  requireBucket(ledger, name);
  const now = nowIso(ledger, suppliedNow);
  const dayUtc = now.slice(0, 10);
  const state = dayState(ledger, dayUtc).buckets[name];
  const limit = ledger.limits[name];
  const committed = state.used + state.pending + state.uncertain;
  const base = {
    bucket: name,
    dayUtc,
    used: state.used,
    pending: state.pending,
    uncertain: state.uncertain,
    committed,
    dailyLimit: limit.dailyLimit,
    workingLimit: limit.workingLimit,
    remaining: limit.workingLimit === null ? null : Math.max(0, limit.workingLimit - committed)
  };
  if (ledger.readable === false) return { ...base, status: "unknown", reason: "ledger-unreadable" };
  const hold = ledger.temporaryHolds.get(name);
  if (hold && Date.parse(hold.until) > Date.parse(now)) {
    return { ...base, status: "temporarily-held", reason: hold.reason, retryAt: hold.until };
  }
  if (hold) ledger.temporaryHolds.delete(name);
  if (limit.workingLimit !== null && committed >= limit.workingLimit) {
    return { ...base, status: "exhausted", reason: "working-limit-reached" };
  }
  if (limit.workingLimit !== null && committed > 0 && base.remaining <= limit.warningThreshold) {
    return { ...base, status: "warning", reason: "low-remaining-balance" };
  }
  return { ...base, status: "available", reason: null };
}
__name(getBudgetDecision, "getBudgetDecision");
function reserveUsage(ledger, name, estimate, jobId, suppliedNow) {
  requireBucket(ledger, name);
  if (!Number.isFinite(estimate) || estimate <= 0) throw new TypeError("estimate must be positive");
  if (typeof jobId !== "string" || !jobId.trim()) throw new TypeError("jobId required");
  const now = nowIso(ledger, suppliedNow);
  const dayUtc = now.slice(0, 10);
  const day = dayState(ledger, dayUtc);
  const chain = chainFor(ledger, name);
  for (const bucket of chain) {
    const decision = getBudgetDecision(ledger, bucket, now);
    if (["unknown", "temporarily-held", "exhausted"].includes(decision.status)) {
      return { ok: false, reason: decision.status };
    }
    if (decision.remaining !== null && estimate > decision.remaining) return { ok: false, reason: "exhausted" };
  }
  const id = `reservation-${ledger.nextId++}`;
  for (const bucket of chain) day.buckets[bucket].pending += estimate;
  const record = { id, bucket: name, chain, estimate, jobId: jobId.trim(), dayUtc, status: "pending" };
  ledger.reservations.set(id, record);
  return { ok: true, reservation: Object.freeze({ ...record, chain: [...chain] }) };
}
__name(reserveUsage, "reserveUsage");
function settleUsage(ledger, id, actual) {
  if (!Number.isFinite(actual) || actual < 0) throw new TypeError("actual usage must be non-negative");
  const record = ledger.reservations.get(id);
  if (!record || !["pending", "unknown"].includes(record.status)) throw new Error("reservation not open");
  const day = ledger.days.get(record.dayUtc);
  for (const name of record.chain) {
    const state = day.buckets[name];
    if (record.status === "pending") state.pending = Math.max(0, state.pending - record.estimate);
    else state.uncertain = Math.max(0, state.uncertain - record.estimate);
    state.used += actual;
  }
  record.status = "settled";
  record.actual = actual;
  return Object.freeze({ ...record, chain: [...record.chain] });
}
__name(settleUsage, "settleUsage");