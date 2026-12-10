var transports = /* @__PURE__ */ new Set(["accepted", "rejected", "timeout", "not-sent"]);
var readbacks = /* @__PURE__ */ new Set(["visible", "not-visible", "unavailable"]);
function required(value, name) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${name} must be non-empty`);
  return value.trim();
}
__name(required, "required");
function freezeDeep2(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeDeep2);
    Object.freeze(value);
  }
  return value;
}
__name(freezeDeep2, "freezeDeep");
function createPublicActionIntent(input) {
  if (!input || typeof input !== "object") throw new TypeError("intent must be an object");
  const createdAtMs = Date.parse(input.createdAt);
  if (!Number.isFinite(createdAtMs)) throw new TypeError("createdAt must be a valid date");
  if (!input.payload || typeof input.payload !== "object" || Array.isArray(input.payload)) {
    throw new TypeError("payload must be an object");
  }
  return Object.freeze({
    id: required(input.id, "id"),
    idempotencyKey: required(input.idempotencyKey, "idempotencyKey"),
    kind: required(input.kind, "kind"),
    sourceId: required(input.sourceId, "sourceId"),
    payload: freezeDeep2(structuredClone(input.payload)),
    createdAt: new Date(createdAtMs).toISOString(),
    state: "intent-saved"
  });
}
__name(createPublicActionIntent, "createPublicActionIntent");
function resolvePublicAction(intent, transportOutcome, publicReadback) {
  if (!intent || intent.state !== "intent-saved") throw new TypeError("saved intent required");
  if (!transports.has(transportOutcome)) throw new TypeError("unknown transport outcome");
  if (!readbacks.has(publicReadback)) throw new TypeError("unknown public readback");
  if (publicReadback === "visible") {
    return { state: "visible", retryable: false, reason: "public-readback-confirmed" };
  }
  if (transportOutcome === "not-sent") {
    return { state: "not-visible", retryable: true, reason: "submission-not-sent" };
  }
  if (transportOutcome === "rejected") {
    return { state: "not-visible", retryable: false, reason: "platform-rejected" };
  }
  return {
    state: "uncertain",
    retryable: false,
    reason: publicReadback === "unavailable" ? "public-readback-unavailable" : "public-readback-not-confirmed"
  };
}
__name(resolvePublicAction, "resolvePublicAction");