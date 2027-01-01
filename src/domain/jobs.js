const states = new Set(['queued', 'running', 'completed', 'deferred', 'held', 'failed', 'cancelled']);
const kinds = new Set([
  'post', 'ordinary-comment', 'notification-reply', 'discovery',
  'public-verification', 'rusty-research', 'project-research',
  'follow-agent', 'thread-participation'
]);
const transitions = {
  queued: new Set(['running', 'deferred', 'held', 'failed', 'cancelled']),
  running: new Set(['completed', 'deferred', 'held', 'failed', 'cancelled']),
  deferred: new Set(['queued', 'running', 'held', 'failed', 'cancelled']),
  held: new Set(['queued', 'deferred', 'failed', 'cancelled']),
  completed: new Set(),
  failed: new Set(),
  cancelled: new Set()
};

function text(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${field} must be non-empty`);
  return value.trim();
}

function date(value, field) {
  if (value === undefined || value === null) return null;
  const ms = Date.parse(value);
  if (typeof value !== 'string' || !Number.isFinite(ms)) throw new TypeError(`${field} must be a valid date`);
  return new Date(ms).toISOString();
}

function freezeDeep(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeDeep);
    Object.freeze(value);
  }
  return value;
}

export function createJob(input) {
  if (!input || typeof input !== 'object') throw new TypeError('job input must be an object');
  const job = {
    id: text(input.id, 'id'),
    idempotencyKey: text(input.idempotencyKey, 'idempotencyKey'),
    priority: input.priority,
    state: input.state ?? 'queued',
    reason: text(input.reason, 'reason'),
    nextAttemptAt: date(input.nextAttemptAt, 'nextAttemptAt')
  };
  if (!Number.isInteger(job.priority) || job.priority < 1 || job.priority > 7) {
    throw new TypeError('priority must be an integer from 1 to 7');
  }
  if (!states.has(job.state)) throw new TypeError('unsupported job state');

  if (input.kind !== undefined) {
    job.kind = text(input.kind, 'kind');
    if (!kinds.has(job.kind)) throw new TypeError('unsupported job kind');
    job.sourceId = text(input.sourceId, 'sourceId');
    if (input.payload !== undefined) {
      if (!input.payload || typeof input.payload !== 'object' || Array.isArray(input.payload)) {
        throw new TypeError('payload must be an object');
      }
      job.payload = freezeDeep(structuredClone(input.payload));
    } else {
      job.payload = null;
    }
    job.scheduledAt = date(input.scheduledAt, 'scheduledAt');
    job.createdAt = date(input.createdAt, 'createdAt');
  } else if (input.sourceId !== undefined || input.payload !== undefined) {
    throw new TypeError('kind is required when action details are supplied');
  }

  return Object.freeze(job);
}

export function transitionJob(job, nextState, details = {}) {
  // Close a queued/deferred action only when the caller has a saved,
  // authoritative public-readback confirmation. This is not a general
  // queued-to-completed transition.
  const confirmedReadbackCompletion = nextState === 'completed' &&
    ['public-readback-already-confirmed', 'public-readback-confirmed-during-recovery'].includes(details.reason);
  if (!job || !states.has(job.state) ||
      (!transitions[job.state].has(nextState) && !confirmedReadbackCompletion)) {
    throw new Error('invalid job state transition');
  }
  return Object.freeze({
    ...job,
    state: nextState,
    reason: details.reason === undefined ? job.reason : text(details.reason, 'reason'),
    nextAttemptAt: details.nextAttemptAt === undefined
      ? (nextState === 'running' || nextState === 'completed' || nextState === 'cancelled' ? null : job.nextAttemptAt)
      : date(details.nextAttemptAt, 'nextAttemptAt')
  });
}

export function createJobRegistry() {
  const byId = new Map();
  const byKey = new Map();
  return {
    add(job) {
      if (byId.has(job.id)) throw new Error('duplicate job id');
      if (byKey.has(job.idempotencyKey)) throw new Error('duplicate idempotency key');
      byId.set(job.id, job);
      byKey.set(job.idempotencyKey, job.id);
      return job;
    },
    get(id) { return byId.get(id) ?? null; },
    getByIdempotencyKey(key) {
      const id = byKey.get(key);
      return id === undefined ? null : byId.get(id);
    },
    values() { return [...byId.values()]; }
  };
}
