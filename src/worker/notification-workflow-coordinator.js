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
 * Read and freeze one public inbox page as a durable Workflow step.
 *
 * Only deduplicated public events are returned in the persisted step result;
 * private-message content is discarded before it can enter Workflow history.
 * The request-budget snapshot is returned alongside the page so every later
 * fresh runtime restores the same heartbeat-scoped notification allowance.
 */
export async function runNotificationInboxPageReadStep({
  step,
  envelope,
  cursor = null,
  limit = 10,
  env,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification Workflow page step requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
    throw new RangeError('notification Workflow page size must be between 1 and 10');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (current.phase !== 'notification-page' ||
      current.workUnit?.kind !== 'notification-page' ||
      current.workUnit.recordId !== 'inbox-page') {
    throw new TypeError('notification Workflow page envelope must identify the inbox page');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, page: null });
  }
  const pageCursorAtStart = cursor ?? current.cursor?.pageCursor ?? null;
  if (pageCursorAtStart !== null &&
      (typeof pageCursorAtStart !== 'string' || pageCursorAtStart.length > 512 ||
       /[\u0000-\u001f]/u.test(pageCursorAtStart))) {
    throw new TypeError('notification Workflow page cursor is invalid');
  }

  const stepName = getHeartbeatWorkflowStepName(current);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFactory(env, {
      workProfile: current.workProfile,
      budgetScopeId: current.scopeId,
      subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
    });
    if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
        typeof runtime.ports?.notifications?.readInboxPageWorkUnit !== 'function') {
      throw new TypeError('notification Workflow runtime is missing inbox page read or budget snapshot support');
    }
    const result = await runtime.ports.notifications.readInboxPageWorkUnit({
      cursor: pageCursorAtStart,
      limit
    });
    if (!result || typeof result.status !== 'string') {
      throw new TypeError('notification inbox page read returned an invalid result');
    }
    const publicItems = result.status === 'available'
      ? result.page?.publicItems : null;
    if (result.status === 'available' && !Array.isArray(publicItems)) {
      throw new TypeError('notification inbox page read returned no private-message-free public item list');
    }
    return {
      status: result.status,
      reason: result.reason ?? null,
      notSent: result.notSent === true,
      page: result.status === 'available' ? {
        items: publicItems,
        nextCursor: result.page.nextCursor ?? null,
        hasMore: result.page.hasMore === true
      } : null,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });

  if (!persisted || typeof persisted !== 'object' ||
      typeof persisted.status !== 'string' || !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable notification Workflow page step returned an invalid checkpoint');
  }
  if (persisted.status !== 'available') {
    const held = advanceHeartbeatWorkflowEnvelope(current, {
      phase: 'notification-page',
      workUnit: current.workUnit,
      cursor: current.cursor,
      completedWorkUnit: false,
      subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
    });
    return Object.freeze({
      status: persisted.status,
      reason: persisted.reason,
      notSent: persisted.notSent,
      envelope: held,
      page: null,
      stepName
    });
  }

  const page = persisted.page;
  if (!page || !Array.isArray(page.items) ||
      typeof page.hasMore !== 'boolean' ||
      (page.nextCursor !== null && (typeof page.nextCursor !== 'string' ||
        !page.nextCursor.trim() || page.nextCursor.length > 512 ||
        /[\u0000-\u001f]/u.test(page.nextCursor)))) {
    throw new TypeError('durable notification Workflow page snapshot is invalid');
  }
  const cursorState = {
    pageCursorAtStart,
    nextPageCursor: page.nextCursor,
    hasMore: page.hasMore,
    itemIndex: 0,
    itemCount: page.items.length
  };
  const nextWorkUnit = page.items.length > 0
    ? { kind: 'notification-item', recordId: eventId(page.items[0]) }
    : { kind: 'notification-page', recordId: 'cursor-commit' };
  const nextPhase = page.items.length > 0
    ? 'notification-item' : 'notification-cursor-commit';
  const nextEnvelope = advanceHeartbeatWorkflowEnvelope(current, {
    phase: nextPhase,
    workUnit: nextWorkUnit,
    cursor: cursorState,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: 'available',
    envelope: nextEnvelope,
    page: Object.freeze({
      items: Object.freeze(page.items),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore
    }),
    stepName
  });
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
