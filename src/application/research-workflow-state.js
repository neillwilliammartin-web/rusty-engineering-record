const SNAPSHOT_VERSION = 1;
const DEFAULT_MAX_STEPS = 45;
const MAX_ALLOWED_STEPS = 45;
const WORK_UNIT_KINDS = new Set([
  'conversation',
  'discussion-discovery',
  'discussion-candidate'
]);
const REQUIRED_BUDGET_LANES = Object.freeze([
  'core-reads',
  'notifications',
  'research-optional',
  'research-discovery',
  'research-thread-reads',
  'public-actions',
  'authoritative-readback',
  'readback-recovery'
]);

const REQUIRED_LANE_LIMITS = Object.freeze({
  'core-reads': 5,
  notifications: 10,
  'research-optional': Object.freeze({ a: 4, b: 1, all: 4 }),
  'research-discovery': Object.freeze({ a: 4, b: 7, all: 4 }),
  'research-thread-reads': 3,
  'public-actions': 8,
  'authoritative-readback': 7,
  'readback-recovery': 8
});

function requireText(value, name) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(name + ' must be a non-empty string');
  }
  return value.trim();
}

function validateWorkUnit(unit, name = 'workUnit') {
  if (!unit || typeof unit !== 'object' || Array.isArray(unit) ||
      !WORK_UNIT_KINDS.has(unit.kind)) {
    throw new TypeError(name + ' has an unsupported kind');
  }
  return {
    kind: unit.kind,
    recordId: requireText(unit.recordId, name + '.recordId')
  };
}

function workUnitKey(unit) {
  return unit.kind + ':' + unit.recordId;
}

function validateBudgetSnapshot(snapshot, { heartbeatId, workProfile, previous = null } = {}) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) ||
      snapshot.version !== SNAPSHOT_VERSION ||
      snapshot.scopeId !== heartbeatId ||
      snapshot.workProfile !== workProfile ||
      !snapshot.lanes || typeof snapshot.lanes !== 'object' || Array.isArray(snapshot.lanes)) {
    throw new TypeError('research Workflow budget snapshot has the wrong heartbeat scope, profile or version');
  }
  const laneNames = Object.keys(snapshot.lanes).sort();
  if (laneNames.length !== REQUIRED_BUDGET_LANES.length ||
      REQUIRED_BUDGET_LANES.some(name => !Object.hasOwn(snapshot.lanes, name))) {
    throw new TypeError('research Workflow budget snapshot is missing a protected request lane');
  }
  let totalLimit = 0;
  let totalUsed = 0;
  const lanes = {};
  for (const name of REQUIRED_BUDGET_LANES) {
    const configuredLimit = REQUIRED_LANE_LIMITS[name];
    const expectedLimit = typeof configuredLimit === 'number' ? configuredLimit : configuredLimit[workProfile];
    const lane = snapshot.lanes[name];
    if (!lane || lane.name !== name || lane.limit !== expectedLimit ||
        !Number.isSafeInteger(lane.used) || lane.used < 0 || lane.used > expectedLimit ||
        !Number.isSafeInteger(lane.remaining) || lane.remaining !== expectedLimit - lane.used) {
      throw new TypeError('research Workflow budget lane is malformed or incompatible: ' + name);
    }
    const previousLane = previous?.lanes?.[name];
    if (previousLane && (lane.limit !== previousLane.limit || lane.used < previousLane.used)) {
      throw new TypeError('research Workflow budget lane reset or changed limit: ' + name);
    }
    totalLimit += lane.limit;
    totalUsed += lane.used;
    lanes[name] = Object.freeze({ name, limit: lane.limit, used: lane.used, remaining: lane.remaining });
  }
  if (totalLimit !== 49 || totalUsed > totalLimit) {
    throw new TypeError('research Workflow budget must retain the 49-request protected plan and one request of headroom');
  }
  return Object.freeze({
    version: SNAPSHOT_VERSION,
    scopeId: heartbeatId,
    workProfile,
    lanes: Object.freeze(lanes)
  });
}

export function createResearchWorkflowState({
  heartbeatId,
  workProfile,
  workUnits,
  maxSteps = DEFAULT_MAX_STEPS
} = {}) {
  const scopeId = requireText(heartbeatId, 'heartbeatId');
  if (!['a', 'b', 'all'].includes(workProfile)) {
    throw new TypeError('workProfile must be a, b or all');
  }
  if (!Number.isSafeInteger(maxSteps) || maxSteps < 1 || maxSteps > MAX_ALLOWED_STEPS) {
    throw new RangeError('research Workflow maxSteps must be between 1 and 45');
  }
  if (!Array.isArray(workUnits) || workUnits.length > maxSteps) {
    throw new TypeError('workUnits must be an array within the Workflow step allowance');
  }
  const pendingWorkUnits = workUnits.map((unit, index) => validateWorkUnit(unit, 'workUnits[' + index + ']'));
  const keys = pendingWorkUnits.map(workUnitKey);
  if (new Set(keys).size !== keys.length) {
    throw new TypeError('research Workflow work units must be unique');
  }
  return {
    version: 1,
    heartbeatId: scopeId,
    workProfile,
    maxSteps,
    stepCount: 0,
    pendingWorkUnits,
    completedWorkUnits: [],
    subrequestBudgetSnapshot: null,
    status: pendingWorkUnits.length ? 'pending' : 'completed'
  };
}

