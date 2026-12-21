const WORKFLOW_ENVELOPE_VERSION = 1;
const MAX_WORKFLOW_STEPS = 45;
const MAX_PUBLIC_WRITES = 3;
const WORKFLOW_PHASES = Object.freeze([
  'research', 'notifications', 'scheduled-post', 'public-action', 'readback', 'complete'
]);
const WORK_UNIT_KINDS = new Set([
  'conversation', 'discussion-discovery', 'discussion-candidate',
  'notification', 'post', 'public-action', 'readback'
]);
const SUBREQUEST_LANES = Object.freeze([
  'core-reads',
  'notifications',
  'research-optional',
  'research-discovery',
  'research-thread-reads',
  'public-actions',
  'authoritative-readback',
  'readback-recovery'
]);

function requiredText(value, name, maxLength = 256) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength ||
      /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(name + ' must be a non-empty bounded string');
  }
  return value.trim();
}

function canonicalTimestamp(value, name, nullable = false) {
  if (nullable && value === null) return null;
  if (typeof value !== 'string') throw new TypeError(name + ' must be a canonical UTC timestamp');
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString() !== value) {
    throw new TypeError(name + ' must be a canonical UTC timestamp');
  }
  return value;
}

function normaliseWorkUnit(value) {
  if (value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !WORK_UNIT_KINDS.has(value.kind)) {
    throw new TypeError('workflow work unit kind is invalid');
  }
  return Object.freeze({
    kind: value.kind,
    recordId: requiredText(value.recordId, 'workflow work unit recordId')
  });
}

export function workflowWorkUnitKey(workUnit) {
  const unit = normaliseWorkUnit(workUnit);
  return unit ? unit.kind + ':' + unit.recordId : null;
}

function normaliseBudgetSnapshot(snapshot, heartbeatId, workProfile) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) ||
      snapshot.version !== 1 || snapshot.scopeId !== heartbeatId ||
      snapshot.workProfile !== workProfile ||
      !snapshot.lanes || typeof snapshot.lanes !== 'object' || Array.isArray(snapshot.lanes)) {
    throw new TypeError('workflow request-budget snapshot must match the heartbeat scope and profile');
  }
  const laneNames = Object.keys(snapshot.lanes).sort();
  if (laneNames.length !== SUBREQUEST_LANES.length ||
      laneNames.some((name, index) => name !== [...SUBREQUEST_LANES].sort()[index])) {
    throw new TypeError('workflow request-budget snapshot must contain exactly the eight protected lanes');
  }
  let totalLimit = 0;
  const lanes = {};
  for (const name of SUBREQUEST_LANES) {
    const lane = snapshot.lanes[name];
    if (!lane || lane.name !== name ||
        !Number.isInteger(lane.limit) || lane.limit < 1 || lane.limit > 50 ||
        !Number.isInteger(lane.used) || lane.used < 0 || lane.used > lane.limit ||
        lane.remaining !== lane.limit - lane.used) {
      throw new TypeError('workflow request-budget lane is invalid: ' + name);
    }
    totalLimit += lane.limit;
    lanes[name] = Object.freeze({
      name,
      limit: lane.limit,
      used: lane.used,
      remaining: lane.remaining
    });
  }
  if (totalLimit > 50) throw new RangeError('workflow request-budget plan exceeds the 50-subrequest instance ceiling');
  return Object.freeze({
    version: 1,
    scopeId: heartbeatId,
    workProfile,
    lanes: Object.freeze(lanes)
  });
}

