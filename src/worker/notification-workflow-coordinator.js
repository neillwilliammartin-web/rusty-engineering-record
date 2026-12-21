import { createRustyWorkerRuntime } from './runtime-factory.js';
import {
  advanceHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepOptions,
  getHeartbeatWorkflowStepName,
  validateHeartbeatWorkflowEnvelope
} from './workflow-envelope.js';

function eventId(item) {
  const value = item?.id ?? item?.event_id ?? item?.eventId ??
    item?.notification_id ?? item?.notificationId;
  if (typeof value !== 'string' || !value.trim() || value.length > 160 ||
      /[\u0000-\u001f]/u.test(value)) {
    throw new TypeError('notification Workflow item requires a stable event ID');
  }
  return value.trim();
}

function validTimestamp(value) {
  const timestamp = Date.parse(value ?? '');
  if (!Number.isFinite(timestamp)) {
    throw new TypeError('notification Workflow item requires a valid checked-at timestamp');
  }
  return new Date(timestamp).toISOString();
}

/**
 * Persist exactly one inbox event inside a zero-retry durable Workflow step.
 *
 * The inbox page and its event array are supplied by an earlier durable page
 * read. This step deliberately performs no inbox GET, reply drafting or public
 * write. A replay is safe because the underlying event record has a stable
 * deterministic ID. The same heartbeat-scoped request-budget snapshot is
 * restored into the fresh runtime and returned in the next envelope.
 */
export async function runNotificationInboxItemStep({
  step,
  envelope,
  item,
  checkedAt,
  env,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification Workflow item step requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const id = eventId(item);
  const observedAt = validTimestamp(checkedAt);
  if (current.phase !== 'notification-item' ||
      current.workUnit?.kind !== 'notification-item' ||
      current.workUnit.recordId !== id) {
    throw new TypeError('notification Workflow envelope must identify the supplied inbox event');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, itemResult: null });
  }

  const stepName = getHeartbeatWorkflowStepName(current);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFactory(env, {
      workProfile: current.workProfile,
      budgetScopeId: current.scopeId,
      subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
    });
    if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
        typeof runtime.ports?.notifications?.persistInboxItemWorkUnit !== 'function') {
      throw new TypeError('notification Workflow runtime is missing inbox persistence or budget snapshot support');
    }
    const itemResult = await runtime.ports.notifications.persistInboxItemWorkUnit({
      item,
      checkedAt: observedAt
    });
    if (!itemResult || typeof itemResult.status !== 'string') {
      throw new TypeError('notification inbox item persistence returned an invalid result');
    }
    return {
      status: itemResult.status,
      notificationId: itemResult.notificationId ?? null,
      category: itemResult.category ?? null,
      persisted: itemResult.persisted === true,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });

  if (!persisted || typeof persisted !== 'object' ||
      typeof persisted.status !== 'string' ||
      !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable notification Workflow item step returned an invalid checkpoint');
  }
  const nextEnvelope = advanceHeartbeatWorkflowEnvelope(current, {
    phase: 'notification-item',
    workUnit: null,
    cursor: current.cursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.status,
    envelope: nextEnvelope,
    itemResult: Object.freeze({
      notificationId: persisted.notificationId,
      category: persisted.category,
      persisted: persisted.persisted
    }),
    stepName
  });
}