function validateState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state) ||
      state.version !== 1 ||
      typeof state.heartbeatId !== 'string' || !state.heartbeatId.trim() ||
      !['a', 'b', 'all'].includes(state.workProfile) ||
      !Number.isSafeInteger(state.maxSteps) || state.maxSteps < 1 || state.maxSteps > MAX_ALLOWED_STEPS ||
      !Number.isSafeInteger(state.stepCount) || state.stepCount < 0 || state.stepCount > state.maxSteps ||
      !Array.isArray(state.pendingWorkUnits) || !Array.isArray(state.completedWorkUnits)) {
    throw new TypeError('research Workflow state is malformed');
  }
  const pending = state.pendingWorkUnits.map((unit, index) => validateWorkUnit(unit, 'pendingWorkUnits[' + index + ']'));
  const completed = state.completedWorkUnits.map((unit, index) => validateWorkUnit(unit, 'completedWorkUnits[' + index + ']'));
  const keys = [...pending, ...completed].map(workUnitKey);
  if (new Set(keys).size !== keys.length) {
    throw new TypeError('research Workflow state contains duplicate work units');
  }
  if (state.subrequestBudgetSnapshot !== null) {
    validateBudgetSnapshot(state.subrequestBudgetSnapshot, {
      heartbeatId: state.heartbeatId,
      workProfile: state.workProfile
    });
  }
  return { pending, completed };
}

export function advanceResearchWorkflowState(state, { workUnit, result, budgetSnapshot } = {}) {
  const { pending, completed } = validateState(state);
  if (pending.length === 0) throw new Error('research Workflow has no pending work unit');
  if (state.stepCount >= state.maxSteps) throw new Error('research Workflow step allowance is exhausted');
  const selected = validateWorkUnit(workUnit);
  if (workUnitKey(selected) !== workUnitKey(pending[0])) {
    throw new Error('research Workflow step does not match the next durable work unit');
  }
  const returned = validateWorkUnit(result?.workUnit, 'result.workUnit');
  if (workUnitKey(returned) !== workUnitKey(selected) || typeof result.workUnit.completed !== 'boolean') {
    throw new Error('research Workflow result does not match the selected work unit');
  }
  const snapshot = validateBudgetSnapshot(budgetSnapshot, {
    heartbeatId: state.heartbeatId,
    workProfile: state.workProfile,
    previous: state.subrequestBudgetSnapshot
  });
  const isComplete = result.workUnit.completed === true;
  const nextPending = isComplete ? pending.slice(1) : pending;
  const nextCompleted = isComplete ? [...completed, selected] : completed;
  const stepCount = state.stepCount + 1;
  return {
    ...state,
    stepCount,
    pendingWorkUnits: nextPending,
    completedWorkUnits: nextCompleted,
    subrequestBudgetSnapshot: snapshot,
    status: nextPending.length === 0
      ? 'completed'
      : stepCount >= state.maxSteps ? 'step-limit-reached' : 'pending',
    lastStep: {
      kind: selected.kind,
      recordId: selected.recordId,
      completed: isComplete
    }
  };
}

/**
 * Run exactly one durable research unit. The caller must wrap this in a
 * Cloudflare Workflow step with automatic retries disabled, then persist the
 * returned state as the step result. Every new runtime receives the prior
 * eight-lane snapshot before its adapters are constructed.
 */
export async function runResearchWorkflowStep({ state, now, createRuntime } = {}) {
  validateState(state);
  if (typeof createRuntime !== 'function') throw new TypeError('createRuntime must be a function');
  if (state.pendingWorkUnits.length === 0) return { state, result: null, done: true };
  if (state.stepCount >= state.maxSteps) return { state, result: null, done: false };

  const workUnit = state.pendingWorkUnits[0];
  const runtime = await createRuntime({
    workProfile: state.workProfile,
    budgetScopeId: state.heartbeatId,
    subrequestBudgetSnapshot: state.subrequestBudgetSnapshot
  });
  if (typeof runtime?.ports?.research?.runCycle !== 'function') {
    throw new TypeError('research runtime port is required');
  }
  const result = await runtime.ports.research.runCycle({
    now,
    workProfile: state.workProfile,
    workUnit
  });
  const budgetSnapshot = result?.subrequestBudgetSnapshot ??
    (typeof runtime.getSubrequestBudgetSnapshot === 'function'
      ? runtime.getSubrequestBudgetSnapshot() : null);
  const nextState = advanceResearchWorkflowState(state, { workUnit, result, budgetSnapshot });
  return { state: nextState, result, done: nextState.status === 'completed' };
}

export const RESEARCH_WORKFLOW_BUDGET_LANES = REQUIRED_BUDGET_LANES;