export function createWorkflowContinuationEnvelope(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('workflow continuation envelope input is required');
  }
  const heartbeatId = requiredText(input.heartbeatId, 'heartbeatId', 128);
  const scheduledTime = canonicalTimestamp(input.scheduledTime, 'scheduledTime');
  if (!['a', 'b'].includes(input.workProfile)) {
    throw new TypeError('workflow workProfile must be a or b');
  }
  if (!WORKFLOW_PHASES.includes(input.phase)) {
    throw new TypeError('workflow phase is invalid');
  }
  const workUnit = normaliseWorkUnit(input.workUnit ?? null);
  if (input.phase === 'complete' && workUnit !== null) {
    throw new TypeError('completed workflow cannot retain an active work unit');
  }
  const cursor = input.cursor === null || input.cursor === undefined
    ? null : requiredText(input.cursor, 'workflow cursor', 512);
  const stepCount = input.stepCount ?? 0;
  const publicWrites = input.publicWrites ?? 0;
  if (!Number.isInteger(stepCount) || stepCount < 0 || stepCount > MAX_WORKFLOW_STEPS) {
    throw new RangeError('workflow stepCount must be between zero and 45');
  }
  if (!Number.isInteger(publicWrites) || publicWrites < 0 || publicWrites > MAX_PUBLIC_WRITES) {
    throw new RangeError('workflow publicWrites must be between zero and three');
  }
  const completedWorkUnitKeys = input.completedWorkUnitKeys ?? [];
  if (!Array.isArray(completedWorkUnitKeys) || completedWorkUnitKeys.length > MAX_WORKFLOW_STEPS) {
    throw new TypeError('workflow completed work-unit keys are invalid');
  }
  const completed = completedWorkUnitKeys.map(key => requiredText(key, 'completed work-unit key', 400));
  if (new Set(completed).size !== completed.length) {
    throw new TypeError('workflow completed work-unit keys must be unique');
  }
  if (workUnit && completed.includes(workflowWorkUnitKey(workUnit))) {
    throw new TypeError('workflow cannot resume a work unit already marked complete');
  }
  const lastPublicWriteAt = input.lastPublicWriteAt === null || input.lastPublicWriteAt === undefined
    ? null : canonicalTimestamp(input.lastPublicWriteAt, 'lastPublicWriteAt');
  if (publicWrites > 0 && lastPublicWriteAt === null) {
    throw new TypeError('workflow public-write count requires its last-write timestamp');
  }
  const subrequestBudgetSnapshot = normaliseBudgetSnapshot(
    input.subrequestBudgetSnapshot, heartbeatId, input.workProfile
  );
  if (input.sideEffectRetries !== undefined && input.sideEffectRetries !== 0) {
    throw new TypeError('workflow public side-effect retries must remain disabled');
  }
  return Object.freeze({
    version: WORKFLOW_ENVELOPE_VERSION,
    heartbeatId,
    scheduledTime,
    workProfile: input.workProfile,
    phase: input.phase,
    workUnit,
    cursor,
    stepCount,
    publicWrites,
    lastPublicWriteAt,
    completedWorkUnitKeys: Object.freeze(completed),
    sideEffectRetries: 0,
    subrequestBudgetSnapshot
  });
}

export function advanceWorkflowContinuationEnvelope(currentInput, nextInput, {
  completedWorkUnit = false
} = {}) {
  const current = createWorkflowContinuationEnvelope(currentInput);
  if (!nextInput || typeof nextInput !== 'object' || Array.isArray(nextInput)) {
    throw new TypeError('next workflow continuation state is required');
  }
  if (current.phase === 'complete') throw new TypeError('completed workflow cannot advance');
  const completedKeys = [...current.completedWorkUnitKeys];
  const currentKey = workflowWorkUnitKey(current.workUnit);
  if (completedWorkUnit) {
    if (!currentKey) throw new TypeError('cannot complete a missing workflow work unit');
    if (completedKeys.includes(currentKey)) throw new TypeError('workflow work unit was already completed');
    completedKeys.push(currentKey);
  }
  const next = createWorkflowContinuationEnvelope({
    ...current,
    ...nextInput,
    heartbeatId: current.heartbeatId,
    scheduledTime: current.scheduledTime,
    workProfile: current.workProfile,
    stepCount: current.stepCount + 1,
    completedWorkUnitKeys: completedKeys,
    sideEffectRetries: 0
  });
  if (next.stepCount > MAX_WORKFLOW_STEPS) {
    throw new RangeError('workflow step ceiling reached before continuation');
  }
  if (WORKFLOW_PHASES.indexOf(next.phase) < WORKFLOW_PHASES.indexOf(current.phase)) {
    throw new TypeError('workflow phase cannot move backwards');
  }
  if (!completedWorkUnit && currentKey && workflowWorkUnitKey(next.workUnit) !== currentKey) {
    throw new TypeError('workflow cannot replace an unfinished work unit');
  }
  if (currentKey && next.phase !== current.phase && !completedWorkUnit) {
    throw new TypeError('workflow cannot leave a phase with unfinished work');
  }
  for (const name of SUBREQUEST_LANES) {
    const before = current.subrequestBudgetSnapshot.lanes[name];
    const after = next.subrequestBudgetSnapshot.lanes[name];
    if (after.limit !== before.limit || after.used < before.used) {
      throw new TypeError('workflow request-budget usage cannot reset or change limits: ' + name);
    }
  }
  if (next.publicWrites < current.publicWrites) {
    throw new TypeError('workflow public-write count cannot decrease');
  }
  if (next.publicWrites > current.publicWrites + 1) {
    throw new RangeError('workflow step may record at most one public write');
  }
  if (next.publicWrites > current.publicWrites &&
      (!next.lastPublicWriteAt || (current.lastPublicWriteAt &&
        Date.parse(next.lastPublicWriteAt) < Date.parse(current.lastPublicWriteAt)))) {
    throw new TypeError('workflow public-write timestamp must advance with the write count');
  }
  if (current.lastPublicWriteAt && next.lastPublicWriteAt &&
      Date.parse(next.lastPublicWriteAt) < Date.parse(current.lastPublicWriteAt)) {
    throw new TypeError('workflow last-public-write timestamp cannot move backwards');
  }
  return next;
}
