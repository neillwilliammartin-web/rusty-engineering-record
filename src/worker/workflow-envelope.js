const ENVELOPE_VERSION = 1;
const MAX_WORKFLOW_STEPS = 45;
const MAX_SUBREQUESTS = 50;
const MAX_CURSOR_BYTES = 8_192;

const LANE_LIMITS = Object.freeze({
  'core-reads': 5,
  notifications: 10,
  'research-optional': Object.freeze({ a: 4, b: 1, all: 4 }),
  'research-discovery': Object.freeze({ a: 4, b: 7, all: 4 }),
  'research-thread-reads': 3,
  'public-actions': 8,
  'authoritative-readback': 7,
  'readback-recovery': 8
});

const NO_RETRY_OPTIONS = Object.freeze({
  retries: Object.freeze({ limit: 0, delay: 0, backoff: 'constant' })
});

const WORKFLOW_PHASES = new Set([
  'preflight',
  'profile',
  'research-discovery',
  'conversation',
  'discussion-candidate',
  'feed',
  'agent-discovery',
  'follow-planning',
  'recommendation',
  'notification-page',
  'notification-item',
  'notification-comment',
  'notification-reply',
  'notification-cursor-commit',
  'writing',
  'challenge',
  'public-write',
  'public-readback',
  'posthog-summary',
  'report',
  'complete'
]);

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function plainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function requireText(value, name, maxLength = 160) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength || /[\u0000-\u001f]/u.test(value)) {
    throw new TypeError(name + ' must be a non-empty bounded string');
  }
  return value.trim();
}

function cloneJsonValue(value, name, depth = 0) {
  if (depth > 12) throw new TypeError(name + ' exceeds the supported nesting depth');
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(name + ' must contain only finite numbers');
    return value;
  }
  if (Array.isArray(value)) return value.map(item => cloneJsonValue(item, name, depth + 1));
  if (!plainObject(value)) throw new TypeError(name + ' must be JSON-safe');
  const result = {};
  for (const [key, item] of Object.entries(value)) {
    if (item === undefined) throw new TypeError(name + ' must not contain undefined values');
    result[key] = cloneJsonValue(item, name, depth + 1);
  }
  return result;
}

function expectedLaneLimit(name, workProfile) {
  const configured = LANE_LIMITS[name];
  if (configured === undefined) return null;
  return typeof configured === 'number' ? configured : configured[workProfile] ?? null;
}

function validateBudgetSnapshot(snapshot, { scopeId, workProfile }) {
  if (!plainObject(snapshot) || snapshot.version !== 1 ||
      snapshot.scopeId !== scopeId || snapshot.workProfile !== workProfile ||
      !plainObject(snapshot.lanes)) {
    throw new TypeError('request-budget snapshot must match the Workflow heartbeat scope and profile');
  }

  const expectedNames = Object.keys(LANE_LIMITS).sort();
  const actualNames = Object.keys(snapshot.lanes).sort();
  if (expectedNames.length !== actualNames.length ||
      expectedNames.some((name, index) => name !== actualNames[index])) {
    throw new TypeError('request-budget snapshot must contain the complete protected lane set');
  }

  let totalLimit = 0;
  let totalUsed = 0;
  const lanes = {};
  for (const name of expectedNames) {
    const lane = snapshot.lanes[name];
    const expectedLimit = expectedLaneLimit(name, workProfile);
    if (!plainObject(lane) || lane.name !== name || lane.limit !== expectedLimit ||
        !Number.isInteger(lane.used) || lane.used < 0 || lane.used > expectedLimit ||
        lane.remaining !== expectedLimit - lane.used) {
      throw new TypeError('request-budget snapshot lane is invalid or incompatible: ' + name);
    }
    totalLimit += lane.limit;
    totalUsed += lane.used;
    lanes[name] = { name, limit: lane.limit, used: lane.used, remaining: lane.remaining };
  }
  if (totalLimit > MAX_SUBREQUESTS - 1 || totalUsed > MAX_SUBREQUESTS) {
    throw new TypeError('request-budget snapshot exceeds the protected per-heartbeat subrequest plan');
  }
  return Object.freeze({
    version: 1,
    scopeId,
    workProfile,
    lanes: Object.freeze(lanes)
  });
}

function validateWorkUnit(workUnit) {
  if (workUnit === null) return null;
  if (!plainObject(workUnit)) throw new TypeError('workUnit must be null or a plain object');
  const kind = requireText(workUnit.kind, 'workUnit.kind', 64);
  const recordId = requireText(workUnit.recordId, 'workUnit.recordId', 160);
  return Object.freeze({ kind, recordId });
}

function validateCursor(cursor) {
  if (cursor === null) return null;
  const cloned = cloneJsonValue(cursor, 'continuation cursor');
  const encoded = JSON.stringify(cloned);
  if (new TextEncoder().encode(encoded).byteLength > MAX_CURSOR_BYTES) {
    throw new TypeError('continuation cursor exceeds the durable envelope size limit');
  }
  return cloned;
}

function validatePhase(phase) {
  if (typeof phase !== 'string' || !WORKFLOW_PHASES.has(phase)) {
    throw new TypeError('Workflow phase is not in the supported phase set');
  }
  return phase;
}

