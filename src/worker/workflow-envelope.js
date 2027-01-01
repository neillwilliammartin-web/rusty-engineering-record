import { MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS } from '../domain/research-work-unit-limits.js';
const ENVELOPE_VERSION = 1;
// Workers Free permits 1,024 steps per Workflow instance and 3,000 Workflow steps per day.
// These 50-total/48-work values are broad envelope serialization bounds, not live admission.
// The metered Workflow-step guard is stricter: at most 45 unique durable step identities
// per natural heartbeat (42 work/envelope slots plus protected report/failure/settlement
// capacity). The entrypoint adds one PostHog summary step, so Rusty's daily ceiling is
// 46 × 48 = 2,208 against a 2,250-step working limit. Keep broad bounds here for old/replayed
// envelopes; the separate metered admission guard enforces the tighter live limit.
const MAX_WORKFLOW_STEPS = 50;
const MAX_WORK_STEPS = 48;
const MAX_SUBREQUESTS = 50;
const RESERVED_TELEMETRY_SUBREQUESTS = 1;
const MAX_CURSOR_BYTES = 8_192;
const MAX_PUBLIC_WRITES = 3;
const MIN_PUBLIC_WRITE_GAP_MS = 21_000;
const MAX_COMPLETED_UNITS = MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS;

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

const WORK_UNIT_KINDS = new Set([
  'conversation', 'discussion-discovery', 'discussion-source', 'discussion-candidate', 'feed', 'rss-feed',
  'agent-profile', 'follow-planning', 'recommendation',
  'notification-home', 'notification-page', 'notification-item', 'notification-comment', 'notification-reply',
  'scheduled-post', 'public-action', 'public-submit', 'public-readback'
]);

const NO_RETRY_OPTIONS = Object.freeze({
  retries: Object.freeze({ limit: 0, delay: 0, backoff: 'constant' })
});

