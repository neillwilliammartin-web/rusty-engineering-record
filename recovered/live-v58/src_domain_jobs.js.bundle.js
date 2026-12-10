var states = /* @__PURE__ */ new Set(["queued", "running", "completed", "deferred", "held", "failed"]);
var kinds = /* @__PURE__ */ new Set([
  "post",
  "ordinary-comment",
  "notification-reply",
  "discovery",
  "public-verification",
  "rusty-research",
  "project-research",
  "follow-agent",
  "thread-participation"
]);
var transitions = {
  queued: /* @__PURE__ */ new Set(["running", "deferred", "held", "failed"]),
  running: /* @__PURE__ */ new Set(["completed", "deferred", "held", "failed"]),
  deferred: /* @__PURE__ */ new Set(["queued", "running", "held", "failed"]),
  held: /* @__PURE__ */ new Set(["queued", "failed"]),
  completed: /* @__PURE__ */ new Set(),
  failed: /* @__PURE__ */ new Set()
};
function text(value, field2) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${field2} must be non-empty`);
  return value.trim();
}
__name(text, "text");
function date(value, field2) {
  if (value === void 0 || value === null) return null;
  const ms = Date.parse(value);
  if (typeof value !== "string" || !Number.isFinite(ms)) throw new TypeError(`${field2} must be a valid date`);
  return new Date(ms).toISOString();
}
__name(date, "date");
function freezeDeep(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeDeep);
    Object.freeze(value);
  }
  return value;
}
__name(freezeDeep, "freezeDeep");
function createJob(input) {
  if (!input || typeof input !== "object") throw new TypeError("job input must be an object");
  const job = {
    id: text(input.id, "id"),
    idempotencyKey: text(input.idempotencyKey, "idempotencyKey"),
    priority: input.priority,
    state: input.state ?? "queued",
    reason: text(input.reason, "reason"),
    nextAttemptAt: date(input.nextAttemptAt, "nextAttemptAt")
  };
  if (!Number.isInteger(job.priority) || job.priority < 1 || job.priority > 7) {
    throw new TypeError("priority must be an integer from 1 to 7");
  }
  if (!states.has(job.state)) throw new TypeError("unsupported job state");
  if (input.kind !== void 0) {
    job.kind = text(input.kind, "kind");
    if (!kinds.has(job.kind)) throw new TypeError("unsupported job kind");
    job.sourceId = text(input.sourceId, "sourceId");
    if (input.payload !== void 0) {
      if (!input.payload || typeof input.payload !== "object" || Array.isArray(input.payload)) {
        throw new TypeError("payload must be an object");
      }
      job.payload = freezeDeep(structuredClone(input.payload));
    } else {
      job.payload = null;
    }
    job.scheduledAt = date(input.scheduledAt, "scheduledAt");
    job.createdAt = date(input.createdAt, "createdAt");
  } else if (input.sourceId !== void 0 || input.payload !== void 0) {
    throw new TypeError("kind is required when action details are supplied");
  }
  return Object.freeze(job);
}
__name(createJob, "createJob");
function transitionJob(job, nextState, details = {}) {
  if (!job || !states.has(job.state) || !transitions[job.state].has(nextState)) {
    throw new Error("invalid job state transition");
  }
  return Object.freeze({
    ...job,
    state: nextState,
    reason: details.reason === void 0 ? job.reason : text(details.reason, "reason"),
    nextAttemptAt: details.nextAttemptAt === void 0 ? nextState === "running" || nextState === "completed" ? null : job.nextAttemptAt : date(details.nextAttemptAt, "nextAttemptAt")
  });
}
__name(transitionJob, "transitionJob");