function validateStepCount(stepCount) {
  if (!Number.isInteger(stepCount) || stepCount < 0 || stepCount > MAX_WORKFLOW_STEPS) {
    throw new TypeError('Workflow step count must be an integer from 0 through 45');
  }
  return stepCount;
}

function validateEnvelopeShape(envelope) {
  if (!plainObject(envelope) || envelope.version !== ENVELOPE_VERSION) {
    throw new TypeError('Workflow envelope version is unsupported');
  }
  const heartbeatId = requireText(envelope.heartbeatId, 'heartbeatId', 128);
  const scopeId = requireText(envelope.scopeId, 'scopeId', 128);
  const scheduledAt = requireText(envelope.scheduledAt, 'scheduledAt', 64);
  if (!Number.isFinite(Date.parse(scheduledAt))) throw new TypeError('scheduledAt must be a valid timestamp');
  const workProfile = envelope.workProfile;
  if (!['a', 'b', 'all'].includes(workProfile)) throw new TypeError('workProfile must be a, b or all');
  const phase = validatePhase(envelope.phase);
  const workUnit = validateWorkUnit(envelope.workUnit ?? null);
  const cursor = validateCursor(envelope.cursor ?? null);
  const stepCount = validateStepCount(envelope.stepCount);
  const subrequestBudgetSnapshot = validateBudgetSnapshot(envelope.subrequestBudgetSnapshot, { scopeId, workProfile });
  return {
    version: ENVELOPE_VERSION,
    heartbeatId,
    scopeId,
    scheduledAt,
    workProfile,
    phase,
    workUnit,
    cursor,
    stepCount,
    subrequestBudgetSnapshot
  };
}

export function createHeartbeatWorkflowEnvelope({
  heartbeatId,
  scopeId = heartbeatId,
  scheduledAt,
  workProfile,
  phase = 'preflight',
  workUnit = null,
  cursor = null,
  stepCount = 0,
  subrequestBudgetSnapshot
} = {}) {
  return deepFreeze(validateEnvelopeShape({
    version: ENVELOPE_VERSION,
    heartbeatId,
    scopeId,
    scheduledAt,
    workProfile,
    phase,
    workUnit,
    cursor,
    stepCount,
    subrequestBudgetSnapshot
  }));
}

export function validateHeartbeatWorkflowEnvelope(envelope, expected = {}) {
  const validated = validateEnvelopeShape(envelope);
  if (expected.heartbeatId !== undefined && validated.heartbeatId !== expected.heartbeatId) {
    throw new TypeError('Workflow envelope belongs to a different heartbeat');
  }
  if (expected.scopeId !== undefined && validated.scopeId !== expected.scopeId) {
    throw new TypeError('Workflow envelope belongs to a different budget scope');
  }
  if (expected.workProfile !== undefined && validated.workProfile !== expected.workProfile) {
    throw new TypeError('Workflow envelope belongs to a different work profile');
  }
  return Object.freeze(validated);
}

export function advanceHeartbeatWorkflowEnvelope(envelope, {
  phase = envelope?.phase,
  workUnit = envelope?.workUnit ?? null,
  cursor = envelope?.cursor ?? null,
  subrequestBudgetSnapshot
} = {}) {
  const current = validateEnvelopeShape(envelope);
  if (current.phase === 'complete') throw new TypeError('a completed Workflow envelope cannot advance');
  if (current.stepCount >= MAX_WORKFLOW_STEPS) {
    throw new RangeError('heartbeat Workflow step ceiling reached; preserve unfinished work for the next natural slot');
  }
  const nextSnapshot = validateBudgetSnapshot(subrequestBudgetSnapshot, {
    scopeId: current.scopeId,
    workProfile: current.workProfile
  });
  for (const [name, previousLane] of Object.entries(current.subrequestBudgetSnapshot.lanes)) {
    if (nextSnapshot.lanes[name].used < previousLane.used) {
      throw new TypeError('request-budget usage cannot decrease between Workflow steps: ' + name);
    }
  }
  return createHeartbeatWorkflowEnvelope({
    ...current,
    phase,
    workUnit,
    cursor,
    stepCount: current.stepCount + 1,
    subrequestBudgetSnapshot: nextSnapshot
  });
}

export function getHeartbeatWorkflowStepName(envelope) {
  const current = validateEnvelopeShape(envelope);
  const identity = current.workUnit ? current.workUnit.kind + '|' + current.workUnit.recordId : 'no-unit';
  let hash = 2166136261;
  for (let index = 0; index < identity.length; index += 1) {
    hash ^= identity.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const unit = current.workUnit
    ? encodeURIComponent(current.workUnit.kind) + ':' + (hash >>> 0).toString(16).padStart(8, '0')
    : 'no-unit';
  return [
    encodeURIComponent(current.heartbeatId),
    String(current.stepCount).padStart(2, '0'),
    current.phase,
    unit
  ].join(':');
}

export function getHeartbeatWorkflowStepOptions() {
  return NO_RETRY_OPTIONS;
}

export const HEARTBEAT_WORKFLOW_LIMITS = Object.freeze({
  maxStepsPerHeartbeat: MAX_WORKFLOW_STEPS,
  maxSubrequestsPerHeartbeat: MAX_SUBREQUESTS,
  protectedSubrequestHeadroom: 1,
  maxCursorBytes: MAX_CURSOR_BYTES
});
