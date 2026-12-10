function number(value, name) {
  if (!Number.isFinite(value) || value < 0) throw new TypeError(`${name} must be non-negative`);
  return value;
}
__name(number, "number");
function createLimitTable(config) {
  if (!config || typeof config !== "object" || Array.isArray(config) || !Object.keys(config).length) {
    throw new TypeError("limit config must be a non-empty object");
  }
  const result = {};
  for (const [name, raw] of Object.entries(config)) {
    if (!raw || typeof raw !== "object") throw new TypeError(`${name} limit must be an object`);
    const dailyLimit = raw.dailyLimit === null ? null : number(raw.dailyLimit, `${name}.dailyLimit`);
    const workingLimit = raw.workingLimit === void 0 ? dailyLimit : raw.workingLimit === null ? null : number(raw.workingLimit, `${name}.workingLimit`);
    const emergencyReserve = number(raw.emergencyReserve ?? 0, `${name}.emergencyReserve`);
    const warningThreshold = number(raw.warningThreshold ?? 0, `${name}.warningThreshold`);
    const parent = raw.parent ?? null;
    if (dailyLimit === null && workingLimit !== null) throw new TypeError("workingLimit requires dailyLimit");
    if (dailyLimit !== null && (workingLimit === null || workingLimit + emergencyReserve > dailyLimit)) {
      throw new RangeError(`${name} limits exceed daily limit`);
    }
    if (workingLimit !== null && warningThreshold > workingLimit) throw new RangeError("warning threshold exceeds working limit");
    result[name] = Object.freeze({ dailyLimit, workingLimit, emergencyReserve, warningThreshold, parent });
  }
  for (const [name, bucket] of Object.entries(result)) {
    if (bucket.parent !== null && !Object.hasOwn(result, bucket.parent)) throw new TypeError(`${name} parent bucket is missing`);
    const seen = /* @__PURE__ */ new Set([name]);
    let parent = bucket.parent;
    while (parent !== null) {
      if (seen.has(parent)) throw new TypeError("resource parent cycle");
      seen.add(parent);
      parent = result[parent].parent;
    }
  }
  return Object.freeze(result);
}
__name(createLimitTable, "createLimitTable");