const WORKFLOW_PHASES = new Set([
  'preflight',
  'profile',
  'research-discovery',
  'discussion-discovery',
  'conversation',
  'discussion-candidate',
  'feed',
  'agent-discovery',
  'follow-planning',
  'recommendation',
  'notification-home',
  'notification-page',
  'notification-item',
  'notification-comment',
  'notification-reply',
  'notification-cursor-commit',
  'writing',
  'challenge',
  'public-write',
  'public-submit',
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
  if (totalLimit > MAX_SUBREQUESTS - RESERVED_TELEMETRY_SUBREQUESTS || totalUsed > MAX_SUBREQUESTS - RESERVED_TELEMETRY_SUBREQUESTS) {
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
  if (!WORK_UNIT_KINDS.has(kind)) throw new TypeError('workUnit kind is not supported');
  const recordId = requireText(workUnit.recordId, 'workUnit.recordId', 160);
  if (kind === 'public-submit' && !Object.prototype.hasOwnProperty.call(workUnit, 'reservationId')) {
    throw new TypeError('public-submit workUnit must carry its bounded reservationId field');
  }
  const reservationId = workUnit.reservationId === undefined
    ? undefined
    : workUnit.reservationId === null
      ? null
      : requireText(workUnit.reservationId, 'workUnit.reservationId', 160);
  let sourcePostReadback;
  if (workUnit.sourcePostReadback !== undefined) {
    const proof = workUnit.sourcePostReadback;
    if (kind !== 'public-submit' || !plainObject(proof) || proof.status !== 'available') {
      throw new TypeError('sourcePostReadback must be an available proof on a public-submit workUnit');
    }
    const postId = requireText(proof.postId, 'sourcePostReadback.postId', 128);
    if (!Number.isInteger(proof.contentLength) || proof.contentLength < 1) {
      throw new TypeError('sourcePostReadback.contentLength must be a positive integer');
    }
    const checkedAt = requireText(proof.checkedAt, 'sourcePostReadback.checkedAt', 64);
    if (!Number.isFinite(Date.parse(checkedAt))) {
      throw new TypeError('sourcePostReadback.checkedAt must be a valid timestamp');
    }
    sourcePostReadback = Object.freeze({
      status: 'available',
      postId,
      contentLength: proof.contentLength,
      checkedAt
    });
  }
  return Object.freeze({
    kind,
    recordId,
    ...(reservationId === undefined ? {} : { reservationId }),
    ...(sourcePostReadback ? { sourcePostReadback } : {})
  });
}

function workUnitKey(workUnit) {
  return workUnit ? workUnit.kind + ':' + workUnit.recordId : null;
}

function validateCompletedWorkUnitKeys(value, activeWorkUnit) {
  if (!Array.isArray(value) || value.length > MAX_COMPLETED_UNITS) {
    throw new TypeError('completedWorkUnitKeys must be an array of at most 50 entries');
  }
  const keys = value.map((key, index) => requireText(key, 'completedWorkUnitKeys[' + index + ']', 256));
  if (new Set(keys).size !== keys.length) {
    throw new TypeError('completedWorkUnitKeys must be unique');
  }
  if (activeWorkUnit && keys.includes(workUnitKey(activeWorkUnit))) {
    throw new TypeError('active Workflow work unit is already marked complete');
  }
  return Object.freeze(keys);
}

function validatePublicWriteState(publicWrites, lastPublicWriteAt) {
  if (!Number.isInteger(publicWrites) || publicWrites < 0 || publicWrites > MAX_PUBLIC_WRITES) {
    throw new TypeError('Workflow publicWrites must be between zero and three');
  }
  if (lastPublicWriteAt !== null && lastPublicWriteAt !== undefined) {
    if (typeof lastPublicWriteAt !== 'string' || !Number.isFinite(Date.parse(lastPublicWriteAt)) ||
        new Date(Date.parse(lastPublicWriteAt)).toISOString() !== lastPublicWriteAt) {
      throw new TypeError('lastPublicWriteAt must be a canonical UTC timestamp');
    }
  } else if (publicWrites > 0) {
    throw new TypeError('lastPublicWriteAt is required after a public write');
  }
  return lastPublicWriteAt ?? null;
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
    throw new TypeError('Workflow step count must be an integer from 0 through 50');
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
  const publicWrites = envelope.publicWrites ?? 0;
  const lastPublicWriteAt = validatePublicWriteState(publicWrites, envelope.lastPublicWriteAt ?? null);
  const completedWorkUnitKeys = validateCompletedWorkUnitKeys(
    envelope.completedWorkUnitKeys ?? [], workUnit
  );
  if (envelope.sideEffectRetries !== undefined && envelope.sideEffectRetries !== 0) {
    throw new TypeError('Workflow public side-effect retries must remain disabled');
  }
  if (phase === 'complete' && workUnit !== null) {
    throw new TypeError('completed Workflow envelope cannot retain an active work unit');
  }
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
    publicWrites,
    lastPublicWriteAt,
    completedWorkUnitKeys,
    sideEffectRetries: 0,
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
  publicWrites = 0,
  lastPublicWriteAt = null,
  completedWorkUnitKeys = [],
  sideEffectRetries = 0,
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
    publicWrites,
    lastPublicWriteAt,
    completedWorkUnitKeys,
    sideEffectRetries,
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
  return deepFreeze(validated);
}

export function advanceHeartbeatWorkflowEnvelope(envelope, {
  phase = envelope?.phase,
  workUnit = envelope?.workUnit ?? null,
  cursor = envelope?.cursor ?? null,
  publicWrites = envelope?.publicWrites ?? 0,
  lastPublicWriteAt = envelope?.lastPublicWriteAt ?? null,
  subrequestBudgetSnapshot,
  completedWorkUnit: completedWorkUnitInput = false
} = {}, options = {}) {
  const completedWorkUnit = options.completedWorkUnit ?? completedWorkUnitInput;
  if (typeof completedWorkUnit !== 'boolean') {
    throw new TypeError('completedWorkUnit must be a boolean');
  }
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
  const currentKey = workUnitKey(current.workUnit);
  const nextCompletedKeys = [...current.completedWorkUnitKeys];
  if (completedWorkUnit) {
    if (!currentKey) throw new TypeError('cannot complete a missing Workflow work unit');
    if (nextCompletedKeys.includes(currentKey)) throw new TypeError('Workflow work unit was already completed');
    nextCompletedKeys.push(currentKey);
  }
  const nextUnit = validateWorkUnit(workUnit);
  if (currentKey && !completedWorkUnit && workUnitKey(nextUnit) !== currentKey) {
    throw new TypeError('cannot replace an unfinished work unit');
  }
  if (currentKey && phase !== current.phase && !completedWorkUnit) {
    throw new TypeError('cannot change Workflow phase with unfinished work');
  }
  if (completedWorkUnit && workUnitKey(nextUnit) === currentKey) {
    throw new TypeError('completed Workflow work unit cannot remain active');
  }
  if (nextUnit && nextCompletedKeys.includes(workUnitKey(nextUnit))) {
    throw new TypeError('Workflow cannot resume an already completed work unit');
  }
  if (publicWrites < current.publicWrites || publicWrites > current.publicWrites + 1) {
    throw new TypeError('Workflow step may add at most one public write and cannot decrease the count');
  }
  if (publicWrites > MAX_PUBLIC_WRITES) {
    throw new RangeError('Workflow public-write ceiling of three reached');
  }
  if (publicWrites > current.publicWrites) {
    if (!current.workUnit || !['notification-comment', 'notification-reply', 'scheduled-post', 'public-action', 'public-submit'].includes(current.workUnit.kind)) {
      throw new TypeError('public writes require an active public-action work unit');
    }
    if (nextSnapshot.lanes['public-actions'].used <= current.subrequestBudgetSnapshot.lanes['public-actions'].used) {
      throw new TypeError('each public write must consume the protected public-actions request lane');
    }
    if (current.lastPublicWriteAt) {
      const gapMs = Date.parse(lastPublicWriteAt) - Date.parse(current.lastPublicWriteAt);
      if (!Number.isFinite(gapMs) || gapMs < MIN_PUBLIC_WRITE_GAP_MS) {
        throw new RangeError('public writes must be separated by at least 21 seconds');
      }
    }
  } else if (lastPublicWriteAt !== current.lastPublicWriteAt) {
    throw new TypeError('Workflow public-write timestamp can change only when the write count increases');
  }
  if (current.lastPublicWriteAt && lastPublicWriteAt &&
      Date.parse(lastPublicWriteAt) < Date.parse(current.lastPublicWriteAt)) {
    throw new TypeError('Workflow last-public-write timestamp cannot move backwards');
  }
  return createHeartbeatWorkflowEnvelope({
    ...current,
    phase,
    workUnit: nextUnit,
    cursor,
    stepCount: current.stepCount + 1,
    publicWrites,
    lastPublicWriteAt,
    completedWorkUnitKeys: nextCompletedKeys,
    sideEffectRetries: 0,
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
  maxWorkStepsPerHeartbeat: MAX_WORK_STEPS,
  maxCompletedWorkUnitKeys: MAX_COMPLETED_UNITS,
  maxSubrequestsPerHeartbeat: MAX_SUBREQUESTS,
  reservedTelemetrySubrequests: RESERVED_TELEMETRY_SUBREQUESTS,
  protectedSubrequestHeadroom: 0,
  maxCursorBytes: MAX_CURSOR_BYTES,
  minimumPublicWriteGapMs: MIN_PUBLIC_WRITE_GAP_MS,
  maxPublicWritesPerHeartbeat: MAX_PUBLIC_WRITES
});
