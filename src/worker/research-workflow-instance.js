import { createRustyWorkerRuntime } from './runtime-factory.js';
import {
  createHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepOptions,
  validateHeartbeatWorkflowEnvelope
} from './workflow-envelope.js';
import { runResearchWorkflowLoop } from './research-workflow-coordinator.js';

function validateWorkflowPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('research Workflow payload must be an object');
  }
  const { heartbeatId, scheduledAt, workProfile } = payload;
  if (typeof heartbeatId !== 'string' || !heartbeatId.trim() ||
      heartbeatId.length > 120 || /[\\u0000-\\u001f]/u.test(heartbeatId)) {
    throw new TypeError('research Workflow heartbeatId is invalid');
  }
  const timestamp = Date.parse(scheduledAt ?? '');
  if (typeof scheduledAt !== 'string' || !Number.isFinite(timestamp)) {
    throw new TypeError('research Workflow scheduledAt must be a valid timestamp');
  }
  if (!['a', 'b', 'all'].includes(workProfile)) {
    throw new TypeError('research Workflow workProfile is invalid');
  }
  return Object.freeze({
    heartbeatId: heartbeatId.trim(),
    scopeId: heartbeatId.trim(),
    scheduledAt: new Date(timestamp).toISOString(),
    workProfile
  });
}

/**
 * Run one research-only heartbeat as a durable Workflow instance.
 *
 * The Workflow payload deliberately contains identifiers and scheduling
 * metadata only: credentials and request-budget counters are never passed
 * through Workflow params. The first durable step creates the authoritative
 * zero-use budget snapshot; subsequent unit steps restore and carry it.
 */
export async function runResearchWorkflowInstance({
  event,
  step,
  env,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('research Workflow instance requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('research Workflow runtime factory is required');
  }

  const payload = validateWorkflowPayload(event?.payload);
  const initial = await step.do(
    'rusty-research:' + encodeURIComponent(payload.heartbeatId) + ':initialize',
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile: payload.workProfile,
        budgetScopeId: payload.scopeId
      });
      if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function') {
        throw new TypeError('research Workflow runtime cannot provide its initial budget snapshot');
      }
      return createHeartbeatWorkflowEnvelope({
        heartbeatId: payload.heartbeatId,
        scopeId: payload.scopeId,
        scheduledAt: payload.scheduledAt,
        workProfile: payload.workProfile,
        phase: 'preflight',
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      });
    }
  );

  const envelope = validateHeartbeatWorkflowEnvelope(initial, {
    heartbeatId: payload.heartbeatId,
    scopeId: payload.scopeId,
    workProfile: payload.workProfile
  });
  const outcome = await runResearchWorkflowLoop({
    step,
    envelope,
    env,
    now: payload.scheduledAt,
    runtimeFactory
  });

  return Object.freeze({
    status: outcome.status,
    heartbeatId: payload.heartbeatId,
    workProfile: payload.workProfile,
    executedSteps: outcome.executedSteps,
    envelope: outcome.envelope
  });
}
